param(
    [switch]$Configure,
    [switch]$SelfTest
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# Only a published Apps Script web app URL is accepted. In particular, no
# query string, fragment, credentials, non-HTTPS scheme or other host is valid.
function Test-SipegUrl([string]$Value) {
    if ([string]::IsNullOrWhiteSpace($Value)) { return $false }
    $uri = $null
    if (-not [Uri]::TryCreate($Value.Trim(), [UriKind]::Absolute, [ref]$uri)) { return $false }
    if ($uri.Scheme -cne 'https' -or $uri.Host -cne 'script.google.com' -or
        -not $uri.IsDefaultPort -or $uri.UserInfo -or $uri.Query -or $uri.Fragment) { return $false }
    return $uri.AbsolutePath -cmatch '^/(?:a/macros/[A-Za-z0-9.-]+/)?(?:macros/)?s/[A-Za-z0-9_-]+/exec$' -and
        ($uri.AbsolutePath -cmatch '^/macros/s/' -or $uri.AbsolutePath -cmatch '^/a/macros/[A-Za-z0-9.-]+/s/')
}

if ($SelfTest) {
    $cases = @(
        @{ Url = 'https://script.google.com/macros/s/AKfycb-123_ABC/exec'; Valid = $true },
        @{ Url = 'https://script.google.com/a/macros/example.org/s/AKfycb-123/exec'; Valid = $true },
        @{ Url = 'https://script.google.com/macros/s/abc/dev'; Valid = $false },
        @{ Url = 'http://script.google.com/macros/s/abc/exec'; Valid = $false },
        @{ Url = 'https://script.google.com.evil.example/macros/s/abc/exec'; Valid = $false },
        @{ Url = 'https://script.google.com/macros/s/abc/exec?next=other'; Valid = $false },
        @{ Url = 'https://script.google.com/macros/s/abc/exec#fragment'; Valid = $false },
        @{ Url = 'https://attacker@script.google.com/macros/s/abc/exec'; Valid = $false }
    )
    foreach ($case in $cases) {
        if ((Test-SipegUrl $case.Url) -ne $case.Valid) { throw "Tes URL gagal: $($case.Url)" }
    }
    Write-Output 'Semua tes validasi URL berhasil.'
    exit 0
}

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$caption = 'SIPEG KELAPA - Peluncur Windows'
$folder = Join-Path $env:LOCALAPPDATA 'SIPEG-KELAPA'
$configFile = Join-Path $folder 'launcher.json'

function Show-Message([string]$Text, [string]$Kind = 'Information') {
    [void][System.Windows.Forms.MessageBox]::Show($Text, $caption, 'OK', $Kind)
}

function Get-SavedUrl {
    if (-not (Test-Path -LiteralPath $configFile -PathType Leaf)) { return '' }
    try {
        $config = Get-Content -LiteralPath $configFile -Raw -Encoding UTF8 | ConvertFrom-Json
        if ($config -and $config.PSObject.Properties.Name -contains 'url' -and (Test-SipegUrl ([string]$config.url))) {
            return ([string]$config.url).Trim()
        }
    } catch { }
    return ''
}

function Save-Url([string]$Url) {
    if (-not (Test-SipegUrl $Url)) { throw 'Alamat bukan URL deployment Apps Script yang valid.' }
    [void](New-Item -ItemType Directory -Path $folder -Force)
    # Only the public deployment address is stored. Never save login credentials.
    @{ url = $Url.Trim() } | ConvertTo-Json -Compress | Set-Content -LiteralPath $configFile -Encoding UTF8
}

function New-DesktopShortcut {
    $desktop = [Environment]::GetFolderPath('DesktopDirectory')
    if (-not $desktop -or -not (Test-Path -LiteralPath $desktop -PathType Container)) {
        throw 'Folder Desktop tidak ditemukan.'
    }
    $batFile = Join-Path $PSScriptRoot 'SIPEG-KELAPA.bat'
    if (-not (Test-Path -LiteralPath $batFile -PathType Leaf)) { throw 'File SIPEG-KELAPA.bat tidak ditemukan.' }
    $shortcutPath = Join-Path $desktop 'SIPEG KELAPA.lnk'
    if (Test-Path -LiteralPath $shortcutPath) { throw 'Shortcut SIPEG KELAPA sudah ada di Desktop. Tidak ditimpa.' }
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut($shortcutPath)
    $shortcut.TargetPath = $batFile
    $shortcut.WorkingDirectory = $PSScriptRoot
    $shortcut.Description = 'Buka SIPEG KELAPA'
    $shortcut.IconLocation = "$env:SystemRoot\System32\shell32.dll,14"
    $shortcut.Save()
}

function Open-Sipeg([string]$Url) {
    if (-not (Test-SipegUrl $Url)) { throw 'Alamat aplikasi tidak valid. Buka pengaturan dan masukkan URL yang benar.' }
    # URL syntax is deliberately restricted above before passing it to a process.
    $edgePaths = @()
    foreach ($base in @(${env:ProgramFiles(x86)}, $env:ProgramFiles, $env:LOCALAPPDATA)) {
        if ($base) { $edgePaths += Join-Path $base 'Microsoft\Edge\Application\msedge.exe' }
    }
    $edge = $edgePaths | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
    if ($edge) {
        Start-Process -FilePath $edge -ArgumentList "--app=$Url" | Out-Null
    } else {
        Start-Process -FilePath $Url | Out-Null
    }
}

function Show-Setup([string]$CurrentUrl) {
    $form = New-Object System.Windows.Forms.Form
    $form.Text = $caption
    $form.ClientSize = New-Object System.Drawing.Size(620, 400)
    $form.MinimumSize = New-Object System.Drawing.Size(630, 435)
    $form.StartPosition = 'CenterScreen'
    $form.Font = New-Object System.Drawing.Font('Segoe UI', 9)
    $form.BackColor = [System.Drawing.Color]::White

    $title = New-Object System.Windows.Forms.Label
    $title.Text = 'Hubungkan SIPEG KELAPA'
    $title.Font = New-Object System.Drawing.Font('Segoe UI', 17, [System.Drawing.FontStyle]::Bold)
    $title.ForeColor = [System.Drawing.Color]::FromArgb(22, 41, 77)
    $title.Location = New-Object System.Drawing.Point(24, 18)
    $title.AutoSize = $true
    $form.Controls.Add($title)

    $description = New-Object System.Windows.Forms.Label
    $description.Location = New-Object System.Drawing.Point(27, 70)
    $description.Size = New-Object System.Drawing.Size(560, 91)
    $description.Text = "Peluncur ini membuka aplikasi di jendela Windows. Masukkan URL web app Google Apps Script yang sudah dipasang dan di-deploy oleh administrator.`r`n`r`nPeluncur ini belum memasang backend Google secara otomatis. Login dan izin Google tetap diperlukan. Gunakan data contoh saja."
    $form.Controls.Add($description)

    $label = New-Object System.Windows.Forms.Label
    $label.Text = 'URL deployment web app (berakhir dengan /exec)'
    $label.Location = New-Object System.Drawing.Point(27, 172)
    $label.AutoSize = $true
    $form.Controls.Add($label)

    $input = New-Object System.Windows.Forms.TextBox
    $input.Location = New-Object System.Drawing.Point(27, 197)
    $input.Size = New-Object System.Drawing.Size(565, 26)
    $input.Text = $CurrentUrl
    $form.Controls.Add($input)

    $example = New-Object System.Windows.Forms.Label
    $example.Location = New-Object System.Drawing.Point(27, 228)
    $example.Size = New-Object System.Drawing.Size(565, 35)
    $example.ForeColor = [System.Drawing.Color]::DimGray
    $example.Text = 'Gunakan URL deployment milik Anda. URL /dev atau URL dari situs lain tidak diterima.'
    $form.Controls.Add($example)

    $shortcutOption = New-Object System.Windows.Forms.CheckBox
    $shortcutOption.Text = 'Buat shortcut di Desktop (jangan pindahkan folder peluncur)'
    $shortcutOption.Location = New-Object System.Drawing.Point(27, 272)
    $shortcutOption.Size = New-Object System.Drawing.Size(550, 30)
    $desktopDir = [Environment]::GetFolderPath('DesktopDirectory')
    $shortcutOption.Checked = [bool]($desktopDir -and -not (Test-Path -LiteralPath (Join-Path $desktopDir 'SIPEG KELAPA.lnk')))
    $form.Controls.Add($shortcutOption)

    $cancel = New-Object System.Windows.Forms.Button
    $cancel.Text = 'Batal'
    $cancel.Location = New-Object System.Drawing.Point(387, 330)
    $cancel.Size = New-Object System.Drawing.Size(88, 34)
    $cancel.Add_Click({ $form.DialogResult = [System.Windows.Forms.DialogResult]::Cancel; $form.Close() })
    $form.Controls.Add($cancel)

    $save = New-Object System.Windows.Forms.Button
    $save.Text = 'Simpan dan buka'
    $save.Location = New-Object System.Drawing.Point(482, 330)
    $save.Size = New-Object System.Drawing.Size(110, 34)
    $save.BackColor = [System.Drawing.Color]::FromArgb(22, 41, 77)
    $save.ForeColor = [System.Drawing.Color]::White
    $save.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
    $save.Add_Click({
        $candidate = $input.Text.Trim()
        if (-not (Test-SipegUrl $candidate)) {
            Show-Message 'URL tidak valid. Masukkan URL HTTPS deployment Google Apps Script yang berakhir dengan /exec.' 'Warning'
            return
        }
        try {
            Save-Url $candidate
            if ($shortcutOption.Checked) {
                try { New-DesktopShortcut } catch { Show-Message "URL disimpan, tetapi shortcut tidak dibuat: $($_.Exception.Message)" 'Warning' }
            }
            $form.Tag = $candidate
            $form.DialogResult = [System.Windows.Forms.DialogResult]::OK
            $form.Close()
        } catch { Show-Message "Pengaturan tidak dapat disimpan: $($_.Exception.Message)" 'Error' }
    })
    $form.Controls.Add($save)
    $form.AcceptButton = $save
    $form.CancelButton = $cancel
    if ($form.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { return [string]$form.Tag }
    return ''
}

try {
    $url = Get-SavedUrl
    if ($Configure -or -not $url) { $url = Show-Setup $url }
    if ($url) { Open-Sipeg $url }
} catch {
    Show-Message "Tidak dapat membuka SIPEG KELAPA: $($_.Exception.Message)" 'Error'
    exit 1
}
