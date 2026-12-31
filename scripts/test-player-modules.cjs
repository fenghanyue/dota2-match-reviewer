// Independent service tests. Synthetic clocks allow deterministic pause,
// hold, precise rewind, profiler and injected benchmark-seeker checks.
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const player = require('./player-source.cjs');
const context = vm.createContext({URLSearchParams, location: {search: ''}});
const run = code => vm.runInContext(code, context);
function load(file) {
  vm.runInContext(player.source(file), context, {filename: file});
}
for (const file of ['replay-profile.js', 'data.js', 'common.js', 'battle-status.js']) load(file);
for (const file of [
  'time-window',
  'player/base',
  'player/recording',
  'player/cursor',
  'player/selection',
  'player/sight',
  'player/transport'
])
  load('replay/' + file + '.js');

// Raw replay names must not select internal event modules, even in old
// recordings without an index. Explicit modifier aliases still take priority.
function verifyStatusRouting() {
  const fs = require('node:fs'), path = require('node:path');
  const root = path.resolve(__dirname, '../battle/events');
  const registry = new Map([
    ['first_hero', {metadata: {}}],
    ['events_sample', {metadata: {aliases: ['modifier_events_sample_alias']}}]
  ]);
  for (const folder of fs.readdirSync(root)) {
    const file = path.join(root, folder, 'status.js');
    if (!fs.existsSync(file)) continue;
    vm.runInNewContext(fs.readFileSync(file, 'utf8'), {
      register: (id, metadata, make) => registry.set(id, {metadata, make})
    }, {filename: file});
  }
  for (const BattleIndex of [undefined, {owner: value => value}]) {
    const catalog = vm.runInNewContext(player.source('replay/status-catalog.js') + '\nstatusCatalog(registry).mount()', {
      registry, Replay: {effect: {}}, lastChangeIndex() {}, lastChangeAt() {}, BattleIndex
    });
    for (const [id, {metadata}] of registry) {
      if (!id.startsWith('events_')) continue;
      assert.equal(catalog.owner(id), undefined);
      assert.equal(catalog.owner('modifier_' + id + '_unknown'), undefined);
      for (const alias of metadata.aliases || []) {
        assert.equal(catalog.owner(alias), id);
        assert.equal(catalog.resolve('events_unknown', alias), id);
      }
    }
    assert.equal(catalog.owner('modifier_first_hero_buff'), 'first_hero');
  }
}
verifyStatusRouting();

const at = run('createTimeWindow()');
const track = Array.from({length: 93}, (_, i) => ({
  id: i,
  from: ((i * 11) % 47) * 0.05 - 1,
  end: i % 4 === 0 ? Infinity : 4 - (i % 7) * 0.2
}));
function compare(rows, time) {
  const expected = rows.filter(r => r.from <= time && time < r.end);
  const actual = at(rows, time);
  assert.equal(actual.length, expected.length, 'window length at ' + time);
  expected.forEach((r, i) => assert.equal(actual[i], r, 'preserve row order at ' + time));
}
for (const t of [-2, -1, 0, 1.5, 2.8, 4, 9, 3.999999999, 0, -1, 4]) {
  compare(track, t);
  compare(track.slice(0, 5), t);
  compare([], t);
}
track.push({id: 'late', from: 4, end: 5});
compare(track, 4);
compare(track, 5);
assert.equal(run('lastChangeIndex([[1,0],[1,1],[2,2]],1)'), 1);
assert.equal(run('lastChangeAt([[1,0]],.999999999)'), null);
assert.equal(run('lastChangeAt([[null,0]],2)'), null);

const rows = (mask, gear) => [80, 80, 500, 500, 60, 90, 4, mask, [gear]];
const frames = [
  [0, 0, 15],
  [10, 1, 15],
  [11, 1, 14],
  [30, 3, 14],
  [40, 4, 15]
].map(([tick, t, mask]) => [tick, t, [rows(15, 'boots'), rows(mask, 'slot_' + tick)]]);
context.record = {data: {frames, duration: 4, teams: [2, 3], heroNames: ['a', 'b']}, frames};
const setup = run(`()=>{
 const match=recordingIndex(record),selection=createSelection(),cursor=createCursor(record,match);
 const world={model:null},vision=createSight(record,match,selection,cursor,world);
 match.indexRoster();vision.prepare();
 return {match,selection,cursor,world,vision};
}`);
const a = setup(),
  b = setup();
a.selection.setView('rad');
a.selection.setDetail(true);
a.selection.setHero(1);
a.cursor.move(1);
assert.equal(a.cursor.index, 2);
assert.equal(b.cursor.index, 0);
assert.equal(b.selection.detail, false);
assert.equal(b.selection.side, 'all');
assert.equal(b.selection.who, 0);
assert.equal(a.cursor.clockAtTick(20), 1 + (2 * 9) / 19);
assert.equal(a.vision.observe(1, frames[2][2][1]).shown, frames[1][2][1]);
a.cursor.move(4.01);
assert.equal(a.cursor.time, 4);
assert.equal(a.vision.observe(1, frames[4][2][1]).missing, false);
a.cursor.move(1, 1);
assert.equal(a.cursor.index, 1, 'stepping to first of duplicate clocks');
a.cursor.move(-0.01);
assert.equal(a.cursor.time, 0);

let scheduled,
  frame = 0;
const button = {setAttribute() {}};
context.document = {querySelector: () => button};
context.performance = {now: () => 0};
context.requestAnimationFrame = cb => {
  scheduled = cb;
  return ++frame;
};
context.cancelAnimationFrame = id => {
  assert.equal(id, frame);
  scheduled = null;
};
const seen = [];
const draw = t => {
  seen.push(t);
  a.cursor.move(t);
};
const transport = run('playbackTransport')(context.record, a.match, a.cursor, a.selection, a.world, draw, {
  persistResume() {}
});
a.world.model = {enhanced: true, playbackTime: (_, t) => t};
transport.play();
scheduled(27);
assert.deepEqual(seen, []);
scheduled(28);
assert.deepEqual(seen, [0.028]);
transport.hold(6);
scheduled(56);
transport.release(8);
scheduled(84);
assert.equal(seen.length, 1);
transport.release(6);
scheduled(85);
assert.equal(seen.at(-1), 0.085);
transport.stop();
assert.equal(scheduled, null);

// The official benchmark wraps seek, starts playback and restores the
// original callback. The page's live transport must use that wrapper.
const page = vm.createContext({
  URLSearchParams,
  location: {search: ''},
  performance: context.performance,
  requestAnimationFrame: context.requestAnimationFrame,
  cancelAnimationFrame: context.cancelAnimationFrame
});
for (const file of player.files('controls')) {
  const source = player.source(file);
  vm.runInContext(file === 'replay.js' ? source.split('(async()=>{')[0] : source, page, {filename: file});
}
page.document = context.document;
page.record = context.record;
const read = code => vm.runInContext(code, page);
read(`data=record.data;frames=data.frames;
 const originalSeek=seek,meter=[];
 ReplayProfile.start();
 seek=t=>meter.push(t);
 play()`);
scheduled(81);
assert.deepEqual(Array.from(read('meter')), [0.081]);
read('stop();seek=originalSeek');
assert.ok(read('seek===originalSeek'));
assert.equal(scheduled, null);
assert.ok(read("ReplayProfile.stop().modules.some(m=>m.name==='player.play'&&m.calls===1)"));
assert.ok(read('!ReplayProfile.enabled'));
console.log('PASS independent clocks, event windows, side observations, input holds, seek instrumentation and profiling');
