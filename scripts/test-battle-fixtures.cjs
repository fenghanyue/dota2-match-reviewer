// A tiny, reproducible subset of the cross-match regression cases. Keep the
// original game clock, handles and evidence. Drop names of people, unrelated
// casts, inventories, scoreboards, and high-frequency hero paths.
// node scripts/test-battle-fixtures.cjs [--extract dir-with-<match>.json]
// node scripts/test-battle-fixtures.cjs --extract-areas report-dir dev-dir blind-dir
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('./test-battle.cjs');
const file=path.join(__dirname,'fixtures/battle/scenes.json');
const {windowOf}=require('./battle-tests/window.cjs');
const {fixture}=require('./battle-tests/records.cjs');
const {catalog,root}=require('./battle-tests/catalog.cjs');
const args=process.argv.slice(2),owners=new Set();
while(args[0]==='--owner'){
 args.shift();
 const id=args.shift();
 if(!id)throw Error('missing owner');
 owners.add(id);
}
const selected=id=>!owners.size||owners.has(id);
const rules=require('./battle-tests/specialists.cjs').specialists('slices',owners);
const carry=new Set(),ordered=[];
for(const [id,rule] of rules.byId){
 for(const kind of rule.carryModifiers||[])carry.add(kind);
 for(const [rank,match,start,end,key] of rule.samples||[]){
  assert.equal(rules.byKey.get(key),id,'incorrect fixture owner '+key);
  assert.ok(!ordered[rank],'duplicate fixture '+rank);
  ordered[rank]=[match,start,end,key];
 }
}
const cases=Array.from(ordered);
if(!owners.size)assert.ok(cases.every(Boolean),'missing fixture registration');
const forKey=key=>rules.byId.get(rules.byKey.get(key));

// Follow up the raw entity-onset discrepancies in map.tsv, keeping the
// original denominator. The entity clock can lead the combat log.
function checkDelayedAreas(d,{index,run}){
 const api=run('BattleIndex'),b=d.battle,rows=[];
 for(const group of ['skill','item','state'])api.select(index.p,group,'all');
 for(const [id,z] of b.regions.entries()){
  const cast=b.casts[z[2]],key=b.names[cast[1]],first=Math.max(z[0],z[14]);
  if((z[9]&2048)||forKey(key)?.ignoreDelay?.(key)||cast[0]<=first)continue;
  const visible=ms=>index.at(ms/1000,'all').areas.some(r=>
   !r.impact&&r.cast===z[2]&&r.owner===z[3]&&r.from===z[0]&&r.shape===z[13]&&
   (!(z[9]&512)||r.axis?.[0]===z[16]&&r.axis?.[1]===z[17]&&r.point[0]===z[4]&&r.point[1]===z[5]));
  const seen=[first,cast[0]-1,cast[0],z[1]].map(t=>Number(visible(t)));
  assert.ok(cast[0]<z[1],d.id+' '+key+' ended before its log');
  assert.deepEqual(seen,[0,0,1,0],d.id+' '+key+' region '+id+' at log '+cast[0]);
  rows.push([d.id,key,id,z[2],cast[8],z[0],z[14],first,cast[0],z[1],cast[0]-first,...seen]);
 }
 console.log('PASS',d.id,rows.length,'areas waiting for the cast timestamp');
 return rows;
}
async function extractAreas(report,dirs){
 const [head,...data]=fs.readFileSync(path.join(report,'map.tsv'),'utf8').trimEnd().split('\n');
 const keys=head.split('\t'),wanted=new Map();
 const count=keys.indexOf('区域'),shown=keys.indexOf('按时可查区域');
 assert.ok(keys[0]==='比赛'&&count>0&&shown>0);
 for(const line of data){
  const cells=line.split('\t'),gap=Number(cells[count])-Number(cells[shown]);
  if(gap>0)wanted.set(cells[0],(wanted.get(cells[0])||0)+gap);
 }
 const rows=[['比赛','内部名','区域号','施放号','到达帧','区域开始','位置观测','首次可定位','施放毫秒','结束毫秒',
  '相差毫秒','定位时可见','施放前一毫秒可见','施放时可见','结束时可见']];
 for(const [id,n] of wanted){
  assert.match(id,/^\d+$/);
  const paths=dirs.map(dir=>path.join(dir,id+'.json')).filter(file=>fs.existsSync(file));
  assert.equal(paths.length,1,'expected one export for '+id);
  const d=JSON.parse(fs.readFileSync(paths[0]));
  assert.equal(String(d.id),id);
  const results=checkDelayedAreas(d,load(d));
  assert.equal(results.length,n,id+' unexplained difference at first observed position');
  rows.push(...results);
  await new Promise(resolve=>setImmediate(resolve));
 }
 fs.writeFileSync(path.join(report,'area-times.tsv'),rows.map(r=>r.join('\t')).join('\n')+'\n');
}
async function extract(dir){
 const snippets=[];
 let prev,d;
 for(const [id,start,end,k] of cases){
  if(prev!==id){
   d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json')));
   assert.equal(String(d.id),id);
   const model=load(d);
   forKey(k).inspect?.({id,k,d,model,checkDelayedAreas});
   prev=id;
   await new Promise(resolve=>setImmediate(resolve));
  }
  snippets.push(windowOf(d,start,end,k,forKey(k),carry));
 }
 fs.writeFileSync(file,'[\n'+snippets.map(row=>JSON.stringify(row)).join(',\n')+'\n]\n');
}
function test(selected){
 let checked=0;
 const snippets=JSON.parse(fs.readFileSync(file));
 if(!owners.size)assert.equal(snippets.length,cases.length);
 for(const [i,d] of snippets.entries()){
  if(!cases[i]&&owners.size)continue;
  const [id,start,end,key]=cases[i];
  assert.equal(String(d.id),id);
  if(!selected(rules.byKey.get(key)))continue;
  const model=load(d),{index,at}=model,b=d.battle;
  const card=t=>at(t).cards.find(a=>a.key===key);
  const snapshot=(t,side='all')=>{
   const s=at(t,side);
   return JSON.stringify({...s,badges:[...s.badges],purges:[...s.purges]});
  };
  forKey(key).check({id,key,start,end,d,load,model,index,at,b,card,snapshot});
  checked++;
  const t=(start+end)/2000,first=snapshot(t);
  for(const side of ['rad','dire','all']){
   snapshot(end/1000,side);
   snapshot(start/1000,side);
  }
  assert.equal(snapshot(t),first,'seek and visibility '+id);
 }
 assert.equal(checked,cases.filter(Boolean).length);
 console.log('PASS',checked,'saved DEM slices with three-sided visibility and rewind');
}
(async()=>{
 if(process.argv[2]==='--extract-areas')return extractAreas(process.argv[3],process.argv.slice(4));
 if(process.argv[2]==='--extract')await extract(process.argv[3]);
 test(selected);
 for(const [id,rule] of rules.byId)if(selected(id)&&rule.width){
  rule.width({fixture,load,auditMap:require('./battle-mechanics.cjs').auditMap});
 }
 // These also run in their original standalone scripts. Preserve the
 // independent offline boundary suite, its membership and execution order.
 const tests=catalog({legacySuite:true}).suites.filter(t=>t.fixtureRank).sort((a,b)=>a.fixtureRank-b.fixtureRank);
 const ranks=new Set();
 for(const t of tests){
  assert.ok(!ranks.has(t.fixtureRank),'duplicate boundary test '+t.script);
  ranks.add(t.fixtureRank);
  if(!owners.size||!t.owners||t.owners.some(selected))require(path.join(root,t.script))[t.fixtureMethod||"synthetic"]();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
