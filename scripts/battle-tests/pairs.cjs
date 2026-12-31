// Directory-based comparisons must receive the exact same set on both sides.
// Keep the original argument order of each script, including reversed pairs.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {stageInputs} = require('./inputs.cjs');

function pairInputs(test, options, catalog, tmp, out) {
  assert.equal(test.stage, 'bytes');
  assert.deepEqual([...test.pair].sort(), ['baseline', 'current']);
  const missing = [], args = [];
  for (const name of test.pair) {
    const work = path.join(tmp, name);
    fs.mkdirSync(work);
    const replays = name === 'current' ? options.replays : options.baseline;
    const selection = {stage:'real', ids:test.ids, old:[], args:['{dir}']};
    const task = stageInputs(selection, {...options, replays}, catalog, work, out);
    if (task.missing.length) missing.push(...task.missing);
    else args.push(...task.args);
  }
  return {args, missing, legacyMissing:[]};
}

module.exports = {pairInputs};
