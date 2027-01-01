// These launches are attacks in the DEM but spells in the map event.
// Reconcile only live, selected-hero-owned Death Wards and their first shot
// at the recorded recipient. A native ricochet is a different packet.
'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const digest = raw => createHash('sha256').update(raw).digest('hex');
const death = 'witch_doctor_death_ward', swap = 'witch_doctor_voodoo_switcheroo';

function identify(error, proof) {
  const {raw, flight:f, cast:c, target, actor, key, castKey} = proof;
  const [ms, signature, expected, count, alternative] = error;
  const [tick, time, packet, source, recipient, ability, speed, attack, position,
    x, y, unit, destination, owner, player, team, selected, born, candidates] = raw;
  assert.equal(raw.length, 19);
  assert.ok(raw.slice(0,11).every(Number.isInteger));
  assert.equal(count, 0);
  assert.equal(alternative, null);
  assert.equal(signature, [packet, source, recipient, ability, speed, 1].join('/'));
  assert.equal(unit, 'npc_dota_witch_doctor_death_ward');
  assert.ok(['npc_dota_creep_lane','npc_dota_creep_neutral','npc_dota_creep_siege'].includes(destination));
  assert.deepEqual([attack,position,selected,ability,speed], [1,0,0,16777215,1000]);
  for (const h of [source, recipient, owner]) assert.ok(h > 0 && h < 16777215);
  assert.equal(new Set([source,recipient,owner]).size, 3);
  assert.ok(team === 2 || team === 3);
  const [candidate, name, id, side, extra] = candidates.split('/');
  assert.ok(!candidates.includes(',') && !extra && /^\d+$/.test(id));
  assert.equal(candidate, String(owner));
  assert.equal(name, 'npc_dota_hero_witch_doctor');
  assert.equal(side, String(team));
  assert.ok(player === -1 || String(player) === id);

  assert.ok([death,swap].includes(expected));
  assert.deepEqual([key,castKey,actor], [expected,expected,'witch_doctor']);
  assert.equal(f.length, 19);
  assert.equal(f[6], proof.castIndex);
  assert.match(f[13], /^[a-f0-9]{64}$/);
  assert.equal(f[0], ms);
  assert.ok(f[0] < f[1] && f[6] >= 0 && f[3] >= 0 && f[3] < 10);
  assert.deepEqual([f[4],f[5],f[7],f[8],f[9],f[12],f[16],f[17],f[18]],
    [-1,1,source,recipient,packet,speed,ability,source,0]);
  assert.equal(f[3] < 5 ? 2 : 3, team);
  assert.ok(f[15] >= 1 && f[15] <= 5);
  assert.equal(f[2], c[1]);
  assert.equal(f[3], c[2]);
  assert.equal(owner, c[5]);
  assert.ok(c[0] <= ms && born > 0 && tick >= born && Math.abs(born - c[8]) <= 1);
  assert.equal(target[0], recipient);
  assert.ok(target[1] <= ms && ms < target[2]);
  const delay = Math.abs(time - ms), distance = Math.hypot(x-f[10], y-f[11]);
  assert.ok(delay <= 70 && distance <= 1, 'original clock and launch-origin limits');
  // Keep raw and projected types separate. The unmodified test uses the map
  // role for its join and attack/spell column. All IDs still come from the DEM.
  const message = [tick,time,packet,source,recipient,ability,speed,f[5],x,y,'entity','-'].join(' ');
  const removed = target[2] <= Math.floor((f[0] + f[1]) / 2);
  return {message, delay, distance, removed, reason:f[15]};
}

function materialize(before, proofs) {
  const rows = structuredClone(before);
  assert.ok(before.errors.length > 0);
  assert.equal(before.errors.length, proofs.length);
  const packets = new Set(), messages = [];
  // Build the expected counters independently. The published counter row
  // comes from the two original check() calls in capture.cjs.
  for (const proof of proofs) {
    const id = proof.raw[2];
    assert.ok(!packets.has(id), 'ambiguous packet ' + id);
    packets.add(id);
    const verified = identify(rows.errors[0], proof);
    messages.push(verified.message);
    rows.maxPosition = Math.max(rows.maxPosition, verified.distance);
    rows.maxTime = Math.max(rows.maxTime, verified.delay);
    rows.removed += Number(verified.removed);
    rows.endings[verified.reason]++;
    rows.shots++;
    rows.spells++;
    rows.errors.shift();
  }
  assert.equal(rows.errors.length, 0);
  return {rows, messages};
}

function readRow(line) {
  const row = line.split('\t');
  assert.equal(row.length,19);
  return row.map((s,i) => {
    if (i === 11 || i === 12 || i === 18) return s;
    assert.match(s, /^-?\d+$/);
    return Number(s);
  });
}

function observations(d, errors, text) {
  const packets = text.trimEnd().split('\n').map(readRow), b = d.battle;
  assert.equal(packets.length, errors.length, 'unexpected or reused packet number');
  const unique = (rows,what) => {
    assert.equal(rows.length,1,what);
    return rows[0];
  };
  return errors.map(([,signature]) => {
    const id = Number(signature.split('/')[0]);
    const raw = unique(packets.filter(r => r[2] === id), 'source number ' + id);
    const f = unique(b.flights.filter(r => r[9] === id), 'map number ' + id);
    const c = b.casts[f[6]];
    const target = unique(d.creeps.tracks.filter(r => r[0] === raw[4] && r[5] <= f[0] && f[0] < r[4]),
      'target life ' + id);
    // Publish a compact copy. The complete trajectory remains bound to the
    // original replay by its digest but is not needed to re-match the packet.
    const flight = f.slice();
    flight[13] = digest(JSON.stringify(f[13]));
    return {raw, flight, cast:c, castIndex:f[6], target:[target[0],target[5],target[4]],
      actor:d.heroNames[f[3]], key:b.names[f[2]], castKey:b.names[c[1]]};
  });
}

module.exports = {digest, identify, materialize, observations};
