@echo off
title Zynora — Zyngram Internal Intelligence Platform
echo ====================================================
echo   STARTING ZYNORA AIR-GAPPED RAG SYSTEM
echo ====================================================
echo.

:: Check Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not found. Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

:: Get Local IPv4 Address
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do (
    set IP=%%a
    goto :found_ip
)
:found_ip
set IP=%IP: =%

echo [1/2] Server launching on:
echo   - Local PC:   http://localhost:4000
if defined IP (
    echo   - Any Phone/Tablet on Wi-Fi: http://%IP%:4000
)
echo.
echo [2/2] Opening default browser...
start http://localhost:4000

echo Starting Node.js backend...
node server/server.js
pause
