// Optional arguments compare every field with an uncompressed desktop export.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const {expandFrames}=vm.runInNewContext(fs.readFileSync(__dirname+'/../web/data.js','utf8')+';Replay',
 {URLSearchParams,location:{search:''}});
const sample=()=>({frameDeltas:1,frames:[[0,0,[[10,11,12,13]],[[2,4]]],[2,.067,[[ -5,20,22 ]],[0]]]});
const r=expandFrames(sample());
assert.deepEqual(r.frames[1][2][0],[20,11,22,13]);
assert.deepEqual(r.frames[1][3][0],[2,4]);
assert.equal(expandFrames(r),r);
for(const row of [[-16,3],[-2],[-2,3,4],[-1.2,3],42]){
 const d=sample();d.frames[1][2][0]=row;
 assert.throws(()=>expandFrames(d),/增量帧/);
}
assert.throws(()=>expandFrames({frameDeltas:2}),/版本/);
if(process.argv.length>=4){
 const [a,b]=process.argv.slice(2,4).map(path=>JSON.parse(fs.readFileSync(path)));
 assert.equal(a.frameDeltas,1);
 expandFrames(a);
 assert.equal(a.frames.length,b.frames.length);
 for(let i=0;i<a.frames.length;i++)assert.deepEqual(a.frames[i],b.frames[i],'mismatched frame '+i);
 console.log('All '+a.frames.length+' frames match for '+a.id);
}
console.log('Frame delta expansion and malformed inputs verified');
