'use strict';
module.exports=function verifyMatch(
 {parseAudit,load,checkVision,ms,hook,assert,dismember},
 d,rawText){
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
};
