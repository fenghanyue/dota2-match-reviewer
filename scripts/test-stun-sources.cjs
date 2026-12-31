'use strict';
const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict'),
  path = require('node:path');
const src = require('./player-source.cjs').replay();
const cases = require('./player-cases.cjs').open('status', __filename);
const names = cases.labels('spells');
const effect = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../web/data.js'), 'utf8') + '\nReplay.effect', {
  URLSearchParams,
  location: {search: ''}
});
const mock = {
  get: () => new Promise(() => {}),
  key: s => s ?? '',
  name: s => s,
  item: s => s,
  spell: s => names[s] ?? s,
  asset: () => null,
  effect,
  esc: s => s,
  visible: () => false
};
function open(replay) {
  const c = vm.createContext({Replay: mock, fixture: replay});
  vm.runInContext(src + '\ndata=fixture;frames=[];events=fixture.events;packState();', c);
  return function inspect(hero, time, side = 'all') {
    Object.assign(c, {hero, time, side});
    return vm.runInContext('seekTime=time;view=side;statusIcons(data.heroNames.indexOf(hero))', c);
  };
}
if (process.argv[2]) {
  const replay = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const inspect = open(replay);
  assert.equal(String(replay.id), '9165234123');
  cases.run('replay', {replay, inspect, names});
  console.log('PASS imported stun and root attribution');
} else cases.run('synthetic', {open});
