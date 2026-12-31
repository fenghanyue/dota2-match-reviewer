'use strict';
require('./build-player.cjs').ensure();
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm');
const script = name => fs.readFileSync(path.join(__dirname, '../web', name + '.js'), 'utf8');
const ctx = vm.createContext({location: {search: ''}, URLSearchParams});
for (const name of ['data', 'common']) vm.runInContext(script(name), ctx);
const {Replay, Review} = vm.runInContext('({Replay,Review})', ctx);
let sheet = '';
Review.show = (_, html) => {
  sheet = html;
};
vm.runInContext(script('report-player'), ctx);
const B = vm.runInContext('ReportPlayers', ctx);

function render(data) {
  const players = B.build(data, {}, data.duration);
  const profile = B.create({
    data,
    players,
    sides: ['天辉', '夜魇'],
    scores: [10, 20],
    heroName: i => Replay.name(players[i].hero),
    face: () => '',
    person: () => '',
    kda: () => '',
    money: String,
    num: String
  });
  return {
    gear: profile.board({board: 0}),
    economy: profile.board({board: 1, metric: 0}),
    info: i => {
      profile.openPlayer(i);
      return sheet;
    }
  };
}
function sample({hero = 'axe', staff = 6, buffs = [], state} = {}) {
  const row = [];
  row[8] = ['blink', null, 'boots', null, null, null, null, 'branches', null];
  if (staff >= 0) row[8][staff] = 'item_ultimate_scepter';
  row[19] = ['pogo_stick', 'enhancement_alert'];
  return {
    duration: 60,
    heroNames: [hero],
    playerNames: ['Test'],
    frames: [[30, 1, [row]]],
    permanentBuffs: [buffs],
    aghanimUpgrades: state ? [state] : undefined
  };
}
const lamp = (key, status) => new RegExp('class="aghLight ' + status + '" data-kind="' + key + '"', 'g');
const cases = require('./player-cases.cjs').open('review', __filename);
cases.run('pair', {Replay, lamp});
const old = render(sample());
assert.doesNotMatch(old.gear, /正反补|class="permanent"/);
assert.match(old.economy, /正反补/);
assert.match(old.info(0), /背包.*item:0:6.*item:0:7/);
cases.run('badges', {old, lamp, render, sample, Replay});
const consumed = render(
  sample({
    staff: -1,
    buffs: [
      ['ultimate_scepter_2', 1],
      ['aghanims_shard', 1],
      ['duel_damage', 47]
    ]
  })
);
cases.run('consumed', {consumed, lamp});
const file = process.argv[2] || path.join(__dirname, '../data/replay.json');
if (fs.existsSync(file)) {
  const data = JSON.parse(fs.readFileSync(file));
  Replay.expandFrames(data);
  if (String(data.id) === '9165034472' && data.permanentBuffs) {
    const report = render(data);
    cases.run('replay', {report, lamp, data});
  }
}
console.log('PASS inline backpack, main vs inactive Scepter, consumed upgrades and separate Invoker choices');
