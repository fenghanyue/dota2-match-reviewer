// Compare the complete accumulators before merging. Totals alone could hide
// two changes of opposite sign or an example attached to the wrong match.
'use strict';
const fs = require('node:fs');
const {isDeepStrictEqual} = require('node:util');
const assert = require('node:assert/strict');
const {tables} = require('../parts/subject.cjs');
const {read} = require('../parts/store.cjs');

const fields = ['rows', 'earliest', 'evidence', ...tables.filter(k => k !== 'definitions')].sort();

function compare({id, group, hash, left, right}) {
  const [a, b] = [left, right].map(({path, source}) => {
    const key = {schema:1, id, group, full:group === 'samples', source, boundary:true, export:hash};
    const checkpoint = read(path, key);
    assert.ok(checkpoint, 'missing checkpoint for ' + id);
    assert.deepEqual(Object.keys(checkpoint.data).sort(), fields, 'missing accumulator for ' + id);
    return checkpoint;
  });
  return {id, left:a.raw.checksum, right:b.raw.checksum,
    differences:fields.filter(name => !isDeepStrictEqual(a.data[name], b.data[name]))};
}

function run(pairs) {
  assert.equal(pairs.length, new Set(pairs.map(p => p.id)).size, 'duplicate match');
  return {fields, matches:pairs.map(compare)};
}

if (require.main === module) {
  const report = run(JSON.parse(fs.readFileSync(0, 'utf8')));
  process.stdout.write(JSON.stringify(report));
  if (report.matches.some(r => r.differences.length)) process.exitCode = 1;
}
module.exports = {run, fields};
