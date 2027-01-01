'use strict';
const assert = require('node:assert/strict');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');
const {boundaries} = require('./vision.cjs');
const key = 'courier_transfer_items_to_other_player';
const short = 'courier_transfer_items';
const players = ['wisp', 'dark_seer', 'sand_king'];
const record = fixture(players, [key]);
record.battle.casts.push([
  1000, 0, -1, 2, 5, 12158368, 10028457, 14632298, 89618, 1, 0, 6, -1, 9624, 9888,
  89616, 3, 10792, 10233, 1000, -1, -1, -1, 7, -1
]);

const {index, at, run} = load(record);
const api = run('BattleIndex');
assert.equal(api.owner(key), key);
assert.equal(api.owner(short), short);
assert.ok(index.modules.has(key));
assert.ok(!index.modules.has(short));
assert.ok(!index.modules.has('events_legacy'));
assert.equal(boundaries.cast(1000), 1760);
const stamps = [999, 1000, 1001, 1759, 1760, 1761, 1000, 999];
for (const side of ['all', 'rad', 'dire']) for (const ms of stamps) {
  const groups = index.choices(ms / 1000, side).groups;
  const visible = [...groups].filter(([, keys]) => keys.has(key)).map(([slot]) => slot);
  assert.deepEqual(visible, ms >= 1000 && side === 'all' ? [-1] : []);
  for (const keys of groups.values()) assert.ok(!keys.has(short));
}
function visibleAt(ms, side) {
  const rows = at(ms / 1000, side).casts;
  if (rows.length) {
    assert.equal(rows.length, 1);
    const {key: actual, actor, point, aim} = rows[0];
    assert.equal(actual, key);
    assert.equal(actor, -1);
    assert.deepEqual([...point], [9624, 9888]);
    assert.deepEqual([...aim], [10792, 10233]);
  }
  return rows.length === 1;
}
for (const mode of ['default', 'ultimate', 'all', 'none']) {
  api.select(index.p, 'skill', mode);
  for (const ms of stamps) for (const side of ['all', 'rad', 'dire']) {
    assert.equal(visibleAt(ms, side), mode === 'all' && side === 'all' && ms >= 1000 && ms < 1760);
  }
}
index.p.overrides['skill:' + short] = true;
assert.equal(visibleAt(1000, 'all'), false);
index.p.overrides['skill:' + key] = true;
assert.equal(visibleAt(1000, 'all'), true);
assert.equal(visibleAt(1000, 'rad'), false);
assert.equal(visibleAt(1000, 'dire'), false);
const unrelated = load(fixture(players, [short]));
assert.ok(!unrelated.index.modules.has(key));
assert.equal(visibleAt(1000, 'all'), true);
const guard = require('./vision.cjs').begin({b: record.battle});
for (const side of ['rad', 'dire']) {
  const view = {s: at(1, side), side, t: 1000};
  guard.scene(view);
  assert.throws(() => guard.scene({...view, s: at(1)}), /Unowned courier order/);
}

// Exercise an older format's explicit source on an otherwise anonymous
// log row. The synthetic modifier has no icon or in-game mapping of its own.
const raw = fixture(players, []);
raw.events = [
  [30, 1, 'modifier_add', 'wisp', 'sand_king', 'modifier_test_source', null, 8, true, key, 15, false, 0],
  [36, 1.2, 'modifier_stack', 'wisp', 'sand_king', 'modifier_test_source', 1, null, null, null, 15, false, 0],
  [54, 1.8, 'modifier_remove', 'wisp', 'sand_king', 'modifier_test_source', null, null, null, null, 15, false, 0]
];
const imported = load(raw);
assert.ok(imported.index.modules.has(key));
const status = imported.run('statuses')[2];
assert.equal(status.length, 1);
assert.equal(status[0].skill, key);
assert.equal(status[0].from, 1);
assert.equal(status[0].end, 1.8);
assert.deepEqual(structuredClone(status[0].stacks), [[1.2, 1, 15, null]]);
console.log('PASS courier recipient, exact key, menu, filters, three views, seeking and log ownership');
