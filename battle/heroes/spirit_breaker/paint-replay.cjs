// These attacks previously exposed a missing movement layer. The scene
// still contained the knockback, so checking scene data alone would pass.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../..');
require('../../../scripts/build-player.cjs').ensure();
const {page} = require('../../../scripts/compare-player.cjs');
const skill = 'spirit_breaker_greater_bash';
// Pixel endpoints from the unchanged 13d3fb0 player at the selected camera.
// The first recording contains another simultaneous movement. Keep it enabled.
const recordings = {
  9165249190: {
    time: 293868,
    first: 293630,
    stop: 294067,
    end: 294387,
    actor: 1,
    target: 8,
    camera: 1,
    overlap: true,
    visible: {
      2: [194.49389613171996, 239.83699910012194, 197.60790275957334, 236.5158088157845],
      4: [301.38765333458133, 231.1739982002439, 307.6156665902881, 224.53161763156902],
      8: [312.77530666916266, 213.84799640048772, 325.2313331805762, 200.56323526313804]
    }
  },
  9165424925: {
    time: 156715,
    first: 156598,
    stop: 157067,
    end: 157387,
    actor: 4,
    target: 6,
    camera: 3,
    overlap: false,
    visible: {
      4: [413.3859445133245, 475.93413839002795, 416.9728174272599, 472.6687157802815],
      8: [826.771889026649, 951.8682767800559, 833.9456348545198, 945.337431560563]
    }
  }
};
function arrows(ops) {
  const spans = [];
  for (let i = 0; i < ops.length; i++) {
    if (ops[i][0] === 'beginPath' && ops[i + 2]?.[2] === '#ffda8a' && ops[i + 12]?.[2] === '#ffd282ad')
      spans.push(ops.slice(i, i + 33));
  }
  return spans;
}
function verify(shown, hidden, points, overlap) {
  if (overlap) assert.ok(hidden.length, 'expected second movement with Bash disabled');
  assert.equal(shown.length, hidden.length + Number(!!points));
  if (!points) {
    assert.deepEqual(shown, hidden);
    return;
  }
  // Do not count a nearby movement with the same colors as this arrow.
  const [path, ...others] = shown;
  assert.deepEqual(others, hidden);
  const [x, y, u, v] = points;
  assert.equal(path.length, 33);
  assert.deepEqual(Array.from(path[1]), ['arc', x, y, 4, 0, Math.PI * 2]);
  assert.deepEqual(Array.from(path[8][1]), [4, 3]);
  assert.deepEqual(Array.from(path[9]), ['moveTo', x, y]);
  assert.deepEqual(Array.from(path[10]), ['lineTo', u, v]);
  assert.deepEqual(Array.from(path[18]), ['lineTo', u, v]);
  assert.deepEqual(Array.from(path[25]), ['arc', u, v, 4, 0, Math.PI * 2]);
  assert.equal(path[26][2], '#ffda8a55');
  assert.equal(path[28][2], '#ffda8a');
  assert.equal(path[31][0], 'stroke');
}
async function check(file) {
  const player = await page(root, fs.readFileSync(path.join(root, 'web/assets/catalog.json'), 'utf8'), false);
  const {data, battle} = player.load(fs.readFileSync(file, 'utf8'));
  const row = recordings[data.id];
  assert.ok(row, 'Unexpected replay ' + data.id);
  assert.equal(data.heroNames[row.actor], 'spirit_breaker');
  player.all();
  let visible = 0;
  for (const side of ['all', 'rad', 'dire']) {
    for (const ms of [row.time, row.stop - 1, row.stop, row.end - 1, row.end, row.first - 1, row.first, row.time]) {
      const moves = battle.at(ms / 1000, side).moves.filter(m => m.key === skill);
      const expected = side !== 'dire' && ms >= row.first && ms < row.end;
      assert.deepEqual(
        Array.from(moves, m => [m.source, m.actor, m.ended]),
        expected ? [[row.actor, row.target, ms >= row.stop]] : [],
        side + ' ' + ms
      );
    }
    for (const scale of [1, 2, 4, 8]) {
      const paint = ms => arrows(player.paint(ms / 1000, row.camera, side, scale).ops);
      const shown = paint(row.time);
      battle.p.overrides['skill:' + skill] = false;
      const hidden = paint(row.time);
      delete battle.p.overrides['skill:' + skill];
      const points = side === 'dire' ? null : row.visible[scale];
      verify(shown, hidden, points, row.overlap && side !== 'dire');
      if (points) {
        visible++;
        assert.throws(() => verify(hidden, hidden, points, false));
        assert.throws(() => verify([shown[0], ...shown], hidden, points, false));
        assert.throws(() => verify(shown, hidden, null, false));
        const changed = points.slice();
        changed[0] += 0.001;
        assert.throws(() => verify(shown, hidden, changed, false));
      }
      paint(row.end);
      paint(row.first - 1);
      assert.deepEqual(paint(row.time), shown);
      assert.deepEqual(paint(row.time), shown);
    }
  }
  assert.equal(visible, Object.keys(row.visible).length * 2);
  console.log('PASS', data.id, 'Greater Bash movement, three perspectives, four zooms, rewind and simultaneous arrows');
}
check(process.argv[2]).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
