!define APPNAME "Project Manager"
!define DESCRIPTION "Project Manager App"
!define COMPANY "YourCompany"
!define VERSION "1.0.0"
!define EXE_NAME "ProjectManager.exe"
!define INSTALL_DIR "$PROGRAMFILES\\${COMPANY}\\${APPNAME}"

OutFile "ProjectManager-Installer-${VERSION}.exe"
InstallDir "${INSTALL_DIR}"

Page directory
Page instfiles

Section "Install"
  SetOutPath "$INSTDIR"
  ; If PyInstaller used --onefile the exe will be at dist\ProjectManager.exe
  IfFileExists "$EXEDIR\\dist\\ProjectManager.exe" 0 +3
    File "dist\\ProjectManager.exe"
    Goto +2
  ; Fallback for one-dir build
  File /r "dist\\ProjectManager\\*.*"
  ; Optionally include WebView2 bootstrapper (place it in extras/)
  IfFileExists "$EXEDIR\\extras\\MicrosoftEdgeWebView2RuntimeInstallerX64.exe" 0 +2
    File "extras\\MicrosoftEdgeWebView2RuntimeInstallerX64.exe"
  ; Run bootstrapper silently (note: adjust switches as appropriate)
  IfFileExists "$INSTDIR\\MicrosoftEdgeWebView2RuntimeInstallerX64.exe" 0 +2
    ExecWait '"$INSTDIR\\MicrosoftEdgeWebView2RuntimeInstallerX64.exe" /install /silent'
  ; Create shortcuts
  CreateShortCut "$DESKTOP\\${APPNAME}.lnk" "$INSTDIR\\${EXE_NAME}"
SectionEnd

Section "Uninstall"
  Delete "$INSTDIR\\${EXE_NAME}"
  RMDir /r "$INSTDIR"
  Delete "$DESKTOP\\${APPNAME}.lnk"
SectionEnd
