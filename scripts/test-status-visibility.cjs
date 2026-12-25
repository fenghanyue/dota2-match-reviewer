'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../web/replay.js'),'utf8');
const effect=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/data.js'),'utf8')+'\nReplay.effect',
 {URLSearchParams,location:{search:''}});
const mock={get:()=>new Promise(()=>{}),key:s=>s??'',name:s=>s,spell:s=>s,item:s=>s,asset:()=>null,effect,esc:s=>s,visible:()=>false};
function check(replay){
 const c=vm.createContext({Replay:mock,fixture:replay});
 vm.runInContext(src+'\ndata=fixture;frames=[];events=fixture.events;packState();',c);
 return (hero,time,view='all')=>{Object.assign(c,{hero,time,selectedView:view});return vm.runInContext('seekTime=time;view=selectedView;statusIcons(data.heroNames.indexOf(hero))',c)};
}
const ev=(t,type,source,mod,n,dur,mask)=>[t,t,`modifier_${type}`,source,'dragon_knight',mod,n,dur,null,null,mask];
const m='modifier_shadow_demon_shadow_poison';
const f=check({heroNames:['dragon_knight'],teams:[2],events:[
 ev(1,'add','rubick',m,1,10,15),ev(1,'stack_event','rubick',m,1,10,15),
 ev(7,'stack_event','rubick',m,2,10,5),ev(12,'remove',null,m,0,10,5)
]});
assert.match(f('dragon_knight',8),/rubick.*暗影剧毒.*<em>2<\/em>/);
assert.doesNotMatch(f('dragon_knight',8,'dire'),/<em>2<\/em>/);
assert.doesNotMatch(f('dragon_knight',11.5,'dire'),/暗影剧毒/);
assert.match(f('dragon_knight',11.5,'rad'),/暗影剧毒/);
assert.equal(f('dragon_knight',12),'');
const fx=process.argv[2]&&JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
if(fx){
 const d=check(fx);
 assert.match(d('dragon_knight',91),/statusIcon bad.*暗影剧毒.*<em>4<\/em>/);
 assert.doesNotMatch(d('dragon_knight',101),/暗影剧毒/);
 const buff=fx.events.find(e=>e[2]==='modifier_add'&&e[5]==='modifier_legion_commander_press_the_attack'&&e[1]>0.1);
 assert.match(d(buff[4],buff[1]+.06),/statusIcon good.*强攻/);
 console.log('Verified replay buff:',buff.slice(0,8));
}
console.log('Status visibility verified: explicit buff, refreshed poison, missing actor, hidden stacks and hidden refresh.');

const doom=process.argv[3]&&JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
if(doom){
 const d=check(doom);
 assert.match(d('doom_bringer',912),/诡计之雾/);
 assert.match(d('doom_bringer',912),/王者之戒光环/);
 assert.match(d('doom_bringer',912),/恢复头巾光环/);
 assert.doesNotMatch(d('doom_bringer',912,'dire'),/诡计之雾|恢复头巾光环/);
 assert.doesNotMatch(d('doom_bringer',912.5),/诡计之雾/);
 assert.match(d('doom_bringer',913),/焦土/);
 assert.match(d('doom_bringer',918),/相位移动/);
 console.log('Imported replay 9165234123: Doom 15:12 smoke + Basilius + headdress, break at 912.433, then Scorched Earth and Phase Boots.');
}

const tower=check({heroNames:['dragon_knight'],teams:[2],events:[
 ev(1,'add','npc_dota_goodguys_tower1_mid','modifier_tower_aura_bonus',0,.5,15),
 ev(4,'remove','npc_dota_goodguys_tower1_mid','modifier_tower_aura_bonus',0,.5,15),
]});
assert.match(tower('dragon_knight',2),/天辉防御塔 · 防御塔光环.*tower-aura-glyph/);
assert.doesNotMatch(tower('dragon_knight',2),/⬆/);
assert.equal(tower('dragon_knight',4),'');

const aura='modifier_tower_aura_bonus';
const t1='npc_dota_goodguys_tower1_top',t3='npc_dota_goodguys_tower3_top',t4='npc_dota_goodguys_tower4';
const wrong='npc_dota_badguys_tower4';
const flow=(events)=>check({heroNames:['dragon_knight'],teams:[2],events});
const begin=ev(2,'add',t3,aura,0,.5,15), end=ev(5,'remove',t4,aura,0,.5,15);
const wrongEnd=ev(5,'remove',wrong,aura,0,.5,15);
assert.match(flow([begin,end])('dragon_knight',4),/tower-aura-glyph/);
assert.equal(flow([begin,end])('dragon_knight',5),'');
assert.equal(flow([begin,wrongEnd])('dragon_knight',4),''); // nominal .5s only
assert.equal(flow([begin,ev(3,'add',t1,aura,0,.5,15),end])('dragon_knight',4),''); // ambiguous
const realTower=process.argv[3]&&JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
if(realTower){
 const draw=check(realTower), count=t=>(draw('beastmaster',t).match(/tower-aura-glyph/g)||[]).length;
 assert.equal(count(317),1);
 assert.equal(count(318.4),0);
 assert.equal(count(469.6),1);
 assert.equal(count(470.1),0);
 console.log('Imported replay 9165234123: Beastmaster tower aura counts at 317 / 318.4 / 469.6 / 470.1 = 1 / 0 / 1 / 0.');
}
