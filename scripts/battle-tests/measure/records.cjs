'use strict';
const assert=require('node:assert/strict');
const {digest,inc,when}=require('./helpers.cjs');
const {legacy}=require('./sessions.cjs');
function records(ctx,game){
 const {roster,edgeCases,trees,unknown}=ctx;
 const {d,b,model,group,blind,id,full,get,located,valid,inGame,hero,rules}=game;
 const towers=JSON.stringify([...d.towers,...d.fountains].map(e=>e.slice(1,4)).sort());
 const landmarks=d.towers.length===22&&d.fountains.length===4&&
  digest(towers)==='4a479a15b2ff79cb5c6f70e8fdd370643cf6e86cb49fd1998f919ae5636f96c8';
 let outside=0,offscreen=0,unknownTalents=0;
 const projection=model.run('Replay.replayMap(data)');
 for(const [i,h] of d.heroNames.entries()){
  const r=roster.get(h);
  assert.ok(r,id+' unknown hero '+h);
  if(!r.sample)r.sample=when(id,0);
  r.games++;r.builds.add(d.mapBuild);r.blind+=Number(blind);
  assert.ok([2,3].includes(d.teams[i]),id+' missing team');
 }
 const seenItems=new Set(),seenSkills=new Set(),prev=[];
 const equipped=(k,time)=>{
  if(k&&!seenItems.has(k)){seenItems.add(k);get('item_'+k,time,'held')}
 };
 for(const [,time,units] of d.frames)for(let j=0;j<units.length;j++){
  const a=units[j],prior=prev[j];
  if(!a)continue;
  if(a[2]>0&&projection){
   const [x,y]=projection.project(a[0],a[1]),overflow=Math.max(-x,-y,x-100,y-100);
   if(overflow>0){
    outside++;
    // At 412 CSS pixels the full-map icon has a radius of at least
    // 10.5 px. Record every crossing separately from fully off-screen pins.
    const offset=overflow*4.12;
    if(offset>10.5)offscreen++;
    edgeCases.push([id,d.mapBuild,d.heroNames[j],time,a[0],a[1],offset.toFixed(3)]);
   }
  }
  if(a[8]!==prior?.[8])for(const k of a[8]||[])equipped(k,time);
  if(a[19]!==prior?.[19])for(const k of a[19]||[])equipped(k,time);
  if(a[20]!==prior?.[20])equipped(a[20]?.[0],time);
  if(a[9]!==prior?.[9])for(const skill of a[9]||[]){
   const k=skill?.[0];
   if(k&&!seenSkills.has(k)){seenSkills.add(k);get(k,time,'equipped')}
  }
  prev[j]=a;
 }
 const upgrades=Array.from({length:d.heroNames.length},()=>[]);
 for(const [tick,time,player,key] of d.skillUpgrades){
  if(!key)continue;
  get(key,time,'learned');
  if(!key.startsWith('special_bonus_')||key===legacy.attributes)continue;
  if(!trees.get(d.heroNames[player])?.has(key))unknownTalents++;
  upgrades[player].push([tick,key]);
 }
 for(const k of d.itemKeys||[])if(k)get('item_'+k,null,'dictionary');
 for(const k of d.skillKeys||[])if(k)get(k,null,'dictionary');
 for(const [,t,,k] of d.purchases||[])if(k)get('item_'+k,t,'bought');
 // The 19-game baseline counts the combat log by hero name. Pair as a
 // multiset so repeated casts in one tick can never cover for missing ones.
 let ability=0,item=0,damage=0;
 const raw=new Map(),token=(tick,k,actor)=>[tick,k,actor].join('/');
 for(const e of d.events){
  const [tick,t,kind,actor,target,k]=e;
  if(!inGame(tick))continue;
  if(kind==='damage'&&hero(target)&&e[6]>0)damage++;
  if(kind==='modifier_add'&&e[9]&&hero(target))get(e[9],t,'applications');
  if(!k)continue;
  if(kind==='damage'&&hero(target)&&e[6]>0)get(k,t,'damage');
  if(!['ability','item'].includes(kind)||!hero(actor))continue;
  if(kind==='ability')ability++;else item++;
  const s=get(k,t,'logs'),q=token(tick,k,d.heroNames.indexOf(actor));
  if(target)inc(s,'targetNames');
  if(!raw.has(q))raw.set(q,[]);
  raw.get(q).push({k,t});
 }
 for(const a of b.actions||[]){
  const k=b.names[a[1]],s=get(k,a[0]/1000,'independent');
  located(k,a[0]/1000);
  assert.ok(a[3]>0&&a[4]>0);
  if(a[5]<2){
   inc(s,a[5]?'autoOn':'autoOff');
   assert.ok(a[6]===-1&&a[8]===0);
  }else rules.requireStep(k,'action')(a,s);
 }
 for(const e of d.extraDamage||[])if(inGame(e[0])&&d.heroNames[e[3]]&&e[5]>0){
  damage++;
  if(e[4])get(e[4],e[1],'damage');
 }
 for(const list of model.run('statuses'))for(const s of list){
  if(!s.skill||!valid(s.from)||s.stackOnly)continue;
  const x=get(s.skill,s.from,'states');
  if(Number.isFinite(s.removed)){inc(x,'removed');if(s.purged)inc(x,'purged')}
  if(s.end>s.from&&Number.isFinite(s.end)){inc(x,'intervals');located(s.skill,s.from)}
 }
 // Unresolved non-roster casts and spells without an attribution stay
 // outside of the roster-log denominator and are itemised independently.
 for(const [reason,label,unit,time,n] of b.diagnostics.unassigned||[]){
  unknown.push([id,group,reason,label,unit,time,n]);
  if(reason==='unresolvedCaster'&&label)inc(get(label,time/1000),'unknownActor',n);
 }
 if(full){
  for(const name of ['unresolvedCaster','linearNoSpell','trackingNoSpell']){
   const n=(b.diagnostics.unassigned||[]).reduce((sum,r)=>sum+(r[0]===name?r[4]:0),0);
   assert.equal(n,b.diagnostics[name]||0,id+' '+name+' diagnostic rows');
  }
 }
 return {landmarks,outside,offscreen,unknownTalents,projection,upgrades,ability,item,damage,raw,token};
}
module.exports={records};
