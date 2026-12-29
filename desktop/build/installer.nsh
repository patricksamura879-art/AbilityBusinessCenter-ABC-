!macro customInstall
  ExecWait '"powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\resources\install-postgres.ps1" -AppResources "$INSTDIR\resources"' $0
  ${If} $0 != 0
    MessageBox MB_OK|MB_ICONSTOP "PostgreSQL/database setup failed. The application was not configured."
    Abort
  ${EndIf}
!macroend
