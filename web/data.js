const routeParams=new URLSearchParams(location.search);
// Desktop previews can serve a fixture under /data. Android has only the
// user's library, even if WebView restores an old link to the removed demo.
const pathSource=routeParams.get('source')==='import'?'import':globalThis.DotaAndroid?'library':'data';
const matchId=routeParams.get('matchId');
const validMatchId=id=>typeof id==='string'&&/^[1-9][0-9]{0,18}$/.test(id);
const importedQuery=id=>'source=import'+(id===null||id===undefined?'':'&matchId='+encodeURIComponent(id));
const reportUrl=id=>validMatchId(id)?'index.html?'+importedQuery(id):'library.html';
const libraryReplayUrl=(id,t)=>'replay.html?t='+encodeURIComponent(t)+'&'+importedQuery(id);

const Replay=(()=>{
 let pending,catalogPending,catalog;
 const kinds={hero:'heroes',item:'items',spell:'abilities'};
 const aliasKind={hero:'hero',item:'item',spell:'ability'};
 const owns=(obj,k)=>obj&&Object.prototype.hasOwnProperty.call(obj,k);
 function loadCatalog(){
  return catalogPending??=fetch('assets/catalog.json',{cache:'no-cache'}).then(r=>{
   if(!r.ok)throw Error('catalog');
   return r.json();
  }).then(value=>{
   if(value&&typeof value==='object'&&value.heroes&&value.items&&value.abilities)catalog=value;
  }).catch(()=>{ /* Older bundles and offline browsing can use packaged legacy paths. */ });
 }
 // Frame zero is always complete. Zero reuses the previous row, a negative
 // first column encodes the set of changed fields. Share unchanged arrays.
 function expandFrames(replay){
  if(replay.frameDeltas==null)return replay;
  if(replay.frameDeltas!==1)throw Error('录像帧编码版本暂不支持');
  const frames=replay.frames;
  const bad=i=>{throw Error('录像增量帧损坏（第 '+(i+1)+' 帧）')};
  if(!Array.isArray(frames)||frames.length>100000)bad(0);
  let cells=0;
  for(let i=0;i<frames.length;i++){
   for(const n of [2,3]){
    const rows=frames[i]?.[n],prev=frames[i-1]?.[n];
    if(!Array.isArray(rows)||rows.length>(n===2?32:128))bad(i);
    for(let j=0;j<rows.length;j++){
     const d=rows[j],old=prev?.[j];
     if(d===0){
      if(!Array.isArray(old))bad(i);
      rows[j]=old;
     }else if(Array.isArray(d)&&d[0]<0){
      const bits=-d[0];
      if(!Array.isArray(old)||old.length>30||!Number.isInteger(bits)||bits>=2**old.length)bad(i);
      const row=old.slice();
      let k=1;
      for(let b=0;b<row.length;b++)if(bits&(1<<b))row[b]=d[k++];
      if(k!==d.length)bad(i);
      rows[j]=row;
     }else if(d!==null&&(!Array.isArray(d)||d.length>30))bad(i);
     if(d!==0&&(cells+=rows[j]?.length||0)>18000000)bad(i);
    }
   }
  }
  delete replay.frameDeltas;
  return replay;
 }
 function get(){
  if(pathSource==='library'){
   location.replace('library.html');
   return Promise.resolve(null);
  }
  if(matchId!==null&&(pathSource!=='import'||!validMatchId(matchId)))return Promise.reject(Error('比赛 ID 无效'));
  const path=pathSource==='import'&&matchId!==null?'import/'+matchId:pathSource;
  return pending??=Promise.all([loadCatalog(),fetch('/'+path+'/replay.json').then(r=>{if(!r.ok)throw Error('录像数据读取失败（'+r.status+'）');return r.json()})]).then(([,replay])=>{
  if(matchId!==null&&String(replay?.id)!==matchId)throw Error('录像与所选比赛不一致');
  if(!Array.isArray(replay?.frames)||!replay.frames.length||!Array.isArray(replay.heroNames))throw Error('录像数据为空或格式不匹配');
  return expandFrames(replay);
 })}
 const alias={windranger:'windrunner',zeus:'zuus',windrunner:'windrunner',dragonknight:'dragon_knight',crystalmaiden:'crystal_maiden',nyxassassin:'nyx_assassin',legioncommander:'legion_commander',witchdoctor:'witch_doctor',queenofpain:'queenofpain'};
 const safe=x=>String(x??'').toLowerCase().replace(/^npc_dota_hero_/,'').replace(/^cdota_unit_hero_/,'').replace(/[^a-z0-9_]/g,'');
 const token=(m,x)=>{let k=safe(x);return m==='item'?k.replace(/^item_/,''):k};
 function canonical(m,x){
  const k=token(m,x);
  if(!k)return '';
  let map=catalog?.aliases?.[aliasKind[m]];
  let known=owns(map,k)?map[k]:undefined;
  if(typeof known==='string'&&/^[a-z0-9_]{1,96}$/.test(known))return known;
  return m==='hero'&&owns(alias,k)?alias[k]:k;
 }
 const key=x=>canonical('hero',x);
 const meta=(m,k)=>owns(catalog?.[kinds[m]],k)?catalog[kinds[m]][k]:null;
 const hNames={npc_dota_roshan:'肉山',windrunner:'风行者',zuus:'宙斯',dragon_knight:'龙骑士',techies:'炸弹人',enchantress:'魅惑魔女',spectre:'幽鬼',sniper:'狙击手',slardar:'斯拉达',crystal_maiden:'水晶室女',nyx_assassin:'司夜刺客',legion_commander:'军团指挥官',invoker:'祈求者',juggernaut:'剑圣',rubick:'拉比克',nevermore:'影魔',magnataur:'马格纳斯',abaddon:'亚巴顿',drow_ranger:'卓尔游侠',ringmaster:'百戏大王',shadow_demon:'暗影恶魔',lich:'巫妖',lion:'莱恩',skywrath_mage:'天怒法师',sven:'斯温',axe:'斧王',tiny:'小小',viper:'冥界亚龙',tusk:'巨牙海民',earthshaker:'撼地者',storm_spirit:'风暴之灵',queenofpain:'痛苦女王',pudge:'帕吉',shadow_shaman:'暗影萨满',ember_spirit:'灰烬之灵',faceless_void:'虚空假面',phantom_assassin:'幻影刺客'};
 const itemNames={wraith_band:'怨灵系带',magic_wand:'魔棒',boots:'速度之靴',tango:'树之祭祀',blink:'闪烁匕首',black_king_bar:'黑皇杖',power_treads:'动力鞋',bottle:'魔瓶',circlet:'头环',branches:'铁树枝干',slippers:'敏捷便鞋',quelling_blade:'补刀斧',ward_observer:'侦察守卫'};
 const spellNames={invoker_cold_snap:'急速冷却',invoker_ghost_walk:'幽灵漫步',windrunner_shackleshot:'束缚击',windrunner_powershot:'强力击',windrunner_windrun:'风行',windrunner_focusfire:'集中火力',legion_commander_overwhelming_odds:'压倒性优势',legion_commander_press_the_attack:'强攻',legion_commander_duel:'决斗',zuus_lightning_bolt:'雷击',zuus_arc_lightning:'弧形闪电'};
 // Shared by death recaps and the replay status panel. Each entry
 // contains the label, source, benefit flag and optional stack refresh.
 const effect={
  modifier_maledict:['巫蛊咒术','witch_doctor_maledict',false],
  modifier_medusa_gorgon_grasp_root:['缠绕','medusa_gorgon_grasp',false],
  modifier_troll_warlord_whirling_axes_blind:['致盲','troll_warlord_whirling_axes_melee',false],
  modifier_troll_warlord_battle_trance:['战斗专注','troll_warlord_battle_trance',true],
  modifier_troll_warlord_berserkers_rage_ensnare:['缠绕','troll_warlord_berserkers_rage',false],
  modifier_monkey_king_quadruple_tap_counter:['如意棒法 · 命中层数','monkey_king_jingu_mastery',false,true],
  modifier_monkey_king_quadruple_tap_bonuses:['如意棒法 · 剩余攻击','monkey_king_jingu_mastery',true],
  modifier_legion_commander_intimidate_slow:['减速','legion_commander_overwhelming_odds'],
  modifier_windrunner_windrun:['风行','windrunner_windrun'],
  modifier_stunned:['眩晕',null,false],
  modifier_enigma_black_hole_pull:['黑洞牵引','enigma_black_hole',false],
  modifier_item_forcestaff_active:['推送','item_force_staff'],
  modifier_sheepstick_debuff:['妖术','item_sheepstick',false],
  modifier_wind_waker:['大吹风','item_wind_waker',null],
  modifier_shadow_shaman_voodoo:['妖术','shadow_shaman_voodoo',false],
  modifier_shadow_shaman_shackles:['枷锁','shadow_shaman_shackles',false],
  modifier_shadow_shaman_shackles_ally:['枷锁 · 友军连接','shadow_shaman_shackles',true],
  modifier_shadow_shaman_self_hex:['禽戏','shadow_shaman_fowl_play',true],
  modifier_shadow_shaman_chicken_speed:['禽戏','shadow_shaman_fowl_play',true],
  modifier_shadow_shaman_voodoo_break:['破坏','shadow_shaman_voodoo',false],
  modifier_lion_impale:['裂地尖刺','lion_impale',false],
  modifier_lion_voodoo:['妖术','lion_voodoo',false],
  modifier_lion_mana_drain:['法力吸取','lion_mana_drain',null],
  modifier_lion_mana_drain_immunity:['法力吸取 · 减益免疫','lion_mana_drain',true],
  modifier_lion_finger_of_death:['死亡之指','lion_finger_of_death',false],
  modifier_lion_finger_of_death_delay:['死亡之指 · 击杀窗口','lion_finger_of_death',false],
  modifier_lion_finger_punch:['死亡之指 · 重拳','lion_finger_of_death',true],
  modifier_lion_finger_of_death_kill_counter:['死亡之指层数','lion_finger_of_death',true],
  modifier_pudge_meat_hook:['肉钩拉回','pudge_meat_hook',null],
  modifier_pudge_meat_hook_followthrough:['肉钩出钩','pudge_meat_hook',true],
  modifier_pudge_dismember_pull:['肢解拉近','pudge_dismember',false],
  modifier_bane_nightmare:['噩梦','bane_nightmare'],
  modifier_bane_nightmare_invulnerable:['噩梦 · 无敌','bane_nightmare',true],
  modifier_bane_fiends_grip_cast_illusion:['魔爪 · 幻象引导','bane_fiends_grip',true],
  modifier_bane_fiends_grip:['魔爪','bane_fiends_grip',false],
  modifier_treant_overgrowth:['疯狂生长','treant_overgrowth',false],
  modifier_crystal_maiden_frostbite:['冰封禁制','crystal_maiden_frostbite',false],
  modifier_dazzle_shallow_grave:['薄葬','dazzle_shallow_grave',true],
  modifier_oracle_false_promise:['虚妄之诺','oracle_false_promise',true],
  modifier_abaddon_borrowed_time:['回光返照','abaddon_borrowed_time',true],
  modifier_silence:['沉默',null,false],
  modifier_item_black_king_bar_immune:['减益免疫','item_black_king_bar',true],
  modifier_item_dustofappearance:['显影','item_dust',false],
  modifier_windrunner_shackle_shot:['束缚','windrunner_shackleshot'],
  modifier_legion_commander_duel:['决斗','legion_commander_duel',false],
  modifier_juggernaut_bladeform_linger:['剑心犹在（残留）','juggernaut_bladeform',true],
  modifier_faceless_void_time_dilation_slow:['时间膨胀','faceless_void_time_dilation',false],
  modifier_bashed:['击晕',null,false],
  modifier_rooted:['定身',null,false],
  modifier_tower_aura_bonus:['防御塔光环',null,true],
  modifier_fountain_aura_buff:['泉水光环',null,true],
  modifier_item_ring_of_basilius_effect:['王者之戒光环','item_ring_of_basilius',true],
  modifier_item_headdress_aura:['恢复头巾光环','item_headdress',true],
  modifier_smoke_of_deceit:['诡计之雾','item_smoke_of_deceit',true],
  modifier_item_phase_boots_active:['相位移动','item_phase_boots',true],
  modifier_doom_bringer_scorched_earth_effect:['焦土','doom_bringer_scorched_earth',true],
  modifier_item_soul_ring_buff:['灵魂之戒','item_soul_ring',true],
  modifier_tango_heal:['树之祭祀','item_tango',true],
  modifier_rune_haste:['急速神符',null,true],
  modifier_rune_regen:['恢复神符',null,true],
  modifier_windrunner_tailwind_counter:['顺风',null,true],
  modifier_legion_commander_press_the_attack:['强攻','legion_commander_press_the_attack',true],
  modifier_legion_commander_overwhelming_odds:['压倒性优势','legion_commander_overwhelming_odds',true],
  modifier_winter_wyvern_arctic_burn_flight:['飞行','winter_wyvern_arctic_burn',true],
  modifier_winter_wyvern_cold_embrace:['极寒之拥 · 物免','winter_wyvern_cold_embrace',true],
  modifier_winter_wyvern_winters_curse_aura:['寒冬诅咒 · 冰冻','winter_wyvern_winters_curse',false],
  modifier_winter_wyvern_winters_curse:['寒冬诅咒 · 强制攻击','winter_wyvern_winters_curse',false],
  modifier_huskar_burning_spear_debuff:['沸血之矛','huskar_burning_spear',false,true],
  modifier_huskar_inner_fire_disarm:['心炎沉默','huskar_inner_fire',false],
  modifier_huskar_life_break_taunt:['嘲讽','huskar_life_break',false],
  modifier_huskar_life_break_slow:['减速','huskar_life_break',false],
  modifier_batrider_sticky_napalm:['粘性燃油','batrider_sticky_napalm',false,true],
  modifier_batrider_flaming_lasso:['燃烧枷锁','batrider_flaming_lasso',false],
  modifier_shadow_demon_shadow_poison:['暗影剧毒','shadow_demon_shadow_poison',false,true],
  modifier_shadow_demon_disruption:['崩裂禁锢','shadow_demon_disruption',false],
  modifier_shadow_demon_purge_slow:['邪恶净化','shadow_demon_demonic_purge',false],
  modifier_shadow_demon_cleanse:['邪恶净愈','shadow_demon_demonic_cleanse',true],
  modifier_shadow_demon_purge_break:['破坏','shadow_demon_demonic_purge',false],
  modifier_techies_land_mine_burn:['感应地雷','techies_land_mines',false],
  modifier_invoker_ice_wall_slow_debuff:['寒冰之墙','invoker_ice_wall',false],
  modifier_sniper_shrapnel_slow:['榴霰弹','sniper_shrapnel',false],
  modifier_sniper_headshot_slow:['爆头','sniper_headshot',false],
  modifier_faceless_void_chronosphere_freeze:['时间结界','faceless_void_chronosphere',false],
  modifier_axe_berserkers_call:['狂战士之吼','axe_berserkers_call',false],
  modifier_doom_bringer_doom:['末日','doom_bringer_doom',false],
 };
 // Exact replay modifier IDs observed in the three verified 7.42 samples.
 // Pair gameplay effects with their actual official ability/item artwork.
 // Never synthesize a source from a generic modifier prefix, which also
 // avoids stealing another ability's icon when a source is unknown.
 for(const [beneficial,rows] of [
  [true,[
   ['legion_commander_moment_of_courage_lifesteal','legion_commander_moment_of_courage'],
   ['legion_commander_outfight_them_buff','legion_commander_outfight_them'],
   ['spellslinger_restore','item_spellslinger'],
   ['earthshaker_enchant_totem','earthshaker_enchant_totem'],
   ['item_vladmir_aura','item_vladmir','祭品光环'],
   ['item_mekansm_aura','item_mekansm','梅肯斯姆光环'],
   ['bottle_regeneration','item_bottle','魔瓶恢复'],
   ['bounty_hunter_wind_walk','bounty_hunter_wind_walk'],
   ['dark_seer_surge','dark_seer_surge'],
   ['dark_seer_surge_trail','dark_seer_surge','奔腾路径'],
   ['dark_seer_ion_shell','dark_seer_ion_shell'],
   ['kobold_taskmaster_speed_aura_bonus','kobold_taskmaster_speed_aura'],
   ['techies_reactive_tazer','techies_reactive_tazer'],
   ['juggernaut_healing_ward_heal','juggernaut_healing_ward'],
   ['juggernaut_blade_fury','juggernaut_blade_fury'],
   ['juggernaut_omnislash','juggernaut_omni_slash'],
   ['void_spirit_resonant_pulse_physical_buff','void_spirit_resonant_pulse','共鸣脉冲护盾'],
   ['clarity_potion','item_clarity'],
   ['pudge_flesh_heap_block','pudge_flesh_heap'],
   ['ogre_magi_bloodlust','ogre_magi_bloodlust'],
   ['dragon_knight_dragon_form','dragon_knight_elder_dragon_form'],
   ['item_mask_of_madness_berserk','item_mask_of_madness'],
   ['beastmaster_inner_beast','beastmaster_inner_beast'],
   ['sniper_take_aim_bonus','sniper_take_aim'],
   ['black_king_bar_immune','item_black_king_bar','减益免疫'],
   ['windrunner_focusfire','windrunner_focusfire'],
   ['item_blade_mail_reflect','item_blade_mail'],
   ['item_swift_blink_buff','item_swift_blink'],
   ['lich_frost_shield','lich_frost_shield'],
   ['item_glimmer_cape_fade','item_glimmer_cape'],
   ['item_invisibility_edge_windwalk','item_invis_sword'],
   ['item_polliwog_charm_buff','item_polliwog_charm'],
   ['invoker_ghost_walk_self','invoker_ghost_walk'],
   ['invoker_alacrity','invoker_alacrity'],
   ['item_mjollnir_static','item_mjollnir'],
   ['item_satanic_unholy','item_satanic'],
   ['alpha_wolf_command_aura_bonus','alpha_wolf_command_aura'],
   ['aegis_regen','item_aegis','不朽之守护恢复'],
   ['beastmaster_primal_roar_speed','beastmaster_primal_roar','原始咆哮加速'],
   ['bex_engorge','bex_engorge'],
   ['bex_howling_mass','bex_howling_mass'],
   ['disperser_movespeed_buff','item_disperser'],
   ['faceless_void_time_dilation_selfbuff','faceless_void_time_dilation'],
   ['flask_healing','item_flask'],
   ['foragers_health_buff','item_foragers_kit'],
   ['item_consecrated_wraps_auto_barrier','item_consecrated_wraps'],
   ['item_consecrated_wraps_speed_buff','item_consecrated_wraps'],
   ['item_lotus_orb_active','item_lotus_orb'],
   ['item_shadow_amulet_fade','item_shadow_amulet'],
   ['metamorphic_mandible_active','item_metamorphic_mandible'],
   ['centaur_stampede','centaur_stampede','奔袭冲撞'],
   ['centaur_hitched_into_cart','centaur_work_horse','马到成功'],
   ['centaur_mounted','centaur_mount','便车'],
   ['tidehunter_kraken_shell_boost','tidehunter_kraken_shell','海妖外壳'],
   ['undying_flesh_golem','undying_flesh_golem','血肉傀儡'],
   ['undying_tombstone_bunker','undying_tombstone','躲入墓碑'],
   ['undying_ceaseless_dirge_buff','undying_ceaseless_dirge','先天复活'],
   ['night_stalker_darkness','night_stalker_darkness'],
   ['ogre_magi_frost_armor','ogre_magi_frost_armor'],
   ['satyr_hellcaller_unholy_aura_bonus','satyr_hellcaller_unholy_aura'],
   ['storm_spirit_overload','storm_spirit_overload'],
  ]],
  [false,[
   ['undying_bite_zombie','undying_bite','僵尸撕咬'],
   ['storm_spirit_overload_debuff','storm_spirit_overload'],
   ['lich_frost_shield_slow','lich_frost_shield','冰霜魔盾减速'],
   ['dragonknight_breathefire_reduction','dragon_knight_breathe_fire'],
   ['dragon_knight_corrosive_breath_dot','dragon_knight_wyrms_wrath','腐蚀吐息'],
   ['dragon_knight_frost_breath_slow','dragon_knight_wyrms_wrath','冰霜吐息'],
   ['dragon_knight_fireball_burn','dragon_knight_fireball'],
   ['item_shivas_guard_aura','item_shivas_guard','希瓦光环'],
   ['item_shivas_guard_blast','item_shivas_guard','极寒冲击'],
   ['blight_stone_buff','item_blight_stone','枯萎之石减甲'],
   ['faceless_void_timelock_freeze','faceless_void_time_lock','时间锁定'],
   ['sniper_assassinate','sniper_assassinate'],
   ['techies_reactive_tazer_disarmed','techies_reactive_tazer','活性电击缴械'],
   ['techies_sticky_bomb_slow','techies_sticky_bomb'],
   ['techies_sticky_bomb_slow_secondary','techies_sticky_bomb'],
   ['pudge_rot','pudge_rot'],
   ['pudge_dismember','pudge_dismember'],
   ['ogre_magi_ignite','ogre_magi_ignite'],
   ['doom_bringer_lvl_pain_debuff','doom_bringer_lvl_pain'],
   ['doom_bringer_infernal_blade_burn','doom_bringer_infernal_blade'],
   ['bex_shriek','bex_shriek'],
   ['bex_cosmic_horrors_rooted','bex_cosmic_horrors','寰宇魔物缠绕'],
   ['bex_eldritch_grasp','bex_eldritch_grasp'],
   ['brewmaster_cinder_brew','brewmaster_cinder_brew','浸酒'],
   ['brewmaster_thunder_clap','brewmaster_thunder_clap','雷霆一击减速'],
   ['silencer_global_silence','silencer_global_silence'],
   ['silencer_curse_of_the_silent','silencer_curse_of_the_silent'],
   ['silencer_last_word','silencer_last_word'],
   ['silencer_last_word_disarm','silencer_last_word','遗言沉默'],
   ['earth_spirit_magnetize','earth_spirit_magnetize','磁化'],
   ['earthspirit_petrify','earth_spirit_petrify','残岩魔咒'],
   ['earth_spirit_geomagnetic_grip_debuff','earth_spirit_geomagnetic_grip','地磁沉默'],
   ['earth_spirit_boulder_smash_debuff','earth_spirit_boulder_smash','巨石减速'],
   ['earth_spirit_rolling_boulder_caster','earth_spirit_rolling_boulder','巨石翻滚'],
   ['earth_spirit_boulder_smash','earth_spirit_boulder_smash','巨石冲击'],
   ['earth_spirit_geomagnetic_grip','earth_spirit_geomagnetic_grip','地磁之握'],
   ['tidehunter_anchor_smash','tidehunter_anchor_smash'],
   ['tidehunter_gush','tidehunter_gush'],
   ['tidehunter_ravage','tidehunter_ravage'],
   ['tidehunter_dead_in_the_water','tidehunter_dead_in_the_water','重如铁锚'],
   ['beastmaster_axe_stack_counter','beastmaster_wild_axes'],
   ['beastmaster_boar_poison_effect','beastmaster_boar_poison'],
   ['odobenus_blight_debuff','odobenus_blight'],
   ['shadow_demon_menace_crushed','shadow_demon_menace'],
   ['shadow_demon_disruption','shadow_demon_disruption'],
   ['lich_frostnova_slow','lich_frost_nova'],
   ['lich_chainfrost_slow','lich_chain_frost'],
   ['lich_sinister_gaze','lich_sinister_gaze'],
   ['lich_ice_spire_debuff','lich_ice_spire'],
   ['jakiro_liquid_fire_burn','jakiro_liquid_fire'],
   ['jakiro_dual_breath_slow','jakiro_dual_breath'],
   ['jakiro_dual_breath_burn','jakiro_dual_breath'],
   ['jakiro_ice_path_stun','jakiro_ice_path'],
   ['jakiro_macropyre_burn','jakiro_macropyre'],
   ['jakiro_macropyre_ice_edge_slow','jakiro_macropyre','冰墙减速'],
   ['windrunner_powershot_slow','windrunner_powershot'],
   ['night_stalker_crippling_fear','night_stalker_crippling_fear'],
   ['night_stalker_void','night_stalker_void'],
   ['item_bloodslinger_debuff','item_bloodslinger'],
   ['item_hydras_breath_poison','item_hydras_breath'],
   ['item_blood_grenade_debuff','item_blood_grenade'],
   ['item_diffusal_blade_slow','item_diffusal_blade'],
   ['item_witch_blade_slow','item_witch_blade'],
   ['item_stormcrafter_slow','item_stormcrafter'],
   ['item_essence_distiller_damage','item_essence_distiller'],
   ['orchid_malevolence_debuff','item_orchid'],
   ['desolator_buff','item_desolator','暗灭减甲'],
   ['ceremonial_robe_aura','item_ceremonial_robe'],
   ['bounty_hunter_track','bounty_hunter_track'],
   ['bounty_hunter_wind_walk_slow','bounty_hunter_wind_walk'],
   ['ghost_frost_attack_slow','ghost_frost_attack'],
   ['void_spirit_aether_remnant_pull','void_spirit_aether_remnant'],
   ['void_spirit_astral_step_debuff','void_spirit_astral_step'],
   ['invoker_chaos_meteor_burn','invoker_chaos_meteor'],
   ['invoker_cold_snap','invoker_cold_snap','持续减益'],
   ['invoker_cold_snap_freeze','invoker_cold_snap','短暂眩晕'],
   ['invoker_tornado','invoker_tornado'],
   ['invoker_ghost_walk_enemy','invoker_ghost_walk'],
   ['invoker_deafening_blast_disarm','invoker_deafening_blast','超震声波缴械'],
   ['invoker_deafening_blast_knockback','invoker_deafening_blast','超震声波击退'],
   ['earthshaker_fissure_stun','earthshaker_fissure'],
   ['storm_spirit_electric_vortex_pull','storm_spirit_electric_vortex'],
   ['dark_seer_vacuum','dark_seer_vacuum'],
   ['dark_seer_wall_slow','dark_seer_wall_of_replica'],
   ['zuus_static_field_slow','zuus_static_field'],
   ['satyr_trickster_purge','satyr_trickster_purge'],
   ['giant_wolf_intimidate','giant_wolf_intimidate'],
   ['forged_spirit_melting_strike_debuff','forged_spirit_melting_strike'],
   ['spawnlord_master_freeze_root','spawnlord_master_freeze'],
   ['gnoll_assassin_envenomed_weapon_poison','gnoll_assassin_envenomed_weapon'],
   ['radigull_eggstremism_slow','radigull_eggstremism'],
   ['roshan_slam','roshan_slam'],
   ['roshan_revengeroar','roshan_revengeroar'],
   ['roshan_revengeroar_disarm','roshan_revengeroar','复仇咆哮缴械'],
   ['beastmaster_primal_roar_slow','beastmaster_primal_roar','原始咆哮减速'],
   ['bex_eldritch_grasp_latch','bex_eldritch_grasp'],
   ['bex_eldritch_grasp_pull','bex_eldritch_grasp'],
   ['bex_engorge_victim','bex_engorge','囫囵吞食禁锢'],
   ['bex_madness_debuff','bex_madness'],
   ['black_dragon_fireball_burn','black_dragon_fireball'],
   ['devastator_debuff','item_devastator'],
   ['doom_bringer_doom_aura_enemy','doom_bringer_doom'],
   ['echo_sabre_debuff','item_echo_sabre'],
   ['eimermole_miners_slam_slow','eimermole_miners_slam'],
   ['frogmen_arm_of_the_deep_stun','frogmen_arm_of_the_deep','深水武器眩晕'],
   ['ice_shaman_incendiary_bomb','ice_shaman_incendiary_bomb'],
   ['invoker_emp_pull','invoker_emp'],
   ['lich_chainfrost_frostbound','lich_chain_frost'],
   ['ogre_seal_flop_slow','ogre_seal_flop'],
   ['orb_of_frost_debuff','item_orb_of_frost'],
   ['polar_furbolg_ursa_warrior_thunder_clap','polar_furbolg_ursa_warrior_thunder_clap'],
   ['tornado_tempest_debuff','tornado_tempest'],
  ]],
 ])for(const [modifier,source,display] of rows)effect['modifier_'+modifier]=[display??null,source,beneficial];
 // These effect names do not identify a particular skill or item.
 for(const [modifier,label,beneficial] of [
  ['teleporting','传送引导',true],['invisible','隐身',true],['knockback','击退',false],
  ['break','破坏',false],['eul_cyclone','旋风',null],['ghost_state','虚无',null],
  ['rune_arcane','奥术神符',true],['rune_invis','隐身神符',true],['rune_shield','护盾神符',true],['rune_doubledamage','强力神符',true],
 ])effect['modifier_'+modifier]=[label,null,beneficial];
 const defaultNames={hero:hNames,item:itemNames,spell:spellNames};
 function label(m,x){
  const k=canonical(m,x);
  const n=meta(m,k)?.name;
  return (typeof n==='string'&&n.trim()?n.trim():null)??(owns(defaultNames[m],k)?defaultNames[m][k]:null)
   ??(k?k.replaceAll('_',' '):m==='hero'?'未知英雄':m==='item'?'装备未知':'技能未知');
 }
 const name=x=>label('hero',x),item=x=>label('item',x),spell=x=>label('spell',x);
 const fmt=t=>{if(!Number.isFinite(t))return '—';let n=Math.abs(Math.floor(t));return(t<0?'−':'')+String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')};
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 function asset(m,x){
  if(!owns(kinds,m))return null;
  const k=canonical(m,x);
  if(!k||!(/^[a-z0-9_]{1,96}$/.test(k)))return null;
  if(!catalog)return 'assets/'+m+'-'+k+'.png';
  const path=meta(m,k)?.icon;
  return typeof path==='string'&&/^assets\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:png|webp|jpe?g|svg)$/.test(path)?path:null;
 }
 // Only map markers use the small transparent icons. Keep the regular
 // portrait as an offline fallback for legacy bundles and missing images.
 function minimapIcon(hero){
  const id=key(hero), portrait=asset('hero',hero);
  if(!portrait||!meta('hero',id))return img('hero',hero);
  return '<img class="mapIcon" alt="" src="assets/minimap/'+id+'.png" data-portrait="'+esc(portrait)+'" '+
    'onerror="this.onerror=null;this.className=&quot;mapPortrait&quot;;this.src=this.dataset.portrait">';
 }
 function emptyArt(m,cls='',unknown=false){
  const alt=unknown?'状态未知':m==='item'?'空装备栏':'空技能栏';
  return '<span class="replay-art '+(unknown?'unknown-art':'empty-art')+(cls?' '+esc(cls):'')+'" role="img" aria-label="'+alt+'" title="'+alt+'">'+(unknown?'<span class="art-caption" aria-hidden="true">?</span>':'')+'</span>';
 }
 function img(m,x,cls='',alt=''){
  if(!token(m,x))return emptyArt(m,cls,m==='hero');
  const n=alt||label(m,x), path=asset(m,x);
  const iconlessRush=!path&&m==='spell'&&canonical(m,x)==='chaos_knight_armageddon';
  const rush=iconlessRush?'<svg class="skill-rush-symbol" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 19h12l-2-5 2-5-4-6-3 4-5 2-3 4 3 3 5-1 1 2m2-7h.1M2 7h7M1 17h5"/></svg>':'';
  const short=Array.from(n).slice(0,/^[\x00-\x7f]+$/.test(n)?9:5).join('');
  const caption='<span class="art-caption" aria-hidden="true">'+esc(short)+'</span>';
  return '<span class="replay-art'+(path?'':' missing-art')+(iconlessRush?' skill-rush-art':'')+(cls?' '+esc(cls):'')+'" role="img" aria-label="'+esc(n)+'" title="'+esc(n)+'">'
    +(path?'<img src="'+esc(path)+'" alt="" onerror="this.parentElement.classList.add(&quot;missing-art&quot;)">':'')+rush+caption+'</span>';
 }
 // Custom HUD symbols shared by the live roster and final scoreboard.
 // Only render the upgrade state passed in by the caller. Never infer an
 // earlier activation from the final inventory or a later Invoker choice.
 const scepterArt='<svg class="staff" aria-hidden="true" viewBox="0 0 32 32" focusable="false" xmlns="http://www.w3.org/2000/svg">  <path class="silver" d="M14.3 30.8v-2.6l-5.1-1.9-3.2 1.3.7-4L1 20l2.5-3.1 5 1 .2 3.2 4.8 1.8 2.5-3 2.5 3 4.8-1.8.2-3.2 5-1 2.5 3.1-5.7 3.6.7 4-3.2-1.3-5.1 1.9v2.6z" />  <path class="gem" d="M15.9 1 23 9.8l.6 5-3.9 6.1-7.4.1-4-6.1.6-5.1z"/>  <path class="glint" d="M16 1.8 15 12.4l-6.3 2.4 1-5.3z"/>  <path class="shine" d="m15 12.4 7.3-2.3-6.1-8.2z"/>  <path class="core" d="m15 12 7.5-1.8-6.4 10.2z"/>  <path class="facet" d="m15 12.6 1 8-3.7-.2-3.4-5.5z"/>  <path class="ridge" d="m3.6 18.5 4.1 1 .4 2.6 5 1.7M28.4 18.5l-4.1 1-.4 2.6-5 1.7M16 18v9" fill="none" stroke-width="1.75" stroke-linecap="round"/> </svg>';
 const shardArt='<svg class="shards" aria-hidden="true" viewBox="0 0 36 16" focusable="false" xmlns="http://www.w3.org/2000/svg">  <path class="gem" d="m1.2 6.4 4.2-5.1 5 .4.4 4.7-4.9 4.1-4.3-1.2zM34.8 6.4l-4.2-5.1-5 .4-.4 4.7 4.9 4.1 4.3-1.2zM11.4 9l3.3-5.3 6.5-.4 3.4 5.5-3.6 6.1-6.3-.2z"/>  <path class="glint" d="m2 6 3.6-4 4.1.2L5 6.3zM25.9 2.1l4.4.1 3.6 4.2-4-1.2zM12 9l3.2-4.6 5.8-.5-3 5.5z"/>  <path class="core" d="m12 9 6 .2 2.7 5-5.5-.4zM6.2 9.7 5 6l4.8-3.4.3 3.5zM29.9 9.8l-4.1-3.6.3-3.8 4.4 3z"/> </svg>';
 const orbNames=new Map([['quas','冰'],['wex','雷'],['exort','火']]);
 function aghLight(shard,state,invoker=false,consumed=false,expanded=false){
  const kind=shard?'shard':'scepter',name=shard?'魔晶':'神杖';
  const element=invoker&&orbNames.get(state);
  const status=(element||state==='active')?'on':state==='none'?'off':'unknown';
  const mark=element||(status==='unknown'||(invoker&&status==='on')?'?':'');
  let label=name+(status==='unknown'?'状态未知':status==='off'?'未生效':'已生效');
  if(!shard&&consumed&&status==='on')label='已吸收神杖';
  if(invoker&&status==='on')label+=element?' · '+element+'系':' · 分系未记录';
  const lamp='<span class="aghLight '+status+'" data-kind="'+kind+'" role="img" aria-label="'+label+'" title="'+label+'">'+
    (shard?shardArt:scepterArt)+(mark?'<b aria-hidden="true" class="'+(element?state:'uncertain')+'">'+mark+'</b>':'')+'</span>';
  return expanded?'<span class="aghDetail '+status+'">'+lamp+label+'</span>':lamp;
 }
 function aghPair(scepter,shard,invoker=false){
  if(scepter==null&&shard==null)return '<span class="agh-pair missing" role="img" aria-label="神杖和魔晶状态未知">?</span>';
  const showOrbs=invoker&&(scepter!=='none'||shard!=='none');
  return '<span class="agh-pair'+(showOrbs?' invoker':'')+'">'+aghLight(false,scepter,invoker)+aghLight(true,shard,invoker)+'</span>';
 }
 // Named, local pictograms for effects without a verified Valve texture.
 // The effect's real name/source remains in the button label in replay.js.
 // Rune silhouettes use a diamond frame, and each known rune gets its own
 // interior symbol; don't assign an unidentified rune one of those symbols.
 const runeFrame='M12 1.5 22.5 12 12 22.5 1.5 12z';
 const statusPaths=Object.freeze({
  stun:'M7 7l2 3 3 .1-2.5 2 1 3-3.5-1.7L4 15l.9-3L2 10.1l3-.1zm11 2 1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1zM6 19c4 1.5 8 1.5 12-1',
  bash:'M3 19l6-6m3-8 3-3 6 6-3 3zM9 13l4-4 2 2-4 4zM18 17l1 2m1-4 2 1m-6 2v3',
  silence:'M4 4l16 16M5 10h4l4-4v4m0 4v4l-4-4H5z',
  root:'M12 3v16m-7-8 7 4 7-4m-9 5-3 5m10-5 3 5',
  teleport:'M4 3h10M4 21h10M6 3v2c0 3 2 4 3 7-1 3-3 4-3 7v2m6-18v2c0 3-2 4-3 7 1 3 3 4 3 7v2m5-14 4 5-4 5m-2-5h6',
  cloak:'M3 12s3-5 9-5 9 5 9 5-3 5-9 5-9-5-9-5m2-7 14 14',
  knockback:'M4 12h14m-6-5 6 5-6 5M4 7v10',
  cyclone:'M7 5c11-5 16 4 9 7-5 2-10-2-6-4 3-1 7 0 7 4 0 6-9 5-8 9',
  break:'M13 2 5 13h7l-1 9 8-12h-7zM4 6l2 2m12 9 2 2',
  ethereal:'M5 19V11a7 7 0 0 1 14 0v8l-3-2-4 2-4-2zM9 11h.1m5.9 0h.1',
  blade:'M5 19 17 7m-3-2 6-1-1 6m-9 2-3-3m1 7 3 3M4 20l3-3',
  bladeLinger:'M5 19 17 7m-3-2 6-1-1 6m-9 2-3-3m1 7 3 3M4 20l3-3m5 4h2m2 0h2m2 0h2',
  fountain:'M5 19h14M7 17h10l2-4H5zm5-5V5m0 0C8 3 6 6 7 9m5-4c4-2 6 1 5 4M4 10l1-2m15 2-1-2',
  fortress:'M4 21h16M6 21V8l2-2V3h2v3h4V3h2v3l2 2v13m-8-3v-4h4v4',
  tailwind:'M3 9h14c4 0 3-5 0-5-2 0-2 2-2 2M3 13h17m-17 4h11c4 0 3 4 1 4-1 0-2-1-2-2',
  minersAura:'M3 8a10 10 0 0 1 14-2l-4 1-2 3-2-3zM11 8 5 17m-2 2q9 4 18 0M15 13l3-3 3 3-3 3z',
  drakeAura:'m13 3-8 10h6l-1 7 8-11h-6zM3 7q-3 5 0 10m18-10q3 5 0 10',
  sealAura:'M5 9 12 14 19 9M5 14l7 5 7-5M2 6q10-6 20 0',
  golemAura:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM12 2l-2 7h4l-3 5h4l-3 8',
  hunterTracks:'M9 7a3 4 0 1 1-6 0 3 4 0 0 1 6 0M4 14h4v2H4zM21 13a3 4 0 1 1-6 0 3 4 0 0 1 6 0M16 20h4v2h-4z',
  miners:'M4 3c7-1 12 4 12 9-5-5-9-7-12-6zm9 6-8 12m10-4 3 3 3-3',
  frog:'M9 22 14 11m0 0-2-4 2-4 3 2 3-2v4l-3 4zM9 9l1 1m-4 5 1 2m13-6 2 1',
  iceBomb:'M9 10a6 6 0 1 0 4 11 6 6 0 0 0-4-11zm3 1 3-4m1-4v7m-3-5 6 3m0-3-6 3',
  intimidate:'M3 17l3-9 3 2 3-6 3 6 3-2 3 9-5 3-4-3-4 3zM10 14h4',
  blight:'M12 3s-7 7-7 12a7 7 0 0 0 14 0c0-5-7-12-7-12zM9 14l6 6m0-6-6 6',
  sealFlop:'M3 17c4-1 4-4 8-4s5 5 10 5M4 21h16M7 9l-1-3m6 3V4m5 6 2-3',
  egg:'M12 3c-4 0-7 7-7 11a7 7 0 0 0 14 0c0-4-3-11-7-11zM9 10l4 3-3 2 4 2',
  roshanRoar:'M3 10h4l5-4v12l-5-4H3zm12-2c3 2 3 6 0 8m3-11c5 4 5 10 0 14',
  roshanDisarm:'M5 19 17 7m-3-2 6-1-1 6m-9 2-3-3M4 4l16 16',
  runeArcane:runeFrame+'M12 6v12m-6-6h12m-8-2 4 4m0-4-4 4',
  runeDamage:runeFrame+'M8 16l8-8m-3 0h3v3m-8-3 8 8m-5 0h5v-3m-8-2V8h3',
  runeHaste:runeFrame+'M13 5 8 13h4l-1 6 6-9h-4z',
  runeInvis:runeFrame+'M7 12s3-3 5-3 5 3 5 3-3 3-5 3-5-3-5-3zm1-4 8 8',
  runeRegen:runeFrame+'M12 7v10m-5-5h10m-8 7 3 1 3-1',
  runeShield:runeFrame+'M12 7l4 2v4c0 2-2 4-4 5-2-1-4-3-4-5V9z',
  runeUnknown:runeFrame+'M9 9c0-3 6-3 6 0 0 2-3 2-3 4m0 3h.1',
  positive:'M12 5v14M5 12h14M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z',
  negative:'M5 12h14M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z',
  unknown:'M12 3l8 9-8 9-8-9zM12 8v5m0 3h.1',
 });
 const statusSymbols=Object.freeze({
  modifier_stunned:'stun',modifier_bashed:'bash',modifier_silence:'silence',
  modifier_rooted:'root',modifier_teleporting:'teleport',modifier_invisible:'cloak',
  modifier_knockback:'knockback',modifier_eul_cyclone:'cyclone',modifier_break:'break',
  modifier_ghost_state:'ethereal',modifier_juggernaut_bladeform:'blade',
  modifier_juggernaut_bladeform_linger:'bladeLinger',modifier_fountain_aura_buff:'fountain',
  modifier_tower_aura_bonus:'fortress',modifier_windrunner_tailwind_counter:'tailwind',
  modifier_eimermole_miners:'minersAura',modifier_black_drake_magic_amplification:'drakeAura',
  modifier_ogre_seal_pup_disapproval:'sealAura',modifier_ancient_rock_golem_weakening:'golemAura',
  modifier_bounty_hunter_big_game_hunter_tracks:'hunterTracks',
  modifier_eimermole_miners_slam_slow:'miners',modifier_frogmen_arm_of_the_deep_stun:'frog',
  modifier_ice_shaman_incendiary_bomb:'iceBomb',modifier_giant_wolf_intimidate:'intimidate',
  modifier_odobenus_blight_debuff:'blight',modifier_ogre_seal_flop_slow:'sealFlop',
  modifier_radigull_eggstremism_slow:'egg',modifier_roshan_revengeroar:'roshanRoar',
  modifier_roshan_revengeroar_disarm:'roshanDisarm',
  modifier_rune_arcane:'runeArcane',modifier_rune_doubledamage:'runeDamage',
  modifier_rune_haste:'runeHaste',modifier_rune_invis:'runeInvis',
  modifier_rune_regen:'runeRegen',modifier_rune_shield:'runeShield',
 });
 const runeArtwork=Object.freeze({
  modifier_rune_arcane:'rune_arcane',modifier_rune_doubledamage:'rune_doubledamage',
  modifier_rune_haste:'rune_haste',modifier_rune_invis:'rune_invis',modifier_rune_regen:'rune_regen',
 });
 function statusTexture(kind,source){
  const m=source?.startsWith('item_')?'item':'spell';
  if(source&&asset(m,source))return [m,source];
  const rune=owns(runeArtwork,kind)?runeArtwork[kind]:null;
  return rune&&asset('spell',rune)?['spell',rune]:null;
 }
 function statusArtwork(kind,source,benefit){
  const tex=statusTexture(kind,source);
  if(tex)return img(...tex);
  const shape=(owns(statusSymbols,kind)?statusSymbols[kind]:null)??(
   kind?.startsWith('modifier_rune_')?'runeUnknown':benefit===true?'positive':benefit===false?'negative':'unknown');
  return '<svg class="status-symbol" data-symbol="'+shape+'" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+statusPaths[shape]+'"/></svg>';
 }
 // Old schema-1 exports have no neutral fields. Omit the row instead of implying the slots were empty.
 function neutralIcons(values, interactive=false, cooldowns=[]){
  if(!Array.isArray(values))return '';
  const contents=['中立装备','附魔'].map((kind,j)=>{
   const key=values[j]; if(typeof key!=='string'||!token('item',key))return '';
   const cd=cooldowns[j], show=interactive&&Number.isFinite(cd)&&cd>0;
   const desc=kind+'：'+item(key)+(show?' · 冷却 '+cd.toFixed(1)+' 秒':'');
   return interactive
    ?'<button type="button" class="slot" data-label="'+esc(desc)+'" aria-label="'+esc(desc)+'">'+img('item',key,'',desc)+(show?'<em>'+cd.toFixed(1)+'</em>':'')+'</button>'
    :img('item',key,'',desc);
  }).join('');
  if(!contents)return '';
  return interactive
   ?'<div class="neutral-gear"><div class="lbl">中立<span>装备与附魔</span></div><div class="slots">'+contents+'</div></div>'
   :'<span class="neutral-inline" aria-label="中立装备与附魔">'+contents+'</span>';
 }
 // Keep the live slot order. These named entries are engine placeholders, even
 // though Valve assigns them artwork; the real invoked/stolen/devoured spell
 // uses its own key as soon as it occupies the slot.
 const abilityPlaceholders=new Set(['invoker_empty1','invoker_empty2','rubick_empty1','rubick_empty2',
  'doom_bringer_empty1','doom_bringer_empty2','ringmaster_empty_souvenir']);
 function cooldownSlots(rows){
  if(!Array.isArray(rows))return rows;
  return rows.filter(row=>{
   const k=canonical('spell',Array.isArray(row)?row[0]:row);
   return k && !abilityPlaceholders.has(k) && !k.startsWith('special_bonus') &&
    !k.startsWith('generic_hidden') && !k.startsWith('ability_') && k!=='attribute_bonus' &&
    !meta('spell',k)?.innatePassive;
  });
 }
 // This projection matches the padded 2400x2259 7.42 artwork. Keep the
 // established schematic coordinates if the replay build has no known map.
 const dota742=Object.freeze({image:'assets/map.jpg',tiles:'assets/map742/',label:'7.42 底图',
  project:(x,y)=>[((2400-2259)/2+(x-7487)/18322*2259)/24,(1-(y-7693)/18322)*100]});
 function replayMap(replay,preview){
  const build=replay?.mapBuild;
  if(/^dota_v705[3-7]$/.test(build)||(preview&&build==null))return dota742;
  return null;
 }
 const schematicPosition=dota742.project;
 const frameIndex=(arr,s)=>{let l=0,r=arr.length;while(l<r){let m=(l+r)>>1;if(arr[m][1]<=s)l=m+1;else r=m}return Math.max(0,l-1)};
 const visible=(row,side)=>{if(!row)return null;if(side==='all')return true;let b=side==='rad'?1:2;if(!Number.isFinite(row[7])||(row[7]&(b<<2))===0)return null;return !!(row[7]&b)};
 const url=t=>'replay.html?t='+encodeURIComponent(t)+(pathSource==='import'?'&'+importedQuery(matchId):'');
 return {get,expandFrames,key,safe,name,item,spell,fmt,esc,asset,img,minimapIcon,emptyArt,aghLight,aghPair,statusTexture,statusArtwork,neutralIcons,cooldownSlots,replayMap,schematicPosition,frameIndex,visible,url,effect,source:pathSource,matchId,loadCatalog,validMatchId,reportUrl,libraryReplayUrl,backUrl:pathSource==='import'?'index.html?'+importedQuery(matchId):'index.html'};
})();
