// The only candidate pair in the 165 recordings. One row carries a real
// player slot and no cast reference, so it must not enter the unit-only pass.
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {parseArgs} = require('node:util');
const assert = require('node:assert/strict');
const {values} = parseArgs({options:{
  root:{type:'string'}, baseline:{type:'string'}, input:{type:'string'}
}});
assert(values.baseline && values.input, 'expected --baseline <checkout> --input <directory>');
const root = path.resolve(values.root || path.join(__dirname, '../../../../..'));
const {same} = require(path.join(root, 'scripts/compare-battle-index.cjs'));
const current = require(path.join(root, 'scripts/battle-tests/player.cjs')).createLoader();
const baseline = require(path.resolve(values.baseline, 'scripts/test-battle.cjs')).createLoader();
const match = '9169129975';
const raw = fs.readFileSync(path.join(values.input, match + '.json'));
const inputSha256 = createHash('sha256').update(raw).digest('hex');
assert.equal(inputSha256, '86520137ed07acf8c19c1c1fe6fb74a1ddcc4cbdabe9a9d337a586de04126fd8');
const d = JSON.parse(raw), {links, casts, names} = d.battle;
const cookie = links[931], transform = links[932];
assert.deepEqual(cookie, [1545200,5,51,1,16777215,60324,16238042,7980348,50,1547400,2200,2491710]);
assert.deepEqual(transform, [1545300,0,113,0,16777215,60326,2524441,2524441,112,1546400,1100,967967,13,3324]);
assert.equal(names[cookie[8]], 'snapfire_firesnap_cookie');
assert.equal(d.heroNames[cookie[1]], 'monkey_king');
assert.equal(casts[cookie[13]], undefined);
assert.equal(names[casts[transform[13]][1]], 'lycan_shapeshift');
assert.equal(d.heroNames[transform[1]], 'lycan');

const points = [cookie[0], transform[0], 1545850, transform[9], cookie[9]].flatMap(t => [t-1,t,t+1]);
const times = [...points, ...points.slice().reverse(), ...points];
const model = current(d), old = baseline(JSON.parse(raw));
const sequence = createHash('sha256');
let scenes = 0, prep = 0;
for (const mode of ['default','all']) {
  for (const {index, run} of [model, old]) {
    for (const group of ['skill','state','item','global']) run('BattleIndex').select(index.p, group, mode);
    index.p.layers.attacks = mode === 'all';
  }
  for (const t of times) for (const side of ['all','rad','dire']) {
    const scene = model.at(t / 1000, side);
    same(old.at(t / 1000, side), scene, [match,mode,t,side].join('.'));
    assert(!scene.snapStuns.includes(cookie[6]));
    const forms = scene.wolfForms.filter(f => f.target === 0 && f.prep);
    if (mode === 'all' && side === 'all') {
      assert.equal(forms.length, Number(transform[0] <= t && t < transform[9]), 'preparation at ' + t);
    }
    prep += forms.length;
    sequence.update(JSON.stringify([mode,t,side,scene.wolfForms,scene.snapStuns,scene.passengers]) + '\n');
    scenes++;
  }
}
assert(prep > 0);
console.log(JSON.stringify({match, priority:60, inputSha256, windows:1, times:points.length, scenes,
  prep, sequenceSha256:sequence.digest('hex')}));
