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
module.exports = {beforeProjection};
