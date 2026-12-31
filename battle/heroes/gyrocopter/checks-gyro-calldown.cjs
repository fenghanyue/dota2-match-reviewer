'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=process.argv[2], key='gyrocopter_call_down';
assert.ok(dir,'pass fresh exports of the seven Gyrocopter DEMs');
const ids=['9166249995','9168899965','9168934050','9168999782','9169499971','9170099896','9170099920'];
let casts=0, count=0, miss=0;
for(const id of ids){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'),'utf8')),b=d.battle;
 const isCast=c=>b.names[c?.[1]]===key;
 const regions=b.regions.filter(r=>isCast(b.casts[r[2]]));
 const hits=b.hits.filter(h=>b.names[h[1]]===key);
 const groups=new Map(),n=b.casts.filter(isCast).length;
 let absent=0;
 casts+=n;count+=regions.length;
 for(const r of regions){
  assert.equal(r[9],79);
  assert.equal(r[8],0);
  assert.equal(r[1]-r[10],480);
  assert.ok(Math.abs(r[10]-r[0]-2000)<=150);
  assert.ok(r[19]>=0&&r[19]<1000);
  assert.equal(r[6],r[20]);
  assert.ok(r[6]>=425&&r[6]<=1200&&Number.isInteger(r[6]));
  assert.ok(r[0]>=b.casts[r[2]][0]);
  const list=groups.get(r[2])??[];list.push(r);groups.set(r[2],list);
  if(!hits.some(h=>Math.abs(h[0]-r[10])<=70&&h[2]===b.casts[r[2]][2]))absent++;
 }
 miss+=absent;
 for(const rows of groups.values()){
  assert.ok(rows.length<=3,'at most three ground effects per cast');
  assert.equal(new Set(rows.map(r=>r[3])).size,rows.length,'different thinker per missile');
 }
 if(id==='9166249995'){
  const first=regions.filter(r=>b.casts[r[2]][0]===601900).sort((a,b)=>a[10]-b[10]);
  assert.equal(first.length,3,'observed reference cast');
  for(const [j,[x,y]] of [[22782.86,13160.59],[22677.31,12671.86],[22571.76,12183.13]].entries()){
   assert.ok(Math.hypot(first[j][4]-x,first[j][5]-y)<.05,'marker center at '+j);
  }
  assert.ok(!hits.some(h=>Math.abs(h[0]-first[1][10])<=70&&h[2]===b.casts[first[1][2]][2]),'middle strike had no hero hit');
  assert.equal(first[1][10],604933,'middle strike observed SOS tick');
 }
 assert.ok(regions.length>0,id+' missing raw-replay evidence');
 console.log(id,n,groups.size,regions.length,absent,[...new Set(regions.map(r=>r[6]))].sort((a,b)=>a-b).join(','));
}
assert.ok(casts>0&&count>0&&miss>0);
console.log({casts,missiles:count,noObservedHeroHit:miss});
