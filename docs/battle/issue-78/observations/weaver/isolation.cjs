'use strict';
// Compare the two players on the same bytes, then deliberately mix the
// historical status stream into the current fixture's visibility check.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const [baseline, before, exported, history] = process.argv.slice(2);
assert(history, 'usage: node isolation.cjs baseline before exported legacy/gyrocopter');

const scripts = path.resolve(__dirname, '../../../../../scripts');
const {same} = require(path.join(scripts, 'compare-battle-index.cjs'));
const {createLoader} = require(path.join(scripts, 'battle-tests/player.cjs'));
const {createLoader: oldLoader} = require(path.resolve(baseline, 'scripts/test-battle.cjs'));
const vision = path.join(scripts, 'battle-tests/vision');
const {timeline} = require(path.join(vision, 'timeline.cjs'));
const {subscribe} = require(path.join(vision, 'subscriptions.cjs'));
const {badges} = require(path.join(vision, 'badges.cjs'));
const {highlights} = require(path.join(vision, 'public-events.cjs'));

const id = '9166249995';
const slot = 4;
const key = 'modifier_weaver_shukuchi';
const skill = 'weaver_shukuchi';
const currentSha = 'aa7eb082e2fdd71f4c8ea53fc0b41de9f27158157d2a654e859a56382850ef7e';
const historySha = 'd1cc7db96350944354e06c8c7fb6da49661af09cfeb70ee5deac6d89671bf132';
const logRows = [
  [8052,68.1,'modifier_add','weaver','weaver',key,0,4,null,skill,15,null],
  [8172,72.1,'modifier_remove','weaver','weaver',key,0,4,null,skill,5,null]
];
const native = [68400,4,5,4,16777215,2075,10962363,10962363,4,72133,3733,13043133,13];
function input(dir, historical = false) {
  const raw = fs.readFileSync(path.join(dir, id + '.json'));
  const digest = createHash('sha256').update(raw).digest('hex');
  assert.equal(digest, historical ? historySha : currentSha, dir);
  const data = JSON.parse(raw);
  assert.equal(String(data.id), id);
  assert.equal(data.heroNames[slot], 'weaver');
  assert.equal(data.teams[slot], 2);
  const logs = data.events.filter(r => r[1] >= 60 && r[1] < 80 && r[5] === key);
  assert.deepEqual(logs, logRows);
  const b = data.battle;
  const links = b.links.filter(r => r[0] >= 60000 && r[0] < 80000 && b.names[r[2]] === key);
  assert.deepEqual(links, historical ? [] : [native]);
  if (!historical) {
    assert.equal(b.diagnostics.weaverShukuchiNative, 1);
    assert.equal(b.names[native[8]], skill);
  }
  return data;
}

const times = [72100,68399,68400,68401,72098,72099,72101,72132,72133,72134,72100,68400,72133,72100];
const sides = ['all','rad','dire'];
function snapshot({run, index, at}) {
  const statuses = run('statuses');
  const status = statuses[slot].find(r => r.kind === key && r.from === 68.4);
  assert.equal(status.end, 72.133);
  assert.equal(status.target, slot);
  assert.equal(status.actor, 'weaver');
  assert.equal(status.mask, 13);
  const frames = [];
  for (const mode of ['default','all']) {
    if (mode === 'all') {
      const api = run('BattleIndex');
      for (const group of ['global','state','skill','item']) api.select(index.p, group, 'all');
      index.p.layers.attacks = true;
    }
    for (const t of times) for (const side of sides) {
      const scene = at(t / 1000, side);
      const marks = (scene.badges.get(slot) || []).filter(m => m.key === key || m.detail === 'weaver-shukuchi');
      const known = index.known(slot, t, side);
      const pos = index.hero(slot, t, side);
      const state = index.stateAllowed(status, side, t);
      const source = index.sourceKnown(status, side, t);
      const active = t >= 68400 && t < 72133 && side !== 'dire';
      assert.equal(marks.length, Number(active), [mode, t, side].join(' '));
      if (active) assert.equal(marks[0].skill, skill);
      if (t === 72100) {
        assert.equal(known, active);
        assert.equal(state, active);
        assert.equal(source, active);
        same(pos, active ? [21875,10647] : null, 'weaver position');
        if (active) assert.equal(marks[0].remaining, '0.1');
      }
      frames.push({t, side, mode, marks, known, pos, state, source, scene});
    }
  }
  return {statuses, frames};
}

// Use the acceptance runner's own timeline, visibility subscriptions and
// badge assertions. Its current model still points at the current replay.
function evidence(d, {run, index}) {
  const frameIndex = run('Replay.frameIndex');
  const visible = (mask, team) => Number.isInteger(mask) && ((team === 2 ? 5 : 10) & mask) === (team === 2 ? 5 : 10);
  const atMs = t => Math.floor(t * 1000 + .000001);
  const args = {d, b:d.battle, atMs, boundaries:false};
  const samples = timeline({...args, run, log:highlights(run)});
  const known = (j, t, team) => j >= 0 && (d.teams[j] === team ||
    !rules.restrictions.some(hidden => hidden(j, t)) &&
    visible(d.frames[frameIndex(d.frames, t / 1000)]?.[2]?.[j]?.[7], team));
  const context = {...args, ...samples, index, known, visible, frameIndex};
  const rules = subscribe(context);
  return {context, rules};
}
function inspect({context, rules}, {at}, side, force = false) {
  const t = 72100;
  const team = side === 'rad' ? 2 : 3;
  const all = at(t / 1000);
  const s = at(t / 1000, side);
  if (force) {
    s.badges = new Map(s.badges);
    s.badges.set(slot, all.badges.get(slot));
  }
  const candidates = context.records[slot].get(key).filter(r => r.from <= t && t < r.end);
  badges(context, rules, {all, s, t, team, side}, {pins:0, marks:0, redacted:0});
  return candidates.map(r => [r.from, r.end, r.mask, r.actor]);
}
function reject(check, text) {
  let message;
  assert.throws(check, e => {
    message = e.message;
    return message === id + ' ' + text;
  });
  return message;
}

const old = snapshot(oldLoader()(input(before)));
const load = createLoader();
const d = input(exported);
const current = load(d);
const fresh = snapshot(current);
same(old, fresh, 'weaver player comparison');
assert.equal(fresh.frames.length, 84);
const checked = evidence(d, current);
const accepted = inspect(checked, current, 'rad');
assert.deepEqual(Array.from(accepted), [[68400,72133,13,4]]);
inspect(checked, current, 'dire');
const leak = reject(() => inspect(checked, current, 'dire', true), 'hidden/dead badge 4 at 72100');

// The historical check deliberately uses an independent VM. The negative
// control reuses the first VM as in the original two-directory invocation.
const isolated = createLoader()(input(history, true));
assert(isolated.at(221.25).missiles.length);
assert.equal(current.run('statuses'), fresh.statuses);
const historical = isolated.run('statuses')[slot].find(r => r.kind === key && r.from === 68.1);
assert.equal(historical.end, 72.1);
assert.equal(historical.mask, 15);
inspect(evidence(d, current), current, 'rad');
const historicalInCurrentVm = load(input(history, true));
assert(historicalInCurrentVm.at(221.25).missiles.length);
assert.equal(current.run('statuses'), historicalInCurrentVm.run('statuses'));
assert.notEqual(current.run('statuses'), fresh.statuses);
same(current.at(72.1, 'rad'), fresh.frames.find(r => r.mode === 'all' && r.side === 'rad').scene, 'unchanged scene');
const crossed = evidence(d, current);
const stale = reject(() => inspect(crossed, current, 'rad'), 'hidden status source at 72100 ' + key);
assert.equal(inspect(crossed, current, 'dire').length, 0);
inspect(checked, current, 'rad');
inspect(checked, current, 'dire');

const focus = fresh.frames.filter(r => r.t === 72100 && r.mode === 'all').slice(0, 3)
  .map(({side, known, pos, state, source, marks}) => ({side, known, pos, state, source, marks}));
const result = {
  id, currentSha, historySha, slot, team:d.teams[slot], logRows, native,
  historical:[historical.from, historical.end, historical.mask], accepted,
  times, modes:['default','all'], sides, compared:fresh.frames.length, focus,
  rejected:{injectedBadge:leak, mixedInputs:stale}
};
console.log(JSON.stringify(result, null, 2));
