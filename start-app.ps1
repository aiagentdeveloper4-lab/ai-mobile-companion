$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $MyInvocation.MyCommand.Path
$node = Join-Path $project '..\.codex-build\node24\node-v24.21.0-win-x64\node.exe'
if (-not (Test-Path -LiteralPath $node)) { throw 'Portable Node runtime was not found.' }
Set-Location -LiteralPath $project
& $node '.\node_modules\expo\bin\cli' start --clear
