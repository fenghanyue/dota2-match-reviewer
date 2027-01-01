// Extract the fifth-level Edda observations using the unmodified player of
// 13d3fb0. Server signals come from two separate raw listeners.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {gunzipSync} = require('node:zlib');
const {samples} = require('../../../../../scripts/battle-tests/catalog.cjs');
const {load} = require(path.resolve(process.argv[2]));
const hero = 'winter_wyvern', burn = hero + '_arctic_burn', blast = hero + '_splinter_blast';
const effect = 'modifier_' + burn + '_flight';
const catalog = samples();
const ids = ['9166189909','9166249957','9166249995','9166522882','9166799954',
  '9167091610','9167599490','9169039906','9169199981'];

function signals(dir, id, stream) {
  const proof = JSON.parse(fs.readFileSync(path.join(dir, id, 'evidence.json')));
  const file = stream + '.gz', bytes = fs.readFileSync(path.join(dir, id, file));
  assert.equal(proof.id, id);
  assert.equal(proof.dem, catalog.byId.get(id).sha256);
  assert.equal(proof.sha256[file], createHash('sha256').update(bytes).digest('hex'));
  return gunzipSync(bytes).toString().trim().split('\n');
}

function collect(dir, raw, id) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, id + '.json')));
  assert.equal(d.id, id);
  const b = d.battle, actor = d.heroNames.indexOf(hero);
  const {at, run} = load(d);
  run('BattleIndex.select(battle.p,"skill","all")');
  const events = signals(raw, id, 'auras').filter(r => r.includes(effect)).map(r => r.split(' '));
  const launches = signals(raw, id, 'projectiles').filter(r => r.includes('wyvern_splinter')).map(r => r.split(' '));
  const own = d.teams[actor] === 2 ? 'rad' : 'dire', enemy = own === 'rad' ? 'dire' : 'rad';
  let count = 0;
  for (const [i,c] of b.casts.entries()) {
    const key = b.names[c[1]];
    if (c[2] !== actor || ![burn,blast,hero + '_cold_embrace'].includes(key) || c[9] !== 5) continue;
    const [ms,,slot,,mask,unit,button,order,tick,,flags] = c;
    let type, serial, server, target, start, read;
    if (key === burn) {
      const closing = !!(flags & 16);
      const matches = events.filter(r => +r[0] === tick && r[1] === (closing ? '-' : '+') &&
        +r[3] === slot && r[4] === effect && +r[6] === unit && +r[7] === unit && +r[8] === button);
      assert.equal(matches.length, 1, id + ' missing flight ' + i);
      const row = matches[0];
      type = closing ? 'off' : flags & 8 ? 'on' : 'timed';
      serial = +row[5]; server = +row[2]; target = unit;
      const added = events.filter(r => r[1] === '+' && +r[5] === serial);
      assert.equal(added.length, 1);
      const log = d.events.filter(r => r[0] === +added[0][0] && r[2] === 'modifier_add' &&
        r[4] === hero && r[5] === effect && r[9] === burn);
      assert.equal(log.length, 1);
      start = Math.round(log[0][1] * 1000);
      read = t => Array.from(at(t / 1000, enemy).skillTimers.values())
        .some(r => r.target === actor && r.key === burn);
    } else {
      assert.equal(key, blast);
      const original = b.flights.filter(f => f[6] === i && f[7] === unit && f[16] === button);
      assert.equal(original.length, 1);
      const f = original[0];
      const matches = launches.filter(r => +r[1] === f[0] && +r[2] === f[9] &&
        +r[3] === unit && +r[4] === f[8] && +r[5] === button);
      assert.equal(matches.length, 1);
      const row = matches[0];
      serial = +row[2]; server = +row[1]; target = +row[4]; start = server;
      const split = launches.filter(r => +r[1] === server && !+r[3] && !+r[5] && r[10] === 'position');
      type = split.length ? 'burst' : 'ball';
      read = t => at(t / 1000, own)[type === 'ball' ? 'flights' : 'iceRings']
        .some(r => r.key === key && r.cast === i && r.handle === serial);
    }
    const first = key === burn ? ms : start;
    const visibility = [-1,0,1].map(delta => +read(first + delta)).join('');
    console.log([id,i,tick,ms,actor,unit,button,mask,flags,order,type,serial,server,target,start,visibility].join('\t'));
    count++;
  }
  return count;
}

async function main(dir, raw) {
  console.log('match cast tick ms actor unit button mask flags order type serial server target start visibility'.split(' ').join('\t'));
  let total = 0;
  for (const id of ids) {
    total += collect(dir, raw, id);
    await new Promise(done => setImmediate(done));
    global.gc?.();
  }
  assert.equal(total, 339);
}
main(process.argv[3],process.argv[4]).catch(err => { console.error(err); process.exitCode = 1; });
