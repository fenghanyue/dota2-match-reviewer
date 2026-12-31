'use strict';
require('./build-player.cjs').ensure();
// Run with an optional exported match 9165034472 to verify real attribution.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const nodes = new Map();
function node(id) {
  if (!nodes.has(id))
    nodes.set(id, {
      hidden: true,
      innerHTML: '',
      querySelector() {
        return null;
      }
    });
  return nodes.get(id);
}
const ctx = vm.createContext({
  location: {search: ''},
  URLSearchParams,
  document: {getElementById: node, addEventListener() {}}
});
for (const script of ['data', 'common', 'breakdown']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../web', script + '.js'), 'utf8'), ctx);
}
const {Replay, Review, Breakdown} = vm.runInContext('({Replay,Review,Breakdown})', ctx);
function mount(data, mine = 0) {
  const players = data.heroNames.map((hero, i) => ({hero, side: data.teams[i] - 2, damage: data.summary?.[i]?.[9]}));
  const links = [];
  const panel = Breakdown.create({
    data,
    players,
    mine,
    face: i => Replay.img('hero', players[i].hero, 'face'),
    heroName: i => Replay.esc(Replay.name(players[i].hero)),
    num: n => n?.toLocaleString('zh-CN') ?? '—',
    play: p => links.push(p)
  });
  const render = () => (node('breakdown').innerHTML = panel.render());
  const sheet = () => node('sheet').innerHTML;
  function click(a) {
    const target = node('mask').hidden ? node('breakdown').innerHTML : sheet();
    assert.ok(target.includes('data-a="bd:' + a + '"'), a + ' should be accessible');
    const [cmd, value] = a.split(':');
    Review.closeSheet();
    panel.action('bd', cmd, value, {dataset: {a: 'bd:' + a}});
    return node('mask').hidden ? node('breakdown').innerHTML : sheet();
  }
  return {panel, render, click, links, sheet};
}
const cases = require('./player-cases.cjs').open('review', __filename);
const fixture = {
  duration: 1200,
  heroNames: ['axe', 'sniper', 'zuus', 'invoker'],
  teams: [2, 2, 3, 3],
  frames: [],
  events: [
    [1, 1, 'damage', 'axe', 'axe', null, 10],
    [2, 2, 'damage', 'axe', 'sniper', 'item_test', 55],
    [3, 4, 'damage', 'axe', 'zuus', 'item_blink', 7],
    [4, 6, 'damage', 'axe', 'invoker', '<script>', 15],
    [5, 7, 'damage', 'zuus', 'axe', 'zuus_lightning_bolt', 110],
    [6, 8, 'death', 'zuus', 'axe'],
    [7, 11, 'modifier_add', 'zuus', 'axe', 'modifier_stunned', 1, 0.4, false, 'zuus_lightning_bolt'],
    [8, 12, 'damage', 'zuus', 'axe', 'zuus_lightning_bolt', 80],
    [9, 12, 'damage', 'invoker', 'axe', null, 10],
    [10, 13, 'damage', 'invoker', 'axe', null, 5, null, null, null, 15, null, 1],
    [11, 13, 'death', 'invoker', 'axe'],
    [12, 13, 'damage', 'invoker', 'axe', 'item_blink', 1],
    [13, 600, 'damage', 'axe', 'zuus', 'item_blink', 11],
    [14, 1200, 'damage', 'axe', 'invoker', 'item_blink', 3]
  ],
  extraDamage: [
    [0, -0.6, 0, 3, 'item_blink', 2, 'axe', false, 0],
    [9, 12, 3, 0, null, 8, 'npc_dota_invoker_forged_spirit', false, 1],
    [9, 12, null, 0, null, 4, 'npc_dota_creep_badguys_melee', false, 1],
    [9, 12, 3, 0, null, 6, 'axe', true, 1],
    [9, 12, 3, 0, null, -50, 'axe', true],
    null
  ]
};
const app = mount(fixture);
assert.match(app.render(), /对敌方英雄造成<\/span><b class="num">38</);
assert.doesNotMatch(app.render(), /<script>|NaN|undefined/);
app.click('target:2');
cases.run('detail', {detail: app.click('skill:0')});
assert.match(app.sheet(), /<button [^>]*data-a="bd:seek:4">看这波<\/button>/);
app.click('seek:4');
assert.equal(app.links[0].t, 4);
assert.equal(app.links[0].h, 0);
const state = app.panel.snapshot();
app.panel.select(3);
app.panel.restore(state);
assert.deepEqual(app.panel.snapshot(), state);
app.render();
app.click('target:2');
assert.match(app.click('skill:0'), /赛前/);
assert.doesNotMatch(app.sheet(), /data-a="bd:seek:-/);
Review.closeSheet();
app.click('time');
assert.match(app.click('period:1'), /<b class="num">22</);
app.click('time');
assert.match(app.click('period:2'), /<b class="num">14</);
app.click('time');
app.click('period:0');
const received = app.click('mode:1');
assert.match(received, /来自敌方英雄<\/span><b class="num">220</);
for (const source of ['普通攻击', '幻象', '未标明技能']) assert.ok(received.includes(source));
assert.match(app.click('mode:2'), /阵亡 2 次/);
const recap = app.click('death:1');
cases.run('recap', {recap, received});
assert.match(recap, /承受伤害 · 113/);
assert.doesNotMatch(recap, /bd:moment:7"/);
app.click('replay');
assert.equal(app.links[1].eventId, '11-1');
assert.equal(app.links[1].t, 3);
assert.equal(app.links[1].focus, 0);
app.click('death:0');
assert.match(app.sheet(), /<button [^>]*data-a="bd:moment:7">看这波<\/button>/);
app.click('moment:7');
assert.equal(app.links[2].t, 7);
app.click('pick');
assert.match(app.click('hero:3'), /没有阵亡记录/);
const missing = mount({...fixture, events: [], extraDamage: undefined});
assert.match(missing.render(), /没有可归属/);
const repeated = mount({...fixture, heroNames: ['axe', 'axe', 'zuus', 'invoker'], extraDamage: undefined});
assert.match(repeated.render(), /没有可归属/);
const pregame = mount({...fixture, events: [], extraDamage: [[1, -98, 0, 2, null, 10, 'axe', false, 1]]});
assert.match(pregame.render(), /普通攻击/);
assert.doesNotMatch(pregame.render(), /召唤单位/);
console.log('PASS damage attribution, opponent selection, time boundaries, death windows and replay links');

if (process.argv[2]) {
  const data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  assert.equal(data.id, '9165034472');
  Replay.expandFrames(data);
  const sample = mount(data, 2);
  sample.render();
  assert.match(sample.click('mode:2'), /阵亡 9 次/);
  const death = sample.click('death:5');
  cases.run('replay', {death, data});
  for (const part of ['1,375', '913', '104']) {
    assert.ok(death.includes(part), part + ' not in death sheet');
  }
  if (Array.isArray(data.extraDamage)) {
    assert.match(death, /承受伤害 · 2,625/);
  }
  sample.click('replay');
  assert.equal(sample.links[0].tick, 62416);
  assert.equal(sample.links[0].t, 1839.167);
  let matches = 0;
  for (const [i, summary] of data.summary.entries()) {
    sample.panel.select(i);
    const total = Number(
      sample
        .render()
        .match(/对敌方英雄造成<\/span><b class="num">([\d,]+)/)[1]
        .replaceAll(',', '')
    );
    if (total === summary[9]) matches++;
    else assert.ok(sample.render().includes('与可归属记录相差'));
  }
  assert.equal(matches, Array.isArray(data.extraDamage) ? 10 : 7);
  console.log('PASS real 30:49 Juggernaut recap and ' + matches + '/10 exact hero damage totals');
}
