// Read partial trial directories as historical evidence, separate from timing medians.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {gzipSync,gunzipSync} = require('node:zlib');
const {parseArgs} = require('node:util');
const {inputPaths,read,sha} = require('../../../../scripts/battle-tests/trials/identity.cjs');
const {verifyPart} = require('../../../../scripts/battle-tests/trials/results.cjs');
const {digest} = require('../../../../scripts/battle-tests/inputs.cjs');

const source = '3ffc38a792befa8ef674cd87746ce10166b5bd09b01cb9d6e6f65c58f0a4716a';
const runtime = '49457567a9b7c6fb3ade8787883dcc1d5fc0a8c79c8435cfb422244d225c7a6d';
const groups = {
  '2/sniper-raw':Array.from({length:79},(_,i) => i+1),
  '2/sniper-page':[27,29], '3/sniper-page':[27,29],
  '2/early-ringmaster-real':[1], '3/early-ringmaster-real':[1]
};

function capture(base, key) {
  const [n,name] = key.split('/');
  const dir = path.join(base,'round-'+n,'exported',name);
  const plan = read(path.join(dir,'plan.json')), trial = path.join(dir,'trial');
  const spec = read(path.join(trial,'context.json'));
  assert.equal(spec.round, Number(n));
  assert.equal(spec.identity.sources,source);
  assert.equal(spec.identity.environment,runtime);
  assert.equal(sha(read(path.join(trial,'sources.json'))),source);
  assert.equal(sha(spec.environment.conditions),runtime);
  assert.equal(digest(path.join(dir,'plan.json')),spec.plan);
  const parts = path.join(trial,'parts'), entries = [];
  for (const file of fs.readdirSync(parts).sort()) {
    const work = path.join(parts,file);
    const {start,rows,manifest} = verifyPart(work);
    assert.deepEqual(start.identity,spec.identity);
    assert.ok(!start.shared);
    assert.equal(start.round,spec.round);
    for (const [i,row] of rows.entries()) {
      const receipt = manifest.jobs[i], number = start.numbers[i];
      const job = plan.jobs[number-1];
      assert.equal(receipt.number,number);
      assert.equal(row.key,job.key);
      assert.deepEqual(row.ids,job.ids);
      assert.equal(row.status,'passed');
      const evidence = inputPaths(job).map(f => [f,start.files[f]]);
      const stdout = fs.readFileSync(path.join(work,row.key,'stdout.log'),'utf8');
      const frames = [...stdout.matchAll(/^Recorded .+\.mp4 at 1× from (\d+) compositor frames$/gm)];
      assert.equal(frames.length,job.realtime?1:0);
      entries.push({
        number, job, input:sha(evidence), command:sha(receipt.command), output:sha(receipt.output),
        seal:sha(manifest), result:receipt.result, started:start.started,
        frames:frames.length ? Number(frames[0][1]) : null, status:row.status,
        exitCode:row.code, seconds:row.seconds, cpu:row.cpu
      });
    }
  }
  return {plan:spec.plan,entries:entries.sort((a,b) => a.number-b.number)};
}

function verify(data) {
  assert.equal(data.source,source);
  assert.equal(data.runtime,runtime);
  assert.deepEqual(Object.keys(data.groups).sort(),Object.keys(groups).sort());
  const unique = new Set(), totals = [];
  for (const [key,expected] of Object.entries(groups)) {
    const {entries,plan} = data.groups[key];
    assert.deepEqual(entries.map(e => e.number),expected);
    let cpu = 0, wall = 0;
    for (const e of entries) {
      for (const hash of [plan,e.input,e.command,e.output,e.seal,e.result]) assert.match(hash,/^[a-f0-9]{64}$/);
      assert.ok(!unique.has(e.result)); unique.add(e.result);
      assert.ok(key.endsWith('-'+e.job.stage));
      assert.equal(e.status,'passed');
      assert.equal(e.exitCode,0);
      assert.ok(e.seconds>0 && e.cpu.complete && e.cpu.seconds>0);
      const c = e.cpu;
      assert.equal(c.userSeconds, c.runnerUserUs/1e6 + c.childUserTicks/c.ticksPerSecond);
      assert.equal(c.systemSeconds, c.runnerSystemUs/1e6 + c.childSystemTicks/c.ticksPerSecond);
      assert.equal(c.seconds,c.userSeconds+c.systemSeconds);
      assert.ok(e.job.realtime ? e.frames>100 : e.frames===null);
      cpu += c.seconds; wall += e.seconds;
    }
    totals.push([key,entries.length,cpu.toFixed(6),wall.toFixed(6),entries.map(e=>e.frames).filter(Boolean)]);
  }
  for (const phase of ['sniper-page','early-ringmaster-real']) {
    const earlier = data.groups['2/'+phase].entries;
    for (const [i,item] of data.groups['3/'+phase].entries.entries()) {
      const reference = earlier[i];
      for (const k of ['job','input','command']) assert.deepEqual(item[k],reference[k]);
      for (const k of ['seal','result']) assert.notEqual(item[k],reference[k]);
      assert.ok(Date.parse(reference.started)<Date.parse(item.started));
    }
  }
  return totals;
}

const {values:v} = parseArgs({options:{runs:{type:'string'},archive:{type:'string'},write:{type:'boolean'}}});
assert.ok(v.archive);
const observed = v.runs && {source,runtime,groups:Object.fromEntries(Object.keys(groups).map(key => [key,capture(v.runs,key)]))};
if (v.write) {
  verify(observed);
  fs.writeFileSync(v.archive,gzipSync(JSON.stringify(observed)+'\n',{level:9}),{flag:'wx'});
}
const data = JSON.parse(gunzipSync(fs.readFileSync(v.archive)));
if (observed) assert.deepEqual(data,observed);
for (const row of verify(data)) console.log(row.join('\t'));
for (const corrupt of [
  x => x.groups['2/sniper-raw'].entries.pop(),
  x => x.groups['2/sniper-raw'].entries[0].cpu.childUserTicks++,
  x => x.groups['2/sniper-page'].entries[0].frames = 100,
  x => x.groups['3/sniper-page'].entries.reverse(),
  x => x.groups['3/early-ringmaster-real'].entries[0].job.ids.pop(),
  x => x.groups['3/early-ringmaster-real'].entries[0].input = '0'.repeat(64),
  x => x.groups['3/sniper-page'].entries[0] = x.groups['2/sniper-page'].entries[0],
  x => x.source = '0'.repeat(64)
]) {
  const copy = structuredClone(data);
  corrupt(copy);
  assert.throws(() => verify(copy),assert.AssertionError);
}
console.log('PASS 8 historical evidence controls');
