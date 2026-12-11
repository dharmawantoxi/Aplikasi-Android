param(
    [switch]$Configure,
    [switch]$SelfTest,
    [switch]$ReportLaunch,
    [switch]$ChooseProfile,
    [switch]$SelfTestProfileWindow
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# Only published Apps Script URLs are accepted. An optional numeric authuser
# selector is permitted; arbitrary query parameters, fragments and userinfo are not.
function Test-SipegUrl([string]$Value) {
    if ([string]::IsNullOrWhiteSpace($Value)) { return $false }
    $uri = $null
    if (-not [Uri]::TryCreate($Value.Trim(), [UriKind]::Absolute, [ref]$uri)) { return $false }
    if ($uri.Scheme -cne 'https' -or $uri.Host -cne 'script.google.com' -or
        -not $uri.IsDefaultPort -or $uri.UserInfo -or $uri.Fragment) { return $false }
    if ($uri.Query -and $uri.Query -cnotmatch '^\?authuser=(0|[1-9][0-9]?)$') { return $false }
    return $uri.AbsolutePath -cmatch '^/(?:a/macros/[A-Za-z0-9.-]+/)?(?:macros/)?s/[A-Za-z0-9_-]+/exec$' -and
        ($uri.AbsolutePath -cmatch '^/macros/s/' -or $uri.AbsolutePath -cmatch '^/a/macros/[A-Za-z0-9.-]+/s/')
}

# Source paths are fixed to the extracted application root; no user-supplied
# paths or filenames are accepted by the clipboard helper.
function Get-BundledSourcePath([string]$Name) {
    $allowed = @('Code.gs', 'setup.gs', 'index.html', 'appsscript.json')
    if ($allowed -cnotcontains $Name) { throw 'Berkas tidak dikenal.' }
    $appRoot = Split-Path -Parent $PSScriptRoot
    $path = Join-Path $appRoot $Name
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
        throw "Berkas $Name tidak ditemukan. Ekstrak seluruh isi ZIP, bukan hanya folder Windows."
    }
    return $path
}

# Use the installed Chrome executable with its existing user data; do not
# force Edge or create a separate profile. --app opens a standalone window.
function Get-ChromePath {
    $candidates = @()
    foreach ($key in @(
        'HKCU:\Software\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe',
        'HKLM:\Software\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe',
        'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe'
    )) {
        try {
            $item = Get-Item -LiteralPath $key -ErrorAction Stop
            $path = [string]$item.GetValue('')
            if ($path) { $candidates += $path.Trim('"') }
        } catch { }
    }
    foreach ($base in @($env:LOCALAPPDATA, $env:ProgramFiles, ${env:ProgramFiles(x86)})) {
        if ($base) { $candidates += (Join-Path $base 'Google\Chrome\Application\chrome.exe') }
    }
    foreach ($path in $candidates) {
        if ([System.IO.Path]::GetFileName($path) -ieq 'chrome.exe' -and (Test-Path -LiteralPath $path -PathType Leaf)) { return $path }
    }
    return ''
}

# Only standard Chrome profile directory names are accepted. The user's
# existing Chrome data stays in its original location; no profile is created.
function Test-ChromeProfileName([string]$Name) {
    return $Name -cmatch '^(?:Default|Profile [1-9][0-9]{0,5})$'
}
function Get-ChromeUserDataRoot {
    if (-not $env:LOCALAPPDATA) { return '' }
    return (Join-Path $env:LOCALAPPDATA 'Google\Chrome\User Data')
}
function Get-ChromeProfileSnapshot([string]$Root) {
    $list = @(); $last = ''; $cache = $null
    if (-not $Root -or -not (Test-Path -LiteralPath $Root -PathType Container)) { return @{ Profiles = @(); Last = '' } }
    $statePath = Join-Path $Root 'Local State'
    try {
        if ((Test-Path -LiteralPath $statePath -PathType Leaf) -and (Get-Item -LiteralPath $statePath).Length -le 4194304) {
            $state = Get-Content -LiteralPath $statePath -Raw -Encoding UTF8 | ConvertFrom-Json
            if ($state -and $state.PSObject.Properties['profile'] -and $state.profile) {
                if ($state.profile.PSObject.Properties['last_used']) { $last = [string]$state.profile.last_used }
                if ($state.profile.PSObject.Properties['info_cache']) { $cache = $state.profile.info_cache }
            }
        }
    } catch { $last = ''; $cache = $null }
    foreach ($dir in @(Get-ChildItem -LiteralPath $Root -Directory -ErrorAction SilentlyContinue | Sort-Object Name)) {
        if (-not (Test-ChromeProfileName $dir.Name)) { continue }
        $label = $dir.Name
        if ($cache -and $cache.PSObject.Properties[$dir.Name]) {
            $details = $cache.PSObject.Properties[$dir.Name].Value
            if ($details -and $details.PSObject.Properties['name'] -and $details.name) {
                $label = ([string]$details.name).Replace("`r",' ').Replace("`n",' ')
                if ($label.Length -gt 100) { $label = $label.Substring(0,100) }
                $label = "$label ($($dir.Name))"
            }
            # Email is only displayed locally for recognition, never persisted or sent.
            if ($details -and $details.PSObject.Properties['user_name'] -and $details.user_name) {
                $account = ([string]$details.user_name).Replace("`r",' ').Replace("`n",' ')
                if ($account.Length -gt 120) { $account = $account.Substring(0,120) }
                $label += " - $account"
            }
        }
        $list += [pscustomobject]@{ Directory = $dir.Name; Display = $label }
    }
    if (-not (Test-ChromeProfileName $last) -or -not @($list | Where-Object { $_.Directory -ceq $last }).Count) { $last = '' }
    return @{ Profiles = @($list); Last = $last }
}
function Get-AutomaticChromeProfile($Snapshot) {
    if ($Snapshot.Last) { return [string]$Snapshot.Last }
    if (@($Snapshot.Profiles).Count -eq 1) { return [string]$Snapshot.Profiles[0].Directory }
    return ''
}
function Read-LauncherConfig {
    if (-not (Test-Path -LiteralPath $configFile -PathType Leaf)) { return $null }
    try { return (Get-Content -LiteralPath $configFile -Raw -Encoding UTF8 | ConvertFrom-Json) } catch { return $null }
}
function Get-SavedUrl {
    $config = Read-LauncherConfig
    if ($config -and $config.PSObject.Properties['url'] -and (Test-SipegUrl ([string]$config.url))) { return ([string]$config.url).Trim() }
    return ''
}
function Get-SavedChromeProfile {
    $config = Read-LauncherConfig
    if ($config -and $config.PSObject.Properties['chrome_profile']) { return [string]$config.chrome_profile }
    return ''
}
function Save-Url([string]$Url, [string]$Profile = '') {
    if (-not (Test-SipegUrl $Url)) { throw 'Alamat bukan URL deployment Apps Script yang valid.' }
    if ($Profile -and -not (Test-ChromeProfileName $Profile)) { throw 'Profil Chrome tidak valid.' }
    $root = Get-ChromeUserDataRoot
    if ($Profile -and (-not $root -or -not (Test-Path -LiteralPath (Join-Path $root $Profile) -PathType Container))) { throw 'Profil Chrome tidak ditemukan. Pilih kembali profil di pengaturan.' }
    [void](New-Item -ItemType Directory -Path (Split-Path -Parent $configFile) -Force)
    $existing = Read-LauncherConfig; $data = @{}
    if ($existing) { foreach ($prop in $existing.PSObject.Properties) { $data[$prop.Name] = $prop.Value } }
    $data.url = $Url.Trim(); $data.chrome_profile = $Profile
    # Save only the profile directory identifier, not names, email or passwords.
    $data | ConvertTo-Json -Depth 20 -Compress | Set-Content -LiteralPath $configFile -Encoding UTF8
}

function Open-Sipeg([string]$Url, [string]$Profile = '') {
    if (-not (Test-SipegUrl $Url)) { throw 'Alamat aplikasi tidak valid. Buka pengaturan dan masukkan URL yang benar.' }
    $chrome = Get-ChromePath
    if (-not $chrome) { throw 'Google Chrome tidak ditemukan. Instal Chrome untuk membuka jendela aplikasi.' }
    # Prefer the saved profile, otherwise Chrome's last used profile. Profile
    # names are validated and paths must already exist; never create a new one.
    $root = Get-ChromeUserDataRoot
    if (-not $Profile) { $Profile = Get-AutomaticChromeProfile (Get-ChromeProfileSnapshot $root) }
    $arguments = @()
    if ($Profile) {
        if (-not (Test-ChromeProfileName $Profile) -or -not $root -or -not (Test-Path -LiteralPath (Join-Path $root $Profile) -PathType Container)) { throw 'Profil Chrome tersimpan tidak tersedia. Pilih kembali profil pada Pengaturan.' }
        $arguments += "--profile-directory=`"$Profile`""
    }
    $arguments += "--app=$($Url.Trim())"
    Start-Process -FilePath $chrome -ArgumentList $arguments -ErrorAction Stop | Out-Null
}

function Open-SipegInBrowser([string]$Url) {
    if (-not (Test-SipegUrl $Url)) { throw 'Alamat aplikasi tidak valid. Buka pengaturan dan masukkan URL yang benar.' }
    Start-Process -FilePath ($Url.Trim()) -ErrorAction Stop | Out-Null
}

# Code 10 is only returned to the EXE when an opening request was dispatched.
# Old BAT callers continue to receive the conventional successful exit code 0.
function Get-LaunchResult([bool]$Launched, [bool]$Report) {
    if ($Launched -and $Report) { return 10 }
    return 0
}

if ($SelfTest) {
    $cases = @(
        @{ Url = 'https://script.google.com/macros/s/AKfycb-123_ABC/exec'; Valid = $true },
        @{ Url = 'https://script.google.com/a/macros/example.org/s/AKfycb-123/exec'; Valid = $true },
        @{ Url = 'https://script.google.com/macros/s/abc/exec?authuser=1'; Valid = $true },
        @{ Url = 'https://script.google.com/a/macros/example.org/s/abc/exec?authuser=0'; Valid = $true },
        @{ Url = 'https://script.google.com/macros/s/abc/exec?authuser=1&next=evil'; Valid = $false },
        @{ Url = 'https://script.google.com/macros/s/abc/exec?authuser=person@example.com'; Valid = $false },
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
    foreach ($name in @('Code.gs', 'setup.gs', 'index.html', 'appsscript.json')) {
        if (-not (Test-Path -LiteralPath (Get-BundledSourcePath $name) -PathType Leaf)) { throw "Berkas tidak ditemukan: $name" }
    }
    $rejected = $false
    try { [void](Get-BundledSourcePath '../Code.gs') } catch { $rejected = $true }
    if (-not $rejected) { throw 'Tes pembatasan nama berkas gagal.' }
    # Mock browser and Chrome profile data: do not touch real user profiles.
    function Get-ChromePath { return $script:SelfTestChrome }
    function Get-ChromeUserDataRoot { return $script:SelfTestRoot }
    function Start-Process { [CmdletBinding()] param([string]$FilePath, [string[]]$ArgumentList); $script:SelfTestFile = $FilePath; $script:SelfTestArgs = $ArgumentList }
    $script:SelfTestRoot = Join-Path ([System.IO.Path]::GetTempPath()) ('santan-profile-test-' + [Guid]::NewGuid().ToString('N'))
    [void](New-Item -ItemType Directory -Path $script:SelfTestRoot)
    try {
    $script:SelfTestChrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
    $script:SelfTestFile = ''; $script:SelfTestArgs = @()
    Open-Sipeg 'https://script.google.com/macros/s/abc/exec?authuser=1'
    if ($script:SelfTestFile -cne $script:SelfTestChrome -or $script:SelfTestArgs.Count -ne 1 -or $script:SelfTestArgs[0] -cne '--app=https://script.google.com/macros/s/abc/exec?authuser=1') { throw 'Tes jendela aplikasi gagal.' }
    $script:SelfTestFile = ''
    $blocked = $false
    try { Open-Sipeg 'https://example.com/exec' } catch { $blocked = $true }
    if (-not $blocked -or $script:SelfTestFile) { throw 'Tes pembatasan peluncuran gagal.' }
    $script:SelfTestChrome = ''; $blocked = $false
    try { Open-Sipeg 'https://script.google.com/macros/s/abc/exec' } catch { $blocked = $true }
    if (-not $blocked -or $script:SelfTestFile) { throw 'Tes Chrome tidak ditemukan gagal.' }
    Open-SipegInBrowser 'https://script.google.com/macros/s/abc/exec'
    if ($script:SelfTestFile -cne 'https://script.google.com/macros/s/abc/exec') { throw 'Tes browser cadangan gagal.' }
    # Cold start: use Chrome's existing last-used profile without starting a
    # separate browser, and preserve old configuration and unrelated fields.
    [void](New-Item -ItemType Directory -Path (Join-Path $script:SelfTestRoot 'Default'))
    [void](New-Item -ItemType Directory -Path (Join-Path $script:SelfTestRoot 'Profile 2'))
    [void](New-Item -ItemType Directory -Path (Join-Path $script:SelfTestRoot 'Guest Profile'))
    $state = '{"profile":{"last_used":"Profile 2","info_cache":{"Default":{"name":"Personal"},"Profile 2":{"name":"Work","user_name":"work@example.test"}}}}'
    [IO.File]::WriteAllText((Join-Path $script:SelfTestRoot 'Local State'), $state, [Text.Encoding]::UTF8)
    $snapshot = Get-ChromeProfileSnapshot $script:SelfTestRoot
    if (@($snapshot.Profiles).Count -ne 2 -or $snapshot.Last -cne 'Profile 2') { throw 'Tes daftar profil gagal.' }
    if ((Get-AutomaticChromeProfile $snapshot) -cne 'Profile 2') { throw 'Tes profil terakhir gagal.' }
    $script:SelfTestChrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
    $script:SelfTestFile = ''; $script:SelfTestArgs = @()
    Open-Sipeg 'https://script.google.com/macros/s/abc/exec?authuser=1'
    if ($script:SelfTestArgs.Count -ne 2 -or $script:SelfTestArgs[0] -cne '--profile-directory="Profile 2"' -or $script:SelfTestArgs[1] -cne '--app=https://script.google.com/macros/s/abc/exec?authuser=1') { throw 'Tes pembukaan profil terakhir gagal.' }
    Open-Sipeg 'https://script.google.com/macros/s/abc/exec' 'Default'
    if ($script:SelfTestArgs[0] -cne '--profile-directory="Default"') { throw 'Tes profil pilihan gagal.' }
    foreach ($bad in @('Profile 0','Profile 1" --guest','../Default','Profile 99')) {
        $script:SelfTestFile = ''; $blocked = $false
        try { Open-Sipeg 'https://script.google.com/macros/s/abc/exec' $bad } catch { $blocked = $true }
        if (-not $blocked -or $script:SelfTestFile) { throw 'Tes penolakan profil gagal.' }
    }
    $script:configFile = Join-Path $script:SelfTestRoot 'config\launcher.json'
    [void](New-Item -ItemType Directory -Path (Split-Path -Parent $script:configFile))
    '{"url":"https://script.google.com/macros/s/old/exec","extra":"keep"}' | Set-Content -LiteralPath $script:configFile -Encoding UTF8
    if ((Get-SavedUrl) -cne 'https://script.google.com/macros/s/old/exec' -or (Get-SavedChromeProfile) -cne '') { throw 'Tes kompatibilitas konfigurasi lama gagal.' }
    Save-Url 'https://script.google.com/macros/s/new/exec' 'Profile 2'
    $saved = Get-Content -LiteralPath $script:configFile -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($saved.url -cne 'https://script.google.com/macros/s/new/exec' -or $saved.chrome_profile -cne 'Profile 2' -or $saved.extra -cne 'keep') { throw 'Tes penyimpanan profil gagal.' }
    if ((Get-Content -LiteralPath $script:configFile -Raw -Encoding UTF8) -match 'work@example.test') { throw 'Akun tidak boleh disimpan pada konfigurasi.' }
    $badState = '{"profile":{"last_used":"../../outside"}}'
    [IO.File]::WriteAllText((Join-Path $script:SelfTestRoot 'Local State'), $badState, [Text.Encoding]::UTF8)
    $snapshot = Get-ChromeProfileSnapshot $script:SelfTestRoot
    if ($snapshot.Last -or (Get-AutomaticChromeProfile $snapshot)) { throw 'Tes profil otomatis ambigu gagal.' }
    Remove-Item -LiteralPath (Join-Path $script:SelfTestRoot 'Profile 2') -Force
    $snapshot = Get-ChromeProfileSnapshot $script:SelfTestRoot
    if ((Get-AutomaticChromeProfile $snapshot) -cne 'Default') { throw 'Tes satu profil gagal.' }
    foreach ($case in @(
        @{ Launched = $true; Report = $true; Code = 10 },
        @{ Launched = $false; Report = $true; Code = 0 },
        @{ Launched = $true; Report = $false; Code = 0 },
        @{ Launched = $false; Report = $false; Code = 0 }
    )) {
        if ((Get-LaunchResult $case.Launched $case.Report) -ne $case.Code) { throw 'Tes status peluncuran gagal.' }
    }
    Write-Output 'Tes validasi URL, profil Chrome, status peluncuran dan berkas bawaan berhasil.'
    } finally { if (Test-Path -LiteralPath $script:SelfTestRoot) { Remove-Item -LiteralPath $script:SelfTestRoot -Recurse -Force } }
    exit 0
}

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$caption = 'SANTAN KELAPA - Peluncur Windows'
$folder = Join-Path $env:LOCALAPPDATA 'SIPEG-KELAPA'
$configFile = Join-Path $folder 'launcher.json'

function Show-Message([string]$Text, [string]$Kind = 'Information') {
    [void][System.Windows.Forms.MessageBox]::Show($Text, $caption, 'OK', $Kind)
}

function New-DesktopShortcut([bool]$ReplaceExisting = $false) {
    $desktop = [Environment]::GetFolderPath('DesktopDirectory')
    if (-not $desktop -or -not (Test-Path -LiteralPath $desktop -PathType Container)) {
        throw 'Folder Desktop tidak ditemukan.'
    }
    # EXE sets this only in the child process; old BAT packages still work.
    $target = $env:SANTAN_EXE_PATH
    if (-not $target -or [IO.Path]::GetExtension($target) -ine '.exe' -or -not (Test-Path -LiteralPath $target -PathType Leaf)) {
        $target = Join-Path $PSScriptRoot 'SANTAN-KELAPA.bat'
        if (-not (Test-Path -LiteralPath $target -PathType Leaf)) { $target = Join-Path $PSScriptRoot 'SIPEG-KELAPA.bat' }
    }
    if (-not (Test-Path -LiteralPath $target -PathType Leaf)) { throw 'File peluncur SANTAN KELAPA tidak ditemukan.' }
    $shortcutPath = Join-Path $desktop 'SANTAN KELAPA.lnk'
    if ((Test-Path -LiteralPath $shortcutPath) -and -not $ReplaceExisting) { throw 'Shortcut SANTAN KELAPA sudah ada di Desktop. Tidak ditimpa.' }
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut($shortcutPath)
    $shortcut.TargetPath = $target
    $shortcut.WorkingDirectory = Split-Path -Parent $target
    $shortcut.Description = 'Buka SANTAN KELAPA'
    $iconFile = Join-Path $PSScriptRoot 'santan.ico'
    if ([IO.Path]::GetExtension($target) -ieq '.exe') { $shortcut.IconLocation = "$target,0" }
    elseif (Test-Path -LiteralPath $iconFile -PathType Leaf) { $shortcut.IconLocation = "$iconFile,0" }
    else { $shortcut.IconLocation = "$env:SystemRoot\System32\shell32.dll,14" }
    $shortcut.Save()
}


# This wizard is a guide, not an installer: Google authentication and the
# Apps Script editor remain in the system browser. It reads only bundled source.
function Get-BundledSourceText([string]$Name) {
    if ($Name -ceq 'Code.gs + setup.gs') { $names = @('Code.gs', 'setup.gs') }
    else { $names = @($Name) }
    [string[]]$parts = @()
    foreach ($item in $names) {
        $path = Get-BundledSourcePath $item
        $text = [System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8)
        if ([string]::IsNullOrWhiteSpace($text)) { throw "Berkas $item kosong." }
        $parts += $text
    }
    return [string]::Join("`r`n`r`n", $parts)
}
function Copy-BundledSource([string]$Name) {
    [System.Windows.Forms.Clipboard]::SetText((Get-BundledSourceText $Name))
}

function Show-InstallWizard([string]$ExistingUrl, [System.Windows.Forms.IWin32Window]$Owner) {
    $wizard = New-Object System.Windows.Forms.Form
    $wizard.Text = 'Panduan Pemasangan - SANTAN KELAPA'
    $wizard.ClientSize = New-Object System.Drawing.Size(690, 535)
    $wizard.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::FixedDialog
    $wizard.MaximizeBox = $false
    $wizard.MinimizeBox = $false
    $wizard.StartPosition = 'CenterParent'
    $wizard.Font = New-Object System.Drawing.Font('Segoe UI', 9)
    $wizard.BackColor = [System.Drawing.Color]::White

    $heading = New-Object System.Windows.Forms.Label
    $heading.Text = 'Panduan pemasangan Google'
    $heading.Font = New-Object System.Drawing.Font('Segoe UI', 15, [System.Drawing.FontStyle]::Bold)
    $heading.ForeColor = [System.Drawing.Color]::FromArgb(22, 41, 77)
    $heading.Location = New-Object System.Drawing.Point(20, 14)
    $heading.AutoSize = $true
    $wizard.Controls.Add($heading)

    $intro = New-Object System.Windows.Forms.Label
    $intro.Text = 'Satu tempat untuk petunjuk dan berkas. Langkah Google tetap dilakukan di browser.'
    $intro.Location = New-Object System.Drawing.Point(22, 50)
    $intro.Size = New-Object System.Drawing.Size(645, 35)
    $wizard.Controls.Add($intro)

    $tabs = New-Object System.Windows.Forms.TabControl
    $tabs.Location = New-Object System.Drawing.Point(20, 88)
    $tabs.Size = New-Object System.Drawing.Size(650, 385)
    $wizard.Controls.Add($tabs)

    $page1 = New-Object System.Windows.Forms.TabPage
    $page1.Text = '1. Spreadsheet'
    $tabs.TabPages.Add($page1)
    $step1 = New-Object System.Windows.Forms.Label
    $step1.Location = New-Object System.Drawing.Point(18, 18)
    $step1.Size = New-Object System.Drawing.Size(595, 188)
    $step1.Text = "1. Klik tombol di bawah untuk membuka Google Sheets di browser.`r`n`r`n2. Login ke akun Google yang akan menjadi pemilik database, lalu buat spreadsheet kosong khusus pengujian.`r`n`r`n3. Di spreadsheet itu pilih Ekstensi > Apps Script. Jendela editor akan terbuka di browser.`r`n`r`n4. Kembali ke panduan ini, lalu pilih tab 2. Berkas.`r`n`r`nGunakan data fiktif. Sistem ini belum siap untuk data pegawai nyata."
    $page1.Controls.Add($step1)
    $openSheet = New-Object System.Windows.Forms.Button
    $openSheet.Text = 'Buka Google Sheets baru'
    $openSheet.Location = New-Object System.Drawing.Point(20, 220)
    $openSheet.Size = New-Object System.Drawing.Size(200, 35)
    $openSheet.Add_Click({
        try { Start-Process -FilePath 'https://sheets.google.com/create' | Out-Null }
        catch { Show-Message "Browser tidak dapat dibuka: $($_.Exception.Message)" 'Error' }
    })
    $page1.Controls.Add($openSheet)

    $page2 = New-Object System.Windows.Forms.TabPage
    $page2.Text = '2. Berkas'
    $tabs.TabPages.Add($page2)
    $step2 = New-Object System.Windows.Forms.Label
    $step2.Location = New-Object System.Drawing.Point(18, 14)
    $step2.Size = New-Object System.Drawing.Size(595, 111)
    $step2.Text = "Untuk PROYEK BARU: klik SALIN lalu tempel ke file yang sesuai di editor. Code.gs sudah berisi backend dan installer; jangan membuat setup.gs lagi.`r`n`r`nUntuk appsscript.json: Project Settings > centang Show appsscript.json. Simpan semua file setelah ditempel."
    $page2.Controls.Add($step2)
    $fileSpecs = @(
        @{ Name = 'Code.gs + setup.gs'; Label = 'Code.gs  -  tempel backend + installer ke Code.gs' },
        @{ Name = 'index.html'; Label = 'index.html  -  buat file HTML baru bernama index' },
        @{ Name = 'appsscript.json'; Label = 'appsscript.json  -  file manifest di editor' }
    )
    for ($i = 0; $i -lt $fileSpecs.Count; $i++) {
        $fileSpec = $fileSpecs[$i]
        $copy = New-Object System.Windows.Forms.Button
        $copy.Text = 'Salin'
        $copy.Tag = $fileSpec.Name
        $copy.Location = New-Object System.Drawing.Point(20, (130 + $i * 45))
        $copy.Size = New-Object System.Drawing.Size(85, 32)
        $copy.Add_Click({
            param($sender, $eventArgs)
            try {
                Copy-BundledSource ([string]$sender.Tag)
                $copyStatus.Text = "Isi $($sender.Tag) disalin. Tempel ke file yang sesuai di editor."
            } catch { Show-Message "Tidak dapat menyalin berkas: $($_.Exception.Message)" 'Error' }
        })
        $page2.Controls.Add($copy)
        $fileLabel = New-Object System.Windows.Forms.Label
        $fileLabel.Text = $fileSpec.Label
        $fileLabel.Location = New-Object System.Drawing.Point(118, (136 + $i * 45))
        $fileLabel.Size = New-Object System.Drawing.Size(490, 30)
        $page2.Controls.Add($fileLabel)
    }
    $copyStatus = New-Object System.Windows.Forms.Label
    $copyStatus.Location = New-Object System.Drawing.Point(20, 312)
    $copyStatus.Size = New-Object System.Drawing.Size(585, 30)
    $copyStatus.ForeColor = [System.Drawing.Color]::FromArgb(25, 105, 64)
    $page2.Controls.Add($copyStatus)

    $page3 = New-Object System.Windows.Forms.TabPage
    $page3.Text = '3. Instalasi dan URL'
    $tabs.TabPages.Add($page3)
    $step3 = New-Object System.Windows.Forms.Label
    $step3.Location = New-Object System.Drawing.Point(18, 14)
    $step3.Size = New-Object System.Drawing.Size(600, 221)
    $step3.Text = "1. Kembali ke spreadsheet dan muat ulang halaman. Pilih SANTAN KELAPA > Instalasi awal.`r`n`r`n2. Tinjau dan setujui izin Google. Saat diminta, buat password awal unik minimal 6 karakter. Username adalah superadmin.`r`n`r`n3. Kembali ke editor Apps Script: Deploy > New deployment > Web app. Pilih Execute as: Me. Atur siapa yang dapat membuka web app sesuai kebijakan instansi; lihat README bagian akses pegawai.`r`n`r`n4. Deploy, salin URL web app yang berakhir dengan /exec, lalu tempel di bawah. Jangan memasukkan password di sini."
    $page3.Controls.Add($step3)
    $urlLabel = New-Object System.Windows.Forms.Label
    $urlLabel.Text = 'URL deployment web app (/exec)'
    $urlLabel.Location = New-Object System.Drawing.Point(20, 243)
    $urlLabel.AutoSize = $true
    $page3.Controls.Add($urlLabel)
    $urlInput = New-Object System.Windows.Forms.TextBox
    $urlInput.Location = New-Object System.Drawing.Point(20, 268)
    $urlInput.Size = New-Object System.Drawing.Size(590, 26)
    $urlInput.Text = $ExistingUrl
    $page3.Controls.Add($urlInput)
    $accept = New-Object System.Windows.Forms.Button
    $accept.Text = 'Gunakan URL ini'
    $accept.Location = New-Object System.Drawing.Point(455, 306)
    $accept.Size = New-Object System.Drawing.Size(155, 34)
    $accept.Add_Click({
        $value = $urlInput.Text.Trim()
        if (-not (Test-SipegUrl $value)) {
            Show-Message 'Masukkan URL deployment HTTPS Google Apps Script /exec. Hanya parameter authuser berupa angka yang diperbolehkan.' 'Warning'
            return
        }
        $wizard.Tag = $value
        $wizard.DialogResult = [System.Windows.Forms.DialogResult]::OK
        $wizard.Close()
    })
    $page3.Controls.Add($accept)

    $closeWizard = New-Object System.Windows.Forms.Button
    $closeWizard.Text = 'Tutup panduan'
    $closeWizard.Location = New-Object System.Drawing.Point(535, 487)
    $closeWizard.Size = New-Object System.Drawing.Size(135, 32)
    $closeWizard.Add_Click({ $wizard.DialogResult = [System.Windows.Forms.DialogResult]::Cancel; $wizard.Close() })
    $wizard.Controls.Add($closeWizard)
    $wizard.CancelButton = $closeWizard
    if ($wizard.ShowDialog($Owner) -eq [System.Windows.Forms.DialogResult]::OK) { return [string]$wizard.Tag }
    return ''
}

function Show-Setup([string]$CurrentUrl, [string]$SavedProfile) {
    $form = New-Object System.Windows.Forms.Form
    $form.Text = $caption
    if ($env:SANTAN_EXE_PATH -and (Test-Path -LiteralPath $env:SANTAN_EXE_PATH -PathType Leaf)) {
        try { $form.Icon = [System.Drawing.Icon]::ExtractAssociatedIcon($env:SANTAN_EXE_PATH) } catch { }
    }
    $form.ClientSize = New-Object System.Drawing.Size(620, 540)
    $form.MinimumSize = New-Object System.Drawing.Size(630, 575)
    $form.StartPosition = 'CenterScreen'
    $form.Font = New-Object System.Drawing.Font('Segoe UI', 9)
    $form.BackColor = [System.Drawing.Color]::White

    $title = New-Object System.Windows.Forms.Label
    $title.Text = 'Hubungkan SANTAN KELAPA'
    $title.Font = New-Object System.Drawing.Font('Segoe UI', 17, [System.Drawing.FontStyle]::Bold)
    $title.ForeColor = [System.Drawing.Color]::FromArgb(22, 41, 77)
    $title.Location = New-Object System.Drawing.Point(24, 18)
    $title.AutoSize = $true
    $form.Controls.Add($title)

    $description = New-Object System.Windows.Forms.Label
    $description.Location = New-Object System.Drawing.Point(27, 70)
    $description.Size = New-Object System.Drawing.Size(560, 91)
    $description.Text = "Aplikasi dibuka dalam jendela terpisah menggunakan Google Chrome dan profil Chrome yang dipilih. Untuk mengganti akun atau spreadsheet, masukkan URL deployment barunya di bawah.`r`n`r`nJika belum memiliki URL, gunakan Panduan Setup Google. Gunakan data contoh saja."
    $form.Controls.Add($description)

    $guidedButton = New-Object System.Windows.Forms.Button
    $guidedButton.Text = 'Buka Panduan Setup Google'
    $guidedButton.Location = New-Object System.Drawing.Point(27, 167)
    $guidedButton.Size = New-Object System.Drawing.Size(220, 32)
    $guidedButton.Add_Click({
        try {
            $chosen = Show-InstallWizard $urlBox.Text $form
            if ($chosen) { $urlBox.Text = $chosen }
        } catch { Show-Message "Panduan tidak dapat dibuka: $($_.Exception.Message)" 'Error' }
    })
    $form.Controls.Add($guidedButton)

    $label = New-Object System.Windows.Forms.Label
    $label.Text = 'Sudah punya URL deployment web app (/exec)?'
    $label.Location = New-Object System.Drawing.Point(27, 216)
    $label.AutoSize = $true
    $form.Controls.Add($label)

    $urlBox = New-Object System.Windows.Forms.TextBox
    $urlBox.Location = New-Object System.Drawing.Point(27, 241)
    $urlBox.Size = New-Object System.Drawing.Size(565, 26)
    $urlBox.Text = $CurrentUrl
    $form.Controls.Add($urlBox)

    $example = New-Object System.Windows.Forms.Label
    $example.Location = New-Object System.Drawing.Point(27, 272)
    $example.Size = New-Object System.Drawing.Size(565, 35)
    $example.ForeColor = [System.Drawing.Color]::DimGray
    $example.Text = 'Gunakan URL web app /exec. Jika perlu, ?authuser=0 atau ?authuser=1 dapat disertakan.'
    $form.Controls.Add($example)

    $profileLabel = New-Object System.Windows.Forms.Label
    $profileLabel.Text = 'Profil Chrome yang digunakan untuk aplikasi'
    $profileLabel.Location = New-Object System.Drawing.Point(27, 310)
    $profileLabel.AutoSize = $true
    $form.Controls.Add($profileLabel)
    $profiles = Get-ChromeProfileSnapshot (Get-ChromeUserDataRoot)
    $profileBox = New-Object System.Windows.Forms.ComboBox
    $profileBox.Location = New-Object System.Drawing.Point(27, 335)
    $profileBox.Size = New-Object System.Drawing.Size(565, 28)
    $profileBox.DropDownStyle = [System.Windows.Forms.ComboBoxStyle]::DropDownList
    $profileBox.DisplayMember = 'Display'
    [void]$profileBox.Items.Add([pscustomobject]@{Directory=''; Display='Otomatis (profil terakhir Chrome)'})
    $selected = 0
    foreach ($item in $profiles.Profiles) {
        [void]$profileBox.Items.Add($item)
        if ($SavedProfile -ceq $item.Directory) { $selected = $profileBox.Items.Count - 1 }
    }
    if ($SavedProfile -and $selected -eq 0) {
        [void]$profileBox.Items.Add([pscustomobject]@{Directory=$SavedProfile; Display='Profil tersimpan tidak ditemukan - pilih profil lain'})
        $selected = $profileBox.Items.Count - 1
    }
    $profileBox.SelectedIndex = $selected
    $form.Controls.Add($profileBox)

    $shortcutOption = New-Object System.Windows.Forms.CheckBox
    $shortcutOption.Text = 'Buat / perbarui shortcut SANTAN di Desktop'
    $shortcutOption.Location = New-Object System.Drawing.Point(27, 380)
    $shortcutOption.Size = New-Object System.Drawing.Size(550, 30)
    $desktopDir = [Environment]::GetFolderPath('DesktopDirectory')
    $shortcutOption.Checked = [bool]$desktopDir
    $form.Controls.Add($shortcutOption)

    $cancel = New-Object System.Windows.Forms.Button
    $cancel.Text = 'Batal'
    $cancel.Location = New-Object System.Drawing.Point(387, 462)
    $cancel.Size = New-Object System.Drawing.Size(88, 34)
    $cancel.Add_Click({ $form.DialogResult = [System.Windows.Forms.DialogResult]::Cancel; $form.Close() })
    $form.Controls.Add($cancel)

    $save = New-Object System.Windows.Forms.Button
    $save.Text = 'Simpan dan buka'
    $save.Location = New-Object System.Drawing.Point(482, 462)
    $save.Size = New-Object System.Drawing.Size(110, 34)
    $save.BackColor = [System.Drawing.Color]::FromArgb(22, 41, 77)
    $save.ForeColor = [System.Drawing.Color]::White
    $save.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
    $save.Add_Click({
        $candidate = $urlBox.Text.Trim()
        if (-not (Test-SipegUrl $candidate)) {
            Show-Message 'URL tidak valid. Masukkan URL HTTPS deployment Google Apps Script yang berakhir dengan /exec.' 'Warning'
            return
        }
        try {
            Save-Url $candidate ([string]$profileBox.SelectedItem.Directory)
            if ($shortcutOption.Checked) {
                try {
                    $shortcutPath = Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'SANTAN KELAPA.lnk'
                    $replace = $false
                    if (Test-Path -LiteralPath $shortcutPath) {
                        $answer = [System.Windows.Forms.MessageBox]::Show('Shortcut SANTAN KELAPA sudah ada. Perbarui agar menunjuk ke peluncur ini?', $caption, 'YesNo', 'Question')
                        $replace = $answer -eq [System.Windows.Forms.DialogResult]::Yes
                    }
                    if ($replace -or -not (Test-Path -LiteralPath $shortcutPath)) { New-DesktopShortcut $replace }
                } catch { Show-Message "URL disimpan, tetapi shortcut tidak diperbarui: $($_.Exception.Message)" 'Warning' }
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

# This is the first window shown by the EXE. The selected profile is an
# existing Chrome directory; account authentication remains Chrome's job.
function New-ProfilePicker($Snapshot, [string]$SavedProfile) {
    $form = New-Object System.Windows.Forms.Form
    $form.Text = 'SANTAN KELAPA - Pilih Profil Chrome'
    $form.StartPosition = 'CenterScreen'
    $form.ClientSize = New-Object System.Drawing.Size(560, 250)
    $form.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::FixedDialog
    $form.MaximizeBox = $false
    $form.Font = New-Object System.Drawing.Font('Segoe UI', 10)
    $form.BackColor = [System.Drawing.Color]::White
    if ($env:SANTAN_EXE_PATH -and (Test-Path -LiteralPath $env:SANTAN_EXE_PATH -PathType Leaf)) {
        try { $form.Icon = [System.Drawing.Icon]::ExtractAssociatedIcon($env:SANTAN_EXE_PATH) } catch { }
    }
    $label = New-Object System.Windows.Forms.Label
    $label.Text = 'Pilih profil Chrome untuk membuka SANTAN'
    $label.Location = New-Object System.Drawing.Point(20, 20)
    $label.Size = New-Object System.Drawing.Size(520, 26)
    $form.Controls.Add($label)
    $box = New-Object System.Windows.Forms.ComboBox
    $box.Name = 'profiles'
    $box.Location = New-Object System.Drawing.Point(20, 55)
    $box.Size = New-Object System.Drawing.Size(520, 28)
    $box.DropDownStyle = [System.Windows.Forms.ComboBoxStyle]::DropDownList
    $box.DisplayMember = 'Display'
    [void]$box.Items.Add([pscustomobject]@{Directory=''; Display='Otomatis (profil terakhir Chrome)'})
    $selected = 0
    foreach ($item in $Snapshot.Profiles) {
        [void]$box.Items.Add($item)
        if ($SavedProfile -ceq $item.Directory) { $selected = $box.Items.Count - 1 }
    }
    if ($SavedProfile -and $selected -eq 0) {
        [void]$box.Items.Add([pscustomobject]@{Directory=$SavedProfile; Display='Profil tersimpan tidak ditemukan - pilih profil lain'})
        $selected = $box.Items.Count - 1
    }
    $box.SelectedIndex = $selected
    $form.Controls.Add($box)
    $info = New-Object System.Windows.Forms.Label
    $info.Location = New-Object System.Drawing.Point(20, 96)
    $info.Size = New-Object System.Drawing.Size(520, 45)
    $info.Text = 'Pilih profil dengan akun Google yang diizinkan membuka web app. Pegawai tidak perlu akses spreadsheet.'
    $form.Controls.Add($info)
    $settings = New-Object System.Windows.Forms.Button
    $settings.Name = 'settings'
    $settings.Text = 'Pengaturan dan Panduan'
    $settings.Location = New-Object System.Drawing.Point(20, 167)
    $settings.Size = New-Object System.Drawing.Size(210, 38)
    $settings.Add_Click({ $owner = $this.FindForm(); $owner.DialogResult = [System.Windows.Forms.DialogResult]::Retry; $owner.Close() })
    $form.Controls.Add($settings)
    $cancel = New-Object System.Windows.Forms.Button
    $cancel.Name = 'cancel'
    $cancel.Text = 'Batal'
    $cancel.Location = New-Object System.Drawing.Point(330, 167)
    $cancel.Size = New-Object System.Drawing.Size(90, 38)
    $cancel.Add_Click({ $owner = $this.FindForm(); $owner.DialogResult = [System.Windows.Forms.DialogResult]::Cancel; $owner.Close() })
    $form.Controls.Add($cancel)
    $open = New-Object System.Windows.Forms.Button
    $open.Name = 'open'
    $open.Text = 'Buka'
    $open.Location = New-Object System.Drawing.Point(430, 167)
    $open.Size = New-Object System.Drawing.Size(110, 38)
    $open.BackColor = [System.Drawing.Color]::FromArgb(22, 41, 77)
    $open.ForeColor = [System.Drawing.Color]::White
    $open.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
    $open.Add_Click({
        $owner = $this.FindForm()
        $owner.Tag = [string]$owner.Controls['profiles'].SelectedItem.Directory
        $owner.DialogResult = [System.Windows.Forms.DialogResult]::OK
        $owner.Close()
    })
    $form.Controls.Add($open)
    $form.AcceptButton = $open
    $form.CancelButton = $cancel
    return $form
}
function Show-ProfilePicker {
    $form = New-ProfilePicker (Get-ChromeProfileSnapshot (Get-ChromeUserDataRoot)) (Get-SavedChromeProfile)
    try {
        $result = $form.ShowDialog()
        return @{ Result = $result; Profile = [string]$form.Tag }
    } finally { $form.Dispose() }
}

function Ask-OpenFallback([string]$Reason) {
    $answer = [System.Windows.Forms.MessageBox]::Show("Jendela aplikasi tidak dapat dimulai: $Reason`r`n`r`nBuka sementara di browser bawaan? Akun atau profil dapat berbeda.", $caption, 'YesNo', 'Warning')
    return $answer -eq [System.Windows.Forms.DialogResult]::Yes
}

# One launcher window only: return to the picker after a cancelled setup or a
# failed dispatch. The picker itself may be cancelled to exit without launching.
function Invoke-ProfileLaunchFlow {
    while ($true) {
        try { $choice = Show-ProfilePicker }
        catch { Show-Message "Tidak dapat menampilkan pemilih profil: $($_.Exception.Message)" 'Error'; return $false }
        try {
            if ($choice.Result -eq [System.Windows.Forms.DialogResult]::Cancel) { return $false }
            if ($choice.Result -ne [System.Windows.Forms.DialogResult]::OK -and $choice.Result -ne [System.Windows.Forms.DialogResult]::Retry) { return $false }
            $url = Get-SavedUrl
            $profile = if ($choice.Result -eq [System.Windows.Forms.DialogResult]::OK) { $choice.Profile } else { Get-SavedChromeProfile }
            if ($choice.Result -eq [System.Windows.Forms.DialogResult]::Retry -or -not $url) {
                $url = Show-Setup $url $profile
                if (-not $url) { continue }
                $profile = Get-SavedChromeProfile
            } else {
                Save-Url $url $profile
            }
            try { Open-Sipeg $url $profile; return $true }
            catch {
                if (Ask-OpenFallback $_.Exception.Message) { Open-SipegInBrowser $url; return $true }
            }
        } catch { Show-Message "Tidak dapat membuka SANTAN KELAPA: $($_.Exception.Message)" 'Error' }
    }
}

# Exercise real Windows Forms buttons using synthetic profile data only.
if ($SelfTestProfileWindow) {
    $sample = @{Profiles=@([pscustomobject]@{Directory='Default'; Display='Personal'}, [pscustomobject]@{Directory='Profile 2'; Display='Work'})}
    foreach ($case in @(
        @{Button='open'; Expected=[System.Windows.Forms.DialogResult]::OK},
        @{Button='settings'; Expected=[System.Windows.Forms.DialogResult]::Retry},
        @{Button='cancel'; Expected=[System.Windows.Forms.DialogResult]::Cancel}
    )) {
        $testForm = New-ProfilePicker $sample 'Profile 2'
        try {
            $testForm.Show(); [System.Windows.Forms.Application]::DoEvents()
            if ($testForm.Controls['profiles'].SelectedItem.Directory -cne 'Profile 2') { throw 'Tes profil terpilih gagal.' }
            $testForm.Controls[$case.Button].PerformClick(); [System.Windows.Forms.Application]::DoEvents()
            if ($testForm.DialogResult -ne $case.Expected) { throw 'Tes tombol pemilih profil gagal.' }
            if ($case.Button -eq 'open' -and $testForm.Tag -cne 'Profile 2') { throw 'Tes hasil pemilihan profil gagal.' }
        } finally { $testForm.Dispose() }
    }
    $testForm = New-ProfilePicker $sample 'Profile 9'
    try { if ($testForm.Controls['profiles'].SelectedItem.Directory -cne 'Profile 9') { throw 'Tes profil hilang gagal.' } } finally { $testForm.Dispose() }
    # Mock the complete chooser flow; no real config or browser is touched.
    & {
        function Show-ProfilePicker {
            if ($script:flowIndex -ge $script:flowChoices.Count) { throw 'Pilihan tes habis.' }
            $item = $script:flowChoices[$script:flowIndex]; $script:flowIndex++
            return $item
        }
        function Get-SavedUrl { return $script:flowUrl }
        function Get-SavedChromeProfile { return 'Default' }
        function Show-Setup([string]$Url, [string]$Profile) { $script:flowSetup++; return $script:flowSetupUrl }
        function Save-Url([string]$Url, [string]$Profile) {
            $script:flowSaves++
            if ($script:flowInvalid) { throw 'Profil hilang.' }
        }
        function Open-Sipeg([string]$Url, [string]$Profile) {
            $script:flowOpens++; $script:flowProfile = $Profile
            if ($script:flowFail) { throw 'Chrome gagal.' }
        }
        function Ask-OpenFallback([string]$Reason) { return $script:flowFallback }
        function Open-SipegInBrowser([string]$Url) { $script:flowBrowser++ }
        function Show-Message([string]$Text, [string]$Kind) { $script:flowErrors++ }
        function Reset-Flow {
            $script:flowIndex = 0; $script:flowUrl = 'https://script.google.com/macros/s/abc/exec'
            $script:flowSetupUrl = ''; $script:flowSetup = 0; $script:flowSaves = 0; $script:flowOpens = 0
            $script:flowProfile = ''; $script:flowFail = $false; $script:flowInvalid = $false
            $script:flowFallback = $false; $script:flowBrowser = 0; $script:flowErrors = 0
        }
        $openChoice = @{ Result=[System.Windows.Forms.DialogResult]::OK; Profile='Profile 2' }
        $settingsChoice = @{ Result=[System.Windows.Forms.DialogResult]::Retry; Profile='' }
        $cancelChoice = @{ Result=[System.Windows.Forms.DialogResult]::Cancel; Profile='' }
        Reset-Flow; $script:flowChoices = @($cancelChoice)
        if ((Invoke-ProfileLaunchFlow) -or $script:flowIndex -ne 1 -or $script:flowOpens -ne 0) { throw 'Tes batal pemilih gagal.' }
        Reset-Flow; $script:flowChoices = @($openChoice)
        if (-not (Invoke-ProfileLaunchFlow) -or $script:flowIndex -ne 1 -or $script:flowSaves -ne 1 -or $script:flowOpens -ne 1 -or $script:flowProfile -cne 'Profile 2') { throw 'Tes pembukaan dari pemilih gagal.' }
        Reset-Flow; $script:flowChoices = @($settingsChoice, $cancelChoice)
        if ((Invoke-ProfileLaunchFlow) -or $script:flowIndex -ne 2 -or $script:flowSetup -ne 1 -or $script:flowOpens -ne 0) { throw 'Tes batal pengaturan gagal.' }
        Reset-Flow; $script:flowChoices = @($settingsChoice); $script:flowSetupUrl = $script:flowUrl
        if (-not (Invoke-ProfileLaunchFlow) -or $script:flowOpens -ne 1 -or $script:flowProfile -cne 'Default') { throw 'Tes simpan pengaturan gagal.' }
        Reset-Flow; $script:flowChoices = @($openChoice); $script:flowUrl = ''; $script:flowSetupUrl = 'https://script.google.com/macros/s/new/exec'
        if (-not (Invoke-ProfileLaunchFlow) -or $script:flowSetup -ne 1 -or $script:flowOpens -ne 1) { throw 'Tes setup pertama gagal.' }
        Reset-Flow; $script:flowChoices = @($openChoice, $cancelChoice); $script:flowFail = $true
        if ((Invoke-ProfileLaunchFlow) -or $script:flowIndex -ne 2 -or $script:flowOpens -ne 1 -or $script:flowBrowser -ne 0) { throw 'Tes ulang setelah gagal gagal.' }
        Reset-Flow; $script:flowChoices = @($openChoice); $script:flowFail = $true; $script:flowFallback = $true
        if (-not (Invoke-ProfileLaunchFlow) -or $script:flowBrowser -ne 1) { throw 'Tes persetujuan browser cadangan gagal.' }
        Reset-Flow; $script:flowChoices = @($openChoice, $cancelChoice); $script:flowInvalid = $true
        if ((Invoke-ProfileLaunchFlow) -or $script:flowIndex -ne 2 -or $script:flowOpens -ne 0 -or $script:flowErrors -ne 1) { throw 'Tes profil tidak tersedia gagal.' }
    }
    Write-Output 'Tes jendela pemilih profil berhasil.'
    exit 0
}

if ($ChooseProfile) {
    $launched = Invoke-ProfileLaunchFlow
    exit (Get-LaunchResult $launched ([bool]$ReportLaunch))
}

# Legacy BAT behavior remains unchanged.
$launched = $false
try {
    $url = Get-SavedUrl
    if ($Configure -or -not $url) { $url = Show-Setup $url (Get-SavedChromeProfile) }
    if ($url) {
        try { Open-Sipeg $url (Get-SavedChromeProfile); $launched = $true }
        catch {
            if (Ask-OpenFallback $_.Exception.Message) { Open-SipegInBrowser $url; $launched = $true }
            elseif (-not $ReportLaunch) { exit 1 }
        }
    }
} catch {
    Show-Message "Tidak dapat membuka SANTAN KELAPA: $($_.Exception.Message)" 'Error'
    exit 1
}
exit (Get-LaunchResult $launched ([bool]$ReportLaunch))
