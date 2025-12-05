Windows packaging guide

This repository contains a FastAPI backend (`web.py`) and a built frontend under `frontend/dist`.
These steps create a Windows executable and an NSIS installer.

Prerequisites (on Windows):
- Python 3.10/3.11
- Node.js + npm
- NSIS (for building the installer) or Chocolatey to install it
- (Optional) Chocolatey if you want to script NSIS installation

Local build steps

1. Build frontend
```powershell
cd frontend
npm ci
npm run build
cd ..
```

2. Install Python deps
```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
pip install pyinstaller
```

3. Build the exe (one-folder build recommended for debugging)
```powershell
pyinstaller --noconfirm --onedir --name ProjectManager --add-data "frontend\dist;frontend/dist" --add-data "data.db;." web.py
```

4. (Optional) Build the NSIS installer
- Put `installer.nsi` at repo root (already provided)
- Optionally place the WebView2 bootstrapper into `extras/` as `MicrosoftEdgeWebView2RuntimeInstallerX64.exe`
- Run:
```powershell
"C:\Program Files (x86)\NSIS\makensis.exe" installer.nsi
```

CI builds

A GitHub Actions workflow (`.github/workflows/windows-build.yml`) is included. It will build the frontend, run PyInstaller, and create the NSIS installer on `windows-latest`. Artifacts will be uploaded for testing.

Notes & troubleshooting
- PyInstaller may miss dynamic imports; check the `dist\ProjectManager\` directory and the runtime log if imports fail.
- If the webview window is blank, verify `frontend/dist/index.html` exists and paths are correct.
- WebView2: For pywebview on Windows it's recommended to include the WebView2 runtime. You can include the Evergreen Bootstrapper in `extras/` and the installer will run it silently.

If you want, I can:
- Add an icon file and include it in the PyInstaller call.
- Add a small smoke-test script to run the produced exe inside a Windows runner.
