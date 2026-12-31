'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const files=require('./player-source.cjs').files('panels').map(f=>fs.readFileSync(path.join(__dirname,'../web',f),'utf8'));
const elements=new Map();
const element=selector=>{if(!elements.has(selector))elements.set(selector,{classList:{toggle(){},add(){}}});return elements.get(selector)};
const context=vm.createContext({URLSearchParams,clearInterval,location:{search:'?source=import'},document:{querySelector:element,querySelectorAll:()=>[]},
fetch:async resource=>({ok:resource==='/import/replay.json',json:async()=>({id:'fixture',duration:10,heroNames:['sniper'],teams:[3],frames:[[0,0,[[8000,8000,1,1,1,1,1,15,['boots',null,null,null,null,null,'blink',null,'branches'],[]]],[]],[15,.5,[[8000,8000,1,1,1,1,1,15,['blink',null,null,null,null,null,null,'boots',null],[]]],[]]]})})});
function render(view,at){vm.runInContext(`detail=true;view=${JSON.stringify(view)};seek(${at});`,context);return element('#card').innerHTML}
function backpack(html){return html.split('class="backpack-gear"')[1]?.split(/class="(?:neutral-gear|agh-pair)/)[0]}
function inGearRow(html){return html.includes('<div class="slotrow other"><div class="backpack-gear">')}
(async()=>{
 for(const source of files)await vm.runInContext(source,context);
 let html=render('all',0), pack=backpack(html);
 assert.doesNotMatch(html,/data-a="details"|>详情</);
 assert.ok(inGearRow(html),'backpack starts the secondary gear row');
 assert.match(pack,/item-blink\.png/);assert.match(pack,/item-branches\.png/);
 assert.equal((pack.match(/class="slot "/g)||[]).length,2);
 assert.doesNotMatch(html.split('class="backpack-gear"')[0],/item-blink\.png/);
 html=render('dire',.5);pack=backpack(html);
 assert.match(pack,/item-boots\.png/);assert.doesNotMatch(pack,/item-blink\.png/);
 assert.match(html.split('class="backpack-gear"')[0],/item-blink\.png/);
 assert.equal(backpack(render('rad',.5)),undefined);
 assert.match(backpack(render('dire',0)),/item-branches\.png/);
 vm.runInContext('frames[0][2][0][8].length=6',context);
 assert.equal(backpack(render('all',0)),undefined);
 if(process.argv[2]){
  context.recording=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
  vm.runInContext("data=recording;frames=data.frames;events=[];who=data.heroNames.indexOf('sniper');packState();",context);
  html=render('all',132.667); assert.match(backpack(html),/item-wraith_band\.png/);
  assert.ok(inGearRow(html));
  assert.doesNotMatch(html.split('class="backpack-gear"')[0],/item-wraith_band\.png/);
  element('#next').onclick();html=element('#card').innerHTML;
  assert.equal((backpack(html).match(/slot empty/g)||[]).length,3);assert.match(html,/item-wraith_band\.png/);
  element('#prev').onclick();assert.match(backpack(element('#card').innerHTML),/item-wraith_band\.png/);
  assert.equal(backpack(render('rad',132.667)),undefined);
  vm.runInContext("who=data.heroNames.indexOf('juggernaut')",context);
  html=render('all',1380.167);
  assert.ok(inGearRow(html));
  assert.match(html,/class="backpack-gear".*class="neutral-gear".*data-label="附魔：.*class="agh-pair/);
  assert.equal((backpack(html).match(/<button /g)||[]).length,3);
  assert.equal(backpack(render('dire',1380.167)),undefined);
  console.log('9165034472: Sniper moved Wraith Band into main inventory (02:12.667→02:13.167), verified next/previous and enemy privacy.');
 }
 console.log('Replay page: backpack slot order/holes, seek/move, enemy privacy, and legacy six-slot input passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
