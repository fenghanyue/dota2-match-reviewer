'use strict';
module.exports=function verifyMatch(
 {parseAudit,load,ms,impale,assert,voodoo,drain,finger},
 d,rawText){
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
};
