@echo off
setlocal
cd /d "%~dp0.."
where py >nul 2>nul
if not errorlevel 1 (
  py -3 model-lab\server.py
) else (
  python model-lab\server.py
)
pause
