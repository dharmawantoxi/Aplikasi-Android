param([string]$OutputDirectory = (Join-Path $PSScriptRoot 'out'))
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$appRoot = Split-Path -Parent $PSScriptRoot
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $csc -PathType Leaf)) { $csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
if (-not (Test-Path -LiteralPath $csc -PathType Leaf)) { throw 'Compiler .NET Framework tidak ditemukan.' }
[void](New-Item -ItemType Directory -Force -Path $OutputDirectory)
$output = Join-Path (Resolve-Path -LiteralPath $OutputDirectory).Path 'SANTAN-KELAPA.exe'
$inputs = @(
    @{File=(Join-Path $PSScriptRoot 'launcher.ps1'); Name='launcher.ps1'},
    @{File=(Join-Path $appRoot 'Code.gs'); Name='Code.gs'},
    @{File=(Join-Path $appRoot 'setup.gs'); Name='setup.gs'},
    @{File=(Join-Path $appRoot 'index.html'); Name='index.html'},
    @{File=(Join-Path $appRoot 'appsscript.json'); Name='appsscript.json'}
)
$icon = Join-Path $PSScriptRoot 'santan.ico'
if (-not (Test-Path -LiteralPath $icon -PathType Leaf)) { throw 'Ikon aplikasi tidak ditemukan.' }
$argsList = @('/nologo', "/win32icon:$icon", '/target:winexe', '/optimize+', "/out:$output", '/reference:System.Windows.Forms.dll', '/reference:System.Drawing.dll')
foreach ($entry in $inputs) {
    if (-not (Test-Path -LiteralPath $entry.File -PathType Leaf)) { throw "Berkas tidak ditemukan: $($entry.File)" }
    $argsList += "/resource:$($entry.File),$($entry.Name)"
}
$argsList += (Join-Path $PSScriptRoot 'SANTAN.cs')
& $csc $argsList
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $output -PathType Leaf)) { throw 'Kompilasi EXE gagal.' }
Write-Host "EXE dibuat: $output"
