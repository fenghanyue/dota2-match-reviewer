// An Armlet toggle attaches to a drawable body. A server modifier and the
// corresponding phase independently delimit a Phantasm disappearance.
'use strict';
const assert = require('node:assert/strict');
const key = 'item_armlet';
const skill = 'chaos_knight_phantasm';
const reference = '9167659908';

function verifyFrame(scene, actor, cast, caption, point) {
  const same = row => row.cast === cast || row.actor === actor && row.key === key;
  const captions = Array.from(scene.casts.filter(same), row => [row.actor, row.key, row.cast]);
  const icons = Array.from(scene.toggles.filter(same), row =>
    [row.actor, row.key, row.cast, row.item, Array.from(row.point || [])]);
  assert.deepEqual(captions, caption ? [[actor, key, cast]] : []);
  assert.deepEqual(icons, point ? [[actor, key, cast, true, point]] : []);
}

function observe(model, actor, cast) {
  // The omniscient cast caption stays at the cast point. The Dire icon
  // follows the returning owner. Radiant never saw this activation.
  const from = 2384767, hidden = 2385734, start = 2386217, back = 2386267, end = 2448067;
  for (const t of [from-1, from, hidden-1, hidden, start-1, start, back-1, back, back+1,
    end-1, end, start, back]) {
    for (const side of ['all','rad','dire']) {
      const caption = from <= t && t < start && (side === 'all' || side === 'dire' && t < hidden);
      const point = side === 'rad' || t < back || t >= end ? null :
        t === end-1 ? [12847,12949] : [22746,22463];
      verifyFrame(model.at(t / 1000, side), actor, cast, caption, point);
    }
  }
}

function checks(d, b, model, bySerial, changes) {
  let phases;
  const observed = [];
  function start(s, raw, at, end, shown) {
    const actor = s.target, i = s.switchCast;
    phases ??= Array.from(bySerial.values()).filter(r => r.kind === 'modifier_' + skill);
    const overlapping = phases.filter(r => r.slot === actor && r.parent === raw.parent &&
      r.from <= at && r.end != null && at < r.end);
    if (!overlapping.length) {
      assert.ok(shown(at), d.id + ' Armlet at ' + at);
      return;
    }
    assert.equal(overlapping.length, 1);
    const [phase] = overlapping;
    const rows = (b.phases || []).filter(r => b.names[r[3]] === skill && r[2] === actor &&
      r[4] === raw.parent && r[0] <= at && at < r[1]);
    assert.equal(rows.length, 1, 'missing or ambiguous Phantasm');
    const [row] = rows;
    assert.deepEqual([row[0], row[1], row[5]], [phase.from, phase.end, actor]);
    assert.equal(phase.caster, raw.parent);
    assert.equal(b.casts.filter(c => b.names[c[1]] === skill && c[2] === actor &&
      c[5] === phase.caster && c[6] === phase.button && c[8] === phase.tick).length, 1);
    assert.ok(!shown(at) && !shown(phase.end - 1), 'icon with no owner');
    if (phase.end < end && model.index.alive(actor, phase.end)) {
      assert.ok(shown(phase.end), 'missing icon on return');
    }
    if (d.id === reference) {
      assert.deepEqual([i, actor, raw.tick, raw.serial, raw.parent, raw.button, raw.from, raw.end,
        phase.tick, phase.serial, phase.button, phase.from, phase.end, at, end, s.mask],
      [2914,8,79898,102086,7078233,7341962,2384734,2448067,
        79928,102176,1425758,2385734,2386267,2386217,2448067,10]);
      assert.ok(changes.has('79898/on/7341962'));
      observe(model, actor, i);
      observed.push(i);
    }
  }
  function finish() {
    if (d.id === reference) assert.deepEqual(observed, [2914]);
  }
  return {start, finish};
}

module.exports = {checks, verifyFrame};
