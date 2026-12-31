'use strict';
const assert = require('node:assert/strict');
const {read, table} = require('./report.cjs');
const reference = require('../../../../../battle/heroes/gyrocopter/history.json');
const legacy = [], real = [];
for (const [id, row] of Object.entries(reference)) {
  legacy.push(JSON.stringify({id, sha256:row.e56506a6, ms:221250, missiles:1}));
  const vision = [id, 'dota_test', 123, 10, 8, 9, 0, 7, 6, 1];
  real.push(id + ' waves 7 hit rows 18 flak casts 8 vision ' + JSON.stringify(vision));
}
const a = read(legacy, real);
assert.equal(table(a, read(legacy, real)).trimEnd().split('\n').length, 8);
const changed = (values, from, to) => [values[0].replace(from, to), ...values.slice(1)];
for (const bad of [
  legacy.slice(1), [...legacy, legacy[0]], [...legacy].reverse(),
  changed(legacy, '221250', '221249'), changed(legacy, '"missiles":1', '"missiles":0'),
  changed(legacy, 'sha256":"', 'sha256":"x')
]) assert.throws(() => read(bad, real), assert.AssertionError);
for (const bad of [
  real.slice(1), [...real, real[0]], [...real].reverse(),
  changed(real, '123', '0'), changed(real, 'waves 7', 'waves 0'),
  changed(real, 'flak casts 8', 'flak casts 0')
]) assert.throws(() => read(legacy, bad), assert.AssertionError);
assert.throws(() => table(a, read(legacy, changed(real, '123', '122'))), assert.AssertionError);
console.log('PASS Gyrocopter 7 paired rows and 13 broken reports');
