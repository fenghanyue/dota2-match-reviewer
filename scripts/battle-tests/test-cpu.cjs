'use strict';
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const {meter, readChildren, delta} = require('./cpu.cjs');

function parsed() {
  const stat = '12 (name )\n with (parens)) R 4 5 6 7 8 9 10 11 12 13 14 15 21 34 18';
  assert.deepEqual(readChildren(stat), [21, 34]);
  assert.equal(readChildren('12 (bad) S 1'), null);
  assert.equal(readChildren(stat.replace(' 21 ', ' -3 ')), null);
  assert.equal(readChildren('broken'), null);
  const self = {user:250000, system:62500};
  assert.deepEqual(delta([76, 45], [101, 95], 100, self), {
    complete:true, ticksPerSecond:100, runnerUserUs:250000, runnerSystemUs:62500,
    childUserTicks:25, childSystemTicks:50, userSeconds:0.5, systemSeconds:0.5625, seconds:1.0625
  });
  for (const row of [delta(null, null, null, self), delta([90, 1], [89, 1], 100, self)]) {
    assert.equal(row.complete, false);
    assert.equal(row.seconds, null);
    assert.equal(row.childUserTicks, null);
    assert.equal(row.runnerUserUs, self.user);
  }
}

function runChild(source) {
  const child = spawnSync(process.execPath, ['-e', source], {encoding: 'utf8'});
  assert.equal(child.status, 0, child.stderr);
  return JSON.parse(child.stdout);
}

function hierarchy() {
  const clock = meter();
  // The child and its own child each burn independently measured CPU time.
  // The grandchild burns longer than its parent to expose a missing level.
  const leaf = 'while(process.cpuUsage().user < 160000){}; console.log(JSON.stringify(process.cpuUsage()))';
  const stop = clock();
  const usage = runChild(`
    const {spawnSync}=require('node:child_process'), assert=require('node:assert/strict');
    const nested = (${runChild.toString()})(${JSON.stringify(leaf)});
    while(process.cpuUsage().user < 60000) {}
    console.log(JSON.stringify([process.cpuUsage(), nested]));
  `);
  const measured = stop();
  if (!measured.complete) {
    assert.equal(measured.seconds, null);
    console.log('No Linux process accounting available. Child and total CPU are recorded as null.');
    return;
  }
  for (const [key, ticks] of [['user', 'childUserTicks'], ['system', 'childSystemTicks']]) {
    const microseconds = usage.reduce((sum, row) => sum + row[key], 0);
    assert.ok(measured[ticks] >= Math.floor(microseconds * measured.ticksPerSecond / 1e6), key);
  }
  // Starting the next reading after both waits must not re-count either process.
  const idle = clock()();
  assert.equal(idle.childUserTicks, 0);
  assert.equal(idle.childSystemTicks, 0);
  console.log('PASS runner, child and grandchild user/system CPU', JSON.stringify({usage, measured}));
}

parsed();
hierarchy();
