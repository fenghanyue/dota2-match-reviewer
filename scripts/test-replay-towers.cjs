const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ctx=vm.createContext({URLSearchParams,location:{search:""}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../web/data.js'),'utf8'),ctx);
const script=fs.readFileSync(path.join(__dirname,'../web/replay.js'),'utf8').split('(async()=>{')[0];
vm.runInContext(script,ctx);
const evalWith=(code,bindings)=>vm.runInContext(code,Object.assign(ctx,bindings));
const sites=[[7,21000,18000,3,null],[8,18000,18000,3,null],[12,12000,13000,2,null]];
const row=(id,hp,mask)=>[...sites.find(s=>s[0]===id).slice(0,4),hp,2500,mask];
const frames=[[0,0,[],[row(7,700,14),row(8,950,14),row(12,800,13)]],
 [15,.5,[],[row(7,0,14),row(8,25,14),row(12,800,13)]],
 [30,1,[],[row(8,0,14),row(12,800,13)]],
 [45,1.5,[],[row(8,0,15),row(12,800,13)]]];
const event=[12,.4,'tower','windrunner','npc_dota_badguys_tower2_mid'];
const packed=evalWith('packTowers(input,fixture,logs)',{input:sites,fixture:frames,logs:[event]});
const render=(at,side,f)=>evalWith('seekTime=t;view=s;constMap=new Map(f[3].map(r=>[r[0],r]));obj.map(site=>tower(site,constMap)).join("")',{t:at,s:side,f,obj:packed,constMap:null});
for(const side of ['rad','dire','all']){
 assert.match(render(.39,side,frames[0]),/data-tower="7"/);
 assert.doesNotMatch(render(.4,side,frames[0]),/data-tower="7"/);
 assert.match(render(.39,side,frames[0]),/data-tower="7"/);
}
assert.match(render(.39,'rad',frames[0]),/data-tower="8"/);
assert.match(render(1,'rad',frames[2]),/data-tower="8"/);
assert.doesNotMatch(render(1,'all',frames[2]),/data-tower="8"/);
assert.doesNotMatch(render(1.5,'rad',frames[3]),/data-tower="8"/);
assert.doesNotMatch(render(.39,'rad',frames[0]),/data-hp|当前血量/);
assert.equal(render(.39,"rad",frames[0]),render(.39,"rad",[0,0,[],[row(7,1,14),row(8,1,14),row(12,800,13)]]));
const ambiguous=evalWith('packTowers(input,fixture,logs)',{input:sites,fixture:[frames[0],[15,.5,[],[row(7,0,14),row(8,0,14)]]],logs:[event]});
assert.ok(ambiguous.every(s=>s.publicDeath===Infinity));
if(process.argv[2]){
 const demo=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
 const actual=evalWith('packTowers(input,fixture,logs)',{input:demo.towers,fixture:demo.frames,logs:demo.events});
 assert.equal(demo.id,'9165034472');
 assert.equal(actual.length,22);
 assert.equal(actual.filter(t=>Number.isFinite(t.publicDeath)).length,14);
 assert.equal(actual.find(t=>t.id===997).publicDeath,577.2);
 assert.equal(actual.find(t=>t.id===974).publicDeath,2718.434);
 assert.equal(actual.find(t=>t.id===1005).publicDeath,2726.9);
}
console.log('Tower positions, public death boundary, forward/back seek, hidden HP and ambiguous matching verified.');
