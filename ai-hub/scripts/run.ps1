$ErrorActionPreference = "Stop"
$HubRoot = Split-Path -Parent $PSScriptRoot
$LogDir = Join-Path $HubRoot "logs"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

function Stop-PortProcess([int]$Port) {
    $conns = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    foreach ($c in $conns) {
        if ($c.OwningProcess -gt 0) {
            Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
        }
    }
}

Write-Host "[AI Hub] Cleaning old listeners on 8000, 8001, 8002, 5173..."
8001, 8002, 8000, 5173 | ForEach-Object { Stop-PortProcess $_ }

Write-Host "[AI Hub] Starting ML Service (8001)..."
Start-Process -FilePath (Join-Path $HubRoot "ml-service\.venv\Scripts\python.exe") `
    -ArgumentList "-u", "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8001" `
    -WorkingDirectory (Join-Path $HubRoot "ml-service") `
    -NoNewWindow `
    -RedirectStandardOutput (Join-Path $LogDir "ml-service.out.log") `
    -RedirectStandardError (Join-Path $LogDir "ml-service.err.log") | Out-Null

Write-Host "[AI Hub] Starting Chest CT Service (8002)..."
Start-Process -FilePath (Join-Path $HubRoot "chest-service\.venv\Scripts\python.exe") `
    -ArgumentList "-u", "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8002" `
    -WorkingDirectory (Join-Path $HubRoot "chest-service") `
    -NoNewWindow `
    -RedirectStandardOutput (Join-Path $LogDir "chest-service.out.log") `
    -RedirectStandardError (Join-Path $LogDir "chest-service.err.log") | Out-Null

Write-Host "[AI Hub] Starting FastAPI Backend (8000)..."
Start-Process -FilePath (Join-Path $HubRoot "backend\.venv\Scripts\python.exe") `
    -ArgumentList "-u", "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000" `
    -WorkingDirectory (Join-Path $HubRoot "backend") `
    -NoNewWindow `
    -RedirectStandardOutput (Join-Path $LogDir "backend.out.log") `
    -RedirectStandardError (Join-Path $LogDir "backend.err.log") | Out-Null

Write-Host "[AI Hub] Waiting for backend health check..."
$ready = $false
for ($i = 0; $i -lt 15; $i++) {
    Start-Sleep -Milliseconds 700
    try {
        $h = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/health" -TimeoutSec 2
        if ($h.status -eq "ok") {
            Write-Host "[AI Hub] Backend READY ($($h.projects_ready)/$($h.projects_total) projects ready)." -ForegroundColor Green
            $ready = $true
            break
        }
    } catch { }
}

if (-not $ready) {
    Write-Host "[AI Hub] Backend failed to answer /api/health. Recent logs:" -ForegroundColor Red
    Get-Content (Join-Path $LogDir "backend.err.log") -Tail 20 -ErrorAction SilentlyContinue
}

Write-Host "[AI Hub] Starting Vite Frontend at http://localhost:5173 ..."
Set-Location (Join-Path $HubRoot "frontend")
npm run dev -- --port 5173
