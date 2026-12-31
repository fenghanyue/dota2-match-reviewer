// Compare all native Cask records before and after the Witch Doctor changes.
// node scripts/audit-witch-doctor-cask.cjs OLD_DIR NEW_DIR
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const [oldDir,newDir,...options]=process.argv.slice(2);
const partial=options.includes('--allow-partial');
assert.ok(oldDir&&newDir,'provide both export directories');
const key='witch_doctor_paralyzing_cask',doctor='witch_doctor';
const {load}=require('../../../../scripts/battle-tests/player.cjs');
const ids=[...new Set(fs.readFileSync(path.join(__dirname,'../../../../docs/battle/stances.tsv'),'utf8').trimEnd().split('\n')
 .map(x=>x.split('\t')).filter(r=>r[2]==='witch_doctor_voodoo_restoration').map(r=>r[0]))];
function facts(d){
 const b=d.battle,slot=d.heroNames.indexOf(doctor),idx=b.names.indexOf(key);
 const casts=b.casts.filter(r=>r[1]===idx&&r[2]===slot).map(r=>r.filter((_,i)=>i!==1));
 const flights=b.flights.filter(r=>r[2]===idx&&r[5]===1).map(r=>[...r.slice(0,2),...r.slice(3,6),...r.slice(7),b.casts[r[6]]?.[0]??null]);
 const hits=b.hits.filter(r=>r[1]===idx&&r[2]===slot).map(r=>[...r.slice(0,1),...r.slice(2,13),b.casts[r[13]]?.[0]??null]);
 const stuns=d.events.filter(r=>['modifier_add','modifier_remove'].includes(r[2])&&r[3]===doctor&&r[5]==='modifier_stunned'&&r[9]===key);
 return {casts,flights,hits,stuns};
}
let totals=[0,0,0,0], checked=0, compared=0;
for(const id of ids){
 const get=dir=>JSON.parse(fs.readFileSync(path.join(dir,id+'.json')));
 if(partial&&!fs.existsSync(path.join(newDir,id+'.json')))continue;
 const next=get(newDir),b=facts(next);checked++;
 if(!partial||fs.existsSync(path.join(oldDir,id+'.json'))){
  assert.deepEqual(b,facts(get(oldDir)),id+' Cask evidence changed');
  compared++;
 }
 for(const leg of b.flights)assert.ok(leg[1]>=leg[0]&&leg[8]>0&&leg[9]>0,id+' invalid projectile start/end');
 if(id==='9166249993'){
  const period=b.hits.filter(r=>r[0]>=56400&&r[0]<57600).map(r=>[r[0],next.heroNames[r[2]]]);
  assert.ok(period.filter(r=>r[1]==='slark').length>=2,JSON.stringify(period));
  assert.ok(period.some(r=>r[1]==='warlock'),JSON.stringify(period));
  const at=(t,who)=>b.stuns.some(r=>Math.abs(r[1]-t)<.002&&r[4]===who&&r[2]==='modifier_add');
  assert.ok(at(56.5,'slark')&&at(57.267,'slark')&&at(57.5,'warlock'));
  assert.ok(b.flights.some(r=>r[0]===55933&&r[1]===56500),'first leg reaches actual hit');
  assert.ok(b.flights.some(r=>r[0]===57000&&r[1]===57267),'second hit reaches the same Slark');
  const scene=load(next),slark=scene.slot('slark'),warlock=scene.slot('warlock');
  const caskAt=(t,who)=>scene.at(t).badges.get(who)?.filter(m=>m.skill===key).length||0;
  assert.equal(caskAt(56.5,slark),1); assert.equal(caskAt(57.4,slark),1);
  assert.equal(caskAt(58.067,slark),0,'older removal must not end the second stun early');
  assert.equal(caskAt(58.2,warlock),1); assert.equal(caskAt(58.3,warlock),0);
 }
 const counts=Object.values(b).map(a=>a.length);
 totals=totals.map((n,i)=>n+counts[i]);
 console.log(id,...counts);
}
assert.ok(checked>0);
console.log('PASS',checked,'real matches;',compared,'same-input comparisons; casts, flight legs, hits, stun log records:',...totals);
