// Capture all stored rows for one cast and the corresponding scene objects.
// Input tuples are match/cast/optional-extra-layer. No visibility inference.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const [loader, directory, ...specs] = process.argv.slice(2);
assert.ok(loader && directory && specs.length);
const {load} = require(path.resolve(loader));

function capture(spec) {
  const [id, ref, layer] = spec.split('/');
  assert.match(id, /^\d{10}$/);
  assert.match(ref, /^\d+$/);
  const idx = Number(ref);
  const d = JSON.parse(fs.readFileSync(path.join(directory, id + '.json')));
  assert.equal(d.id, id);
  const b = d.battle, m = load(d), api = m.run('BattleIndex'), p = m.index.p;
  for (const group of ['global', 'skill', 'item', 'state']) api.select(p, group, 'all');
  p.layers.attacks = true;
  const cast = b.casts[idx], key = b.names[cast[1]], actor = d.heroNames[cast[2]], team = d.teams[cast[2]];
  const zones = b.regions.filter(r => r[2] === idx), flights = b.flights.filter(r => r[6] === idx);
  const times = new Set();
  function boundary(t) {
    if (Number.isSafeInteger(t) && t >= 0) { times.add(t-1); times.add(t); }
  }
  for (const z of zones) {
    for (const t of [z[0], z[1], z[14], z[18]]) boundary(t);
  }
  for (const f of flights) {
    boundary(f[0]);
    boundary(f[1]);
  }
  const at = (q, side) => {
    const s = m.at(q/1000,side), same = x => x.cast === idx;
    return {q, side, casts:s.casts.filter(same), flights:s.flights.filter(same),
      ...(layer ? {[layer]:s[layer]?.filter(same)} : {}), areas:s.areas.filter(same)};
  };
  const frames = [...times].sort((a,b) => a-b).flatMap(t => ['all','rad','dire'].map(side => at(t,side)));
  console.log(JSON.stringify({id, idx, key, actor, team, cast, zones, flights, frames}));
}
for (const spec of specs) { capture(spec); global.gc?.(); }
