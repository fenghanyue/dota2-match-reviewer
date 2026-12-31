// Two charges use one exact centre, then a third charge arrives there.
// The same timestamp can be drawn again after a turn of the seek wheel.
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const player = require('../../../scripts/player-source.cjs');
const {display} = require('../../../scripts/compare-player.cjs');
const screen = display();
const context = vm.createContext({
  URLSearchParams,
  location: {search: ''},
  window: {devicePixelRatio: 2},
  fetch: () => new Promise(() => {})
});
for (const file of [...player.files('battle'), 'battle-draw.js']) {
  vm.runInContext(player.source(file), context, {filename: file});
}
context.document = screen.document;
const draw = vm.runInContext('BattleDraw', context);
const routes = draw.dispatch(new Set(['sniper']));
const canvas = draw.mountCanvas(
  {
    canvas: screen.node('#battleCanvas'),
    labels: screen.node('#battleLabels'),
    quick: screen.node('#quickLayers')
  },
  {heroRules: [], enhanced: true, unitsAt: () => []},
  {},
  routes,
  draw.catalog
);
screen.node('#dots').appendChild(screen.document.createElement('div'));
function render(time, scale) {
  const areas = [0, 4000, 8000].flatMap((start, cast) => {
    if (time < start || time >= start + 10000) return [];
    return [
      {
        key: 'sniper_shrapnel',
        point: [0, 0],
        radius: 475,
        cast,
        remaining: start + 10000 - time,
        phase: (time - start) / 1000,
        warning: time < start + 1000
      }
    ];
  });
  const scene = {
    areas,
    connections: [],
    moves: [],
    itemControls: [],
    casts: [],
    toggles: [],
    actions: [],
    flights: [],
    hits: [],
    channels: [],
    cards: [],
    globals: [],
    badges: new Map()
  };
  screen.clear();
  canvas.draw(scene, [], (x, y) => [50 + (x * scale) / 250, 50 + (y * scale) / 250], 800, 700, 32, scale, time);
  const {ops, labels} = screen.read([]);
  return {ops, labels: labels.filter(row => row[0] === 'battleLabel')};
}
for (const scale of [1, 2, 4, 8]) {
  const first = render(3000, scale),
    pair = render(4200, scale),
    triple = render(8200, scale);
  assert.equal(first.labels.length, 1);
  assert.equal(pair.labels.length, 2);
  assert.equal(triple.labels.length, 3);
  assert.equal(new Set(triple.labels.map(label => label[3])).size, 3);
  assert.deepEqual(
    pair.labels.map(row => row[2]),
    scale === 1 ? ['5.8秒', '! 9.8秒'] : ['弹雨 5.8秒', '预警 9.8秒']
  );
  assert.deepEqual(render(8200, scale), triple);
  assert.deepEqual(render(4200, scale), pair);
  assert.equal(render(18000, scale).labels.length, 0);
  assert.equal(render(10000, scale).labels.length, 2);
  assert.deepEqual(render(3000, scale), first);
  assert.deepEqual(render(4200, scale), pair);
  assert.deepEqual(render(8200, scale), triple);
}
console.log('PASS Sniper overlapping charges, boundary, direct redraw and reverse seek at 1/2/4/8x');
