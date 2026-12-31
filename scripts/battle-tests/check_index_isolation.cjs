// Compare a trusted, already built subset against the complete player in
// this checkout. Removed declarations are checked separately, and every
// remaining field must still match in both value and order.
'use strict';
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const vm = require('node:vm');
const { catalog } = require('./catalog.cjs');
const { dependencies, resolver } = require('./dependencies.cjs');
const { same, schedule, requireProfile } = require('../compare-battle-index.cjs');
const root = path.resolve(__dirname, '../..');
const digest = (text) => createHash('sha256').update(text).digest('hex');

function load(folder, raw) {
  const player = require(path.join(folder, 'scripts/player-source.cjs'));
  const storage = new Map();
  const localStorage = { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) };
  const context = vm.createContext({
    console,
    performance,
    URLSearchParams,
    location: { search: '' },
    localStorage,
    fetch: () => new Promise(() => {})
  });
  const hashes = {};
  for (const file of player.files('battle')) {
    const text = player.source(file);
    hashes[file] = digest(text);
    vm.runInContext(text, context, { filename: file });
  }
  context.fixture = JSON.parse(raw);
  const result = vm.runInContext(
    `
    ReplayProfile.start();
    view='all';seekTime=0;idx=0;who=0;data=Replay.expandFrames(fixture);
    frames=data.frames;events=data.events;packState();highlights=Review.events(data);
    battle=BattleIndex.create(data,statuses,highlights,towers,battleSupplement);
    ({api:BattleIndex,data,index:battle,statuses,profile:ReplayProfile,
      registrations:[...BattleSources.descriptors()]})
  `,
    context
  );
  return { ...result, hashes };
}

// Read expected deletions from the input directories and their registrations,
// never by taking the differences that happened to appear at runtime.
function declarations(sources, before, after, removed, subset, evidence) {
  const ids = new Set(removed);
  assert(ids.size && ids.size === removed.length, 'Expected distinct deleted source IDs');
  const states = [],
    items = [],
    channels = {},
    fields = {};
  for (const id of ids) {
    const source = sources.owners.get(id);
    assert(source, 'Unknown source ' + id);
    assert(!evidence.has(id), 'Game depends on ' + id + ': ' + evidence.get(id));
    assert(!fs.existsSync(path.join(subset, 'battle', source.kind, id)), 'Still installed: ' + id);
    const metadata = path.join(source.owner, 'metadata.json');
    if (fs.existsSync(metadata))
      states.push(...Object.keys(JSON.parse(fs.readFileSync(metadata, 'utf8')).effects || {}));
    if (source.kind === 'items') items.push(id);
    const entry = before.registrations.find((row) => row.id === id);
    assert(entry, 'Missing reference index for ' + id);
    for (const [, field, type] of entry.outputs || []) fields[field] = type;
    Object.assign(channels, entry.targetedChannels);
  }
  const retained = before.registrations.filter((row) => !ids.has(row.id)).map((row) => row.id);
  same(
    retained,
    after.registrations.map((row) => row.id),
    'retained registrations'
  );
  for (const id of ids) assert(!before.index.modules.has(id), 'Activated ' + id);
  for (const [key, value] of Object.entries(channels))
    same(before.api.targetedChannels[key], value, 'declared channel.' + key);
  for (const state of states) assert(before.index.effects.has(state), 'Expected a registered effect: ' + state);
  return { states, items, channels, fields };
}

function except(record, excluded) {
  return Object.fromEntries(Object.entries(record).filter(([key]) => !Object.hasOwn(excluded, key)));
}
function erase(collection, keys) {
  const copy =
    Object.prototype.toString.call(collection) === '[object Map]' ? new Map(collection) : new Set(collection);
  for (const key of keys) assert(copy.delete(key), 'Missing declared key ' + key);
  return copy;
}
function scene(full, subset, fields, where) {
  for (const [key, type] of Object.entries(fields)) {
    const empty = { list: [], map: new Map(), set: new Set(), null: null };
    assert(Object.hasOwn(empty, type), 'Unknown output type ' + type);
    assert(Object.hasOwn(full, key), 'Missing declared scene field ' + key);
    same(full[key], empty[type], where + '.expectedEmpty.' + key);
  }
  same(except(full, fields), subset, where);
}
function counterexamples() {
  const fields = { x: 'map', y: 'list' };
  const full = { a: 1, x: new Map(), y: [], b: 2 },
    reduced = { a: 1, b: 2 };
  scene(full, reduced, fields, 'test');
  for (const x of [new Map([[0, 1]]), [], undefined])
    assert.throws(() => scene({ ...full, x }, reduced, fields, 'test'));
  assert.throws(() => scene({ ...full, y: [{}] }, reduced, fields, 'test'));
  for (const x of [{ a: 1 }, { a: 1, b: 3 }, { b: 2, a: 1 }, { ...reduced, y: [] }])
    assert.throws(() => scene(full, x, fields, 'test'));
  assert.throws(() => erase(new Set(['a']), ['other']));
}
function rawDifference(full, subset, where) {
  try {
    same(full, subset, where);
  } catch (error) {
    return error.message;
  }
  return null;
}
function settings(before, after, expected, report) {
  const a = before.index,
    b = after.index;
  same(before.statuses, after.statuses, 'statuses');
  for (const key of ['globals', 'globalNames', 'layers', 'unitLayers', 'categories', 'groupKeys'])
    same(before.api[key], after.api[key], 'settings.' + key);
  report.strict.targetedChannels = rawDifference(
    before.api.targetedChannels,
    after.api.targetedChannels,
    'settings.targetedChannels'
  );
  same(except(before.api.targetedChannels, expected.channels), after.api.targetedChannels, 'retained channels');
  for (const key of ['enhanced', 'capabilities', 'hasCreeps', 'skills', 'p', 'active', 'modules'])
    same(a[key], b[key], key);
  report.strict.effects = rawDifference(a.effects, b.effects, 'effects');
  same(erase(a.effects, expected.states), b.effects, 'retained effects');
  const keys = new Set([
    ...(before.data.battle?.names || []),
    ...b.effects.keys(),
    ...[...a.skills.values()].flatMap((s) => [...s])
  ]);
  for (const key of keys) {
    for (const group of ['item', 'skill', 'state'])
      same(before.api.chosen(a.p, group, key), after.api.chosen(b.p, group, key), group + '.' + key);
    for (const method of ['category', 'priority', 'timedState'])
      same(before.api[method](key), after.api[method](key), method + '.' + key);
  }
  const duration = Math.round(before.data.duration * 1000);
  for (const side of ['all', 'rad', 'dire'])
    for (const t of [0, duration - 1, Math.round(duration / 2)]) {
      const u = a.choices(t / 1000, side),
        v = b.choices(t / 1000, side);
      if (!report.choices) {
        report.strict.choiceStates = rawDifference(u.states, v.states, 'choices.states');
        report.strict.choiceItems = rawDifference(u.items, v.items, 'choices.items');
      }
      same(
        { ...u, states: erase(u.states, expected.states), items: erase(u.items, expected.items) },
        v,
        'retained choices.' + side + '.' + t
      );
      report.choices++;
    }
}

function frames(before, after, fields, report) {
  const a = before.index,
    b = after.index,
    data = before.data;
  const times = schedule(data);
  for (const mode of ['default', 'all']) {
    if (mode === 'all')
      for (const model of [a, b]) {
        for (const group of ['global', 'skill', 'state', 'item']) model.p[group + 'Mode'] = 'all';
        model.p.layers.attacks = true;
      }
    for (const side of ['all', 'rad', 'dire'])
      for (const t of times) {
        const where = mode + '.' + side + '.' + t,
          seconds = t / 1000;
        const full = a.at(seconds, side),
          reduced = b.at(seconds, side);
        if (!report.scenes) report.strict.scene = rawDifference(full, reduced, where);
        scene(full, reduced, fields, where);
        report.scenes++;
        same(
          a.playbackTime((t - 1000) / 1000, seconds, side),
          b.playbackTime((t - 1000) / 1000, seconds, side),
          where + '.playbackTime'
        );
        report.playbackQueries++;
        if (mode === 'default')
          for (let j = 0; j < data.heroNames.length; j++) {
            for (const method of ['hero', 'known', 'disguiseStart', 'alive'])
              same(a[method](j, t, side), b[method](j, t, side), where + '.' + method + '.' + j);
            same(a.innates(j, seconds, side), b.innates(j, seconds, side), where + '.innates.' + j);
            report.heroQueries += 5;
          }
        if (side === 'all' && a.hasCreeps) {
          same(a.unitsAt(t, full.flights), b.unitsAt(t, reduced.flights), where + '.unitsAt');
          report.unitQueries++;
        }
      }
  }
}

function checkProfiles(sources, before, after, report) {
  const a = before.profile.stop(),
    b = after.profile.stop();
  const groups = { heroes: [], items: [], units: [], events: [] };
  for (const id of before.index.modules) {
    const kind = sources.owners.get(id)?.kind;
    if (kind) groups[kind].push(id);
    else if (id.startsWith('events_')) groups.events.push(id);
    else throw Error('Unexpected owner ' + id);
  }
  for (const trace of [a, b]) {
    requireProfile(trace, groups, report);
    for (const row of trace.modules) assert(!row.name.includes('.unhandled.'), row.name);
  }
  same(a.active, b.active, 'active profile');
  for (const id of report.removed) assert(a.inactive.includes(id), 'Expected inactive ' + id);
  same(
    a.inactive.filter((id) => !report.removed.includes(id)),
    b.inactive,
    'retained inactive'
  );
  const flow = (t) => t.modules.map(({ name, calls, events }) => [name, calls, events]);
  same(flow(a), flow(b), 'calls and events');
  report.indexRegistrations = [before.registrations.length, after.registrations.length];
  report.profileRegistrations = [a, b].map((t) => t.active.length + t.inactive.length);
  report.active = groups;
  report.profileEntries = a.modules.length;
  report.profileCalls = a.modules.reduce((n, row) => n + row.calls, 0);
}

function main() {
  counterexamples();
  const {
    values: { subset, input, id, out, without }
  } = parseArgs({
    options: {
      subset: { type: 'string' },
      input: { type: 'string' },
      id: { type: 'string' },
      out: { type: 'string' },
      without: { type: 'string', multiple: true }
    }
  });
  assert(
    subset && input && /^\d+$/.test(id) && out?.endsWith('.json') && without?.length,
    'Supply --subset DIR --input DIR --id MATCH --out FILE.json --without NAME [...]'
  );
  const folder = path.resolve(subset),
    raw = fs.readFileSync(path.join(input, id + '.json'), 'utf8');
  const sources = catalog(),
    evidence = dependencies(JSON.parse(raw), sources, resolver(sources));
  const before = load(root, raw),
    after = load(folder, raw);
  const expected = declarations(sources, before, after, without, folder, evidence);
  const report = {
    id,
    sha256: digest(raw),
    removed: without,
    expected,
    strict: {},
    choices: 0,
    scenes: 0,
    playbackQueries: 0,
    heroQueries: 0,
    unitQueries: 0
  };
  settings(before, after, expected, report);
  frames(before, after, expected.fields, report);
  checkProfiles(sources, before, after, report);
  report.sources = { complete: before.hashes, subset: after.hashes };
  fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
  console.log('Matched', id, report.scenes, 'scenes;', report.profileCalls, 'calls');
}
main();
