// Initial setup password validation with stubbed prompt responses.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync('SIPEG-KELAPA/setup.gs', 'utf8'), ctx);
const answer = (button, text) => ({ getSelectedButton: () => button, getResponseText: () => text });
assert.throws(() => ctx.validateInitialPassword_(answer('OK', ''), 'OK'), /minimal 6/);
assert.throws(() => ctx.validateInitialPassword_(answer('OK', 'abcde'), 'OK'), /minimal 6/);
assert.throws(() => ctx.validateInitialPassword_(answer('CANCEL', 'abcdef'), 'OK'), /minimal 6/);
assert.equal(ctx.validateInitialPassword_(answer('OK', 'abcdef'), 'OK'), 'abcdef');
assert.equal(ctx.validateInitialPassword_(answer('OK', '123456789012'), 'OK'), '123456789012');
console.log('Initial password validation checks passed (stubbed prompt).');
