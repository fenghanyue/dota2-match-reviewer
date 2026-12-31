// Exercise projection observation without game mechanics or a downloaded replay.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const {beforeProjection} = require('./flight-layer.cjs');
const {failure, verifyTargets, script} = require('./original-units.cjs');
const {supplement} = require('../recheck-unit-projections.cjs');

function layers() {
  const context = vm.createContext({});
  const run = code => vm.runInContext(code, context);
  const build = run('function emptyBattleScene(){return {flights:[]}}; emptyBattleScene');
  const at = run(`(seconds => {
    const out = emptyBattleScene();
    out.flights.push({handle:seconds});
    if (seconds < 0) throw Error('bad time');
    out.flights = [];
    return out;
  })`);
  const model = {at, run};
  assert.deepEqual(structuredClone(beforeProjection(model, 1234, 'all', at(1.234))), [{handle:1.234}]);
  assert.equal(run('emptyBattleScene'), build);
  assert.throws(() => beforeProjection(model, -1000, 'all', {}), /bad time/);
  assert.equal(run('emptyBattleScene'), build);
  assert.throws(() => beforeProjection(model, 2000, 'all', {...at(2), extra:0}), /changed the scene/);
  assert.equal(run('emptyBattleScene'), build);
}

const message = 'AssertionError [ERR_ASSERTION]: 1234567890 flight 42 at 10\n\n0 !== 1\n\n' +
  '    at checkTargets (/base/scripts/test-battle-units.cjs:108:10)\n';
const failed = {id:'1234567890', ms:10, handle:42};
function archive() {
  assert.deepEqual(failure(message), failed);
  for (const edit of [message.replace('0 !== 1', '2 !== 1'), message.replace('108:', '109:'), '']) {
    assert.equal(failure(edit), null);
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'projection-'));
  try {
    const test = {key:'raw-test-battle-units-' + failed.id, ids:[failed.id], script, stage:'raw',
      streams:['units', 'treads'], args:['{file}', '{units}', '{treads}'], mapOutput:'proof'};
    const row = {...test, status:'failed', command:['node', '--expose-gc', '/base/' + script], code:1};
    fs.mkdirSync(path.join(tmp, test.key));
    const log = path.join(tmp, test.key, 'stderr.log');
    fs.writeFileSync(log, message);
    const job = supplement(test, row, tmp, '/base');
    assert.deepEqual(job.original, failed);
    assert.deepEqual(job.args.slice(4), test.args);
    for (const status of ['passed', 'missing']) assert.equal(supplement(test, {...row, status}, tmp, '/base'), undefined);
    assert.throws(() => supplement(test, {...row, ids:['other']}, tmp, '/base'));
    fs.writeFileSync(log, 'different failure');
    assert.equal(supplement(test, row, tmp, '/base'), undefined);
  } finally {
    fs.rmSync(tmp, {recursive:true, force:true});
  }
}

function unchangedChecks() {
  const original = {
    checkTargets(data, model) {
      const rows = model.at(0.01).flights;
      if (!rows.length) throw Object.assign(Error('missing'), {stack:message});
      assert.deepEqual(rows, [{handle:42}]);
      assert.deepEqual(model.at(0.009).flights, []);
      return {count:1};
    }
  };
  const model = {at:() => ({flights:[]}), index:{p:{}}};
  const check = (data, m, report) => {
    report(10, {handle:42});
    return {count:1};
  };
  assert.equal(verifyTargets({}, model, original, check, failed).targets.count, 1);
  assert.throws(() => verifyTargets({}, model, original, () => ({}), failed), /proven replacements/);
  assert.throws(() => verifyTargets({}, model, original, (...args) => {
    check(...args);
    return {count:0};
  }, failed), /independent target/);
  assert.throws(() => verifyTargets({}, model, original, check, {...failed, ms:12}));
  assert.throws(() => verifyTargets({}, model, {checkTargets:() => ({})}, check, failed), /archived error/);
}

layers();
archive();
unchangedChecks();
console.log('PASS immutable scene observer, archived failure, exact incoming row and unchanged comparisons');
