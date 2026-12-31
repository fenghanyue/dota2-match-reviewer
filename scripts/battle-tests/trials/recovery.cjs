// Unsealed measurements are never imported or counted. Move the whole
// interrupted batch and its claims to an audit directory before scheduling
// its numbers again. Sealed batches, including failures, stay immutable.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {read, write} = require('./identity.cjs');

function own(dir, numbers) {
  write(path.join(dir, 'worker.json'), {pid:process.pid, host:os.hostname(), numbers});
}

function running(worker) {
  if (worker.host !== os.hostname()) return true;
  assert(Number.isSafeInteger(worker.pid) && worker.pid > 0);
  try { process.kill(worker.pid, 0); return true; }
  catch (error) {
    if (error.code === 'ESRCH') return false;
    throw error;
  }
}

function archive(state, number) {
  assert(Number.isSafeInteger(number) && number > 0 && number <= state.full.jobs.length);
  const claim = n => path.join(state.locked, 'claims', String(n));
  const name = fs.readFileSync(claim(number), 'utf8');
  assert.match(name, /^\d+-\d+-[0-9a-f]{12}$/);
  const dir = path.join(state.locked, 'parts', name);
  assert(!fs.existsSync(path.join(dir, 'seal.json')), 'sealed batch cannot be released');
  const worker = read(path.join(dir, 'worker.json'));
  assert(!running(worker), 'worker still running or on another machine');
  assert(worker.numbers.includes(number));
  for (const i of worker.numbers) {
    assert(Number.isSafeInteger(i) && i > 0 && i <= state.full.jobs.length);
    assert.equal(fs.readFileSync(claim(i), 'utf8'), name);
  }
  const saved = path.join(state.locked, 'interrupted');
  fs.mkdirSync(saved, {recursive:true});
  const output = fs.mkdtempSync(path.join(saved, name + '-'));
  fs.renameSync(dir, path.join(output, 'part'));
  for (const i of worker.numbers) fs.renameSync(claim(i), path.join(output, String(i)));
  console.log('Kept interrupted files at', output, 'and returned jobs', worker.numbers.join(','));
}
module.exports = {own, archive};
