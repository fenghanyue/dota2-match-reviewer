'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../web/replay.js'),'utf8');
const fixture=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')):null;
const effect=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/data.js'),'utf8')+'\nReplay.effect',
 {URLSearchParams,location:{search:''}});
const mock={get:()=>new Promise(()=>{}),key:s=>s??'',name:s=>s,item:s=>s,spell:s=>s==='juggernaut_bladeform'?'剑心犹在':s==='faceless_void_time_dilation'?'时间膨胀':s,
 asset:(type,id)=>id==='tidehunter_leviathans_catch'?'assets/catalog/spell-tidehunter_leviathans_catch.webp':null,
 img:(type,id)=>'<img src="assets/catalog/spell-'+id+'.webp">',effect,esc:s=>s,visible:()=>false};
function load(replay){
 const c=vm.createContext({Replay:mock,fixture:replay});
 vm.runInContext(src+'\ndata=fixture;frames=[];events=fixture.events;packState();',c);
 return (hero,time,view='all')=>{Object.assign(c,{hero,time,selectedView:view});return vm.runInContext('seekTime=time;view=selectedView;statusIcons(data.heroNames.indexOf(hero))',c)};
}
const e=(time,type,source,target,mod,n,dur=-1,mask=5)=>[time,time,type,source,target,mod,n,dur,null,null,mask];
const j='juggernaut',base='modifier_juggernaut_bladeform',linger=base+'_linger';
const a=load({heroNames:[j],teams:[2],events:[
 e(1,'modifier_stack_event',j,j,base,1),e(2,'modifier_stack_event',j,j,base,4),
 e(3,'modifier_add',j,j,linger,0,2),e(3,'modifier_stack_event',j,j,linger,4,2),
 e(5,'modifier_remove',j,j,linger,0,2),e(6,'modifier_stack_event',j,j,base,3),e(7,'modifier_stack_event',j,j,base,0)
]});
assert.match(a(j,1),/<em>1<\/em>/);assert.match(a(j,2),/<em>4<\/em>/);
assert.equal(a(j,2,'dire'),'');assert.equal((a(j,3).match(/class="statusIcon/g)||[]).length,1);
assert.match(a(j,3),/剑心犹在（残留）/);assert.equal(a(j,5),'');assert.equal(a(j,7),'');
const remain=load({heroNames:[j],teams:[2],events:[
 e(1,'modifier_add','faceless_void',j,'modifier_faceless_void_time_dilation_slow',1,6),
 e(2,'modifier_stack_event','faceless_void',j,'modifier_faceless_void_time_dilation_slow',2,6),
 e(3,'modifier_remove','faceless_void',j,'modifier_faceless_void_time_dilation_slow',2,6),
 e(4,'modifier_add','beastmaster',j,'modifier_stunned',1,3),
 e(5,'modifier_remove','beastmaster',j,'modifier_stunned',1,3),
 e(6,'modifier_add','beastmaster',j,'modifier_stunned',1,-1),
 e(7,'modifier_remove','beastmaster',j,'modifier_stunned',1,-1)
]});
assert.match(remain(j,2.4),/剩余 4\.6 秒/); // future dispel at 3 is not the initial duration
assert.equal(remain(j,3),''); // recorded removal ends the icon at 3
assert.match(remain(j,4.5),/剩余 2\.5 秒/);
assert.doesNotMatch(remain(j,6.5),/剩余/); // missing initial duration is not inferred
assert.equal(remain(j,2.4,'dire'),''); // visible stack/time data uses existing fog gate
if(fixture){
 const f=load(fixture);
 if(fixture.id==='9165034472'){
 assert.match(f(j,2288.167),/<em>4<\/em>/);assert.match(f(j,2288.833),/<em>5<\/em>/);
 assert.match(f(j,2288.167),/<em>4<\/em>/);assert.doesNotMatch(f(j,2288.167,'dire'),/剑心犹在/);
 assert.match(f(j,47),/剑心犹在（残留）.*<em>12<\/em>/);assert.doesNotMatch(f(j,49),/剑心犹在/);
 assert.match(f('dragon_knight',247),/statusIcon bad.*时间膨胀.*<em>3<\/em>/);
 assert.doesNotMatch(f('dragon_knight',253),/时间膨胀/);
 }
 if(fixture.id==='9165234123'){
  assert.match(f('beastmaster',466),/时间膨胀 · 3 层 · 剩余 1\.4 秒/);
  assert.doesNotMatch(f('beastmaster',467.5),/时间膨胀/);
 }
}
const tide='tidehunter',catchKey='modifier_tidehunter_leviathans_catch_counter';
const fish=load({heroNames:[tide],teams:[2],events:[
 e(1,'modifier_add',tide,tide,catchKey,0),e(2,'modifier_stack_event',tide,tide,catchKey,1),
 e(3,'death','slark',tide,null,0),e(4,'modifier_stack_event',tide,tide,catchKey,3),
]});
assert.equal(fish(tide,1),'');
assert.match(fish(tide,3.5),/利维坦的渔获.*spell-tidehunter_leviathans_catch\.webp.*<em>1<\/em>/);
assert.match(fish(tide,4),/<em>3<\/em>/);
assert.equal(fish(tide,4,'dire'),'');
if(process.argv[3]){
 const imported=load(JSON.parse(fs.readFileSync(process.argv[3],'utf8')));
 assert.match(imported(tide,1566.3),/利维坦的渔获.*<em>14<\/em>/);
 assert.match(imported(tide,1598),/利维坦的渔获.*<em>15<\/em>/);
 assert.match(imported(tide,1566.3),/利维坦的渔获.*<em>14<\/em>/);
 console.log('Imported replay 9165234123: verified Tidehunter 14 → 15 at 26:38 → 14 on reverse seek.');
}
console.log('Status stacks: real Bladeform 4→5→4, hidden count, separate linger expiry, Time Dilation slow stacks');
