'use strict';
require('./build-player.cjs').ensure();
// Verify learning order against replay events, independent of the hero's level.
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const ctx = vm.createContext({
  location: {search: ''},
  URLSearchParams,
  fetch: async () => ({
    ok: true,
    json: async () => JSON.parse(read('scripts/catalog-7.42.json'))
  })
});
for (const name of ['data', 'common', 'talents', 'equipment']) vm.runInContext(read('web/' + name + '.js'), ctx);
const {Replay, Review, TalentData} = vm.runInContext('({Replay,Review,TalentData})', ctx);
let sheet = '';
Review.show = (_, html) => {
  sheet = html;
};
vm.runInContext(read('web/report-player.js'), ctx);
const ReportPlayers = vm.runInContext('ReportPlayers', ctx);
function pages(data) {
  const players = ReportPlayers.build(data, {}, data.duration);
  const heroName = i => Replay.esc(Replay.name(players[i].hero));
  const face = i => Replay.img('hero', players[i].hero, 'face');
  const profile = ReportPlayers.create({
    data,
    players,
    sides: ['天辉', '夜魇'],
    heroName,
    face,
    person: i => face(i) + heroName(i),
    money: String,
    num: String,
    kda: () => ''
  });
  const html = profile.board({board: 4});
  const rail = {clientWidth: 361, scrollLeft: 0, innerHTML: ''},
    axis = {};
  profile.bindSkills({querySelector: s => (s === '.eqRail' ? rail : axis)});
  const allRows = () =>
    Array.from(rail.innerHTML.matchAll(/data-a="skillGroup:(\d+):(\d+)"/g), m => {
      sheet = '';
      profile.skillGroup(+m[1], +m[2]);
      return sheet;
    }).join('');
  return {
    routes: html + rail.innerHTML,
    axis: axis.innerHTML,
    allRows,
    trees: profile.board({board: 5}),
    inspect: (i, j) => {
      sheet = '';
      profile.learn(i, j);
      return sheet;
    },
    detail: i => {
      profile.openPlayer(i, 2);
      return sheet;
    }
  };
}
const cases = require('./player-cases.cjs').open('review', __filename);
async function test() {
  await Replay.loadCatalog();
  assert.equal(ReportPlayers.metrics.length, 6);
  cases.run('synthetic', {Replay, TalentData, pages});
  const file = process.argv[2] || path.join(__dirname, '../data/replay.json');
  if (fs.existsSync(file)) {
    const replay = JSON.parse(fs.readFileSync(file, 'utf8'));
    Replay.expandFrames(replay);
    if (String(replay.id) === '9165034472') {
      const real = pages(replay);
      assert.equal((real.routes.match(/class="eqHero"/g) || []).length, 10);
      const records = real.allRows();
      assert.equal((records.match(/class="eqDetail learnDetail"/g) || []).length, 265);
      assert.equal((records.match(/class="talent attr"/g) || []).length, 63);
      assert.equal((records.match(/class="otherTalent"/g) || []).length, 43);
      const times = Array.from(records.matchAll(/data-a="watchSkill:(\d+):([.\d]+)"/g), m => m[1] + ':' + m[2]).sort();
      assert.deepEqual(times, replay.skillUpgrades.map(([, time, h]) => h + ':' + Math.max(0, time)).sort());
      assert.equal((real.trees.match(/class="talentTier"/g) || []).length, 40);
      assert.equal((real.trees.match(/class="talentOption talentPick/g) || []).length, 43);
      assert.equal((real.trees.match(/talentPick later/g) || []).length, 6);
      assert.doesNotMatch(real.trees, /数值未知|未确认左右分支|\{s:/);
      cases.run('replay', {real});
    }
  }
  console.log(
    'PASS skill order, attribute upgrades, both talent branches, timestamps, duplicate tiers and legacy fallbacks'
  );
}
test().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
