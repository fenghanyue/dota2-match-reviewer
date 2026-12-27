// Independent denominators from #31. Each assertion verifies a single field;
// a verified field is deliberately not a claim about every form of the skill.
'use strict';
const assert=require('node:assert/strict');
const {compareStatuses}=require('./battle-timing.cjs');
const hole='enigma_black_hole',sphere='faceless_void_chronosphere',rain='abyssal_underlord_firestorm';
const cask='witch_doctor_paralyzing_cask',wards='shadow_shaman_mass_serpent_ward',shell='sniper_shrapnel';
const storms={
 '9165679765':[95,777,0,1,0,[425,485]],
 '9166159915':[102,779,38,1,0,[425,465]],
 '9167599923':[80,588,4,4,2,[425]]
};
const snakes={'9165199984':9,'9166999993':12,'9168079938':7,'9168079939':12};
const pits={'9166999993':6,'9169518298':4};
const stolen={'9169799958':9,'9170099896':17};
function checkFields(d,model){
 const id=String(d.id),b=d.battle,rows=[],key=i=>b.names[b.casts[i]?.[1]];
 const casts=k=>b.casts.filter(c=>b.names[c[1]]===k);
 const actions=k=>(b.actions||[]).filter(a=>b.names[a[1]]===k);
 const regions=k=>b.regions.filter(r=>key(r[2])===k);
 const flights=k=>b.flights.filter(f=>b.names[f[2]]===k);
 const channels=k=>b.channels.filter(r=>key(r[2])===k);
 const moves=k=>b.moves.filter(r=>key(r[2])===k);
 const hits=k=>b.hits.filter(r=>b.names[r[1]]===k);
 const times=k=>casts(k).map(c=>c[0]);
 const field=(k,what,got,expected,start=times(k)[0])=>{
  assert.equal(got,expected,[id,k,what,got,'expected',expected].join(' '));
  assert.ok(Number.isFinite(start));
  rows.push([id,d.mapBuild,k,what,start,got,expected,'已验证']);
 };
 const count=(k,n)=>field(k,'施放数',casts(k).length,n);
 const unique=rows=>new Set(rows).size;
 if(id==='9165539324'||id==='9169239061'){
  const k='broodmother_sticky_snare',n=id==='9165539324'?3:4,ends=regions(k);
  count(k,n);
  field(k,'两端分别与状态矢量相差小于 1',unique(ends.filter(r=>(r[9]&131072)&&r[19]>=0&&r[19]<1000).map(r=>r[3])),2*n);
  field(k,'主端预警和实测生效时刻',ends.filter(r=>(r[9]&512)&&(r[9]&64)&&
   Math.abs(r[10]-r[22]-2000)<100&&r[10]<r[1]).length,n);
  const roots=b.links.filter(l=>b.names[l[8]]===k&&b.names[l[2]]==='modifier_broodmother_sticky_snare_root');
  field(k,'各受控英雄独立添加和移除',roots.filter(l=>l[1]>=0&&l[9]>l[0]).length,4,roots[0]?.[0]);
 }
 if(id==='9170099995'){
  const k='zuus_lightning_hands',rows=actions(k);
  field(k,'普攻和首道弧形闪电同目标、同毫秒',rows.filter(a=>a[5]===2&&a[8]===0&&
   hits('zuus_arc_lightning').some(h=>h[2]===a[2]&&h[3]===a[6]&&h[0]===a[0]&&h[7]===a[7]&&(h[12]&512))).length,14,1350867);
  assert.equal(casts(k).length,0);
  assert.ok(casts('zuus_arc_lightning').some(c=>c[0]===1349633));
  assert.ok(!rows.some(a=>a[0]===1349633));
 }
 if(id==='9165034472'||id==='9165679289'){
  const n=id==='9165034472'?9:8;
  count(sphere,n);
  field(sphere,'效果实体、粒子与半径 500',unique(regions(sphere)
    .filter(z=>(z[9]&7)===7&&z[6]===500&&z[19]>=0&&z[19]<1000).map(z=>z[2])),n);
 }
 const bodies=(k,kind)=>regions(k).filter(z=>z[9]&16&&b.names[z[25]]==='npc_dota_'+kind);
 if(id==='9165034472'||id==='9167069905'||id==='9168079938'){
  const [land,sticky]=({'9165034472':[141,65],'9167069905':[168,81],'9168079938':[83,32]})[id];
  for(const [k,type,expected] of [['techies_land_mines','techies_land_mine',land],
                                  ['techies_sticky_bomb','techies_remote_mine',sticky]]){
   count(k,expected);
   const uu=bodies(k,type);
   field(k,'按具体单位名核对炸弹种类和独立句柄',unique(uu.map(z=>z[3])),expected);
   field(k,'逐次对应的施放数',unique(uu.map(z=>z[2])),expected);
   assert.equal(regions(k).length,expected,'mixed up Techies mines or extra entities');
  }
 }
 if(id==='9167069905'){
  const k='item_demonicon';
  count(k,5);
  for(const [type,title] of [['warrior','战士'],['archer','弓箭手']]){
   const units=bodies(k,'necronomicon_'+type+'_3');
   field(k,'冥灵书生成的三级'+title+'实体',unique(units.map(z=>z[3])),10);
   field(k,'每次两个'+title,casts(k).filter(c=>units.filter(z=>b.casts[z[2]]===c).length===2).length,5);
  }
 }
 if(id==='9165034472'){
  const both='item_ward_dispenser',healing='juggernaut_healing_ward',spirit='invoker_forge_spirit';
  count(both,78);
  field(both,'同包放置侦察守卫',bodies(both,'observer_wards').length,17);
  field(both,'同包放置岗哨守卫',bodies(both,'sentry_wards').length,29);
  field(both,'切换只记使用',casts(both).filter(c=>c[11]===9&&!regions(both).some(z=>b.casts[z[2]]===c)).length,32);
  field('item_ward_observer','通过控制器核对所属英雄',bodies('item_ward_observer','observer_wards').length,17);
  field('item_ward_sentry','直接核对所属英雄',bodies('item_ward_sentry','sentry_wards').length,21);
  count(healing,8);
  field(healing,'治疗守卫实体',bodies(healing,healing).length,8);
  count(spirit,33);
  field(spirit,'熔炉精灵独立实体',unique(bodies(spirit,'invoker_forged_spirit').map(z=>z[3])),68);
  count('zuus_thundergods_wrath',13);
  const status=compareStatuses(d,model);
  for(const [ability,name,n] of [[sphere,'modifier_faceless_void_chronosphere_freeze',26],
     ['item_black_king_bar','modifier_black_king_bar_immune',6]]){
   const timing=status.get(ability+'/'+name);
   assert.equal(timing.entities,n);assert.equal(timing.logs,n);
   assert.equal(timing.visibleDrift,0);assert.equal(timing.ambiguous,0);
   field(ability,'战斗日志和实体的起止偏差均在 70 毫秒内',timing.ends-timing.late,n);
  }
  field(sphere,'末次点击与中心距离小于 1',regions(sphere).filter(r=>r[24]>=0&&r[24]<1000).length,4);
  field('item_blink','末次点击与实际落点相差超过 100',moves('item_blink').filter(r=>r[9]>100000).length,74);
  for(const [k,n] of [['item_tpscroll',93],['item_meteor_hammer',8],['windrunner_powershot',57]])
   field(k,'独立引导起止',unique(channels(k).filter(r=>r[1]>r[0]).map(r=>r[2])),n);
  field('windrunner_powershot','比标准引导短至少一帧',channels('windrunner_powershot').filter(r=>r[1]-r[0]<r[3]-30).length,13);
  field('item_meteor_hammer','引导预警与对应落点',channels('item_meteor_hammer')
   .filter(c=>c[7]===400&&regions('item_meteor_hammer').some(z=>z[2]===c[2]&&z[6]===400&&z[19]<1000)).length,8);
  field('invoker_sun_strike','实体和落点粒子',regions('invoker_sun_strike').filter(z=>z[9]&1024).length,17);
  field('invoker_ice_wall','两端与长度',regions('invoker_ice_wall').filter(z=>z[13]===2&&Math.abs(Math.hypot(z[4]-z[16],z[5]-z[17])-1200)<2).length,29);
  for(const [k,n] of [['windrunner_shackleshot',35],['sniper_assassinate',29]])
   field(k,'追踪发射与施放配对',unique(flights(k).filter(f=>f[5]===1&&f[6]>=0).map(f=>f[6])),n);
  field('item_blink','实际位移起终点',unique(moves('item_blink').filter(r=>r.slice(4,8).every(n=>n>0)).map(r=>r[2])),108);
  field('item_power_treads','切换后的属性枚举',casts('item_power_treads').filter(c=>[0,1,2].includes(c[20])).length,48);
  field('item_black_king_bar','免疫添加和移除',model.run('statuses').flat().filter(r=>r.skill==='item_black_king_bar'&&r.removed>r.from).length,6);
  field('zuus_thundergods_wrath','雷击目标去重',unique(model.at(1848.565).hits.filter(h=>h.key==='zuus_thundergods_wrath').map(h=>h.target)),5,1848467);
  field(sphere,'活人受控 5→4→3→0',[[1848.565,5],[1849.167,4],[1850,3],[1850.767,0]].filter(([s,n])=>
   ([...model.at(s).badges].filter(([,a])=>a.some(x=>x.key==='modifier_faceless_void_chronosphere_freeze')).length===n)).length,4,1845867);
 }
 if(Object.hasOwn(pits,id)){
  count(hole,pits[id]);
  field(hole,'半径 420 的区域',regions(hole).filter(z=>z[6]===420).length,pits[id]);
  field(hole,'实际引导起止',channels(hole).filter(c=>c[1]>c[0]).length,pits[id]);
  if(id==='9166999993'){
   const short=channels(hole).find(c=>c[1]-c[0]<=140);
   assert.ok(short);
   field(hole,'短引导毫秒',short[1]-short[0],133,short[0]);
   assert.equal(model.index.playbackTime((short[0]-1)/1000,(short[1]+1)/1000,'all'),short[0]/1000);
   assert.equal(model.at((short[0]+90)/1000).cards.find(c=>c.key===hole)?.count,2);
  }else{
   const paused=channels(hole).find(c=>c[10]===242);
   assert.ok(paused&&paused[11]===123,'pause counter');
   field(hole,'跨暂停 242 帧的有效毫秒',paused[1]-paused[0],4000,paused[0]);
   field(hole,'迟入后受控人数',model.at(621).cards.find(c=>c.key===hole)?.count,3,621000);
   field(hole,'圈消失前存活受控人数',model.at(624.499).cards.find(c=>c.key===hole)?.count,2,624499);
   field(hole,'移除记录数',model.run('statuses').flat().filter(s=>s.kind==='modifier_enigma_black_hole_pull'&&s.end===624.533).length,3,624533);
  }
 }
 if(Object.hasOwn(storms,id)){
  const [n,waves,self,hero,creep,sizes]=storms[id],zs=regions(rain);
  count(rain,n);
  field(rain,'初始位置',unique(zs.filter(r=>r[4]>0&&r[5]>0).map(r=>r[2])),n);
  const follow=zs.filter(r=>r[9]&32).map(r=>b.casts[r[2]]);
  field(rain,'跟随本人',follow.filter(c=>c[5]===c[7]).length,self);
  field(rain,'跟随其他英雄',follow.filter(c=>c[5]!==c[7]&&c[3]>=0).length,hero);
  field(rain,'跟随非英雄单位',follow.filter(c=>c[7]>0&&c[3]<0).length,creep);
  field(rain,'逐波中心和半径',zs.reduce((n,z)=>n+z[12].filter((v,i)=>i%4===3&&sizes.includes(v)).length,0),waves);
  if(id==='9165679765'){
   const z=zs.find(r=>r[0]===1827267);
   assert.equal(d.heroNames[b.casts[z[2]][3]],'tiny');
   const path=z[11];
   assert.ok(path.length>=8);
   const travel=Math.hypot(path.at(-3)-z[4],path.at(-2)-z[5]);
   assert.ok(travel>900);
  }
 }
 if(id==='9167599923'){
  count(cask,27);
  field(cask,'弹跳分段',flights(cask).filter(r=>r[12]===1200).length,101);
  field(cask,'含非英雄的命中落点',hits(cask).length,97);
  field('sven_storm_bolt','追踪弹发射',flights('sven_storm_bolt').length,31);
  const h=hits(cask).slice(0,4);
  assert.deepEqual(h.map(r=>r[0]),[84833,85300,85767,86233]);
  assert.equal(h[0][8],h[2][8]);assert.equal(h[1][8],h[3][8]);assert.notEqual(h[0][8],h[1][8]);
  assert.equal(h[1][3],-1);
 }
 if(Object.hasOwn(snakes,id)){
  const n=snakes[id],first=regions(wards).filter(r=>(r[9]&16)&&!(r[9]&256));
  count(wards,n);
  field(wards,'首批蛇棒独立句柄',unique(first.map(r=>r[3])),n*10);
  field(wards,'一次生成十根',unique(first.map(r=>r[2]).filter(i=>first.filter(r=>r[2]===i).length===10)),n);
 }
 const unitCasts=(prefix,owner)=>b.casts.filter(c=>c[2]<0&&d.heroNames[c[24]]===owner&&b.names[c[23]]?.startsWith(prefix));
 if(id==='9169518298'){
  field('beastmaster_hawk_dive','实际施法单位为战鹰，主人为兽王',unitCasts('npc_dota_beastmaster_hawk','beastmaster')
   .filter(c=>b.names[c[1]]==='beastmaster_hawk_dive').length,56);
  const bear=unitCasts('npc_dota_lone_druid_bear','lone_druid');
  field('lone_druid_spirit_bear','熊灵自身施放或使用物品',bear.length,33);
  field('item_harpoon','熊灵使用鱼叉',bear.filter(c=>b.names[c[1]]==='item_harpoon').length,5);
  field('lone_druid_spirit_bear','熊灵召唤和重新召唤',regions('lone_druid_spirit_bear').length,9);
 }
 if(id==='9167099869'){
  count('item_blink',83);
  const jumps=moves('item_blink');
  field('item_blink','有实测起终点',jumps.filter(r=>r[10]&&r.slice(4,8).every(n=>n>0)).length,83);
  field('item_blink','起点同时有前一帧和匹配粒子',jumps.filter(r=>r[10]===3).length,67);
  field('item_blink','起点只取前一帧',jumps.filter(r=>r[10]===1).length,14);
  field('item_blink','分身起点取粒子',jumps.filter(r=>r[10]===2&&r[3]<0).length,2);
  field('item_blink','米波分身独立位移',jumps.filter(r=>r[3]<0&&d.heroNames[b.casts[r[2]][24]]==='meepo').length,2,1593667);
 }
 if(id==='9169999913'){
  const split='brewmaster_primal_split',stone='brewmaster_earth_hurl_boulder',wall='dark_seer_wall_of_replica';
  count(split,8);
  field(split,'三种元素单位独立存在',regions(split).filter(r=>r[9]&16).length,24);
  const rocks=unitCasts('npc_dota_brewmaster_earth','brewmaster').filter(c=>b.names[c[1]]===stone);
  field(stone,'由大地元素发起',rocks.length,15);
  field(stone,'弹道匹配大地元素完整句柄',flights(stone).filter(f=>rocks.includes(b.casts[f[6]])&&
   b.casts[f[6]][5]===f[7]&&f[3]===-1).length,15,597067);
  count(wall,9);
  for(const [length,n] of [[1300,2],[1340,3],[1360,4]])field(wall,'两端距离约 '+length,regions(wall)
   .filter(z=>z[13]===2&&Math.abs(Math.hypot(z[4]-z[16],z[5]-z[17])-length)<2).length,n);
  field(wall,'结束前仍在场的墙单列截断',regions(wall).filter(z=>z[9]&4096).length,1,2766667);
 }
 if(id==='9168079938'){
  for(const [key,n] of [['techies_land_mines',83],['techies_sticky_bomb',32]])
   field(key,'首批独立实体',unique(regions(key).filter(z=>!(z[9]&256)).map(z=>z[3])),n);
 }
 if(id==='9167099856'||id==='9168599919'){
  const slash='pangolier_swashbuckle',crash='pangolier_shield_crash',first=id==='9167099856';
  const strokes=k=>regions(k).filter(z=>z[13]===3);
  const all=[...strokes(slash),...strokes(crash)];
  count(slash,first?100:87);
  field(slash,'移动和刺击的施放数',unique(strokes(slash).map(z=>z[2])),first?100:87);
  field(slash,'各次刺击粒子，允许中断',strokes(slash).length,first?400:346);
  field(slash,'天赋前 850',strokes(slash).filter(z=>Math.abs(Math.hypot(z[4]-z[16],z[5]-z[17])-850)<2).length,first?96:84);
  field(slash,'含神杖衍生的 1050 刺击',all.filter(z=>Math.abs(Math.hypot(z[4]-z[16],z[5]-z[17])-1050)<2).length,first?568:798);
  field(slash,'控制点实测宽度',all.filter(z=>z[20]===z[21]&&z[6]===z[20]&&[155,215].includes(z[6])).length,first?664:882);
  field(crash,'每次强化盾击两轮四向刺击',casts(crash).filter(c=>c[10]&2).filter(c=>{
   const zs=strokes(crash).filter(z=>b.casts[z[2]]===c&&z[9]&256);
   return zs.length===8&&unique(zs.map(z=>z[0]))===2&&unique(zs.map(z=>z.slice(16,18).join(',')))>=4;
  }).length,first?33:67,strokes(crash)[0][0]);
 }
 if(id==='9168299909'){
  const ice='invoker_ice_wall',glaciers=regions(ice).filter(z=>z[9]&8192);
  count(ice,31);
  field(ice,'预警和生效粒子配对',glaciers.filter(z=>z[10]>z[14]&&z[10]<z[1]&&z[9]&64).length,20,glaciers[0][0]);
  for(const [width,length,n] of [[105,1200,11],[150,1200,16],[190,1240,4]])
   field(ice,'侧向距离 '+width+'，长度 '+length,regions(ice).filter(z=>z[6]===width&&
    Math.abs(Math.hypot(z[4]-z[16],z[5]-z[17])-length)<2).length,n,regions(ice).find(z=>z[6]===width)?.[0]);
 }
 if(id==='9169499873'||id==='9168079887'){
  const ice='invoker_ice_wall';
  field(ice,'范围加成后长度 1260',regions(ice).filter(z=>z[6]===165&&
   Math.abs(Math.hypot(z[4]-z[16],z[5]-z[17])-1260)<2).length,id==='9169499873'?31:7);
 }
 if(id==='9169499873'){
  const k='item_black_king_bar',clones=regions(k).filter(z=>z[9]&32768);
  // The modifier lasts 210 ticks. Its icon starts only once the combat
  // log also permits the cast, one tick later for two of these six uses.
  assert.equal(clones.length,6);
  field(k,'分身专属效果，独立父实体与七秒寿命',clones.filter(z=>{
   const c=b.casts[z[2]];
   return c[2]===-1&&c[24]>=0&&c[22]===c[24]&&z[3]===c[5]&&z[7]===7000&&
    z[23]-z[22]===7000&&z[0]===Math.max(z[22],c[0])&&z[1]===z[23]&&
    b.names[z[25]]==='modifier_black_king_bar_immune';
  }).length,6,clones[0]?.[0]);
  assert.deepEqual(clones.filter(z=>z[0]!==z[22]).map(z=>[z[15],z[22],z[0],z[1]]),
   [[231446,4085667,4085700,4092667],[270280,4526400,4526434,4533400]]);
 }
 if(id==='9166159915'){
  const k='mirana_arrow';
  field(k,'最后一箭在录像结束时仍飞行',flights(k).filter(f=>f[20]&4096).length,1,2913667);
 }
 if(id==='9167599923'||id==='9166999993'){
  const orb='puck_illusory_orb',vector=id==='9167599923',n=vector?138:110;
  count(orb,n);
  const verified=flights(orb).filter(f=>f[6]>=0&&b.casts[f[6]][5]===f[7]&&
   (vector?f[5]===1&&f[15]===6&&f[17]===2&&f[13].length>=6:f[5]===2&&f[16]===1950));
  field(orb,vector?'逐包曲线路径与销毁':'直线射程与施放',unique(verified.map(f=>f[6])),n);
 }
 if(id==='9166522899'){
  count(cask,24);
  field(cask,'饰品弹道与施放配对',unique(flights(cask).map(f=>f[6]).filter(i=>i>=0)),24);
  field(cask,'饰品实测弹跳段',flights(cask).filter(f=>f[12]===1200).length,84);
 }
 if(id==='9167099957'){
  const ship='kunkka_ghostship',rounds=flights(ship).filter(f=>f[16]===1200);
  count(ship,20);
  field(ship,'神杖子弹道',rounds.filter(f=>f[5]===2&&(b.casts[f[6]]?.[10]&2)&&
   b.casts[f[6]][5]===f[7]&&Math.abs(Math.hypot(f[12],f[13])-1400)<1).length,900,rounds[0][0]);
  field(ship,'每次神杖施放各有 60 发',casts(ship).filter(c=>(c[10]&2)&&
   rounds.filter(f=>b.casts[f[6]]===c).length===60).length,15);
 }
 if(id==='9166159915'){
  const net='naga_siren_ensnare';
  count(net,25);
  field(net,'本体带技能句柄的网',flights(net).filter(f=>f[3]>=0&&f[16]===b.casts[f[6]][6]).length,25);
  field(net,'同一目标的幻象弹道保留各自来源',flights(net).filter(f=>f[3]<0&&f[6]>=0&&
   f[7]!==b.casts[f[6]][5]&&flights(net).some(g=>g[3]>=0&&g[6]===f[6]&&g[8]===f[8]&&g[0]===f[0])).length,38,764733);
 }
 if(id==='9168079939'){
  const k='necrolyte_death_seeker';
  field(k,'直线射出',flights(k).filter(f=>f[5]===2).length,28);
  field(k,'终点再次发出的追踪段',flights(k).filter(f=>f[5]===1&&f[12]===400&&f[6]>=0).length,137);
 }
 if(id==='9166522313'){
  const k='earthshaker_slugger';
  field(k,'无施法指令的被动击飞线',flights(k).filter(f=>f[5]===2&&f[6]<0&&f[16]===1200).length,123,29733);
 }
 if(id==='9166999993'){
  const march='tinker_march_of_the_machines',bots=flights(march);
  count(march,104);
  field(march,'按方向及生成边定位行进机械',bots.filter(f=>f[6]>=0&&f[5]===2&&f[16]===1800&&
   b.casts[f[6]][5]===f[7]&&Math.abs(Math.hypot(f[12],f[13])-400)<.5).length,14873);
  field(march,'含重叠行进时的独立施放数',unique(bots.map(f=>f[6])),104);
  const turret='tinker_deploy_turrets';
  field(turret,'独立炮塔实体',regions(turret).filter(z=>z[9]&16).length,39);
  field(turret,'炮塔导弹保留召唤者和炮塔',flights(turret).filter(f=>regions(turret)
   .some(z=>z[3]===f[7]&&z[2]===f[6]&&z[0]<=f[0]&&z[1]>=f[0])).length,62);
 }
 if(id==='9167647966'){
  const k='lycan_wolf_bite',wolves='lycan_summon_wolves';
  count(wolves,50);
  const units=regions(wolves).filter(z=>/^npc_dota_lycan_wolf[1-4]$/.test(b.names[z[25]]));
  field(wolves,'按等级识别的狼群完整句柄',unique(units.map(z=>z[3])),131);
  for(const [up,n] of [[false,19],[true,31]])field(wolves,up?'魔晶每次三只':'基础每次两只',
   casts(wolves).filter(c=>!!(c[10]&4)===up&&units.filter(z=>b.casts[z[2]]===c).length===(up?3:2)).length,n);
  count(k,2);
  field(k,'饿狼撕咬，神杖、点击指令和巨魔战将目标句柄',casts(k).filter(c=>
   (c[10]&2)&&d.heroNames[c[2]]==='lycan'&&d.heroNames[c[3]]==='troll_warlord'&&
   (c[16]&3)===3&&c[7]===12109288&&c[6]===5095737).length,2,2149967);
 }
 if(id==='9165679289'){
  const k='bounty_hunter_jinada',rows=actions(k);
  const paid=a=>a[2]===7&&a[6]>=0&&a[6]!==7&&a[8]>0;
  field(k,'普攻命中与双方等额金钱变化',rows.filter(a=>paid(a)&&a[5]===2).length,18,511233);
  field(k,'飞镖命中与双方等额金钱变化',rows.filter(a=>paid(a)&&a[5]===3).length,12,1045867);
 }
 if(id==='9166189874'){
  const frost='drow_ranger_frost_arrows',toggles=actions(frost);
  field(frost,'玩家指令与自动施法开启对应',toggles.filter(a=>a[5]===1).length,14,1322267);
  field(frost,'玩家指令与自动施法关闭对应',toggles.filter(a=>a[5]===0).length,13,1323400);
  const multi='drow_ranger_multishot',gust='drow_ranger_wave_of_silence';
  count(multi,53);
  field(multi,'引导状态起止，含同帧关闭',channels(multi).length,53);
  field(multi,'下达并同帧关闭，无飞行',channels(multi).filter(h=>h[0]===h[1]&&
   !flights(multi).some(f=>f[6]===h[2])).length,1,203033);
  field(multi,'饰品箭的独立施放数',unique(flights(multi).map(f=>f[6]).filter(i=>i>=0)),52);
  field(multi,'饰品箭方向与速度',flights(multi).filter(f=>f[6]>=0&&f[5]===2&&
    Math.abs(Math.hypot(f[12],f[13])-1300)<.5).length,693);
  count(gust,13);
  field(gust,'狂风直线速度及长度',flights(gust).filter(f=>f[6]>=0&&f[5]===2&&
    Math.abs(Math.hypot(f[12],f[13])-2000)<.5&&f[16]===900).length,13);
 }
 if(id==='9169499873'){
  const k='clinkz_burning_barrage';
  count(k,12);
  field(k,'魔晶炽烈火雨实际箭数',flights(k).filter(f=>f[6]>=0&&f[5]===2&&
   (b.casts[f[6]][10]&4)&&Math.abs(Math.hypot(f[12],f[13])-1200)<.5).length,50);
  field(k,'每次引导各有射出',unique(flights(k).map(f=>f[6])),12);
 }
 if(id==='9166189909'||id==='9165199984'){
  const k='hoodwink_bushwhack',n=id==='9166189909'?74:63;
  count(k,n);
  field(k,'野地奇袭每次发射都有落地',unique(flights(k).filter(f=>
   f[6]>=0&&regions(k).some(z=>z[2]===f[6]&&z[0]===f[1]&&(z[9]&65536))).map(f=>f[6])),n);
  field(k,'落地半径和发射时的加成',regions(k).filter(z=>z[6]>0&&z[6]===z[20]&&z[6]===z[21]).length,n);
  if(id==='9166189909'){
   field(k,'近距离同帧发射并落地',flights(k).filter(f=>f[0]===f[1]).length,1,497667);
   // Particle 20692 starts at tick 77718 and ends at 77752. The server
   // counts 677 paused ticks since tick 6758, one more than the old clock.
   field(k,'偷取后按发射时的加成计算',regions(k).filter(z=>z[0]===2343900&&z[6]===339&&
    (b.casts[z[2]][10]&1)&&flights(k).some(f=>f[6]===z[2]&&f[0]===2342767&&f[1]===z[0])).length,1,2342767);
   const blast='winter_wyvern_splinter_blast';
   count(blast,112);
   field(blast,'碎裂冲击首段速度',flights(blast).filter(f=>f[6]>=0&&f[12]===1200).length,112);
   field(blast,'饰品分裂段与施放配对',flights(blast).filter(f=>f[6]>=0&&f[12]===1000).length,268);
  }
 }
 if(id==='9167099869'){
  const k='grimstroke_ink_creature';
  count(k,36);
  field(k,'戾影独立实体',unique(regions(k).filter(z=>z[9]&16).map(z=>z[3])),39);
  field(k,'返回时按来源实体、目标和技能对应',flights(k).filter(f=>f[6]>=0&&
    f[8]===b.casts[f[6]][5]&&regions(k).some(z=>z[3]===f[7]&&z[2]===f[6])).length,20);
  field(k,'独立子技能句柄',flights(k).filter(f=>f[6]>=0&&f[16]!==b.casts[f[6]][6]).length,2);
 }
 if(Object.hasOwn(stolen,id)){
  const rs=regions(shell).filter(z=>b.casts[z[2]][10]&1);
  field(shell,'拉比克偷取后实际半径',rs.filter(z=>z[6]>0&&z[6]===z[20]&&z[20]===z[21]).length,stolen[id],rs[0]?.[0]);
  assert.equal(regions(shell).length,casts(shell).length,'duplicate charge or missing area');
  if(id==='9169799958'){
   // The four pauses end before tick 30106. The corrected thinker
   // creation is within one tick of the cast, so use its log time.
   const first=rs.find(r=>b.casts[r[2]][8]===30106);
   assert.deepEqual([first?.[0],first?.[3],first?.[6],first?.[10]],[651033,11291114,491,652267]);
  }
 }
 return rows;
}
module.exports={checkFields};
