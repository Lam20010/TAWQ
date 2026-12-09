@echo off
cd /d "%~dp0"
if not exist frames mkdir frames
if not exist .env (copy .env.example .env >nul & echo Created .env - paste TAWQ_VISION_KEY into it, then run this again. & notepad .env & exit /b)
echo Portal: http://localhost:8080   Reporter app: http://localhost:8080/#app
start "" http://localhost:8080
python server.py
pause
