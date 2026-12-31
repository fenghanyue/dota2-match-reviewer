// Independent playback check for the recordings in index-outside.jsonl.
// Use the true scene output: an invoked callback may still suppress a mark.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {parseArgs} = require('node:util');
const {same} = require('../../../scripts/compare-battle-index.cjs');

function clocks(record, data, owner, statuses) {
  // Derive a second schedule directly from the underlying flight, status and
  // dictionary rows seen in these archives. Require exact timestamps, even
  // where several rows or owners are active in the same millisecond.
  const selected = new Map(record.owners.map(o => [o.id, o]));
  const moments = new Set(), origins = new Map(), unique = {}, summary = {};
  const duration = Math.round(data.duration * 1000), b = data.battle;
  function count(key) {
    unique[key] = (unique[key] || 0) + 1;
  }
  function range(a, z) {
    for (const t of [a - 1, a, a + 1]) moments.add(t);
    if (z > a) {
      for (const t of [Math.floor((a + z) / 2), z - 1, z, z + 1]) moments.add(t);
    }
  }
  for (const [id] of selected) {
    assert(!data.heroNames.includes(id), 'Roster member labeled as extra ' + id);
    summary[id] = {flights: 0, unknownActors: 0, unknownTargets: 0, unknownCasts: 0,
      rawStatuses: 0, publishedStatuses: 0};
  }
  for (const key of [...b.names, ...(data.skillKeys || [])]) if (selected.has(owner(key))) count('dictionary');
  for (const r of b.flights) {
    const k = b.names[r[2]], source = owner(k);
    if (!selected.has(source)) continue;
    const id = JSON.stringify([k, r[3], r[4], r[6], r[9], r[0]]);
    assert(!origins.has(id), 'Ambiguous flight identity ' + id);
    origins.set(id, source);
    const s = summary[source];
    s.flights++;
    if (r[3] === -1) s.unknownActors++;
    if (r[4] === -1) s.unknownTargets++;
    if (r[6] === -1) s.unknownCasts++;
    count('battle');
    range(r[0], r[1]);
  }
  function find(keys) {
    return new Set(keys.map(owner).filter(id => selected.has(id)));
  }
  for (const e of data.events) {
    if (!e[2].startsWith('modifier_')) continue;
    const ids = find([e[5], e[9], e[13]]);
    if (!ids.size) continue;
    count('status');
    for (const id of ids) summary[id].rawStatuses++;
    range(Math.round(e[1] * 1000));
  }
  for (const list of statuses) for (const s of list) {
    const ids = find([s.sourceKey, s.kind, s.skill]);
    if (!ids.size) continue;
    count('published');
    for (const id of ids) summary[id].publishedStatuses++;
    range(Math.round(s.from * 1000), Math.round(s.end * 1000));
  }
  assert.deepEqual(unique, record.uniqueRows, record.match + ' source rows');
  for (const [id, {rows}] of selected) {
    assert.equal(summary[id].flights, rows.battle || 0, id + ' flight rows');
    assert.equal(summary[id].rawStatuses, rows.status || 0, id + ' raw status rows');
    assert.equal(summary[id].publishedStatuses, rows.published || 0, id + ' published statuses');
  }
  const times = [...moments].filter(t => t >= 0 && t <= duration).sort((a, b) => a - b);
  assert.deepEqual(times, record.boundaryTimesMs, record.match + ' boundaries');
  assert.equal(times.length * 3, record.boundaryScenes);
  return {origins, times, summary, selected};
}

// One status row has two aliases for the same owner. Its final sample
// reaches the match end. The opening flight starts precisely at time zero.
function checkSchedule() {
  const owners = new Map([['flight_a', 'a'], ['modifier_b', 'b'], ['effect_b', 'b']]);
  const owner = key => owners.get(key);
  const data = {duration: 1, heroNames: ['roster'],
    battle: {names: ['flight_a'], flights: [[0, 4, 0, -1, 3, 1, -1, 0, 1, 22]]},
    events: [[0, .999, 'modifier_add', 0, 0, 'modifier_b', 0, 0, 0, 'effect_b']]};
  const record = {match: 'sample', owners: [
    {id: 'a', rows: {battle: 1, dictionary: 1}}, {id: 'b', rows: {status: 1}}],
    uniqueRows: {dictionary: 1, battle: 1, status: 1},
    boundaryTimesMs: [0, 1, 2, 3, 4, 5, 998, 999, 1000], boundaryScenes: 27};
  const {summary} = clocks(record, data, owner, []);
  assert.equal(summary.a.unknownActors, 1);
  assert.equal(summary.a.unknownTargets, 0);
  assert.equal(summary.b.rawStatuses, 1);
  const missing = record.boundaryTimesMs.filter(t => t !== 1);
  assert.throws(() => clocks({...record, boundaryTimesMs: missing}, data, owner, []), /boundaries/);
  assert.throws(() => clocks(record, {...data, heroNames: ['a']}, owner, []), /Roster/);
  assert.throws(() => clocks(record, {...data, events: []}, owner, []), /source rows/);
  data.battle.flights.push(data.battle.flights[0]);
  assert.throws(() => clocks(record, data, owner, []), /Ambiguous/);
}

function compare(record, raw, legacy) {
  const {load} = require('../../../scripts/battle-tests/player.cjs');
  const sha = createHash('sha256').update(raw).digest('hex');
  assert.equal(sha, record.inputSha256, record.match);
  const old = legacy(JSON.parse(raw)), current = load(JSON.parse(raw));
  const {data, statuses, owner} = current.run('({data,statuses,owner:BattleIndex.owner})');
  assert.equal(String(data.id), record.match);
  same(old.run('statuses'), statuses, record.match + '.statuses');
  const {origins, times, summary, selected} = clocks(record, data, owner, statuses);
  const groups = {}, hash = createHash('sha256');
  let comparisons = 0;
  for (const mode of ['default', 'all']) {
    if (mode === 'all') for (const player of [old, current]) {
      for (const group of ['global', 'skill', 'state', 'item']) player.index.p[group + 'Mode'] = 'all';
      player.index.p.layers.attacks = true;
    }
    for (const side of ['all', 'rad', 'dire']) {
      const label = mode + '-' + side, reference = [];
      const reached = new Set();
      let entries = 0;
      for (const order of [times, [...times].reverse()]) {
        for (const ms of order) {
          const at = ms / 1000, start = (ms - 1000) / 1000;
          const prefix = record.match + '.' + label + '.' + ms;
          const a = old.index.at(at, side), b = current.index.at(at, side);
          const prior = old.index.playbackTime(start, at, side);
          const result = current.index.playbackTime(start, at, side);
          same(a, b, prefix);
          same(prior, result, prefix + '.playback');
          comparisons++;
          // Count forward samples once. Backward samples must reproduce the
          // same complete scene and the same short-interval lookup.
          if (order !== times) {
            same(reference.pop(), [b, result], prefix + '.reverse');
            continue;
          }
          reference.push(structuredClone([b, result]));
          const visible = b.flights.filter(f => selected.has(owner(f.key)));
          for (const f of visible) {
            const id = JSON.stringify([f.key, f.actor, f.target, f.cast, f.handle, f.from]);
            assert.equal(origins.get(id), owner(f.key), prefix + ' untraceable flight ' + id);
            reached.add(id);
          }
          entries += visible.length;
          hash.update(JSON.stringify([label, ms, visible]) + '\n');
        }
      }
      assert.equal(reference.length, 0);
      groups[label] = {distinctFlights: reached.size, sampledEntries: entries};
    }
  }
  assert.equal(comparisons, record.boundaryScenes * 4);
  return {match: record.match, inputSha256: sha, sources: summary, boundaryTimes: times.length,
    scenes: comparisons, playbackQueries: comparisons, groups, flightSequenceSha256: hash.digest('hex')};
}

function main() {
  checkSchedule();
  const {values: v} = parseArgs({options: {
    baseline: {type: 'string'}, input: {type: 'string'}, outside: {type: 'string'}, out: {type: 'string'},
    'self-test': {type: 'boolean'}
  }});
  if (v['self-test']) {
    assert.equal(Object.keys(v).length, 1);
    console.log('PASS boundary clocks, aliases, omitted, ambiguous and roster rows');
    return;
  }
  assert(v.baseline && v.input && v.outside && v.out?.endsWith('.jsonl'),
    'Supply --baseline DIR --input DIR --outside index-outside.jsonl --out FILE.jsonl');
  const legacy = require(path.resolve(v.baseline, 'scripts/test-battle.cjs')).load;
  const records = fs.readFileSync(v.outside, 'utf8').trimEnd().split('\n').map(s => JSON.parse(s));
  const ids = new Set(), result = [];
  for (const r of records) {
    assert(/^\d{10}$/.test(r.match) && !ids.has(r.match) && r.owners.length > 0, r.match);
    ids.add(r.match);
    const raw = fs.readFileSync(path.join(v.input, r.match + '.json'));
    const row = compare(r, raw, legacy);
    result.push(JSON.stringify(row) + '\n');
    console.log(r.match, row.scenes, 'scene and playback pairs');
    global.gc?.();
  }
  fs.writeFileSync(v.out, result.join(''));
}
if (require.main === module) main();
