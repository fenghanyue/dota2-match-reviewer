// node scripts/test-battle-auras.cjs
// node --expose-gc scripts/test-battle-auras.cjs RAW_DIRECTORY INPUT.json ...
// RAW_DIRECTORY/<match>.out comes from a second read of the DEM by AuraAudit.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('./battle-tests/player.cjs');
const {specialists}=require('./battle-tests/specialists.cjs');
const {readRaw}=require('./battle-tests/modifiers.cjs');
const registry=specialists('auras'),switches=new Set(),finish=[];
for(const [id,rule] of registry.byId){
 for(const key of Object.keys(rule.switches||{})){
  assert.equal(registry.byKey.get(key),id,key);
  switches.add(key);
 }
 for(const key of rule.auras||[])assert.equal(registry.byKey.get(key),id,key);
 if(rule.finalize)finish.push(id);
}
function setup(d,open){
 const m=open(d);
 for(const g of ['skill','item','state'])m.run('BattleIndex').select(m.index.p,g,'all');
 return m;
}
function tests(){
 const ordered=[...registry.byId.values()].flatMap(rule=>rule.examples||[]).sort((a,b)=>a[0]-b[0]);
 for(const [,check] of ordered)check();
 console.log('PASS aura sources, serials, clones, linger, death, switches, filters, visibility and reverse seeks');
}
const columns=['出现局数','状态时段','独立序号','移除配对','保留至终场','同包开关','超过原计时70毫秒','关闭日志','开关字段同帧开启','最大开始差毫秒','最大结束差毫秒','候选日志'];
function report(){
 const summary=new Map();
 function record(type,d,k,kind,t){
  const id=[type,k,kind].join('\t');
  if(!summary.has(id))summary.set(id,{games:new Set(),first:d.id+'@'+t,counts:new Array(columns.length).fill(0)});
  const row=summary.get(id);
  row.games.add(d.id);row.counts[0]=row.games.size;
  return row.counts;
 }
 function table(){
  const rows=[['类别','技能或物品','状态',...columns,'首例比赛与毫秒'].join('\t')];
  for(const id of [...summary.keys()].sort()){
   const row=summary.get(id);
   rows.push([id,...row.counts,row.first].join('\t'));
  }
  return rows.join('\n');
 }
 return {record,table};
}
function verify(d,text,record,open=load){
 const {bySerial,starts,changes}=readRaw(text),b=d.battle;
 const transitions=new Map(),paired=new Set(),links=new Map(),seen=new Set();
 const ms=t=>Math.round(t*1000);
 const model=setup(d,open);
 for(const l of b.links)if(l[5]>0)links.set(l[5],l);
 const {forOwner,forKey,requireStep}=registry.bind({
  d,b,bySerial,starts,changes,transitions,links,seen,paired,ms,record,model
 });
 for(const e of d.events)if(switches.has(e[9]))forKey(e[9]).remove(e);
 const existing=model.run('refreshedAuras');
 for(const list of model.run('statuses'))for(const s of list){
  if(s.from>=0&&(s.flags&8)&&!existing.has(s.kind))
   record('光环',d,s.skill,s.kind,ms(s.from))[11]++;
  if(s.switchCast!=null&&switches.has(s.skill))requireStep(s.skill,'toggle')(s);
  else if(s.auraSerial!=null)requireStep(s.skill,'aura')(s);
 }
 for(const [i,c] of b.casts.entries()){
  const key=b.names[c[1]];
  if(switches.has(key))forKey(key).cast(i,c,key);
 }
 for(const id of finish)forOwner(id).finish();
}
async function main([dir,...files]){
 if(!dir){tests();return}
 assert.ok(files.length>0,'supply exports or a directory');
 const result=report();
 const inputs=files.flatMap(f=>fs.statSync(f).isDirectory()?
  fs.readdirSync(f).filter(k=>/^\d+\.json$/.test(k)).map(k=>path.join(f,k)):[f]);
 assert.ok(inputs.length);
 for(const file of inputs.sort((a,b)=>path.basename(a).localeCompare(path.basename(b)))){
  const d=JSON.parse(fs.readFileSync(file));
  verify(d,fs.readFileSync(path.join(dir,d.id+'.out'),'utf8'),result.record);
  await new Promise(resolve=>setImmediate(resolve));
  if(global.gc)global.gc();
 }
 console.log(result.table());
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
module.exports={verify,report,readRaw};
