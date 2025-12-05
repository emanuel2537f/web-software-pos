Udhëzime për paketim Windows (shqip)

Kjo udhëzues tregon si të krijosh një ekzekutues Windows dhe një installer nga projekti Python + frontend.
Ne rekomandojmë të përdorim ndërtim "single-file" me PyInstaller për shpërndarje më të lehtë.

Parakushtet (në Windows):
- Python 3.10/3.11
- Node.js + npm
- NSIS (për krijimin e installer-it) ose Chocolatey për ta instaluar atë
- (Opsionale) WebView2 runtime (rekomandohet për pywebview në Windows)

Hapat (në makinën Windows ose VM):

1) Ndërto frontend-in
```powershell
cd frontend
npm ci
npm run build
cd ..
```

2) Instaloni dependencat Python
```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
pip install pyinstaller
```

3) Ndërtoni exe me PyInstaller (onefile)
```powershell
# Opsionale: vendos një ikonë në assets\app.ico për të përfshirë ikonën
pyinstaller --noconfirm --onefile --name ProjectManager --add-data "frontend\dist;frontend/dist" --add-data "data.db;." web.py
```
Kjo prodhon `dist\ProjectManager.exe`.

4) Përgatitni një installer NSIS
- Vendos `installer.nsi` në rrënjën e repo-së (është përfshirë).
- Opsionale: vendos WebView2 bootstrapper në `extras\` si `MicrosoftEdgeWebView2RuntimeInstallerX64.exe`.
- Ndërto installer-in:
```powershell
"C:\Program Files (x86)\NSIS\makensis.exe" installer.nsi
```

5) Testoni në Windows VM
- Transferoni `ProjectManager-Installer-1.0.0.exe` në VM dhe instaloni.
- Nis programin nga start menu ose shortcut në desktop.
- Verifikoni funksionalitetin: krijim/ndryshim rekorde, ruajtje në `data.db`, indikator offline, dhe butonat (minimizim/mbyllje/fullscreen).

CI (GitHub Actions)
Ekziston një workflow në `.github/workflows/windows-build.yml` që ndërton artikujt në `windows-latest` dhe ngarkon artefaktet.

Çfarë mund të bëj më tej për ju
- Shtoj ikonë aplikacioni të gatshme dhe e fus në ndërtim.
- Shtoj një test të thjeshtë (smoke-test) në CI për të ndenjur që exe nis.
- Ndihmoj hap pas hapi në një VM Windows për të ekzekutuar `build_windows.ps1` dhe për të rregulluar gabimet.

Më thoni cilën nga këto dëshironi që unë të bëj (shtoj ikonë, shtoj smoke-test, ose drejtoj ndërtimin në VM së bashku).