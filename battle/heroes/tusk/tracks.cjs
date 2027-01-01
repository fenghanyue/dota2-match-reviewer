// A unit-targeted Snowball travels as the caster, never as a second dot.
// The raw pursuit can still outlive the movement and the target creep.
'use strict';
const assert = require('node:assert/strict');
const key = 'tusk_snowball';
const movement = 'modifier_tusk_snowball_movement';
const target = 'modifier_tusk_snowball_target';
const handle = h => Number.isInteger(h) && h > 0 && h < 16777215;
const ms = seconds => Math.round(seconds * 1000);

function traces(raw, start, end) {
  const points = [];
  let t = 0, x = 0, y = 0;
  for (let i = 0; i < raw.length; i += 3) {
    const jump = raw[i] < 0;
    t += jump ? -raw[i] - 1 : raw[i];
    x += raw[i + 1];
    y += raw[i + 2];
    points.push({t, x, y, jump});
    if (t > end) break;
  }
  function sample(time) {
    const i = points.findLastIndex(r => r.t <= time);
    if (i < 0) return null;
    const a = points[i], b = points[i + 1];
    if (!b || b.jump) return [a.x, a.y];
    const fraction = (time - a.t) / (b.t - a.t);
    return [a.x + (b.x - a.x) * fraction, a.y + (b.y - a.y) * fraction];
  }
  const first = sample(start), result = first ? [[first]] : [];
  let last = points.findLast(p => p.t <= start)?.t;
  for (const p of points) {
    if (p.t <= start || p.t > end) continue;
    if (p.jump || !result.length) result.push([]);
    result.at(-1).push([p.x, p.y]);
    last = p.t;
  }
  if (result.length && last < end) result.at(-1).push(sample(end));
  return result;
}

function verify({d, index, f, start, stop, roll, release}, scene, time, side) {
  const cast = f[6], actor = f[3], order = d.battle.casts[cast];
  const label = [d.id, 'Snowball', cast, time, side].join(' ');
  const ordinary = row => row.cast === cast || (row.handle === f[9] && row.from === f[0]);
  assert.ok(!scene.flights.some(ordinary), label + ' duplicate flight');
  assert.ok(!scene.casts.some(r => r.cast === cast), label + ' duplicate button');
  const balls = scene.snowballs.filter(r => r.cast === cast);
  const own = side === 'all' || d.teams[actor] === (side === 'rad' ? 2 : 3);
  const mask = side === 'rad' ? 5 : 10;
  const reveal = own || ((order[4] & roll[12] & mask) === mask &&
    index.known(actor, order[0], side) && index.known(actor, time, side));
  const point = index.hero(actor, time, side);
  if (time < start || time >= stop || !reveal || !point) {
    assert.equal(balls.length, 0, label + ' stale or hidden');
    return;
  }
  assert.equal(balls.length, 1, label + ' missing or repeated');
  const rolling = time >= release;
  const trail = rolling && own ? traces(d.battle.paths[actor], Math.max(release, time - 450), time) : [];
  assert.deepEqual(structuredClone(balls[0]), {
    key, actor, cast, passengers: [{target: actor, handle: f[7]}], rolling, breaking: false,
    target: null, point: Array.from(point),
    remaining: Math.max(0, 3000 - (time - (rolling ? release : start))), trails: trail
  }, label);
}

function project(d, model, f, mid, scene) {
  const b = d.battle, order = b.casts[f[6]], actor = f[3];
  if (f[5] !== 1 || !order || f[4] !== -1 || !Number.isInteger(actor) || actor < 0 || actor >= d.heroNames.length) return false;
  const serials = b.links.filter(r => r.length === 14 && r[3] === actor && r[8] === order[1] &&
    r[7] === order[5] && r[11] === order[6] && [r[5], r[6], r[7], r[11]].every(handle) &&
    r[10] > 0 && r[10] <= 10000);
  const rolls = serials.filter(r => b.names[r[2]] === movement && r[1] === actor && r[6] === r[7] &&
    Math.abs(r[0] - order[0]) <= 150);
  if (!rolls.length) return false;
  assert.equal(rolls.length, 1);
  const [roll] = rolls;
  assert.equal(b.names[order[1]], key);
  assert.equal(b.names[f[2]], key);
  assert.equal(order[2], actor);
  assert.equal(order[3], -1);
  assert.equal(order[5], f[7]);
  assert.equal(order[6], f[16]);
  assert.equal(roll[13], f[0]);
  assert.equal(mid, Math.floor((f[0] + f[1]) / 2));

  const attached = serials.filter(r => r[13] === f[6]);
  const victims = attached.filter(r => b.names[r[2]] === target && r[1] === -1);
  assert.equal(victims.length, 1, 'one unit target modifier');
  assert.equal(victims[0][6], f[8], 'unit target and pursuit must agree');
  // The command and actual target are distinct handles in this one packet.
  // The target serial and the projectile both name the second creep.
  if (String(d.id) === '9168899930' && f[6] === 1906) {
    assert.deepEqual([order[0], order[7], f[8], f[9]], [1751900, 13469238, 278745, 1073753551]);
  } else assert.equal(order[7], f[8]);
  assert.ok(!attached.some(r => b.names[r[2]] === movement + '_friendly'), 'unit probe expects a solo roll');
  const states = model.run('statuses')[actor].filter(s => s.kind === movement && s.skill === key &&
    s.actor === d.heroNames[actor] && Math.abs(ms(s.from) - roll[0]) <= 70);
  assert.ok(states.length <= 1);
  const [state] = states;
  const start = Math.max(order[0], state ? ms(state.from) : roll[0]);
  const end = roll[9] === -1 ? Math.min(ms(d.duration) + 1, roll[0] + roll[10]) : roll[9];
  const logged = ms(state?.removed);
  const stop = Math.abs(logged - end) <= 70 ? logged : end;
  // The button and projectile can land in neighboring packets. The
  // countdown switches on the button, or on the launch when it is absent.
  const launches = b.casts.filter(c => b.names[c[1]] === 'tusk_launch_snowball' &&
    c[5] === f[7] && c[0] >= start && c[0] <= stop);
  assert.ok(launches.length <= 1);
  const release = launches.length ? launches[0][0] : f[0];
  assert.ok(start < stop && start <= f[0] && f[0] <= stop);
  assert.ok(start <= release && release <= stop);
  if (String(d.id) === '9166999913' && f[6] === 3230) {
    assert.deepEqual([order[0], f[0], f[1], release], [2183400, 2183533, 2183700, 2183533]);
  }
  const facts = {d, index: model.index, f, start, stop, roll, release};
  verify(facts, scene, mid, 'all');

  // Check the actual replacement even when it has broken up by midflight.
  const witness = Math.min(release, stop - 1);
  const launch = model.at(witness / 1000, 'all');
  verify(facts, launch, witness, 'all');
  const sample = launch.snowballs.find(row => row.cast === f[6]);
  assert.ok(sample);
  const reject = (balls, flights = launch.flights) => assert.throws(() =>
    verify(facts, {...launch, snowballs: balls, flights}, witness, 'all'), assert.AssertionError);
  reject([]);
  reject([sample, sample]);
  reject([{...sample, target: actor}]);
  reject([{...sample, remaining: sample.remaining - 1}]);
  reject([{...sample, rolling: !sample.rolling}]);
  reject([], [...launch.flights, sample]);
  reject([sample], [...launch.flights, {cast: f[6], handle: f[9], from: f[0]}]);
  const times = new Set([start - 1, start, f[0] - 1, f[0], release - 1, release, mid, stop - 1, stop, f[1] - 1, f[1]]);
  for (const time of [...times].sort((a, b) => b - a)) {
    for (const side of ['dire', 'rad', 'all']) {
      verify(facts, model.at(time / 1000, side), time, side);
    }
  }
  return {incoming: {key, from: f[0], handle: f[9], cast: f[6], targetHandle: f[8]}};
}
module.exports = {key, project};
