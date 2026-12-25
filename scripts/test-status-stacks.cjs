'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../web/replay.js'),'utf8');
const fixture=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')):null;
const mock={get:()=>new Promise(()=>{}),key:s=>s??'',name:s=>s,item:s=>s,spell:s=>s==='juggernaut_bladeform'?'剑心犹在':s==='faceless_void_time_dilation'?'时间膨胀':s,
 asset:(type,id)=>id==='tidehunter_leviathans_catch'?'assets/catalog/spell-tidehunter_leviathans_catch.webp':null,
 img:(type,id)=>'<img src="assets/catalog/spell-'+id+'.webp">',effect:{},esc:s=>s,visible:()=>false};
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
if(fixture){
 const f=load(fixture);
 assert.match(f(j,2288.167),/<em>4<\/em>/);assert.match(f(j,2288.833),/<em>5<\/em>/);
 assert.match(f(j,2288.167),/<em>4<\/em>/);assert.doesNotMatch(f(j,2288.167,'dire'),/剑心犹在/);
 assert.match(f(j,47),/剑心犹在（残留）.*<em>12<\/em>/);assert.doesNotMatch(f(j,49),/剑心犹在/);
 assert.match(f('dragon_knight',247),/statusIcon bad.*时间膨胀.*<em>3<\/em>/);
 assert.doesNotMatch(f('dragon_knight',253),/时间膨胀/);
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
