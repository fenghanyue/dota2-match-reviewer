'use strict';
const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict'),
  path = require('node:path');
const src = require('./player-source.cjs').replay();
const fixture = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : null;
const effect = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../web/data.js'), 'utf8') + '\nReplay.effect', {
  URLSearchParams,
  location: {search: ''}
});
const cases = require('./player-cases.cjs').open('status', __filename);
const spells = cases.labels('spells'),
  art = cases.labels('art');
const mock = {
  get: () => new Promise(() => {}),
  key: s => s ?? '',
  name: s => s,
  item: s => s,
  spell: s => spells[s] ?? s,
  asset: (type, id) => art[id] ?? null,
  img: (type, id) => '<img src="assets/catalog/spell-' + id + '.webp">',
  effect,
  esc: s => s,
  visible: () => false
};
function load(replay) {
  const c = vm.createContext({Replay: mock, fixture: replay});
  vm.runInContext(src + '\ndata=fixture;frames=[];events=fixture.events;packState();', c);
  return (hero, time, view = 'all') => {
    Object.assign(c, {hero, time, selectedView: view});
    return vm.runInContext('seekTime=time;view=selectedView;statusIcons(data.heroNames.indexOf(hero))', c);
  };
}
const e = (time, type, source, target, mod, n, dur = -1, mask = 5) => [
  time,
  time,
  type,
  source,
  target,
  mod,
  n,
  dur,
  null,
  null,
  mask
];
cases.run('synthetic', {load, e});
if (fixture) cases.run('replay', {fixture, f: load(fixture)});
if (process.argv[3]) {
  const imported = load(JSON.parse(fs.readFileSync(process.argv[3], 'utf8')));
  cases.run('imported', {imported});
}
console.log('PASS status stacks, dispel times, lingering status, visibility and reverse seek');
