// Exercise the player against saved DEM slices with a deterministic screen.
// Per-mechanic expectations live with their specialists.
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const player = require('./player-source.cjs');
const fixtures = require('./fixtures/battle/scenes.json');

function surface() {
  const nodes = new Map(),
    ops = [];
  const brush = new Proxy(
    {},
    {
      get(_, method) {
        return (...args) => {
          for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), 'invalid ' + method);
          ops.push([method, ...args]);
          if (method === 'measureText') return {width: Array.from(String(args[0])).length * 10};
          if (method.startsWith('create') && method.endsWith('Gradient'))
            return {
              addColorStop(...rows) {
                ops.push(['addColorStop', ...rows]);
              }
            };
        };
      },
      set(_, key, value) {
        ops.push([key, value]);
        return true;
      }
    }
  );
  function element() {
    return {
      children: [],
      dataset: {},
      style: {},
      attrs: {},
      hidden: true,
      clientWidth: 580,
      clientHeight: 497,
      setAttribute(k, v) {
        this.attrs[k] = v;
      },
      getAttribute(k) {
        return this.attrs[k];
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
      },
      getContext() {
        return brush;
      }
    };
  }
  function querySelector(key) {
    if (!nodes.has(key)) nodes.set(key, element());
    return nodes.get(key);
  }
  function snapshot() {
    const html = node => [node.dataset.pick, node.className, node.innerHTML, node.style.cssText, node.attrs['aria-label']];
    // DOM nodes are retained between paints. Compare their content per actor,
    // preserving the exact order of the canvas operations and label placement.
    const [base, ...targets] = querySelector('#dots').children;
    const pins = targets.map(n => JSON.stringify(html(n))).sort();
    return JSON.stringify([ops, querySelector('#battleLabels').children.map(html), base.innerHTML, pins]);
  }
  return {
    document: {querySelector, createElement: element},
    snapshot,
    reset() {
      nodes.clear();
    },
    clear() {
      ops.length = 0;
    }
  };
}

const screen = surface();
const storage = new Map();
const context = vm.createContext({
  URLSearchParams,
  location: {search: ''},
  window: {devicePixelRatio: 2},
  localStorage: {getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v)},
  fetch: () => new Promise(() => {})
});
const run = code => vm.runInContext(code, context);
for (const file of player.files()) vm.runInContext(player.source(file), context, {filename: file});
context.document = screen.document;

function load(recording) {
  screen.reset();
  storage.clear();
  context.fixture = recording;
  return run(`
  view='all';seekTime=0;idx=0;who=0;detail=false;zoom=1;panX=panY=0;
  data=Replay.expandFrames(fixture);frames=data.frames;events=data.events??[];packState();
  highlights=Review.events(data);
  battle=BattleIndex.create(data,statuses,highlights,towers,battleSupplement);
  for(const k of ['skill','item','state','global'])BattleIndex.select(battle.p,k,'all');
  for(const k in battle.p.layers)battle.p.layers[k]=true;
  mapUI=BattleView.mount(battle,data,review,renderMap,()=>[seekTime,view]);
  battle
 `);
}
const paint = run(`(t,side,scale)=>{
 seekTime=t;idx=frameIndex(frames,t);view=side;zoom=scale;panX=panY=0;
 renderMap();
}`);
function sample(t, side, scale) {
  screen.clear();
  paint(t, side, scale);
  return screen.snapshot();
}

let samples = 0;
for (const d of fixtures) {
  const model = load(d),
    start = d.frames[0][1],
    end = d.frames.at(-1)[1];
  const t = (d.battle.casts[0]?.[0] ?? start * 1000) / 1000;
  for (const side of ['all', 'rad', 'dire']) {
    const before = sample(t, side, 2);
    sample(end, 'dire', 8);
    sample(start, 'rad', 4);
    run('ReplayProfile.start()');
    const after = sample(t, side, 2),
      profile = run('ReplayProfile.stop()');
    assert.ok(before === after, 'paint changed after seeking ' + [d.id, t, side].join('/'));
    for (const name of ['view.canvas', 'view.map', 'view.camera', 'view.portraits', 'view.buildings', 'view.pins']) {
      assert.ok(
        profile.modules.some(m => m.name === name && m.calls === 1),
        'missing or duplicate ' + name
      );
    }
    for (const id of profile.active)
      assert.ok(id.startsWith('events_') || model.active.has(id), 'inactive owner ' + id + ' participated in ' + d.id);
    samples++;
  }
}

// Inject a different mechanic into an already mounted match. The actor stays
// in slot 0. No roster refresh or access to another owner's cache is needed.
const model = load(fixtures[0]);
const index = run('BattleIndex');
const key = fixtures
  .flatMap(d => d.battle.casts.map(c => d.battle.names[c[1]]))
  .find(k => index.owner(k) && !k.startsWith('item_') && !model.active.has(index.owner(k)));
assert.ok(key);
context.foreignKey = key;
run(`{
 const time=frames[0][1],scene=battle.at(time,'all');
 scene.casts.push({actor:0,cast:-1,key:foreignKey,point:[15000,15000],at:time*1000});
 ReplayProfile.start();
 mapUI.draw(scene,[],project,580,497,32,2,time*1000);
}`);
const foreign = run('ReplayProfile.stop()');
assert.ok(foreign.modules.some(s => s.name.endsWith('.' + index.owner(key) + '.view')));
console.log('PASS', samples, 'deterministic three-view paintings, reverse seeks, profiling and late activation');
