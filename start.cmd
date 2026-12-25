@echo off
setlocal
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" goto deps
where py >nul 2>&1
if errorlevel 1 (
  python -m venv .venv
) else (
  py -3 -m venv .venv
)
if errorlevel 1 goto fail
:deps
if exist ".venv\installed" goto serve
.venv\Scripts\python.exe -m pip install -r requirements.txt
if errorlevel 1 goto fail
echo ready >.venv\installed
:serve
echo Open http://127.0.0.1:8765 in your browser when ready.
.venv\Scripts\python.exe server.py
if errorlevel 1 goto fail
exit /b 0
:fail
echo Please check Python 3.12 and the installation output above.
pause
exit /b 1
