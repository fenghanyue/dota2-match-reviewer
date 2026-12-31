const player = require('./player-source.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ctx = vm.createContext({URLSearchParams, location: {search: ''}});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../web/data.js'), 'utf8'), ctx);
const script = player.replay(false);
vm.runInContext(script, ctx);
const evalWith = (code, bindings) => vm.runInContext(code, Object.assign(ctx, bindings));
const cases = require('./player-cases.cjs').open('controls', __filename);
cases.run('synthetic', {evalWith});
if (process.argv[2]) {
  const demo = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  vm.runInContext('Replay.expandFrames', ctx)(demo);
  cases.run('replay', {evalWith, demo});
}
console.log('Tower positions, public death boundary, forward/back seek, hidden HP and ambiguous matching verified.');
