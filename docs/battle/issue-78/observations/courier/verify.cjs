// Inspect one exact order with the old and current checked-out players.
// The observer lives in its own VM and only records which module added it.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {parseArgs} = require('node:util');
const {values} = parseArgs({options: {
  root: {type: 'string'}, baseline: {type: 'string'}, input: {type: 'string'},
  'old-route': {type: 'boolean'}, test: {type: 'string'}, fixture: {type: 'boolean'}
}});
const root = path.resolve(values.root || path.join(__dirname, '../../../../..'));
const test = path.resolve(values.test || root);
const baseline = path.resolve(values.baseline);
const match = '9168562300';
const key = 'courier_transfer_items_to_other_player', short = 'courier_transfer_items';
const cast = [2749400,218,-1,2,5,12158368,10028457,14632298,89618,1,0,6,-1,9624,9888,89616,3,10792,10233,2749400,-1,-1,-1,7,-1];
const expected = {
  key, item: false, actor: -1, point: [9624, 9888], aim: [10792, 10233], origin: [9624, 9888],
  at: 2749400, cast: 3879, bearer: '', toggle: 0, stat: -1, charges: -1, trigger: false, switchWard: false
};
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const {same} = require(path.join(root, 'scripts/compare-battle-index.cjs'));
const current = require(path.join(root, 'scripts/battle-tests/player.cjs')).createLoader();
const historical = require(path.join(baseline,'scripts/test-battle.cjs')).createLoader();
const {fixture} = require(path.join(root, 'scripts/battle-tests/records.cjs'));
const {checkTrace} = require(path.join(test, 'scripts/battle-tests/trace.cjs'));
const small = fixture(['wisp', 'dark_seer', 'sand_king'], []);
const view = current(small);
view.run(`
 const recordedIntervals = [];
 const addInterval = BattleTimeline.Intervals.prototype.add;
 BattleTimeline.Intervals.prototype.add = function(kind, row, from, end, extra, paint, id, accept) {
   if (kind === 'cast' && row === data.battle.casts[${values.fixture ? 0 : 3879}]) {
     recordedIntervals.push({from, end, extra, id});
   }
   return Reflect.apply(addInterval, this, arguments);
 };
`);
function input() {
  if (!values.fixture) return fs.readFileSync(path.join(values.input, match + '.json'));
  const tiny = fixture(['wisp', 'dark_seer', 'sand_king'], [key]);
  tiny.battle.casts.push(cast.slice());
  tiny.battle.casts[0][1] = expected.cast = 0;
  tiny.duration = 2800;
  return Buffer.from(JSON.stringify(tiny));
}
const bytes = input();
const digest = hash(bytes);
if (!values.fixture) assert.equal(digest, '28559aad4346b7e252d30154cd8dec3fa64de6b0ef1733a53f505ac9295329d8');
const data = JSON.parse(bytes);
const b = data.battle;
assert.equal(b.casts.filter(row => b.names[row[1]] === key).length, 1);
if (!values.fixture) {
  assert.deepEqual(b.casts[3879], cast);
  assert.equal(b.names[218], key);
  assert.equal(b.names.includes(short), false);
}
const old = historical(JSON.parse(bytes)), modern = current(data);
const via = structuredClone(modern.run('recordedIntervals'));
if (process.env.SHOW_MODULES) console.error(JSON.stringify([...modern.index.modules].sort()));
const owner = modern.run('BattleIndex').owner(key);
const oldRoute = Boolean(values['old-route']);
assert.deepEqual(via, [{from: cast[0], end: 2750160, extra: expected.cast, id: oldRoute ? 'events_legacy' : key}]);
assert.equal(owner, oldRoute ? short : key);
assert.equal(modern.index.modules.has(key), !oldRoute);
assert.equal(modern.index.modules.has(short), false);
if (!values.fixture) {
  assert.equal(checkTrace(data, old, [key]), 1);
  assert.equal(checkTrace(data, modern, [key]), 1);
}
const query = [2749399,2749400,2749401,2749779,2749780,2749899,2749900,2749901,2750159,2750160,2750161];
const times = [...query,...query.slice().reverse(),2750159,2749399,2749400,2749400];
const sides = ['all','rad','dire'];
let menus = 0, frames = 0;
const options = [];
for (const t of [-1, ...times, Math.round(data.duration * 1000), 2749399]) {
  for (const side of sides) {
    const selection = modern.index.choices(t / 1000, side);
    same(old.index.choices(t / 1000,side), selection, 'menu.' + t + '.' + side);
    menus++;
    const groups = [...selection.groups].filter(([slot, keys]) => keys.has(key)).map(([slot]) => slot);
    assert.deepEqual(groups, t >= cast[0] && side === 'all' ? [-1] : []);
    for (const keys of selection.groups.values()) assert.equal(keys.has(short), false);
    assert.equal(selection.items.has(key), false);
    assert.equal(selection.flags.has('-1:' + key), false);
    if (side === 'all') options.push([t,groups]);
  }
}
const observations = [];
for (const [filter,mode,preference,enabled] of [
  ['default','default',{},false], ['ultimate','ultimate',{},false],
  ['all','all',{},true], ['none','none',{},false],
  ['long-on','none',{[key]:true},true], ['long-off','all',{[key]:false},false],
  ['short-on','none',{[short]:true},false], ['short-off','all',{[short]:false},true]
]) {
  for (const game of [old,modern]) {
    const p = game.index.p, api = game.run('BattleIndex');
    for (const group of ['skill','state','item','global']) api.select(p, group, mode);
    p.layers.attacks = mode === 'all';
    for (const [ability,value] of Object.entries(preference)) p.overrides['skill:' + ability] = value;
    assert.equal(api.chosen(p, 'skill', key), enabled);
  }
  const totals = {all:0, rad:0, dire:0};
  for (const ms of times) for (const side of sides) {
    const scene = modern.at(ms/1000,side);
    same(old.at(ms/1000,side), scene, filter + '.' + ms + '.' + side);
    frames++;
    const rows = scene.casts.filter(row => row.key === key || row.cast === expected.cast);
    const visible = enabled && side === 'all' && cast[0] <= ms && ms < 2750160;
    same(visible ? [expected] : [], rows, 'delivery.' + filter + '.' + ms + '.' + side);
    totals[side] += rows.length;
  }
  observations.push([filter,totals]);
}
console.log(JSON.stringify({
  sample: String(data.id), inputSha256: digest, indexSha256: hash(fs.readFileSync(path.join(root,'web/battle-index.js'))),
  key, source: owner, via, cast: b.casts[expected.cast], mark: expected, times, sides, menus, options, frames, observations
}));
