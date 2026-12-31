'use strict';
const assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const wind='item_wind_waker',kind='modifier_wind_waker';
const ms=s=>Math.round(s*1000);
const samples=[[7,"9166249949","item_wind_waker",3154600],[8,"9167699957","item_wind_waker",3638667],[9,"9169499989","item_wind_waker",4104267]];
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
 // Preserve the real delta-coded samples bracketing self-flight, including
 // the first position after landing, to catch future-path disclosure.
 if(casts[0][2]===casts[0][3]){
  const j=casts[0][3],raw=b.paths[j],track=paths[j];
  let t=0,x=0,y=0;
  for(let i=0;i<raw.length;i+=3){
   t+=raw[i]<0?-raw[i]-1:raw[i];x+=raw[i+1];y+=raw[i+2];
   if(t<=start)track.splice(0,3,t,x,y);else track.push(...raw.slice(i,i+3));
   if(t>end)break;
  }
 }
 return {id:d.id,heroNames,teams,mapBuild,duration,frames,events,battle:{
  version:1,names,casts,actions,paths,life:b.life.map(l=>l.slice(0,l.filter((t,i)=>i%2===0&&t<=end).length*2)),
  hits:[],flights:[],links:[],channels:[],moves:[],regions:[],globals:[]}};
}
const controls=(m,t,side='all')=>Array.from(m.at(t,side).itemControls);
const live=(m,t,side)=>controls(m,t,side).filter(x=>!x.ended);
const card=(m,t,j,side='all')=>m.run('seekTime='+t+';view="'+side+'";statusIcons('+j+')');
const tests=[
 [2,([,,,,,,,,,instant])=>{
  const stopped=load(instant);
  assert.equal(live(stopped,4104.267).length,0);
  assert.ok(controls(stopped,4104.267)[0].purged);
  assert.equal(controls(stopped,4104.717).length,0);
  const inverted=structuredClone(instant);inverted.events.reverse();
  assert.ok(controls(load(inverted),4104.267)[0].purged);
 }],
 [4,([,,,,,,,self,ally])=>{
  const lift=load(self),t=3155.6,first=live(lift,t)[0];
  assert.equal(first.role,'self');assert.equal(first.remaining,1500);
  assert.ok(first.trails[0].length>2);
  assert.deepEqual(first.trails[0].at(-1),first.point);
  assert.equal(live(lift,t+.8)[0].trails.length,2,'visibility split must not join across the cut');
  assert.deepEqual(live(lift,t)[0],first);
  assert.equal(live(lift,t,'dire')[0].trails.length,0);
  assert.deepEqual(live(lift,t,'rad')[0].trails,first.trails);
  assert.equal(live(lift,3157.1).length,0);
  assert.deepEqual(controls(lift,3157.3)[0].point,lift.index.hero(3,3157100,'all'));
  assert.match(card(lift,t,3),/自吹/);
  const teammate=load(ally);
  assert.equal(live(teammate,3639)[0].role,'ally');
  assert.match(card(teammate,3639,2),/队友吹起/);
  for(const mutate of [
   p=>p.layers.states=false,p=>p.layers.items=false,p=>p.item=false,p=>p.state=false,
   p=>p.overrides['item:'+wind]=false,p=>p.overrides['state:'+kind]=false
  ]){
   const m=load(self);mutate(m.index.p);
   assert.equal(controls(m,t).length,0);assert.equal(controls(m,3157.2).length,0);
  }
  for(const change of [
   d=>d.battle.casts[0][0]++,d=>d.battle.casts[0][8]++,d=>d.battle.casts[0][7]=0,
   d=>d.battle.casts.push(d.battle.casts[0]),d=>d.battle.casts[0][2]=1,
   d=>d.events.splice(0),d=>delete d.battle,d=>d.mapBuild='dota_v7058'
  ]){
   const d=structuredClone(self);change(d);assert.equal(controls(load(d),t).length,0,change.toString());
  }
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
