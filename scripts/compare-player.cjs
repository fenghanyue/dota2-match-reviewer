// Compare the actual replay scripts in two trusted checkouts. Both draw
// onto the same deterministic display. The Android/desktop performance
// runs and the real browser tests are separate from this equality check.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const {parseArgs} = require('node:util');
const {same} = require('./compare-battle-index.cjs');
const root = path.resolve(__dirname, '..');
const groups = ['global', 'item', 'skill', 'state'];
const sides = ['all', 'rad', 'dire'];
const zooms = [1, 2, 4, 8];
const fields = [
  'match',
  'beforeSha256',
  'afterSha256',
  'status',
  'positions',
  'frames',
  'menus',
  'statusPanels',
  'canvasOps',
  'canvasLabels',
  'mapPins',
  'viewOwners',
  'activeHeroes',
  'inactiveHeroCalls',
  'detail'
];

function display() {
  const nodes = new Map();
  let ops = [],
    paints = new WeakMap(),
    next = 0;
  // A gradient's identity, construction arguments, stops and later use
  // all participate in equality, including two equal-looking gradients.
  const brush = new Proxy(Object.create(null), {
    get(target, method) {
      return (target[method] ??= (...args) => {
        for (const n of args) if (typeof n === 'number' && !Number.isFinite(n)) throw Error('Nonfinite ' + method);
        ops.push([method, ...args]);
        if (method === 'measureText') return {width: String(args[0]).replace(/[^\x00-\x7f]/g, 'xx').length * 6};
        if (method === 'createLinearGradient' || method === 'createRadialGradient') {
          const id = ++next;
          const result = {
            addColorStop(...values) {
              ops.push(['addColorStop', id, ...values]);
            }
          };
          paints.set(result, id);
          return result;
        }
      });
    },
    set(target, key, value) {
      ops.push(paints.has(value) ? ['gradient', key, paints.get(value)] : ['set', key, value]);
      return true;
    }
  });
  function element() {
    return {
      children: [],
      style: {
        setProperty(k, v) {
          this[k] = v;
        }
      },
      dataset: {},
      attrs: {},
      innerHTML: '',
      className: '',
      hidden: true,
      clientWidth: 580,
      clientHeight: 497,
      getContext() {
        return brush;
      },
      setAttribute(k, v) {
        this.attrs[k] = v;
      },
      getAttribute(k) {
        return this.attrs[k];
      },
      classList: {add() {}, remove() {}, toggle() {}},
      querySelector() {
        return null;
      },
      querySelectorAll() {
        return [];
      },
      replaceChildren() {
        this.children.length = 0;
      },
      get lastChild() {
        return this.children.at(-1);
      },
      appendChild(child) {
        this.children.push(child);
        child.remove = () => this.children.splice(this.children.indexOf(child), 1);
        return child;
      }
    };
  }
  function node(key) {
    if (!nodes.has(key)) nodes.set(key, element());
    return nodes.get(key);
  }
  const document = {
    querySelector: node,
    querySelectorAll: () => [],
    createElement: element,
    getElementById: id => node('#' + id),
    addEventListener() {},
    documentElement: element()
  };
  function reset() {
    nodes.clear();
    paints = new WeakMap();
    next = 0;
  }
  const markup = n => [n.className, n.dataset.pick, n.innerHTML, n.style.cssText, n.attrs['aria-label']];
  function read(status) {
    const [base, ...pins] = node('#dots').children;
    if (!base || !ops.length) throw Error('Missing canvas or map background');
    const seek = node('#seek'),
      bookmark = node('#bookmark'),
      card = node('#card'),
      roster = node('#roster');
    return {
      ops,
      labels: node('#battleLabels').children.map(markup),
      pins: pins.map(markup),
      base: base.innerHTML,
      camera: [node('.mapLayer').style.transform, node('#battleCanvas').width, node('#battleCanvas').height],
      status,
      time: [
        node('#clock').textContent,
        node('#decimal').textContent,
        node('#rs').textContent,
        node('#ds').textContent,
        seek.value,
        seek.attrs['aria-valuetext'],
        node('.track').style['--time']
      ],
      bookmark: [bookmark.innerHTML, bookmark.attrs['aria-pressed'], bookmark.attrs['aria-label']],
      panel: [card.hidden, roster.hidden, card.hidden ? roster.innerHTML : card.innerHTML]
    };
  }
  return {
    document,
    node,
    read,
    reset,
    clear() {
      ops = [];
    }
  };
}

async function page(dir, catalog, profile) {
  const web = file => fs.readFileSync(path.join(dir, 'web', file), 'utf8');
  const scripts = Array.from(web('replay.html').matchAll(/<script src="([a-z0-9.-]+\.js)"><\/script>/g), m => m[1]);
  for (const name of ['battle.js', 'battle-view.js', 'replay.js'])
    if (!scripts.includes(name)) throw Error('Missing ' + name);
  // Keep the raw rows, the brush and its arrays in the same realm as
  // their player. This also gives each side an independent artwork table.
  const ctx = vm.createContext(vm.constants?.DONT_CONTEXTIFY);
  const run = src => vm.runInContext(src, ctx);
  const surface = run('(' + display.toString() + ')()');
  const parse = run('JSON.parse'),
    artwork = parse(catalog),
    saved = new Map();
  Object.assign(ctx, {
    console,
    performance,
    URLSearchParams,
    location: {search: ''},
    window: {devicePixelRatio: 2, addEventListener() {}},
    localStorage: {getItem: k => saved.get(k), setItem: (k, v) => saved.set(k, v)},
    fetch: file =>
      file === 'assets/catalog.json' ? Promise.resolve({ok: true, json: async () => artwork}) : new Promise(() => {})
  });
  for (const file of scripts) vm.runInContext(web(file), ctx, {filename: file});
  await run('Replay.loadCatalog()');
  ctx.document = surface.document;
  const load = run(`input=>{
  view='all';idx=0;seekTime=0;who=0;detail=false;zoom=1;follow=true;panX=panY=0;
  data=Replay.expandFrames(input);frames=data.frames;events=data.events??[];packState();
  highlights=Review.events(data);
  battle=BattleIndex.create(data,statuses,highlights,towers,
   typeof battleSupplement==='function'?battleSupplement:invocations?.byCast);
  mapUI=BattleView.mount(battle,data,review,renderMap,()=>[seekTime,view]);
  return {data,battle,state:{statuses,feed,respawns,towers,invocations}};
 }`);
  const menu = run(`(group,side,time)=>{
  view=side;seekTime=time;idx=frameIndex(frames,time);
  mapUI.settings(group);
 }`);
  const render = run(`(time,actor,side,scale)=>{
  view=side;who=actor;detail=scale>1;zoom=scale;follow=true;panX=panY=0;
  seek(time);
  return data.heroNames.map((_,j)=>statusIcons(j));
 }`);
  return {
    load(raw) {
      surface.reset();
      saved.clear();
      if (profile) run('ReplayProfile.start()');
      return load(parse(raw));
    },
    all() {
      run(`for(const g of ['skill','item','state','global'])BattleIndex.select(battle.p,g,'all');
   for(const k of Object.keys(battle.p.layers))battle.p.layers[k]=true;`);
    },
    menu(group, side, time) {
      surface.node('#sheet').innerHTML = '';
      menu(group, side, time);
      const html = surface.node('#sheet').innerHTML;
      if (!html) throw Error('Empty ' + group + ' menu');
      return [html, surface.node('#quickLayers').innerHTML];
    },
    paint(time, actor, side, scale) {
      surface.clear();
      return surface.read(render(time, actor, side, scale));
    },
    trace: profile ? () => run('ReplayProfile.stop()') : null
  };
}

// Preserve table order, including jumps to earlier clocks. Distinct actors
// at the same timestamp get separate cameras. Check the cast, the later icon,
// and the middle of each recorded duration in all four zoom levels.
function schedule(data) {
  const b = data.battle,
    spots = new Map();
  function add(ms, j) {
    if (!Number.isFinite(ms) || ms < 0 || ms > data.duration * 1000) return;
    const actor = Number.isInteger(j) && j >= 0 && j < data.heroNames.length ? j : 0;
    spots.set(ms + ':' + actor, [ms / 1000, actor]);
  }
  add(0, 0);
  for (const field of ['casts', 'actions', 'regions', 'flights', 'moves', 'channels', 'connections', 'hits']) {
    const seen = new Set();
    const linked = ['regions', 'moves', 'channels', 'connections'].includes(field);
    for (const row of b?.[field] || []) {
      const source = linked ? b.casts[row[2]] : row;
      const key = field === 'flights' ? row[2] : source[1];
      if (seen.has(key)) continue;
      seen.add(key);
      const actor = field === 'flights' ? row[3] : source[2];
      add(row[0] + 15, actor);
      add(row[0] + 235, actor);
      if ((field === 'flights' || linked) && row[1] > row[0]) add((row[0] + row[1]) / 2, actor);
    }
  }
  add(data.duration * 1000, 0);
  return [...spots.values(), [0, 0]];
}

// Fast path for the ordered dense operation and DOM arrays. Compare
// doubles with their sign bit. Keep full structural diagnostics for errors.
function equal(a, b) {
  if (Object.is(a, b)) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!(i in a) || !(i in b)) return false;
    if (!Object.is(a[i], b[i]) && !equal(a[i], b[i])) return false;
  }
  return true;
}
function mismatch(before, after, where) {
  if (typeof before === 'string' && typeof after === 'string' && before !== after) {
    let pos = 0;
    while (before[pos] === after[pos]) pos++;
    const show = text => JSON.stringify(text.slice(Math.max(0, pos - 35), pos + 80));
    throw Error(where + ' offset ' + pos + ' old=' + show(before) + ' new=' + show(after));
  }
  if (Array.isArray(before) && Array.isArray(after) && before.length === after.length) {
    for (let i = 0; i < before.length; i++) {
      if (!equal(before[i], after[i])) mismatch(before[i], after[i], where + '.' + i);
    }
  }
  same(before, after, where);
}
function compareFrame(before, after, prefix) {
  for (const field of Object.keys(before)) {
    const left = before[field],
      right = after[field];
    if (equal(left, right)) continue;
    mismatch(left, right, prefix + '.' + field);
  }
}

function validateProfile(trace, result, model, evidence) {
  const totals = new Map(trace.modules.map(m => [m.name, m.calls]));
  if (totals.size !== trace.modules.length) throw Error('Duplicate profile entry');
  for (const name of [
    'player.seek',
    'view.page',
    'view.map',
    'view.canvas',
    'view.timeline',
    'view.camera',
    'view.portraits',
    'view.buildings',
    'view.pins'
  ]) {
    if (totals.get(name) !== result.frames) throw Error('Unexpected profile count for ' + name + ': ' + totals.get(name));
  }
  if (totals.get('view.layers') !== result.menus) throw Error('Incomplete layer profiling');
  if (!(totals.get('view.statusBar') >= result.statusPanels)) throw Error('Incomplete status profiling');
  const owners = new Set(),
    heroes = new Set(),
    inactive = new Set();
  result.inactiveHeroCalls = 0;
  for (const {name, calls} of trace.modules) {
    const match = /^(hero|item|unit|event)\.([a-z0-9_]+)\.(view|hud|status)$/.exec(name);
    if (!match) continue;
    const [, kind, id] = match;
    owners.add(id);
    if (kind !== 'hero') continue;
    heroes.add(id);
    if (!model.active.has(id) || !evidence.has(id)) {
      inactive.add(id);
      result.inactiveHeroCalls += calls;
    }
  }
  result.viewOwners = owners.size;
  result.activeHeroes = [...heroes].sort().join(',');
  if (inactive.size) throw Error('Owners without evidence: ' + [...inactive].join(','));
}
function compare(before, after, a, b, result, evidence) {
  same(a.state, b.state, 'record');
  const spots = schedule(a.data);
  result.positions = spots.length;
  function paint(mode, time, actor) {
    for (const scale of zooms)
      for (const side of sides) {
        const at = [mode, time, actor, side, scale].join('/');
        const old = before.paint(time, actor, side, scale),
          next = after.paint(time, actor, side, scale);
        compareFrame(old, next, at);
        result.frames++;
        result.statusPanels += old.status.length;
        result.canvasOps += old.ops.length;
        result.canvasLabels += old.labels.length;
        result.mapPins += old.pins.length;
      }
  }
  for (const mode of ['default', 'all']) {
    if (mode === 'all') {
      before.all();
      after.all();
    }
    for (const side of sides)
      for (const group of groups) {
        const time = mode === 'default' ? 0 : a.data.duration;
        const left = before.menu(group, side, time),
          right = after.menu(group, side, time);
        if (!equal(left, right)) mismatch(left, right, [mode, side, group, 'menu'].join('/'));
        result.menus++;
      }
    if (mode === 'default') {
      paint(mode, 0, 0);
      paint(mode, a.data.duration / 2, 0);
      paint(mode, a.data.duration, 0);
    } else for (const [t, j] of spots) paint(mode, t, j);
  }
  if (after.trace) validateProfile(after.trace(), result, b.battle, evidence(a.data));
}

function load(player, raw) {
  try {
    return player.load(raw);
  } catch (error) {
    return {error};
  }
}
function diagnose(error) {
  if (!error) return 'accepted';
  return error.name + ': ' + error.message;
}
const digest = raw => createHash('sha256').update(raw).digest('hex');
function check(id, options, before, after, evidence) {
  const row = {
    match: id,
    status: 'DIFF',
    positions: 0,
    frames: 0,
    menus: 0,
    statusPanels: 0,
    canvasOps: 0,
    canvasLabels: 0,
    mapPins: 0
  };
  try {
    const original = fs.readFileSync(path.join(options.input, id + '.json'), 'utf8');
    const next = options.after ? fs.readFileSync(path.join(options.after, id + '.json'), 'utf8') : original;
    row.beforeSha256 = digest(original);
    row.afterSha256 = digest(next);
    const a = load(before, original),
      b = load(after, next);
    if (a.error || b.error) {
      row.detail = 'old ' + diagnose(a.error) + ' | new ' + diagnose(b.error);
      if (a.error && b.error && a.error.name === b.error.name && a.error.message === b.error.message)
        row.status = 'BOTH_REJECTED';
    } else {
      if (String(a.data.id) !== id || String(b.data.id) !== id) throw Error('Match ID differs from filename');
      compare(before, after, a, b, row, evidence);
      row.status = 'MATCH';
      row.detail = 'exact';
    }
  } catch (error) {
    row.detail = error.stack?.split('\n').slice(0, 3).join(' ') || String(error);
  }
  return row;
}

async function main() {
  const {values, positionals} = parseArgs({
    allowPositionals: true,
    options: {
      baseline: {type: 'string'},
      input: {type: 'string'},
      after: {type: 'string'},
      out: {type: 'string'},
      count: {type: 'string'},
      profile: {type: 'boolean'}
    }
  });
  if (!values.baseline || !values.input || !values.out?.endsWith('.tsv'))
    throw Error('Supply --baseline DIR --input DIR --out FILE.tsv [--after DIR] [--count N] [--profile] [id ...]');
  const ids = positionals.length
    ? positionals
    : fs
        .readdirSync(values.input)
        .filter(f => /^\d+\.json$/.test(f))
        .map(f => f.slice(0, -5));
  if (!ids.length || ids.some(id => !/^\d+$/.test(id)) || new Set(ids).size !== ids.length)
    throw Error('Expected distinct numeric match IDs');
  if (values.count !== undefined && ids.length !== Number(values.count))
    throw Error('Expected ' + values.count + ' games, found ' + ids.length);
  require('./build-player.cjs').ensure();
  const catalog = fs.readFileSync(path.join(root, 'web/assets/catalog.json'), 'utf8');
  const {heroes, items, abilities} = JSON.parse(catalog);
  if (!heroes || !items || !abilities) throw Error('Incomplete local artwork catalog');
  const before = await page(values.baseline, catalog, false);
  const after = await page(root, catalog, values.profile);
  let evidence;
  if (values.profile) {
    const {resolver, dependencies} = require('./battle-tests/dependencies.cjs');
    const sources = require('./battle-tests/catalog.cjs').catalog(),
      lookup = resolver(sources);
    evidence = data => dependencies(data, sources, lookup);
  }
  let changes = 0,
    rejected = 0,
    frames = 0;
  fs.writeFileSync(values.out, fields.join('\t') + '\n');
  for (const id of ids.sort()) {
    console.log('Loading', id);
    const row = check(id, values, before, after, evidence);
    fs.appendFileSync(values.out, fields.map(key => String(row[key] ?? '').replace(/[\n\r\t]/g, ' ')).join('\t') + '\n');
    console.log(id, row.status, 'frames', row.frames, 'canvas ops', row.canvasOps, row.detail || '');
    changes += Number(row.status === 'DIFF');
    rejected += Number(row.status === 'BOTH_REJECTED');
    frames += row.frames;
  }
  console.log('Games', ids.length, 'frames', frames, 'changed', changes, 'rejected by both', rejected);
  process.exitCode = changes ? 1 : rejected ? 2 : 0;
}
if (require.main === module)
  main().catch(error => {
    console.error(error.stack);
    process.exitCode = 1;
  });
module.exports = {display, page, schedule, compareFrame, validateProfile};
