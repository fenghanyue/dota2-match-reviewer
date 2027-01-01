// Splinter Blast replaces its first projectile with a burst. Only shards
// aimed at heroes become individual icons. Preserve the native creep target
// for the separate unit-lifetime check even when the burst has already faded.
'use strict';
const assert = require('node:assert/strict');
const key = 'winter_wyvern_splinter_blast';
const validHandle = h => Number.isInteger(h) && h > 0 && h < 16777215;
const world = v => Number.isFinite(v) && v > 0 && v < 32768;
const inside = (r, ms) => r[0] <= ms && ms < r[1];

// Decode the original delta samples independently of the player. A negative
// elapsed value breaks interpolation across that segment.
function sample(raw, ms) {
  let t = 0,
    x = 0,
    y = 0,
    last;
  for (let i = 0; i < raw.length; i += 3) {
    const dt = raw[i];
    t += dt < 0 ? -dt - 1 : dt;
    x += raw[i + 1];
    y += raw[i + 2];
    if (t > ms) {
      if (!last) return null;
      if (dt < 0) return last.slice(1);
      const alpha = (ms - last[0]) / (t - last[0]);
      return [last[1] + (x - last[1]) * alpha, last[2] + (y - last[2]) * alpha];
    }
    last = [t, x, y];
  }
  return last?.slice(1) ?? null;
}

function flight(row, ms, end, shard, point) {
  const from = row[0];
  const position = at => {
    const scale = (at - from) / (end - from);
    const p = sample(row[13], from + scale * (row[1] - from));
    if (!point || !p) return p;
    const last = sample(row[13], row[1]);
    return last ? p.map((v, i) => v + (point[i] - last[i]) * scale) : p;
  };
  const head = position(ms),
    tail = position(Math.max(from, ms - 150));
  if (!head || !tail) return null;
  return {
    key,
    actor: row[3],
    target: row[4],
    from,
    origin: row.slice(10, 12),
    head,
    tail,
    cast: row[6],
    handle: row[9],
    targetHandle: row[4] < 0 ? row[8] : 0,
    shard,
    attack: false
  };
}

function incoming(f) {
  return {incoming: {key, from: f[0], handle: f[9], cast: f[6], targetHandle: f[8]}};
}

function group(d, f) {
  const b = d.battle,
    c = b.casts[f[6]];
  assert.ok(c);
  assert.equal(c[1], f[2]);
  assert.equal(c[2], f[3]);
  const rows = b.flights.filter(r => r[6] === f[6] && r[2] === f[2] && r[5] === 1);
  const main = rows.filter(
    r =>
      r[7] === c[5] &&
      r[16] === c[6] &&
      Math.abs(r[0] - c[0]) <= 100 &&
      (!c[7] || c[7] === r[8] || (c[3] === -1 && r[4] === -1))
  );
  assert.equal(main.length, 1, 'one native Splinter Blast origin');
  const [ball] = main;
  assert.ok(validHandle(ball[7]) && validHandle(ball[16]));
  const parts = rows.filter(r => r !== ball);
  for (const r of rows) {
    assert.equal(r[3], c[2]);
    assert.ok(world(r[10]) && world(r[11]) && validHandle(r[8]));
  }
  if (!parts.length) return {ball};
  const start = parts[0][0],
    point = parts[0].slice(10, 12);
  assert.ok(start >= ball[0] && start - ball[0] <= 1800);
  assert.equal(new Set(rows.map(r => r[9])).size, rows.length);
  const children = [];
  for (const r of parts) {
    assert.deepEqual([r[0], r[7], r[10], r[11], r[16]], [start, 0, ...point, 0]);
    assert.notEqual(r[8], ball[8]);
    if (r[4] < 0) continue;
    assert.ok(r[4] < d.heroNames.length);
    const hit = b.hits.find(
      h =>
        h[0] >= start &&
        Math.abs(h[0] - r[1]) <= 200 &&
        h[1] === r[2] &&
        h[2] === r[3] &&
        h[3] === r[4] &&
        h[2] !== h[3] &&
        h[8] === r[8] &&
        h[9] > 0 &&
        !(h[12] & 160)
    );
    const end = hit && r[15] !== 2 && r[15] !== 3 ? hit[0] : r[1];
    children.push({r, end});
  }
  const radius = ball[17] >= 500 && ball[17] <= 2000 ? ball[17] : 500;
  return {ball, c, start, point, radius, children, rows};
}

function verify(scene, {ball, c, start, point, radius, children, rows}, ms) {
  const cast = ball[6],
    active = ms >= c[0],
    after = ms >= start;
  const expected =
    active && after && ms < start + 300
      ? [{key, actor: c[2], cast, handle: ball[9], point, phase: (ms - start) / 300, radius}]
      : [];
  const rings = scene.iceRings.filter(r => r.cast === cast || r.handle === ball[9]);
  assert.deepEqual(structuredClone(rings), expected, 'Splinter Blast ring at ' + ms);
  const want = [];
  if (active && !after && ms >= ball[0]) want.push(flight(ball, ms, start, false, point));
  if (active && after) for (const {r, end} of children) if (ms < end) want.push(flight(r, ms, end, true));
  const shown = scene.flights.filter(
    r => r.cast === cast || rows.some(raw => r.handle === raw[9] && r.from === raw[0])
  );
  assert.deepEqual(structuredClone(shown), want.filter(Boolean), 'Splinter Blast flights at ' + ms);
}

// These source-less records coincide with a real cast but have no cast ID.
// Never infer their owner by time or proximity. The adjacent real ball still
// has its own native path and its original end time.
function anonymous(d, model, f, mid, scene) {
  assert.equal(d.id, '9167599490');
  const rows = d.battle.flights.filter(r => r[2] === 118 && r[6] === -1 && r[0] === 1220600);
  assert.deepEqual(rows, [
    [1220600,1220667,118,-1,-1,1,-1,0,10750458,1073750580,22649,11334,1000,[-1220601,22649,11334,-34,-23,23,34,-7,6],0,1,0],
    [1220600,1220667,118,-1,-1,1,-1,0,11290139,1073750582,22649,11334,1000,[-1220601,22649,11334,-34,-17,-28,34,-10,-16],0,1,0],
    [1220600,1220800,118,-1,-1,1,-1,0,12289971,1073750583,22649,11334,1000,[-1220601,22649,11334,-34,-6,-32,134,-25,-132,33,-3,-17],0,1,0],
    [1220600,1220833,118,-1,-1,1,-1,0,16484786,1073750584,22649,11334,1000,[-1220601,22649,11334,-34,-16,-28,134,-68,-116,33,-17,-29,33,-5,-9],0,1,0],
    [1220600,1220967,118,-1,1,1,-1,0,4015444,1073750581,22649,11334,1000,[-1220601,22649,11334,-34,-32,7,134,-131,28,133,-130,28,33,-32,6,34,-27,6],0,1,0]
  ]);
  assert.ok(rows.includes(f));
  const balls = d.battle.flights.filter(r => r[6] === 1579);
  assert.equal(balls.length, 1);
  const ball = balls[0];
  assert.deepEqual(ball, [1220533,1220700,118,5,3,1,1579,1197556,13813165,1073750579,22501,11230,1200,[-1220534,22501,11230,134,133,89,33,20,14],15,1,1459702,500]);
  function check(s, ms, side) {
    assert.equal(s.iceRings.filter(q => q.key === key).length, 0);
    for (const q of s.flights) {
      assert.ok(!rows.some(r => r[9] === q.handle || (q.key === key && r[8] === q.targetHandle)));
      if (q.key === key) assert.equal(q.handle, ball[9]);
    }
    if (side === 'all')
      assert.deepEqual(
        structuredClone(s.flights.filter(r => r.key === key)),
        inside(ball, ms) ? [flight(ball, ms, ball[1], false, null)] : []
      );
  }
  check(scene, mid, 'all');
  for (const ms of [f[1], f[1] - 1, 1220700, 1220699, 1220600, 1220599, mid]) {
    for (const side of ['rad', 'dire', 'all']) check(model.at(ms / 1000, side), ms, side);
  }
  return incoming(f);
}

function project(d, model, f, mid, scene) {
  if (f[5] !== 1 || f[4] !== -1) return false;
  assert.equal(d.battle.names[f[2]], key);
  assert.equal(mid, Math.floor((f[0] + f[1]) / 2));
  assert.ok(inside(f, mid) && validHandle(f[8]));
  assert.ok(d.battle.flights.includes(f));
  assert.ok(d.creeps.tracks.some(u => u[0] === f[8] && u[5] <= f[0] && f[0] < u[4]));
  assert.equal(model.index.p.layers.flights, true);
  assert.equal(model.index.p.layers.areas, true);
  if (f[6] === -1) return anonymous(d, model, f, mid, scene);
  const groupData = group(d, f);
  const {ball, c, start, rows} = groupData;
  if (f === ball && (start === undefined || mid < start)) return false;
  assert.ok(rows.includes(f));
  assert.ok(mid >= start && mid >= c[0]);
  verify(scene, groupData, mid);
  const first = Math.max(c[0], start);
  for (const ms of new Set([f[1], f[1] - 1, start + 300, start + 299, first, first - 1, start, start - 1, mid]))
    verify(model.at(ms / 1000), groupData, ms);
  return incoming(f);
}
// A live creep, a hero and an expired creep share one burst. The hero
// shard stays visible beyond the ring, while the two creep paths never do.
function fixture(load) {
  const d = {
    id: '9533333333',
    duration: 4,
    mapBuild: 'dota_v7055',
    heroNames: ['winter_wyvern', 'tiny'],
    teams: [2, 3],
    events: [],
    frames: [0, 1200, 1600, 2400].map(ms => [
      ms / 10,
      ms / 1000,
      [12000, 12600].map(x => [x, 13000, 300, 300, 30, 30, 6, 15, [], []])
    ]),
    creeps: {
      version: 1,
      names: ['lane'],
      tracks: [
        [44, 0, 0, 3, 4000, 0, 12500, 13000, 100],
        [33, 0, 0, 3, 4000, 0, 12400, 13000, 100],
        [45, 0, 0, 3, 1499, 0, 13200, 13000, 100]
      ]
    },
    battle: {
      version: 1,
      names: [key],
      life: [
        [0, 1],
        [0, 1]
      ],
      paths: [[], []],
      regions: [],
      moves: [],
      channels: [],
      globals: [],
      hits: [],
      links: [],
      casts: [[1000, 0, 0, -1, 15, 11, 56, 44, 1, 1, 0, 6, -1, 12000, 13000, 0, 3, 12500, 13000, 1000]],
      flights: [
        [
          1000,
          1600,
          0,
          0,
          -1,
          1,
          0,
          11,
          44,
          30,
          12000,
          13000,
          1200,
          [-1001, 12000, 13000, 600, 510, 0],
          15,
          1,
          56,
          675
        ],
        [1200, 1400, 0, 0, -1, 1, 0, 0, 33, 31, 12500, 13000, 1000, [-1201, 12500, 13000, 200, -100, 0], 15, 1, 0, 675],
        [1200, 1600, 0, 0, 1, 1, 0, 0, 22, 32, 12500, 13000, 1000, [-1201, 12500, 13000, 400, 100, 0], 15, 1, 0, 675],
        [1200, 2000, 0, 0, -1, 1, 0, 0, 45, 33, 12500, 13000, 1000, [-1201, 12500, 13000, 800, 700, 0], 15, 1, 0, 675]
      ]
    }
  };
  const m = load(d),
    p = m.index.p;
  for (const g of ['skill', 'item']) m.run('BattleIndex').select(p, g, 'all');
  p.layers.attacks = true;
  const [ball, part, , late] = d.battle.flights;
  const probe = (f, ms) => project(d, m, f, ms, m.at(ms / 1000)).incoming;
  for (const f of [ball, part, late]) {
    const t = (f[0] + f[1]) / 2;
    const row = probe(f, t),
      expected = {key, from: f[0], cast: 0, handle: f[9], targetHandle: f[8]};
    assert.deepEqual(row, expected);
    assert.deepEqual(
      Array.from(
        m.index.unitsAt(t, [row]).filter(u => u.targeted),
        u => u.handle
      ),
      f === late ? [] : [f[8]]
    );
  }
  for (const ms of [1199, 1200, 1499, 1500, 1599, 1600, 1300, 1199, 1300]) {
    for (const side of ['all', 'rad', 'dire']) {
      const scene = m.at(ms / 1000, side),
        allow = side !== 'dire';
      assert.equal(scene.iceRings.length, Number(allow && ms >= 1200 && ms < 1500));
      assert.deepEqual(
        Array.from(scene.flights, q => q.handle),
        allow && ms < 1600 ? [ms < 1200 ? 30 : 32] : []
      );
    }
  }
  const original = m.at(1.3);
  const expectFailure = mutate => {
    const scene = structuredClone(original);
    mutate(scene);
    assert.throws(() => project(d, m, part, 1300, scene), assert.AssertionError);
  };
  expectFailure(s => s.iceRings.pop());
  expectFailure(s => s.iceRings.push(s.iceRings[0]));
  expectFailure(s => s.iceRings[0].point[0]++);
  expectFailure(s => (s.iceRings[0].phase = 0));
  expectFailure(s => (s.iceRings[0].handle = part[9]));
  expectFailure(s => (s.iceRings[0].radius = 500));
  expectFailure(s => (s.flights[0].target = 0));
  expectFailure(s => s.flights[0].tail[1]++);
  expectFailure(s => s.flights[0].head[0]++);
  expectFailure(s => s.flights.push(incoming(part).incoming));
  expectFailure(s => s.flights.pop());
  expectFailure(s => s.flights.push(s.flights[0]));
  assert.throws(() => project(d, m, part, 1299, original), assert.AssertionError);
  for (const layer of ['areas', 'flights']) {
    p.layers[layer] = false;
    try {
      const scene = m.at(1.3);
      assert.equal(scene.iceRings.length, 0);
      assert.equal(scene.flights.length, Number(layer === 'areas'));
      assert.throws(() => project(d, m, part, 1300, scene), assert.AssertionError);
    } finally {
      p.layers[layer] = true;
    }
  }
  p.layers.lanes = false;
  assert.equal(m.at(1.3, 'rad').iceRings.length, 0);
  assert.equal(m.at(1.3, 'all').iceRings.length, 1);
  p.layers.lanes = true;
  assert.deepEqual(probe(part, 1300), incoming(part).incoming);

  // If the midpoint is still on the approach, keep the original check.
  const ordinary = structuredClone(d);
  const main = ordinary.battle.flights[0];
  main[1] = 1300;
  main[13][3] = 300;
  const live = load(ordinary);
  live.run('BattleIndex').select(live.index.p, 'skill', 'all');
  const approach = live.at(1.15);
  assert.equal(project(ordinary, live, main, 1150, approach), false);
  assert.deepEqual(
    Array.from(approach.flights, r => [r.handle, r.targetHandle]),
    [[30, 44]]
  );
  assert.equal(approach.iceRings.length, 0);
}
module.exports = {key, project, fixture};
