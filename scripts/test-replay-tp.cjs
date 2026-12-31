'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const files=require('./player-source.cjs').files('panels').map(f=>fs.readFileSync(path.join(__dirname,'../web',f),'utf8'));
const elements=new Map();
const element=selector=>{if(!elements.has(selector))elements.set(selector,{classList:{toggle(){},add(){}}});return elements.get(selector)};
const makeHero=(tp,mask=15)=>[8000,8000,1,1,1,1,1,mask,['boots',null,null,null,null,null],[],null,null,0,0,0,0,0,null,null,null,tp];
const context=vm.createContext({URLSearchParams,clearInterval,location:{search:'?source=import'},document:{querySelector:element,querySelectorAll:()=>[]},
fetch:async resource=>({ok:resource==='/import/replay.json',json:async()=>({id:'fixture',duration:2,heroNames:['sniper'],teams:[3],frames:[[0,0,[makeHero(['tpscroll',3])],[]],[15,.5,[makeHero(['tpscroll',2])],[]],[30,1,[makeHero([])],[]],[45,1.5,[makeHero(undefined)],[]]]})})});
function checkPanels(view,at){
 for(const detail of [false,true]){
  vm.runInContext(`detail=${detail};view=${JSON.stringify(view)};seek(${at});`,context);
  const html=element(detail?'#card':'#roster').innerHTML;
  assert.match(html,detail?/herohead/:/class="kit"/);
  assert.doesNotMatch(html,/tp-gear|tp-count|item-tpscroll/);
 }
}
(async()=>{
 for(const source of files)await vm.runInContext(source,context);
 for(const view of ['all','rad','dire'])for(const t of [0,.5,1,1.5])checkPanels(view,t);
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
   checkPanels('all',pair.prev);
   checkPanels('all',pair.at);
   checkPanels(context.recording.teams[pair.j]===2?'dire':'rad',pair.at);
  }
  console.log('Real DEM #'+context.recording.id+' TP use, depletion, acquisition:',uses,depleted,obtained);
 }
 console.log('Replay page: TP data retained in export, hidden on both panels for all views.');
})().catch(e=>{console.error(e);process.exitCode=1});
