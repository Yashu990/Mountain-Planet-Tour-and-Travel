@echo off
title Mountain Planet WhatsApp Bot - keep this window open
cd /d "%~dp0"
if not exist node_modules call npm install
rem Open the QR / status page once the bot has had time to start
start "" /min cmd /c "timeout /t 5 /nobreak >nul & start http://127.0.0.1:8090"
node src/index.js
echo.
echo The bot is not running in this window. If it says "already running", it is working in another window.
pause
