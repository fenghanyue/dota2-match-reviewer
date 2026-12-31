'use strict';
const assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const eul='item_cyclone',kind='modifier_eul_cyclone';
const ms=s=>Math.round(s*1000);
const samples=[[5,"9166249949","item_cyclone",1480800],[6,"9167699957","item_cyclone",3356700]];
function extract(d,k,start){
 const {heroNames,teams,mapBuild,duration,battle:b}=d,names=[k,'item_sphere'];
 const end=start+3000;
 const inside=t=>t>=start&&t<end;
 const casts=b.casts.filter(c=>b.names[c[1]]===k&&inside(c[0])).map(c=>c.map((x,i)=>
  i===1?0:i===23?names.push(b.names[x])-1:x));
 const actions=(b.actions||[]).filter(a=>b.names[a[1]]==='item_sphere'&&inside(a[0]))
  .map(a=>a.map((x,i)=>i===1?1:x));
 const events=d.events.filter(e=>e[5]===kind&&inside(ms(e[1]))||
  e[5]==='modifier_item_lotus_orb_active'&&e[1]*1000>=start-5000&&e[1]*1000<end);
 const m=load(d),frame=m.run('frames[frameIndex(frames,'+start/1000+')]');
 const frames=[[frame[0],frame[1],frame[2].map(r=>r&&[...r.slice(0,8),[],[]])]];
 const paths=teams.map(()=>[]);
 return {id:d.id,heroNames,teams,mapBuild,duration,frames,events,battle:{
  version:1,names,casts,actions,paths,life:b.life.map(l=>l.slice(0,l.filter((t,i)=>i%2===0&&t<=end).length*2)),
  hits:[],flights:[],links:[],channels:[],moves:[],regions:[],globals:[]}};
}
const controls=(m,t,side='all')=>Array.from(m.at(t,side).itemControls);
const live=(m,t,side)=>controls(m,t,side).filter(x=>!x.ended);
const card=(m,t,j,side='all')=>m.run('seekTime='+t+';view="'+side+'";statusIcons('+j+')');
const tests=[
 [1,([,,,,,enemy,dispel])=>{
  const air=load(enemy);
  assert.equal(live(air,1480.799).length,0);
  assert.equal(live(air,1480.8)[0].role,'enemy');
  assert.equal(live(air,1483.299).length,1);
  assert.ok(controls(air,1483.3)[0].ended);
  assert.equal(controls(air,1483.75).length,0);
  const early=load(dispel);
  assert.equal(live(early,3356.75)[0].remaining,2450);
  assert.ok(controls(early,3356.8)[0].purged);
 }],
 [3,([,,,,,,dispel])=>{
  const missing=structuredClone(dispel);
  missing.events.find(e=>e[2]==='modifier_remove')[3]=null;
  assert.ok(controls(load(missing),3356.8)[0].purged);
 }],
 [5,([,,,,,enemy])=>{
  const fog=structuredClone(enemy);
  fog.battle.casts[0][4]=5;
  const fromFog=load(fog);
  assert.equal(controls(fromFog,1481,'dire').length,0);
  assert.equal(fromFog.at(1481,'dire').badges.get(6)[0].skill,null);
  assert.doesNotMatch(card(fromFog,1481,6,'dire'),/吹起|item_cyclone/);
  assert.equal(controls(fromFog,1483.3,'dire').length,0);
  assert.equal(controls(fromFog,1481).length,1);
 }]
];
function begin({d,b,m,limit,records,seen,applied,row}){
 function status(s){
  const start=ms(s.from),end=ms(s.end),j=s.target,tag=d.id+' '+s.kind+' '+j+' @'+start;
  assert.ok(s.control,tag+' missing cast');
  const {cast,role,double}=s.control,c=b.casts[cast],rev=role==='reverse',r=row(s.skill);
  if(!rev)applied.add(cast);
  const cues=t=>m.at(t/1000).itemControls.filter(x=>x.cast===cast&&x.target===j);
  if(start===end){
   assert.ok(s.purged&&cues(start).some(x=>x.ended&&x.purged),tag+' instant dispel');
   r[10]++;return;
  }
  // A reflected or multicast copy has another item handle. Still require
  // the exact packet, actual caster and recipient handles and modifier.
  const hits=records.filter(v=>v.tick===c[8]&&v.kind===s.kind&&v.slot===j&&
   v.caster===c[rev?7:5]&&v.parent===c[rev?5:7]&&(rev||c[10]&256||v.button===c[6]));
  assert.equal(hits.length,1,tag);
  const v=hits[0];
  assert.ok(!seen.has(v.serial),tag+' reused serial');
  seen.add(v.serial);
  r[1]++;if(role==='self')r[2]++;if(role==='ally')r[3]++;if(rev)r[4]++;
  if(double)r[5]++;if(c[10]&256)r[6]++;
  r[11]=Math.max(r[11],Math.abs(v.from-start));
  assert.ok(r[11]<=70,tag+' start');
  if(v.end==null){
   assert.ok(s.removed==null&&end>limit,tag+' final');r[8]++;
  }else{
   assert.equal(ms(s.removed),end,tag+' removal');
   r[7]++;if(s.purged)r[9]++;
   r[12]=Math.max(r[12],Math.abs(end-v.end));
   assert.ok(r[12]<=70,tag+' end');
   assert.ok(cues(end).every(x=>x.ended),tag+' lingering');
  }
  assert.equal(cues(start-1).length,0,tag+' premature');
  const last=Math.min(limit,end-1);
  for(const t of new Set([start,Math.floor((start+last)/2),last])){
   const active=side=>m.at(t/1000,side).itemControls.find(x=>x.cast===cast&&x.target===j&&!x.ended);
   const all=active('all');
   assert.equal(!!all,m.index.alive(j,t),tag+' at '+t);
   if(all)assert.deepEqual(all.point,m.index.hero(j,t,'all'));
   for(const [side,team] of [['rad',2],['dire',3]]){
    const part=active(side);
    if(!part)continue;
    assert.ok(all&&m.index.known(j,t,side)&&m.index.known(j,start,side),tag+' target visibility');
    assert.ok(c[2]>=0&&m.index.known(c[2],t,side)&&m.index.known(c[2],start,side),tag+' source visibility');
    if(d.teams[j]!==team)assert.equal(part.trails.length,0,tag+' private path');
   }
   r[13]++;
  }
 }
 function unmatched(i,c,k){
  if(c[3]<0)row(k)[14]++;
  else{
   const blocked=(b.actions||[]).some(a=>b.names[a[1]]==='item_sphere'&&a[5]===2&&
    a[7]===c[8]&&a[2]===c[3]&&a[3]===c[7]);
   assert.ok(blocked,d.id+' '+k+' unmatched hero target '+c[8]);
   row(k)[15]++;
  }
 }
 return {status,unmatched};
}
module.exports={kind,samples,tests,extract,begin};
