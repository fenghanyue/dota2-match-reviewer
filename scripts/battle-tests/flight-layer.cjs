// Inspect the actual flight list before a source replaces its own drawings.
// The normal, unobserved output remains the authority for the final picture.
'use strict';
const assert = require('node:assert/strict');
const observers = new WeakMap();

function current(run) {
  return run(`(read => {
    const build = emptyBattleScene;
    let flights;
    try {
      emptyBattleScene = () => {
        if (flights) throw Error('duplicate scene');
        const scene = build();
        flights = scene.flights;
        return scene;
      };
      const scene = read();
      return {flights, scene};
    } finally {
      emptyBattleScene = build;
    }
  })`);
}

// A previous checkout exposes its own overlay list. Build a separate model
// in the same VM with a single read-only observer, then restore that list.
function original(run) {
  return run(`(() => {
    let flights, model;
    const listener = {skills:[], create:()=>({at(out) {
      if (flights) throw Error('duplicate scene');
      flights = out.flights;
    }})};
    const list = BattleIndex.heroRules;
    list.unshift(listener);
    try {
      model = BattleIndex.create(data, statuses, highlights, towers, invocations?.byCast);
    } finally {
      if (list.shift() !== listener) throw Error('changed overlay order');
    }
    return (read, seconds, side) => {
      Object.assign(model.p, JSON.parse(JSON.stringify(battle.p)));
      flights = undefined;
      const scene = model.at(seconds, side);
      return {flights, scene};
    };
  })()`);
}

function beforeProjection(model, ms, side, scene) {
  const {at, run} = model;
  if (!observers.has(model)) {
    observers.set(model, run('typeof emptyBattleScene') === 'function' ? current(run) : original(run));
  }
  const read = () => at(ms / 1000, side);
  const observed = observers.get(model)(read, ms / 1000, side);
  assert.deepEqual(observed.scene, scene, 'observing the incoming flights changed the scene at ' + ms);
  assert.ok(Array.isArray(observed.flights));
  return observed.flights;
}
// Some sources consume a packet while building their index. Their final
// drawing and rejection cases are checked inside the owner. Independently
// locate the exact packet actually imported by the player, including the
// cast serial and the target lifecycle used by the original unit test.
function importedPackets(model) {
  const data = model.run('data');
  const packets = new Map();
  for (const row of data.battle.flights) {
    const id = [row[9], row[0], row[6]].join('/');
    if (!packets.has(id)) packets.set(id, []);
    packets.get(id).push(row);
  }
  return {data, packets};
}

function importedTarget(input, row, ms, scene, key, proof) {
  const {data, packets} = input;
  const rows = packets.get([row[9], row[0], row[6]].join('/'));
  assert.equal(rows?.length, 1, 'missing or ambiguous incoming packet');
  const [packet] = rows;
  assert.deepEqual(structuredClone(packet), structuredClone(row), 'wrong incoming packet');
  assert.equal(data.battle.names[packet[2]], key, 'wrong packet owner');
  assert.equal(Math.floor((packet[0] + packet[1]) / 2), ms);
  assert.ok(packet[0] <= ms && ms < packet[1]);
  assert.equal(packet[4], -1, 'expected a non-hero target');
  const incoming = {key, from:packet[0], handle:packet[9], cast:packet[6], targetHandle:packet[8]};
  assert.deepEqual(proof, {incoming});
  assert(!scene.flights.some(f => f.handle === incoming.handle && f.from === incoming.from),
    'unexpected ordinary flight alongside a source projection');
  return [incoming];
}
module.exports = {beforeProjection, importedPackets, importedTarget};
