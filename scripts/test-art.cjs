'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

const source=fs.readFileSync(path.join(__dirname,'../web/data.js'),'utf8');
async function resolve(catalog){
 const calls=[];
 const context=vm.createContext({URLSearchParams,location:{search:'?source=import'},fetch:async resource=>{
  calls.push(resource);
  if(resource==='assets/catalog.json')return {ok:!!catalog,json:async()=>catalog};
  return {ok:true,json:async()=>({heroNames:['bex'],frames:[[0,0,[]]]})};
 }});
 const replay=vm.runInContext(source+'\nReplay',context);
 await replay.get();
 assert.deepEqual(calls,['assets/catalog.json','/import/replay.json']);
 return replay;
}
(async()=>{
 const art=await resolve({
  heroes:{bex:{name:'贝格至友',icon:'assets/hero-bex.png'},beastmaster:{name:'兽王',icon:'assets/heroes/beastmaster.webp'}},
  items:{arcane_boots:{name:'奥术鞋',icon:'assets/item-arcane_boots.png'},legacy_item:{name:'测试装备',icon:null}},
  abilities:{beastmaster_wild_axes:{name:'野性之斧',icon:'assets/ability-beastmaster_wild_axes.webp'},
   unsafe:{name:'异常技能',icon:'https://example.com/unsafe.png'},parent:{name:'测试',icon:'assets/../data/report.png'}},
  aliases:{hero:{bex_and_bogg:'bex'},item:{old_boots:'arcane_boots'},ability:{wild_axes:'beastmaster_wild_axes'}}
 });
 assert.equal(art.key('npc_dota_hero_bex'),'bex');
 assert.equal(art.name('bex_and_bogg'),'贝格至友');
 assert.equal(art.name('CDOTA_Unit_Hero_Beastmaster'),'兽王');
 assert.equal(art.item('item_old_boots'),'奥术鞋');
 assert.equal(art.spell('wild_axes'),'野性之斧');
 assert.equal(art.asset('hero','bex'),'assets/hero-bex.png');
 assert.equal(art.asset('item','legacy_item'),null);
 assert.equal(art.asset('spell','unsafe'),null);
 assert.equal(art.asset('spell','parent'),null);
 assert.match(art.img('item','legacy_item'),/missing-art.*测试装备/);
 assert.match(art.img('item','strange_pickup'),/missing-art.*strange pickup/);
 assert.match(art.img('item',null),/empty-art.*空装备栏/);
 assert.match(art.emptyArt('item','',true),/unknown-art.*状态未知/);
 assert.match(art.img('hero','bex'),/src="assets\/hero-bex.png".*onerror/);
 const actual=await resolve(JSON.parse(fs.readFileSync(path.join(__dirname,'catalog-7.42.json'),'utf8')));
 for(const [gear,affix] of [['pogo_stick','enhancement_alert'],['gunpowder_gauntlets','enhancement_alert']]){
  const html=actual.neutralIcons([gear,affix],true);
  assert.match(html,new RegExp('item-'+gear+'\\.webp'));
  assert.match(html,new RegExp('item-'+affix+'\\.webp'));
  assert.equal((html.match(/<button /g)||[]).length,2);
  assert.match(html,/data-label="附魔：警觉"/);
 }
 assert.equal(actual.neutralIcons(undefined,true),'');
 assert.equal(actual.neutralIcons([null,null],true),'');
 assert.doesNotMatch(actual.neutralIcons([null,'enhancement_alert'],true),/空栏位/);
 assert.match(actual.img('item','recipe_bloodslinger'),/图纸（血腥投带）.*item-recipe\.webp/s);
 for(const mapBuild of ['dota_v7053','dota_v7054']){
  const map=art.replayMap({mapBuild},false);
  assert.equal(map.image,'assets/map.jpg');
  assert.deepEqual(Array.from(map.project(16648,16854)),[50,50]);
 }
 assert.equal(art.replayMap({id:'9165234123',patch:'7.42c'},false),null);
 assert.equal(art.replayMap({mapBuild:'dota_v70540',patch:'7.42'},false),null);
 assert.equal(art.replayMap({mapBuild:'dota_v9999'},true),null);
 assert.equal(art.replayMap({},false),null);
 assert.equal(art.replayMap({},true).label,'7.42 底图');
 const old=await resolve(null);
 assert.equal(old.name('npc_dota_hero_zeus'),'宙斯');
 assert.equal(old.asset('item','item_blink'),'assets/item-blink.png');
 assert.match(old.img('item','item_blink'),/闪烁匕首/);
 console.log('Artwork catalog, canonical names, safe local paths, and three UI fallback states passed.');
})().catch(error=>{ console.error(error);process.exitCode=1; });
