// 9169591961: at a refresh the handle alone cannot identify an Ion Shell.
// Track coordinates belong to the interval that began at the recorded millisecond.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {load} = require('../../../scripts/battle-tests/player.cjs');

function verify(d, open = load) {
  assert.equal(d.id, '9169591961');
  const m = open(d), shell = 'dark_seer_ion_shell';
  const tracks = d.battle.seerUnits.filter(r => r[2] === 0);
  const collisions = [];
  for (const a of tracks) for (const b of tracks) {
    if (a[5] === b[5] && a[0] < b[0] && b[0] < a[1]) collisions.push([a, b]);
  }
  assert.equal(tracks.length, 43);
  assert.equal(collisions.length, 1);
  const [old, fresh] = collisions[0], handle = old[5], actor = old[3];
  assert.equal(d.heroNames[actor], 'dark_seer');
  assert.equal(actor, fresh[3]);
  assert.equal(old[1] - fresh[0], 33);
  const start = fresh[0], end = old[1];
  assert.deepEqual([actor, handle, old[0], start, end, fresh[1]],
    [1, 2819057, 1022167, 1048167, 1048200, 1074200]);
  assert.deepEqual(current(old, start).slice(1), [11797, 18335, 13]);
  assert.deepEqual(current(fresh, start).slice(1), [11811, 18356, 13]);
  const samples = [];
  for (let t = start - 1; t <= end + 1; ++t) samples.push(t);
  const frameIndex = m.run('Replay.frameIndex');
  function current(r, t) {
    const path = r[10];
    let i = -4;
    for (let k = 0; k < path.length && path[k] <= t; k += 4) i = k;
    assert.ok(i >= 0);
    return path.slice(i, i + 4);
  }
  function expected(ms, side) {
    const mask = side === 'rad' ? 5 : 10;
    const visible = bits => (bits & mask) === mask;
    const own = d.teams[actor] === (side === 'rad' ? 2 : 3);
    const seen = t => visible(d.frames[frameIndex(d.frames, t / 1000)][2][actor][7]);
    return [old, fresh].filter(r => r[0] <= ms && ms < r[1]).flatMap(r => {
      const [, x, y, bits] = current(r, ms);
      if (side !== 'all' && (!visible(bits) || (!own && !(seen(r[0]) && seen(ms))))) return [];
      return [[r[0], x, y]];
    });
  }
  const schedules = [];
  for (const mode of ['default', 'all', 'none']) {
    for (const layer of ['skill', 'state']) m.run("BattleIndex.select(battle.p,'"+layer+"','"+mode+"')");
    for (const side of ['all', 'rad', 'dire']) {
      function probe(ms) {
        const units = m.at(ms / 1000, side).seerUnits.filter(x => x.handle === handle && x.key === shell);
        const found = Array.from(units, x => [x.from, ...x.point]).sort((a, b) => a[0] - b[0]);
        const want = mode === 'none' ? [] : expected(ms, side);
        assert.deepEqual(found, want, mode + ' ' + side + ' at ' + ms);
        return found;
      }
      const forward = samples.map(probe);
      assert.deepEqual([...samples].reverse().map(probe).reverse(), forward);
      const changes = forward.flatMap((v, i) =>
        i && JSON.stringify(v) === JSON.stringify(forward[i - 1]) ? [] : [[samples[i], v]]);
      schedules.push({mode, side, milliseconds:samples.length, changes});
    }
  }
  return {id:d.id, actor, handle, start, end, statusRows:[old.slice(0, 10), fresh.slice(0, 10)], schedules};
}

if (require.main === module) console.log(JSON.stringify(verify(JSON.parse(fs.readFileSync(process.argv[2])))));
module.exports = {verify};
