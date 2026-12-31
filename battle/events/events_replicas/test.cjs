'use strict';
// Two historical copies reuse handle 903. Neither encodes a mechanism key.
// A visible opponent sees only the model, point and health.
const assert = require('node:assert/strict');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');
const {load} = require('../../../scripts/battle-tests/player.cjs');

const d = fixture(['fixture_caster','fixture_opponent'], []);
d.battle.replicas = [
  [1000,1500,0,0,0,903,77,-1,500,-1,[1000,12000,13000,3215,1100,12060,13000,3215,1400,12100,13000,3205]],
  [1500,1900,0,0,0,903,78,-1,500,-1,[1500,12200,13000,2575]]
];
const {index, run, at} = load(d);
assert.deepEqual([...index.modules], ['events_replicas']);
const select = mode => run("BattleIndex.select(battle.p,'skill'," + JSON.stringify(mode) + ')');
const rows = scene => JSON.parse(JSON.stringify(scene.replicas));
select('all');

function verify(actual, ms, side, enabled = true) {
  const anonymous = side === 'dire';
  const hidden = anonymous ? ms >= 1400 && ms < 1500 : !enabled;
  if (ms < 1000 || ms >= 1900 || hidden) return assert.deepEqual(actual, []);
  const second = ms >= 1500;
  const x = second ? 12200 : ms >= 1400 ? 12100 : ms >= 1100 ? 12060 : 12000 + (ms - 1000) * 0.6;
  const publicFields = {model:0, hp:second ? 80 : 100, point:[x,13000]};
  assert.deepEqual(actual, [anonymous ? {...publicFields, anonymous:true} : {
    ...publicFields, owner:0, handle:903, variant:-1, serial:second ? 78 : 77, from:second ? 1500 : 1000
  }], 'replica at ' + ms + ' ' + side);
}

const times = [999,1000,1050,1100,1200,1399,1400,1499,1500,1501,1899,1900];
for (const ms of [...times, ...times.reverse(), 1500, 1000, 1399]) {
  for (const side of ['all','rad','dire']) {
    const scene = at(ms / 1000, side);
    verify(rows(scene), ms, side);
    assert.deepEqual([...scene.anonymous], side === 'dire' && scene.replicas.length ? [0] : []);
  }
}
const exposed = rows(at(1.2, 'dire'));
assert.throws(() => verify([{...exposed[0], owner:0}], 1200, 'dire'), assert.AssertionError);
const second = rows(at(1.5));
assert.throws(() => verify([{...second[0], serial:77}], 1500, 'all'), assert.AssertionError);

// Legacy preferences used the saved juxtapose switch for this missing key.
// The switch is a preference only. No skill should be added to the output.
for (const mode of ['recommended','ultimate','none','all']) {
  select(mode);
  for (const override of [undefined, false, true]) {
    if (override !== undefined) index.p.overrides['skill:phantom_lancer_juxtapose'] = override;
    for (const side of ['all','rad','dire']) verify(rows(at(1.2, side)), 1200, side, override ?? mode !== 'none');
  }
}
index.p.skill = false;
verify(rows(at(1.2)), 1200, 'all', false);
select('all');
index.p.layers.areas = false;
verify(rows(at(1.2)), 1200, 'rad', false);
assert.deepEqual([...index.modules], ['events_replicas']);
console.log('PASS unkeyed replicas, handle reuse, hidden identity and saved filters');
