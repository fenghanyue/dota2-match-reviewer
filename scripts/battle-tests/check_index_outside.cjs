// Follow up on the outsideRosterHeroes column of compare-battle-index.cjs.
// Count each raw row once per game, even if two columns identify the same
// source or two different sources both have a legitimate interest in it.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path');
const { parseArgs } = require('node:util');
const { catalog } = require('./catalog.cjs');
const { dependencies, resolver } = require('./dependencies.cjs');
const { load, digest } = require('./index-audit.cjs');
const { collect } = require('../battle-record-coverage.cjs');
const { schedule, requireProfile } = require('../compare-battle-index.cjs');
const player = require('../player-source.cjs');
const root = path.resolve(__dirname, '../..');

function increment(map, key) {
  map[key] = (map[key] || 0) + 1;
}
function signals(ids, owner) {
  const totals = {},
    forSource = new Map(ids.map((id) => [id, { counts: {}, keys: {} }]));
  function row(category, field, keys) {
    const attribution = new Set();
    for (const key of new Set(keys)) {
      if (typeof key !== 'string' || !key) continue;
      const id = owner(key),
        r = forSource.get(id);
      if (!r) continue;
      attribution.add(id);
      increment(r.keys, field + '.' + key);
    }
    if (attribution.size) increment(totals, category);
    for (const id of attribution) increment(forSource.get(id).counts, category);
    return attribution.size > 0;
  }
  return { totals, forSource, row };
}
function testCounting() {
  const m = signals(['one', 'two'], (k) => (k.startsWith('a') ? 'one' : k === 'b' ? 'two' : null));
  m.row('status', 'add', ['a', 'a', 'alias', 'b']);
  m.row('status', 'add', ['unknown']);
  assert.deepEqual(m.totals, { status: 1 });
  for (const r of m.forSource.values()) assert.deepEqual(r.counts, { status: 1 });
  assert.deepEqual(m.forSource.get('one').keys, { 'add.a': 1, 'add.alias': 1 });
  assert.deepEqual(m.forSource.get('two').keys, { 'add.b': 1 });
}
function eventTimes(duration) {
  const moments = new Set();
  const mark = (ms) => {
    if (Number.isInteger(ms) && ms >= 0 && ms <= duration) moments.add(ms);
  };
  function add(start, end) {
    if (!Number.isInteger(start)) return;
    mark(start - 1);
    mark(start);
    mark(start + 1);
    if (Number.isInteger(end) && end > start) {
      mark(Math.floor((start + end) / 2));
      mark(end - 1);
      mark(end);
      mark(end + 1);
    }
  }
  return { add, sorted: () => [...moments].sort((a, b) => a - b) };
}

function evidence({ api, data, statuses, registrations }, ids) {
  const m = signals(ids, api.owner),
    b = data.battle;
  const millis = (seconds) => Number.isFinite(seconds) ? Math.round(seconds * 1000) : null;
  const times = eventTimes(millis(data.duration));
  for (const key of data.skillKeys || []) m.row('dictionary', 'skillKeys', [key]);
  for (const key of b.names) m.row('dictionary', 'battle.names', [key]);
  const positions = new Map();
  const spans = new Set(['flights', 'regions', 'moves', 'channels', 'connections']);
  collect(b, (key, field) => {
    const index = positions.get(field) || 0;
    positions.set(field, index + 1);
    if (!m.row('battle', field, [key])) return;
    const raw = b[field][index];
    times.add(raw[0], spans.has(field) ? raw[1] : null);
  });
  for (const { id, fields } of registrations) {
    if (!m.forSource.has(id)) continue;
    for (const field of fields || []) {
      if (positions.has(field)) continue;
      for (const row of b[field] || []) if (m.row('battle', field, [id])) times.add(row[0]);
    }
  }
  for (const row of data.skillUpgrades || [])
    if (m.row('event', 'skillUpgrades', [row[3]])) times.add(millis(row[1]));
  for (const row of data.extraDamage || [])
    if (m.row('event', 'extraDamage', [row[4]])) times.add(millis(row[1]));
  for (const e of data.events || []) {
    const kind = String(e[2]).startsWith('modifier_') ? 'status' : 'event';
    if (m.row(kind, e[2], [e[5], e[9], e[13]])) times.add(millis(e[1]));
  }
  for (const list of statuses)
    for (const s of list)
      if (m.row('published', 'published', [s.sourceKey, s.kind, s.skill]))
        times.add(millis(s.from), millis(s.end));
  return { ...m, times: times.sorted() };
}
function measurements(trace) {
  return new Map(trace.modules.map((metric) => [metric.name, metric.calls]));
}
function changes(initial, final, id) {
  const result = {},
    prefix = 'hero.' + id + '.';
  for (const [key, total] of final)
    if (key.startsWith(prefix)) {
      const delta = total - (initial.get(key) || 0);
      assert(delta >= 0, key);
      if (delta) result[key.slice(prefix.length)] = delta;
    }
  return result;
}
function sample({ index: m, data, profile }, ledger) {
  const built = measurements(profile.snapshot()),
    duration = Math.round(data.duration * 1000);
  const counts = { scenes: 0, playbackQueries: 0, heroQueries: 0, choices: 0 };
  const sides = ['all', 'rad', 'dire'];
  for (const side of sides)
    for (const t of [0, duration - 1, Math.round(duration / 2)]) {
      m.choices(t / 1000, side);
      counts.choices++;
    }
  const menu = measurements(profile.snapshot());
  const times = schedule(data);
  for (const mode of ['default', 'all']) {
    if (mode === 'all') {
      for (const group of ['global', 'skill', 'state', 'item']) m.p[group + 'Mode'] = 'all';
      m.p.layers.attacks = true;
    }
    for (const side of sides)
      for (const t of times) {
        const scene = m.at(t / 1000, side);
        counts.scenes++;
        m.playbackTime((t - 1000) / 1000, t / 1000, side);
        counts.playbackQueries++;
        if (mode === 'default')
          for (let slot = 0; slot < data.heroNames.length; slot++) {
            for (const method of ['hero', 'known', 'disguiseStart', 'alive']) m[method](slot, t, side);
            m.innates(slot, t / 1000, side);
            counts.heroQueries += 5;
          }
        if (side === 'all' && m.hasCreeps) m.unitsAt(t, scene.flights);
      }
  }
  const trace = profile.stop(),
    end = measurements(trace);
  for (const [name, value] of Object.entries(counts)) assert.equal(value, +ledger[name], name);
  return {
    trace,
    counts,
    calls: (id) => ({
      load: changes(new Map(), built, id),
      menu: changes(built, menu, id),
      play: changes(menu, end, id)
    })
  };
}
// Start a distinct profile after the normal replay schedule. The final mode
// of that schedule is all-enabled. Short records can fall entirely between
// scheduled points, so also inspect every observed boundary and interval.
function probe({ profile, index }, times) {
  profile.start();
  for (const side of ['all', 'rad', 'dire'])
    for (const ms of times) {
      index.at(ms / 1000, side);
      index.playbackTime((ms - 1000) / 1000, ms / 1000, side);
    }
  const trace = profile.stop(),
    observed = measurements(trace);
  for (const name of ['index.scene', 'index.timeline', 'index.playback'])
    assert.equal(observed.get(name) || 0, times.length * 3, name + ' boundary samples');
  return { trace, calls: (id) => changes(new Map(), observed, id) };
}
function examine(ledger, raw, sources, lookup) {
  const game = load(root, raw),
    { data, index: m } = game;
  assert.equal(String(data.id), ledger.match);
  assert.equal(m.modules.size, +ledger.activeModules);
  const deps = dependencies(data, sources, lookup);
  const groups = { heroes: [], items: [], units: [], events: [] };
  for (const id of m.modules) groups[sources.owners.get(id)?.kind || 'events'].push(id);
  assert.equal(groups.heroes.length, +ledger.activeHeroes);
  const ids = groups.heroes.filter((id) => !data.heroNames.includes(id)).sort();
  assert.equal(ids.join(','), ledger.outsideRosterHeroes);
  const { trace, counts, calls } = sample(game, ledger);
  requireProfile(trace, groups, counts);
  const { totals, forSource, times } = evidence(game, ids);
  const boundary = probe(game, times);
  let inactiveHeroCalls = 0;
  for (const metric of [...trace.modules, ...boundary.trace.modules]) {
    const match = /^hero\.([a-z0-9_]+)\./.exec(metric.name);
    if (match && (!m.modules.has(match[1]) || !deps.has(match[1]))) inactiveHeroCalls += metric.calls;
    assert(!metric.name.includes('.unhandled.'), metric.name);
  }
  assert.equal(inactiveHeroCalls, 0, 'Unrelated hero calls');
  const owners = ids.map((id) => {
    const { counts: rows, keys } = forSource.get(id);
    assert(deps.has(id) && Object.keys(rows).length, 'Missing evidence for ' + id + ' in ' + ledger.match);
    const category = rows.battle
      ? 'battle'
      : rows.event
        ? 'event'
        : rows.status || rows.published
          ? 'status'
          : 'dictionary';
    const profile = { ...calls(id), boundaries: boundary.calls(id) };
    assert(profile.load.index > 0, 'Missing load calls for ' + id);
    return { id, category, rows, keys, calls: profile };
  });
  return {
    match: ledger.match,
    inputSha256: ledger.afterSha256,
    ...counts,
    inactiveHeroCalls,
    uniqueRows: totals,
    boundaryTimesMs: times,
    boundaryScenes: times.length * 3,
    owners
  };
}

function read(file) {
  const [header, ...lines] = fs.readFileSync(file, 'utf8').trimEnd().split(/\r?\n/);
  const keys = header.split('\t');
  assert(lines.length && keys.length === new Set(keys).size, 'Invalid result ledger ' + file);
  for (const key of ['match', 'status', 'afterSha256', 'activeHeroes', 'outsideRosterHeroes', 'inactiveHeroCalls'])
    assert(keys.includes(key), 'Missing ledger column ' + key);
  return lines.map((line) => {
    const row = line.split('\t');
    assert.equal(row.length, keys.length, file);
    return Object.fromEntries(keys.map((k, i) => [k, row[i]]));
  });
}
// Even rows with an empty outside-roster column must agree with the
// independent number of distinct roster slots. Compact exports start with
// heroNames. Fall back to full JSON parsing for differently formatted inputs.
function roster(file) {
  const fd = fs.openSync(file, 'r');
  let match;
  try {
    const buf = Buffer.alloc(16384);
    const size = fs.readSync(fd, buf, 0, buf.length, 0);
    match = /"heroNames":(\["[a-z0-9_]+"(?:,"[a-z0-9_]+")*\])/.exec(buf.toString('utf8', 0, size));
  } finally {
    fs.closeSync(fd);
  }
  return new Set(match ? JSON.parse(match[1]) : JSON.parse(fs.readFileSync(file)).heroNames);
}
function main() {
  testCounting();
  const clock = eventTimes(10);
  clock.add(0, 4);
  clock.add(4);
  clock.add(9, 10);
  assert.deepEqual(clock.sorted(), [0, 1, 2, 3, 4, 5, 8, 9, 10]);
  const { values: v } = parseArgs({
    options: {
      index: { type: 'string' },
      corrected: { type: 'string' },
      input: { type: 'string' },
      count: { type: 'string' },
      out: { type: 'string' },
      cache: { type: 'string' }
    }
  });
  assert(
    v.input && v.index && v.out?.endsWith('.jsonl'),
    'Supply --input DIR --index INDEX.tsv --out FILE.jsonl [--corrected CORRECTED.tsv] [--count N] [--cache DIR]'
  );
  const sources = catalog(),
    lookup = resolver(sources);
  const rows = read(v.index),
    byId = new Map(rows.map((r) => [r.match, r]));
  assert.equal(byId.size, rows.length, 'Duplicate match IDs');
  if (v.count) assert.equal(rows.length, +v.count);
  if (v.corrected)
    for (const r of read(v.corrected)) {
      assert.equal(byId.get(r.match)?.status, 'BOTH_REJECTED');
      byId.set(r.match, r);
    }
  if (v.cache) fs.mkdirSync(v.cache, { recursive: true });
  const signature = digest(
    JSON.stringify([
      ...[
        __filename,
        require.resolve('./index-audit.cjs'),
        require.resolve('../battle-record-coverage.cjs'),
        require.resolve('../compare-battle-index.cjs'),
        require.resolve('./dependencies.cjs'),
        require.resolve('./catalog.cjs'),
        require.resolve('./inputs.cjs'),
        require.resolve('./event-keys.cjs'),
        require.resolve('../player-source.cjs')
      ].map((file) => digest(fs.readFileSync(file))),
      process.version,
      lookup.fingerprint,
      player.files('battle').map((file) => [file, digest(player.source(file))])
    ])
  );
  const report = [];
  for (const r of byId.values()) {
    assert(/^\d+$/.test(r.match) && sources.byId.has(r.match), r.match);
    assert.equal(r.status, 'MATCH', r.match);
    assert.equal(r.inactiveHeroCalls, '0', r.match);
    const file = path.join(v.input, r.match + '.json');
    const registered = roster(file);
    const extra = r.outsideRosterHeroes.split(',').filter(Boolean);
    for (const name of extra) assert(!registered.has(name), 'Roster duplicate ' + name);
    assert.equal(registered.size + new Set(extra).size, +r.activeHeroes, 'Roster count ' + r.match);
    if (!r.outsideRosterHeroes) continue;
    const raw = fs.readFileSync(file);
    assert.equal(digest(raw), r.afterSha256, r.match);
    const token = digest(signature + JSON.stringify(r));
    const cache = v.cache && path.join(v.cache, token + '.json');
    let entry;
    if (cache && fs.existsSync(cache)) {
      const saved = JSON.parse(fs.readFileSync(cache, 'utf8'));
      assert.equal(saved.digest, digest(token + JSON.stringify(saved.entry)), 'Invalid cached entry ' + r.match);
      entry = saved.entry;
    } else {
      entry = examine(r, raw, sources, lookup);
      if (cache) {
        const temporary = cache + '.' + process.pid;
        fs.writeFileSync(temporary, JSON.stringify({ entry, digest: digest(token + JSON.stringify(entry)) }));
        fs.renameSync(temporary, cache);
      }
    }
    assert(entry.match === r.match && entry.inputSha256 === r.afterSha256);
    report.push(entry);
    console.log(r.match, entry.owners.map((owner) => owner.id + '=' + owner.category).join(','));
    global.gc?.();
  }
  report.sort((a, b) => a.match.localeCompare(b.match));
  fs.writeFileSync(v.out, report.map((r) => JSON.stringify(r) + '\n').join(''));
  console.log('Outside roster', report.length, 'of', rows.length, 'matches, source digest', signature);
}
main();
