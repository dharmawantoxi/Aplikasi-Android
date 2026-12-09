param([string]$OutputDirectory = (Join-Path $PSScriptRoot 'out'))
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$appRoot = Split-Path -Parent $PSScriptRoot
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $csc -PathType Leaf)) { $csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
if (-not (Test-Path -LiteralPath $csc -PathType Leaf)) { throw 'Compiler .NET Framework tidak ditemukan.' }
[void](New-Item -ItemType Directory -Force -Path $OutputDirectory)
$outputDir = (Resolve-Path -LiteralPath $OutputDirectory).Path
$output = Join-Path $outputDir 'SANTAN-KELAPA.exe'
# Compile in an isolated directory so a failed compile cannot be mistaken for
# a previously built EXE or overwrite it before compilation has succeeded.
$stage = Join-Path $outputDir ('.build-' + [Guid]::NewGuid().ToString('N'))
$stagedExe = Join-Path $stage 'SANTAN-KELAPA.exe'
$inputs = @(
    @{File=(Join-Path $PSScriptRoot 'launcher.ps1'); Name='launcher.ps1'},
    @{File=(Join-Path $appRoot 'Code.gs'); Name='Code.gs'},
    @{File=(Join-Path $appRoot 'setup.gs'); Name='setup.gs'},
    @{File=(Join-Path $appRoot 'index.html'); Name='index.html'},
    @{File=(Join-Path $appRoot 'appsscript.json'); Name='appsscript.json'}
)
$icon = Join-Path $PSScriptRoot 'santan.ico'
if (-not (Test-Path -LiteralPath $icon -PathType Leaf)) { throw 'Ikon aplikasi tidak ditemukan.' }
$argsList = @('/nologo', "/win32icon:$icon", '/target:winexe', '/optimize+', "/out:$stagedExe", '/reference:System.Windows.Forms.dll', '/reference:System.Drawing.dll')
foreach ($entry in $inputs) {
    if (-not (Test-Path -LiteralPath $entry.File -PathType Leaf)) { throw "Berkas tidak ditemukan: $($entry.File)" }
    $argsList += "/resource:$($entry.File),$($entry.Name)"
}
$argsList += (Join-Path $PSScriptRoot 'SANTAN.cs')
try {
    [void](New-Item -ItemType Directory -Path $stage)
    & $csc $argsList
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $stagedExe -PathType Leaf)) { throw 'Kompilasi EXE gagal.' }
    Move-Item -LiteralPath $stagedExe -Destination $output -Force
    Write-Host "EXE dibuat: $output"
} finally {
    if (Test-Path -LiteralPath $stage -PathType Container) { Remove-Item -LiteralPath $stage -Recurse -Force }
}
