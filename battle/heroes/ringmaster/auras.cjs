'use strict';
const assert=require('node:assert/strict');
function begin({d,b,bySerial,links,seen,ms,record}){
 function aura(s){
  const from=ms(s.from),end=ms(s.end),k=s.skill,tag=d.id+' '+s.kind+'@'+from;
  const r=record('光环',d,k,s.kind,from);
  r[1]++;
  assert.ok(from<=end,tag);
  let raw;
  const l=links.get(s.auraSerial);raw=bySerial.get(s.auraSerial);
  assert.ok(l&&raw,tag);
  assert.deepEqual([b.names[l[8]],l[6],l[7],l[11],l[4]],[k,raw.parent,raw.caster,raw.button,raw.aura],tag);
  assert.equal(l[3],d.heroNames.indexOf(s.actor),tag);
  if(Number.isFinite(s.expectedEnd)&&end>ms(s.expectedEnd)+70)r[6]++;
  assert.ok(!seen.has(raw.serial),tag);seen.add(raw.serial);r[2]++;
  assert.equal(raw.slot,s.target,tag);assert.equal(raw.kind,s.kind,tag);
  r[9]=Math.max(r[9],Math.abs(from-raw.from));
  assert.ok(Math.abs(from-raw.from)<=70,tag+' start '+raw.from);
  if(raw.end==null){
   assert.equal(end,ms(d.duration)+1,tag);r[4]++;
  }else{
   r[10]=Math.max(r[10],Math.abs(end-raw.end));
   assert.ok(Math.abs(end-raw.end)<=70,tag+' end '+end+' vs '+raw.end);r[3]++;
  }
 }
 return {aura};
}
const auras=["ringmaster_spotlight","ringmaster_wheel","ringmaster_whoopee_cushion"];
module.exports={begin,auras};
