@echo off
setlocal EnableExtensions
set "NO_PAUSE="
if /I "%~1"=="--no-pause" set "NO_PAUSE=1"

echo ==================================================
echo   MEMBUAT SANTAN KELAPA EXE
echo ==================================================
echo Pastikan seluruh isi ZIP sudah diekstrak.
echo.

set "PS_EXE=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
if not exist "%PS_EXE%" (
  echo GAGAL: Windows PowerShell 5.1 tidak ditemukan.
  set "RESULT=1"
  goto end
)
"%PS_EXE%" -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0build-exe.ps1"
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" (
  echo.
  echo GAGAL: EXE tidak berhasil dibuat. Periksa pesan di atas.
  echo EXE lama, jika ada, bukan hasil build yang gagal ini.
  goto end
)
echo.
echo BERHASIL. Hasil: "%~dp0out\SANTAN-KELAPA.exe"
echo Build hanya membuat EXE. Web app Google tidak diperbarui otomatis.
:end
echo.
if not defined NO_PAUSE pause
exit /b %RESULT%
