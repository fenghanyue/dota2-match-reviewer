// Rebuild the version inventory and evidence tables from local exports.
// Works without a DEM or network connection. See docs/BATTLE_REPLAY.md.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const crypto=require('node:crypto'),assert=require('node:assert/strict');
const {load}=require('./test-battle.cjs');
const {auditInnates,columns:innateColumns}=require('./battle-innates.cjs');
const innateRows=[];
const {checkFields}=require('./battle-evidence.cjs');
const {checkVision}=require('./check-battle-vision.cjs');
const {mergeStatuses,statusTable}=require('./battle-timing.cjs');
const timing=new Map(),mapChecks=[];
const {auditMap,signatures,mapColumns}=require('./battle-mechanics.cjs');
const patch='7.42',root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(f,'utf8');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const json=k=>JSON.parse(read(path.join(__dirname,k+'-'+patch+'.json')));
const catalog=json('catalog'),meta=json('battle-behavior'),items=json('items-coverage');
const sheets=json('skills-coverage').officialHeroPageAbilities;
const talents=vm.runInNewContext(read(path.join(root,'web/talents.js'))+'\nTalentData');
const fixture=f=>read(path.join(__dirname,'fixtures','battle',f+'.csv')).trim().split(/\r?\n/).slice(1).map(line=>line.split(','));
const manifest=new Map(fixture('samples').map(([group,id,build,sha,ability,item,damage])=>[id,{group,build,sha,ability,item,damage}]));
const baseline=new Map(fixture('baseline-19').map(([k,...rest])=>[k,rest]));
const special=['BattleRules','BattleExport'].map(f=>read(path.join(root,'parser',f+'.java'))).join('\n');
const sorted=m=>[...m.keys()].sort();
const unique=a=>[...new Set(a)].sort();
const list=a=>unique(a).join('|');
const empty=()=>Object.create(null);
const totals=rows=>{
 const s=empty();
 for(const row of rows)for(const [k,n] of Object.entries(row))s[k]=(s[k]||0)+n;
 return s;
};
const inc=(r,k,n=1)=>{r[k]=(r[k]||0)+n};
const table=(head,rows)=>[head,...rows].map(r=>r.map((v,i)=>{
 const value=String(v??'').replace(/[\t\r\n]+/g,' ').trim();
 return !value&&i===r.length-1?'—':value;
}).join('\t')).join('\n')+'\n';
const when=(id,time)=>{
 const ms=Math.round(Math.abs(time)*1000);
 return id+'@'+(time<0?'-':'')+Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');
};
const tag=k=>k.startsWith('item_')?'物品':k.startsWith('special_bonus_')?'天赋':'技能';
const roster=new Map(),definitions=new Map(),variants=new Map(),trees=new Map();
const roleFlags=[[2,'被动'],[4,'无目标'],[8,'单位'],[16,'点地'],[32,'范围'],[128,'引导'],[512,'开关'],[4096,'自动施放']];
const outliers=new Map(),summonRows=[],samples=[],edgeCases=[],unknown=[],switches=[],proofs=[],views=[],errors=[],cohorts=new Map(),byKey=new Map();
function entry(k,type=tag(k)){
 if(!definitions.has(k))definitions.set(k,{k,type,name:'',origins:new Set(),owners:new Set(),aliases:[],roles:[],forms:new Set(),games:new Set(),sample:'',event:'',builds:new Set(),stats:empty()});
 return definitions.get(k);
}
function form(row,name){
 if(!variants.has(row.k))variants.set(row.k,new Map());
 const forms=variants.get(row.k);
 if(!forms.has(name))forms.set(name,{total:0,blind:0,confirmation:0,radiusTest:0,point:0,flight:0,unit:0,checked:0,passed:0,sample:''});
 return forms.get(name);
}
function register(){
 for(const [hero,v] of Object.entries(catalog.heroes)){
  roster.set(hero,{...v,games:0,builds:new Set(),sample:'',blind:0});
  for(const [,a,b] of talents.tree(hero))for(const talent of [a,b]){
   const row=entry(talent.key);
   row.name=talent.name;row.owners.add(hero);row.origins.add('天赋树');
   if(!trees.has(hero))trees.set(hero,new Set());
   trees.get(hero).add(talent.key);
  }
  for(const [k,roles] of Object.entries(sheets[hero])){
   const row=entry(k);row.owners.add(hero);row.origins.add('英雄页');
   row.roles.push(...roles);
  }
 }
 for(const [type,entries] of Object.entries({ability:catalog.abilities,item:catalog.items})){
  const key=k=>type==='item'?'item_'+k:k;
  for(const [k,v] of Object.entries(entries)){
   const row=entry(key(k));
   if(!row.name)row.name=v.name;
   row.origins.add('目录');
  }
  for(const [alias,target] of Object.entries(catalog.aliases[type])){
   const row=definitions.get(key(target));
   if(row&&alias!==target)row.aliases.push(alias);
  }
 }
 for(const [tier,keys] of Object.entries(items.neutralTiers))for(const k of keys)entry('item_'+k).roles.push('中立'+tier+'级');
 for(const k of items.enchantments)entry('item_'+k).roles.push('中立附魔');
 for(const k of items.excludedUnnamedInternalKeys)entry('item_'+k).roles.push('未命名');
 for(const [k,[raw,max,innate,branches,traits]] of Object.entries(meta)){
  const row=entry(k),b=BigInt(raw);
  row.origins.add(k.startsWith('item_')?'物品页':'技能定义');
  for(const [flag,title] of roleFlags)if(b&BigInt(flag))row.roles.push(title);
  if(innate)row.roles.push('先天');
  row.roles.push(...traits);
  if(row.type==='技能')for(let n=1;n<=max;n++)row.forms.add('等级'+n);
  if(b&512n){row.forms.add('开');row.forms.add('关')}
  for(const t of branches)row.forms.add(t);
  for(const t of row.forms)form(row,t);
 }
 for(const k of baseline.keys())entry(k).origins.add('19局');
}
// A queued order is a candidate. Its point can differ from the final
// direction, and a point cast can subsequently acquire a unit in the log.
const aimRows=[];
function recordAim(d,group){
 const b=d.battle,rows=new Map(),lion='lion_impale',lines=new Map();
 for(const f of b.flights)if(f[5]===2&&b.names[f[2]]===lion&&f[6]>=0){
  if(!lines.has(f[6]))lines.set(f[6],[]);
  lines.get(f[6]).push(f);
 }
 for(const [i,c] of b.casts.entries()){
  const k=b.names[c[1]],dual=(Number(meta[k]?.[0])&24)===24;
  if(!dual&&k!=='monkey_king_boundless_strike')continue;
  if(!rows.has(k))rows.set(k,{dual,total:0,point:0,unit:0,hero:0,other:0,pointLog:0,single:0,triple:0,
   pointFan:0,unitFan:0,fan:0,deviation:0});
  const s=rows.get(k);
  s.total++;
  if(c[11]===5){
   s.point++;
   if(c[16]>0&&(c[16]&1))s.pointLog++;
  }else if(c[11]===6){
   s.unit++;
   if(c[16]>0&&(c[16]&3)===3&&c[7]>0)s[c[3]>=0?'hero':'other']++;
  }
  if(k!==lion)continue;
  const paths=lines.get(i)||[];
  if(paths.length===1)s.single++;
  if(paths.length!==3)continue;
  s.triple++;
  if(c[11]===5)s.pointFan++;
  if(c[11]===6)s.unitFan++;
  const [p]=paths;
  if(new Set(paths.map(f=>f[9])).size!==3||
     !paths.every(f=>f[7]===c[5]&&f[0]===p[0]&&f[1]===p[1]&&f[10]===p[10]&&f[11]===p[11]&&
     f[16]>0&&f[16]===p[16]&&Math.abs(Math.hypot(f[12],f[13])-2800)<.5))continue;
  // Include the gap across -180/180 degrees, then discard the largest gap.
  const [a,x,z]=paths.map(f=>Math.atan2(f[13],f[12])*180/Math.PI).sort((a,b)=>a-b);
  const gaps=[x-a,z-x,360+a-z].sort((a,b)=>a-b);
  const error=Math.max(Math.abs(gaps[0]-15),Math.abs(gaps[1]-15));
  s.deviation=Math.max(s.deviation,error);
  if(error<.01)s.fan++;
 }
 for(const [k,s] of [...rows].sort(([a],[b])=>a<b?-1:a>b?1:0)){
  aimRows.push([d.id,group,k,s.dual?'单位或点地':'点地',s.total,s.point,s.unit,s.total-s.point-s.unit,
   s.hero,s.other,s.unit-s.hero-s.other,s.pointLog,s.single,s.triple,s.pointFan,s.unitFan,s.fan,
   s.triple?s.deviation.toFixed(6):'']);
 }
}
function inspect(file,full){
 const text=fs.readFileSync(file),d=JSON.parse(text),id=String(d.id),info=manifest.get(id);
 const group=info?.group||'other',blind=group==='blind',ref=group==='reference';
 if(samples.some(row=>row[0]===id))throw Error('Duplicate match '+id);
 const b=d.battle;
 assert.equal(b?.version,1,id+' requires a fresh battle export');
 const model=load(d),rows=new Map(),earliest=new Map(),evidence=new Map();
 // Keep status counters out of the cast, damage and removal counts.
 for(const line of auditInnates(d,group,model.index)){
  const [,,key,owner,,,,spans,first]=line,row=entry(key);
  assert.ok(meta[key]?.[2]&&row.owners.has(owner),id+' invalid innate source '+key);
  innateRows.push(line);
  row.origins.add('DEM');row.builds.add(d.mapBuild);row.games.add(id);
  if(!row.sample)row.sample=when(id,first/1000);
  inc(row.stats,'innateSpans',spans);
 }
 proofs.push(...checkFields(d,model));
 views.push(checkVision(d,model,full||process.env.REPLAY_BOUNDARY_VISION==='1'));
 mergeStatuses(timing,group,d,model);
 const tested=new Uint8Array(b.casts.length);
 const coverage=auditMap(d,model,group,mapChecks,tested);
 recordAim(d,group);
 const duration=d.duration,valid=t=>Number.isFinite(t)&&t>=0&&t<=duration;
 // The comparison uses the inclusive game-rules ticks, including logs
 // arriving at the final tick whose timestamps are one tick later.
 const inGame=tick=>tick>=d.startTick&&tick<=d.endTick;
 const hero=k=>d.heroNames.indexOf(k)>=0;
 function get(k,t,field){
  if(!rows.has(k))rows.set(k,empty());
  const s=rows.get(k);
  if(field)inc(s,field);
  if(Number.isFinite(t)&&(!earliest.has(k)||earliest.get(k)>t))earliest.set(k,t);
  return s;
 }
 function located(k,t){
  if(!evidence.has(k)||evidence.get(k)>t)evidence.set(k,t);
 }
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
  if(!key.startsWith('special_bonus_')||key==='special_bonus_attributes')continue;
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
  }else if(k==='item_sphere'){
   inc(s,'blocks');
   assert.ok(a[5]===2&&a[6]===-1&&a[8]===0);
   assert.ok(!b.casts.some(c=>c[8]===a[7]&&c[6]===a[4]));
  }else if(k==='zuus_lightning_hands'){
   inc(s,'lightning');
   assert.ok(a[5]===2&&a[6]>=0&&a[6]!==a[2]&&a[8]===0);
   const [ms,,actor,,,,target,tick]=a;
   assert.ok(b.hits.some(h=>h[0]===ms&&h[7]===tick&&h[2]===actor&&h[3]===target&&
    b.names[h[1]]==='zuus_arc_lightning'&&(h[12]&512)));
   assert.ok(d.events.some(e=>e[0]===tick&&e[2]==='damage'&&e[3]===d.heroNames[actor]&&
    e[4]===d.heroNames[target]&&e[5]===null&&e[6]>0&&Math.round(e[1]*1000)===ms));
   assert.ok(!b.casts.some(c=>c[8]===tick&&c[2]===actor&&b.names[c[1]]==='zuus_arc_lightning'));
  }else{
   inc(s,a[5]===2?'strike':'shuriken');
   assert.ok(a[6]>=0&&a[8]>0&&a[2]!==a[6]);
  }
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
 // One row per switch, including clones, rapid repeats, inventory
 // changes, level-ups and deaths. Never search for a frame with a
 // convenient delta: choose both neighbours by packet tick alone.
 const treadCasts=b.casts.filter(c=>b.names[c[1]]==='item_power_treads');
 const statNames=['力量','智力','敏捷'];
 const repeated=new Map(),lastSwitch=new Map();
 for(const c of treadCasts){
  const old=lastSwitch.get(c[6]);
  if(old&&c[6]>0&&c[8]-old[8]<20){
   repeated.set(old,true);repeated.set(c,true);
  }
  lastSwitch.set(c[6],c);
 }
 const beforeTick=t=>{
  let lo=0,hi=d.frames.length;
  while(lo<hi){
   const m=(lo+hi)>>>1;
   if(d.frames[m][0]<t)lo=m+1;
   else hi=m;
  }
  return lo-1;
 };
 lastSwitch.clear();
 for(const c of treadCasts){
  const j=c[2],tick=c[8],t=c[0]/1000,s=get('item_power_treads',t);
  const x=d.frames[beforeTick(tick)],y=d.frames[beforeTick(tick+2)+1];
  const before=x?.[2]?.[j],after=y?.[2]?.[j];
  const prev=lastSwitch.get(c[6]);
  const rotation=prev&&c[6]>0?((prev[20]+1)%3===c[20]?'顺序一致':'顺序待查'):'首次';
  lastSwitch.set(c[6],c);
  let reason='',hp='',mp='';
  if(j<0)reason='非选中主体';
  else if(repeated.has(c))reason='相邻切换不足20帧';
  else if(!before||!after)reason='缺相邻帧';
  else if(before[2]<=0||after[2]<=0)reason='经过死亡';
  else if(before[6]!==after[6])reason='等级变化';
  else if([8,19].some(field=>String(before[field])!==String(after[field])))reason='装备变化';
  else{
   hp=after[3]-before[3];mp=Math.round(after[5]-before[5]);
   const expected=[[200,0],[-200,120],[0,-120]][c[20]];
   const match=!!expected&&hp===expected[0]&&mp===expected[1];
   if(match)inc(s,'statCheck'+c[20]);
   else inc(s,'statDrift');
   reason=match?'一致':'待查';
  }
  if(rotation==='顺序待查')inc(s,'rotationDrift');
  switches.push([id,group,d.heroNames[j]||b.names[c[23]],c[0],statNames[c[20]]||'未知',hp,mp,reason,rotation,
   x?.[0],tick,y?.[0],c[6]]);
 }
 const facts=b.casts.map(()=>new Set()),key=c=>b.names[c[1]];
 const victims=b.casts.map(()=>new Set()),controlled=b.casts.map(()=>new Set());
 const parents=new Map();
 for(const z of b.regions)if(z[3]>0){
  if(!parents.has(z[3]))parents.set(z[3],[]);
  parents.get(z[3]).push(z);
 }
 for(const l of b.links){
  if(!l[4]||!parents.has(l[4]))continue;
  const candidates=parents.get(l[4]).filter(z=>z[0]<=l[0]+70&&l[0]<=z[1]+70&&
   b.casts[z[2]][5]===l[7]&&key(b.casts[z[2]])===b.names[l[8]]);
  if(candidates.length!==1)continue;
  const i=candidates[0][2];
  victims[i].add(l[1]);
  if(['modifier_enigma_black_hole_pull','modifier_faceless_void_chronosphere_freeze'].includes(b.names[l[2]]))
   controlled[i].add(l[1]);
 }

 const child=(r,f)=>{
  const c=b.casts[r[2]];
  assert.ok(c,id+' missing cast '+r[2]);
  facts[r[2]].add(f);
  return get(key(c),r[0]/1000);
 };
 const bodies=new Map();
 for(const z of b.regions){
  const s=child(z,'point'),f=facts[z[2]];
  inc(s,'areas');
  // Orbit records its expanding radius here, Arena its wall contacts.
  if(!['luna_lunar_orbit','mars_arena_of_blood'].includes(key(b.casts[z[2]])))
   inc(s,'waves',z[12].length/4);
  if(z[9]&16){
   inc(s,'entities');f.add('summon');
   const name=key(b.casts[z[2]]),type=b.names[z[25]]||'未取到具体单位名',path=name+'/'+type;
   if(!bodies.has(path))bodies.set(path,{name,type,casts:new Set(),units:new Set(),total:0,moved:0,
    clipped:0,start:z[0],events:0,ms:0});
   const item=bodies.get(path);
   item.total++;item.casts.add(z[2]);item.units.add(z[3]);
   item.start=Math.min(item.start,z[0]);
   item.events+=z[11].length/4;
   item.ms+=z[1]-z[0];
   if(z[9]&4096)item.clipped++;
   for(let j=0;j<z[11].length;j+=4){
    if(z[11][j+1]===Math.round(z[4])&&z[11][j+2]===Math.round(z[5]))continue;
    item.moved++;
    break;
   }
  }
  if(z[9]&32)f.add('following');
  if(z[9]&2048)inc(s,'instant');
  if(z[9]&4096)inc(s,'clipped');
  if(z[24]>=0&&!(z[9]&(16|32|512|131072))){
   inc(s,'orderedPoints');inc(s,'clickDistance',z[24]);
   if(z[24]>=1000)inc(s,'offsetPoints');
  }
  if(z[6]>0){f.add('radius');inc(s,'sized')}
  if(z[9]&4){f.add('particleSize');inc(s,'verifiedSize')}
  if(z[19]>=0){
   inc(s,'pairs');inc(s,'distance',z[19]);
   s.worst=Math.max(s.worst||0,z[19]);
   if(z[19]>=1000)inc(s,'badCenter');
  }
  if(z[20]>0&&z[21]>0){
   inc(s,'radiusPairs');inc(s,'difference',Math.abs(z[20]-z[21]));
   if(Math.abs(z[20]-z[21])>.05)inc(s,'badRadius');
  }
 }
 for(const r of b.channels)inc(child(r,'channeled'),'channels');
 for(const r of b.moves){
  const s=child(r,'moved');inc(s,'moves');
  if(r[10]&2)inc(s,'launchCP');
  if(r[3]===-1)inc(s,'otherMoves');
  // On these displacements column 9 is the target handle, not a click offset.
  if(r[9]>=0&&!(r.length===12&&/^(magnataur|mars)_/.test(key(b.casts[r[2]])))){
   inc(s,'orderedMoves');
   if(r[9]>100000)inc(s,'offsetMoves');
  }
 }
 for(const r of b.flights){
  if(r[5]===0)continue;
  const k=b.names[r[2]],s=get(k,r[0]/1000,'legs');
  located(k,r[0]/1000);
  if(r[5]===2)inc(s,'linearSegments');
  if(r[5]!==2&&r[15]===2)inc(s,'dodged');
  if(r[5]===2?r[20]&4096:r[15]===5)inc(s,'clippedFlights');
  if(r[6]<0){inc(s,'unboundFlights');continue}
  const f=facts[r[6]],cast=b.casts[r[6]];
  // Escape Act can launch short Impalement daggers when the box opens.
  // Require both the native flag and the matching radial launch point.
  if(r[5]===2&&(r[20]&8192)){
   const speed=Math.hypot(r[12],r[13]);
   assert.ok(k==='ringmaster_impalement'&&key(cast)==='ringmaster_the_box'&&
    r[3]===cast[2]&&r[7]===cast[5]&&r[16]>0&&r[16]<=1320&&speed>=1&&
    b.regions.some(z=>z[2]===r[6]&&(z[9]&2048)&&Math.abs(z[0]-r[0])<=70&&z[6]>=225&&
     Math.hypot(r[10]-z[4]-32*r[12]/speed,r[11]-z[5]-32*r[13]/speed)<=2),'box dagger');
  }else assert.equal(key(cast),k,'flight key');
  f.add('flight');f.add(r[5]===2?'linear':'tracking');
 }
 for(const r of b.hits){
  const k=b.names[r[1]],s=get(k,r[0]/1000,'hits');
  if(r[13]>=0){
   inc(s,'boundHits');
   const cast=b.casts[r[13]];
   if(k==='luna_lucent_beam'&&key(cast)==='luna_eclipse'){
    assert.ok(b.diagnostics.lunaEvidence===1&&d.heroNames[r[2]]==='luna'&&
      r[2]===cast[2]&&r[3]>=0&&r[0]>=cast[0]&&r[9]>0&&!(r[12]&(32|128)),'Eclipse beam');
   }else if(k==='enchantress_impetus'&&key(cast)==='enchantress_bunny_hop'){
    // Sproink attacks carry Impetus damage. Require the recorded arrival
    // of the same attack at the same target and millisecond.
    assert.ok(d.heroNames[r[2]]==='enchantress'&&r[2]===cast[2]&&r[3]>=0&&r[9]>0&&
     b.flights.some(f=>f[5]===0&&f[6]===r[13]&&f[3]===r[2]&&f[7]===cast[5]&&f[8]===r[8]&&
      f[4]===r[3]&&f[1]===r[0]&&f[15]===4&&b.names[f[2]]===k),'Sproink attack');
   }else assert.equal(key(cast),k,'hit key');
   if(r[3]>=0)victims[r[13]].add(r[3]);
  }
  if(r[3]>=0)inc(s,'heroHits');else inc(s,'relayHits');
  located(k,r[0]/1000);
 }
 for(const [i,c] of b.casts.entries()){
  const k=key(c),s=get(k,c[0]/1000,'instances'),flags=c[10],f=facts[i],definition=entry(k);
  located(k,c[0]/1000);
  if(c[2]<0){
   inc(s,'otherUnit');
   if(c[24]>=0){
    assert.ok(d.heroNames[c[24]]&&b.names[c[23]],'controlled unit identity');
    inc(s,'unitOwner');
   }
  }
  if(c[20]>=0&&c[20]<=2)inc(s,'attribute');
  if(victims[i].size)inc(s,'affectedPairs',victims[i].size);
  if(controlled[i].size)inc(s,'controlledPairs',controlled[i].size);
  // Same-name clones retain the log's roster slot in a separate column.
  // Their actual handle never becomes a primary hero map pin or badge.
  const nominal=c[2]>=0?c[2]:c[22]??-1;
  if(flags&256)inc(s,'passive');
  else if(nominal>=0){
   const q=token(c[8],k,nominal),paired=raw.get(q)?.pop();
   if(paired)inc(s,'paired');
   else{
    inc(s,'extra');outliers.set(id+'/'+i,[id,k,c[8],c[0],'主体或时段超出基线']);
   }
  }
  if(c[7]>0&&c[16]>0)inc(s,'unit');
  if(c[6]>0)inc(s,'abilityEntity');
  for(const name of f)inc(s,name);
  const tags=[];
  if(c[9]>0&&definition.type==='技能')tags.push('等级'+c[9]);
  if(flags&1)tags.push('偷取');
  if(flags&2)tags.push('神杖');
  if(flags&4)tags.push('魔晶');
  if(flags&8)tags.push('开');
  if(flags&16)tags.push('关');
  if(flags&32)tags.push('幻象');
  if(flags&256)tags.push('被动触发');
  if(c[20]>=0)tags.push('切换'+(statNames[c[20]]||c[20]));
  if(c[21]>0||flags&1024)tags.push('充能');
  if(c[2]<0){
   tags.push('非选中单位');
   if(c[24]>=0)tags.push('所属英雄/'+d.heroNames[c[24]]);
  }
  else if(definition.owners.size&&!definition.owners.has(d.heroNames[c[2]]))tags.push('异主/'+d.heroNames[c[2]]);
  if(c[11]===5)tags.push('点地候选');
  if(c[7]>0&&c[16]>0)tags.push(c[7]===c[5]?'目标自己':c[3]<0?'目标非选中单位':'目标其他英雄');
  for(const branch of definition.forms){
   const first=branch.split('/')[0];
   if(first.startsWith('special_bonus_')&&upgrades[c[2]]?.some(([tick,name])=>name===first&&tick<=c[8]))tags.push(branch);
   if((first==='scepter'&&(flags&2))||(first==='shard'&&(flags&4)))tags.push(branch);
  }
  if(definition.forms.size&&!(flags&6)&&c[2]>=0)tags.push('无杖无晶记录');
  const combo=tags.filter(t=>!t.includes('/')&&!['点地候选','无杖无晶记录'].includes(t));
  if(combo.length>=2)tags.push('组合/'+combo.join('+'));
  for(const t of unique(tags)){
   const v=form(definition,t);
   v.total++;if(blind)v.blind++;if(group==='confirmation')v.confirmation++;if(group==='radius')v.radiusTest++;
   if(!v.sample)v.sample=when(id,c[0]/1000);
   if(tested[i])v.checked++;
   if(tested[i]===2)v.passed++;
   if(c[7]>0&&c[16]>0)v.unit++;
   if(f.has('point'))v.point++;if(f.has('flight'))v.flight++;
  }
 }
 for(const [q,pending] of raw)for(const [i,{k,t}] of pending.entries()){
  inc(get(k,t),'miss');
  outliers.set(id+'/'+q+'/'+i,[id,k,q.split('/')[0],Math.round(t*1000),'缺选中英雄句柄匹配']);
 }
 for(const [k,{counts}] of coverage){
  const r=get(k,null);
  inc(r,'locatedCasts',counts[1]);
  inc(r,'mechanismTests',counts[13]);inc(r,'mechanismMatched',counts[14]);
 }
 const sum=totals(rows.values());
 for(const [k,r] of rows){
  const row=entry(k);
  row.origins.add('DEM');row.builds.add(d.mapBuild);row.games.add(id);
  if(!row.sample||!row.sample.includes('@')&&earliest.has(k))row.sample=earliest.has(k)?when(id,earliest.get(k)):id;
  if(!row.event&&evidence.has(k))row.event=when(id,evidence.get(k));
  const worst=Math.max(r.worst||0,row.stats.worst||0);
  row.stats=totals([row.stats,r]);row.stats.worst=worst;
  if(ref||blind||group==='confirmation'||group==='radius'){
   const category=group;
   if(!byKey.has(category))byKey.set(category,new Map());
   const m=byKey.get(category);
   const previous=m.get(k)||{},next=totals([previous,r]);
   next.worst=Math.max(previous.worst||0,r.worst||0);
   m.set(k,next);
  }
 }
 const row=[id,group,d.mapBuild,d.duration,text.length,d.frames.length,ability,item,damage,
  sum.paired||0,sum.miss||0,sum.extra||0,sum.otherUnit||0,sum.passive||0,sum.point||0,sum.radius||0,
  sum.legs||0,sum.hits||0,sum.intervals||0,sum.removed||0,+landmarks,outside,unknownTalents,
  b.diagnostics.linearNoSpell||0,b.diagnostics.trackingNoSpell||0,b.diagnostics.unresolvedCaster||0];
 samples.push(row);
 const g=cohorts.get(group)||{games:0,heroes:new Set(),stats:{},maxBytes:0};
 g.games++;for(const h of d.heroNames)g.heroes.add(h);
 g.maxBytes=Math.max(g.maxBytes,text.length);g.stats=totals([g.stats,sum,{ability,item,damageRows:damage}]);
 cohorts.set(group,g);
 if(!landmarks||!projection||offscreen||unknownTalents||!/^dota_v705[3-7]$/.test(d.mapBuild))
  errors.push([id,'map',+landmarks,outside,unknownTalents,d.mapBuild]);
 if(info)for(const [k,n] of Object.entries({ability,item,damage,build:d.mapBuild}))
  if(info[k]&&info[k]!==String(n))errors.push([id,k,info[k],n]);
 for(const token of sorted(bodies)){
  const x=bodies.get(token);
  summonRows.push([id,group,x.name,x.type,x.start,x.casts.size,x.units.size,x.total,x.moved,x.events,x.ms,x.clipped]);
 }
 if(full&&text.length>64*1024*1024)errors.push([id,'size',text.length]);
}

const status=['已验证','部分还原','缺样本','证据不足','无需独立地图表现'];
function assessment(row){
 const {stats:s,k,type,roles}=row;
 if(type==='天赋')return [4,'学习改变技能参数，按当时等级与天赋核对所属技能'];
 if(k.startsWith('item_recipe_'))return [4,'配方只参与合成'];
 if(!s.instances&&!s.independent&&!s.hits&&!s.intervals&&!s.legs&&!s.unknownActor){
  const stats=roles.find(t=>t.startsWith('属性换算·'));
  if(stats)return [4,stats.slice(5)+'，随所属行为计算'];
  if(roles.includes('纯属性'))return [4,'版本定义仅修正持有者属性或参数'];
 }
 if(['attribute_bonus','special_bonus_attributes','generic_hidden','ability_empty','invoker_empty1','invoker_empty2','rubick_empty1','rubick_empty2','doom_bringer_empty1','doom_bringer_empty2','ringmaster_empty_souvenir'].includes(k)&&!s.instances&&!s.hits&&!s.intervals)return [4,'属性升级或界面占位'];
 if(s.miss||s.extra)return [1,'核对未配对主体、重复与多体，见 unmatched.tsv'];
 if(k==='item_power_treads'&&s.paired>0&&s.instances===s.locatedCasts&&s.instances===s.attribute&&s.instances===s.abilityEntity&&
    !s.unknownActor&&s.statCheck0&&s.statCheck1&&s.statCheck2&&!s.statDrift&&!s.rotationDrift)
  return [0,'逐次读取物品实体，三种属性均有独立血蓝上限对照'];
 if(k==='item_blink'&&s.paired>0&&s.instances===s.locatedCasts&&s.instances===s.mechanismMatched&&s.instances===s.moved&&s.instances===s.abilityEntity&&
    !s.unknownActor&&s.launchCP&&s.otherUnit===s.otherMoves)
  return [0,'逐次记录施放者本身的位移，含分身和起点粒子交叉检查'];
 if(k!=='item_blink'&&Object.hasOwn(signatures,k)&&s.paired>0&&s.instances===s.locatedCasts&&
    s.instances===s.mechanismTests&&s.instances===s.mechanismMatched&&!s.unknownActor&&!s.badRadius&&
    !s.badCenter&&!s.unboundFlights&&!s.clipped&&!s.clippedFlights)
  return [0,'已观察到的施放逐次核对'+signatures[k]+'，变体另见 forms.tsv'];
 if(s.instances||s.independent||s.intervals||s.hits||s.legs){
  const follow=[];
  if(s.mechanismTests&&s.mechanismTests!==(s.mechanismMatched||0))follow.push('专项差异见 map.tsv');
  if(s.clipped||s.clippedFlights)follow.push('终局仍在场');
  if(s.instances&&s.locatedCasts!==s.instances)follow.push('施放位置');
  if(s.unboundFlights)follow.push('分段归属');
  if(s.unknownActor)follow.push('阵容外来源');
  if(s.statDrift)follow.push('血蓝变化待查');
  if(s.rotationDrift)follow.push('属性切换次序待查');
  if(s.areas&&!s.radius&&!s.entities)follow.push('范围证据');
  if(s.badRadius)follow.push('半径修正');
  if(s.states>s.removed||s.states&&!s.removed)follow.push('独立移除');
  if(s.otherUnit)follow.push('子单位或复制来源');
  if(s.blocks)follow.push('自身抵挡已记录，转移给队友的抵挡另查');
  else if(!s.instances)follow.push(s.lightning?'非英雄目标、弹跳与关闭开关':'被动或异名触发');
  return [1,follow.length?follow.join('、'):'逐形态核对目标、生命周期与可见性'];
 }
 if(s.innateSpans)return [1,'隐藏先天技能的本人状态与计数，具体触发后果另核'];
 if(row.games.size)return [3,'仅出现名称、装备、学习或未绑定日志'];
 if(!meta[k]&&!row.owners.size&&!row.origins.has('19局'))return [3,'仅目录收录，核查版本、别名与可用性'];
 return [2,'需要对应行为实录'];
}
const columns=[
 ['logs','阵容日志'],['paired','已配对'],['miss','未配对日志'],['extra','额外选中主体'],['instances','全部实例'],
 ['locatedCasts','可显示施放'],['mechanismTests','专项目标'],['mechanismMatched','专项符合'],
 ['otherUnit','非选中主体'],['unitOwner','其中已知所属英雄'],['passive','触发'],['abilityEntity','有技能物品句柄'],['targetNames','日志目标名'],['unit','目标句柄'],
 ['point','有区域实例'],['areas','区域数'],['entities','召唤物'],['following','跟随'],['waves','波次'],
 ['radius','有尺寸实例'],['particleSize','有粒子尺寸实例'],['sized','有尺寸区域'],['pairs','中心交叉数'],['badCenter','中心偏差≥1'],
 ['radiusPairs','尺寸对照数'],['badRadius','尺寸不符'],['flight','有弹道实例'],['tracking','有追踪实例'],['linear','有直线实例'],
 ['legs','总段'],['unboundFlights','未归属段'],['dodged','躲避'],['moved','位移实例'],['channeled','引导实例'],
 ['hits','伤害落点'],['heroHits','英雄落点'],['relayHits','非英雄落点'],['boundHits','唯一弹道配对'],['applications','状态添加'],['states','已识别状态'],
 ['affectedPairs','已绑定施放与受影响英雄对'],['controlledPairs','结界黑洞与受控英雄对'],['unknownActor','另有未定位主体'],
 ['launchCP','位移起点粒子'],['otherMoves','非选中主体位移'],['attribute','切换属性'],['clipped','终局截断'],['clippedFlights','弹道终局截断'],
 ['independent','独立开关与触发'],['autoOn','自动开'],['autoOff','自动关'],['strike','普攻转移'],['shuriken','飞镖转移'],['lightning','普攻引雷'],
 ['blocks','自身抵挡'],
 ['instant','瞬时位置'],['orderedPoints','可对照末次点击'],['offsetPoints','与末次点击差≥1'],
 ['orderedMoves','可对照位移'],['offsetMoves','与点击差>100的位移'],
 ['intervals','有效时段'],['removed','有移除'],['purged','驱散'],['damage','伤害日志'],['bought','购买'],['held','持有局数']
];
const labels=['内部名',...columns.map(c=>c[1]),'平均中心差','最大中心差','平均半径差','与末次点击平均距离'];
const metrics=(k,s)=>[k,...columns.map(([key])=>s[key]||0),s.pairs?(s.distance/s.pairs/1000).toFixed(4):'',
 s.pairs&&s.worst!==undefined?(s.worst/1000).toFixed(3):'',s.radiusPairs?(s.difference/s.radiusPairs).toFixed(4):'',
 s.orderedPoints?(s.clickDistance/s.orderedPoints/1000).toFixed(4):''];
const addReason=(s,t,n)=>n?s.push(t+'×'+n):null;
function observed(s){
 const facts=[];
 addReason(facts,'先天计数时段',s.innateSpans);
 for(const [k,t] of [['paired','施放'],['autoOn','自动开'],['autoOff','自动关'],['strike','普攻转移'],['shuriken','飞镖转移'],['lightning','普攻引雷'],['blocks','自身抵挡'],['locatedCasts','可显示'],['mechanismMatched','专项'],['unitOwner','所属英雄'],['passive','触发'],['unit','目标'],['point','区域'],['particleSize','粒子尺寸'],
   ['flight','飞行'],['channeled','引导'],['moved','位移'],['attribute','属性'],['controlledPairs','受控配对'],['hits','命中点'],['intervals','状态'],['removed','移除'],['learned','学习']])
  addReason(facts,t,s[k]);
 return facts.join(' ');
}
function generate(dir,full){
 const files=new Map(),index=[],fields=[],forms=[],identity=[],dev=byKey.get('reference')||new Map();
 const archives=sorted(baseline).map(k=>{
  const [count,mask,targets,point,radius,tracking,linear]=baseline.get(k),s=dev.get(k)||{};
  if(full&&+count!==(s.logs||0))errors.push([k,'logs',+count,s.logs||0]);
  return [k,mask,count,s.logs||0,s.paired||0,s.miss||0,s.extra||0,targets,s.unit||0,
   point,s.point||0,radius,s.particleSize||0,tracking,s.tracking||0,linear,s.linear||0];
 });
 for(const hero of sorted(roster)){
  const h=roster.get(hero);
  index.push([hero,'英雄',h.name,'','目录|英雄页',list(h.builds),'十人阵容','选中英雄句柄',h.games,h.sample,
   h.games?'阵容与队伍':'',0,0,status[h.games?0:2],h.games?'技能与形态分项列出':'需要出场实录']);
  identity.push(['hero',hero,h.id,digest(JSON.stringify([catalog.heroes[hero],sheets[hero],talents.tree(hero)])),list(Object.keys(catalog.aliases.hero).filter(k=>catalog.aliases.hero[k]===hero&&k!==hero))]);
 }
 for(const k of sorted(definitions)){
  const row=entry(k),[state,reason]=assessment(row),s=row.stats;
  const rule=state===4?'随所属条目':special.includes('"'+k+'"')?'通用+专用':'通用';
  const known=row.type==='物品'?catalog.items[k.slice(5)]:catalog.abilities[k];
  identity.push([row.type==='物品'?'item':'ability',k,known?.id,digest(JSON.stringify([known,meta[k],list(row.owners),list(row.roles),list(row.aliases)])),list(row.aliases)]);
  const expected=list(row.roles)||(row.type==='天赋'?'技能参数':meta[k]?'按实际行为':'查内部名');
  index.push([k,row.type,row.name,list(row.owners),list(row.origins),list(row.builds),expected,rule,
   row.games.size,row.event||row.sample,observed(s),s.miss||0,s.extra||0,status[state],reason]);
  fields.push(metrics(k,s));
  const keys=variants.get(k)||new Map();
  for(const name of sorted(keys)){
   const f=keys.get(name);
   // Owning an upgrade during a verified cast does not verify every
   // changed parameter. Never promote an untested derivative by inheritance.
   const base=!name.includes('/')&&!['神杖','魔晶','幻象','非选中单位','充能'].includes(name);
   const passed=state===0&&base&&f.passed===f.total&&f.total>0;
   const conclusion=f.total?(passed?0:1):name.includes('facet')?3:2;
   forms.push([k,name,row.forms.has(name)?'版本定义':'实录组合',f.total,f.blind,f.confirmation,f.radiusTest,f.unit,f.point,f.flight,
    f.checked,f.passed,f.sample,status[conclusion]]);
  }
 }
 files.set('map.tsv',table(mapColumns,mapChecks));
 files.set('aim.tsv',table(['比赛','分组','内部名','版本点法','施放','点地候选','单位候选','其他或缺指令',
  '同名主英雄','同名其他单位','单位指令未印证','点地另有目标日志','单道尖刺','三道尖刺',
  '其中点地','其中单位','三道几何符合','相邻角最大偏差度'],aimRows));
 files.set('innate-status.tsv',table(innateColumns,innateRows));
 files.set('summons.tsv',table(['比赛','分组','内部名','实际单位','首次毫秒','不同施放','不同句柄','实体时段','位置变化时段',
  '位置或视野变化','累计毫秒','终局截断'],summonRows));
 files.set('timing.tsv',table(...statusTable(timing)));
 files.set('unassigned.tsv',table(['比赛','分组','诊断','资源或内部名','来源单位','首次毫秒','消息数'],unknown));
 files.set('treads.tsv',table(['比赛','分组','英雄','毫秒','切换属性','生命上限变化','魔法上限变化','对照','同物品顺序','前帧','施放帧','后帧','物品句柄'],switches));
 files.set('vision.tsv',table(['比赛','构建','采样时刻','公开事件','公开标记检查','隐藏头像检查','状态角标','来源遮盖','施放及效果','隐藏主体'],views));
 files.set('edges.tsv',table(['比赛','构建','英雄','秒','横坐标','纵坐标','距图边像素上界（412 宽）'],edgeCases));
 files.set('evidence.tsv',table(['比赛','构建','内部名','验证项','示例毫秒','实测','期望','结论'],proofs));
 files.set('inventory.tsv',table(['内部名','类型','名称','所属英雄','来源','实录构建','预期表现','规则','局数','举例','已核字段','未配对日志','额外选中主体','结论','理由或待查'],index));
 files.set('identity.tsv',table(['类型','内部名','编号','定义摘要','别名'],identity));
 files.set('forms.tsv',table(['内部名','变体或条件','来源','实例','盲测','复核','半径复测','目标句柄','区域','弹道','施放专项数','施放专项符合','举例','结论'],forms));
 files.set('fields.tsv',table(labels,fields));
 for(const group of ['blind','confirmation','radius']){
  const subset=byKey.get(group)||new Map();
  files.set(group+'.tsv',table(labels,sorted(subset).map(k=>metrics(k,subset.get(k)))));
 }
 files.set('comparison.tsv',table(['内部名','掩码','原日志','现日志','配对','未配对','额外','原目标名','现目标句柄','原候选位置','现区域','原半径候选','现粒子尺寸','原追踪','现追踪','原直线','现直线'],archives));
 files.set('unmatched.tsv',table(['比赛','内部名','到达帧','时间毫秒','原因'],[...outliers.values()]));
 files.set('matches.tsv',table(['比赛','分组','构建','时长秒','字节','基础帧','技能日志','物品日志','伤害日志','已配对','未配对','额外','非选中主体','触发','有区域实例','有尺寸实例','飞行段','伤害落点','状态时段','有移除','地标一致','越界存活点','异常天赋','直线未识别','追踪未识别','来源未知'],samples));
 const groupRows=[];
 for(const group of sorted(cohorts)){
  const {heroes,games,stats:s,maxBytes}=cohorts.get(group);
  groupRows.push([group,games,heroes.size,maxBytes,s.ability,s.item,s.damageRows,s.paired||0,s.miss||0,s.extra||0,
   s.instances,s.point,s.radius,s.legs,s.hits,s.intervals]);
 }
 files.set('groups.tsv',table(['分组','局数','英雄数','最大字节','技能日志','物品日志','伤害日志','配对','未配对','额外','全部实例','有区域实例','有尺寸实例','飞行段','伤害落点','状态时段'],groupRows));
 const counts=[...new Set(index.map(r=>r[1]))].map(t=>{
  const rows=index.filter(r=>r[1]===t);
  return [t,rows.length,...status.map(s=>rows.filter(r=>r.at(-2)===s).length)];
 });
 counts.push(['形态条件',forms.length,...status.map(s=>forms.filter(r=>r.at(-1)===s).length)]);
 files.set('counts.tsv',table(['类别','合计',...status],counts));
 if(full)for(const [id,group] of samples)if(manifest.get(id)?.group!==group)errors.push([id,'unexpected group']);
 if(full)for(const id of manifest.keys())if(!samples.some(r=>r[0]===id))errors.push([id,'missing']);
 fs.mkdirSync(dir,{recursive:true});
 for(const [name,content] of files)fs.writeFileSync(path.join(dir,name),content);
 console.log('Matches',samples.length,'definitions',index.length,'conditions',forms.length,'unmatched',outliers.size);
 console.log(files.get('counts.tsv').trim());
 if(errors.length){
  console.error('Verification differences',JSON.stringify(errors));
  process.exitCode=1;
 }
}
function diff(a,b){
 const rows=dir=>new Map(read(path.join(dir,'identity.tsv')).trim().split('\n').slice(1).map(r=>{
  const [kind,k]=r.split('\t');return [kind+'/'+k,r];
 }));
 const old=rows(a),next=rows(b);
 for(const key of unique([...old.keys(),...next.keys()])){
  if(!old.has(key))console.log('+',key);
  else if(!next.has(key))console.log('-',key);
  else if(old.get(key)!==next.get(key))console.log('~',key);
 }
}
async function main(argv){
 if(argv[0]==='--diff')return diff(argv[1],argv[2]);
 const full=argv[0]==='--full';
 if(full)argv.shift();
 const [dir,...args]=argv;
 if(!dir||!args.length)throw Error('node scripts/measure-battle.cjs [--full] output-dir replay.json ...');
 const files=args.flatMap(p=>fs.statSync(p).isDirectory()?fs.readdirSync(p).filter(k=>/^\d+\.json$/.test(k)).map(k=>path.join(p,k)):[p]);
 register();
 for(const file of files.sort((a,b)=>path.basename(a).localeCompare(path.basename(b)))){
  inspect(file,full);
  // Complete pending VM startup jobs before dropping the previous WebView
  // model. Large matches must be collectable before decoding the next one.
  await new Promise(resolve=>setImmediate(resolve));
  if(global.gc)global.gc();
  if(process.env.REPLAY_AUDIT_VERBOSE)console.error(path.basename(file),Math.round(process.memoryUsage().heapUsed/1048576),'MiB');
 }
 generate(dir,full);
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
