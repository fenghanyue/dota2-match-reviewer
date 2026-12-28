// node scripts/test-battle-relocate.cjs <fresh-export-dir>
'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const folder=process.argv[2];assert.ok(folder);
const skill='wisp_relocate',totals=[0,0,0,0],passengers=[0,0,0,0];
let read=0;
for(const file of fs.readdirSync(folder).filter(f=>/^\d+\.json$/.test(f))){
 const d=JSON.parse(fs.readFileSync(path.join(folder,file))),b=d.battle;
 if(!b?.names.includes(skill))continue;
 const rows=b.relocates??[],groups=new Map(),names=d.heroNames;
 for(const r of rows){
  const [start,end,castId,phase,actor,passenger,ox,oy,dx,dy,mask,pMask,normal,tick,...p]=r;
  const cast=b.casts[castId];
  assert.equal(r.length,18);
  assert.ok(r.every(Number.isInteger));
  assert.equal(b.names[cast[1]],skill);
  assert.ok(actor===cast[2]&&start>=cast[0]&&end>start&&[0,1,2,3].includes(phase));
  assert.ok(ox>0&&oy>0&&((dx>0&&dy>0)||phase===0&&dx===0&&dy===0));
  assert.ok(mask>=0&&mask<=15&&pMask>=0&&pMask<=15);
  assert.ok(tick>=cast[8]);
  if(phase===1||phase===3){
   assert.equal(end,start+1);
   assert.equal(normal,0);
  }else if(phase===2)assert.equal(normal,12000);
  else assert.ok(normal>0&&normal<=10000&&b.links.some(l=>l[1]===actor&&l[6]===cast[5]&&l[7]===cast[5]&&
   l[11]===cast[6]&&b.names[l[2]]==='modifier_teleporting'&&Math.abs(l[0]-start)<=70&&l[10]===normal));
  const seen=groups.get(castId)??new Map();
  assert.ok(!seen.has(phase),'a phase is unique per cast');
  seen.set(phase,r);groups.set(castId,seen);
  if(passenger>=0){
   assert.ok([1,3].includes(phase)&&actor!==passenger&&d.teams[actor]===d.teams[passenger]);
   assert.ok(p.every(x=>x>0&&x<32768));
   assert.ok(Math.hypot(p[2]-dx,p[3]-dy)<=240);
   assert.ok(b.connections.some(l=>l[0]<=start&&l[1]>start&&l[4]===passenger&&l[2]>=0&&
    b.casts[l[2]][2]===actor&&b.names[b.casts[l[2]][1]]==='wisp_tether'),'passenger has a real tether at the leg');
   passengers[phase]++;
  }else assert.deepEqual(p,[0,0,0,0]);
  totals[phase]++;
 }
 for(const phases of groups.values()){
  assert.ok(phases.has(0)||phases.get(1)?.[0]===b.casts[phases.get(1)[2]][0],'observed preparation');
  if(phases.has(2)&&phases.has(1)){
   assert.equal(phases.get(2)[0],phases.get(1)[0]);
   assert.deepEqual(phases.get(2).slice(6,10),phases.get(1).slice(6,10));
  }
  if(phases.has(3)&&phases.has(2))assert.equal(phases.get(3)[0],phases.get(2)[1]);
 }
 const close=(x,y)=>Math.abs(x-y)<=70;
 function expect(at,first,out,back,last,lastOut,returnEnd){
  const cast=b.casts.findIndex(c=>b.names[c[1]]===skill&&close(c[0],at));
  const a=groups.get(cast);
  assert.ok(a?.has(0),file+' prep '+at);
  assert.ok(a.get(0)[8]&&a.get(0)[9],file+' destination '+at);
  const o=a.get(1),r=a.get(3);
  assert.equal(o?names[o[5]]??'solo':null,out,file+' outward '+at);
  assert.equal(r?names[r[5]]??'solo':null,back,file+' return '+at);
  if(o)assert.ok(close(o[0],first));
  if(r)assert.ok(close(r[0],last));
  if(lastOut!=null)assert.ok(close(a.get(0)[1],lastOut));
  if(returnEnd!=null)assert.ok(close(a.get(2)[1],returnEnd));
 }
 if(file==='9168079887.json'){
  expect(628933,632433,'solo','solo',644433);
  expect(784900,788400,'bex','solo',800400);
  expect(952200,955700,'solo','solo',967700); // Largo's own TP does not become a passenger.
  expect(1295400,1298900,'solo',null,null,null,1302433); // Died without returning.
  expect(1537633,null,null,null,null,1540900); // Zeus interrupted.
  expect(2077600,2080867,'chen','chen',2092867);
 }
 if(file==='9168919860.json')expect(2354633,2357633,'solo','kunkka',2369633);
 console.log(file,{casts:groups.size,rows:rows.length});
 read++;
}
assert.ok(read&&totals.every(Boolean)&&passengers[1]&&passengers[3]);
console.log({read,totals,passengers});
