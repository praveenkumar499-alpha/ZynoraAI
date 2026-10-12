# Zynora PowerShell Public & Local Access Launcher
$Host.UI.RawUI.WindowTitle = "Zynora — Worldwide Public & Local Access Launcher"

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  ZYNORA WORLDWIDE PUBLIC & LOCAL ACCESS LAUNCHER" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

# Check Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Node.js is not found. Please install Node.js from https://nodejs.org/" -ForegroundColor Red
    Read-Host "Press Enter to exit..."
    exit 1
}

# Get Local Wi-Fi / Ethernet IP
$localIp = (Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias 'Wi-Fi*','Ethernet*' -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike "169.254*" -and $_.IPAddress -notlike "127.*" } | Select-Object -First 1).IPAddress

Write-Host "[1] Checking your Public IP for Tunnel verification..." -ForegroundColor Yellow
$publicIp = try {
    (Invoke-RestMethod -Uri 'https://api.ipify.org' -TimeoutSec 5).Trim()
} catch {
    $null
}

Write-Host ""
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  YOUR ACCESS LINKS" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  1. LOCAL COMPUTER:"
Write-Host "     http://localhost:4000"
Write-Host ""
if ($localIp) {
    Write-Host "  2. LOCAL WI-FI (Phones / Tablets on same network):"
    Write-Host "     http://$($localIp):4000"
    Write-Host "     (No password needed - instant direct access)"
    Write-Host ""
}
Write-Host "  3. WORLDWIDE PUBLIC ACCESS (Any phone / PC anywhere in the world):" -ForegroundColor Green
Write-Host "     Direct HTTPS Cloudflare link will generate below." -ForegroundColor White
Write-Host "     (No password or registration required - instant direct access worldwide)" -ForegroundColor DarkGray
Write-Host ""
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "Starting background server and tunnel..." -ForegroundColor Yellow
Write-Host ""

# Check if port 4000 is listening
$portListening = Get-NetTCPConnection -LocalPort 4000 -State Listen -ErrorAction SilentlyContinue
if (-not $portListening) {
    Write-Host "Starting Zynora backend server in a separate window..." -ForegroundColor Green
    if (Get-Command pwsh -ErrorAction SilentlyContinue) {
        Start-Process pwsh -ArgumentList "-NoExit", "-Command", "node server/server.js"
    } else {
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "node server/server.js"
    }
    Start-Sleep -Seconds 3
} else {
    Write-Host "Zynora backend server is already running on port 4000." -ForegroundColor Green
}

Write-Host "Launching Cloudflare worldwide public tunnel (Press Ctrl+C to stop)..." -ForegroundColor Cyan
Write-Host ""
npx --yes cloudflared tunnel --url http://localhost:4000
