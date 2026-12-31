// Negative controls for the browser command comparator. No archived
// exports, installed artwork or previous checkout are required here.
'use strict';
const assert = require('node:assert/strict');
const {display, schedule, compareFrame, validateProfile} = require('./compare-player.cjs');
const input = {
  duration: 1,
  heroNames: ['a', 'b'],
  battle: {
    casts: [
      [0, 10, 0],
      [0, 11, 1]
    ],
    moves: [[45, 250, 1]],
    hits: [
      [500, 10, 1],
      [990, 10, 0]
    ]
  }
};
const times = schedule(input);
assert.deepEqual(times.slice(0, 5), [
  [0, 0],
  [0.015, 0],
  [0.235, 0],
  [0.015, 1],
  [0.235, 1]
]);
assert.ok(times.some(([t, j]) => t === 0.1475 && j === 1));
assert.ok(times.some(([t, j]) => t === 0.515 && j === 1));
assert.ok(times.every(([t]) => t >= 0 && t <= 1));
assert.deepEqual(times.slice(-2), [
  [1, 0],
  [0, 0]
]);

function frame() {
  const screen = display();
  const ctx = screen.node('#battleCanvas').getContext('2d');
  const heat = ctx.createLinearGradient(0, 0, 5, 7);
  heat.addColorStop(0.2, 'red');
  ctx.fillStyle = heat;
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(4, 3);
  ctx.stroke();
  const base = screen.node('#dots');
  base.appendChild(screen.document.createElement('div')).innerHTML = 'base';
  const pin = base.appendChild(screen.document.createElement('button'));
  pin.dataset.pick = 1;
  pin.innerHTML = 'portrait';
  pin.style.cssText = 'left:1px';
  const label = screen.node('#battleLabels').appendChild(screen.document.createElement('span'));
  label.innerHTML = 'label';
  screen.node('.mapLayer').style.transform = 'translate(-25%,0%) scale(2)';
  screen.node('#battleCanvas').width = 1160;
  screen.node('#battleCanvas').height = 994;
  screen.node('#seek').value = 0.2;
  screen.node('#card').hidden = false;
  screen.node('#card').innerHTML = 'card';
  return screen.read(['', 'ready']);
}
const expected = frame();
compareFrame(expected, frame(), 'ok');
for (const change of [
  f => (f.ops[0][2] = -0),
  f => (f.ops[1][2] = 0.20000000000000004),
  f => (f.ops[2][2] = 0),
  f => f.ops.reverse(),
  f => (f.pins[0][3] = 'left:1.01px'),
  f => (f.panel[2] = ''),
  f => (f.labels[0][2] = 'other'),
  f => (f.status[0] = 'leaked'),
  f => (f.base = 'different'),
  f => (f.camera[0] = 'translate(-25.1%,0%) scale(2)'),
  f => (f.camera[1]--),
  f => (f.camera[2]++),
  f => (f.time[4] = 0.201)
]) {
  const invalid = frame();
  change(invalid);
  assert.throws(() => compareFrame(expected, invalid, 'altered'), /altered/);
}
const trace = {
  modules: [
    'player.seek',
    'view.map',
    'view.page',
    'view.canvas',
    'view.timeline',
    'view.camera',
    'view.portraits',
    'view.buildings',
    'view.pins',
    'view.layers',
    'view.statusBar',
    'hero.a.view'
  ].map(name => ({
    name,
    calls: 4
  }))
};
function verify(profile, evidence) {
  const result = {frames: 4, statusPanels: 4, menus: 4};
  validateProfile(profile, result, {active: new Set(['a', 'b'])}, new Set(evidence));
  return result;
}
assert.equal(verify(trace, ['a']).inactiveHeroCalls, 0);
assert.throws(() => verify(trace, ['b']), /without evidence/);
assert.throws(() => verify({modules: trace.modules.slice(1)}, ['a']), /player.seek/);
assert.throws(() => verify({modules: trace.modules.filter(m => m.name !== 'view.statusBar')}, ['a']), /status profiling/);
assert.throws(() => verify({modules: trace.modules.filter(m => m.name !== 'view.layers')}, ['a']), /layer profiling/);
assert.throws(() => verify({modules: [...trace.modules, trace.modules[0]]}, ['a']), /Duplicate/);
console.log(
  'PASS exact render comparison, altered time, identity, order, precision, visibility and inactive owner controls'
);
