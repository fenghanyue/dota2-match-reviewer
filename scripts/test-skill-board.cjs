'use strict';
require('./build-player.cjs').ensure();
// Verify learning order against replay events, independent of the hero's level.
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const ctx=vm.createContext({location:{search:''},URLSearchParams,fetch:async()=>({
  ok:true,json:async()=>JSON.parse(read('scripts/catalog-7.42.json'))
})});
for(const name of ['data','common','talents','equipment'])vm.runInContext(read('web/'+name+'.js'),ctx);
const {Replay,Review,TalentData}=vm.runInContext('({Replay,Review,TalentData})',ctx);
let sheet='';
Review.show=(_,html)=>{sheet=html};
vm.runInContext(read('web/report-player.js'),ctx);
const ReportPlayers=vm.runInContext('ReportPlayers',ctx);
function pages(data){
  const players=ReportPlayers.build(data,{},data.duration);
  const heroName=i=>Replay.esc(Replay.name(players[i].hero));
  const face=i=>Replay.img('hero',players[i].hero,'face');
  const profile=ReportPlayers.create({data,players,sides:['天辉','夜魇'],heroName,face,
    person:i=>face(i)+heroName(i),money:String,num:String,kda:()=>''});
  const html=profile.board({board:4});
  const rail={clientWidth:361,scrollLeft:0,innerHTML:''},axis={};
  profile.bindSkills({querySelector:s=>s==='.eqRail'?rail:axis});
  const allRows=()=>Array.from(rail.innerHTML.matchAll(/data-a="skillGroup:(\d+):(\d+)"/g),m=>{
    sheet='';
    profile.skillGroup(+m[1],+m[2]);
    return sheet;
  }).join('');
  return {routes:html+rail.innerHTML,axis:axis.innerHTML,allRows,trees:profile.board({board:5}),
    inspect:(i,j)=>{sheet='';profile.learn(i,j);return sheet},
    detail:i=>{profile.openPlayer(i,2);return sheet}};
}
async function test(){
  await Replay.loadCatalog();
  assert.equal(ReportPlayers.metrics.length,6);
  const [tier,left,right]=TalentData.tree('juggernaut')[0];
  assert.equal(tier,10);
  const data={mapBuild:'dota_v7054',heroNames:['juggernaut'],duration:1800,frames:[[1,0,[[]]]],
    skillUpgrades:[[0,-30,0,'juggernaut_blade_fury',1],[2,500,0,'special_bonus_attributes',1],
      [4,1500,0,left.key,1],[3,500,0,right.key,1],[5,1600,0,'special_bonus_unknown',1]]};
  const {routes,trees,detail,axis,allRows,inspect}=pages(data);
  assert.match(routes,/data-a="skillGroup:0:0"[^>]*赛前/);
  assert.match(axis,/0′.*3′.*6′.*9′.*12′/);
  assert.match(routes,/class="talent attr">＋/);
  assert.doesNotMatch(routes,/顺序|点图标回看/);
  assert.equal((allRows().match(/data-a="watchSkill:0:500"/g)||[]).length,2);
  assert.match(inspect(0,1),/属性提升/);
  assert.match(inspect(0,2),/10 级天赋 · 右侧 · 已选/);
  assert.ok(inspect(0,2).includes(Replay.esc(right.name)));
  assert.ok(inspect(0,2).includes(Replay.esc(left.name)));
  assert.match(inspect(0,3),/10 级天赋 · 左侧 · 后补/);
  assert.ok(routes.indexOf('10右')<routes.indexOf('10左'));
  assert.equal((trees.match(/class="talentTier"/g)||[]).length,4);
  assert.match(trees,/talentPick later" data-a="learn:0:3"/);
  assert.match(trees,/talentPick" data-a="learn:0:2"/);
  assert.match(trees,/未确认左右分支/);
  assert.match(trees,/learn:0:4/);
  assert.ok(trees.includes(Replay.esc(left.name))&&trees.includes(Replay.esc(right.name)));
  assert.ok(detail(0).includes(Replay.esc(left.name)));
  assert.match(detail(0),/后补/);
  const unknown=pages({...data,mapBuild:'unsupported'});
  assert.doesNotMatch(unknown.trees,/talentTier|talentPick|\{s:/);
  assert.match(unknown.trees,/未确认左右分支/);
  const frame=(second,abilities)=>{
    const row=[];
    row[9]=abilities;
    return [second*30,second,[row]];
  };
  const old=pages({...data,skillUpgrades:undefined,frames:[
    frame(0,[['juggernaut_blade_fury',1],[left.key,0]]),
    frame(1,[['juggernaut_blade_fury',2],[left.key,1],['juggernaut_healing_ward',1]])]});
  assert.match(old.routes,/重新解析/);
  assert.equal((old.routes.match(/class="routePoint /g)||[]).length,1);
  assert.match(old.allRows(),/watchSkill:0:1/);
  assert.match(old.trees,/重新解析/);
  assert.doesNotMatch(old.trees,/talentPick|talentOption/);
  const file=process.argv[2]||path.join(__dirname,'../data/replay.json');
  if(fs.existsSync(file)){
    const replay=JSON.parse(fs.readFileSync(file,'utf8'));
    if(String(replay.id)==='9165034472'){
      const real=pages(replay);
      assert.equal((real.routes.match(/class="eqHero"/g)||[]).length,10);
      const records=real.allRows();
      assert.equal((records.match(/class="eqDetail learnDetail"/g)||[]).length,265);
      assert.equal((records.match(/class="talent attr"/g)||[]).length,63);
      assert.equal((records.match(/class="otherTalent"/g)||[]).length,43);
      const times=Array.from(records.matchAll(/data-a="watchSkill:(\d+):([.\d]+)"/g),m=>m[1]+':'+m[2]).sort();
      assert.deepEqual(times,replay.skillUpgrades.map(([,time,h])=>h+':'+Math.max(0,time)).sort());
      assert.equal((real.trees.match(/class="talentTier"/g)||[]).length,40);
      assert.equal((real.trees.match(/class="talentOption talentPick/g)||[]).length,43);
      assert.equal((real.trees.match(/talentPick later/g)||[]).length,6);
      assert.doesNotMatch(real.trees,/数值未知|未确认左右分支|\{s:/);
      assert.match(real.detail(2),/14:10[\s\S]*10左[\s\S]*剑心效果获得间隔/);
      assert.match(real.detail(2),/39:06[\s\S]*25左[\s\S]*剑舞吸血/);
    }
  }
  console.log('PASS skill order, attribute upgrades, both talent branches, timestamps, duplicate tiers and legacy fallbacks');
}
test().catch(e=>{console.error(e);process.exitCode=1});
