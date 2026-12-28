// Run without arguments for recorded Pudge ability scenarios (offline CI).
// --extract DIR rebuilds scripts/fixtures/battle/pudge.json from full exports.
// --table AUDIT_DIR EXPORTS_DIR verifies full exports against PudgeAudit raw DEM logs.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('./test-battle.cjs');
const {cutPath}=require('./test-battle-connections.cjs');
const {checkVision}=require('./check-battle-vision.cjs');
const fixture=path.join(__dirname,'fixtures/battle/pudge.json');
const hook='pudge_meat_hook',dismember='pudge_dismember';
const pudgeSkills=new Set([hook,dismember]);
const ms=s=>Math.round(s*1000);

// Real 7.42 DEM windows covering Meat Hook and Dismember scenarios across 5 builds.
const sliceSpecs=[
 ['9166249995','golden_combo',1148200,1152600],        // 19:08.533-19:11.767 Fog hook -> Weaver pull -> Pudge walk -> Dismember pull -> death
 ['9166249995','hook_miss',1789100,1791400],           // 29:49.367 Empty miss + caster walk away (1568u return)
 ['9166249995','hook_ally_save',1458200,1461500],      // 24:18.533 Ally save on Void Spirit (1226u)
 ['9166249995','hook_creep_neutral',201400,203000],    // 03:21.733 Neutral creep hook
 ['9166249995','hook_creep_lane',942200,943000],       // 15:42.533 Lane creep hook
 ['9166249995','hook_illusion',465500,467300],         // 07:45.800 Rubick illusion hook
 ['9166249995','hook_pointblank',1527300,1528300],     // 25:27.667 Point-blank same-tick hook
 ['9166249995','dismember_interrupt',857000,865000],   // 14:17.300 Early interrupt + Rubick stolen Dismember (2915ms)
 ['9166522882','hook_rune',3029300,3031400],           // 50:29.667 Rune hook (dota_item_rune)
 ['9166522882','hook_shard_range',3336000,3337800],    // 55:36.300 Shard 1400-range hook
 ['9166522882','dismember_lv20',2264000,2268600],      // 37:44.300 Lv20 +0.75s full 3.50s Dismember
 ['9166799954','hook_lethal_enfeeble',1123800,1125400],// 18:44.133 Enfeeble 910-range lethal hook kill
 ['9166799954','hook_morphling',2374100,2376500],      // 39:34.467 Morphling copied Meat Hook (1329u)
 ['9167699957','hook_simultaneous',2938000,2940600],   // 48:58.367 Rubick 1720-range + Pudge simultaneous hooks
 ['9167699957','dismember_creep',2238600,2242800],     // 37:18.900 Creep Dismember (3500ms)
 ['9169199959','hook_escape_detach',2491000,2493200]   // 41:31.300 Mid-pull detach (Rubick escapes at 2492200)
];

function extractSlice(d,tag,start,end){
 const b=d.battle,{heroNames,teams,mapBuild,duration}=d;
 const keepCast=new Map(),casts=[],names=[];
 const intern=k=>{let i=names.indexOf(k);if(i<0){i=names.length;names.push(k)}return i};
 const addCast=oldId=>{
  if(oldId<0||oldId>=b.casts.length)return -1;
  if(keepCast.has(oldId))return keepCast.get(oldId);
  const c=b.casts[oldId].slice();
  c[1]=intern(b.names[c[1]]);
  if(c.length>23&&c[23]>=0)c[23]=intern(b.names[c[23]]);
  const id=casts.length;casts.push(c);keepCast.set(oldId,id);
  return id;
 };
 for(const [i,c] of b.casts.entries()){
  const k=b.names[c[1]];
  if(pudgeSkills.has(k)&&c[0]>=start&&c[0]<=end)addCast(i);
 }
 const flights=(b.flights||[]).filter(f=>f[6]>=0&&keepCast.has(f[6])).map(f=>{
  const r=f.slice();r[2]=r[2]>=0?intern(b.names[r[2]]):-1;r[6]=keepCast.get(r[6]);return r;
 });
 const regions=(b.regions||[]).filter(r=>keepCast.has(r[2])).map(r=>{
  const x=r.slice();x[2]=keepCast.get(x[2]);
  if(x.length>25&&x[25]>=0)x[25]=intern(b.names[x[25]]);
  return x;
 });
 const connections=(b.connections||[]).filter(r=>keepCast.has(r[2])).map(r=>{
  const x=r.slice();x[2]=keepCast.get(x[2]);return x;
 });
 const moves=(b.moves||[]).filter(r=>keepCast.has(r[2])).map(r=>{
  const x=r.slice();x[2]=keepCast.get(x[2]);return x;
 });
 const channels=(b.channels||[]).filter(r=>keepCast.has(r[2])).map(r=>{
  const x=r.slice();x[2]=keepCast.get(x[2]);return x;
 });
 const hits=(b.hits||[]).filter(h=>pudgeSkills.has(b.names[h[1]])&&h[0]>=start&&h[0]<=end).map(h=>{
  const x=h.slice();x[1]=intern(b.names[x[1]]);
  if(x[13]>=0)x[13]=keepCast.has(x[13])?keepCast.get(x[13]):-1;
  return x;
 });
 const events=d.events.filter(e=>{
  const t=ms(e[1]);
  if(e[5]==='modifier_item_lotus_orb_active'&&t>=start-7000&&t<=end)return true;
  return t>=start-500&&t<=end&&(e[2]==='death'||(e[5]&&/^modifier_pudge_/.test(e[5]))||pudgeSkills.has(e[5])||pudgeSkills.has(e[9]));
 });
 const m=load(d),f0=m.run('frames[frameIndex(frames,'+start/1000+')]');
 const frames=[[f0[0],f0[1],f0[2].map(r=>r&&[...r.slice(0,8),[],[]])]];
 const paths=b.paths.map(p=>cutPath(p,start-500,end+500));
 const life=b.life.map(l=>l.slice(0,l.filter((t,i)=>i%2===0&&t<=end+500).length*2));
 const unitHandles=new Set([
  ...connections.filter(r=>r[4]<0).map(r=>r[3]),
  ...flights.filter(r=>r[4]<0&&r[8]>0).map(r=>r[8]),
  ...casts.filter(c=>c[3]<0&&c[7]>0).map(c=>c[7])
 ]);
 const tracks=(d.creeps?.tracks||[]).filter(tr=>unitHandles.has(tr[0])&&tr[5]<=end&&tr[4]>=start);
 const cNames=tracks.map(tr=>d.creeps.names[tr[1]]);
 const creeps=tracks.length?{version:1,names:cNames,tracks:tracks.map((tr,i)=>[tr[0],i,...tr.slice(2)])}:undefined;
 const out={tag,id:d.id,heroNames,teams,mapBuild,duration,frames,events,
  battle:{version:1,names,casts,regions,flights,connections,channels,hits,moves,links:[],globals:[],life,paths}};
 if(creeps)out.creeps=creeps;
 return out;
}

function parseAudit(text){
 const hooks=new Map(),mods=[],open=new Map();
 for(const line of text.split('\n')){
  if(!line)continue;
  const f=line.split(' ');
  if(f[0]==='HOOK'){
   const tick=+f[1],t=+f[2],op=f[3],id=+f[4];
   if(op==='launch'){
    hooks.set(id,{id,launchTick:tick,launchMs:t,caster:+f[5],ox:+f[6],oy:+f[7],ex:+f[8],ey:+f[9],
     speed:+f[10],maxDist:+f[11],width:+f[12],turned:false,caught:false,victim:0,endMs:null});
   }else if(op==='turn'&&hooks.has(id)){
    const h=hooks.get(id);
    h.turned=true;h.turnTick=tick;h.turnMs=t;h.caught=f[5]==='1';h.victim=+f[6];
    h.cx=+f[7];h.cy=+f[8];h.unit=f[9];
   }else if(op==='end'&&hooks.has(id)){
    const h=hooks.get(id);
    h.endTick=tick;h.endMs=t;h.hasAnchor=f[5]==='1';h.ax=+f[6];h.ay=+f[7];
   }
  }else if(f[0]==='MOD'){
   const tick=+f[1],t=+f[2],op=f[3],name=f[4],serial=+f[5],parent=+f[6],caster=+f[7],ability=+f[8],dur=+f[9],stacks=+f[10];
   const key=name+'/'+serial+'/'+parent;
   if(op==='start'){
    const r={name,serial,parent,caster,ability,dur,stacks,tick,ms:t,end:null,unit:f[11],x:+f[12],y:+f[13],casterUnit:f[14]};
    mods.push(r);open.set(key,r);
   }else if(op==='end'&&open.has(key)){
    open.get(key).end=t;open.delete(key);
   }
  }
 }
 return {hooks,mods};
}

function verifyMatch(d,rawText){
 const b=d.battle,raw=parseAudit(rawText),m=load(d);
 checkVision(d,m,false);
 const api=m.run('BattleIndex'),p=m.index.p;
 for(const g of ['global','skill','item','state'])api.select(p,g,'all');
 const last=ms(d.duration)+1;
 const row={
  id:d.id,build:d.mapBuild,
  hookCasts:0,hookOut:0,hookRet:0,hookCatches:0,hookMisses:0,hookAlly:0,hookCreeps:0,hookRunes:0,hookMoves:0,hookMaxErr:0,
  disCasts:0,disChannels:0,disControls:0,disCreeps:0,disPullMoves:0,disMaxErr:0
 };
 const castsBySkill=k=>b.casts.map((c,i)=>[i,c]).filter(([,c])=>b.names[c[1]]===k);

 // 1. pudge_meat_hook: verify every flight, catch impact, connection and pull move against raw pudge_meathook + modifier_pudge_meat_hook
 const hookCasts=castsBySkill(hook);
 row.hookCasts=hookCasts.length;
 const flightsByCast=new Map(),regByCast=new Map(),conByCast=new Map(),movByCast=new Map();
 for(const f of b.flights)if(f[2]>=0&&b.names[f[2]]===hook&&f[5]===2){
  assert.ok(f[4]<0||f[4]!==f[3],d.id+' self-target hook flight @'+f[0]);
  if(!flightsByCast.has(f[6]))flightsByCast.set(f[6],[]);
  flightsByCast.get(f[6]).push(f);
 }
 for(const r of b.regions)if(b.names[b.casts[r[2]][1]]===hook)regByCast.set(r[2],r);
 for(const r of b.connections||[])if(b.names[b.casts[r[2]][1]]===hook)conByCast.set(r[2],r);
 for(const r of b.moves)if(b.names[b.casts[r[2]][1]]===hook)movByCast.set(r[2],r);

 const rawHookMod=raw.mods.filter(r=>r.name==='modifier_pudge_meat_hook');
 for(const [cid,c] of hookCasts){
  const fl=flightsByCast.get(cid)||[];
  assert.ok(fl.length>=1,d.id+' hook missing flight @'+c[0]);
  const out=fl.find(f=>f[18]>0),rets=fl.filter(f=>f[18]===0);
  assert.ok(out,d.id+' hook missing outgoing flight @'+c[0]);
  row.hookOut++;
  row.hookRet+=rets.length;
  const rh=raw.hooks.get(out[9]);
  assert.ok(rh,d.id+' hook raw particle missing '+out[9]);
  assert.ok(Math.abs(out[16]-rh.maxDist)<=1,d.id+' hook maxDist '+out[16]+' vs '+rh.maxDist);
  assert.equal(out[18],Math.round(rh.width),d.id+' hook latch width');
  row.hookMaxErr=Math.max(row.hookMaxErr,Math.abs(out[0]-Math.max(c[0],rh.launchMs)));
  assert.ok(Math.abs(out[0]-Math.max(c[0],rh.launchMs))<=70,d.id+' hook launch time');
  if(rh.turned){
   row.hookMaxErr=Math.max(row.hookMaxErr,Math.abs(out[1]-Math.max(out[0],rh.turnMs)));
   assert.ok(Math.abs(out[1]-Math.max(out[0],rh.turnMs))<=70,d.id+' hook turn time');
  }
  const reg=regByCast.get(cid);
  if(rh.caught){
   row.hookCatches++;
   assert.ok(reg&&(reg[9]&2048)&&reg[3]===rh.victim,d.id+' hook catch region @'+c[0]);
   const tag=reg.length>25?b.names[reg[25]]:null;
   if(tag==='dota_item_rune')row.hookRunes++;
   else if(tag&&tag.startsWith('npc_dota_creep_'))row.hookCreeps++;
   const team=d.teams[c[2]]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
   assert.equal(m.at(reg[0]/1000,enemy).areas.some(a=>a.cast===cid),false,d.id+' hook catch enemy leak');
  }else{
   row.hookMisses++;
   assert.ok(!reg,d.id+' miss hook must not emit catch region @'+c[0]);
   assert.ok(!conByCast.has(cid)&&!movByCast.has(cid),d.id+' miss hook must not emit conn/move');
  }
  const con=conByCast.get(cid);
  if(con){
   const [from,end,,handle,slot,cSer,tSer,tick,marker,clipped]=con;
   assert.equal(cSer,0,d.id+' hook conn casterSerial');
   assert.equal(marker,0,d.id+' hook conn marker');
   const v=rawHookMod.find(x=>x.serial===tSer&&x.parent===handle&&x.caster===c[5]);
   assert.ok(v,d.id+' hook raw mod '+tSer);
   const expectedEnd=v.end==null?last:Math.min(last,v.end);
   row.hookMaxErr=Math.max(row.hookMaxErr,Math.abs(end-expectedEnd));
   assert.ok(Math.abs(end-expectedEnd)<=70,d.id+' hook conn end');
   assert.equal(clipped,+(v.end==null),d.id+' hook conn clipped');
   if(slot>=0&&d.teams[slot]===d.teams[c[2]])row.hookAlly++;
   const enemy=d.teams[c[2]]===2?'dire':'rad';
   const mid=Math.floor((from+end-1)/2);
   assert.equal(m.at(mid/1000,enemy).connections.some(x=>x.cast===cid),false,d.id+' hook conn enemy leak');
  }
  if(movByCast.has(cid))row.hookMoves++;
 }

 // 2. pudge_dismember: verify channels, normal duration vs modifier_pudge_dismember, itemControls, pull moves
 const disCasts=castsBySkill(dismember);
 row.disCasts=disCasts.length;
 const rawDis=raw.mods.filter(r=>r.name==='modifier_pudge_dismember');
 const rawPull=raw.mods.filter(r=>r.name==='modifier_pudge_dismember_pull');
 const chByCast=new Map(),disMovByCast=new Map();
 for(const ch of b.channels)if(b.names[b.casts[ch[2]][1]]===dismember)chByCast.set(ch[2],ch);
 for(const mv of b.moves)if(b.names[b.casts[mv[2]][1]]===dismember)disMovByCast.set(mv[2],mv);

 for(const [cid,c] of disCasts){
  if(c[3]<0)row.disCreeps++;
  const ch=chByCast.get(cid);
  if(ch){
   row.disChannels++;
   const rm=rawDis.find(x=>x.caster===c[5]&&x.ability===c[6]&&Math.abs(x.ms-ch[0])<=70);
   if(rm&&rm.dur>0){
    const expNorm=ms(rm.dur);
    row.disMaxErr=Math.max(row.disMaxErr,Math.abs(ch[3]-expNorm));
    assert.ok(Math.abs(ch[3]-expNorm)<=2,d.id+' dismember normal '+ch[3]+' vs '+expNorm+' @'+ch[0]);
   }
   const mid=Math.floor((ch[0]+ch[1]-1)/2);
   const cue=m.at(mid/1000,'all').channels.find(x=>x.cast===cid&&!x.interrupted);
   assert.ok(cue&&cue.bar===true&&cue.normal===ch[3],d.id+' dismember bar cue @'+mid);
  }
  const mv=disMovByCast.get(cid);
  if(mv){
   row.disPullMoves++;
   const rp=rawPull.find(x=>x.caster===c[5]&&x.ability===c[6]&&Math.abs(x.ms-mv[0])<=100);
   assert.ok(rp,d.id+' dismember raw pull mod @'+mv[0]);
  }
 }
 for(const s of m.run('statuses').flat()){
  if(s.kind==='modifier_pudge_dismember'){
   assert.equal(api.category(s.kind,s.flags),'stun',d.id+' dismember category');
   if(s.control)row.disControls++;
  }
  if(s.kind==='modifier_pudge_dismember_pull'||s.kind==='modifier_pudge_meat_hook_followthrough'){
   assert.equal(api.category(s.kind,s.flags),'other',d.id+' helper mod excluded from stun badge: '+s.kind);
  }
 }
 return row;
}

function runFixtureTests(){
 const slices=Object.fromEntries(JSON.parse(fs.readFileSync(fixture,'utf8')).map(s=>[s.tag,s]));
 const api=load(slices.golden_combo).run('BattleIndex');
 assert.equal(api.category('modifier_pudge_meat_hook'),'stun');
 assert.equal(api.category('modifier_pudge_dismember'),'stun');
 assert.equal(api.category('modifier_pudge_dismember_pull'),'other');
 assert.equal(api.category('modifier_pudge_meat_hook_followthrough'),'other');
 assert.equal(api.category('modifier_pudge_meat_hook_reveal'),'other');
 assert.ok(Object.hasOwn(api.targetedChannels,dismember));

 // 1. Golden combo: 9166249995 19:08.533-19:11.767 (fog launch -> Weaver catch -> Pudge walk + pull -> landing -> Dismember pull -> target death)
 {
  const m=load(slices.golden_combo);
  // Outgoing flight at 19:08.800 (1148800ms): all view sees outgoing hook; Dire sees cast; Radiant sees nothing (Pudge in fog, mask=10).
  const outAll=m.at(1148.8,'all');
  const outFl=outAll.flights.find(f=>f.key===hook);
  assert.ok(outFl&&!outFl.retract&&outFl.cone&&outFl.cone[2]===100&&outFl.cone[3]===100,'golden outgoing flight');
  assert.equal(m.at(1148.8,'rad').flights.length,0,'rad view hides flights');
  assert.equal(m.at(1148.8,'rad').casts.some(c=>c.key===hook),false,'fogged Pudge hook cast hidden in rad view');
  assert.equal(m.at(1148.8,'dire').casts.some(c=>c.key===hook),true,'Dire sees own Pudge hook cast');

  // Catch impact at 19:09.000 (1149000ms)
  const catchAll=m.at(1149.0,'all');
  const imp=catchAll.areas.find(a=>a.key===hook&&a.impact);
  assert.ok(imp&&imp.target===4&&imp.ally===false&&Math.abs(imp.point[0]-23979)<2,'golden catch impact');
  assert.equal(m.at(1149.0,'rad').areas.some(a=>a.key===hook),false,'catch impact hidden in enemy rad view');
  assert.equal(m.at(1149.275,'all').areas.some(a=>a.key===hook&&a.impact),false,'catch impact expires after 275ms');

  // Mid-pull at 19:09.300 (1149300ms): return flight + connection + move active; Pudge walked north while Weaver pulls west
  const pullAll=m.at(1149.3,'all');
  const retFl=pullAll.flights.find(f=>f.key===hook&&f.retract);
  assert.ok(retFl&&retFl.target===4&&retFl.ally===false&&retFl.casterPoint&&retFl.targetPoint,'golden return flight');
  assert.ok(retFl.casterPoint[1]>18450,'Pudge moved north during pull');
  const pullConn=pullAll.connections.find(c=>c.key===hook);
  assert.ok(pullConn&&pullConn.target===4&&pullConn.ally===false,'golden pull connection');
  assert.ok(m.at(1149.3,'dire').connections.some(c=>c.key===hook),'Dire team view sees pull connection');
  assert.equal(m.at(1149.3,'rad').connections.some(c=>c.key===hook),false,'Rad enemy view hides pull connection');
  const pullMov=pullAll.moves.find(x=>x.key===hook);
  assert.ok(pullMov&&pullMov.ended===false&&pullMov.actor===4,'golden mid-pull move');

  // Landing lingers after 1149600 (e.g. 1149800): ended=true with final landing (23078, 18441)
  const landMov=m.at(1149.8,'all').moves.find(x=>x.key===hook);
  assert.ok(landMov&&landMov.ended===true&&landMov.dest[0]===23078&&landMov.dest[1]===18441,'golden hook landing marker');

  // Dismember live at 19:10.600 (1150600ms): horizontal bar on Pudge + locked control ring on Weaver + pull-in move
  const disAll=m.at(1150.6,'all');
  const ch=disAll.channels.find(c=>c.key===dismember&&!c.interrupted);
  assert.ok(ch&&ch.bar===true&&ch.normal===2750&&ch.target===4&&ch.targetPoint,'golden dismember bar');
  const ctl=disAll.itemControls.find(x=>x.key===dismember&&x.target===4&&!x.ended);
  assert.ok(ctl&&ctl.normal===2750&&ctl.remaining>2000&&ctl.remaining<2300,'golden dismember target ring');
  const disMov=disAll.moves.find(x=>x.key===dismember);
  assert.ok(disMov&&disMov.ended===true&&disMov.origin[1]===18441&&disMov.dest[1]===18473,'golden dismember 32u pull-in');
  // No duplicate stun badge from modifier_pudge_dismember_pull
  assert.equal(disAll.badges.get(4).filter(b=>b.key==='modifier_pudge_dismember_pull').length,0,'no duplicate pull badge');

  // Target dies at 19:11.767 -> channel ends at 19:11.800 with reason='target_dead' (not generic interrupted)
  const deadAll=m.at(1151.9,'all');
  const endCue=deadAll.channels.find(c=>c.key===dismember&&c.interrupted);
  assert.ok(endCue&&endCue.bar===true&&endCue.reason==='target_dead','golden dismember target_dead cue');
  assert.equal(deadAll.itemControls.some(x=>x.key===dismember&&!x.ended),false,'dead target has no live ring');

  // Rewind determinism: seek forward -> back -> forward must match exactly
  const snap1=JSON.stringify(m.at(1149.3,'all'));
  m.at(1151.9,'all');
  m.at(1148.8,'all');
  assert.equal(JSON.stringify(m.at(1149.3,'all')),snap1,'rewind determinism');

  // Filter disable test
  m.index.p.overrides['skill:'+hook]=false;
  assert.equal(m.at(1149.3,'all').flights.some(f=>f.key===hook),false,'hook filter off');
  assert.equal(m.at(1149.3,'all').connections.some(c=>c.key===hook),false,'hook conn filter off');
  m.index.p.overrides['skill:'+dismember]=false;
  assert.equal(m.at(1150.6,'all').channels.some(c=>c.key===dismember),false,'dismember filter off');
  assert.equal(m.at(1150.6,'all').itemControls.some(c=>c.key===dismember),false,'dismember ring filter off');
 }

 // 2. Empty miss + caster walked away (1568u return)
 {
  const m=load(slices.hook_miss);
  assert.ok(m.at(1789.8,'all').flights.some(f=>f.key===hook&&!f.retract),'miss outgoing');
  const ret=m.at(1790.5,'all').flights.find(f=>f.key===hook&&f.retract);
  assert.ok(ret&&ret.target===-1&&ret.targetHandle===0,'miss retract empty');
  assert.equal(m.at(1790.2,'all').areas.some(a=>a.key===hook),false,'miss has no impact');
  assert.equal(m.at(1790.5,'all').connections.length,0,'miss has no connection');
  assert.equal(m.at(1790.5,'all').moves.length,0,'miss has no move');
 }

 // 3. Ally save hook (Void Spirit in 9166249995)
 {
  const m=load(slices.hook_ally_save);
  const imp=m.at(1459.2,'all').areas.find(a=>a.key===hook&&a.impact);
  assert.ok(imp&&imp.ally===true&&imp.target===8,'ally catch impact');
  const ret=m.at(1459.5,'all').flights.find(f=>f.key===hook&&f.retract);
  assert.ok(ret&&ret.ally===true&&ret.target===8,'ally return flight');
  const conn=m.at(1459.5,'all').connections.find(c=>c.key===hook);
  assert.ok(conn&&conn.ally===true,'ally connection');
  const st=m.run('statuses')[8].find(s=>s.kind==='modifier_pudge_meat_hook');
  assert.ok(st&&st.benefit===true&&st.tag==='肉钩 · 救队友','ally status tag');
 }

 // 4. Neutral creep, lane creep, illusion, rune hooks
 {
  const mn=load(slices.hook_creep_neutral);
  const imp=mn.at(202.133,'all').areas.find(a=>a.key===hook&&a.impact);
  assert.equal(imp?.catchUnit,'npc_dota_creep_neutral','neutral catchUnit');
  const ret=mn.at(202.3,'all').flights.find(f=>f.key===hook&&f.retract);
  assert.ok(ret&&ret.target===-1&&ret.targetHandle>0&&ret.catchUnit==='npc_dota_creep_neutral','neutral retract');
  assert.ok(mn.index.unitsAt(202132,[]).some(u=>u.handle===ret.targetHandle),'neutral creep alive right before hook kill');
  assert.equal(mn.index.unitsAt(202133,[]).some(u=>u.handle===ret.targetHandle),false,'non-ancient neutral creep killed on hook impact');

  const ml=load(slices.hook_creep_lane);
  assert.equal(ml.at(942.533,'all').areas.find(a=>a.key===hook&&a.impact)?.catchUnit,'npc_dota_creep_lane','lane creep catchUnit');

  const mi=load(slices.hook_illusion);
  assert.equal(mi.at(466.333,'all').areas.find(a=>a.key===hook&&a.impact)?.catchUnit,'rubick','illusion catchUnit');

  const mr=load(slices.hook_rune);
  const rimp=mr.at(3030.334,'all').areas.find(a=>a.key===hook&&a.impact);
  assert.equal(rimp?.catchUnit,'dota_item_rune','rune catchUnit');
  const rret=mr.at(3030.6,'all').flights.find(f=>f.key===hook&&f.retract);
  assert.ok(rret&&rret.catchUnit==='dota_item_rune'&&rret.targetHandle>0,'rune retract');
 }

 // 5. Point-blank same-tick hook: catch impact present, no zero-length travel invented
 {
  const m=load(slices.hook_pointblank);
  assert.ok(m.at(1527.7,'all').areas.some(a=>a.key===hook&&a.impact&&a.target===4),'point-blank impact');
  assert.equal(m.at(1527.7,'all').flights.length,0,'point-blank does not invent flight');
 }

 // 6. Shard 1400-range hook, Enfeeble 910 lethal kill, Morphling hook, simultaneous Rubick 1720 + Pudge hooks
 {
  const ms1=load(slices.hook_shard_range);
  assert.ok(ms1.at(3336.5,'all').flights.some(f=>f.key===hook&&!f.retract),'shard 1400 hook flight');
  assert.equal(Math.round(slices.hook_shard_range.battle.flights.find(f=>f[18]>0)[16]),1400,'shard exact 1400 maxDist');

  const ml=load(slices.hook_lethal_enfeeble);
  assert.equal(Math.round(slices.hook_lethal_enfeeble.battle.flights.find(f=>f[18]>0)[16]),910,'enfeeble 910 maxDist');
  const lret=ml.at(1124.6,'all').flights.find(f=>f.key===hook&&f.retract);
  assert.ok(lret&&lret.target===3&&lret.targetPoint===null,'lethal hook kill dead targetPoint null');

  const mm=load(slices.hook_morphling);
  assert.ok(mm.at(2374.7,'all').flights.some(f=>f.key===hook&&f.actor===0),'morphling hook flight');

  const msim=load(slices.hook_simultaneous);
  assert.ok(msim.at(2939.85,'all').flights.filter(f=>f.key===hook).length>=2,'simultaneous Rubick+Pudge hooks');
 }

 // 7. Mid-pull hook detach (9169199959 cast 2924: Rubick caught at 2491934, breaks free at 2492200)
 {
  const m=load(slices.hook_escape_detach);
  const pulling=m.at(2492.05,'all').flights.find(f=>f.key===hook&&f.retract);
  assert.ok(pulling&&pulling.target===0&&pulling.ally===false,'detach leg 1 pulls Rubick (slot 0)');
  const emptyRet=m.at(2492.4,'all').flights.find(f=>f.key===hook&&f.retract);
  assert.ok(emptyRet&&emptyRet.target===-1&&emptyRet.targetHandle===0,'detach leg 2 retracts empty without self-target');
 }

 // 8. Dismember Lv20 3.50s full channel, early interrupt + Rubick 2.915s, creep Dismember
 {
  const mlv=load(slices.dismember_lv20);
  const ch=mlv.at(2265.5,'all').channels.find(c=>c.key===dismember&&!c.interrupted);
  assert.ok(ch&&ch.bar===true&&ch.normal===3500,'Lv20 3500ms dismember bar');
  assert.equal(mlv.at(2267.9,'all').channels.some(c=>c.key===dismember&&c.interrupted),false,'full 3.50s channel not interrupted');

  const mi=load(slices.dismember_interrupt);
  const intCue=mi.at(857.6,'all').channels.find(c=>c.key===dismember&&c.interrupted);
  assert.ok(intCue&&intCue.bar===true&&intCue.reason==='interrupted','early interrupt on live hero -> reason=interrupted');
  const rubCh=mi.at(863.0,'all').channels.find(c=>c.key===dismember&&!c.interrupted);
  assert.ok(rubCh&&rubCh.actor===3&&rubCh.normal===2915,'Rubick stolen Dismember normal=2915ms');

  const mc=load(slices.dismember_creep);
  const cCh=mc.at(2240.0,'all').channels.find(c=>c.key===dismember&&!c.interrupted);
  assert.ok(cCh&&cCh.bar===true&&cCh.target===-1&&cCh.targetHandle>0&&Array.isArray(cCh.targetPoint),'creep dismember live targetPoint');
 }

 // 9. Legacy replay fallback (no battle object)
 {
  const legacy=structuredClone(slices.golden_combo);
  delete legacy.battle;
  const m=load(legacy);
  assert.equal(m.index.enhanced,false,'legacy enhanced=false');
  assert.equal(m.at(1149.3,'all').flights.length,0,'legacy no crash');
 }
 console.log('PASS Pudge Meat Hook (launch/retract/miss/ally/creeps/rune/illusion/point-blank/Shard/Enfeeble/Morphling/Rubick/detach), Dismember (bar/target/pull/death/interrupt/Lv20/creep), vision and rewind');
}

const args=process.argv.slice(2);
if(args[0]==='--extract'){
 const dir=args[1];
 assert.ok(dir,'Usage: node scripts/test-battle-pudge.cjs --extract EXPORTS_DIR');
 const cache=new Map();
 const loadMatch=id=>{if(!cache.has(id))cache.set(id,JSON.parse(fs.readFileSync(path.join(dir,id+'.json'),'utf8')));return cache.get(id)};
 const out=sliceSpecs.map(([id,tag,a,b])=>extractSlice(loadMatch(id),tag,a,b));
 fs.writeFileSync(fixture,JSON.stringify(out)+'\n');
 console.log('Wrote',out.length,'Pudge fixture slices to',fixture);
}else if(args[0]==='--table'){
 const [,auditDir,exportDir]=args;
 assert.ok(auditDir&&exportDir,'Usage: node scripts/test-battle-pudge.cjs --table AUDIT_DIR EXPORTS_DIR');
 const files=fs.readdirSync(auditDir).filter(f=>f.endsWith('.txt')).sort();
 const header=['match','build','hook_casts','hook_out','hook_ret','hook_catches','hook_misses','hook_ally',
  'hook_creeps','hook_runes','hook_moves','hook_max_err_ms','dismember_casts','dismember_channels',
  'dismember_controls','dismember_creeps','dismember_pull_moves','dismember_max_err_ms'];
 console.log(header.join('\t'));
 for(const f of files){
  const id=f.replace(/\.txt$/,'');
  const d=JSON.parse(fs.readFileSync(path.join(exportDir,id+'.json'),'utf8'));
  const raw=fs.readFileSync(path.join(auditDir,f),'utf8');
  const r=verifyMatch(d,raw);
  console.log([r.id,r.build,r.hookCasts,r.hookOut,r.hookRet,r.hookCatches,r.hookMisses,r.hookAlly,
   r.hookCreeps,r.hookRunes,r.hookMoves,r.hookMaxErr,r.disCasts,r.disChannels,
   r.disControls,r.disCreeps,r.disPullMoves,r.disMaxErr].join('\t'));
 }
}else{
 runFixtureTests();
}
