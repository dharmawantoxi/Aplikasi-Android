@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -STA -ExecutionPolicy Bypass -File "%~dp0launcher.ps1"
if errorlevel 1 (
  echo.
  echo SANTAN KELAPA tidak dapat dimulai. Periksa pesan di atas.
  pause
)
endlocal
