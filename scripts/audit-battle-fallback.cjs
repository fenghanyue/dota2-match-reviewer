// Audit the declared sources without an index.js against actual replay inputs.
// Keep purchase/inventory evidence separate from rows that can reach the map.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const {parseArgs, isDeepStrictEqual} = require('node:util');
const player = require('./player-source.cjs');
const {collect} = require('./battle-record-coverage.cjs');
const hash = input => createHash('sha256').update(input).digest('hex');
const fields = ['itemKeys', 'purchases', 'skillKeys', 'upgrades', 'battleNames', 'combatRows',
  'additions', 'stacks', 'removals', 'otherEvents', 'publishedStatuses', 'dynamicChoices',
  'legacyIntervals', 'paintCalls', 'changedScenes'];

function observer() {
  const context = vm.createContext({
    console, URLSearchParams, location: {search: ''}, localStorage: {getItem: () => null},
    fetch: () => new Promise(() => {})
  });
  const run = source => vm.runInContext(source, context);
  const signature = [__filename, require.resolve('./battle-record-coverage.cjs')].map(f => hash(fs.readFileSync(f)));
  for (const file of player.files('battle')) {
    const source = player.source(file);
    signature.push([file, hash(source)]);
    vm.runInContext(source, context, {filename: file});
  }
  const {BattleSources: sources, BattleIndex: api, BattleTimeline: clock, Replay: replay} =
    run('({BattleSources,BattleIndex,BattleTimeline,Replay})');
  const empty = api.create({heroNames: [], teams: [], frames: [], events: [], duration: 0}, [], [], []);
  const items = empty.choices(-1, 'all').items;
  const pending = new Map();
  for (const kind of ['heroes', 'items', 'units']) {
    const dir = path.join(__dirname, '../battle', kind);
    for (const id of fs.readdirSync(dir).sort()) {
      const entry = path.join(dir, id);
      if (!fs.existsSync(path.join(entry, 'manifest.json')) || fs.existsSync(path.join(entry, 'index.js'))) continue;
      assert.equal(sources.registered(id), false, 'Unexpected installed source ' + id);
      const option = items.has(id) && replay.labels.itemChoice(id)
        ? api.chosen(empty.p, 'item', id) ? 'default' : 'optIn' : '-';
      pending.set(id, {kind, option});
    }
  }
  const resolved = new Map();
  function passive(key) {
    if (!key) return;
    if (!resolved.has(key)) {
      const id = api.owner(key);
      resolved.set(key, pending.has(id) ? id : undefined);
    }
    return resolved.get(key);
  }

  // The observation stays inside this test VM. An interval is counted if
  // the inherited route tries to schedule it, even when filtering hides it.
  const original = clock.Intervals.prototype.add;
  let probe;
  clock.Intervals.prototype.add = function(kind, row, start, end, extra, paint, id, accept) {
    if (id !== 'events_legacy') return Reflect.apply(original, this, arguments);
    const {b} = probe;
    let key;
    if (!Array.isArray(row)) key = row.sourceKey || row.skill || row.kind;
    else if (['cast', 'action', 'hits'].includes(kind)) key = b.names[row[1]];
    else if (kind === 'flights') key = b.names[row[2]];
    else key = b.names[b.casts[row[2]]?.[1]];
    const owner = passive(key);
    if (!owner) return Reflect.apply(original, this, arguments);
    const entry = {owner, start, end, calls: 0};
    probe.intervals.push(entry);
    function observe(event, frame) {
      if (probe.omit === entry) return;
      if (!probe.omit && probe.testing === entry) entry.calls++;
      return paint.call(this, event, frame);
    }
    return original.call(this, kind, row, start, end, extra, observe, id, accept);
  };

  function inspect(data) {
    const b = data.battle, counts = {}, unknown = {};
    const count = (id, field, by = 1) => {
      const record = counts[id] ??= {};
      record[field] = (record[field] || 0) + by;
    };
    const item = raw => typeof raw === 'string' && raw ? raw.startsWith('item_') ? raw : 'item_' + raw : null;
    let candidate = false;
    function note(field, key, inspect = true) {
      const id = passive(key);
      if (id) {
        count(id, field);
        if (inspect) candidate = true;
      }
    }
    for (const k of data.itemKeys || []) note('itemKeys', item(k), false);
    for (const r of data.purchases || []) note('purchases', item(r[3]), false);
    for (const k of data.skillKeys || []) note('skillKeys', k, false);
    for (const r of data.skillUpgrades || []) note('upgrades', r[3], false);
    for (const k of b.names) note('battleNames', k);
    collect(b, (key, field) => {
      if (!key) return;
      note('combatRows', key);
      if (!api.owner(key)) {
        const name = field + '.' + key;
        unknown[name] = (unknown[name] || 0) + 1;
      }
    });
    for (const e of data.events || []) {
      const a = passive(e[5]), b = passive(e[9]), c = passive(e[13]), d = passive(replay.effect[e[5]]?.[1]);
      if (!a && !b && !c && !d) continue;
      const field = e[2] === 'modifier_add' ? 'additions' : e[2] === 'modifier_remove' ? 'removals'
        : e[2] === 'modifier_stack' || e[2] === 'modifier_stack_event' ? 'stacks' : 'otherEvents';
      for (const id of new Set([a, b, c, d])) if (id) count(id, field);
      candidate = true;
    }
    for (const r of data.extraDamage || []) note('otherEvents', r[4]);

    // A catalog entry or a purchase alone never creates a combat record.
    // Build a full model only for archives with a relevant raw signal.
    if (candidate) {
      probe = {b, intervals: [], omit: null};
      context.fixture = data;
      const rows = run('view="all";seekTime=0;idx=0;who=0;data=Replay.expandFrames(fixture);' +
        'frames=data.frames;events=data.events;packState();highlights=Review.events(data);statuses');
      for (const list of rows) for (const s of list) {
        const ids = new Set([passive(s.sourceKey), passive(s.skill), passive(s.kind)]);
        for (const id of ids) if (id) count(id, 'publishedStatuses');
      }
      const model = run('battle=BattleIndex.create(data,statuses,highlights,towers,battleSupplement);battle');
      const start = model.choices(-1, 'all'), end = model.choices(data.duration, 'all');
      for (const k of end.items) if (!start.items.has(k)) note('dynamicChoices', k);
      for (const [j, keys] of end.groups) for (const k of keys)
        if (!start.groups.get(j)?.has(k)) note('dynamicChoices', k);
      for (const [k, [, skill]] of end.states) if (!start.states.has(k)) {
        for (const id of new Set([passive(skill), passive(k)])) if (id) count(id, 'dynamicChoices');
      }

      // Compare a frame to itself with one observed callback withheld.
      // This catches anonymous or duplicate-suppressed output without adding
      // hidden source IDs to the scene or relying on an icon's display key.
      for (const entry of probe.intervals) {
        const {owner, start, end} = entry;
        probe.testing = entry;
        count(owner, 'legacyIntervals');
        if (end <= start || start < 0) continue;
        const times = new Set([start, Math.min(end - 1, start + 1), Math.floor((start + end) / 2), end - 1]);
        for (const mode of ['default', 'all']) {
          for (const group of ['skill', 'item', 'state', 'global']) model.p[group + 'Mode'] = mode;
          model.p.layers.attacks = mode === 'all';
          for (const t of times) for (const side of ['all', 'rad', 'dire']) {
            const scene = model.at(t / 1000, side);
            probe.omit = entry;
            const without = model.at(t / 1000, side);
            probe.omit = null;
            if (!isDeepStrictEqual(scene, without)) count(owner, 'changedScenes');
          }
        }
        count(owner, 'paintCalls', entry.calls);
      }
      probe = null;
    }
    return {id: String(data.id), candidate, counts, unknown};
  }
  return {pending, inspect, signature: hash(JSON.stringify([signature, [...pending]]))};
}

function verifyObserver() {
  const {fixture} = require('./battle-tests/records.cjs');
  const {pending, inspect} = observer();
  const entry = [...pending].find(([, row]) => row.option === 'optIn');
  assert(entry, 'An unimplemented catalog entry is required to exercise the compatibility route');
  const [id] = entry;
  const purchase = fixture(['alpha'], []);
  purchase.itemKeys = [id.slice(5)];
  purchase.purchases = [[1, 1, 0, id]];
  const plain = inspect(purchase);
  assert.equal(plain.candidate, false);
  assert.deepEqual(plain.counts[id], {itemKeys: 1, purchases: 1});
  // Insert a raw cue deliberately to prove that a missing registration
  // cannot disappear from the observation just because defaults hide it.
  const withCue = fixture(['alpha'], [id]);
  withCue.battle.casts = [[1000, 0, 0, -1, 15, 44, 77, 0, 1, 1, 0, 0, 0, 10000, 14000, 0]];
  const injected = inspect(withCue);
  assert.equal(injected.candidate, true);
  assert.deepEqual(injected.counts[id], {battleNames: 1, combatRows: 1, legacyIntervals: 1,
    paintCalls: 24, changedScenes: 12});
  const unknown = fixture(['alpha'], ['missing_audit_source']);
  unknown.battle.hits = [[1000, 0, 0, 0, 15, 10000, 14000, 1]];
  assert.deepEqual(inspect(unknown).unknown, {'hits.missing_audit_source': 1});
  console.log('PASS metadata-only purchase, injected compatibility cue, unknown named hit');
}

function main() {
  const {values} = parseArgs({options: {
    input: {type: 'string'}, corrected: {type: 'string'}, out: {type: 'string'},
    count: {type: 'string'}, cache: {type: 'string'}, 'self-test': {type: 'boolean'}
  }});
  if (values['self-test']) return verifyObserver();
  assert(values.input && values.out?.endsWith('.tsv'), 'Supply --input DIR --out ledger.tsv [--corrected DIR] [--count N] [--cache DIR]');
  const names = fs.readdirSync(values.input).filter(n => /^\d+\.json$/.test(n)).sort();
  assert(names.length && (values.count === undefined || Number(values.count) === names.length), 'Unexpected sample count ' + names.length);
  const {pending, inspect, signature} = observer();
  if (values.cache) fs.mkdirSync(values.cache, {recursive: true});
  const totals = new Map();
  for (const [id, {kind, option}] of pending) totals.set(id, {kind, option, matches: [], counts: {}});
  const unknown = {}, modeled = [];
  for (const name of names) {
    const replacement = values.corrected && path.join(values.corrected, name);
    const file = replacement && fs.existsSync(replacement) ? replacement : path.join(values.input, name);
    const input = fs.readFileSync(file);
    const cache = values.cache && path.join(values.cache, hash(signature + hash(input)) + '.json');
    let record;
    if (cache && fs.existsSync(cache)) record = JSON.parse(fs.readFileSync(cache));
    else {
      record = inspect(JSON.parse(input));
      if (cache) {
        const tmp = cache + '.' + process.pid;
        fs.writeFileSync(tmp, JSON.stringify(record));
        fs.renameSync(tmp, cache);
      }
    }
    assert.equal(record.id + '.json', name);
    if (record.candidate) modeled.push(record.id);
    for (const [key, n] of Object.entries(record.unknown)) unknown[key] = (unknown[key] || 0) + n;
    for (const [id, values] of Object.entries(record.counts)) {
      const {counts, matches} = totals.get(id);
      matches.push(record.id);
      for (const [k, n] of Object.entries(values)) counts[k] = (counts[k] || 0) + n;
    }
  }
  const rows = [['owner', 'kind', 'staticItemChoice', ...fields, 'matches', 'ids']];
  const findings = [];
  for (const [id, {kind, option, counts, matches}] of totals) {
    rows.push([id, kind, option, ...fields.map(k => counts[k] || 0), matches.length, matches.join(',') || '-']);
    if (counts.combatRows || counts.publishedStatuses || counts.dynamicChoices || counts.legacyIntervals) findings.push(id);
  }
  fs.writeFileSync(values.out, rows.map(row => row.join('\t')).join('\n') + '\n');
  console.log(JSON.stringify({sources: pending.size, matches: names.length, modeled, findings, unknown}));
  if (findings.length || Object.keys(unknown).length) process.exitCode = 1;
}
if (require.main === module) main();
