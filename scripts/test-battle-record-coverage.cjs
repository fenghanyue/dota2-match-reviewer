'use strict';
const assert = require('node:assert/strict');
const {collect} = require('./battle-record-coverage.cjs');
const rows = [];
collect({
  names: ['a', 'b', 'c'], casts: [[5, 1, 7]], hits: [[7, 2]], links: [[1, 1, 0, 0, 0, 0, 0, 0, 1]],
  flights: [[2, 3, 0, 1, 0, 1, 0], [2, 3, -1, 1, 2, 1, 0], [2, 3, -1, 1, 0, 0, -1]],
  innates: [[100, 200, 3, 4, 5, 0, 2, 1, 0]],
  regions: [[2, 3, 0]], moves: [[3, 4, 0]], channels: [[3, 4, 0]],
  connections: [[3, 4, 0]], phases: [[0, 1, 2, 0]], replicas: [[0, 1, 2, 3, 4, 5, 6, 2]]
}, (key, field) => rows.push([key, field]));
assert.deepEqual(rows, [
  ['b', 'casts'], ['c', 'hits'], ['a', 'flights'], ['b', 'flights'], [undefined, 'flights'],
  ['b', 'links'], ['a', 'phases'], ['c', 'replicas'], ['a', 'innates'], ['b', 'regions'], ['b', 'moves'],
  ['b', 'channels'], ['b', 'connections']
]);
