'use strict';
const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict'),
  path = require('node:path');
const src = require('./player-source.cjs').replay();
const effect = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../web/data.js'), 'utf8') + '\nReplay.effect', {
  URLSearchParams,
  location: {search: ''}
});
const mock = {
  get: () => new Promise(() => {}),
  key: s => s ?? '',
  name: s => s,
  spell: s => s,
  item: s => s,
  asset: () => null,
  effect,
  esc: s => s,
  visible: () => false
};
function check(replay) {
  const c = vm.createContext({Replay: mock, fixture: replay});
  vm.runInContext(src + '\ndata=fixture;frames=[];events=fixture.events;packState();', c);
  return (hero, time, view = 'all') => {
    Object.assign(c, {hero, time, selectedView: view});
    return vm.runInContext('seekTime=time;view=selectedView;statusIcons(data.heroNames.indexOf(hero))', c);
  };
}
const ev = (t, type, source, mod, n, dur, mask) => [
  t,
  t,
  `modifier_${type}`,
  source,
  'dragon_knight',
  mod,
  n,
  dur,
  null,
  null,
  mask
];
const cases = require('./player-cases.cjs').open('status', __filename);
cases.run('synthetic', {check, ev});
const fx = process.argv[2] && JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
if (fx) cases.run('replay', {d: check(fx), fx});
const doom = process.argv[3] && JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
if (doom) cases.run('imported', {d: check(doom)});
console.log('PASS buff visibility, hidden counts, overlapping statuses and removal');
