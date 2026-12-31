// Run without arguments for small recorded scenarios. --table compares
// complete exports with independent AuraAudit --item-controls observations.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('./battle-tests/player.cjs'),{readRaw}=require('./battle-tests/modifiers.cjs');
const fixture=path.join(__dirname,'fixtures/battle/item-controls.json');
const ms=s=>Math.round(s*1000);
const {specialists}=require('./battle-tests/specialists.cjs');
const registry=specialists('control'),samples=[],checks=[],kinds={};
for(const [id,rule] of registry.byId){
 for(const [n,match,key,ms] of rule.samples){
  assert.equal(registry.byKey.get(key),id,key);
  assert.ok(!samples[n],'duplicate item fixture '+n);
  kinds[key]=rule.kind;
  samples[n]=[match,key,ms,rule.extract];
 }
 checks.push(...rule.tests);
}
function tests(){
 const fixtures=JSON.parse(fs.readFileSync(fixture));
 assert.equal(fixtures.length,samples.length);
 for(const [,test] of checks.sort((a,b)=>a[0]-b[0]))test(fixtures);
 console.log('PASS Hex, both cyclones, multicast, reflection, doubles, spell block, dispel, paths, visibility and seeking');
}

function verify(d,raw){
 const b=d.battle,stats=new Map(),limit=ms(d.duration);
 function row(k){
  if(!stats.has(k))stats.set(k,new Array(16).fill(0));
  return stats.get(k);
 }
 for(const c of b.casts)if(Object.hasOwn(kinds,b.names[c[1]]))row(b.names[c[1]])[0]++;
 if(!stats.size&&!raw){
  assert.ok(!d.events.some(e=>e[2]==='modifier_add'&&kinds[e[9]]===e[5]),d.id+' unindexed item');
  return [];
 }
 const m=load(d),seen=new Set(),applied=new Set();
 const records=raw?[...readRaw(raw).bySerial.values()].filter(r=>r.slot>=0):[];
 const {requireStep}=registry.bind({d,b,m,limit,records,seen,applied,row});
 for(const s of m.run('statuses').flat()){
  if(!Object.hasOwn(kinds,s.skill)||kinds[s.skill]!==s.kind)continue;
  requireStep(s.skill,'status')(s);
 }
 assert.equal(seen.size,records.length,d.id+' unmatched control');
 for(const [i,c] of b.casts.entries()){
  const k=b.names[c[1]];
  if(!Object.hasOwn(kinds,k)||applied.has(i))continue;
  requireStep(k,'unmatched')(i,c,k);
 }
 return Array.from(stats,([k,r])=>[d.id,d.mapBuild,k,...r].join('\t')).sort();
}

function main([action,...args]){
 if(!action)return tests();
 if(action==='--extract'){
  const rows=samples.map(([id,k,t,extract])=>{
   const file=args.map(p=>path.join(p,id+'.json')).find(f=>fs.existsSync(f));
   return JSON.stringify(extract(JSON.parse(fs.readFileSync(file)),k,t));
  });
  fs.writeFileSync(fixture,'[\n'+rows.join(',\n')+'\n]\n');
  return tests();
 }
 assert.ok(action==='--table'&&args.length>=2,'--table RAW INPUT ...');
 const [dir,...inputs]=args;
 const files=inputs.flatMap(p=>fs.statSync(p).isDirectory()?fs.readdirSync(p).filter(f=>/^\d+\.json$/.test(f)).map(f=>path.join(p,f)):[p]);
 console.log(['比赛','构建','物品','使用及触发','主英雄生效','自吹','队友吹起','反弹','分身施放','另行触发','移除','终场仍在','提前驱散','同刻驱散','最大开始差毫秒','最大结束差毫秒','三视角检查时刻','目标在阵容外或不明','目标同帧触发林肯且无直接控制'].join('\t'));
 for(const file of files.sort()){
  const id=path.basename(file,'.json');
  const raw=fs.readFileSync(path.join(dir,id+'.out'),'utf8').trim();
  for(const row of verify(JSON.parse(fs.readFileSync(file)),raw))console.log(row);
  global.gc?.();
 }
}
main(process.argv.slice(2));
