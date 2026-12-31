// Run without arguments for recorded Pudge ability scenarios (offline CI).
// --extract DIR rebuilds scripts/fixtures/battle/pudge.json from full exports.
// --table AUDIT_DIR EXPORTS_DIR verifies full exports against PudgeAudit raw DEM logs.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const {cutPath}=require('../../../scripts/battle-tests/records.cjs');
const {checkVision}=require('../../../scripts/check-battle-vision.cjs');
const fixture=path.join(__dirname,'../../../scripts/fixtures/battle/pudge.json');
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

function verifyMatch(...args){
 return require('./checks-audit.cjs')(
  {parseAudit,load,checkVision,ms,hook,assert,dismember},...args);
}

function runFixtureTests(...args){
 return require('./checks-fixtures.cjs')(
  {fs,fixture,load,assert,dismember,hook},...args);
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
