'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../web/replay.js'),'utf8');
const replay=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')):{
 heroNames:['beastmaster','doom_bringer','ogre_magi'],teams:[2,2,3],
 events:[[100,1,'modifier_add','beastmaster','ogre_magi','modifier_stunned',1,3,false,null,5],
         [120,2,'modifier_add','npc_dota_beastmaster_hawk','ogre_magi','modifier_rooted',1,.4,false,'beastmaster_hawk_dive',5]]
};
const names={beastmaster_primal_roar:'原始咆哮',beastmaster_hawk_dive:'俯冲炸弹',doom_bringer_infernal_blade:'阎刃'};
const effect=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/data.js'),'utf8')+'\nReplay.effect',
 {URLSearchParams,location:{search:''}});
const mock={get:()=>new Promise(()=>{}),key:s=>s??'',name:s=>s,item:s=>s,spell:s=>names[s]??s,
 asset:()=>null,effect,esc:s=>s,visible:()=>false};
const c=vm.createContext({Replay:mock,fixture:replay});
vm.runInContext(src+'\ndata=fixture;frames=[];events=fixture.events;packState();',c);
function inspect(hero,time,side='all'){
 Object.assign(c,{hero,time,side});
 return vm.runInContext('seekTime=time;view=side;statusIcons(data.heroNames.indexOf(hero))',c);
}
if(process.argv[2]){
 assert.equal(String(replay.id),'9165234123');
 for(const [actor,control,skill,n] of [
  ['doom_bringer','modifier_bashed','doom_bringer_infernal_blade',28],
  ['beastmaster','modifier_stunned','beastmaster_primal_roar',6],
  ['npc_dota_beastmaster_hawk','modifier_rooted','beastmaster_hawk_dive',54]
 ]){
  const events=replay.events.filter(e=>e[2]==='modifier_add'&&e[3]===actor&&e[5]===control);
  assert.equal(events.length,n);assert.ok(events.every(e=>e[9]===skill));
  assert.match(inspect(events[0][4],events[0][1]+.05),new RegExp(names[skill]));
 }
 console.log('Actual replay: 28 Infernal Blade bashes, 6 Primal Roar stuns, 54 Hawk Dive roots directly attributed.');
}else{
 assert.match(inspect('ogre_magi',1.1),/眩晕 · 技能来源未记录/);
 assert.doesNotMatch(inspect('ogre_magi',1.1),/原始咆哮/);
 assert.match(inspect('ogre_magi',2.1),/兽王的猛禽 · 俯冲炸弹 · 定身/);
 console.log('Legacy unknown source remains unknown; Hawk root is distinct from stun.');
}
