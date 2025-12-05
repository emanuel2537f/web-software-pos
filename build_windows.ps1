# PowerShell script to build the ProjectManager exe and NSIS installer on Windows
# Usage: Run in project root on Windows (or in CI 'windows-latest')

# 1) Build frontend
Write-Host "Building frontend..."
Push-Location frontend
npm ci
npm run build
Pop-Location

# 2) Ensure Python deps
Write-Host "Installing Python deps..."
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m pip install pyinstaller

# 3) Run PyInstaller (single-file --onefile recommended for distribution)
Write-Host "Running PyInstaller (onefile)..."
$iconPath = "assets\\app.ico"
$addData = @(
    "frontend\\dist;frontend/dist",
    "data.db;."
)
$addDataArgs = $addData | ForEach-Object { "--add-data `"$_`"" } | Join-String " "
$iconArg = ""
if (Test-Path $iconPath) {
    $iconArg = "--icon `$iconPath`"
    Write-Host "Using icon: $iconPath"
} else {
    Write-Host "Icon not found at $iconPath; building without custom icon."
}
pyinstaller --noconfirm --onefile --name ProjectManager $iconArg $addDataArgs web.py

# 4) Prepare installer folder
Write-Host "Preparing installer folder..."
Remove-Item -Recurse -Force installer -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Path installer | Out-Null

# For onefile build PyInstaller places exe in dist\ProjectManager.exe
if (Test-Path "dist\\ProjectManager.exe") {
    Copy-Item -Force -Path dist\\ProjectManager.exe -Destination installer\\
} elseif (Test-Path "dist\\ProjectManager\\ProjectManager.exe") {
    Copy-Item -Recurse -Force -Path dist\\ProjectManager\\* -Destination installer\\
} else {
    Write-Host "Warning: cannot find built exe in dist\\. Check PyInstaller output."
}

# Optionally copy WebView2 installer into installer\extras
$webview2 = "extras\\MicrosoftEdgeWebView2RuntimeInstallerX64.exe"
if (Test-Path $webview2) {
    Copy-Item $webview2 installer\\
}

# 5) Build NSIS installer (requires NSIS installed)
Write-Host "Building NSIS installer..."
$nsisPath = "C:\\Program Files (x86)\\NSIS\\makensis.exe"
if (-Not (Test-Path $nsisPath)) {
    Write-Host "NSIS not found. Installing via choco (requires Chocolatey)..."
    choco install nsis -y
}
& "$nsisPath" installer.nsi

Write-Host "Build complete. Check dist\\ProjectManager and ProjectManager-Installer-*.exe"
