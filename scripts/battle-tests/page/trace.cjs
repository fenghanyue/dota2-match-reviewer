// Observe the actual map painter after seek(). The source-specific expectations
// run in Node with the same strict assertions used in the deterministic player.
'use strict';
const assert = require('node:assert/strict');

function requests({key, layer, probe}) {
  if (probe.steps) return {key, layer, slot:probe.slot, steps:probe.steps};
  const times = probe.views.map(([ms]) => ms);
  const steps = [[probe.at, 'all']];
  for (const ms of [...times, ...times.slice().reverse()]) {
    for (const side of ['all', 'rad', 'dire']) steps.push([ms, side]);
  }
  return {key, layer, slot:probe.slot, steps};
}

// Executed in Chromium by Playwright. Keep expected counts and field values
// outside the page. Preserve primitive values including missing, NaN, and -0.
function observe({key, layer, slot, steps}) {
  const serial = record => Object.fromEntries(Object.entries(record).filter(([, value]) =>
    value === null || ['boolean', 'string', 'number'].includes(typeof value) ||
    (Array.isArray(value) && value.every(Number.isFinite))));
  stop();
  for (const scope of ['global', 'state', 'skill', 'item']) BattleIndex.select(battle.p, scope, 'all');
  battle.p.layers.attacks = true;
  selectHero(layer === 'innates' ? slot : null);
  setZoom(1);
  const original = mapUI.draw;
  const reads = [];
  let observing = false, painted;
  try {
    mapUI.draw = function (...args) {
      const returned = original.apply(this, args);
      if (observing) {
        if (painted) throw Error('duplicate map draw');
        const [scene, , , width, height, , , time] = args;
        if (!(width > 0 && height > 0)) throw Error('empty map');
        painted = {scene, time, side:view};
      }
      return returned;
    };
    for (const [ms, side] of steps) {
      if (view !== side) setView(side);
      painted = undefined;
      observing = true;
      seek(ms / 1000);
      observing = false;
      if (!painted || painted.time !== ms || painted.side !== side || Math.round(seekTime * 1000) !== ms) {
        throw Error('missing or stale map draw at ' + ms + ' ' + side);
      }
      const selected = layer === 'badges' ? painted.scene.badges.get(slot) || [] :
        layer === 'innates' ? battle.innates(slot, seekTime, view) : painted.scene[layer];
      const rows = selected.map(row => {
        const copy = serial(row);
        if (layer === 'innates') copy.records = row.records.map(serial);
        return copy;
      });
      reads.push([painted.time, painted.side, rows]);
    }
    const intervals = layer === 'badges' ? statuses[slot].filter(s => s.skill === key).map(serial) : [];
    return {reads, intervals};
  } finally {
    mapUI.draw = original;
  }
}

function verify({layer, probe, check}, {reads, intervals}) {
  let i = 0;
  const rows = (t, side) => {
    const sample = reads[i++];
    assert.ok(sample, 'missing page observation');
    const [ms, observed, values] = sample;
    assert.equal(ms, Math.round(t * 1000));
    assert.equal(observed, side);
    return values;
  };
  const at = (t, side) => layer === 'badges'
    ? {badges:new Map([[probe.slot, rows(t, side)]])}
    : {[layer]:rows(t, side)};
  const innates = (slot, t, side) => {
    assert.equal(slot, probe.slot);
    return rows(t, side);
  };
  check({at, innates, statuses:{[probe.slot]:intervals}}, probe);
  assert.equal(i, reads.length, 'unexpected page observations');
  return i;
}
module.exports = {requests, observe, verify};
