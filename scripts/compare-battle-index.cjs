// Compare two trusted player checkouts against the same exported games.
// See docs/battle/issue-78/index.md for the query schedule and exit codes.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash}=require('node:crypto');
const {parseArgs}=require('node:util');
const fields=['match','beforeSha256','afterSha256','status','scenes','playbackQueries','heroQueries','choices',
 'activeModules','activeHeroes','activeItems','activeUnits','activeEvents','outsideRosterHeroes','inactiveHeroCalls','detail'];

function loader(files,source,tracing,settingsOnly=false){
 const storage=new Map();
 const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
 const ctx=vm.createContext({console,performance,URLSearchParams,location:{search:''},localStorage,fetch:()=>new Promise(()=>{})});
 const run=src=>vm.runInContext(src,ctx);
 for(const file of files)vm.runInContext(source(file),ctx,{filename:file});
 if(settingsOnly)return run('({api:BattleIndex,effects:Replay.effect,keys:typeof BattleOwnership==="undefined"?[]:Object.keys(BattleOwnership)})');
 return raw=>{
  storage.clear();
  ctx.fixture=JSON.parse(raw);
  if(tracing)run('ReplayProfile.start()');
  const index=run('view="all";seekTime=0;idx=0;who=0;data=Replay.expandFrames(fixture);frames=data.frames;events=data.events;packState();'+
   'highlights=Review.events(data);battle=BattleIndex.create(data,statuses,highlights,towers,'+
   'typeof battleSupplement==="function"?battleSupplement:invocations?.byCast);battle');
  return {
   index,data:ctx.fixture,api:run('BattleIndex'),statuses:run('statuses'),
   participants:tracing?run('BattleIndex.involved(data,highlights)'):null,
   profile:tracing?()=>run('ReplayProfile.stop()'):null
  };
 };
}
function baselineLoader(root,settingsOnly=false){
 const source=file=>fs.readFileSync(path.resolve(root,'web',file),'utf8');
 const scripts=Array.from(source('replay.html').matchAll(/<script src="([a-z0-9.-]+\.js)"><\/script>/g),m=>m[1]);
 const files=scripts.filter(file=>!['battle-draw.js','battle-view.js','map-tiles.js'].includes(file));
 if(!files.includes('battle.js')||!files.includes('replay.js'))throw Error('Expected a baseline replay.html');
 return loader(files,source,false,settingsOnly);
}

// Compare across VM realms. Keep undefined, array holes, property order,
// map insertion order, numeric precision, and the distinction between 0 and -0.
function same(a,b,where){
 if(Object.is(a,b))return;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'){
  const show=v=>Object.is(v,-0)?'-0':String(v).slice(0,160);
  throw Error(where+' old='+show(a)+' new='+show(b));
 }
 const tag=Object.prototype.toString.call(a);
 if(tag!==Object.prototype.toString.call(b))throw Error(where+' type changed');
 if(tag==='[object Map]'||tag==='[object Set]'){
  same(a.size,b.size,where+'.size');
  return same([...a],[...b],where+'.entries');
 }
 if(Array.isArray(a)||ArrayBuffer.isView(a))same(a.length,b.length,where+'.length');
 const keys=Object.keys(a),other=Object.keys(b);
 same(keys.length,other.length,where+'.keys.length');
 for(let i=0;i<keys.length;i++){
  const k=keys[i];
  if(k!==other[i])throw Error(where+'.keys['+i+'] old='+k+' new='+other[i]);
  if(!Object.is(a[k],b[k]))same(a[k],b[k],where+'.'+k);
 }
}
// A separate run keeps a full dictionary walk out of the per-replay
// lifecycle measurements. Include names with zero recorded occurrences.
function verifyCatalog(baseline){
 const player=require('./player-source.cjs');
 const before=baselineLoader(baseline,true);
 const after=loader(player.files('battle'),player.source,false,true);
 const a=before.api,b=after.api,p=a.defaults();
 same(before.effects,after.effects,'catalog.effects');
 same(p,b.defaults(),'catalog.defaults');
 const keys=new Set(after.keys),kinds=new Set(Object.keys(before.effects));
 for(const file of ['battle.js','replay.js','battle-view.js']){
  const text=fs.readFileSync(path.resolve(baseline,'web',file),'utf8');
  for(const entry of text.matchAll(/['"](modifier_[a-z0-9_]+)['"]/g))kinds.add(entry[1]);
 }
 for(const k of kinds)keys.add(k);
 for(const k of after.keys)if(!k.startsWith('special_bonus_'))keys.add('modifier_'+k);
 const catalog=require('./catalog-7.42.json');
 for(const name of Object.keys(catalog.abilities))keys.add(name);
 for(const name of Object.keys(catalog.items))keys.add('item_'+name);
 const inventory=fs.readFileSync(path.resolve(__dirname,'../docs/battle/7.42/inventory.tsv'),'utf8');
 for(const row of inventory.split('\n')){
  const key=row.split('\t',1)[0];
  if(/^[a-z0-9_]{1,96}$/.test(key))keys.add(key);
 }
 let calls=0;
 function check(where,method,...args){
  same(a[method](...args),b[method](...args),where);
  calls++;
 }
 const flags=[undefined,...Array.from({length:16},(_,i)=>i),16,32,64,128];
 for(const k of keys){
  for(const mask of flags){
   for(const method of ['category','priority'])check(method+'.'+k+'.'+mask,method,k,mask);
   check('state.'+k+'.'+mask,'chosen',p,'state',k,mask);
  }
  for(const mode of ['default','none','all','ultimate']){
   for(const group of ['item','skill'])for(const copied of [false,true]){
    p[group+'Mode']=mode;
    check(group+'.'+mode+'.'+k+'.'+copied,'chosen',p,group,k,copied);
   }
  }
  const probes=new Set([...kinds,undefined,'modifier_'+k,'modifier_'+k+'_stun']);
  for(const kind of probes)check('timedState.'+k+'.'+kind,'timedState',k,kind);
 }
 console.log('Catalog keys',keys.size,'effect entries',Object.keys(before.effects).length,'queries',calls);
}
function schedule(data){
 const duration=Math.round(data.duration*1000);
 const times=new Set([0,1,512,1000,5001,12001,duration-2,duration,duration+5]);
 const starts=[];
 for(const rows of Object.values(data.battle||{})){
  if(!Array.isArray(rows)||!Array.isArray(rows[0]))continue;
  for(const r of rows)if(Number.isInteger(r?.[0])&&r[0]>=0&&r[0]<duration)starts.push(r[0]);
 }
 starts.sort((a,b)=>a-b);
 const offsets=[-1,1,0,120,327,661];
 for(let i=0;i<240;i++){
  const start=starts[Math.floor(starts.length*i/240)]||0;
  times.add(start+offsets[i%offsets.length]);
  times.add(Math.round(duration*(i+.5)/240));
 }
 const order=Array.from(times).sort((a,b)=>a*45680023%9871-b*45680023%9871);
 return order.concat(order.slice(0,10));
}
// Resolve archived evidence separately from the live player's dispatcher.
// A bug in the dispatcher must not supply its own proof of participation.
function archiveLookup(){
 const {catalog}=require('./battle-tests/catalog.cjs');
 const {resolver,dependencies}=require('./battle-tests/dependencies.cjs');
 const sources=catalog(),lookup=resolver(sources);
 const installed=new Set();
 for(const [id,source] of sources.owners)
  if(fs.existsSync(path.join(source.owner,'index.js')))installed.add(id);
 return {owners:sources.owners,installed,read:data=>dependencies(data,sources,lookup)};
}
function requireProfile(trace,groups,result){
 // A disabled or partial profiler cannot establish absence of unrelated calls.
 const counts=new Map(trace.modules.map(metric=>[metric.name,metric.calls]));
 if(counts.size!==trace.modules.length)throw Error('Duplicate profile entry');
 for(const [name,expected] of Object.entries({
  create:1,input:1,references:1,routing:1,dispatch:1,settings:1,
  scene:result.scenes,timeline:result.scenes,playback:result.playbackQueries,choices:result.choices
 })){
  const calls=counts.get('index.'+name);
  if(calls!==expected)throw Error('Profile index.'+name+' expected '+expected+' calls, saw '+calls);
 }
 const kinds={heroes:'hero',items:'item',units:'unit',events:'event'};
 for(const [group,ids] of Object.entries(groups))for(const id of ids){
  const name=kinds[group]+'.'+id+'.index';
  if(!(counts.get(name)>0))throw Error('Missing profile '+name);
 }
}
function verify(before,after,result,archive){
 const a=before.index,b=after.index,d=before.data;
 result.activeModules=b.modules.size;
 same(before.statuses,after.statuses,'statuses');
 for(const key of ['globals','globalNames','layers','unitLayers','categories','groupKeys','targetedChannels'])
  same(before.api[key],after.api[key],'settings.'+key);
 for(const key of ['enhanced','hasMonkeyKing','hasCreeps','skills','effects','p'])same(a[key],b[key],key);
 const keys=new Set([...(d.battle?.names||[]),...a.effects.keys(),...[...a.skills.values()].flatMap(s=>[...s])]);
 for(const key of keys){
  for(const group of ['item','skill','state'])
   same(before.api.chosen(a.p,group,key),after.api.chosen(b.p,group,key),group+'.'+key);
  for(const method of ['category','priority','timedState'])
   same(before.api[method](key),after.api[method](key),method+'.'+key);
 }
 const times=schedule(d),duration=Math.round(d.duration*1000),sides=['all','rad','dire'];
 for(const side of sides)for(const t of [0,duration-1,Math.round(duration/2)]){
  same(a.choices(t/1000,side),b.choices(t/1000,side),'choices.'+side+'.'+t);
  result.choices++;
 }
 for(const mode of ['default','all']){
  if(mode==='all')for(const model of [a,b]){
   for(const group of ['global','skill','state','item'])model.p[group+'Mode']='all';
   model.p.layers.attacks=true;
  }
  for(const side of sides)for(const t of times){
   const prefix=mode+'.'+side+'.'+t,seconds=t/1000;
   const old=a.at(seconds,side),next=b.at(seconds,side);
   same(old,next,prefix);
   result.scenes++;
   same(a.playbackTime((t-1000)/1000,seconds,side),b.playbackTime((t-1000)/1000,seconds,side),prefix+'.playbackTime');
   result.playbackQueries++;
   if(mode==='default'){
    for(let j=0;j<d.heroNames.length;j++){
     for(const method of ['hero','known','disguiseStart','alive'])
      same(a[method](j,t,side),b[method](j,t,side),prefix+'.'+method+'.'+j);
     same(a.innates(j,seconds,side),b.innates(j,seconds,side),prefix+'.innates.'+j);
     result.heroQueries+=5;
    }
   }
   if(side==='all'&&a.hasCreeps)same(a.unitsAt(t,old.flights),b.unitsAt(t,next.flights),prefix+'.unitsAt');
  }
 }
 if(after.profile){
  const trace=after.profile();
  const evidence=archive.read(d);
  const groups={heroes:[],items:[],units:[],events:[]};
  for(const id of b.modules){
   const kind=archive.owners.get(id)?.kind;
   if(kind)groups[kind].push(id);
   else if(id.startsWith('events_'))groups.events.push(id);
   else throw Error('Unregistered active source '+id);
  }
  result.activeHeroes=groups.heroes.length;
  result.activeItems=groups.items.length;
  result.activeUnits=groups.units.length;
  result.activeEvents=groups.events.length;
  result.outsideRosterHeroes=groups.heroes.filter(id=>!d.heroNames.includes(id)).sort().join(',');
  requireProfile(trace,groups,result);
  // The regression ledger also lists diagnostic-only unresolved sources.
  // They warrant tests but supply no playable row to this index.
  for(const [id,reason] of evidence){
   if(archive.installed.has(id)&&!b.modules.has(id)&&!reason.startsWith('unassigned:'))
    throw Error('Missing index source '+id+' from '+reason);
  }
  const possible=after.participants;
  for(const list of after.statuses)for(const state of list){
   possible.add(after.api.owner(state.sourceKey));
   possible.add(after.api.owner(state.kind));
   possible.add(after.api.owner(state.skill));
  }
  result.inactiveHeroCalls=0;
  const unhandled=[],inactive=new Set();
  for(const metric of trace.modules){
   const match=/^hero\.([a-z0-9_]+)\.(?:index|scene|playback|validate|status|query|visibility)$/.exec(metric.name);
   if(match&&(!b.modules.has(match[1])||!possible.has(match[1])||!evidence.has(match[1]))){
    inactive.add(match[1]);
    result.inactiveHeroCalls+=metric.calls;
   }
   if(metric.name.includes('.unhandled.'))unhandled.push(metric.name+'='+metric.calls);
  }
  if(result.inactiveHeroCalls)throw Error('Inactive index sources '+[...inactive].join(','));
  if(unhandled.length)throw Error('Missing subscriptions '+unhandled.join(' '));
 }
}
function digest(raw){return createHash('sha256').update(raw).digest('hex')}
function loadOne(load,raw){
 try{return {model:load(raw)}}catch(e){return {error:e}}
}
function diagnostic(error){
 const line=error?.stack?.split('\n').filter(s=>/\.js:\d+:\d+/.test(s)).slice(0,2).map(s=>s.trim()).join(' ');
 return (error?.message||'accepted')+(line?' '+line:'');
}
function compare(id,options,legacy,current,archive){
 const result={match:id,status:'DIFF',scenes:0,playbackQueries:0,heroQueries:0,choices:0,
  activeModules:'',inactiveHeroCalls:'',detail:''};
 try{
  const old=fs.readFileSync(path.join(options.input,id+'.json'),'utf8');
  const next=options.after?fs.readFileSync(path.join(options.after,id+'.json'),'utf8'):old;
  result.beforeSha256=digest(old);
  result.afterSha256=digest(next);
  const a=loadOne(legacy,old),b=loadOne(current,next);
  if(a.error||b.error){
   result.detail='old '+diagnostic(a.error)+' | new '+diagnostic(b.error);
   if(a.error&&b.error&&a.error.name===b.error.name&&a.error.message===b.error.message)
    result.status='BOTH_REJECTED';
  }else{
   verify(a.model,b.model,result,archive);
   result.status='MATCH';
   result.detail='exact';
  }
 }catch(e){result.detail=e.message}
 return result;
}
function main(){
 const {values,positionals}=parseArgs({allowPositionals:true,options:{
  baseline:{type:'string'},input:{type:'string'},after:{type:'string'},out:{type:'string'},
  count:{type:'string'},profile:{type:'boolean'},catalog:{type:'boolean'}
 }});
 if(values.catalog){
  if(!values.baseline||values.input||values.after||values.out||values.count||values.profile||positionals.length)
   throw Error('Supply --catalog --baseline DIR separately from per-game comparisons');
  return verifyCatalog(values.baseline);
 }
 if(!values.baseline||!values.input||!values.out)throw Error('Supply --baseline DIR --input DIR --out FILE.tsv [--count N] [--profile] [id ...]');
 const ids=positionals.length>0?positionals:fs.readdirSync(values.input).filter(f=>/^\d+\.json$/.test(f)).map(f=>f.slice(0,-5));
 if(!ids.length||ids.some(id=>!/^\d+$/.test(id))||new Set(ids).size!==ids.length)throw Error('Expected distinct numeric match IDs');
 if(values.count!==undefined&&ids.length!==Number(values.count))throw Error('Expected '+values.count+' games, found '+ids.length);
 if(!values.out.endsWith('.tsv'))throw Error('Expected a .tsv output file');
 const player=require('./player-source.cjs');
 const legacy=baselineLoader(values.baseline),current=loader(player.files('battle'),player.source,values.profile);
 const archive=values.profile?archiveLookup():null;
 fs.writeFileSync(values.out,fields.join('\t')+'\n');
 let scenes=0,rejected=0,changed=0;
 for(const id of ids.sort()){
  const row=compare(id,values,legacy,current,archive);
  fs.appendFileSync(values.out,fields.map(k=>String(row[k]??'').replace(/[\n\r\t]/g,' ')).join('\t')+'\n');
  if(row.status==='BOTH_REJECTED')rejected++;
  if(row.status==='DIFF')changed++;
  scenes+=row.scenes;
  console.log(id,row.status,row.scenes,row.detail);
 }
 console.log('Games',ids.length,'scenes',scenes,'changed',changed,'rejected by both',rejected);
 process.exitCode=changed?1:rejected?2:0;
}
if(require.main===module)main();
module.exports={same,schedule,requireProfile};
