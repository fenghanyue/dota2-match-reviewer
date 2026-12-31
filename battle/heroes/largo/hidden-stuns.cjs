// Aftershock, Fissure and Frogstomp used the same display class in 13d3fb0.
// A hidden attacker cannot be recovered from that class or registration order.
'use strict';
const assert = require('node:assert/strict');
const {load} = require('../../../scripts/battle-tests/player.cjs');
const {fixture} = require('../../../scripts/battle-tests/records.cjs');
const {source} = require('../../../scripts/player-source.cjs');
const shock = 'earthshaker_aftershock', frog = 'largo_frogstomp', wall = 'earthshaker_fissure';
const stunned = 'modifier_stunned', crack = 'modifier_earthshaker_fissure_stun';
const replay = fixture(['axe', 'earthshaker', 'largo'], [shock, frog, wall, stunned, crack]);
replay.frames[1][2][2][7] = 14;
const {run} = load(replay);
run(source('battle-draw.js'));
const create = run('rows => BattleIndex.create(data, [rows, [], []], [], [])');
const paint = run('ids => BattleDraw.createBadgeView(BattleDraw.dispatch(ids), BattleDraw.catalog)');
const forward = paint(['largo', 'earthshaker']), backward = paint(['earthshaker', 'largo']);
const aftershock = {actor: 'earthshaker', skill: shock, kind: stunned, target: 0,
  from: 1, end: 1.7, expectedEnd: 1.7, mask: 15, benefit: false};
const fissure = {...aftershock, skill: wall, kind: crack};
const stomp = {actor: 'largo', skill: frog, kind: stunned, target: 0,
  from: 1.1, end: 2.1, expectedEnd: 2.1, mask: 15, benefit: false};

// [clock in ms, Earthshaker counter, Largo counter] observed in the reference player.
const clocks = [
  [999], [1000, '0.7'], [1099, '0.6'], [1100, '0.6', '1.0'], [1199, '0.5', '0.9'],
  [1200, '0.5', '0.9'], [1201, '0.5', '0.9'], [1699, '0.1', '0.4'],
  [1700, null, '0.4'], [1799, null, '0.3'], [1800, null, '0.3'], [1801, null, '0.3'],
  [2099, null, '0.1'], [2100]
];
function anonymous(mark) {
  assert.deepEqual(Reflect.ownKeys(mark), [
    'key', 'skill', 'rank', 'benefit', 'label', 'detail', 'presentation', 'remaining'
  ]);
  assert.equal(mark.key, null);
  assert.equal(mark.skill, null);
  const descriptor = Object.getOwnPropertyDescriptor(mark, 'presentation');
  assert.equal(descriptor.enumerable, false);
  assert.equal(descriptor.writable, false);
  assert.equal(descriptor.configurable, false);
  const style = descriptor.value;
  assert.ok(Object.isFrozen(style));
  assert.deepEqual(Reflect.ownKeys(style), ['avoid', 'icon']);
  assert.deepEqual({...style}, {avoid: true, icon: '✦'});
}
let checked = 0;
for (const rows of [[aftershock], [stomp], [fissure], [aftershock, stomp], [stomp, aftershock]]) {
  const game = create(rows);
  for (const [ms, quakeTime, frogTime] of [...clocks, ...clocks.slice().reverse()]) {
    const quake = rows.find(r => r.actor === 'earthshaker');
    const chosen = rows.includes(stomp) && frogTime ? stomp : quakeTime ? quake : null;
    for (const side of ['rad', 'dire', 'all']) {
      const scene = game.at(ms / 1000, side), marks = scene.badges.get(0);
      const where = [rows.map(r => r.skill), ms, side].join(' ');
      checked++;
      if (!chosen) {
        assert.equal(marks, undefined, where);
        continue;
      }
      const hidden = side === 'rad' && ms >= 1200 && ms < 1800;
      const label = chosen === stomp && !hidden ? '蛙力千钧 · 眩晕' : '眩晕';
      const remaining = chosen === stomp ? frogTime : quakeTime;
      assert.equal(marks.length, 1, where);
      const [mark] = marks;
      assert.deepEqual({...mark}, {
        key: hidden ? null : chosen.kind, skill: hidden ? null : chosen.skill, rank: 1,
        benefit: false, label, detail: 'shaker-stun', remaining
      }, where);
      if (hidden) anonymous(mark);
      else assert.ok(!Object.hasOwn(mark, 'presentation'));
      if (ms === 1200) run('ReplayProfile.start()');
      for (const badge of [forward, backward]) {
        for (const [u, suffix] of [[100, ''], [18, ' wrRight']]) {
          const pin = {u, v: 130};
          const html = badge(marks, scene, pin, [pin], 36, 500, 300);
          assert.equal(html, '<span class="mapState mapStateIcon mapStateDetail mapStateDetail-shaker-stun' +
            suffix + '" aria-label="' + label + ' · 剩余 ' + remaining + ' 秒">✦<small>' + remaining + '</small></span>', where);
        }
      }
      if (ms === 1200) {
        const trace = run('ReplayProfile.stop()');
        assert.deepEqual(Array.from(trace.modules, r => [r.name, r.calls]),
          hidden ? [] : [['hero.' + chosen.actor + '.view', 4]], where);
      }
    }
  }
}
// The privacy check must catch a source leak even through a non-enumerable style field.
const hidden = create([stomp]).at(1.2, 'rad').badges.get(0)[0];
const fields = Object.getOwnPropertyDescriptors(hidden);
fields.presentation.value = Object.freeze({avoid: true, icon: '✦', owner: 'largo'});
assert.throws(() => anonymous(Object.defineProperties({}, fields)), assert.AssertionError);
console.log('PASS shared stun class, anonymous marks, painter attribution and seeks across', checked, 'scenes');
