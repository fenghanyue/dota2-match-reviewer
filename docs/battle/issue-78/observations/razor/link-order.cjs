// Exercise the native skill-timer producers as a group. The recording mode
// compares complete scene objects, keeping Map insertion order intact.
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {parseArgs} = require('node:util');
const assert = require('node:assert/strict');
const {values} = parseArgs({options:{
  root:{type:'string'}, baseline:{type:'string'}, input:{type:'string'}, scan:{type:'string'}
}});
const root = path.resolve(values.root || path.join(__dirname, '../../../../..'));
const {same} = require(path.join(root, 'scripts/compare-battle-index.cjs'));
const current = require(path.join(root, 'scripts/battle-tests/player.cjs')).createLoader();
const baseline = values.baseline && require(path.resolve(values.baseline, 'scripts/test-battle.cjs')).createLoader();
const sides = ['all','rad','dire'];
const keys = ['alchemist_chemical_rage', 'razor_eye_of_the_storm', 'lina_flame_cloak',
  'keeper_of_the_light_spirit_form', 'keeper_of_the_light_will_o_wisp'];
function select({index, run}, mode) {
  for (const group of ['skill','state','item','global']) run('BattleIndex').select(index.p, group, mode);
  index.p.layers.attacks = mode === 'all';
}
function fixture(order, tier) {
  const names = [...keys, ...keys.map(k => 'modifier_' + k)];
  const heroNames = ['alchemist','razor','lina','keeper_of_the_light'];
  const frame = heroNames.map((k,i) => [13000+i*250,13000,700,700,100,100,1,15,[],[]]);
  const rows = order.map((n, serial) => {
    const skill = n === 5 ? 1 : n;
    const slot = skill === 4 ? 3 : skill;
    const long = tier === 'long' || (tier === 'mixed' && n % 2 === 1);
    const t = n === 5 ? 1200 : 1000, span = (long ? 18000 : 3000) + n * 200;
    return [t,slot,skill+5,slot,0,serial+1,500+slot,500+slot,skill,t+span,span,600+skill,15];
  });
  return {
    id:'1', duration:45, mapBuild:'dota_v7055', heroNames, teams:[2,3,2,3],
    frames:[[0,0,frame]], events:[],
    battle:{version:1, names, paths:heroNames.map(() => []), life:heroNames.map(() => [0,1]),
      links:rows, hits:[], channels:[], casts:[], moves:[], globals:[], flights:[], regions:[], shields:[]}
  };
}
function synthetic() {
  let compared = 0;
  for (const order of [[1,3,0,4,2,5],[4,2,0,3,1,5],[0,1,2,3,4,5]]) for (const tier of ['long','short','mixed']) {
    const data = fixture(order, tier), raw = data.battle;
    const model = current(data), old = baseline?.(fixture(order, tier));
    const key = row => row[1] + ':' + raw.names[row[2]];
    const boundaries = [...new Set(raw.links.flatMap(r => [r[0], r[9]]))].sort((a,b) => a-b);
    const times = boundaries.flatMap(t => [t-1,t,t+1]);
    times.push(...times.slice().reverse(),1200,1000,1200);
    for (const mode of ['default','all','none']) {
      select(model, mode);
      if (old) select(old, mode);
      for (const t of times) for (const side of sides) {
        const scene = model.at(t / 1000, side);
        if (mode === 'all') {
          const active = raw.links.filter(r => r[0] <= t && t < r[9]);
          // Preserve the original short-interval bucket followed by the
          // long-interval list, with raw order inside each of the two.
          const buckets = [...active.filter(r => r[10] <= 16000), ...active.filter(r => r[10] > 16000)];
          const wanted = [...new Set(buckets.map(key))];
          const found = Array.from(scene.skillTimers.keys());
          assert.deepEqual(found, wanted, 'priority 110 at ' + t + ' ' + side);
          const clocks = active.filter(r => r[8] === 1).map(r => r[9] - t).sort((a,b) => a-b);
          const eye = scene.skillTimers.get('1:modifier_razor_eye_of_the_storm');
          assert.deepEqual(eye ? Array.from(eye.clocks || [eye.remaining]) : [], clocks);
        }
        if (mode === 'none') assert.equal(scene.skillTimers.size, 0);
        if (old) same(old.at(t / 1000, side), scene, [mode,t,side].join('.'));
        compared++;
      }
    }
  }
  console.log(JSON.stringify({priority:110, fixtures:9, scenes:compared, paired:Boolean(baseline)}));
}

const exemplar = '9168772455';
const oldSha = '360c09ef5b2baca24dfdaadf64d3c80140436349999ff35560e1eed7a32459e5';
function replay({match, overlaps, priority}) {
  assert(baseline, '--baseline required with --input');
  const raw = fs.readFileSync(path.join(values.input, match + '.json'));
  const inputSha256 = createHash('sha256').update(raw).digest('hex');
  const d = JSON.parse(raw);
  const {links} = d.battle;
  const points = new Set();
  if (match === exemplar) {
    assert.equal(inputSha256, oldSha);
    assert.deepEqual(links[645], [1072767,9,81,9,16777215,32324,9535868,9535868,80,1102767,30000,1786241,15]);
    assert.deepEqual(links[662], [1082233,1,104,1,16777215,33038,1901890,1901890,103,1112233,30000,5129544,13]);
    points.add(1101387);
  }
  for (const [i, j, start, end] of overlaps) {
    assert.equal(start, Math.max(links[i][0], links[j][0]));
    for (const t of [links[i][0],links[j][0],start,Math.floor((start+end)/2),end,links[i][9],links[j][9]])
      for (const at of [t-1,t,t+1]) if (at >= 0 && at <= d.duration * 1000) points.add(at);
  }
  assert(points.size > 0);
  const times = [...points].sort((a,b) => a-b);
  times.push(...times.slice().reverse(), ...points);
  const model = current(d), old = baseline(JSON.parse(raw));
  let focus, compared = 0;
  const sequence = createHash('sha256');
  for (const mode of ['default','all']) {
    select(model, mode);
    select(old, mode);
    for (const t of times) for (const side of sides) {
      const scene = model.at(t / 1000, side);
      same(old.at(t / 1000, side), scene, [match,mode,t,side].join('.'));
      const timers = Array.from(scene.skillTimers);
      if (match === exemplar && t === 1101387 && mode === 'default' && side === 'all') {
        focus = timers.map(([k, v]) => [k, v.label, v.remaining]);
        assert.deepEqual(focus, [
          ['9:modifier_razor_eye_of_the_storm','风暴之眼',1380],
          ['1:modifier_alchemist_chemical_rage','化学狂暴',10846]
        ]);
      }
      sequence.update(JSON.stringify([mode, t, side, timers]) + '\n');
      compared++;
    }
  }
  if (match === exemplar) assert(focus);
  console.log(JSON.stringify({match, priority, inputSha256, windows:overlaps.length, times:points.size,
    scenes:compared, timerSequenceSha256:sequence.digest('hex'), focus}));
}
if (values.input) {
  const samples = values.scan ? fs.readFileSync(values.scan,'utf8').trim().split('\n').map(JSON.parse)
    .filter(r => r.overlaps.length) : [{match:exemplar, priority:110, overlaps:[[645,662,1082233,1102767,true]]}];
  assert.deepEqual(samples.map(r => [r.match,r.priority]), [[exemplar,110]]);
  if (values.scan) {
    assert.equal(samples[0].overlaps.length, 16);
    assert.equal(samples[0].overlaps.filter(pair => pair[4]).length, 10);
  }
  for (const r of samples) {
    replay(r);
    global.gc?.();
  }
} else synthetic();
