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
for (const name of ['Code.gs', 'setup.gs', 'index.html', 'appsscript.json']) {
  assert(launcher.includes(`'${name}'`), `bundled filename missing: ${name}`);
  assert(source(name).trim(), `${name} must not be empty`);
}
assert(launcher.includes("@('Code.gs', 'setup.gs')"), 'combined copy must use both sources');
assert(launcher.includes('Test-SipegUrl $value'), 'wizard URL must be validated');
assert(launcher.includes('Save-Url $candidate'), 'setup must save validated URL');
const openFunction=launcher.split('function Open-Sipeg([string]$Url) {')[1].split('\n}')[0];
assert(openFunction.includes('Test-SipegUrl $Url'),'every launched URL must be validated');
assert(openFunction.includes('Start-Process -FilePath ($Url.Trim())'),'launch the supplied URL using Windows browser association');
assert(!openFunction.includes('--app=')&&!openFunction.includes('msedge.exe'),'do not force Edge or a separate browser profile');
assert(launcher.includes("'^\\?authuser=(0|[1-9][0-9]?)$'"),'only a numeric authuser selector is accepted');
assert(launcher.includes('exec?authuser=1&next=evil') && launcher.includes('Valid = $false'),'self-test rejects additional query parameters');
assert(launcher.includes('function Start-Process { param([string]$FilePath)'),'PowerShell self-test mocks browser dispatch');
assert(launcher.includes('Shortcut SANTAN KELAPA sudah ada. Perbarui'),'replacement shortcut requires user consent');
assert(launcher.includes('New-DesktopShortcut $replace'),'confirmed shortcut can target the updated launcher');

for (const bat of ['SANTAN-KELAPA.bat', 'Pengaturan-SANTAN.bat', 'SIPEG-KELAPA.bat', 'Pengaturan-SIPEG.bat']) {
  assert.match(source('Windows/' + bat), /-STA\b/i, `${bat} must support clipboard`);
}
console.log('Windows package static checks passed (GUI not exercised).');
