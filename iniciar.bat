@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
    echo.
    echo  Node.js no esta instalado.
    echo  Descargalo desde https://nodejs.org e instalalo.
    echo.
    pause
    exit /b 1
)
echo Iniciando Campus Accesible...
start "" http://localhost:3000
node backend\server.js
