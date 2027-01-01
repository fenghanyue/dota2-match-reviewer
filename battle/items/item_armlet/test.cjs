'use strict';
const assert = require('node:assert/strict');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const {verifyFrame, checks} = require('./body.cjs');
const {verify, report} = require('../../../scripts/test-battle-auras.cjs');
const key = 'item_armlet', effect = 'modifier_item_armlet_unholy_strength';
const skill = 'chaos_knight_phantasm';
const actor = 'chaos_knight';
const d = fixture([actor, 'rubick'], [key, effect, skill]);
d.battle.casts.push(
  [1000,0,0,-1,5,500,600,0,101,1,8,8,0,12000,13000,101],
  [2000,2,0,-1,5,500,601,0,131,3,4,8,16,12000,13000,121],
  [4000,0,0,-1,5,500,600,0,191,1,16,8,0,12000,13000,191]);
d.events.push(
  [101,1,'modifier_add',actor,actor,effect,0,-1,null,key,5,null,0],
  [191,4,'modifier_remove',actor,actor,effect,0,-1,null,key,5,null,0]);
d.battle.phases = [[1967,2500,0,2,500,0,12000,13000,12000,13000,5,0,0]];
const log = [
  '101 on 600',
  '101 + 967 0 ' + effect + ' 17 500 500 600 0',
  '131 + 1967 0 modifier_' + skill + ' 19 500 500 601 0',
  '147 - 2500 0 modifier_' + skill + ' 19 500 500 601 0',
  '191 off 600',
  '191 - 4000 0 ' + effect + ' 17 500 500 600 0'
].join('\n');

const totals = report();
verify(structuredClone(d), log, totals.record);
const counts = totals.table().split('\n').find(r => r.split('\t')[1] === key);
assert.deepEqual(counts.split('\t').slice(3,15).map(Number), [1,1,1,1,0,0,0,1,1,33,0,1]);
const model = load(structuredClone(d));
for (const g of ['skill','item','state']) model.run('BattleIndex').select(model.index.p,g,'all');
const point = [12000,13000];
for (const t of [999,1000,1966,1967,2449,2450,2499,2500,2501,3999,4000,2450,2500]) {
  for (const side of ['all','rad','dire']) {
    const frame = model.at(t/1000, side);
    const rows = {casts:frame.casts.filter(r => r.cast === 0), toggles:frame.toggles};
    const cast = t >= 1000 && t < 2450 && (side === 'all' || side === 'rad' && t < 1967);
    const icon = side !== 'dire' && t >= 2500 && t < 4000;
    verifyFrame(rows, 0, 0, cast, icon ? point : null);
  }
}

let rejected = 0;
function reject(fn) {
  assert.throws(fn, assert.AssertionError);
  ++rejected;
}
const icon = {actor:0, key, cast:0, item:true, point};
const draw = (toggles, expected = point, casts = []) =>
  verifyFrame({toggles, casts}, 0, 0, false, expected);
draw([icon]);
reject(() => draw([]));
reject(() => draw([icon, icon]));
reject(() => draw([icon], null));
reject(() => draw([icon], point, [icon]));
for (const edit of [{actor:1}, {key:'item_blink'}, {cast:1}, {item:false}, {point:[12000,13001]}]) {
  reject(() => draw([{...icon, ...edit}]));
}
for (const edit of [
  b => b.phases.pop(),
  b => b.phases.push(b.phases[0]),
  b => b.phases[0][1]++,
  b => b.phases[0][4]++,
  b => b.casts[1][6]++
]) {
  const copy = structuredClone(d);
  edit(copy.battle);
  reject(() => verify(copy, log, report().record));
}
reject(() => verify(structuredClone(d), log.replace('- 2500','- 2499'), report().record));
reject(() => checks({id:'9167659908'}, {}, null, new Map(), new Set()).finish());
assert.equal(rejected, 16);
console.log('PASS Armlet body, both clocks, 39 perspective checks and 16 mutations');
