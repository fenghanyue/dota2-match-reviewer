'use strict';
require('./build-player.cjs').ensure();
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const script=name=>fs.readFileSync(path.join(__dirname,'../web',name+'.js'),'utf8');
const ctx=vm.createContext({location:{search:''},URLSearchParams});
for(const name of ['data','common'])vm.runInContext(script(name),ctx);
const {Replay,Review}=vm.runInContext('({Replay,Review})',ctx);
let sheet='';
Review.show=(_,html)=>{sheet=html};
vm.runInContext(script('report-player'),ctx);
const B=vm.runInContext('ReportPlayers',ctx);

function render(data){
  const players=B.build(data,{},data.duration);
  const profile=B.create({data,players,sides:['天辉','夜魇'],scores:[10,20],heroName:i=>Replay.name(players[i].hero),
    face:()=>'',person:()=>'',kda:()=>'',money:String,num:String});
  return {gear:profile.board({board:0}),economy:profile.board({board:1,metric:0}),
    info:i=>{profile.openPlayer(i);return sheet}};
}
function sample({hero='axe',staff=6,buffs=[],state}={}){
  const row=[];
  row[8]=['blink',null,'boots',null,null,null,null,'branches',null];
  if(staff>=0)row[8][staff]='item_ultimate_scepter';
  row[19]=['pogo_stick','enhancement_alert'];
  return {duration:60,heroNames:[hero],playerNames:['Test'],frames:[[30,1,[row]]],
    permanentBuffs:[buffs],aghanimUpgrades:state?[state]:undefined};
}
const lamp=(key,status)=>new RegExp('class="aghLight '+status+'" data-kind="'+key+'"','g');
// Both pages use the same two glyphs. Missing observations must not look like
// known inactive upgrades, including when only one track was recorded.
const pair=Replay.aghPair('active','none');
assert.match(pair,lamp('scepter','on'));
assert.match(pair,lamp('shard','off'));
assert.equal((pair.match(/<svg /g)||[]).length,2);
assert.match(Replay.aghPair(null,'active'),lamp('scepter','unknown'));
assert.match(Replay.aghPair(),/神杖和魔晶状态未知/);
assert.doesNotMatch(Replay.aghPair(),/aghLight off/);
const old=render(sample());
assert.doesNotMatch(old.gear,/正反补|class="permanent"/);
assert.match(old.economy,/正反补/);
assert.match(old.gear,/class="gearMain".*item-blink.*item-boots/);
assert.match(old.gear,/class="gearBag".*item-ultimate_scepter.*item-branches/);
assert.match(old.gear,/class="neutral-inline".*item-pogo_stick.*item-enhancement_alert/);
assert.match(old.gear,lamp('scepter','off')); // backpack slot 6
assert.match(old.gear,lamp('shard','off'));
assert.match(old.info(0),/背包.*item:0:6.*item:0:7/);
assert.match(render(sample({staff:5})).gear,lamp('scepter','on'));
const consumed=render(sample({staff:-1,buffs:[['ultimate_scepter_2',1],['aghanims_shard',1],['duel_damage',47]]}));
assert.match(consumed.gear,lamp('scepter','on'));
assert.match(consumed.gear,lamp('shard','on'));
assert.equal((consumed.gear.match(/class="permanent"/g)||[]).length,1);
assert.match(consumed.info(0),/已吸收神杖/);
assert.match(render({...sample(),permanentBuffs:undefined}).gear,lamp('shard','unknown'));

const hero='invoker';
const retained=render(sample({hero,staff:5,buffs:[['aghanims_shard',1]]}));
assert.match(retained.gear,/重新解析/);
assert.match(retained.gear,lamp('scepter','unknown'));
assert.match(retained.info(0),/魔晶已生效 · 分系未记录/);
assert.match(render(sample({hero,staff:5,state:['none','none']})).gear,lamp('scepter','off'));
for(const [a,b,staff,shard] of [['quas','wex','冰','雷'],['wex','exort','雷','火'],['exort','quas','火','冰']]){
  const p=render(sample({hero,staff:5,state:[a,b]}));
  const lights=Replay.aghPair(a,b,true);
  for(const glyph of [Replay.aghLight(false,a,true),Replay.aghLight(true,b,true)]){
    assert.ok(lights.includes(glyph));
    assert.ok(p.gear.includes(glyph));
    assert.ok(p.info(0).includes(glyph));
  }
  assert.match(p.gear,new RegExp('class="'+a+'">'+staff+'<'));
  assert.match(p.gear,new RegExp('class="'+b+'">'+shard+'<'));
  assert.ok(p.info(0).includes('神杖已生效 · '+staff+'系'));
  assert.ok(p.info(0).includes('魔晶已生效 · '+shard+'系'));
}
const file=process.argv[2]||path.join(__dirname,'../data/replay.json');
if(fs.existsSync(file)){
  const data=JSON.parse(fs.readFileSync(file));
  if(String(data.id)==='9165034472'&&data.permanentBuffs){
    const report=render(data);
    assert.equal((report.gear.match(lamp('scepter','on'))||[]).length,5);
    assert.equal((report.gear.match(lamp('shard','on'))||[]).length,4);
    assert.ok(report.info(0).includes(data.aghanimUpgrades?'魔晶已生效 · 雷系':'魔晶已生效 · 分系未记录'));
  }
}
console.log('PASS inline backpack, main vs inactive Scepter, consumed upgrades and separate Invoker choices');
