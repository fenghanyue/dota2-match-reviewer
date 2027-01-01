#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const {header, index, reconcile} = require('./scope.cjs');
const source = 'actor';
const rows = [
  [source,'9000000001','直接',1,1,0,'-','-',1,1,1,'-'],
  [source,'9000000002','直接',0,1,0,'cast:source','-',1,0,0,'-'],
  [source,'9000000003','附加',0,1,1,'unassigned:token','-',1,0,0,'group'],
  [source,'9000000004','未选',0,0,0,'-','-',0,0,0,'-'],
  [source,'9000000005','声明',0,0,0,'-','trace',0,0,1,'declared']
];
const [a,b,c,d,e] = rows.map(row => row[1]);
const jobs = [];
for (const variant of ['before','current']) for (let round = 1; round <= 3; ++round) {
  const details = {variant, round, owner:source, status:'passed'};
  jobs.push(
    {...details, stage:'real', key:'group', ids:[a,b,c], involved:[a,b]},
    {...details, stage:'raw', key:'proof', ids:[a], involved:[a]},
    {...details, stage:'page', key:'declared', ids:[a,e], involved:[a], status:'failed'}
  );
}
const input = rows => index([header,...rows].map(row=>row.join('\t')+'\n').join(''));
const check = (r, j) => reconcile({before:input(r),current:input(rows)}, j);
const ok = check(rows, jobs).trimEnd().split('\n');
assert.equal(ok.length, 3);
assert.deepEqual(ok[1].split('\t').slice(2).map(Number), [5,1,1,1,1,1,4,1,1,1,1]);
let rejected = 0;
function reject(change) {
  const tests = structuredClone(jobs), scope = structuredClone(rows);
  change(scope, tests);
  assert.throws(() => check(scope, tests), assert.AssertionError);
  rejected++;
}
reject((r,j) => j[0].ids.pop());
reject((r,j) => j[0].ids.push(a));
reject((r,j) => j[0].ids.push(d));
reject((r,j) => j[0].ids.push('9999999999'));
reject((r,j) => j[0].involved.push(c));
reject((r,j) => j[0].involved.reverse());
reject((r,j) => j.pop());
reject((r,j) => {j[0].status = 'missing';});
reject((r,j) => {j[0].round = 4;});
reject((r,j) => {j[0].key = 'moved';});
reject((r,j) => {j[1].stage = 'page';});
reject(r => r.push(r[0]));
reject(r => {r[0][3] = 2;});
reject(r => {r[1][2] = '附加';});
reject(r => {r[2][2] = '直接';});
reject(r => {r[2][6] = '-';});
reject(r => {r[2][11] = '-';});
reject(r => {r[4][7] = '-';});
console.log('PASS grouped inputs, failed attempts and', rejected, 'rejected scope changes');
