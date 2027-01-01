// Same-tick Lycan and Snapfire packets share one native link pass.
'use strict';
const path = require('node:path');
const assert = require('node:assert/strict');
const {parseArgs} = require('node:util');
const {values} = parseArgs({options:{root:{type:'string'}, baseline:{type:'string'}}});
const root = path.resolve(values.root || path.join(__dirname, '../../../../..'));
const {same} = require(path.join(root, 'scripts/compare-battle-index.cjs'));
const {createLoader} = require(path.join(root, 'scripts/battle-tests/player.cjs'));
const current = createLoader();
const reference = values.baseline && require(path.resolve(values.baseline, 'scripts/test-battle.cjs')).createLoader();
const names = ['lycan_shapeshift', 'modifier_lycan_shapeshift_transform',
  'snapfire_firesnap_cookie', 'modifier_stunned', 'snapfire_gobble_up', 'modifier_snapfire_gobble_up_belly_has_unit'];
function fixture(order) {
  const cast = (t, key, actor, ability, target) =>
    [t,key,actor,-1,13,50+actor,ability,target,Math.round(t*.03),3,0,6,0,13100,19000,Math.round(t*.03)];
  const links = [
    [1000,-1,3,1,0,10,70,51,2,2300,1300,501,13,1],
    [1000,0,1,0,0,11,50,50,0,2100,1100,500,13,0],
    [1000,-1,3,1,0,12,71,51,2,2000,1000,501,13,1],
    [1500,1,5,1,0,13,51,51,4,2700,1200,502,13,2]
  ];
  const hero = mask => [13100,19000,700,700,100,100,1,mask,[],[]];
  return {
    id:'1', duration:12, mapBuild:'dota_v7055', heroNames:['lycan','snapfire','lich'], teams:[2,2,3],
    frames:[[0,0,[hero(13),hero(13),hero(14)]]], events:[],
    battle:{version:1, names, paths:[[],[],[]], life:[[0,1],[0,1],[0,1]], hits:[], channels:[],
      moves:[], globals:[], flights:[], regions:[], shields:[], links:order.map(i => links[i]),
      casts:[cast(1000,0,0,500,0),cast(1000,2,1,501,77),cast(1500,4,1,502,80)]}
  };
}
function select({index, run}, mode) {
  for (const group of ['skill','state','item','global']) run('BattleIndex').select(index.p, group, mode);
  index.p.layers.attacks = mode === 'all';
}

// Observe insertion AND delivery. These sources write different output
// arrays, so comparing only the final arrays would miss a reordered pass.
const prototype = current(fixture([0,1,2,3])).run('BattleTimeline.Intervals.prototype');
const original = prototype.add;
const observed = new Set(['wolfPrep','snapStun','gobble']);
const times = [1000,999,1001,1499,1500,1999,2000,2099,2100,2299,2300,2699,2700,2050,1000,2700,1500];
let compared = 0;
for (const order of [[0,1,2,3],[2,1,0,3],[1,2,0,3]]) {
  const data = fixture(order), added = [], delivered = [];
  const b = data.battle, expected = b.links.map(r => r[5]);
  let model;
  prototype.add = function(kind, row, from, end, extra, paint, source, accept) {
    if (!observed.has(kind)) return original.apply(this, arguments);
    added.push(row[5]);
    return original.call(this, kind, row, from, end, extra, (e, frame) => {
      delivered.push(e.row[5]);
      paint(e, frame);
    }, source, accept);
  };
  try { model = current(data); }
  finally { prototype.add = original; }
  assert.deepEqual(added, expected, 'priority 60 insertion');
  const old = reference?.(fixture(order));
  for (const mode of ['default','all']) {
    select(model, mode);
    if (old) select(old, mode);
    for (const t of times) for (const side of ['all','rad','dire']) {
      delivered.length = 0;
      const scene = model.at(t / 1000, side);
      const active = b.links.filter(r => r[0] <= t && t < r[9]);
      assert.deepEqual(delivered, active.map(r => r[5]), 'priority 60 delivery');
      const visible = side === 'dire' ? [] : active;
      assert.deepEqual(Array.from(scene.snapStuns), visible.filter(r => r[8] === 2).map(r => r[6]));
      assert.deepEqual(Array.from(scene.wolfForms, r => [r.target, r.prep, r.remaining]),
        visible.filter(r => r[8] === 0).map(r => [0, true, r[9] - t]));
      assert.deepEqual(Array.from(scene.passengers, r => [r.handle, r.remaining]),
        visible.filter(r => r[8] === 4).map(r => [80, r[9] - t]));
      if (old) same(old.at(t / 1000, side), scene, [mode,t,side].join('.'));
      compared++;
    }
  }
}
console.log(JSON.stringify({priority:60, permutations:3, times, scenes:compared, paired:Boolean(reference)}));
