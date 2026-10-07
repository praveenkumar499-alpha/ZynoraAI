# Zynora PowerShell Launcher
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "  STARTING ZYNORA AIR-GAPPED RAG SYSTEM" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host ""

# Check Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Node.js is not found. Please install Node.js from https://nodejs.org/" -ForegroundColor Red
    pause
    exit 1
}

# Find local IPv4 address
$ip = (Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias 'Wi-Fi*','Ethernet*' -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike "169.254*" -and $_.IPAddress -notlike "127.*" } | Select-Object -First 1).IPAddress

Write-Host "[1/2] Server addresses:" -ForegroundColor Green
Write-Host "  - Local PC:   http://localhost:4000"
if ($ip) {
    Write-Host "  - Local Wi-Fi: http://$($ip):4000"
}
Write-Host ""
Write-Host "[2/2] Opening default browser..." -ForegroundColor Green
Start-Process "http://localhost:4000"

Write-Host "Starting Node.js backend..." -ForegroundColor Yellow
try {
    node server/server.js
} finally {
    Write-Host ""
    Write-Host "Server process terminated." -ForegroundColor Gray
    Read-Host "Press Enter to exit..."
}

