# installa-persistenza.ps1 — Rende il server "accendi e dimentica" su Windows.
# Registra un'attivita' in Task Scheduler che avvia il server a ogni accesso utente.
#
# Esegui come AMMINISTRATORE:
#   powershell -ExecutionPolicy Bypass -File setup\installa-persistenza.ps1
#
# Per rimuoverla:
#   Unregister-ScheduledTask -TaskName "AssistenteGestionale" -Confirm:$false

$ErrorActionPreference = "Stop"

$ProgettoDir = Split-Path -Parent $PSScriptRoot
$ScriptAvvio = Join-Path $PSScriptRoot "avvia-server.ps1"
$NomeTask    = "AssistenteGestionale"

if (-not (Test-Path $ScriptAvvio)) {
    Write-Host "Script di avvio non trovato: $ScriptAvvio" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Registrazione attivita' di avvio automatico '$NomeTask'..." -ForegroundColor Cyan

# Rimuovi eventuale attivita' preesistente
Unregister-ScheduledTask -TaskName $NomeTask -Confirm:$false -ErrorAction SilentlyContinue

# Azione: lancia PowerShell nascosto che esegue avvia-server.ps1
$azione = New-ScheduledTaskAction `
    -Execute "powershell.exe" `
    -Argument "-WindowStyle Hidden -ExecutionPolicy Bypass -File `"$ScriptAvvio`"" `
    -WorkingDirectory $ProgettoDir

# Trigger: a ogni accesso dell'utente corrente
$trigger = New-ScheduledTaskTrigger -AtLogOn

# Impostazioni: riavvia se fallisce, nessun timeout
$impostazioni = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -StartWhenAvailable `
    -RestartCount 3 `
    -RestartInterval (New-TimeSpan -Minutes 1) `
    -ExecutionTimeLimit (New-TimeSpan -Hours 0)

# Esegui con l'utente corrente
$utente = "$env:USERDOMAIN\$env:USERNAME"

Register-ScheduledTask `
    -TaskName $NomeTask `
    -Action $azione `
    -Trigger $trigger `
    -Settings $impostazioni `
    -User $utente `
    -RunLevel Limited `
    -Description "Avvia Ollama e il server dell'assistente gestionale all'accesso." | Out-Null

Write-Host ""
Write-Host "Fatto. Il server si avviera' da solo a ogni accesso a Windows." -ForegroundColor Green
Write-Host ""
Write-Host "  - Per avviarlo subito senza riavviare:" -ForegroundColor Yellow
Write-Host "      Start-ScheduledTask -TaskName '$NomeTask'"
Write-Host "  - Per fermarlo:" -ForegroundColor Yellow
Write-Host "      Stop-ScheduledTask -TaskName '$NomeTask'"
Write-Host "  - Per rimuovere l'avvio automatico:" -ForegroundColor Yellow
Write-Host "      Unregister-ScheduledTask -TaskName '$NomeTask' -Confirm:`$false"
Write-Host ""
Write-Host "  NOTA: l'avvio avviene all'ACCESSO utente, non alla schermata di login." -ForegroundColor Yellow
Write-Host "  Se il PC si riavvia da solo, serve che l'utente faccia il login." -ForegroundColor Yellow
Write-Host "  Per partire senza login servirebbe eseguire come SYSTEM (piu' complesso)." -ForegroundColor Yellow
Write-Host ""
