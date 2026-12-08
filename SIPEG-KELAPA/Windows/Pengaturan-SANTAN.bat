@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -STA -ExecutionPolicy Bypass -File "%~dp0launcher.ps1" -Configure
if errorlevel 1 (
  echo.
  echo Pengaturan tidak dapat dibuka. Periksa pesan di atas.
  pause
)
endlocal
