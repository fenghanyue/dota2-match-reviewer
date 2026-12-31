// Greater Bash and Nether Strike can emit movement without a row in the
// replay's moves table. Both still own their endpoints and the 4px cutoff.
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const player = require('../../../scripts/player-source.cjs');
const ctx = vm.createContext({
  URLSearchParams,
  location: {search: ''},
  window: {devicePixelRatio: 2},
  fetch: () => new Promise(() => {})
});
for (const file of [...player.files('battle'), 'battle-draw.js']) {
  vm.runInContext(player.source(file), ctx, {filename: file});
}
const {routes, profiler} = vm.runInContext('({routes:BattleDraw.dispatch(new Set()),profiler:ReplayProfile})', ctx);
function draw(key, distance, scale, arc = false) {
  const ops = [];
  const viewport = {px: ([x, y]) => [x * scale, 12 - y * scale]};
  const paint = {
    circle: (...args) => ops.push(['circle', ...args]),
    arrow: (...args) => ops.push(['arrow', ...args])
  };
  routes.send('move', {viewport, paint}, {key, actor: 8, source: 1, origin: [0, 0], dest: [distance, 0], arc});
  return ops;
}
function expect(ops) {
  assert.deepEqual(ops, [
    ['circle', 0, 12, 4, null, '#ffda8a', 1.2],
    ['arrow', [0, 12], [4, 12], '#ffd282ad', 1.3, true],
    ['circle', 4, 12, 4, '#ffda8a55', '#ffda8a']
  ]);
}
profiler.start();
for (const key of ['spirit_breaker_greater_bash', 'spirit_breaker_nether_strike']) {
  for (const scale of [1, 2, 4, 8]) {
    assert.deepEqual(draw(key, (4 - 2 * Number.EPSILON) / scale, scale), []);
    const ops = draw(key, 4 / scale, scale);
    expect(ops);
    assert.deepEqual(draw(key, 4 / scale, scale, true), []);
    expect(draw(key, 4 / scale, scale));
    assert.throws(() => expect(ops.slice(1)));
    assert.throws(() => expect([...ops, ops[0]]));
    ops[1][2][0] += 1;
    assert.throws(() => expect(ops));
  }
}
const report = profiler.stop();
assert.deepEqual(Array.from(report.active), ['spirit_breaker']);
const entry = report.modules.find(m => m.name === 'hero.spirit_breaker.view');
assert.equal(entry.calls, 32);
assert.equal(entry.events, 32);
console.log('PASS Spirit Breaker movement from a non-roster source, 4px threshold, endpoints and single paints');
