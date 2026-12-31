// Re-evaluate archived millisecond probes through the production player.
// Each owner supplies its own inputs, filters, fields and negative cases.
'use strict';
const assert = require('node:assert/strict');
const {specialists} = require('./specialists.cjs');
const grouped = new WeakMap();

function byReplay(only) {
  const registry = specialists('trace', only);
  if (grouped.has(registry)) return grouped.get(registry);
  const replays = new Map();
  for (const [id, samples] of registry.byId) {
    for (const [sample, checks] of Object.entries(samples)) {
      assert.match(sample, /^\d{10}$/);
      if (!replays.has(sample)) replays.set(sample, []);
      for (const [key, layer, probe, check] of checks) {
        assert.equal(registry.byKey.get(key), id, 'unregistered trace ' + id + '/' + key);
        replays.get(sample).push({id, key, layer, probe, check});
      }
    }
  }
  grouped.set(registry, replays);
  return replays;
}

function checkTrace(data, {at, index, run}, only = []) {
  const checks = byReplay(only).get(String(data.id)) || [];
  if (!checks.length) return 0;
  const preferences = JSON.stringify(index.p);
  try {
    const controls = run('BattleIndex');
    for (const scope of ['global', 'state', 'skill', 'item']) controls.select(index.p, scope, 'all');
    index.p.layers.attacks = true;
    const context = {
      at, statuses: run('statuses'),
      innates: (slot, seconds, side) => index.innates(slot, seconds, side)
    };
    for (const {id, key, layer, probe, check} of checks) {
      try {
        check(context, probe);
      } catch (error) {
        throw Error([data.id, id, key, layer, error.message].join(' '), {cause: error});
      }
    }
  } finally {
    Object.assign(index.p, JSON.parse(preferences));
  }
  return checks.length;
}

// Compare across VM realms without turning missing fields or invalid numbers
// into null, or ignoring differences in the length/order of arrays.
function fields(record, expected) {
  const result = {};
  for (const key of Object.keys(expected)) {
    assert.ok(Object.hasOwn(record, key), 'missing ' + key);
    result[key] = structuredClone(record[key]);
  }
  return result;
}

function sources(...layers) {
  const samples = {};
  for (const layer of layers) {
    for (const [sample, rows] of Object.entries(layer)) (samples[sample] ??= []).push(...rows);
  }
  return samples;
}
module.exports = {checkTrace, fields, byReplay, sources};
