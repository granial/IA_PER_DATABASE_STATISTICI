# avvia-server.ps1 — Avvia Ollama (se spento) e il server Node su Windows.
# Uso:  powershell -ExecutionPolicy Bypass -File setup\avvia-server.ps1
#
# Variabili opzionali (impostabili prima di lanciare):
#   $env:OLLAMA_MODEL = "qwen2.5:7b"   # modello da usare
#   $env:PORT = "8787"                  # porta del server

$ErrorActionPreference = "Stop"

# Vai alla cartella del progetto (una sopra a questo script)
$ProgettoDir = Split-Path -Parent $PSScriptRoot
Set-Location $ProgettoDir

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Avvio server assistente gestionale" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Avvia Ollama se non in esecuzione
$ollamaAttivo = Get-Process -Name "ollama" -ErrorAction SilentlyContinue
if (-not $ollamaAttivo) {
    Write-Host "Avvio Ollama in background..." -ForegroundColor Yellow
    Start-Process -NoNewWindow -FilePath "ollama" -ArgumentList "serve"
    Start-Sleep -Seconds 3
} else {
    Write-Host "Ollama gia' attivo." -ForegroundColor Green
}

# 2. Trova l'IP Tailscale (fallback: IP locale)
$ipTailscale = $null
try {
    $ipTailscale = (& tailscale ip -4 2>$null | Select-Object -First 1).Trim()
} catch { }

if (-not $ipTailscale) {
    $ipTailscale = (Get-NetIPAddress -AddressFamily IPv4 |
        Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } |
        Select-Object -First 1).IPAddress
}

$porta = if ($env:PORT) { $env:PORT } else { "8787" }

Write-Host ""
Write-Host "  Dal portatile (Tailscale):  http://$($ipTailscale):$porta/" -ForegroundColor Green
Write-Host "  Su questo PC:                http://localhost:$porta/" -ForegroundColor Green
Write-Host ""
Write-Host "  (Lascia questa finestra aperta: chiuderla ferma il server.)" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

# 3. Avvia il server Node (in primo piano)
node server/server.mjs
