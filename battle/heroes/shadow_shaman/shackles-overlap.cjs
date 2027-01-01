// In 9169199959 Pudge is already shackled by Rubick when his teammate
// connects. The allied status stays in details. Only Rubick owns a badge.
'use strict';
const assert = require('node:assert/strict');
const skill = 'shadow_shaman_shackles';
const enemy = 'modifier_' + skill;
const ally = enemy + '_ally';
const match = '9169199959';
const handle = 16303583;

function checkBadge(badges, remaining) {
  const badge = {key: enemy, skill, rank: 1, benefit: false, detail: 'ss-status', remaining};
  assert.deepEqual(Array.from(badges, row => ({...row})), remaining ? [badge] : []);
}

function friendlyBadge(id, status, badges) {
  assert.equal(badges.filter(r => r.key === ally || r.benefit).length, 0);
  if (id === match && status.target === 5 && status.from === 2335.067) {
    checkBadge(badges, '1.6');
  } else {
    assert.equal(badges.length, 0);
  }
}

// Fixed observations in milliseconds from the original player. Channel end
// and modifier end are independent, as are team visibility and the timer.
const observations = [
  [2332133, null, []], [2332134, '4.6', []], [2332167, '4.6', [0]],
  [2335066, '1.7', [0]], [2335067, '1.7', [0, 6]], [2335107, '1.6', [0, 6]],
  [2335666, '1.1', [0, 6]], [2335667, null, [0, 6]], [2335699, null, [0, 6]],
  [2335700, null, [0, 6]], [2335701, null, [0, 6]], [2340733, null, [6]],
  [2340734, null, []], [2340766, null, []], [2340767, null, []]
];

const moving = new Map([
  [2335666, [12011.164179104477, 12577]], [2335667, [12011, 12577]],
  [2335699, [12000.172932330826, 12577.24060150376]],
  [2335700, [11999.834586466166, 12577.248120300752]],
  [2335701, [11999.496240601504, 12577.255639097744]],
  [2340733, [11584, 12626]]
]);

function verify(scene, side, [ms, remaining, actors]) {
  checkBadge((scene.badges.get(5) || []).filter(r => r.skill === skill), remaining);
  const channels = Array.from(scene.channels).filter(c => c.key === skill);
  assert.deepEqual(channels.map(c => c.actor), ms === 2340733 && side === 'rad' ? [] : actors);
  for (const c of channels) {
    assert.equal(c.cast, c.actor === 0 ? 2724 : 2728);
    if (c.actor === 0 && ms >= 2335667) {
      assert.deepEqual({...c}, {key: skill, actor: 0, cast: 2724, interrupted: true,
        bar: true, reason: 'interrupted'});
      continue;
    }
    assert.equal(c.target, 5);
    assert.equal(c.targetHandle, handle);
    assert.deepEqual(Array.from(c.targetPoint), moving.get(ms) || [12022, 12577]);
  }
}

function checkOverlap(data, model) {
  if (data.id !== match) return;
  assert.deepEqual([model.slot('rubick'), model.slot('pudge'), model.slot('shadow_shaman')], [0, 5, 6]);
  assert.notEqual(data.teams[0], data.teams[5]);
  assert.equal(data.teams[5], data.teams[6]);
  const b = data.battle;
  for (const [id, ms, actor, source, ability] of [
    [2724, 2332167, 0, 16483614, 691166], [2728, 2335067, 6, 6865171, 15368470]
  ]) {
    const row = b.casts[id];
    assert.deepEqual([row[0], b.names[row[1]], row[2], row[3], row[5], row[6], row[7]],
      [ms, skill, actor, 5, source, ability, handle]);
  }
  const statuses = Array.from(model.run('statuses[5]')).filter(s => s.skill === skill &&
    s.from <= 2335.107 && s.end > 2335.107);
  assert.deepEqual(statuses.map(s => [s.actor, s.kind, s.from, s.end, s.benefit, s.mask]), [
    ['rubick', enemy, 2332.134, 2335.667, false, 15],
    ['shadow_shaman', ally, 2335.067, 2340.734, true, 15]
  ]);
  for (const side of ['all', 'rad', 'dire']) {
    for (const row of [...observations, ...observations.slice().reverse(), observations[5]]) {
      verify(model.at(row[0] / 1000, side), side, row);
    }
  }
  const scene = model.at(2335.107), badges = scene.badges.get(5).filter(r => r.skill === skill);
  const [one] = badges;
  for (const changed of [[], [one, one], [{...one, key: ally}], [{...one, benefit: true}],
    [{...one, remaining: '1.5'}]]) {
    assert.throws(() => friendlyBadge(match, statuses[1], changed), assert.AssertionError);
  }
  const channels = scene.channels.filter(c => c.key === skill);
  for (const changed of [channels.slice(1), [channels[1], channels[0]],
    [{...channels[0], targetHandle: handle + 16384}, channels[1]],
    [channels[0], {...channels[1], cast: 2724}]]) {
    assert.throws(() => verify({...scene, channels: changed}, 'all', observations[5]), assert.AssertionError);
  }
  assert.throws(() => checkBadge(badges, null), assert.AssertionError);
}
module.exports = {friendlyBadge, checkOverlap};
