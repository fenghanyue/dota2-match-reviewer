// Edda grants the level. This item verifies how that level reaches the
// existing map, using public records and the archived server packet anchors.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const hero = 'winter_wyvern', burn = hero + '_arctic_burn', blast = hero + '_splinter_blast';
const effect = 'modifier_' + burn + '_flight';
const observations = new Map();
const lines = fs.readFileSync(path.join(__dirname, 'fifth.tsv'), 'utf8').trim().split('\n');
const headers = lines.shift().split('\t');
for (const line of lines) {
  const fields = line.split('\t');
  assert.equal(fields.length, headers.length);
  const row = Object.fromEntries(headers.map((name,i) =>
    [name, ['match','type','visibility'].includes(name) ? fields[i] : Number(fields[i])]));
  if (!observations.has(row.match)) observations.set(row.match, new Map());
  const game = observations.get(row.match);
  assert(!game.has(row.cast));
  game.set(row.cast, row);
}
assert.equal(lines.length, 339);

function caption(scene, row, key) {
  const same = r => r.cast === row.cast || r.actor === row.actor && r.key === key;
  assert.equal(scene.casts.filter(same).length, 0, 'unexpected Edda skill caption');
  assert.equal(scene.toggles.filter(same).length, 0, 'unexpected Edda switch icon');
}

function timer(scene, row, t, visible) {
  caption(scene, row, burn);
  const marks = Array.from(scene.skillTimers.values()).filter(x => x.key === burn && x.target === row.actor);
  const remaining = row.type === 'timed' ? row.start + 10500 - t : 0;
  assert.deepEqual(marks.map(x => ({...x})), visible ? [{key:burn, target:row.actor, from:row.start,
    label:'飞行', caption:true, remaining}] : [], row.match + ' Edda flight ' + t);
}

function ice(scene, row, f, split, visible) {
  caption(scene, row, blast);
  const owns = r => r.cast === row.cast && r.key === blast;
  const balls = Array.from(scene.flights.filter(owns), r =>
    [r.actor, r.from, r.handle, r.target, r.targetHandle, r.shard, Array.from(r.origin)]);
  const rings = Array.from(scene.iceRings.filter(owns), r =>
    [r.actor, r.handle, r.radius, Array.from(r.point)]);
  assert.deepEqual(balls, visible && !split ? [[row.actor, row.server, row.serial, f[4],
    f[4] < 0 ? row.target : 0, false, f.slice(10,12)]] : [], 'Edda ice projectile ' + row.cast);
  assert.deepEqual(rings, visible && split ? [[row.actor, row.serial, f[17], split.slice(10,12)]] : [],
    'Edda ice ring ' + row.cast);
}

function checkBurn(d, at, row, own) {
  const {actor, tick, ms, start, flags, type} = row;
  const closing = type === 'off';
  assert.equal(flags & 24, closing ? 16 : type === 'on' ? 8 : 0);
  const events = d.events.filter(e => e[0] === tick && e[4] === hero && e[5] === effect);
  assert.equal(events.length, 1);
  const [e] = events;
  assert.deepEqual([Math.round(e[1]*1000), e[2], e[3], e[7], e[9], e[10]],
    [ms, closing ? 'modifier_remove' : 'modifier_add', hero, type === 'timed' ? 10.5 : -1, burn, row.mask]);
  assert.equal(row.target, row.unit);
  if (closing) {
    const openings = [...observations.get(row.match).values()].filter(r =>
      r.type === 'on' && r.serial === row.serial && r.ms === start && r.actor === actor && r.button === row.button);
    assert.equal(openings.length, 1, 'unmatched Edda switch');
    assert.ok(start < ms);
  } else assert.equal(start, ms);
  for (const side of ['all','rad','dire']) {
    for (const delta of [-1,0,1,-1,0]) {
      const t = ms + delta;
      const active = closing ? delta < 0 : delta >= 0;
      const allowed = side === 'all' || side === own || row.visibility[delta+1] === '1';
      timer(at(t/1000,side), row, t, active && allowed);
    }
  }
}

function checkBlast(b, at, row, own) {
  const {actor, cast, button, unit, serial, start} = row;
  const all = b.flights.filter(f => f[6] === cast && b.names[f[2]] === blast);
  const launches = all.filter(f => f[7] === unit && f[16] === button);
  assert.equal(launches.length, 1);
  const [f] = launches;
  assert.deepEqual([f[0], f[3], f[5], f[8], f[9]], [row.server, actor, 1, row.target, serial]);
  assert.equal(start, row.server);
  const split = all.find(s => !s[7] && !s[16] && s[0] === start);
  assert.equal(split ? 'burst' : 'ball', row.type);
  // Keep both clocks. The native launch may arrive one packet after the
  // click. Two point-blank casts split in the same packet as their launch.
  const times = [...new Set([row.ms-1,row.ms,row.ms+1,start-1,start,start+1])];
  for (const side of ['all','rad','dire']) {
    for (const t of [...times, row.ms-1, start]) {
      const visible = t >= start && (side === 'all' || side === own && row.visibility[t-start+1] === '1');
      ice(at(t / 1000,side), row, f, split, visible);
    }
  }
}

function checks(d, at) {
  const game = observations.get(d.id) || new Map(), seen = new Set();
  function cast(i, c, key) {
    const row = game.get(i);
    assert.ok(row && !seen.has(i), d.id + ' unexpected fifth-level cast ' + i);
    assert.deepEqual([c[8],c[0],c[2],c[5],c[6],c[4],c[10],c[7],c[9]],
      [row.tick,row.ms,row.actor,row.unit,row.button,row.mask,row.flags,row.order,5]);
    const own = d.teams[row.actor] === 2 ? 'rad' : 'dire';
    if (key === burn) checkBurn(d, at, row, own);
    else {
      assert.equal(key, blast);
      checkBlast(d.battle, at, row, own);
    }
    seen.add(i);
  }
  const finish = () => assert.deepEqual([...seen], [...game.keys()], d.id + ' Edda cast list');
  return {cast, finish};
}
module.exports = {checks, timer, ice};
