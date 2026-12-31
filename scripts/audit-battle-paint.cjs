// Structural replay-page audit. Read the declarations and scene writes from
// source, then exercise the real dispatcher with observers in place of canvas
// operations. Actual artwork is compared separately by compare-player.cjs.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { addManifest } = require('./bundle-battle-index.cjs');
const { values } = require('node:util').parseArgs({ options: { root: { type: 'string' } } });
const root = values.root ? path.resolve(values.root) : path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const exists = (file) => fs.existsSync(path.join(root, file));
const count = (table, key) => (table[key] = (table[key] || 0) + 1);

function layout() {
  const painter = read('web/battle-view/painter.js');
  const pins = read('web/replay/portraits.js');
  const markers = read('web/battle-view/markers.js');
  const routes = new Map();
  const pattern = /for\s*\(const\s+\w+\s+of\s+scene\.(\w+)[^\n;]*?\)\s*send\('([\w]+)'/g;
  for (const [, field, method] of painter.matchAll(pattern)) {
    if (!routes.has(field)) routes.set(field, []);
    routes.get(field).push(method);
  }
  const stages = new Set(Array.from((painter + markers).matchAll(/\bstage\('([\w]+)'/g), (m) => m[1]));
  // Portraits consume these collections directly. A missing consumer must
  // fail even if there is no canvas paint function for that collection.
  assert.match(pins, /scene\?\.badges\.get\(/);
  assert.match(pins, /scene\?\.replicas/);
  assert.match(pins, /scene\?\.anonymous/);
  assert.match(painter, /of overlay\.trails\) send\('flightLabel'/);
  assert.match(painter, /rule\.drawWhen\.some\(/);
  assert.match(painter, /rule\.draw\(tools\)/);
  return { routes, stages };
}

function catalog() {
  const context = vm.createContext({});
  const indexes = new Map(),
    views = new Map(),
    producers = new Set();
  const owners = Object.create(null),
    writes = new Map(),
    overlays = new Map();
  const sites = {},
    status = new Set();
  function load(file, id) {
    const source = read(file);
    let result;
    const register = (name, metadata, make) => {
      assert(name === id && !result && typeof make === 'function', file);
      result = { id, metadata, make, source };
    };
    vm.compileFunction("'use strict';\n" + source, ['register'], {
      filename: file,
      parsingContext: context,
      lineOffset: -1
    })(register);
    assert(result, 'Missing declaration in ' + file);
    return result;
  }
  for (const family of ['heroes', 'items', 'units', 'events']) {
    for (const id of fs.readdirSync(path.join(root, 'battle', family)).sort()) {
      const prefix = 'battle/' + family + '/' + id + '/';
      if (exists(prefix + 'manifest.json'))
        addManifest(owners, family, id, JSON.parse(read(prefix + 'manifest.json')));
      if (exists(prefix + 'view.js')) {
        const { metadata, make } = load(prefix + 'view.js', id);
        views.set(id, { metadata, rule: make({}) });
      }
      if (exists(prefix + 'status.js')) {
        status.add(id);
        const source = read(prefix + 'status.js');
        // The opening state and observed switch are both valid inputs.
        // A comparison against null alone never produces either of them.
        if (/\b(?:switchCast|openingSwitch)\s*(?:=(?!=)|:)/.test(source)) producers.add(id);
      }
      if (!exists(prefix + 'index.js')) continue;
      const { metadata, make, source } = load(prefix + 'index.js', id);
      indexes.set(id, { id, ...metadata, make });
      const fields = new Map();
      writes.set(id, fields);
      function record(match, operation) {
        count(sites, operation);
        if (!fields.has(match[1])) fields.set(match[1], new Set());
        fields.get(match[1]).add(operation);
      }
      // Current scene API uses dot notation. Track writers, not filters
      // replacing lists to suppress a redundant cue in their own scene.
      assert.doesNotMatch(source, /\bout\s*\[/, prefix + 'computed scene field');
      for (const m of source.matchAll(/\bout\.(\w+)\.(push|set|add)\s*\(/g)) record(m, m[2]);
      for (const m of source.matchAll(/\bout\.(\w+)\s*=(?!=)/g)) record(m, 'assign');
      // A few private overlays first bind their declared array to a local.
      for (const [, local, field] of source.matchAll(/\b(\w+)\s*=\s*\(out\.(\w+)\s*=\s*\[\]\)/g)) {
        const push = new RegExp('\\b' + local + '\\.push\\s*\\(', 'g');
        for (const match of source.matchAll(push)) record([match[0], field], 'aliasPush');
      }
      if (metadata.drawOrder != null) {
        const rule = make({ validKey: (key) => typeof key === 'string', finite: Number.isFinite });
        assert(typeof rule.draw === 'function' && rule.drawWhen?.length, id + ' drawWhen');
        overlays.set(id, new Set(rule.drawWhen));
      }
    }
  }
  const build = vm.runInNewContext(read('web/battle/registry.js') + '\nbuildBattleSources');
  const registry = build(indexes, owners);
  for (const [key, id] of Object.entries(owners)) assert.equal(registry.owner(key), id, key);
  for (const id of producers) assert(writes.get(id)?.get('toggles')?.has('push'), id + ' missing toggle index');
  return { indexes, views, writes, overlays, registry, producers, sites, status, owners };
}

function observers({ views, registry }, omit) {
  const registrations = new Map();
  for (const [id, { metadata, rule }] of views) {
    const methods = {};
    for (const [name, method] of Object.entries(rule)) {
      if (typeof method !== 'function' || (omit?.id === id && omit.name === name)) continue;
      methods[name] = (frame) => frame.calls.push([id, name]);
    }
    methods.layers = (rule.layers || []).map(({ stage, on, order, draw }) => {
      assert.equal(typeof draw, 'function', id + ' ' + stage);
      return { stage, on, order, draw: (frame) => frame.calls.push([id, stage]) };
    });
    registrations.set(id, { metadata, make: () => methods });
  }
  const dispatch = vm.runInNewContext(read('web/battle-view/dispatch.js') + '\nviewDispatch', {
    ReplayProfile: { enabled: false },
    BattleIndex: registry
  });
  return dispatch(registrations, views.keys(), {});
}

function probe(dispatch, { source, field, name, record, target }) {
  const frame = { calls: [] };
  dispatch.send(name, frame, record);
  assert.deepEqual(frame.calls, [[target, name]], source + '.' + field + ' missing ' + target + '.' + name);
}

function audit() {
  const { routes, stages } = layout();
  const data = catalog(),
    { indexes, views, writes, overlays, producers } = data;
  const dispatch = observers(data),
    counts = {},
    feature = [];
  const ids = new Map();
  for (const [key, id] of Object.entries(data.owners)) {
    if (!ids.has(id)) ids.set(id, []);
    ids.get(id).push(key);
  }
  let keyedRoutes = 0;
  let layered = 0,
    privateFields = 0,
    switches = 0;
  function direct(source, field, name, record, target) {
    const spec = { source, field, name, record, target };
    probe(dispatch, spec);
    count(counts, name);
    if (record.key === source)
      for (const key of ids.get(source) || []) {
        if (key !== source) probe(dispatch, { ...spec, record: { key } });
        keyedRoutes++;
      }
    if (name === 'move' && !source.startsWith('events_')) feature.push(spec);
  }
  for (const [source, fields] of writes) {
    const meta = indexes.get(source);
    for (const [field, operations] of fields) {
      if (['badges', 'replicas'].includes(field)) continue;
      if (routes.has(field)) {
        if (operations.size === 1 && operations.has('assign')) continue;
        if (field === 'toggles') {
          if (!producers.has(source) && source !== 'events_legacy') continue;
          switches++;
        }
        const methods = routes.get(field);
        for (const name of methods) {
          if (name === 'timerGround' && !views.get(source)?.rule.timerGround) continue;
          if (name === 'announcement') {
            assert(meta.globalLabels?.length, source + ' announcements');
            for (const [, g] of meta.globalLabels)
              direct(source, field, name, { g }, source === 'events_world' ? 'events_map' : source);
            continue;
          }
          const anonymous = source === 'events_attack';
          const key = anonymous ? null : source === 'events_legacy' ? '@unknown' : source;
          const target = anonymous ? 'events_map' : source;
          direct(source, field, name, { key }, target);
          if (name === 'flight' && !anonymous) direct(source, field, 'flightLabel', { key }, target);
        }
        continue;
      }
      if (overlays.get(source)?.has(field)) {
        privateFields++;
        continue;
      }
      const target = field === 'purges' ? 'events_map' : source;
      const layers = views.get(target)?.rule.layers?.filter((entry) => entry.on.includes(field));
      assert(layers?.length, source + '.' + field + ' has no layer or private overlay');
      for (const { stage } of layers) {
        assert(stages.has(stage), target + '.' + stage + ' missing paint stage');
        const frame = { scene: { [field]: [{}] }, calls: [] };
        dispatch.stage(stage, frame);
        assert(
          frame.calls.some(([id]) => id === target),
          target + '.' + field + ' missing layer'
        );
        layered++;
      }
    }
  }
  assert(feature.length > 0, 'Expected direct movement routes');
  // Reproduce the missing paint regression without mutating a real file.
  const item = feature[0];
  const broken = observers(data, { id: item.target, name: item.name });
  assert.throws(() => probe(broken, item), /missing .*\.move/);
  assert.equal(switches, producers.size + 1, 'Expected one historical fallback');
  return {
    indexSources: indexes.size,
    viewSources: views.size,
    statusSources: data.status.size,
    writerSites: data.sites,
    sourceMethods: counts,
    keyedRoutes,
    layerChecks: layered,
    privateFields,
    switchProducers: producers.size,
    removedMethodRejected: true
  };
}

console.log(JSON.stringify(audit(), null, 2));
