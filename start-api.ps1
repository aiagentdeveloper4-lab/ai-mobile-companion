$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $MyInvocation.MyCommand.Path
$node = Join-Path $project '..\.codex-build\node24\node-v24.21.0-win-x64\node.exe'
if (-not (Test-Path -LiteralPath $node)) { throw 'Portable Node runtime was not found.' }
Set-Location -LiteralPath (Join-Path $project 'server')
try {
    $health = Invoke-RestMethod -Uri 'http://127.0.0.1:8787/health' -TimeoutSec 2
    if ($health.ok) {
        Write-Host 'Ayla API is already running on port 8787.' -ForegroundColor Green
        Write-Host 'Keep the existing API window open and start the mobile app.'
        exit 0
    }
} catch {
    # No healthy server is using the configured port, so start one below.
}
& $node '.\index.mjs'
