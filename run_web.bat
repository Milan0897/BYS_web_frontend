@echo off
title Bharat Yatra Sathi - Web Application Server
cd /d "%~dp0"

echo ======================================================================
echo    BHARAT YATRA SATHI - CUSTOMER WEB PORTAL & PWA
echo    Dedicated Multi-Page Web Application for Travellers
echo ======================================================================
echo.
echo [1/2] Connecting to Bharat Yatra Sathi Backend:
echo       https://bharatyatrasathi-backend.onrender.com/api/v1
echo.
echo [2/2] Launching Web Portal at:
echo       http://localhost:3000/index.html
echo.
echo ----------------------------------------------------------------------
echo Press Ctrl + C to stop the local web server.
echo ----------------------------------------------------------------------

start "" http://localhost:3000/index.html
python -m http.server 3000

if %ERRORLEVEL% NEQ 0 (
    echo [FALLBACK] Starting with npx serve...
    npx serve -l 3000
)

pause
