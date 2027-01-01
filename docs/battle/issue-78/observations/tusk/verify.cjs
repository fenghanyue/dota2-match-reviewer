// Exercise the archived unit-targeted Snowball cases independently of
// checkTargets. The same Tusk assertions run against both player versions.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {parseArgs} = require('node:util');
const {createHash} = require('node:crypto');
const {values} = parseArgs({options: {
  input: {type: 'string'}, baseline: {type: 'string'}, root: {type: 'string'}, only: {type: 'string'}
}});
assert(values.input, 'Supply --input DIR [--baseline DIR] [--only MATCH]');
const root = path.resolve(values.root || path.join(__dirname, '../../../../..'));
const {key, project} = require(path.join(root, 'battle/heroes/tusk/tracks.cjs'));
const variant = values.baseline ? 'old' : 'new';
const load = (values.baseline
  ? require(path.resolve(values.baseline, 'scripts/test-battle.cjs'))
  : require(path.join(root, 'scripts/battle-tests/player.cjs'))).load;
const ledger = fs.readFileSync(path.join(__dirname, 'recorded.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
assert.equal(new Set(ledger.map(s => s.match)).size, 7);

function rawEvidence(b, f) {
  const row = {handle: f[9], fromMs: f[0], endMs: f[1], actor: f[3], cast: f[6], source: f[7], target: f[8]};
  if (row.cast < 0) return row;
  const c = b.casts[row.cast];
  const one = (name, evidence) => {
    const rows = b.links.filter(r => r.length === 14 && r[7] === row.source &&
      b.names[r[2]] === name && r[13] === evidence && r[8] === f[2] && r[11] === f[16]);
    assert.equal(rows.length, 1, name + ' ' + row.cast);
    return rows[0];
  };
  const motion = one('modifier_tusk_snowball_movement', row.fromMs);
  const target = one('modifier_tusk_snowball_target', row.cast);
  assert.equal(target[6], row.target);
  const buttons = b.casts.filter(r => b.names[r[1]] === 'tusk_launch_snowball' &&
    r[5] === row.source && r[0] >= c[0] && r[0] <= motion[9]);
  assert.ok(buttons.length <= 1);
  return {...row, orderMs: c[0], command: c[7], motionSerial: motion[5], targetSerial: target[5],
    motionEndMs: motion[9], launchMs: buttons[0]?.[0] ?? null};
}

function verify(sample) {
  const bytes = fs.readFileSync(path.join(values.input, sample.match + '.json'));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), sample.inputSha256);
  const d = JSON.parse(bytes);
  assert.equal(String(d.id), sample.match);
  const b = d.battle;
  const live = (handle, ms) => d.creeps.tracks.find(r => r[0] === handle && r[5] <= ms && ms < r[4]);
  const rows = b.flights.filter(f => b.names[f[2]] === key && f[5] !== 2 && f[0] < f[1] && live(f[8], f[0]));
  assert.deepEqual(rows.map(f => rawEvidence(b, f)), sample.rows);
  const model = load(d), api = model.run('BattleIndex');
  for (const group of ['skill', 'item']) api.select(model.index.p, group, 'all');
  model.index.p.layers.attacks = true;
  const counts = {ordinary: 0, linked: 0, expired: 0};
  for (const f of rows) {
    assert.equal(f[4], -1);
    assert.equal(f[5], 1);
    const mid = Math.floor((f[0] + f[1]) / 2);
    const scene = model.at(mid / 1000);
    const result = project(d, model, f, mid, scene);
    if (!result) {
      const displayed = scene.flights.filter(q => q.handle === f[9] && q.from === f[0] && q.cast === f[6]);
      assert.equal(displayed.length, 1);
      assert.equal(displayed[0].targetHandle, f[8]);
      counts.ordinary++;
      continue;
    }
    counts.linked++;
    assert.deepEqual(result, {incoming: {key, handle: f[9], from: f[0], cast: f[6], targetHandle: f[8]}});
    const bad = f.slice();
    bad[8]++;
    assert.throws(() => project(d, model, bad, mid, scene), /unit target and pursuit must agree/);
    if (!scene.snowballs.some(q => q.cast === f[6])) counts.expired++;
    if (sample.match === '9168899930' && f[6] === 1906) {
      const name = handle => d.creeps.names[live(handle, f[0])[1]];
      assert.equal(name(b.casts[f[6]][7]), 'npc_dota_creep_badguys_flagbearer');
      assert.equal(name(f[8]), 'npc_dota_creep_badguys_melee');
    }
  }
  assert.deepEqual(counts, sample.counts[variant]);
  assert.deepEqual(counts, sample.counts[variant === 'old' ? 'new' : 'old']);
  console.log(JSON.stringify({sample: sample.match, variant, ...counts}));
}
const selected = ledger.filter(r => !values.only || r.match === values.only);
assert.equal(selected.length, values.only ? 1 : 7);
selected.forEach(verify);
