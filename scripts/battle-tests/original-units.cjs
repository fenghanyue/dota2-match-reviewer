// Supplemental proof for a 13d3fb0 unit assertion that expects a pre-overlay
// flight in the final scene. The original assertion must fail exactly as logged
// before its unchanged target, count and highlight checks can be re-evaluated.
'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {digest} = require('./inputs.cjs');
const {inventory} = require('./parts/subject.cjs');
const sourceHash = '0823807ccb77718857ddabdd0552a2e3c7add050f892de39e449c7f21727acf2';
const testHash = '8d71538c8aafec14be87c194bd2a82d0a7a8c5b6f9f1134625bd66147c73e5ee';
const script = 'scripts/test-battle-units.cjs';

function verifyCheckout(root) {
  const sources = inventory(root, true);
  assert.equal(createHash('sha256').update(JSON.stringify(sources.files)).digest('hex'), sourceHash);
  assert.equal(digest(path.join(root, script)), testHash, 'expected the original 13d3fb0 unit assertions');
}

function failure(error) {
  const match = /^AssertionError \[ERR_ASSERTION\]: (\d+) flight (\d+) at (\d+)\s+0 !== 1\s+at (?:Object\.)?checkTargets \(.*test-battle-units\.cjs:108:10\)/m.exec(error);
  if (!match) return null;
  return {id:match[1], handle:+match[2], ms:+match[3]};
}

function verifyTargets(d, model, original, checkTargets, failed) {
  const saved = JSON.stringify(model.index.p);
  try {
    assert.throws(() => original.checkTargets(d, model), error => {
      assert.deepEqual(failure(error.stack), failed);
      return true;
    }, 'expected the exact archived error');
  } finally {
    Object.assign(model.index.p, JSON.parse(saved));
  }

  const restored = new Map();
  const observed = [];
  const measured = checkTargets(d, model, (ms, flight) => {
    if (!restored.has(ms)) restored.set(ms, []);
    restored.get(ms).push(flight);
    observed.push({ms, key:flight.key, handle:flight.handle, cast:flight.cast, target:flight.targetHandle});
  });
  assert.ok(observed.some(row => row.ms === failed.ms && row.handle === failed.handle),
    'the original failure must be one of the proven replacements');
  // Only reattach a verified incoming row at its own exact query time. No
  // change to saved replay data, the original source, or its sample counts.
  const at = (seconds, side = 'all') => {
    const scene = model.at(seconds, side);
    const additions = side === 'all' && restored.get(Math.round(seconds * 1000));
    return additions ? {...scene, flights:[...scene.flights, ...additions]} : scene;
  };
  const targets = original.checkTargets(d, {...model, at});
  assert.deepEqual(targets, measured, 'independent target and lifetime totals');
  return {targets, observed};
}

async function recheck(args, checkTargets) {
  const [root, log, errorHash, file, snapshots, boots] = args;
  verifyCheckout(root);
  assert.equal(digest(log), errorHash);
  const failed = failure(fs.readFileSync(log, 'utf8'));
  assert.ok(failed, 'expected a failed flight midpoint check');
  const original = require(path.join(root, script));
  const {load} = require(path.join(root, 'scripts/test-battle.cjs'));
  const input = fs.readFileSync(file), d = JSON.parse(input);
  assert.equal(d.id, failed.id);
  const model = load(d);
  const proof = original.checkTracks(d, model);
  proof.build = d.mapBuild;
  proof.duration = d.duration;
  proof.size = input.length;
  proof.digest = createHash('sha256').update(input).digest('hex');
  const {targets, observed} = verifyTargets(d, model, original, checkTargets, failed);
  proof.targets = targets;
  proof.bears = original.checkBears(d, model);
  proof.raw = await original.compare(d, model.index, snapshots);
  proof.boots = original.checkTreads(d, model, boots);
  console.log('OBSERVED', JSON.stringify({failed, errorHash, sourceHash, testHash, observed}));
  console.log('PASS', d.id, JSON.stringify(proof));
}

module.exports = {recheck, verifyCheckout, failure, verifyTargets, script};
