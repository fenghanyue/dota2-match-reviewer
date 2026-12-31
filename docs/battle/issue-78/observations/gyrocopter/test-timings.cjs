'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {tmpdir} = require('node:os');
const {createHash} = require('node:crypto');
const {summarize} = require('./timings.cjs');
const reference = require('../../../../../battle/heroes/gyrocopter/history.json');
const hash = text => createHash('sha256').update(text).digest('hex');
const samples = Object.keys(reference);
const inputs = Object.fromEntries(samples.map(id => [id, reference[id]['13d3fb0']]));
const legacy = samples.map(id => JSON.stringify({id, sha256:reference[id].e56506a6, ms:221250, missiles:1})).join('\n');
const output = samples.map(id => id + ' waves 1 hit rows 9 flak casts 7 vision ' +
  JSON.stringify([id, 'dota_test', 123, 1, 3, 4, 8, 9, 2, 5])).join('\n');

function write(root, side, round, change = {}) {
  const dir = path.join(root, side, String(round));
  fs.mkdirSync(dir, {recursive:true});
  fs.writeFileSync(path.join(root, side, 'legacy.jsonl'), legacy);
  const start = {
    side, round, inputs, env:{REPLAY_BOUNDARY_VISION:'1'},
    command:['node', 'scripts/test-battle-gyrocopter.cjs', '{replays}'],
    start:new Date(((side === 'before' ? 0 : 3) + round) * 1e3).toISOString(),
    subject:{sources:hash(side), environment:hash('machine'), affinity:'2'},
    ...change
  };
  const row = {...start, elapsedNs:round * 1e9, status:0, userSeconds:round,
    systemSeconds:0.125, stdout:hash(output), stderr:hash('')};
  fs.writeFileSync(path.join(dir, 'real.log'), output);
  fs.writeFileSync(path.join(dir, 'real.err'), '');
  fs.writeFileSync(path.join(dir, 'started.json'), JSON.stringify(start));
  for (const name of ['ok.json','finished.json']) fs.writeFileSync(path.join(dir, name), JSON.stringify(row));
}

const root = fs.mkdtempSync(path.join(tmpdir(), 'gyro-history-'));
try {
  for (const side of ['before','current']) for (const round of [1,2,3]) write(root, side, round);
  const {results} = summarize(root);
  assert.equal(results.before.medianWallSeconds, 2);
  assert.equal(results.current.medianCpuSeconds, 2.125);
  const {subject, start} = results.current.runs[0];
  for (const change of [
    {env:{}}, {command:[]}, {round:1}, {start}, {inputs:{}},
    {subject:{...subject, sources:hash('changed')}},
    {subject:{...subject, environment:hash('another machine')}}
  ]) {
    write(root, 'current', 2, change);
    assert.throws(() => summarize(root), assert.AssertionError);
  }
  for (const file of ['real.log', 'real.err']) {
    write(root, 'current', 2);
    fs.appendFileSync(path.join(root,'current','2',file), 'changed');
    assert.throws(() => summarize(root), assert.AssertionError);
  }
  console.log('PASS Gyrocopter trial pairing, medians and nine corrupted measurements');
} finally {
  fs.rmSync(root, {recursive:true});
}
