#!/usr/bin/env node
'use strict';
const fs=require('node:fs'), assert=require('node:assert/strict');
const path=require('node:path');
const {parseArgs}=require('node:util');
const {gzipSync,gunzipSync}=require('node:zlib');
const {check}=require('./reconcile.cjs');
const file={type:'string'};
const {values:{runs,jobs,archive,report}}=parseArgs({
  options:{runs:file,jobs:file,archive:file,report:file}
});
assert(jobs && archive && report,
    'pass --jobs jobs.jsonl.gz --archive early.json.gz --report check.json [--runs DIR]');
const rows=gunzipSync(fs.readFileSync(jobs)).toString().trimEnd().split('\n').map(s=>JSON.parse(s));
const evidence=runs?require('./receipts.cjs').extract(path.resolve(runs)):JSON.parse(gunzipSync(fs.readFileSync(archive)));
const result=check(evidence,rows);
if (runs) {
  fs.writeFileSync(archive,gzipSync(JSON.stringify(evidence),{level:9}),{flag:'wx'});
  fs.writeFileSync(report,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
} else {
  assert.deepEqual(result,JSON.parse(fs.readFileSync(report)));
}
console.log('Verified',evidence.early.length,'early jobs and',rows.length,'owner jobs');
