// The ordinary cleave talent is an event key only for this hero. In 13d3fb0
// the map shows both hit points with all skills selected for exactly 360 ms.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const {source} = require('../../../scripts/player-source.cjs');
const game = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
assert.equal(game.id, '9166599963');
const talent = 'special_bonus_cleave_40';
assert.equal(game.heroNames[9], 'elder_titan');
assert.deepEqual(game.skillUpgrades.filter(row => row[3] === talent), [[37438, 1026.467, 9, talent, 1]]);
const b = game.battle;
const observed = b.hits.filter(row => b.names[row[1]] === talent);
assert.deepEqual(observed, [
  [1846300, 170, 9, 0, 15, 17601, 17134, 62034, 7505187, 41, 0, 9, 512, -1],
  [2152033, 170, 9, 4, 15, 21804, 17966, 71206, 10421690, 44, 0, 9, 512, -1]
]);
const {index, run} = load(game);
assert.equal(run('BattleIndex.owner')(talent), 'elder_titan');
run(source('battle-draw.js'));
const routes = run('BattleDraw.dispatch(battle.active)');
let checks = 0;
function inspect(row, offset, side, mode) {
  const t = row[0] + offset;
  const scene = index.at(t / 1000, side);
  const marks = scene.hits.filter(hit => hit.key === talent);
  const where = [t, side, mode].join(' ');
  checks++;
  if (mode !== 'all' || offset < 0 || offset >= 360) {
    assert.equal(marks.length, 0, where);
    return;
  }
  assert.equal(marks.length, 1, where);
  const hit = marks[0], phase = offset / 360;
  assert.deepEqual({...hit, point: [...hit.point]}, {
    key: talent, actor: 9, at: row[0], target: row[3], point: row.slice(5, 7), phase
  }, where);
  if (![0, 180, 359].includes(offset)) return;
  const circles = [];
  const ctx = {save() {}, restore() {}};
  const viewport = {px: p => p, inView: () => true, size: 32, zoom: 8};
  const paint = {ctx, circle: (...args) => circles.push(args)};
  run('ReplayProfile.start()');
  routes.send('hit', {scene, viewport, paint, overlay: {}}, hit);
  const trace = run('ReplayProfile.stop()');
  assert.deepEqual(Array.from(trace.modules, stat => [stat.name, stat.calls]), [['hero.elder_titan.view', 1]], where);
  assert.equal(ctx.globalAlpha, 1 - phase * 0.9, where);
  assert.deepEqual(circles, [[row[5], row[6], 5 + phase * 15, null, '#99e9e6', 1.4]], where);
}
for (const mode of ['default', 'all', 'none', 'ultimate']) {
  index.p.skillMode = mode;
  for (const row of observed) for (const side of ['all', 'rad', 'dire']) {
    for (let offset = -1; offset <= 360; offset++) inspect(row, offset, side, mode);
    for (const offset of [360, 359, 180, 1, 0, -1, 0]) inspect(row, offset, side, mode);
  }
}
// Corrupt the local test row's radiant mask. Only the other views keep it.
index.p.skillMode = 'all';
const first = observed[0];
first[4] = 10;
assert.ok(!index.at(1846.3, 'rad').hits.some(hit => hit.key === talent));
inspect(first, 0, 'dire', 'all');
inspect(first, 0, 'all', 'all');
first[4] = 15;
inspect(first, 0, 'rad', 'all');
console.log('PASS Elder Titan cleave, source, both victims, sight, all filters and seeks across', checks, 'hit queries');
