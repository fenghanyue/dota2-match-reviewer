// Check named raw event rows against both the manifests and the player's
// public routing table. Rebuild the status lists without selecting a camera
// or generating any scenes. Each published record reports its own owner.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const {parseArgs} = require('node:util');

function summarize(data, registry, collect) {
  const {declared, owner, registered} = registry;
  const names = {owners: new Set(), metadata: new Set(), unknown: new Set(), aliases: new Set()};
  function empty() {
    return {rows: 0, keyed: 0, keys: 0, twoOwners: 0, aliasRows: 0, metadataRows: 0, unknownRows: 0};
  }
  const battle = empty(), events = empty();
  function row(out, primary, secondary) {
    out.rows++;
    if (!primary && !secondary) return;
    out.keyed++;
    let first, alias = false, passive = false, unknown = false;
    const keys = secondary && secondary !== primary ? [primary, secondary] : [primary];
    for (const key of keys) {
      if (!key) continue;
      assert.equal(typeof key, 'string');
      out.keys++;
      const actual = owner(key), literal = declared.get(key);
      if (literal) assert.equal(actual, literal, 'conflicting owner for ' + key);
      if (!actual) {
        unknown = true;
        names.unknown.add(key);
      } else {
        if (!literal) {
          alias = true;
          names.aliases.add(key);
        }
        if (registered(actual)) names.owners.add(actual);
        else {
          passive = true;
          names.metadata.add(actual);
        }
        if (first && actual !== first) out.twoOwners++;
      }
      first = actual || null;
    }
    out.aliasRows += Number(alias);
    out.metadataRows += Number(passive);
    out.unknownRows += Number(unknown);
  }
  collect(data.battle, key => row(battle, key));
  for (const e of data.events) {
    const kind = e[2];
    if (kind.startsWith('modifier_')) row(events, e[9], e[13]);
    else if (kind === 'ability' || kind === 'damage' || kind === 'item') row(events, e[5]);
    else row(events);
  }
  return {battle, events, names};
}

function publications(panel, registry) {
  const stats = {rows: 0, keyed: 0, hiddenSource: 0, redirected: 0,
    anonymousFallback: 0, namedFallback: 0, misrouted: 0};
  const unknown = new Set(), conflicts = new Set();
  for (const list of panel.statuses) for (const state of list) {
    const source = state.sourceKey ?? state.skill;
    const handler = panel.source(state).id;
    stats.rows++;
    if (source) stats.keyed++;
    if (state.sourceKey) {
      stats.hiddenSource++;
      if (state.sourceKey !== state.skill) stats.redirected++;
    }
    if (handler === 'events_status') {
      if (source) stats.namedFallback++;
      else stats.anonymousFallback++;
      unknown.add(state.kind + '/' + (source || '-'));
      continue;
    }
    const id = registry.owner(source);
    if (source && id !== handler) {
      stats.misrouted++;
      conflicts.add([state.kind, source, id || '-', handler].join('/'));
    }
  }
  return {stats, unknown, conflicts};
}

// Separately account for records without a local skill field. A flight
// can still have a cast in the coverage report. Keep that distinction
// visible when checking which records need historical compatibility.
function unnamed(data, panel, {owner, registered, replicaKey}) {
  const b = data.battle;
  const stats = {attack: 0, historicalFlight: 0, attackWithCast: 0, flightWithCast: 0,
    modifier: 0, correspondence: 0, replicaByHero: 0, historicalReplica: 0,
    stateByKind: 0, historicalState: 0};
  const known = key => Boolean(key && registered(owner(key)));
  for (const row of b.flights || []) {
    if (b.names[row[2]]) continue;
    const cast = b.names[b.casts[row[6]]?.[1]];
    if (row[5] === 0) stats[cast ? 'attackWithCast' : 'attack']++;
    else stats[cast ? 'flightWithCast' : 'historicalFlight']++;
  }
  for (const row of b.links || []) {
    if (!b.names[row[8]]) stats[known(b.names[row[2]]) ? 'modifier' : 'correspondence']++;
  }
  for (const row of b.replicas || []) {
    if (!b.names[row[7]]) stats[known(replicaKey(data.heroNames[row[3]])) ? 'replicaByHero' : 'historicalReplica']++;
  }
  for (const list of panel.statuses) for (const state of list) {
    if (!state.sourceKey && !state.skill) stats[known(state.kind) ? 'stateByKind' : 'historicalState']++;
  }
  return stats;
}

// A raw skill slot survives even when the source has no combat behavior.
// This reads the expanded slot values. It does not synthesize a cast.
function skillSlots(data, registry) {
  const keys = new Set();
  for (const key of data.skillKeys || []) {
    const id = registry.owner(key);
    if (id && !registry.registered(id)) keys.add(key);
  }
  if (!keys.size) return [];
  const spans = [], latest = new Map();
  for (let i = 0; i < data.frames.length; i++) {
    const frame = data.frames[i];
    for (const [player, hero] of frame[2].entries()) {
      for (const [slot, entry] of (hero?.[9] || []).entries()) {
        if (!entry || !keys.has(entry[0])) continue;
        const id = player + '/' + slot;
        const prior = latest.get(id);
        if (prior && prior.last === i - 1 && JSON.stringify(entry) === JSON.stringify(prior.entry)) {
          prior.last = i;
          prior.end = frame[1];
          continue;
        }
        const span = {player, hero: data.heroNames[player], slot, entry, first: i, last: i,
          start: frame[1], end: frame[1]};
        spans.push(span);
        latest.set(id, span);
      }
    }
  }
  return spans;
}

function check() {
  const declared = new Map([['one', 'a'], ['two', 'b'], ['other', 'a'], ['passive', 'c']]);
  const registry = {
    declared,
    registered: id => id !== 'c',
    owner: key => key === 'alias' ? 'b' : declared.get(key)
  };
  const status = (a, b) => ({2: 'modifier_add', 5: 'status_name', 9: a, 13: b});
  const input = {
    battle: ['one', 'alias', null, 'missing', 'passive'],
    events: [status('one', 'one'), status('other', 'one'), status('one', 'two'),
      status('passive', 'passive'), status(null, 'alias'), status('missing', 'missing'),
      {2: 'ability', 5: 'two'}, {2: 'damage'}, {2: 'item', 5: 'passive'}, {2: 'death'}]
  };
  const collect = (data, visit) => data.forEach(key => visit(key));
  const {battle, events, names} = summarize(input, registry, collect);
  assert.deepEqual(battle, {rows: 5, keyed: 4, keys: 4, twoOwners: 0, aliasRows: 1, metadataRows: 1, unknownRows: 1});
  assert.deepEqual(events, {rows: 10, keyed: 8, keys: 10, twoOwners: 1, aliasRows: 1, metadataRows: 2, unknownRows: 1});
  assert.deepEqual([...names.owners], ['a', 'b']);
  assert.deepEqual([...names.metadata], ['c']);
  assert.deepEqual([...names.unknown], ['missing']);
  assert.deepEqual([...names.aliases], ['alias']);
  const invalid = {...registry, owner: () => 'b'};
  assert.throws(() => summarize(input, invalid, collect), /conflicting owner/);
  const panel = {
    statuses: [[{skill: 'one', id: 'a'}, {kind: 'old', id: 'events_status'},
      {kind: 'copied', skill: 'one', sourceKey: 'two', id: 'b'}],
      [{kind: 'wrong', skill: 'one', id: 'b'}, {kind: 'unresolved', skill: 'other-key', id: 'a'},
        {kind: 'dropped', skill: 'one', id: 'events_status'}]],
    source: row => ({id: row.id})
  };
  const actual = publications(panel, registry);
  assert.deepEqual(actual.stats, {rows: 6, keyed: 5, hiddenSource: 1, redirected: 1,
    anonymousFallback: 1, namedFallback: 1, misrouted: 2});
  assert.deepEqual([...actual.unknown], ['old/-', 'dropped/one']);
  assert.deepEqual([...actual.conflicts], ['wrong/one/a/b', 'unresolved/other-key/-/a']);
  const frames = [[0, 1, [{9: [['one'], ['passive', 1]]}]], [1, 2, [{9: [null, ['passive', 1]]}]],
    [2, 3, [{9: []}]], [3, 4, [{9: [['passive', 2]]}]], [4, 5, [{9: [['passive', 1]]}]]];
  assert.deepEqual(skillSlots({skillKeys: ['one', 'passive'], heroNames: ['h'], frames}, registry),
    [[1, 1, 0, 1], [0, 2, 3, 3], [0, 1, 4, 4]].map(([slot, level, first, last]) =>
      ({player: 0, hero: 'h', slot, entry: ['passive', level], first, last, start: first + 1, end: last + 1})));
  const fixture = {heroNames: ['a'], battle: {
    names: ['one', 'two', 'passive'], casts: [[0, 1]],
    flights: [{2: 1}, {5: 0}, {5: 0, 6: 0}, {5: 1, 6: 0}, {5: 1}],
    links: [{2: 0, 8: 1}, {2: 0}, {2: 2}, {}], replicas: [{7: 1}, {3: 0}, {}]
  }};
  assert.deepEqual(unnamed(fixture, {statuses: [[{skill: 'two'}, {sourceKey: 'one'}, {kind: 'one'}, {}]]},
    {...registry, replicaKey: name => name === 'a' ? 'one' : null}),
    {attack: 1, historicalFlight: 1, attackWithCast: 1, flightWithCast: 1,
      modifier: 1, correspondence: 2, replicaByHero: 1, historicalReplica: 1, stateByKind: 1, historicalState: 1});
  console.log('PASS missing, aliased, conflicting and repeated keys, private sources and anonymous status routing');
}

function main() {
  const {values} = parseArgs({options: {
    'self-test': {type: 'boolean'}, input: {type: 'string'}, out: {type: 'string'},
    root: {type: 'string'}, corrected: {type: 'string'}, count: {type: 'string', default: '165'}
  }});
  if (values['self-test']) return check();
  assert(values.input && values.out?.endsWith('.tsv'), 'Supply --input EXPORTS --out REPORT.tsv');
  const root = path.resolve(values.root || path.join(__dirname, '../../..'));
  const {declared, collect} = require(path.join(root, 'scripts/battle-record-coverage.cjs'));
  const player = require(path.join(root, 'scripts/player-source.cjs'));
  const context = vm.createContext({
    console, URLSearchParams, location: {search: ''}, localStorage: {getItem: () => null},
    fetch: () => new Promise(() => {})
  });
  for (const file of player.files('battle')) vm.runInContext(player.source(file), context, {filename: file});
  const registry = vm.runInContext(
    '({owner:BattleIndex.owner,registered:BattleSources.registered,replicaKey:BattleSources.replicaKey})', context);
  const compile = vm.runInContext(`(data) => {
    const slots = new Map(data.heroNames.map((name, i) => [Replay.key(name), i]));
    Replay.expandFrames(data);
    return ReplayPanels.compileStatuses(data, data.frames, data.events, slots);
  }`, context);
  registry.declared = declared(path.join(root, 'battle'));
  for (const [key, id] of registry.declared) assert.equal(registry.owner(key), id, key);
  const files = fs.readdirSync(values.input).filter(k => /^\d+\.json$/.test(k)).sort();
  assert(files.length > 0);
  assert.equal(files.length, Number(values.count));
  const report = [], active = new Set(), passive = new Set(), unknown = new Set(), aliases = new Set();
  const statusFallback = new Set(), statusConflicts = new Set();
  const all = {owners: active, metadata: passive, unknown, aliases, statusFallback, statusConflicts};
  const totals = {};
  for (const file of files) {
    const replacement = values.corrected && path.join(values.corrected, file);
    const source = replacement && fs.existsSync(replacement) ? replacement : path.join(values.input, file);
    const bytes = fs.readFileSync(source);
    const data = JSON.parse(bytes);
    assert.equal(String(data.id) + '.json', file);
    const result = summarize(data, registry, collect);
    const compiled = compile(data);
    const panel = publications(compiled, registry);
    result.unnamed = unnamed(data, compiled, registry);
    assert.equal(panel.stats.keyed + result.unnamed.stateByKind + result.unnamed.historicalState, panel.stats.rows);
    result.states = panel.stats;
    result.names.statusFallback = panel.unknown;
    result.names.statusConflicts = panel.conflicts;
    const row = {match: String(data.id), sha256: createHash('sha256').update(bytes).digest('hex')};
    for (const group of ['battle', 'events', 'states', 'unnamed']) {
      for (const [key, value] of Object.entries(result[group])) {
        const field = group + '.' + key;
        totals[field] = (totals[field] || 0) + value;
        row[field] = value;
      }
    }
    for (const [name, entries] of Object.entries(result.names)) {
      for (const entry of entries) all[name].add(entry);
      row[name] = [...entries].sort().join(',') || '-';
    }
    const slots = skillSlots(data, registry);
    row.skillSlots = slots.length ? JSON.stringify(slots) : '-';
    if (!report.length) report.push(Object.keys(row).join('\t'));
    report.push(Object.values(row).join('\t'));
    if (row.statusConflicts !== '-' || row.unknown !== '-' || row['states.namedFallback'] || row['battle.metadataRows'] ||
        row['unnamed.flightWithCast'] || row['unnamed.attackWithCast'])
      console.error('Check ownership', row.match, row.statusConflicts, row.unknown, row.statusFallback, row.metadata);
    if ((report.length - 1) % 5 === 0 || report.length - 1 === files.length)
      console.error('Checked', report.length - 1, 'of', files.length, 'through', row.match);
  }
  fs.writeFileSync(values.out, report.join('\n') + '\n');
  console.log(JSON.stringify({matches: files.length, keys: registry.declared.size, active: active.size,
    statusFallback: [...statusFallback].sort(), statusConflicts: [...statusConflicts].sort(),
    metadata: [...passive].sort(), aliases: [...aliases].sort(), unknown: [...unknown].sort(), totals}));
  if (unknown.size || totals['battle.metadataRows'] || statusConflicts.size ||
      totals['states.namedFallback']) process.exitCode = 1;
}

main();
