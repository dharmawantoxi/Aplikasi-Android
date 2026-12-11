// Portable package checks only; these do not execute PowerShell or Windows Forms.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const root = 'SIPEG-KELAPA/';
const source = name => fs.readFileSync(root + name, 'utf8');
const combined = source('Code.gs') + '\r\n\r\n' + source('setup.gs');
const context = vm.createContext({});
vm.runInContext(combined, context);
for (const entry of ['api', 'doGet', 'onOpen', 'runSetup_']) {
  assert.equal(typeof context[entry], 'function', `combined source must expose ${entry}`);
}
assert.doesNotThrow(() => JSON.parse(source('appsscript.json')));
const launcher = source('Windows/launcher.ps1');
assert(launcher.includes('Pegawai tidak perlu akses spreadsheet.') && !launcher.includes('Pilih profil yang memiliki akses ke spreadsheet.'), 'profile guidance must not require direct spreadsheet access');
assert(launcher.includes('Pilih Execute as: Me') && launcher.includes('lihat README bagian akses pegawai'), 'wizard points owner to deployment guidance');
assert(source('Windows/BACA-DULU.txt').includes('tidak perlu memakai akun pemilik atau diberi akses langsung ke spreadsheet'), 'Windows guide distinguishes application and spreadsheet access');
for (const name of ['Code.gs', 'setup.gs', 'index.html', 'appsscript.json']) {
  assert(launcher.includes(`'${name}'`), `bundled filename missing: ${name}`);
  assert(source(name).trim(), `${name} must not be empty`);
}
assert(launcher.includes("@('Code.gs', 'setup.gs')"), 'combined copy must use both sources');
assert(launcher.includes('Test-SipegUrl $value'), 'wizard URL must be validated');
assert(launcher.includes('Save-Url $candidate'), 'setup must save validated URL');
const openFunction=launcher.split("function Open-Sipeg([string]$Url, [string]$Profile = '') {")[1].split('\n}')[0];
assert(openFunction.includes('Test-SipegUrl $Url'),'every launched URL must be validated');
assert(openFunction.includes('Get-ChromePath') && openFunction.includes('Start-Process -FilePath $chrome') && openFunction.includes('--app=$($Url.Trim())'), 'launch a separate Chrome app window');
assert(openFunction.includes('Get-AutomaticChromeProfile') && openFunction.includes('Test-ChromeProfileName') && openFunction.includes('--profile-directory='), 'select an existing validated Chrome profile');
assert(!openFunction.includes('msedge.exe') && !openFunction.includes('--user-data-dir'), 'do not force Edge or create a separate browser data directory');
assert(launcher.includes('App Paths\\chrome.exe') && launcher.includes('Google\\Chrome\\Application\\chrome.exe'), 'detect standard and registered Chrome locations');
const fallback=launcher.split('function Open-SipegInBrowser([string]$Url) {')[1].split('\n}')[0];
assert(fallback.includes('Test-SipegUrl $Url') && fallback.includes('Start-Process -FilePath ($Url.Trim())'), 'fallback still validates URL and uses default browser');
assert(launcher.includes('Buka sementara di browser bawaan?') && launcher.includes('if (Ask-OpenFallback $_.Exception.Message) { Open-SipegInBrowser $url; return $true }'), 'fallback requires explicit consent');
assert(launcher.includes("'^\\?authuser=(0|[1-9][0-9]?)$'"),'only a numeric authuser selector is accepted');
assert(launcher.includes('exec?authuser=1&next=evil') && launcher.includes('Valid = $false'),'self-test rejects additional query parameters');
assert(launcher.includes('function Start-Process { [CmdletBinding()] param([string]$FilePath, [string[]]$ArgumentList)'),'PowerShell self-test mocks browser dispatch');
assert(launcher.includes('Shortcut SANTAN KELAPA sudah ada. Perbarui'),'replacement shortcut requires user consent');
assert(launcher.includes('New-DesktopShortcut $replace'),'confirmed shortcut can target the updated launcher');
assert(launcher.includes('$env:SANTAN_EXE_PATH') && launcher.includes('$shortcut.TargetPath = $target'), 'shortcut targets EXE when launched from EXE');
assert(launcher.includes('Get-SavedChromeProfile') && launcher.includes('Otomatis (profil terakhir Chrome)'), 'profile setting uses existing profile or Chrome last used');
assert(launcher.includes('Tes kompatibilitas konfigurasi lama gagal.') && launcher.includes('Tes penolakan profil gagal.'), 'profile and legacy config self-tests');
assert(launcher.includes('function Show-ProfilePicker') && launcher.includes('Tes tombol pemilih profil gagal.'), 'profile picker has Windows Forms tests');
const exeSource=source('Windows/SANTAN.cs');
assert(exeSource.includes('RunLauncher("-ChooseProfile", false)') && !exeSource.includes('CreateWindow') && !exeSource.includes('Application.Run('), 'EXE only opens the profile picker, with no extra dashboard');
assert(exeSource.includes('RunLauncher("-SelfTestProfileWindow", true)'), 'EXE tests embedded profile picker');
assert(launcher.includes("$settings.Text = 'Pengaturan dan Panduan'") && launcher.includes('function Invoke-ProfileLaunchFlow'), 'profile picker exposes settings and handles retry');
assert(launcher.includes('Tes batal pengaturan gagal.') && launcher.includes('Tes ulang setelah gagal gagal.') && launcher.includes('Tes pembukaan dari pemilih gagal.'), 'flow tests cover success, cancellation and retry');
assert(exeSource.includes('Guid.NewGuid()') && exeSource.includes('Directory.Delete(root, true)'), 'embedded files use temporary run-specific storage');
assert(exeSource.includes('SANTAN_EXE_PATH') && exeSource.includes('--selftest'), 'EXE passes its own path and supports a self-test');
assert(exeSource.includes('return exitCode == 10') && exeSource.includes(' -ReportLaunch'), 'EXE handles successful dispatch');
assert(launcher.includes('Get-LaunchResult $launched ([bool]$ReportLaunch)') && launcher.includes('Open-Sipeg $url $profile; return $true'), 'report only successful dispatch while preserving old BAT behavior');
assert(launcher.includes('[System.Drawing.Icon]::ExtractAssociatedIcon($env:SANTAN_EXE_PATH)'), 'launcher window uses the application icon');
assert(source('Windows/build-exe.ps1').includes('/win32icon:$icon'), 'EXE embeds the icon');
const buildBat=source('Windows/build.bat'),buildPs=source('Windows/build-exe.ps1');
assert(buildBat.includes('%~dp0build-exe.ps1') && buildBat.includes('exit /b %RESULT%') && buildBat.includes('--no-pause'), 'BAT uses bundled script, propagates failure and supports CI');
assert(buildPs.includes('$stagedExe') && buildPs.includes('Move-Item -LiteralPath $stagedExe'), 'EXE is compiled separately before replacing old output');
assert(launcher.includes('$shortcut.IconLocation = "$target,0"'), 'EXE shortcut displays embedded application icon');
assert(launcher.includes('$shortcut.IconLocation = "$iconFile,0"'), 'legacy shortcut uses packaged icon');
assert(fs.statSync(root+'Windows/santan.ico').size>1000,'multi-size icon is present');

for (const bat of ['SANTAN-KELAPA.bat', 'Pengaturan-SANTAN.bat', 'SIPEG-KELAPA.bat', 'Pengaturan-SIPEG.bat']) {
  assert.match(source('Windows/' + bat), /-STA\b/i, `${bat} must support clipboard`);
}
const windowsWorkflow=fs.readFileSync('.github/workflows/santan-windows.yml','utf8');
const triggers=windowsWorkflow.match(/^on:\s*\n([\s\S]*?)^permissions:/m);
assert(triggers && /^  workflow_dispatch:\s*$/m.test(triggers[1]), 'Windows CI can be started manually');
assert.deepEqual(triggers[1].match(/^  [A-Za-z_]+:/gm), ['  workflow_dispatch:'], 'Windows CI must not start automatically');
console.log('Windows package static checks passed (GUI not exercised).');
