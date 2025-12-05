"""Main server and desktop launcher for the Project Manager app.

This file provides:
- FastAPI backend with CRUD endpoints for Clients and Projects
- A `/api/window/action` endpoint to control the pywebview window
- Startup logic to run uvicorn and open a pywebview window (when available)

This is a clean, single-file implementation to avoid previous corruption.
"""

import threading
import time
import os
from pathlib import Path

from fastapi import FastAPI, APIRouter, HTTPException, Query
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
import uvicorn
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Field, SQLModel, create_engine, Session, select
from sqlalchemy import func
from typing import Optional, List
from datetime import datetime, date
import logging

try:
	import webview
except Exception:
	webview = None


BASE_DIR = Path(__file__).parent
FRONTEND_DIST = BASE_DIR / "frontend" / "dist"
DB_FILE = BASE_DIR / "data.db"
DATABASE_URL = f"sqlite:///{DB_FILE}"

app = FastAPI()
api = APIRouter(prefix="/api")

# Enable CORS for development (Vite dev server)
app.add_middleware(
	CORSMiddleware,
	allow_origins=["*"],
	allow_credentials=True,
	allow_methods=["*"],
	allow_headers=["*"],
)

# --- Database models ---
engine = create_engine(DATABASE_URL, echo=False, connect_args={"check_same_thread": False})


class Client(SQLModel, table=True):
	id: Optional[int] = Field(default=None, primary_key=True)
	business_name: str
	contact_name: Optional[str] = None
	phone: Optional[str] = None
	email: Optional[str] = None
	address: Optional[str] = None
	notes: Optional[str] = None
	created_at: datetime = Field(default_factory=datetime.utcnow)


class Project(SQLModel, table=True):
	id: Optional[int] = Field(default=None, primary_key=True)
	name: str
	client_id: int
	type: Optional[str] = None
	total_price: float = 0.0
	status: str = "Pending"
	start_date: Optional[date] = None
	end_date: Optional[date] = None
	notes: Optional[str] = None
	payment_method: Optional[str] = None
	amount_paid: float = 0.0
	created_at: datetime = Field(default_factory=datetime.utcnow)


def init_db():
	SQLModel.metadata.create_all(engine)


init_db()


# --- Basic API endpoints ---
@api.get("/hello")
def hello():
	return JSONResponse({"message": "Hello from Python backend!"})


@api.get("/time")
def now_time():
	return JSONResponse({"time": time.ctime()})


# Clients
@api.post("/clients")
def create_client(client: Client):
	with Session(engine) as session:
		session.add(client)
		session.commit()
		session.refresh(client)
		return client


@api.get("/clients", response_model=List[Client])
def list_clients(search: Optional[str] = Query(None)):
	with Session(engine) as session:
		statement = select(Client).order_by(Client.business_name)
		if search:
			q = f"%{search}%"
			statement = select(Client).where(
				(Client.business_name.ilike(q)) | (Client.email.ilike(q))
			).order_by(Client.business_name)
		results = session.exec(statement).all()
		return results


@api.get("/clients/{client_id}")
def get_client(client_id: int):
	with Session(engine) as session:
		client = session.get(Client, client_id)
		if not client:
			raise HTTPException(status_code=404, detail="Client not found")
		return client


@api.put("/clients/{client_id}")
def update_client(client_id: int, data: Client):
	with Session(engine) as session:
		client = session.get(Client, client_id)
		if not client:
			raise HTTPException(status_code=404, detail="Client not found")
		for k, v in data.dict(exclude_unset=True).items():
			setattr(client, k, v)
		session.add(client)
		session.commit()
		session.refresh(client)
		return client


@api.delete("/clients/{client_id}")
def delete_client(client_id: int):
	with Session(engine) as session:
		client = session.get(Client, client_id)
		if not client:
			raise HTTPException(status_code=404, detail="Client not found")
		session.delete(client)
		session.commit()
		return {"ok": True}


# Projects
@api.post("/projects")
def create_project(project: Project):
	with Session(engine) as session:
		client = session.get(Client, project.client_id)
		if not client:
			raise HTTPException(status_code=400, detail="Client not found")
		session.add(project)
		session.commit()
		session.refresh(project)
		return project


@api.get("/projects", response_model=List[Project])
def list_projects(status: Optional[str] = Query(None), client_id: Optional[int] = Query(None)):
	with Session(engine) as session:
		statement = select(Project).order_by(Project.created_at.desc())
		if status:
			statement = statement.where(Project.status == status)
		if client_id:
			statement = statement.where(Project.client_id == client_id)
		results = session.exec(statement).all()
		return results


@api.get("/projects/{project_id}")
def get_project(project_id: int):
	with Session(engine) as session:
		project = session.get(Project, project_id)
		if not project:
			raise HTTPException(status_code=404, detail="Project not found")
		return project


@api.put("/projects/{project_id}")
def update_project(project_id: int, data: Project):
	with Session(engine) as session:
		project = session.get(Project, project_id)
		if not project:
			raise HTTPException(status_code=404, detail="Project not found")
		for k, v in data.dict(exclude_unset=True).items():
			setattr(project, k, v)
		session.add(project)
		session.commit()
		session.refresh(project)
		return project


@api.delete("/projects/{project_id}")
def delete_project(project_id: int):
	with Session(engine) as session:
		project = session.get(Project, project_id)
		if not project:
			raise HTTPException(status_code=404, detail="Project not found")
		session.delete(project)
		session.commit()
		return {"ok": True}


@api.get("/stats")
def stats():
	with Session(engine) as session:
		total_invoiced = session.exec(select(func.sum(Project.total_price))).first() or 0.0
		total_paid = session.exec(select(func.sum(Project.amount_paid))).first() or 0.0
		active_projects = session.exec(
			select(Project).where(Project.status.in_(["In Progress","Në punë","In work","On-going"]))
		).all()
		return {
			"active_projects": len(active_projects),
			"total_invoiced": float(total_invoiced) if total_invoiced else 0.0,
			"total_paid": float(total_paid) if total_paid else 0.0,
		}


# Window control endpoint: try multiple method fallbacks because pywebview API differs by version/platform
@api.post('/window/action')
def window_action(payload: dict):
	if webview is None:
		raise HTTPException(status_code=400, detail="pywebview not available")

	action = payload.get('action') if isinstance(payload, dict) else None
	if not action:
		raise HTTPException(status_code=400, detail="Missing action")

	# Use the global window reference if available, otherwise use first window
	win = globals().get('_app_window') or (webview.windows[0] if webview.windows else None)
	if not win:
		raise HTTPException(status_code=500, detail="Window not available")

	method_candidates = {
		'close': ['destroy', 'close', 'hide'],
		'minimize': ['minimize', 'hide'],
		'maximize': ['maximize', 'set_fullscreen', 'toggle_fullscreen'],
		'restore': ['restore', 'show'],
		'toggle_fullscreen': ['toggle_fullscreen', 'set_fullscreen', 'maximize', 'restore'],
	}

	if action not in method_candidates:
		raise HTTPException(status_code=400, detail="Unknown action")

	tried = []
	last_exc = None
	for m in method_candidates[action]:
		tried.append(m)
		fn = getattr(win, m, None)
		if callable(fn):
			try:
				fn()
				return {"ok": True}
			except Exception as e:
				last_exc = e
				continue

	detail = {"message": "No supported window method found for action", "attempted": tried}
	if last_exc:
		detail['last_error'] = str(last_exc)

	# As a last resort for the close action, exit the process so the native window will close.
	if action == 'close':
		logging.warning("No window method available to close window; exiting process as fallback. Tried: %s", tried)
		try:
			os._exit(0)
		except Exception:
			pass

	raise HTTPException(status_code=501, detail=detail)


# Register router and serve frontend files
app.include_router(api)

if FRONTEND_DIST.exists():
	app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")
else:
	@app.get("/")
	def dev_index():
		return JSONResponse({"status": "no frontend build found. Run npm build in frontend/"})


def run_server(host: str = "127.0.0.1", port: int = 8000):
	uvicorn.run(app, host=host, port=port, log_level="info")


def start_app(host: str = "127.0.0.1", port: int = 8000):
	server_thread = threading.Thread(target=run_server, args=(host, port), daemon=True)
	server_thread.start()

	url = f"http://{host}:{port}"
	for _ in range(20):
		try:
			import requests
			r = requests.get(f"{url}/api/hello", timeout=1)
			if r.status_code == 200:
				break
		except Exception:
			time.sleep(0.1)

	frontend_url = os.environ.get("FRONTEND_URL")
	target_url = frontend_url if frontend_url else url

	if webview is None:
		print("pywebview not available; start the app and open", target_url)
		server_thread.join(0.1)
		return

	print(f"Opening UI at: {target_url}")
	global _app_window
	try:
		_app_window = webview.create_window("Project Manager", target_url, frameless=True, fullscreen=True)
	except TypeError:
		_app_window = webview.create_window("Project Manager", target_url)

	webview.start()


if __name__ == "__main__":
	dev = os.environ.get("DEV", "0") == "1"
	if dev:
		run_server()
	else:
		start_app()

