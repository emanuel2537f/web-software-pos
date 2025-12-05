# Desktop app using React frontend + Python backend

This project demonstrates a modern desktop application for Windows that uses a React frontend and a Python backend. The app runs the Python server locally and opens a native window using `pywebview`.

Features
- React (Vite) frontend built into `frontend/dist`
- FastAPI backend in `web.py` serving API routes and static frontend files
- `pywebview` to open a native desktop window that loads `http://127.0.0.1:8000`

Quick start (development)

1. Frontend development (on any platform with Node.js):

```bash
cd frontend
npm install
npm run dev
```

2. Run backend in dev mode (no window) so you can open the dev server in browser:

```bash
# in project root
export DEV=1
python web.py
```

Production build (bundle frontend and run as native app)

1. Build the frontend:

```bash
cd frontend
npm install
npm run build
```

2. Run the packaged app (will open a desktop window):

```bash
python web.py
```

Packaging to Windows `.exe` (PyInstaller)

1. On a Windows machine, install dependencies and PyInstaller:

```powershell
python -m pip install -r requirements.txt pyinstaller requests
```

2. Build the frontend (on your dev machine):

```powershell
cd frontend
npm install
npm run build
```

3. Use PyInstaller to create a single-file executable. Adjust the `--add-data` path separators for Windows (`;`) and target the `frontend/dist` folder so the static files are bundled.

```powershell
pyinstaller --onefile --add-data "frontend\\dist;frontend\\dist" web.py
```

Notes and requirements
- On Windows `pywebview` uses the system WebView (Microsoft Edge WebView2). Ensure WebView2 runtime is installed for the best native widget.
- The produced `.exe` will start a local Python server and open the UI in a native window; no external browser needed.
