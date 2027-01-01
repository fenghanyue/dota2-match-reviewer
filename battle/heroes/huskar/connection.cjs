'use strict';
const assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const fs=require('node:fs'),path=require('node:path');
const {cutPath}=require('../../../scripts/battle-tests/records.cjs');
const key='huskar_life_break',source='modifier_huskar_life_break_charge';
const {chargeClocks,testChargeClocks}=require('./charge-clock.cjs');
const rank=1,sample=['9166249949',key,1297800,6914843,'牺牲'];
function extract(folder,[id,key,t,handle]){
 const file=ext=>fs.readFileSync(path.join(folder,id+'.'+ext),'utf8');
 const d=JSON.parse(file('json')),b=d.battle;
 const chosen=b.connections.find(r=>r[3]===handle&&r[0]<=t&&t<r[1]&&b.names[b.casts[r[2]][1]]===key);
 assert.ok(chosen,id+' missing recorded connection');
 const c=b.casts[chosen[2]].slice(0,20);c[1]=0;
 const rows=b.connections.filter(r=>r[2]===chosen[2]).map(r=>[r[0],r[1],0,...r.slice(3)]);
 const end=Math.max(...rows.map(r=>r[1]));
 const actors=new Set([c[2],...rows.map(r=>r[4])]);
 const tracks=d.creeps.tracks.filter(r=>rows.some(a=>a[3]===r[0]&&r[5]<=a[0]&&a[0]<r[4]));
 const names=tracks.map(r=>d.creeps.names[r[1]]);
 const {heroNames,teams,mapBuild,duration}=d;
 const replay={id,heroNames,teams,mapBuild,duration,frames:[],events:[],scores:[0,0],
  creeps:{version:1,names,tracks:tracks.map((r,i)=>[r[0],i,...r.slice(2)])},
  battle:{version:1,names:[key],casts:[c],connections:rows,regions:[],flights:[],channels:[],moves:[],
   links:[],hits:[],globals:[],life:b.life.map((r,i)=>actors.has(i)?r:[]),
   paths:b.paths.map((r,i)=>actors.has(i)?cutPath(r,c[0],end):[])}};
 const states=file('motion').split('\n').filter(s=>{
  const [tick,ms,,,,,caster,ability]=s.split(' ').map(Number);
  return caster===c[5]&&ability===c[6]&&tick>=c[8]&&ms<=end+100;
 });
 const shots=file('shot').split('\n').filter(s=>{
  const [tick,,packet]=s.split(' ',3).map(Number);
  return rows.some(r=>r[7]===tick&&r[8]===packet);
 });
 return {replay,states,shots};
}
function test(d,states,shots,check){
 const [id,k,at,handle]=sample;
 assert.equal(d.id,id);
 const result=check(d,states.join('\n'),shots.join('\n'))[k];
 assert.equal(result.casts,1);assert.equal(result.misses.length,0);
 assert.ok(result.unitMarkers>0);
 const player=load(d),read=t=>player.at(t/1000).connections;
 const first=read(at);
 assert.equal(first.length,1);
 assert.equal(first[0].handle,handle);
 assert.equal(player.at(at/1000).flights.length,0);
 assert.ok(player.index.unitsAt(at).every(u=>!u.targeted));
 assert.equal(result.slow,1);
 assert.equal(read(1297699).length,0);
 assert.equal(read(1297700).length,1);
 assert.equal(read(1298133).length,0);
 assert.deepEqual(read(at),first);
 for(const [column,value] of [[1,0],[2,99],[3,16777215],[4,99],[5,0],[7,-1],[8,0.5],[9,2]]){
  const broken=structuredClone(d);
  broken.battle.connections[0][column]=value;
  assert.throws(()=>load(broken),/connections/);
 }
 testChargeClocks(d,check,states,shots);
 const old=structuredClone(d);
 delete old.battle.connections;
 assert.equal(load(old).at(at/1000).connections.length,0);
}
function begin({d,b,states,stats,tracked,tracks,markers,used,last,index,current}){
 const clocks=chargeClocks(d);
 function cast(i,c){
  const k=key;
  const row=stats[k]??={casts:0,stolen:0,bound:0,segments:0,heroes:0,units:0,others:0,retargets:0,
   switches:0,overlap:0,markers:0,unitMarkers:0,clipped:0,shown:0,checks:0,slow:0,misses:[],unseen:[]};
  row.casts++;
  if(c[10]&1)row.stolen++;
  const ref=s=>s.caster===c[5]&&s.ability===c[6];
  const own=states.filter(s=>s.key===source&&ref(s)&&s.parent===s.caster&&s.tick===c[8]);
  const segments=tracked.filter(r=>r[2]===i).sort((a,b)=>a[0]-b[0]);
  if(own.length===1)row.bound++;
  if(!segments.length){
   let reason=own.length?'有自身状态，缺唯一目标或有效时长':'同帧自身状态数 '+own.length;
   row.misses.push([c[8],c[0],c[7],reason]);
   return;
  }
  assert.equal(own.length,1,d.id+' '+k+' source '+c[8]);
  const owner=own[0],team=d.teams[c[2]]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
  if(segments.length>1)row.switches++;
  for(const [j,r] of segments.entries()){
   const [from,end,,handle,slot,serial,recipient,tick,marker,clipped]=r;
   const label=[d.id,k,c[8],tick,handle].join(' ');
   row.segments++;
   assert.equal(serial,owner.serial,label);
   assert.ok(from>=owner.ms&&from>=c[0]&&end>from,label);
   if(j){
    assert.ok(segments[j-1][1]<=from,label);
    if(segments[j-1][3]!==handle)row.retargets++;
   }
   let target=owner,targetUnit='—';
   assert.equal(tick,owner.tick,label);
   assert.equal(recipient,0);
   assert.ok(marker>0,label);
   if(c[7]>0)assert.equal(handle,c[7],label);
   // The charge state tracks Huskar himself. Only the matching slow
   // identifies the recipient's unit type, e.g. a Tombstone zombie.
   const slows=states.filter(s=>s.key==='modifier_huskar_life_break_slow'&&ref(s)&&s.parent===handle&&
      s.ms>=from&&Math.abs(s.ms-end)<=100);
   if(slows.length)row.slow++;
   if(slows.length===1)targetUnit=slows[0].unit;
   assert.equal(from,Math.max(c[0],target.ms),label);
   const next=segments[j+1]?.[0]??Infinity;
   if(next<target.end&&next<owner.end)row.overlap++;
   const until=Math.min(owner.end,target.end,next);
   assert.equal(end,Math.min(last,until),label+' endpoint');
   assert.equal(clipped,+(until>last-1),label+' clip');
   if(clipped)row.clipped++;
   const occupant=t=>tracks.get(handle)?.find(u=>u[5]<=t&&t<u[4]);
   const unit=occupant(from);
   if(slot>=0)row.heroes++;else if(unit)row.units++;else row.others++;
   if(marker){
    const id=tick+'/'+marker,p=markers.get(id);
    assert.ok(p&&!used.has(id)&&p.to===handle&&p.ms===target.ms,label+' packet');
    used.add(id);row.markers++;
    if(occupant(p.ms))row.unitMarkers++;
    assert.ok(Math.hypot(p.x-target.x,p.y-target.y)<65,label+' origin');
   assert.equal(p.speed,1200,label);
    assert.ok(!b.flights.some(f=>f[9]===marker&&f[5]===1&&Math.abs(f[0]-from)<=70),label+' duplicate flight');
   }
   let seen=false;
   // Keep the original entity probes and counters. The log can close
   // the visible connection one or two ticks before that entity expires.
   const removed=clocks.get(r);
   assert.ok(Number.isInteger(removed),label+' clock');
   const original=[...new Set([from,Math.floor((from+end-1)/2),end-1])];
   const edges=[from+1,removed-1,removed,removed+1];
   const times=[...original,...edges,...edges.slice().reverse(),from];
   for(const [n,t] of times.entries()){
    const player=index.hero(c[2],t,'all');
    const creep=unit&&unit===occupant(t)&&index.unitsAt(t).find(u=>u.handle===handle);
    const to=slot>=0?index.hero(slot,t,'all'):creep?[creep.x,creep.y]:null;
    const rows=current(t,i);
    assert.equal(rows.length,from<=t&&t<removed&&player&&to?1:0,label+' shown '+t);
    assert.equal(current(t,i,enemy).length,0,label+' other team');
    if(n<original.length)row.checks++;
    if(!rows.length)continue;
    if(n<original.length)seen=true;
    const [link]=rows;
    assert.equal(link.handle,handle,label);
    assert.deepEqual([...link.origin],[...player]);
    assert.deepEqual([...link.dest],[...to]);
    if(creep){
     assert.equal(current(t,i,team).length,1,label+' own team');
     const layer=creep.kind<4?'lanes':'neutrals';
     index.p.layers[layer]=false;
     assert.equal(current(t,i).length,0,label+' hidden creep');
     index.p.layers[layer]=true;
    }
   }
   if(seen)row.shown++;else row.unseen.push([tick,from,handle,targetUnit]);
   for(const t of [end,from-1])if(t>=0)
    assert.ok(current(t,i).every(q=>q.from!==from),label+' stale segment');
   const pref='skill:'+k;
   index.p.overrides[pref]=false;
   assert.equal(current(from,i).length,0,label+' hidden skill');
   delete index.p.overrides[pref];
  }
 }
 return {cast};
}
module.exports={key,rank,sample,extract,test,begin};
