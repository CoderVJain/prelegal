# Stop the Prelegal backend by terminating whatever is listening on port 8000.
$ErrorActionPreference = "SilentlyContinue"

$connections = Get-NetTCPConnection -LocalPort 8000 -State Listen
if (-not $connections) {
    Write-Host "Nothing is listening on port 8000."
    return
}

$connections | Select-Object -ExpandProperty OwningProcess -Unique | ForEach-Object {
    Write-Host "Stopping process $_ on port 8000..."
    Stop-Process -Id $_ -Force
}
Write-Host "Stopped."
