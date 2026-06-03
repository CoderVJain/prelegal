# Start the Prelegal V1 foundation locally on http://localhost:8000
# Installs deps, builds the static frontend, then serves it via FastAPI.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

Write-Host "Building frontend..."
Push-Location "$root\frontend"
npm install
npm run build
Pop-Location

Write-Host "Starting backend on http://localhost:8000 ..."
Push-Location "$root\backend"
uv sync --native-tls
uv run --native-tls uvicorn app.main:app --host 0.0.0.0 --port 8000
Pop-Location
