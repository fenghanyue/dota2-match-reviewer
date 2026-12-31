// Observe definition factories in one isolated VM, then measure the original
// uninstrumented player in another. The timing loop never runs the observer.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {parseArgs} = require('node:util');
const player = require('./player-source.cjs');
const {same} = require('./compare-battle-index.cjs');
const {catalog} = require('./battle-tests/catalog.cjs');
const {dependencies, resolver} = require('./battle-tests/dependencies.cjs');
const sources = catalog(), lookup = resolver(sources);
const heroes = new Set([...sources.owners].filter(([, row]) =>
  row.kind === 'heroes' && fs.existsSync(path.join(row.owner, 'index.js'))).map(([id]) => id));
const files = player.files('all').filter(file => !['map-tiles.js', 'battle-view.js'].includes(file))
  .map(file => [file, player.source(file)]);
const digest = value => createHash('sha256').update(value).digest('hex');
const revision = digest(JSON.stringify(files.map(([name, code]) => [name, digest(code)])));
const phases = ['load', 'initialize', 'play', 'menu', 'dictionary', 'reopen', 'resume'];
const sides = ['all', 'rad', 'dire'];

function observer(registered) {
  const calls = new Map(phases.map(name => [name, new Map()]));
  let phase = 'load';
  function record(id, method) {
    const current = calls.get(phase);
    if (!current.has(id)) current.set(id, {factories: 0, methods: 0});
    current.get(id)[method]++;
  }
  // Wrap the bindings before the registry captures its private factory map.
  // Counters cover creation plus methods on the definition itself. Event
  // and scene callbacks inside open() are checked by ReplayProfile instead.
  function attach(registrations) {
    for (const id of registered) {
      const spec = registrations.get(id);
      assert.equal(typeof spec?.make, 'function', 'missing registration ' + id);
      registrations.set(id, Object.freeze({...spec, make(...args) {
        record(id, 'factories');
        const output = {...Reflect.apply(spec.make, spec, args)};
        for (const [key, fn] of Object.entries(output)) {
          if (typeof fn === 'function') output[key] = function(...args) {
            record(id, 'methods');
            return Reflect.apply(fn, this, args);
          };
        }
        return output;
      }}));
    }
    return registrations;
  }
  function report(eligible) {
    const result = {};
    for (const [phase, rows] of calls) {
      const idle = [...rows.keys()].filter(id => !eligible.has(id)).sort();
      const sum = (field, ids) => ids.reduce((n, id) => n + rows.get(id)[field], 0);
      result[phase] = {
        heroes: rows.size, factories: sum('factories', [...rows.keys()]), methods: sum('methods', [...rows.keys()]),
        outside: idle, outsideFactories: sum('factories', idle), outsideMethods: sum('methods', idle)
      };
      if (!['dictionary', 'reopen'].includes(phase) && idle.length) throw Error('inactive ' + phase + ': ' + idle.join(','));
    }
    return result;
  }
  return {attach, report, start: name => { phase = name; }};
}

function load(input, monitor) {
  const context = vm.createContext({
    console, performance, URLSearchParams, location: {search: ''},
    localStorage: {getItem: () => null}, fetch: () => new Promise(() => {})
  });
  const run = source => vm.runInContext(source, context);
  if (monitor) context.observeRegistry = monitor.attach;
  for (const [name, code] of files) {
    const prefix = monitor && name === 'battle-index.js'
      ? 'buildBattleSources = (build => (r, k) => build(observeRegistry(r), k))(buildBattleSources);\n' : '';
    vm.runInContext(prefix + code, context, {filename: name});
  }
  monitor?.start('initialize');
  const raw = context.fixture = JSON.parse(input);
  const evidence = dependencies(raw, sources, lookup);
  const snapshot = run('view="all";seekTime=0;idx=0;who=0;data=Replay.expandFrames(fixture);' +
    'frames=data.frames;events=data.events;packState();highlights=Review.events(data);' +
    'battle=BattleIndex.create(data,statuses,highlights,towers,battleSupplement);' +
    '({model:battle,profile:ReplayProfile,api:BattleIndex})');
  const {model, api} = snapshot;
  for (const group of Object.keys(api.groupKeys)) api.select(model.p, group, 'all');
  model.p.layers.attacks = true;
  const active = [...model.modules].filter(id => heroes.has(id)).sort();
  const eligible = new Set();
  for (const [id, reason] of evidence) {
    if (heroes.has(id) && !reason.startsWith('unassigned:')) eligible.add(id);
  }
  assert.deepEqual(active, [...eligible].sort(), 'independent raw evidence differs from active heroes');
  // Use the actual state chooser. Replace only the DOM elements which receive
  // its markup, keeping category lookups, grouping and selection intact.
  function statePanel(at) {
    let html;
    const elements = new Map();
    context.document = {querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, {setAttribute() {}});
      return elements.get(selector);
    }};
    const draw = run('BattleDraw');
    const review = {I: key => key, show(_title, body) { html = body; }};
    const controls = draw.mountLayerControls(model, raw, review, () => {}, () => [at, 'all'], draw.catalog);
    return () => {
      html = '';
      controls.settings('state');
      assert.match(html, /data-choice=/, 'expected a nonempty state chooser');
      return html;
    };
  }
  return {model, profile: snapshot.profile, statePanel, eligible, active,
    id: raw.id, duration: raw.duration, registered: model.modules.size};
}

function replay(model, start, frames, capture) {
  const result = capture ? [] : null;
  for (const side of sides) {
    for (let frame = 0; frame < frames; frame++) {
      const now = start + frame / 30;
      const scene = model.at(now, side);
      const crossed = model.playbackTime(now - 1 / 30, now, side);
      if (capture) result.push([scene, crossed]);
    }
  }
  return result;
}

function countDefinitions(id, input, start, frames) {
  const monitor = observer(heroes);
  const observed = load(input, monitor);
  assert.equal(observed.id, id);
  const {model, statePanel, eligible, active, duration, registered} = observed;
  assert(start >= 0 && start + frames / 30 <= duration, 'sample exceeds replay duration');
  monitor.start('play');
  replay(model, start, frames, false);
  monitor.start('menu');
  for (const side of sides) for (const t of [0, duration / 2, duration]) model.choices(t, side);
  // Opening the full dictionary uses definitions outside the match.
  // Confirm that reopening the chooser uses the cache and that these
  // lookups stop once playback resumes.
  monitor.start('dictionary');
  const show = statePanel(start), first = show();
  monitor.start('reopen');
  assert.equal(show(), first);
  monitor.start('resume');
  replay(model, start, frames, false);
  const counts = monitor.report(eligible);
  assert.equal(counts.reopen.factories, 0);
  assert.equal(counts.initialize.heroes, active.length);
  assert.equal(counts.initialize.factories, active.length);
  return {registered, heroes: active, withoutEvidence: heroes.size - eligible.size, counts};
}

function measure(input, start, frames, evidence) {
  const {model, profile, active, registered} = load(input);
  assert.deepEqual(active, evidence.heroes);
  assert.equal(registered, evidence.registered);
  assert.equal(profile.enabled, false);
  // One warm pass with each setting. The detached reference retains arrays,
  // maps, sets, signed zero, undefined fields and non-finite numbers.
  const reference = structuredClone(replay(model, start, frames, true));
  function pass(round, enabled) {
    if (enabled) profile.start();
    assert.equal(profile.enabled, enabled);
    const cpu = process.cpuUsage(), begin = performance.now();
    const output = replay(model, start, frames, true);
    const elapsedMs = performance.now() - begin, usage = process.cpuUsage(cpu);
    const stats = enabled ? profile.stop() : null;
    const row = {round, enabled, elapsedMs, userUs: usage.user, systemUs: usage.system};
    same(reference, output, 'round.' + round + '.' + enabled);
    if (stats) {
      for (const stage of ['index.scene', 'index.timeline', 'index.playback'])
        assert.equal(stats.modules.find(r => r.name === stage)?.calls, output.length, stage);
      for (const id of stats.active) if (heroes.has(id))
        assert(active.includes(id), 'unexpected profiled hero ' + id);
      row.profile = {active: stats.active, modules: stats.modules};
    }
    return row;
  }
  pass(0, true);
  const samples = [];
  for (let round = 1; round <= 3; round++) {
    for (const enabled of round % 2 ? [false, true] : [true, false]) samples.push(pass(round, enabled));
  }
  return samples;
}

function inspect(id, input, start, frames) {
  const evidence = countDefinitions(id, input, start, frames);
  global.gc?.();
  const samples = measure(input, start, frames, evidence);
  return {
    id, node: process.version, playerSha256: revision, inputSha256: digest(input),
    start, frames, sides, ...evidence, samples
  };
}

function selfTest() {
  const watch = observer(new Set(['observed']));
  const modules = watch.attach(new Map([['observed', {make: () => ({query: () => 42})}]]));
  watch.start('play');
  assert.equal(modules.get('observed').make().query(), 42);
  assert.throws(() => watch.report(new Set()), /inactive play: observed/);
  const {fixture} = require('./battle-tests/records.cjs');
  const owner = [...heroes][0];
  const data = fixture([owner], []);
  const result = inspect(data.id, JSON.stringify(data), 1, 3);
  assert.deepEqual(result.heroes, [owner]);
  assert.equal(result.withoutEvidence, heroes.size - 1);
  assert.equal(result.counts.play.outsideMethods, 0);
  assert.equal(result.samples.filter(s => s.enabled).length, 3);
  console.log('PASS inactive factory, isolated registration, three alternating profile pairs, exact scenes');
}

function main() {
  const {values, positionals} = parseArgs({allowPositionals: true, options: {
    input: {type: 'string'}, out: {type: 'string'}, 'self-test': {type: 'boolean'}
  }});
  if (values['self-test']) return selfTest();
  assert(values.input && values.out?.endsWith('.jsonl'), 'Supply --input DIR --out report.jsonl [id ...]');
  const suite = fs.readFileSync(path.join(__dirname, 'benchmark-battle-suite.sh'), 'utf8');
  const games = new Map(Array.from(suite.matchAll(/^(\d{10}) ([0-9.]+) \d+ \d+$/gm),
    ([, id, time]) => [id, Number(time)]));
  assert.equal(games.size, 5, 'expected the five standard benchmark games');
  const ids = positionals.length ? positionals : [...games.keys()];
  assert(new Set(ids).size === ids.length && ids.every(id => games.has(id)), 'expected distinct suite IDs');
  fs.writeFileSync(values.out, '');
  for (const id of ids) {
    const input = fs.readFileSync(path.join(values.input, id + '.json'));
    const result = inspect(id, input, games.get(id), 180);
    fs.appendFileSync(values.out, JSON.stringify(result) + '\n');
    console.log('PASS', id, 'active heroes', result.heroes.length, 'without evidence', result.withoutEvidence);
    global.gc?.();
  }
}
if (require.main === module) main();
