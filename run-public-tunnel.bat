@echo off
title Zynora — Worldwide Public & Local Access Launcher
echo ========================================================
echo   ZYNORA WORLDWIDE PUBLIC & LOCAL ACCESS LAUNCHER
echo ========================================================
echo.

:: Get Local Wi-Fi IP
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do (
    set LOCAL_IP=%%a
    goto :found_local_ip
)
:found_local_ip
set LOCAL_IP=%LOCAL_IP: =%

echo [1] Checking your Public IP for Tunnel verification...
for /f "delims=" %%p in ('powershell -Command "(Invoke-RestMethod -Uri 'https://api.ipify.org').Trim()" 2^>nul') do set PUBLIC_IP=%%p

echo.
echo ========================================================
echo   YOUR ACCESS LINKS
echo ========================================================
echo   1. LOCAL COMPUTER:
echo      http://localhost:4000
echo.
if defined LOCAL_IP (
echo   2. LOCAL WI-FI (Phones / Tablets on same network):
echo      http://%LOCAL_IP%:4000
echo      (No password needed - instant direct access)
echo.
)
echo   3. WORLDWIDE PUBLIC ACCESS (Any phone / PC anywhere in the world):
echo      Direct HTTPS Cloudflare link will generate below.
echo      No password or registration required - instant direct access worldwide!
echo.
echo ========================================================
echo Starting background server and tunnel...
echo.

:: Check if server is already running on port 4000
netstat -ano | findstr :4000 >nul 2>nul
if %errorlevel% neq 0 (
    echo Starting Zynora backend server...
    start "Zynora Server" cmd /k "node server/server.js"
    timeout /t 3 >nul
) else (
    echo Zynora backend server is already running on port 4000.
)

:: Start Cloudflare Worldwide Tunnel
echo Launching Cloudflare worldwide public tunnel (Press Ctrl+C to stop)...
echo.
npx --yes cloudflared tunnel --url http://localhost:4000
pause
