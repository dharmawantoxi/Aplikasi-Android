@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "PY=py -3"
where py >nul 2>nul || set "PY=python"
%PY% -m pip install -r requirements.txt pyinstaller==6.16.0 || goto gagal
%PY% -m PyInstaller --noconfirm --clean --onefile --windowed --name CandleLab --icon "candlelab/assets/CandleLab.ico" --add-data "candlelab/assets:candlelab/assets" --paths . --add-data "candlelab/backtest_seed.sqlite3:candlelab" --add-data "candlelab/ocr_win64:candlelab/ocr_win64" candlelab.py || goto gagal
echo Berhasil: "%CD%\dist\CandleLab.exe"
exit /b 0
:gagal
echo Build gagal. Gunakan Python 3.12 x64 dengan Tk di Windows.
if not defined CI pause
exit /b 1
