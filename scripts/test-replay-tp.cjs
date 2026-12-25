'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const files=['data.js','replay.js'].map(f=>fs.readFileSync(path.join(__dirname,'../web',f),'utf8'));
const elements=new Map();
const element=selector=>{if(!elements.has(selector))elements.set(selector,{classList:{toggle(){},add(){}}});return elements.get(selector)};
const makeHero=(tp,mask=15)=>[8000,8000,1,1,1,1,1,mask,['boots',null,null,null,null,null],[],null,null,0,0,0,0,0,null,null,null,tp];
const context=vm.createContext({URLSearchParams,clearInterval,location:{search:'?source=import'},document:{querySelector:element,querySelectorAll:()=>[]},
fetch:async resource=>({ok:resource==='/import/replay.json',json:async()=>({id:'fixture',duration:2,heroNames:['sniper'],teams:[3],frames:[[0,0,[makeHero(['tpscroll',3])],[]],[15,.5,[makeHero(['tpscroll',2])],[]],[30,1,[makeHero([])],[]],[45,1.5,[makeHero(undefined)],[]]]})})});
function render(view,at){vm.runInContext(`view=${JSON.stringify(view)};seek(${at});`,context);return element('#card').innerHTML}
function tp(html){return html.split('class="tp-gear"')[1]?.split('id="hint"')[0]}
(async()=>{
 vm.runInContext(files[0],context);
 await vm.runInContext(files[1],context);
 let html=render('all',0);
 assert.match(tp(html),/item-tpscroll\.png/);assert.match(tp(html),/tp-count">3/);
 assert.doesNotMatch(html.split('class="tp-gear"')[0],/item-tpscroll\.png/);
 element('#next').onclick();assert.match(tp(element('#card').innerHTML),/tp-count">2/);
 element('#prev').onclick();assert.match(tp(element('#card').innerHTML),/tp-count">3/);
 assert.match(tp(render('all',1)),/未携带/);assert.doesNotMatch(tp(render('all',1)),/class="slot"/);
 assert.equal(tp(render('all',1.5)),undefined);
 assert.equal(tp(render('rad',.5)),undefined);
 if(process.argv[2]){
  context.recording=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
  const frames=context.recording.frames;
  const allPairs=frames.slice(1).flatMap((v,k)=>v[2].map((after,j)=>({after:after?.[20],before:frames[k][2][j]?.[20],at:v[1],prev:frames[k][1],j})));
  const uses=allPairs.find(z=>Number.isInteger(z.before?.[1])&&z.after?.[1]===z.before[1]-1);
  const depleted=allPairs.find(z=>z.before?.[1]===1&&z.after?.length===0);
  const obtained=allPairs.find(z=>z.before?.length===0&&z.after?.[1]>0);
  assert(uses&&depleted&&obtained,'sample must include TP use, depletion and acquisition');
  vm.runInContext("data=recording;frames=data.frames;events=[];packState();",context);
  for(const pair of [uses,depleted,obtained]){
   vm.runInContext(`who=${pair.j}`,context);
   const a=tp(render('all',pair.prev)), b=tp(render('all',pair.at));
   if(pair.before.length)assert.match(a,new RegExp('tp-count">'+pair.before[1]));else assert.match(a,/未携带/);
   if(pair.after.length)assert.match(b,new RegExp('tp-count">'+pair.after[1]));else assert.match(b,/未携带/);
   const opposing=context.recording.teams[pair.j]===2?'dire':'rad';
   assert.equal(tp(render(opposing,pair.at)),undefined);
  }
  console.log('Real DEM #'+context.recording.id+' TP use, depletion, acquisition:',uses,depleted,obtained);
 }
 console.log('Replay page: dedicated TP, charges, empty versus legacy unknown, and team privacy passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
