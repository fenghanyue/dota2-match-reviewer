// Run without arguments for recorded Lion ability scenarios (offline CI).
// --extract DIR rebuilds scripts/fixtures/battle/lion.json from full exports.
// --table AUDIT_DIR EXPORTS_DIR verifies full exports against LionAudit raw DEM logs.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('./test-battle.cjs');
const {cutPath}=require('./test-battle-connections.cjs');
const fixture=path.join(__dirname,'fixtures/battle/lion.json');
const impale='lion_impale',voodoo='lion_voodoo',drain='lion_mana_drain',finger='lion_finger_of_death';
const lionSkills=new Set([impale,voodoo,drain,finger]);
const ms=s=>Math.round(s*1000);

// Real 7.42 DEM windows covering all four active Lion abilities and edge cases.
const sliceSpecs=[
 ['9166249949','impale_cone',2835000,2838500],       // 47:15.500 3-spike +600 range Impale + stun
 ['9166599927','impale_rubick',1754000,1757500],     // 29:14.567 Rubick stolen Impale w/ Curiosity width
 ['9166249949','voodoo_aoe',2346000,2351000],        // 39:06.433 AoE Hex hits Dazzle + Razor
 ['9166249949','voodoo_miss',3245500,3247000],       // 54:05.867 Empty AoE Hex miss -> no circle
 ['9167599923','voodoo_purge',2138000,2141000],      // 35:39.567 Dispelled Hex on Puck
 ['9166249949','drain_shard',2458800,2462500],       // 40:59.100 Shard 3-target Drain (SB + Razor + Wolf) + immunity
 ['9166249949','drain_single',438500,441000],        // 07:18.867 Non-Shard single-target Drain (casterSerial=0)
 ['9166599927','drain_ally',753000,757500],          // 12:33.567 Ally Mana Drain (Lion -> PA)
 ['9166249949','finger_lotus',3242500,3245500],      // 54:03.067 Scepter Finger + splash + Lotus reflection + 54:03.333 hits
 ['9166249949','finger_soulbind',2767800,2769500],   // 46:08.267 Soulbind double Finger + Lotus reflection
 ['9169499989','finger_rubick',3140000,3142000]      // 52:20.500 Rubick stolen Scepter Finger w/ Curiosity AoE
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
  if(lionSkills.has(k)&&c[0]>=start&&c[0]<=end)addCast(i);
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
 const channels=(b.channels||[]).filter(r=>keepCast.has(r[2])).map(r=>{
  const x=r.slice();x[2]=keepCast.get(x[2]);return x;
 });
 const hits=(b.hits||[]).filter(h=>lionSkills.has(b.names[h[1]])&&h[0]>=start&&h[0]<=end).map(h=>{
  const x=h.slice();x[1]=intern(b.names[x[1]]);
  if(x[13]>=0)x[13]=keepCast.has(x[13])?keepCast.get(x[13]):-1;
  return x;
 });
 const events=d.events.filter(e=>{
  const t=ms(e[1]);
  if(e[5]==='modifier_lion_finger_of_death_kill_counter'&&t<=end)return true;
  if(e[5]==='modifier_item_lotus_orb_active'&&t>=start-7000&&t<=end)return true;
  return t>=start-500&&t<=end&&((e[5]&&/^modifier_lion_/.test(e[5]))||lionSkills.has(e[5])||lionSkills.has(e[9]));
 });
 const m=load(d),f0=m.run('frames[frameIndex(frames,'+start/1000+')]');
 const frames=[[f0[0],f0[1],f0[2].map(r=>r&&[...r.slice(0,8),[],[]])]];
 const paths=b.paths.map(p=>cutPath(p,start-500,end+500));
 const life=b.life.map(l=>l.slice(0,l.filter((t,i)=>i%2===0&&t<=end+500).length*2));
 const unitHandles=new Set(connections.filter(r=>r[4]<0).map(r=>r[3]));
 const tracks=(d.creeps?.tracks||[]).filter(tr=>unitHandles.has(tr[0])&&tr[5]<=end&&tr[4]>=start);
 const cNames=tracks.map(tr=>d.creeps.names[tr[1]]);
 const creeps=tracks.length?{version:1,names:cNames,tracks:tracks.map((tr,i)=>[tr[0],i,...tr.slice(2)])}:undefined;
 const out={tag,id:d.id,heroNames,teams,mapBuild,duration,frames,events,
  battle:{version:1,names,casts,regions,flights,connections,channels,hits,moves:[],links:[],globals:[],life,paths}};
 if(creeps)out.creeps=creeps;
 return out;
}

function parseAudit(text){
 const impales=new Map(),mods=[],fingerParts=[];
 const open=new Map();
 for(const line of text.split('\n')){
  if(!line)continue;
  const f=line.split(' ');
  if(f[0]==='IMPALE'){
   const tick=+f[1],t=+f[2],op=f[3],id=+f[4];
   if(op==='start')impales.set(id,{id,tick,ms:t,source:+f[5],speed:+f[6],dist:+f[7],fowRadius:+f[8],x:+f[9],y:+f[10],end:null});
   else if(impales.has(id))impales.get(id).end=t;
  }else if(f[0]==='FINGER_PART'){
   fingerParts.push({tick:+f[1],ms:+f[2],id:+f[3],binding:+f[4],victim:+f[5],chain:+f[6],
    bindUnit:f[7],victimUnit:f[10],chainUnit:f[13]});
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
 return {impales,mods,fingerParts};
}

function verifyMatch(d,rawText){
 const b=d.battle,raw=parseAudit(rawText),m=load(d);
 const api=m.run('BattleIndex'),p=m.index.p;
 for(const g of ['global','skill','item','state'])api.select(p,g,'all');
 const last=ms(d.duration)+1;
 const row={
  id:d.id,build:d.mapBuild,
  impaleCasts:0,impaleFlights:0,impaleWidthOk:0,impaleConeCasts:0,impaleStuns:0,
  voodooCasts:0,voodooControls:0,voodooAoeAreas:0,voodooDispel:0,voodooMaxErr:0,
  drainCasts:0,drainLegs:0,drainMultiCasts:0,drainAllyLegs:0,drainImmunity:0,drainMaxErr:0,
  fingerCasts:0,fingerPrimary:0,fingerSplash:0,fingerReflected:0,fingerHits:0,fingerMaxErr:0
 };
 const castsBySkill=k=>b.casts.map((c,i)=>[i,c]).filter(([,c])=>b.names[c[1]]===k);

 // 1. lion_impale: check every linear projectile against CreateLinearProjectile fowRadius + stun badge
 const impaleCasts=castsBySkill(impale);
 row.impaleCasts=impaleCasts.length;
 const impaleFlights=b.flights.filter(f=>f[2]>=0&&b.names[f[2]]===impale&&f[5]===2);
 const flightsByCast=new Map();
 for(const f of impaleFlights){
  if(!flightsByCast.has(f[6]))flightsByCast.set(f[6],[]);
  flightsByCast.get(f[6]).push(f);
 }
 for(const [cid,c] of impaleCasts){
  const fl=flightsByCast.get(cid)||[];
  if(fl.length>=3)row.impaleConeCasts++;
  for(const f of fl){
   row.impaleFlights++;
   const r=raw.impales.get(f[9]);
   assert.ok(r,d.id+' impale raw missing '+f[9]);
   assert.ok(Math.abs(Math.hypot(f[12],f[13])-2800)<1,d.id+' impale speed');
   if(r.fowRadius>0){
    assert.ok(Math.abs(f[18]-r.fowRadius)<=1&&f[18]===f[19],d.id+' impale width '+f[18]+' vs '+r.fowRadius+' @'+f[0]);
    row.impaleWidthOk++;
   }
  }
 }
 for(const s of m.run('statuses').flat()){
  if(s.kind==='modifier_lion_impale'){
   assert.equal(api.category(s.kind,s.flags),'stun',d.id+' impale category');
   row.impaleStuns++;
  }
 }

 // 2. lion_voodoo: verify timed controls against raw modifier_lion_voodoo + AoE circle privacy & corroboration
 const voodooCasts=castsBySkill(voodoo);
 row.voodooCasts=voodooCasts.length;
 const rawVoodoo=raw.mods.filter(r=>r.name==='modifier_lion_voodoo');
 for(const s of m.run('statuses').flat()){
  if(s.kind!=='modifier_lion_voodoo')continue;
  assert.equal(api.category(s.kind,s.flags),'stun',d.id+' voodoo category');
  if(!s.control)continue;
  row.voodooControls++;
  const start=ms(s.from),end=ms(s.end),c=b.casts[s.control.cast];
  const rev=s.control.role==='reverse';
  const match=rawVoodoo.filter(v=>v.tick===c[8]&&v.caster===c[rev?7:5]&&
   (rev?v.parent===c[5]:s.control.aoe?true:v.parent===c[7])&&
   Math.abs(v.ms-start)<=70);
  if(!match.length){
   const samePacketEnd=d.events.some(e=>e[0]===c[8]&&e[2]==='modifier_remove'&&
    e[5]==='modifier_lion_voodoo'&&e[4]===d.heroNames[s.target]);
   assert.ok(samePacketEnd&&end-start<=70,d.id+' voodoo raw @'+start);
  }else{
   const v=match.find(x=>x.unit==='npc_dota_hero_'+d.heroNames[s.target])||match[0];
   row.voodooMaxErr=Math.max(row.voodooMaxErr,Math.abs(v.ms-start));
   if(v.end!=null){
    row.voodooMaxErr=Math.max(row.voodooMaxErr,Math.abs(v.end-end));
    assert.ok(Math.abs(v.end-end)<=70,d.id+' voodoo end err @'+start);
   }
  }
  if(s.purged)row.voodooDispel++;
  const mid=Math.min(ms(d.duration),Math.floor((start+end-1)/2));
  if(mid>=start&&m.index.alive(s.target,mid)){
   assert.ok(m.at(mid/1000,'all').itemControls.some(x=>x.key===voodoo&&x.target===s.target&&!x.ended),
    d.id+' voodoo map ring @'+mid);
  }
 }
 for(const r of b.regions){
  const c=b.casts[r[2]];
  if(b.names[c[1]]!==voodoo)continue;
  row.voodooAoeAreas++;
  assert.ok(r[0]===r[1]&&(r[9]&2048)&&r[6]>=250,d.id+' voodoo aoe region');
  const enemy=d.teams[c[2]]===2?'dire':'rad';
  assert.ok(m.at(r[0]/1000,'all').areas.some(a=>a.cast===r[2]&&a.impact&&a.radius===r[6]),d.id+' voodoo aoe all');
  assert.equal(m.at(r[0]/1000,enemy).areas.some(a=>a.cast===r[2]),false,d.id+' voodoo aoe enemy leak');
  assert.equal(m.at((r[0]+275)/1000,'all').areas.some(a=>a.cast===r[2]),false,d.id+' voodoo aoe end');
 }

 // 3. lion_mana_drain: verify every connection leg against raw modifier_lion_mana_drain & strict enemy hiding
 const drainCasts=castsBySkill(drain);
 row.drainCasts=drainCasts.length;
 const rawDrain=raw.mods.filter(r=>r.name==='modifier_lion_mana_drain');
 const rawImm=raw.mods.filter(r=>r.name==='modifier_lion_mana_drain_immunity');
 row.drainImmunity=rawImm.length;
 const legsByCast=new Map();
 for(const r of b.connections||[]){
  if(b.names[b.casts[r[2]][1]]!==drain)continue;
  if(!legsByCast.has(r[2]))legsByCast.set(r[2],[]);
  legsByCast.get(r[2]).push(r);
 }
 for(const [cid,legs] of legsByCast){
  const c=b.casts[cid],team=d.teams[c[2]]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
  if(legs.length>1)row.drainMultiCasts++;
  for(const r of legs){
   row.drainLegs++;
   const [from,end,,handle,slot,cSer,tSer,tick,marker,clipped]=r;
   assert.equal(marker,0,d.id+' drain marker');
   const v=rawDrain.find(x=>x.serial===tSer&&x.parent===handle&&x.caster===c[5]&&x.ability===c[6]);
   assert.ok(v,d.id+' drain raw leg '+tSer);
   assert.equal(tick,c[8],d.id+' drain tick');
   assert.equal(from,Math.max(c[0],v.ms),d.id+' drain start');
   const expectedEnd=v.end==null?last:Math.min(last,v.end);
   row.drainMaxErr=Math.max(row.drainMaxErr,Math.abs(end-expectedEnd));
   assert.ok(Math.abs(end-expectedEnd)<=70,d.id+' drain end '+end+' vs '+expectedEnd);
   assert.equal(clipped,+(v.end==null),d.id+' drain clipped');
   if(cSer>0){
    const imm=rawImm.find(x=>x.serial===cSer&&x.parent===c[5]&&x.ability===c[6]);
    assert.ok(imm,d.id+' drain immunity serial '+cSer);
   }
   const ally=slot>=0&&d.teams[slot]===d.teams[c[2]];
   if(ally)row.drainAllyLegs++;
   const mid=Math.floor((from+end-1)/2);
   assert.equal(m.at(mid/1000,enemy).connections.some(x=>x.cast===cid),false,d.id+' drain enemy leak');
   assert.equal(m.at((from-1)/1000,'all').connections.some(x=>x.cast===cid&&x.handle===handle),false,d.id+' drain premature');
   assert.equal(m.at(end/1000,'all').connections.some(x=>x.cast===cid&&x.handle===handle),false,d.id+' drain linger');
  }
 }

 // 4. lion_finger_of_death: verify every beam region against raw Finger particles + 0.25s modifier
 const fingerCasts=castsBySkill(finger);
 row.fingerCasts=fingerCasts.length;
 const rawFingerMod=raw.mods.filter(r=>r.name==='modifier_lion_finger_of_death');
 for(const r of b.regions){
  const c=b.casts[r[2]];
  if(b.names[c[1]]!==finger)continue;
  const splash=!!(r[9]&256);
  const reflected=r.length>25&&b.names[r[25]]==='item_lotus_orb';
  if(splash)row.fingerSplash++;else row.fingerPrimary++;
  if(reflected)row.fingerReflected++;
  const mod=rawFingerMod.find(x=>x.serial===r[15]&&x.parent===r[3]);
  assert.ok(mod,d.id+' finger raw mod '+r[15]);
  const expectedEnd=mod.end==null?last:Math.min(last,mod.end);
  row.fingerMaxErr=Math.max(row.fingerMaxErr,Math.abs(r[1]-expectedEnd));
  assert.ok(Math.abs(r[1]-expectedEnd)<=70,d.id+' finger end');
  assert.ok(raw.fingerParts.some(fp=>fp.tick===c[8]&&fp.victim===r[3]&&fp.binding===mod.caster&&
   (splash?fp.chain!==fp.binding:fp.chain===fp.binding)),d.id+' finger particle @'+r[0]);
  const mid=Math.floor((r[0]+r[1]-1)/2);
  const live=m.at(mid/1000,'all').areas.find(a=>a.cast===r[2]&&a.owner===r[3]&&!!a.secondary===splash);
  assert.ok(live&&live.axis&&live.reflected===reflected,d.id+' finger beam render @'+mid);
  assert.equal(m.at((r[0]-1)/1000,'all').areas.some(a=>a.cast===r[2]&&a.owner===r[3]),false,d.id+' finger premature');
  assert.equal(m.at(r[1]/1000,'all').areas.some(a=>a.cast===r[2]&&a.owner===r[3]),false,d.id+' finger linger');
 }
 row.fingerHits=b.hits.filter(h=>b.names[h[1]]===finger).length;
 return row;
}

function runFixtureTests(){
 const slices=Object.fromEntries(JSON.parse(fs.readFileSync(fixture,'utf8')).map(s=>[s.tag,s]));
 const card=(m,t,j,side='all')=>m.run('seekTime='+t+';view="'+side+'";statusIcons('+j+')');

 // 1. 3-spike +600 range Impale & stun badge (9166249949 @ 47:15.500)
 {
  const m=load(slices.impale_cone),api=m.run('BattleIndex');
  const s=m.at(2835.6,'all');
  const spikes=s.flights.filter(f=>f.key===impale);
  assert.equal(spikes.length,3,'3-spike impale must show 3 linear flights');
  for(const f of spikes)assert.deepEqual([...f.cone.slice(2)],[140,140]);
  // Verify modifier_lion_impale classifies as stun and appears on hit victim
  const stunHit=slices.impale_cone.events.find(e=>e[2]==='modifier_add'&&e[5]==='modifier_lion_impale');
  assert.ok(stunHit,'impale stun event present');
  assert.equal(api.category('modifier_lion_impale',0),'stun');
  const st=m.at(stunHit[1]+.2,'all');
  const victim=slices.impale_cone.heroNames.indexOf(stunHit[4]);
  assert.ok(st.badges.get(victim)?.some(b=>b.key==='modifier_lion_impale'&&b.rank===1));
 }

 // 2. Rubick stolen Impale with Curiosity AoE width > 140 (9166599927 @ 29:14.567)
 {
  const m=load(slices.impale_rubick);
  const fl=slices.impale_rubick.battle.flights.find(f=>f[5]===2);
  assert.ok(fl&&fl[18]>140&&fl[18]===fl[19],'Rubick Curiosity impale width > 140');
  const live=m.at((fl[0]+100)/1000,'all').flights.find(f=>f.key===impale);
  assert.ok(live&&live.cone[2]===fl[18]);
 }

 // 3. AoE Hex hitting Dazzle + Razor (9166249949 @ 39:06.433) + fog privacy + rewind
 {
  const d=slices.voodoo_aoe,m=load(d),api=m.run('BattleIndex');
  assert.equal(api.category('modifier_lion_voodoo',4),'stun','Hex must override silence flag');
  assert.ok(api.chosen(m.index.p,'skill',voodoo),'lion_voodoo enabled in default skill mode');
  const at=2346.5,all=m.at(at,'all'),dire=m.at(at,'dire'),rad=m.at(at,'rad');
  assert.equal(all.areas.filter(a=>a.key===voodoo&&a.impact&&a.radius===250).length,1);
  assert.equal(dire.areas.filter(a=>a.key===voodoo&&a.impact&&a.radius===250).length,1);
  assert.equal(rad.areas.filter(a=>a.key===voodoo).length,0,'enemy view must never see AoE Hex click circle');
  const hexes=all.itemControls.filter(x=>x.key===voodoo&&!x.ended);
  assert.deepEqual(Array.from(hexes,x=>x.target).sort((a,b)=>a-b),[2,4],'Dazzle (2) & Razor (4) both hexed');
  assert.ok(hexes.find(x=>x.target===2).normal>hexes.find(x=>x.target===4).normal,'per-target status resistance duration');
  // Rewind consistency
  m.at(2349.5,'all');m.at(2346.0,'all');
  assert.deepEqual(m.at(at,'all').itemControls,all.itemControls);
  // Hidden caster in fog: enemy sees only generic stun badge, no Hex countdown or AoE circle
  const fog=structuredClone(d);
  fog.battle.casts[0][4]=10; // Dire only
  for(const e of fog.events)if(e[5]==='modifier_lion_voodoo')e[10]=10;
  const fm=load(fog);
  assert.equal(fm.at(at,'rad').itemControls.length,0);
  assert.equal(fm.at(at,'rad').areas.length,0);
  assert.equal(fm.at(at,'rad').badges.get(2)[0].skill,null);
 }

 // 4. Empty AoE Hex miss -> NO AoE circle (9166249949 @ 54:05.867)
 {
  const m=load(slices.voodoo_miss);
  assert.equal(slices.voodoo_miss.battle.regions.length,0);
  assert.equal(m.at(3245.9,'all').areas.length,0);
  assert.equal(m.at(3245.9,'all').itemControls.length,0);
 }

 // 5. Dispelled Hex (9167599923 @ 35:39.567)
 {
  const m=load(slices.voodoo_purge);
  const live=m.at(2139.0,'all').itemControls.filter(x=>x.key===voodoo&&!x.ended);
  assert.equal(live.length,1);
  assert.ok(live[0].remaining>1500,'live countdown must not predict future dispel');
  const after=m.at(2139.65,'all').itemControls.filter(x=>x.key===voodoo);
  assert.equal(after.length,1);
  assert.ok(after[0].ended&&after[0].purged,'dispelled Hex shows purged state');
 }

 // 6. Shard 3-target Mana Drain (9166249949 @ 40:59.100: SB + Razor + Giant Wolf) + immunity + vision + layers
 {
  const m=load(slices.drain_shard),api=m.run('BattleIndex');
  assert.ok(api.chosen(m.index.p,'skill',drain),'lion_mana_drain enabled in default skill mode');
  const at=2459.5,all=m.at(at,'all'),dire=m.at(at,'dire'),rad=m.at(at,'rad');
  const beams=all.connections.filter(x=>x.key===drain);
  assert.equal(beams.length,3,'Shard drains 3 targets simultaneously');
  assert.deepEqual(Array.from(beams,x=>x.target).sort((a,b)=>a-b),[-1,3,4]);
  assert.ok(beams.every(x=>x.ally===false));
  assert.equal(dire.connections.filter(x=>x.key===drain).length,3,'caster team sees all 3 beams');
  assert.equal(rad.connections.filter(x=>x.key===drain).length,0,'enemy team never sees connections');
  assert.ok(all.badges.get(5)?.some(b=>b.key==='modifier_lion_mana_drain_immunity'&&b.rank===4),'Shard immunity buff badge');
  // Neutral layer hides only Giant Wolf beam
  m.index.p.layers.neutrals=false;
  assert.equal(m.at(at,'all').connections.filter(x=>x.key===drain).length,2);
  m.index.p.layers.neutrals=true;
  // Independent break times: Giant Wolf ends at 2461534 while Razor + SB continue to 2461600
  assert.equal(m.at(2461.55,'all').connections.filter(x=>x.key===drain).length,2);
  assert.equal(m.at(2461.6,'all').connections.filter(x=>x.key===drain).length,0);
 }

 // 7. Non-Shard single-target Mana Drain (casterSerial=0) + malformed rejection + legacy fallback
 {
  const d=slices.drain_single,m=load(d);
  assert.equal(d.battle.connections[0][5],0,'non-Shard casterSerial is 0');
  assert.equal(m.at(439.2,'all').connections.filter(x=>x.key===drain).length,1);
  const broken=structuredClone(d);
  broken.battle.connections[0][6]=0;
  assert.throws(()=>load(broken),/connections/);
  const legacy=structuredClone(d);
  delete legacy.battle;
  assert.equal(load(legacy).at(439.2,'all').connections.length,0);
 }

 // 8. Ally Mana Drain (9166599927 @ 12:33.567 Lion -> PA)
 {
  const m=load(slices.drain_ally);
  const beams=m.at(754.0,'all').connections.filter(x=>x.key===drain);
  assert.equal(beams.length,1);
  assert.equal(beams[0].ally,true,'ally Mana Drain flagged ally=true');
  const pa=slices.drain_ally.heroNames.indexOf('phantom_assassin');
  assert.match(card(m,754.0,pa),/传蓝/);
 }

 // 9. Scepter Finger + splash + Lotus reflection (9166249949 @ 54:03.067) + 3 hero hits at 54:03.333 + Punch + Kill Counter
 {
  const m=load(slices.finger_lotus);
  assert.equal(m.at(3243.066,'all').areas.filter(a=>a.key===finger).length,0,'no beam before cast');
  const mid=m.at(3243.2,'all');
  const beams=mid.areas.filter(a=>a.key===finger);
  const prim=beams.filter(a=>!a.secondary&&!a.reflected);
  const splash=beams.filter(a=>a.secondary&&!a.reflected);
  const reflPrim=beams.filter(a=>!a.secondary&&a.reflected);
  const reflSplash=beams.filter(a=>a.secondary&&a.reflected);
  assert.equal(prim.length,1);assert.equal(prim[0].radius,325);
  assert.equal(splash.length,3,'Faceless Void + 2 illusions splashed');
  assert.equal(reflPrim.length,1);assert.equal(reflPrim[0].radius,325);
  assert.equal(reflSplash.length,1,'Lotus reflected Scepter splash onto siege creep');
  // 0.25s later at 54:03.334: beams gone, 3 hero damages settle
  const settle=m.at(3243.334,'all');
  assert.equal(settle.areas.filter(a=>a.key===finger).length,0,'beams end at damage settle');
  const fHits=settle.hits.filter(h=>h.key===finger);
  assert.equal(fHits.length,3,'3 hero hits settle at 54:03.333 (SB, Void, reflected Lion)');
  assert.deepEqual(Array.from(fHits,h=>[h.actor,h.target]).sort(),[[3,5],[5,1],[5,3]]);
  // Fist of Death buff & Kill Counter (38 stacks) in Lion details
  assert.ok(settle.badges.get(5)?.some(b=>b.key==='modifier_lion_finger_punch'&&b.rank===4));
  const detailHtml=card(m,3243.4,5);
  assert.match(detailHtml,/死亡之指 · 重拳/);
  assert.match(detailHtml,/38 层/);
  // Rewind consistency
  assert.deepEqual(m.at(3243.2,'all').areas.filter(a=>a.key===finger),beams);
 }

 // 10. Soulbind double Finger + Lotus reflection (9166249949 @ 46:08.267)
 {
  const m=load(slices.finger_soulbind);
  const beams=m.at(2768.35,'all').areas.filter(a=>a.key===finger);
  assert.equal(beams.filter(a=>!a.reflected).length,2,'Soulbind creates 2 primary beams');
  assert.equal(beams.filter(a=>a.reflected).length,1,'Spirit Breaker Lotus reflects Soulbound Finger');
 }

 // 11. Rubick stolen Scepter Finger with Curiosity splash bonus > 325 (9169499989 @ 52:20.500)
 {
  const m=load(slices.finger_rubick);
  const r=slices.finger_rubick.battle.regions.find(x=>slices.finger_rubick.battle.names[slices.finger_rubick.battle.casts[x[2]][1]]===finger&&!(x[9]&256));
  assert.ok(r&&r[6]>325,'Rubick stolen Scepter Finger splash radius includes Curiosity bonus: '+r?.[6]);
  assert.ok(m.at((r[0]+100)/1000,'all').areas.some(a=>a.key===finger&&a.radius===r[6]));
 }

 console.log('PASS Lion Earth Spike, Hex (AoE/dispel/privacy), Mana Drain (Shard/ally/single), Finger of Death (Scepter/Lotus/Soulbind/Rubick/details) and rewind');
}

function main([action,...args]){
 if(!action)return runFixtureTests();
 if(action==='--extract'){
  const dir=args[0];assert.ok(dir,'--extract EXPORTS_DIR');
  const cache=new Map();
  const rows=sliceSpecs.map(([id,tag,start,end])=>{
   if(!cache.has(id))cache.set(id,JSON.parse(fs.readFileSync(path.join(dir,id+'.json'),'utf8')));
   return JSON.stringify(extractSlice(cache.get(id),tag,start,end));
  });
  fs.writeFileSync(fixture,'[\n'+rows.join(',\n')+'\n]\n');
  return runFixtureTests();
 }
 assert.ok(action==='--table'&&args.length>=2,'--table AUDIT_DIR EXPORTS_DIR');
 const [auditDir,...inputs]=args;
 const files=inputs.flatMap(p=>fs.statSync(p).isDirectory()?fs.readdirSync(p).filter(f=>/^\d+\.json$/.test(f)).map(f=>path.join(p,f)):[p]);
 console.log(['比赛','构建','尖刺施放','尖刺弹道','核宽通过','三道施放','尖刺眩晕','妖术施放','妖术受控','范围妖术圈','妖术驱散','妖术最大差ms','吸蓝施放','吸蓝连线','多目标施放','友方传蓝','魔晶免控','吸蓝最大差ms','指施放','主光束','神杖溅射','莲花反弹','指命中英雄','指最大差ms'].join('\t'));
 for(const file of files.sort()){
  const id=path.basename(file,'.json');
  const raw=fs.readFileSync(path.join(auditDir,id+'.out'),'utf8');
  const r=verifyMatch(JSON.parse(fs.readFileSync(file,'utf8')),raw);
  console.log([r.id,r.build,r.impaleCasts,r.impaleFlights,r.impaleWidthOk,r.impaleConeCasts,r.impaleStuns,
   r.voodooCasts,r.voodooControls,r.voodooAoeAreas,r.voodooDispel,r.voodooMaxErr,
   r.drainCasts,r.drainLegs,r.drainMultiCasts,r.drainAllyLegs,r.drainImmunity,r.drainMaxErr,
   r.fingerCasts,r.fingerPrimary,r.fingerSplash,r.fingerReflected,r.fingerHits,r.fingerMaxErr].join('\t'));
 }
}
main(process.argv.slice(2));
