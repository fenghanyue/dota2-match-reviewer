'use strict';
require('./build-player.cjs').ensure();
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
 assert.match(art.minimapIcon('bex_and_bogg'),/src="assets\/minimap\/bex\.png".*data-portrait="assets\/hero-bex\.png"/);
 assert.doesNotMatch(art.minimapIcon('unknown_hero'),/minimap\//);
 const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'catalog-7.42.json'),'utf8'));
 const actual=await resolve(catalog);
 for(const id of Object.keys(catalog.heroes)){
  assert.ok(actual.minimapIcon('npc_dota_hero_'+id).includes('src="assets/minimap/'+id+'.png"'),id);
  assert.ok(!actual.img('hero',id).includes('assets/minimap/'),id+' roster keeps its portrait');
 }
 for(const [gear,affix] of [['pogo_stick','enhancement_alert'],['gunpowder_gauntlets','enhancement_alert']]){
  const html=actual.neutralIcons([gear,affix],true);
  assert.match(html,new RegExp('item-'+gear+'\\.webp'));
  assert.match(html,new RegExp('item-'+affix+'\\.webp'));
  assert.equal((html.match(/<button /g)||[]).length,2);
  assert.match(html,/data-label="附魔：警觉"/);
 }
 assert.equal(actual.name('npc_dota_roshan'),'肉山');
 assert.equal(actual.neutralIcons(undefined,true),'');
 assert.equal(actual.neutralIcons([null,null],true),'');
 assert.doesNotMatch(actual.neutralIcons([null,'enhancement_alert'],true),/空栏位/);
 assert.match(actual.img('item','recipe_bloodslinger'),/图纸（血腥投带）.*item-recipe\.webp/s);
 for(const mapBuild of ['dota_v7053','dota_v7054','dota_v7055','dota_v7056','dota_v7057']){
  const map=art.replayMap({mapBuild},false);
  assert.equal(map.image,'assets/map.jpg');
  assert.equal(map.tiles,'assets/map742/');
  assert.deepEqual(Array.from(map.project(16648,16854)),[50,50]);
 }
 assert.equal(art.replayMap({id:'9165234123',patch:'7.42c'},false),null);
 assert.equal(art.replayMap({mapBuild:'dota_v7058'},false),null);
 assert.equal(art.replayMap({mapBuild:'dota_v70540',patch:'7.42'},false),null);
 assert.equal(art.replayMap({mapBuild:'dota_v9999'},true),null);
 assert.equal(art.replayMap({},false),null);
 assert.equal(art.replayMap({},true).label,'7.42 底图');
 await require('./test-map-tiles.cjs')();
 const runeIcons={
  arcane:'arcane',doubledamage:'doubledamage',haste:'haste',invis:'invis',regen:'regen',
 };
 for(const [mod,key] of Object.entries(runeIcons)){
  assert.match(actual.statusArtwork('modifier_rune_'+mod,null,true),new RegExp('spell-rune_'+key+'\\.webp'));
 }
 const glyphs={
  'rune_shield':'runeShield','stunned':'stun','bashed':'bash','rooted':'root','teleporting':'teleport',
  'invisible':'cloak','knockback':'knockback','eul_cyclone':'cyclone','break':'break','ghost_state':'ethereal',
  'juggernaut_bladeform':'blade','juggernaut_bladeform_linger':'bladeLinger','fountain_aura_buff':'fountain',
  'eimermole_miners':'minersAura','black_drake_magic_amplification':'drakeAura',
  'ogre_seal_pup_disapproval':'sealAura','ancient_rock_golem_weakening':'golemAura',
  'bounty_hunter_big_game_hunter_tracks':'hunterTracks',
  'windrunner_tailwind_counter':'tailwind','eimermole_miners_slam_slow':'miners','frogmen_arm_of_the_deep_stun':'frog',
  'ice_shaman_incendiary_bomb':'iceBomb','giant_wolf_intimidate':'intimidate','odobenus_blight_debuff':'blight',
  'ogre_seal_flop_slow':'sealFlop','radigull_eggstremism_slow':'egg','roshan_revengeroar':'roshanRoar',
  'roshan_revengeroar_disarm':'roshanDisarm',
 };
 const silhouettes=new Set();
 for(const [mod,glyph] of Object.entries(glyphs)){
  const html=actual.statusArtwork('modifier_'+mod,null,true);
  assert.ok(html.includes('data-symbol="'+glyph+'"'),mod);
  const silhouette=html.match(/<path d="([^"]+)"/)?.[1];
  assert.ok(silhouette&&!silhouettes.has(silhouette),mod);
  silhouettes.add(silhouette);
 }
 for(const [mod,skill] of [['bashed','roshan_bash'],['stunned','earthshaker_fissure']]){
  const official=actual.statusArtwork('modifier_'+mod,skill,false);
  assert.ok(official.includes('spell-'+skill+'.webp'),skill);
  assert.doesNotMatch(official,/data-symbol/);
 }
 assert.match(actual.img('spell','chaos_knight_armageddon'),/skill-rush-art.*天劫前进.*skill-rush-symbol/);
 const old=await resolve(null);
 assert.equal(old.name('npc_dota_hero_zeus'),'宙斯');
 assert.equal(old.asset('item','item_blink'),'assets/item-blink.png');
 assert.match(old.img('item','item_blink'),/闪烁匕首/);
 console.log('Artwork catalog, canonical names, safe local paths, and three UI fallback states passed.');
})().catch(error=>{ console.error(error);process.exitCode=1; });
