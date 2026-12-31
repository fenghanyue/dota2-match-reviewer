// Offline checks for the live browser profiler. Validate rejection of
// partial samples and timing/call errors without requiring a browser.
'use strict';
const {validate, summarize, byOwner, audit} = require('./profile-player.cjs');
const assert = require('node:assert/strict');
function scope(counts) {
  const active = counts ? ['first'] : [];
  return {
    active,
    inactive: counts ? ['second'] : ['first', 'second'],
    profiledMs: counts ? 1 : 0,
    elapsedMs: counts ? 2 : 0,
    modules: Object.entries(counts ?? {}).map(([name, calls]) => ({
      name,
      calls,
      events: calls * 2,
      selfMs: 1 / Object.keys(counts).length,
      totalMs: 1,
      share: 1 / Object.keys(counts).length
    }))
  };
}
const roles = (names, value = 1) => Object.fromEntries(names.split(' ').map(name => [name, value]));
function fixture(on) {
  return {
    roster: 10,
    layers: 4,
    elapsedMs: 180,
    frames: Array(180).fill(1),
    startup: scope(on ? roles('player.initialize player.prepare player.statuses player.visibility player.roster') : null),
    controls: scope(on ? {'view.layers': 4, 'view.selectHero': 2} : null),
    trace: scope(
      on
        ? roles(
            'player.seek view.page view.timeline view.roster view.map view.camera view.canvas view.portraits view.pins view.buildings',
            180
          )
        : null
    )
  };
}
validate(fixture(true), true);
validate(fixture(false), false);
assert.throws(() => validate(fixture(true), false));
assert.throws(() => validate(fixture(false), true));
for (const alter of [
  r => r.frames.pop(),
  r => (r.frames[47] = NaN),
  r => r.trace.modules[1].calls--,
  r => (r.trace.modules[1].events = -1),
  r => (r.trace.modules[1].share += 0.1),
  r => (r.trace.modules[1].totalMs = 0),
  r => r.trace.inactive.push('first'),
  r => r.trace.inactive.push('extra'),
  r => (r.trace.inactive[0] = 'replaced'),
  r => (r.trace.modules[0].name = 'event.second.view'),
  r => r.controls.modules.shift(),
  r => r.startup.modules.push({...r.startup.modules[0]})
]) {
  const row = fixture(true);
  alter(row);
  assert.throws(() => validate(row, true));
}
// Each row is one trial. The median of trial P95s need not equal the
// P95 of all pooled frames. This set is chosen to distinguish them.
const rows = [false, true].flatMap(enabled =>
  [1, 2, 100].map(unit => {
    const x = enabled ? unit * 2 : unit;
    return {enabled, readyMs: x * 10, elapsedMs: x * 20, frames: [...Array(170).fill(x), ...Array(10).fill(x * 4)]};
  })
);
const result = summarize(rows);
assert.deepEqual(result.off, {readyMs: 20, elapsedMs: 40, medianFrameMs: 2, p95FrameMs: 8});
assert.deepEqual(result.on, {readyMs: 40, elapsedMs: 80, medianFrameMs: 4, p95FrameMs: 16});
assert.deepEqual(Object.values(result.percent), [100, 100, 100, 100]);
const ownerSummary = byOwner({
  modules: [
    {name: 'view.map', calls: 1, events: 1, totalMs: 10, selfMs: 4, share: 0.4},
    {name: 'hero.a.view', calls: 3, events: 5, totalMs: 6, selfMs: 2, share: 0.2},
    {name: 'hero.a.status', calls: 1, events: 5, totalMs: 4, selfMs: 3, share: 0.3},
    {name: 'item.item_b.hud', calls: 1, events: 1, totalMs: 1, selfMs: 1, share: 0.1}
  ]
});
assert.deepEqual(ownerSummary.selfMs, {hero: 5, item: 1, unit: 0, event: 0, shared: 4});
assert.deepEqual(ownerSummary.owners[0], {type: 'hero', id: 'a', calls: 4, events: 10, selfMs: 5, share: 0.5});
const record = [false, true, true, false, false, true].map((enabled, i) => ({
  ...fixture(enabled),
  round: Math.floor(i / 2) + 1,
  enabled,
  active: ['first'],
  readyMs: 1,
  hash: 'first'
}));
assert.equal(audit(record).rounds.length, 3);
const four = audit([...record, {...record[1], round: 4}, {...record[0], round: 4}]);
assert.equal(four.rounds.length, 4);
const extended = summarize([...rows, {...rows[2], readyMs: 30}, {...rows[5], readyMs: 60}]);
assert.equal(extended.off.readyMs, 25);
assert.equal(extended.on.readyMs, 50);
assert.throws(() => audit(record.slice(1)));
assert.throws(() => audit(record.toReversed()));
const missing = structuredClone(record);
for (const k of ['startup', 'controls', 'trace']) missing[0][k].inactive.shift();
assert.throws(() => audit(missing), /Source catalog/);
record[5].hash = 'other';
assert.throws(() => audit(record), /hash/);
console.log('PASS player profile completeness, off switch, altered samples and per-round medians');
