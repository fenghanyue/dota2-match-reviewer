// Three independent Shrapnel charges overlap in this recorded fight.
// Revisit the same frame directly and after crossing several visibility changes.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../..');
require('../../../scripts/build-player.cjs').ensure();
const {page, compareFrame} = require('../../../scripts/compare-player.cjs');
const times = [514.8, 516, 519.5, 519.5, 520.067, 525.533, 519.5, 514.8, 516];
const expected = {
  // Original cast sequence, remaining milliseconds and warning flag.
  514.8: [
    [532, 5267, false],
    [547, 667, true]
  ],
  516: [
    [532, 4067, false],
    [547, 9533, false]
  ],
  519.5: [
    [532, 567, false],
    [547, 6033, false],
    [560, 9967, false]
  ],
  520.067: [
    [547, 5466, false],
    [560, 9400, false]
  ],
  525.533: [[560, 3934, false]]
};
const captions = {
  514.8: ['弹雨 5.3秒', '预警 0.7秒'],
  516: ['弹雨 4.1秒', '弹雨 9.5秒'],
  519.5: ['弹雨 0.6秒', '弹雨 6.0秒', '弹雨 10.0秒'],
  520.067: ['弹雨 5.5秒', '弹雨 9.4秒'],
  525.533: ['弹雨 3.9秒']
};
function verify(time, side, scale, spells, labels) {
  const key = [time, side, scale].join('/');
  assert.deepEqual(spells, side === 'rad' ? [] : expected[time], key);
  const full = side === 'rad' ? [] : captions[time];
  const compact = full.map(s => s.replace('弹雨 ', '').replace('预警 ', '! '));
  assert.deepEqual(labels, scale === 1 ? compact : full, key);
}
assert.throws(() => verify(516, 'all', 1, expected[516], ['4.1秒']));
assert.throws(() => verify(519.5, 'rad', 4, [], captions[519.5]));
assert.throws(() =>
  verify(
    520.067,
    'dire',
    2,
    [
      [547, 5467, false],
      [560, 9400, false]
    ],
    captions[520.067]
  )
);

async function check(file) {
  const player = await page(root, fs.readFileSync(path.join(root, 'web/assets/catalog.json'), 'utf8'), false);
  const {data, battle} = player.load(fs.readFileSync(file, 'utf8'));
  assert.equal(String(data.id), '9165034472');
  const slot = data.heroNames.indexOf('sniper');
  assert.ok(slot >= 0);
  // Keep the original controls and map. Restrict visible skills to this
  // source, so another hero's timer cannot satisfy a missing label.
  const prefs = battle.p;
  prefs.skillMode = 'none';
  prefs.overrides['skill:sniper_shrapnel'] = true;
  prefs.item = prefs.global = prefs.state = false;
  prefs.layers.lanes = prefs.layers.neutrals = prefs.layers.attacks = false;
  let frames = 0,
    compact = 0,
    expanded = 0;
  for (const scale of [1, 2, 4, 8]) {
    for (const side of ['all', 'rad', 'dire']) {
      const known = new Map();
      let previous;
      for (const time of times) {
        const key = [time, side, scale].join('/');
        const output = player.paint(time, slot, side, scale);
        const areas = battle.at(time, side).areas.filter(z => z.key === 'sniper_shrapnel');
        const spells = Array.from(areas, r => [r.cast, r.remaining, !!r.warning]);
        const labels = Array.from(output.labels).filter(([kind, , text]) => kind === 'battleLabel' && /秒$/.test(text));
        verify(
          time,
          side,
          scale,
          spells,
          labels.map(row => row[2])
        );
        assert.equal(new Set(labels.map(row => row[3])).size, labels.length, key);
        if (scale === 1) compact += labels.length;
        else expanded += labels.length;
        frames++;
        if (time === previous) compareFrame(known.get(time), output, key);
        if (known.has(time)) {
          // Label positions and all paint commands must survive a reverse seek.
          // Hero pins are retained while visible and restored
          // at the back of their container after becoming visible again.
          const old = known.get(time);
          assert.deepEqual(output.labels, old.labels, key);
          assert.deepEqual(output.ops, old.ops, key);
          assert.deepEqual(output.camera, old.camera, key);
        }
        known.set(time, output);
        previous = time;
      }
    }
  }
  assert.equal(frames, 108);
  assert.equal(compact, 40);
  assert.equal(expanded, 120);
  console.log('PASS 9165034472 three Shrapnel charges, clocks, redraw and reverse seeks at every perspective and zoom');
}
check(process.argv[2]).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
