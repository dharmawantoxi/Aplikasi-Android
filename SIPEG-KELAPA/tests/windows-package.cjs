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
for (const bat of ['SANTAN-KELAPA.bat', 'Pengaturan-SANTAN.bat', 'SIPEG-KELAPA.bat', 'Pengaturan-SIPEG.bat']) {
  assert.match(source('Windows/' + bat), /-STA\b/i, `${bat} must support clipboard`);
}
console.log('Windows package static checks passed (GUI not exercised).');
