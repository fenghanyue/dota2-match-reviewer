// Reconcile the two diagnostic logs and optionally replay their exact JSON inputs.
'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const {byReplay, checkTrace} = require('../../../scripts/battle-tests/trace.cjs');
const {requests} = require('../../../scripts/battle-tests/page/trace.cjs');
const {load} = require('../../../scripts/battle-tests/player.cjs');

function parse(output) {
  const passed = new Map(), failed = new Set(), totals = [];
  let probes = 0;
  for (const line of output.split('\n')) {
    if (!line || /^\s+at |^(real|user|sys)\s/.test(line)) continue;
    const [status, id, count, hash, memory, ...rest] = line.split(' ');
    if (status === 'TOTAL') {
      totals.push([Number(id), Number(count), Number(hash)]);
      continue;
    }
    assert.match(id, /^\d{10}$/);
    assert(!passed.has(id) && !failed.has(id), 'duplicate ' + id);
    if (status === 'FAIL') {
      failed.add(id);
      continue;
    }
    assert.equal(status, 'PASS');
    assert.match(hash, /^[a-f0-9]{64}$/);
    assert.match(count, /^[1-9]\d*$/);
    assert.match(memory, /^[1-9]\d*$/);
    assert.deepEqual(rest, []);
    passed.set(id, {count:Number(count), hash});
    probes += Number(count);
  }
  assert.deepEqual(totals, [[passed.size + failed.size, probes, failed.size]]);
  return {passed, failed};
}

function reconcile(first, second, registry, supplement) {
  assert.equal(second.failed.size, 0);
  for (const id of first.failed) assert(second.passed.has(id), 'missing recheck ' + id);
  for (const [id, row] of second.passed) {
    if (first.passed.has(id)) assert.deepEqual(row, first.passed.get(id));
    else assert(first.failed.has(id), 'unexpected recheck ' + id);
  }
  const rows = new Map([...first.passed, ...second.passed]);
  if (supplement) {
    assert.equal(supplement.failed.size, 0);
    for (const [id, row] of supplement.passed) {
      assert(!rows.has(id), 'supplement replacing an earlier check ' + id);
      rows.set(id, row);
    }
  }
  assert.deepEqual(new Set(rows.keys()), new Set(registry.keys()));
  for (const [id, tests] of registry) assert.equal(tests.length, rows.get(id).count, id);
  return rows;
}

async function run(args) {
  const {values} = parseArgs({args, options:{
    replays:{type:'string'}, id:{type:'string', multiple:true}
  }});
  const registry = byReplay([]);
  const read = name => fs.readFileSync(path.join(__dirname, 'results/trace-preflight-' + name + '.txt'), 'utf8');
  const first = parse(read('first')), second = parse(read('recheck'));
  const supplement = parse(read('courier'));
  assert.deepEqual([...supplement.passed.keys()], ['9168562300']);
  const rows = reconcile(first, second, registry, supplement);
  const ids = values.id || [...registry.keys()].sort();
  assert.equal(new Set(ids).size, ids.length);
  assert(ids.length && ids.every(id => rows.has(id)), 'unknown recording');

  const tests = ids.flatMap(id => registry.get(id));
  const layers = {};
  let requestsOnPage = 0;
  for (const test of tests) {
    layers[test.layer] = (layers[test.layer] || 0) + 1;
    requestsOnPage += requests(test).steps.length;
  }
  console.log(JSON.stringify({
    matches:ids.length, sources:new Set(tests.map(t => t.id)).size,
    keys:new Set(tests.map(t => t.key)).size, probes:tests.length, layers, requestsOnPage
  }));
  if (!values.replays) return;
  for (const id of ids) {
    const bytes = fs.readFileSync(path.join(values.replays, id + '.json'));
    const hash = createHash('sha256').update(bytes).digest('hex');
    assert.equal(hash, rows.get(id).hash, 'unexpected input ' + id);
    const data = JSON.parse(bytes);
    assert.equal(String(data.id), id);
    const count = checkTrace(data, load(data));
    assert.equal(count, rows.get(id).count);
    console.log('PASS', id, count, hash);
    await new Promise(resolve => setImmediate(resolve));
    global.gc?.();
  }
}
if (require.main === module) run(process.argv.slice(2)).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
module.exports = {parse, reconcile};
