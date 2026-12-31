'use strict';
const assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const hex='item_sheepstick',kind='modifier_sheepstick_debuff';
const ms=s=>Math.round(s*1000);
const samples=[[0,"9166522899","item_sheepstick",2399967],[1,"9166522882","item_sheepstick",3015734],[2,"9168289932","item_sheepstick",3092667],[3,"9166909968","item_sheepstick",2290533],[4,"9169499989","item_sheepstick",2400167]];
function extract(d,k,start){
 const {heroNames,teams,mapBuild,duration,battle:b}=d,names=[k,'item_sphere'];
 const end=start+(start===3092667?5600:3000);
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
 [0,([multi,blocked,chain,clone,short])=>{
  const triple=load(multi);
  assert.deepEqual(live(triple,2400).map(x=>[x.target,x.role]),[[3,'reverse'],[7,'enemy'],[9,'enemy']]);
  assert.equal(live(triple,2400.2).some(x=>x.target===9),false);
  assert.equal(live(triple,2400).find(x=>x.target===9).remaining,2767);
  assert.equal(triple.at(2400).badges.get(7)[0].rank,1);
  const noLotus=structuredClone(multi);
  noLotus.events=noLotus.events.filter(e=>e[5]!=='modifier_item_lotus_orb_active');
  assert.equal(live(load(noLotus),2400).length,2);
  const shield=load(blocked).at(3015.734);
  assert.ok(shield.casts.some(x=>x.key===hex)&&shield.actions.some(x=>x.key==='item_sphere'));
  assert.equal(shield.itemControls.length,0);
  const overlap=load(chain);
  assert.equal(live(overlap,3095.25).length,2);
  assert.equal(live(overlap,3095.5).length,1);
  assert.match(card(overlap,3096,1),/分身/);
  assert.equal(live(overlap,3097.999).length,1);
  assert.equal(live(overlap,3098).length,0);
  assert.equal(live(overlap,3095.25).length,2);
  const other=load(clone);
  assert.equal(controls(other,2291).length,0);
  assert.equal(other.at(2291).badges.size,0);
  assert.doesNotMatch(card(other,2291,other.slot('meepo')),/变羊|妖术/);
  assert.equal(live(load(short),2400.167)[0].normal,700);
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
