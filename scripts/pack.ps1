# Builds the downloadable bundle that site/start.html links to.
# Usage: npm run pack    (optionally set DEVI_FULL=1 to rebuild first)
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$version = (Get-Content 'package.json' -Raw | ConvertFrom-Json).version
$name = "devinux-$version"
$outDir = Join-Path $root 'downloads'
$stage = Join-Path $outDir $name
$zip = Join-Path $outDir "$name.zip"

if (-not (Test-Path (Join-Path $root 'dist\controls'))) {
    throw 'dist/ is missing. Run "npm run build" before packing.'
}

if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Force -Path (Join-Path $stage 'styles') | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $stage 'dist') | Out-Null

Copy-Item -Path 'dist\base' -Destination (Join-Path $stage 'dist') -Recurse
Copy-Item -Path 'dist\controls' -Destination (Join-Path $stage 'dist') -Recurse
Copy-Item -Path 'src\styles\default.css' -Destination (Join-Path $stage 'styles')
Copy-Item -Path 'src\styles\default.scss' -Destination (Join-Path $stage 'styles')
Copy-Item -Path 'src\styles\iransans' -Destination (Join-Path $stage 'styles') -Recurse
Copy-Item -Path 'package.json' -Destination $stage
Copy-Item -Path 'README.md' -Destination $stage
Copy-Item -Path 'LICENSE' -Destination $stage

if (Test-Path $zip) { Remove-Item $zip -Force }
Compress-Archive -Path $stage -DestinationPath $zip -Force
Remove-Item $stage -Recurse -Force

$size = [math]::Round((Get-Item $zip).Length / 1KB)
Write-Host "Packed $zip ($size KB)"
