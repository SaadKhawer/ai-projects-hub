$ErrorActionPreference = "Continue"
$HubRoot = Split-Path -Parent $PSScriptRoot
$RepoRoot = Split-Path -Parent $HubRoot

function Test-LfsPointer([string]$Path, [long]$MinBytes) {
    if (-not (Test-Path $Path)) { return $true }
    $item = Get-Item $Path
    if ($item.Length -lt $MinBytes) { return $true }
    $bytes = [System.IO.File]::ReadAllBytes($Path)[0..35]
    $head = [System.Text.Encoding]::ASCII.GetString($bytes)
    return $head.StartsWith("version https://git-lfs.github.com")
}

Write-Host "[1/3] Pulling Git LFS model binaries..." -ForegroundColor Cyan
Push-Location $RepoRoot
git lfs install 2>$null | Out-Null
git lfs pull
Pop-Location

$chestModel = Join-Path $HubRoot "chest-service\artifacts\Trained_Model.h5"
if (Test-LfsPointer $chestModel 1000000) {
    Write-Host "[2/3] Chest model still missing/LFS stub. Retraining VGG16 from HuggingFace dataset..." -ForegroundColor Yellow
    Push-Location (Join-Path $HubRoot "chest-service")
    & ".venv\Scripts\python.exe" "train_from_config.py"
    Pop-Location
} else {
    Write-Host "[2/3] Chest model OK ($([math]::Round((Get-Item $chestModel).Length / 1MB, 1)) MB)." -ForegroundColor Green
}

$flightModel = Join-Path $HubRoot "ml-service\artifacts\flight\Model.pkl"
if (Test-LfsPointer $flightModel 50000) {
    Write-Host "[3/3] Flight Model.pkl is still a Git LFS pointer (check 'git lfs pull' / internet)." -ForegroundColor Red
} else {
    Write-Host "[3/3] Flight model OK ($([math]::Round((Get-Item $flightModel).Length / 1MB, 1)) MB)." -ForegroundColor Green
}
