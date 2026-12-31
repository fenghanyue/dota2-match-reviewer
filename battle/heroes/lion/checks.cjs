// Run without arguments for recorded Lion ability scenarios (offline CI).
// --extract DIR rebuilds scripts/fixtures/battle/lion.json from full exports.
// --table AUDIT_DIR EXPORTS_DIR verifies full exports against LionAudit raw DEM logs.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const {cutPath}=require('../../../scripts/battle-tests/records.cjs');
const fixture=path.join(__dirname,'../../../scripts/fixtures/battle/lion.json');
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

function verifyMatch(...args){
 return require('./checks-audit.cjs')(
  {parseAudit,load,ms,impale,assert,voodoo,drain,finger},...args);
}

function runFixtureTests(...args){
 return require('./checks-fixtures.cjs')(
  {fs,fixture,load,impale,assert,voodoo,drain,finger},...args);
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
