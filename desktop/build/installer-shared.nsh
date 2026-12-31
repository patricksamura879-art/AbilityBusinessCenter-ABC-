!macro customInstall
  ExecWait '"powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\resources\install-shared.ps1" -SharedOrigin "https://ability-business-center.netlify.app"' $0
  ${If} $0 != 0
    MessageBox MB_OK|MB_ICONSTOP "The shared Ability Business Center setup could not be completed."
    Abort
  ${EndIf}
!macroend
