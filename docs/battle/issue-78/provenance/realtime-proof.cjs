'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {fingerprint, inputPaths, sha} = require('../../../../scripts/battle-tests/trials/identity.cjs');
const digest = text => createHash('sha256').update(text).digest('hex');

function frames(entry) {
  const lines = [...entry.stdout.matchAll(/^Recorded (.+\.mp4) at 1× from (\d+) compositor frames$/gm)];
  assert.ok(lines.length <= 1);
  const [line] = lines;
  const videos = Object.keys(entry.receipt.output).filter(key => key.endsWith('.mp4'));
  assert.deepEqual(videos, line ? [line[1]] : []);
  if (line) assert.ok(Number(line[2]) > 100);
  return line ? Number(line[2]) : null;
}

function check(item) {
  const {job, files, number, identity, round, result, receipt, argv, stdout, stderr} = item;
  assert.equal(job.stage, 'page');
  assert.ok(job.realtime);
  assert.equal(receipt.number, number);
  assert.equal(receipt.key, job.key);
  for (const name of inputPaths(job)) assert.match(files[name], /^[a-f0-9]{64}$/);
  assert.equal(receipt.fingerprint, fingerprint(job, round, identity, files));
  assert.equal(receipt.result, sha(result));
  assert.equal(receipt.output['stdout.log'], digest(stdout));
  assert.equal(receipt.output['stderr.log'], digest(stderr));
  assert.deepEqual([result.key,result.ids,result.stage], [job.key,job.ids,'page']);
  assert.ok(result.cpu.complete && result.cpu.seconds > 0 && result.seconds > 0);
  assert.deepEqual([result.signal,result.missing], [null,[]]);
  const n = frames(item);
  if (result.status === 'failed') {
    assert.equal(result.code, 1);
    assert.equal(receipt.command, null);
    assert.equal(n, null);
    assert.match(stderr, /assert\(live\[0\]\.t<start\+\.25&&live\.at\(-1\)\.t>start\+19\.75\)/);
  } else {
    assert.equal(result.status, 'passed');
    assert.equal(result.code, 0);
    assert.deepEqual(receipt.command, argv);
    assert.match(stdout, /^PASS /m);
  }
}

function verify(attempts) {
  assert.ok(attempts.length >= 2);
  const [initial] = attempts;
  assert.ok(initial.length >= 1 && initial.some(row => row.result.status === 'failed'));
  assert.equal(new Set(initial.map(entry => entry.number)).size, initial.length);
  for (const rows of attempts) {
    assert.equal(rows.length, initial.length);
    for (const [i, entry] of rows.entries()) {
      check(entry);
      const reference = initial[i];
      assert.equal(entry.receipt.fingerprint, reference.receipt.fingerprint);
      assert.equal(entry.number, reference.number);
      assert.deepEqual(entry.argv, reference.argv);
    }
  }
  for (const [i, final] of attempts.at(-1).entries()) {
    assert.equal(final.result.status, 'passed');
    const batch = attempts.map(rows => rows[i]);
    assert.equal(new Set(batch.map(entry => entry.seal)).size, batch.length);
    if (batch.some(entry => entry.result.status === 'failed')) assert.ok(frames(final));
  }
}

function negatives(data) {
  const index = data[0].findIndex(row => row.result.status === 'failed');
  const changeVideo = (rows, amend) => {
    const row = rows.at(-1)[index];
    row.stdout = amend(row.stdout);
    row.receipt.output['stdout.log'] = digest(row.stdout);
  };
  for (const mutate of [
    rows => rows[0].pop(),
    rows => { rows[0][0].stdout += ' '; },
    rows => { rows.at(-1)[0].round++; },
    rows => { rows.at(-1)[0].argv.push('--other'); },
    rows => { rows.at(-1)[0].result.seconds += 1; },
    rows => { rows.at(-1)[0].identity.sources += '0'; },
    rows => { rows.at(-1)[0].seal = rows[0][0].seal; },
    rows => { rows.at(-1)[0].job.ids.splice(0, 1); },
    rows => changeVideo(rows, line => line.replace(/from \d+ compositor/, 'from 100 compositor')),
    rows => changeVideo(rows, line => line + line),
    rows => {
      const first = rows[0][index];
      first.stderr = first.stderr.replace('start+.25', 'start+.26');
      first.receipt.output['stderr.log'] = digest(first.stderr);
    },
    rows => {
      const row = rows.at(-1)[index];
      const picture = Object.keys(row.receipt.output).find(name => name.endsWith('.mp4'));
      delete row.receipt.output[picture];
    }
  ]) {
    const bad = structuredClone(data);
    mutate(bad);
    assert.throws(() => verify(bad), assert.AssertionError);
  }
}

function summarize(data) {
  return data.map((rows, i) => rows.map(row => {
    const frameCount = frames(row);
    return [i+1, row.number, row.job.key, row.result.status, frameCount ?? '-',
      row.result.cpu.seconds.toFixed(3), row.result.seconds.toFixed(3)].join('\t');
  }).join('\n')).join('\n');
}

module.exports = {check, verify, negatives, summarize};
