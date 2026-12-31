// Keep every archived slice in one player realm. Changing the current replay,
// its preferences or the seek direction must leave earlier models intact.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const {serialize, deserialize} = require('node:v8');
const {load} = require('./battle-tests/player.cjs');
const {specialists} = require('./battle-tests/specialists.cjs');
const {same} = require('./compare-battle-index.cjs');

function samples() {
  const registry = specialists('slices');
  const records = [];
  for (const [owner, test] of registry.byId) {
    for (const [n, match, start, end, key] of test.samples || []) {
      assert.equal(registry.byKey.get(key), owner, 'Wrong slice owner ' + key);
      assert.equal(records[n], undefined, 'Duplicate slice ' + n);
      records[n] = {n, match, owner, key, start, end};
    }
  }
  const file = path.join(__dirname, 'fixtures/battle/scenes.json');
  const archived = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.ok(archived.length >= 62, 'Missing archived models');
  assert.equal(archived.length, records.length);
  return archived.map((data, n) => {
    const sample = records[n];
    assert.ok(sample, 'Unregistered slice ' + n);
    assert.equal(String(data.id), sample.match);
    const {names, casts, actions, innates} = data.battle;
    const events = [];
    for (const [rows, column] of [[casts, 1], [actions, 1], [innates, 5]]) {
      for (const row of rows || []) if (names[row[column]] === sample.key) events.push(row[0]);
    }
    assert.ok(events.length, 'Missing recorded source ' + sample.key + ' in slice ' + n);
    return {...sample, data, events};
  });
}

function freezeRecords(data, statuses) {
  const seen = new WeakSet();
  let count = 0;
  function freeze(value) {
    if (!value || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    for (const item of Object.values(value)) freeze(item);
    Object.freeze(value);
    count++;
  }
  // Expansion and status pairing run first. The retained record arrays
  // must then be safe for simultaneous queries by different specialists.
  freeze(data);
  freeze(statuses);
  assert.throws(() => { data.battle.names[0] = 'modified'; }, TypeError);
  return count;
}

function query(index, ms, side) {
  const time = ms / 1000;
  return [index.at(time, side), index.playbackTime(time - 0.42, time, side), index.choices(time, side)];
}

function retain(sample) {
  const {data, n, events} = sample;
  const {index, run} = load(data);
  const frozen = freezeRecords(data, run('statuses'));
  const mode = ['default', 'all', 'none', 'ultimate'][n % 4];
  for (const group of ['skill', 'item', 'global', 'state']) index.p[group + 'Mode'] = mode;
  index.p.layers.attacks = n % 2 === 1;
  const first = Math.round(data.frames[0][1] * 1000);
  const last = Math.round(data.frames.at(-1)[1] * 1000);
  const mid = Math.round((first + last) / 2);
  const times = [first - 1, first, first + 1, mid, last - 1, last, last + 1, mid, sample.start, sample.end, ...events];
  const values = [];
  for (const ms of times) for (const side of ['all', 'rad', 'dire']) {
    // Serialize inside the original lifetime. This preserves Map, Set,
    // undefined and -0 and avoids retaining any live result by reference.
    values.push([ms, side, serialize(query(index, ms, side))]);
  }
  return {sample, index, frozen, mode, times, values, settings: serialize(index.p)};
}

function verify(models) {
  for (let i = models.length - 1; i >= 0; i--) {
    const {sample, index, mode, values, settings} = models[i];
    const label = [sample.match, sample.key, sample.n, mode].join('.');
    same(deserialize(settings), index.p, label + '.preferences');
    for (let j = values.length - 1; j >= 0; j--) {
      const [ms, side, expected] = values[j];
      same(deserialize(expected), query(index, ms, side), label + '.' + ms + '.' + side);
    }
    // Deliberately perturb a model after checking it. The next model
    // must still match its original settings, scene, playback and choices.
    for (const group of ['skill', 'item', 'global', 'state']) index.p[group + 'Mode'] = 'none';
    index.p.layers.attacks = !index.p.layers.attacks;
    index.p.overrides['skill:fixture_decoy_' + i] = true;
  }
  for (const [i, {index}] of models.entries()) {
    assert.deepEqual(Object.keys(index.p.overrides), ['skill:fixture_decoy_' + i]);
  }
}

function main() {
  const {values: {out}} = parseArgs({options: {out: {type: 'string'}}});
  if (out) assert.ok(out.endsWith('.tsv'), 'Expected --out ledger.tsv');
  const models = samples().map(retain);
  const preferences = new Set(models.map(({index}) => index.p));
  assert.equal(preferences.size, models.length, 'Reused model preferences');
  verify(models);
  const rows = [['slice', 'match', 'owner', 'key', 'startMs', 'endMs', 'eventTimesMs', 'mode',
    'queryTimesMs', 'frozenObjects', 'scenes', 'playbackQueries', 'choices', 'status']];
  let objects = 0, frames = 0;
  for (const {sample, frozen, mode, times, values} of models) {
    const {n, match, owner, key, start, end, events} = sample;
    rows.push([n, match, owner, key, start, end, events.join(','), mode, times.join(','),
      frozen, values.length, values.length, values.length, 'MATCH']);
    objects += frozen;
    frames += values.length;
  }
  if (out) fs.writeFileSync(out, rows.map(row => row.join('\t')).join('\n') + '\n');
  const games = new Set(models.map(m => m.sample.match)).size;
  console.log('PASS', models.length, 'retained models from', games, 'games,', objects,
    'frozen records,', frames, 'three-view scenes,', frames * 3, 'exact queries');
}
main();
