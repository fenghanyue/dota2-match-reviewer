// Battle v1 transport is decoded once. All public queries take the replay
// clock and view explicitly, so seeking backwards and changing sides are pure.
const BattleIndex=(()=>{
 'use strict';
 const finite=Number.isFinite;
 const validKey=k=>typeof k==='string'&&/^[a-z0-9_]{1,96}$/.test(k);
 const perch='monkey_king_tree_dance',spring='monkey_king_primal_spring',army='monkey_king_wukongs_command',swap='monkey_king_transfiguration';
 const springEnds=['','complete','early','interrupted'];
 const axeCall='axe_berserkers_call',axeTaunt='modifier_'+axeCall,axeCull='axe_culling_blade',
  axeExecute=65536;

 const wrShackle='windrunner_shackleshot',powershot='windrunner_powershot',windrun='windrunner_windrun',
  gale='windrunner_gale_force',focus='windrunner_focusfire',wrShackleMod='modifier_windrunner_shackle_shot',
  windrunMod='modifier_'+windrun,focusMod='modifier_'+focus;
 const wrHidden=s=>s.skill==='windrunner_tailwind'||s.skill===powershot||s.skill===gale||
  s.kind==='modifier_windrunner_tailwind_counter'||s.kind==='modifier_windrunner_powershot_slow';
 const venomGale='venomancer_venomous_gale',plague='venomancer_noxious_plague',plagueWard='venomancer_plague_ward';
 const plagueMods=['primary','contagious','secondary'].map(k=>'modifier_'+plague+'_'+k);
 const splitShot='medusa_split_shot',splitShotState='modifier_'+splitShot;
 const restoration='witch_doctor_voodoo_restoration',restorationOn='modifier_voodoo_restoration_aura';
 const snow='tusk_snowball',launchSnow='tusk_launch_snowball',roll='modifier_'+snow+'_movement',
  rider=roll+'_friendly',snowTarget='modifier_'+snow+'_target',iceShards='tusk_ice_shards',
  walrusPunch='tusk_walrus_punch',kick='tusk_walrus_kick',buddies='tusk_drinking_buddies';
 const lift='rubick_telekinesis',land=lift+'_land',fadeBolt='rubick_fade_bolt',steal='rubick_spell_steal',
  liftMod='modifier_'+lift,landButton=k=>k===land||k===land+'_self',
  rubickAux=k=>/^modifier_rubick_(?:curiosity|fade_bolt|spell_steal|arcane_supremacy|telekinesis_stun)/.test(k);
 const ioTether='wisp_tether',ioOvercharge='wisp_overcharge';
 const blast='invoker_deafening_blast',deathWard='witch_doctor_death_ward',switcheroo='witch_doctor_voodoo_switcheroo';
 const missile='gyrocopter_homing_missile',missileUnit='npc_dota_gyrocopter_homing_missile';
 const timber='shredder_timber_chain',whirl='shredder_whirling_death',chakram='shredder_chakram';
 const returnChakram='shredder_return_chakram';
 const sawState=s=>s.kind.startsWith('modifier_shredder_chakram')||s.kind.startsWith('modifier_shredder_timber_chain')||
  s.kind.startsWith('modifier_shredder_whirling_death');
 const relocate='wisp_relocate';
 const shrapnel='sniper_shrapnel',assassinate='sniper_assassinate',grenade='sniper_concussive_grenade';
 const lock='modifier_'+assassinate,grenadeSlow='modifier_'+grenade+'_slow',knock='modifier_knockback';
 const waveform='morphling_waveform',adaptive='morphling_adaptive_strike_agi',morph='morphling_replicate',
  morphBack='morphling_morph_replicate',strShift='morphling_morph_str',agiShift='morphling_morph_agi',
  morphManager='modifier_'+morph+'_manager',shiftSkill=k=>k===strShift||k===agiShift,
  morphHidden=s=>s.kind==='modifier_morphling_adaptive_strike'||s.skill==='morphling_ebb_and_flow';
 const light='keeper_of_the_light_',illuminate=light+'illuminate',blind=light+'blinding_light',
  form=light+'spirit_form',ignis=light+'will_o_wisp';
 const inner='huskar_inner_fire',leap='huskar_life_break',spear='huskar_burning_spear';
 const spearState='modifier_'+spear+'_debuff';
 const wyvern='winter_wyvern_',burn=wyvern+'arctic_burn',ice=wyvern+'cold_embrace',
  curse=wyvern+'winters_curse',splinter=wyvern+'splinter_blast';
 const forced='modifier_'+curse,frozen=forced+'_aura';
 const torrent='kunkka_torrent',xMark='kunkka_x_marks_the_spot',ship='kunkka_ghostship',tidal='kunkka_tidal_wave';
 const earth='leshrac_split_earth',edict='leshrac_diabolic_edict',lightning='leshrac_lightning_storm',
  nihil='leshrac_greater_lightning_storm',nova='leshrac_pulse_nova',decrepify='modifier_leshrac_decrepify';
 const statusClocks=new Map([
  ['modifier_'+torrent,[torrent,'升空','stun']],
  ['modifier_'+xMark,[xMark,'标记','control']],
  [decrepify,[nihil,'缴械','silence']],
  ['modifier_'+burn+'_flight',[burn,'飞行','buff']],
  ['modifier_'+ice,[ice,'物免','buff']],
  ['modifier_'+inner+'_disarm',[inner,'沉默','silence']],
  ['modifier_'+leap+'_taunt',[leap,'嘲讽','control']],
  ['modifier_'+leap+'_slow',[leap,'减速','control']],
 ]);
 const smoke='riki_smoke_screen',blinkStrike='riki_blink_strike',tricks='riki_tricks_of_the_trade',
  cloak='riki_backstab',backstab='riki_innate_backstab',rikiFade='modifier_riki_backstab';
 const plasma='razor_plasma_field',staticLink='razor_static_link',eye='razor_eye_of_the_storm';
 const dragon='lina_dragon_slave',strikeArray='lina_light_strike_array',laguna='lina_laguna_blade',flameCloak='lina_flame_cloak';
 const razorAux=k=>/^modifier_razor_(?:plasma_field|static_link|eye_of_the_storm_)/.test(k);
 const alchAcid='alchemist_acid_spray',alchMix='alchemist_unstable_concoction',
  alchThrow=alchMix+'_throw',alchRage='alchemist_chemical_rage',alchMixMod='modifier_'+alchMix;
 const sbCharge='spirit_breaker_charge_of_darkness',sbBash='spirit_breaker_greater_bash',
  sbNet='spirit_breaker_nether_strike',sbPocket='spirit_breaker_planar_pocket',
  sbRun='modifier_'+sbCharge,sbKnock='modifier_spiritbreaker_greater_bash_knockback',sbGuard='modifier_'+sbPocket;
 const dkBreath='dragon_knight_breathe_fire',dkTail='dragon_knight_dragon_tail',
  dkForm='dragon_knight_elder_dragon_form',dkGround='dragon_knight_fireball',
  dkDragon='modifier_dragon_knight_dragon_form',dkBlack='modifier_dragon_knight_black_dragon_tooltip',
  dkNames=['','碧龙','赤龙','苍龙','黑龙'];
 const timers=new Map([
  ['modifier_'+alchRage,[alchRage,'化学狂暴','buff']],
  ['modifier_'+flameCloak,[flameCloak,'腾焰斗篷','buff']],
  ['modifier_'+eye,[eye,'风暴之眼','buff']],
  ['modifier_'+ignis,[ignis,'牵引','control']],
  ['modifier_'+form,[form,'灵魂形态','buff']],
 ]);
 const napalm='batrider_sticky_napalm',flame='batrider_flamebreak',firefly='batrider_firefly',lasso='batrider_flaming_lasso',
  oilState='modifier_'+napalm,lassoState='modifier_'+lasso,resin='batrider_smoldering_resin';
 const batHidden=s=>s.kind!==oilState&&s.kind!==lassoState&&
  (s.kind.startsWith('modifier_batrider_')||s.kind.startsWith('modifier_flamebreak_')||s.skill?.startsWith('batrider_'));
 const decay='undying_decay',soulRip='undying_soul_rip',tombstone='undying_tombstone',fleshGolem='undying_flesh_golem',
  bite='undying_bite',dirge='undying_ceaseless_dirge',golemState='modifier_'+fleshGolem,biteState='modifier_'+bite+'_zombie',
  dirgeState='modifier_'+dirge+'_buff',bunkerState='modifier_'+tombstone+'_bunker',ripHeal=32768;
 const undyingSkills=new Set([decay,soulRip,tombstone,fleshGolem,bite,dirge]);
 const hiddenUndyingState=k=>/^modifier_undying_(?:tombstone_zombie|decay_|flesh_golem_)/.test(k);
 const vsMissile='vengefulspirit_magic_missile',vsWave='vengefulspirit_wave_of_terror',
  vsSwap='vengefulspirit_nether_swap',vsShade='vengefulspirit_command_aura';
 const vsControl=k=>k==='modifier_stunned'||k==='modifier_'+vsMissile;
 const swarm='weaver_the_swarm',shukuchi='weaver_shukuchi',lapse='weaver_time_lapse',allyLapse=lapse+'_ally',
  swarmState='modifier_weaver_swarm_debuff',shukuchiState='modifier_weaver_shukuchi';
 const isLapse=k=>k===lapse||k===allyLapse;
 const hiddenWeaverState=k=>k==='modifier_shukuchi_geminate_attack_mark'||k==='modifier_shukuchi_slow'||
  /^modifier_weaver_(?:threads_of_fate|geminate_attack)(?:_|$)/.test(k);
 const fissure='earthshaker_fissure',shock='earthshaker_aftershock',totem='earthshaker_enchant_totem',echo='earthshaker_echo_slam';
 const vacuum='dark_seer_vacuum',wall='dark_seer_wall_of_replica',shell='dark_seer_ion_shell',
  surge='dark_seer_surge',punch='dark_seer_normal_punch';
 const dagger='phantom_assassin_stifling_dagger',strike='phantom_assassin_phantom_strike',
  blur='phantom_assassin_blur',blurred='modifier_phantom_assassin_blurred',fan='phantom_assassin_fan_of_knives';
 const tbImage='terrorblade_conjure_image',tbReflect='terrorblade_reflection',tbMeta='terrorblade_metamorphosis',
  tbWave='terrorblade_terror_wave',tbSunder='terrorblade_sunder',tbSlow='modifier_terrorblade_reflection_slow',
  tbFear='modifier_terrorblade_fear',tbForm='modifier_'+tbMeta,tbAura=tbForm+'_transform_aura';
 const lick='largo_catchy_lick',frog='largo_frogstomp',rhapsody='largo_amphibian_rhapsody';
 // DOTA RuneType values with existing Replay.statusArtwork symbols.
 const runeKinds={0:'doubledamage',1:'haste',3:'invis',4:'regen',6:'arcane',9:'shield'};
 const songs=new Set(['largo_song_fight_song','largo_song_double_time','largo_song_good_vibrations']);
 const timedStates=new Map([
  [dkTail,{kind:'modifier_stunned',detail:'dragon-tail',label:'神龙摆尾 · 眩晕',stun:true}],
  [alchThrow,{kind:'modifier_stunned',detail:'alchemist-stun',label:'不稳定化合物 · 眩晕',stun:true}],
  [alchMix,{kind:'modifier_stunned',detail:'alchemist-stun',label:'不稳定化合物 · 眩晕',stun:true}],
  ['luna_lucent_beam',{kind:'modifier_stunned',detail:'luna-stun',label:'月光 · 眩晕',stun:true}],
  [strikeArray,{kind:'modifier_stunned',detail:'lina-stun',label:'光击阵 · 眩晕',stun:true}],
  [tbReflect,{kind:tbSlow,detail:'tb-slow',label:'倒影'}],
  [tbWave,{kind:tbFear,detail:'tb-fear',label:'恐惧',stun:true}],
  [torrent,{kind:'modifier_'+torrent,label:'升空',stun:true}],
  [xMark,{kind:'modifier_'+xMark,label:'X 标记'}],
  [tidal,{kind:'modifier_knockback',label:'卷走',stun:true}],
  [earth,{kind:'modifier_stunned',detail:'earth-stun',label:'撕裂大地 · 眩晕',stun:true}],
  [fan,{kind:'modifier_'+fan,detail:'pa-break',label:'破坏'}],
  [surge,{kind:'modifier_'+surge,detail:'surge',label:'奔腾',buff:true}],
  [shell,{kind:'modifier_'+shell,detail:'shell',label:'离子外壳',buff:true}],
  [frog,{kind:'modifier_stunned',detail:'shaker-stun',label:'蛙力千钧 · 眩晕',stun:true}],
  [punch,{kind:'modifier_stunned',detail:'punch-stun',label:'普通一拳 · 眩晕',stun:true}],
  [fissure,{kind:'modifier_'+fissure+'_stun',detail:'shaker-stun',label:'眩晕',stun:true}],
  [shock,{kind:'modifier_stunned',detail:'shaker-stun',label:'眩晕',stun:true}],
  [totem,{kind:'modifier_'+totem,detail:'totem',label:'强化图腾',buff:true}],
 ]);
 function timedState(skill,kind){
  if(skill===vsMissile&&vsControl(kind))return {detail:'venge-stun',label:'魔法箭 · 眩晕',stun:true};
  const spec=timedStates.get(skill);
  return spec?.kind===kind?spec:null;
 }
 const amBlink='antimage_blink',counter='antimage_counterspell',manaVoid='antimage_mana_void';
 const walk='faceless_void_time_walk', reverse='faceless_void_time_walk_reverse';
 const ball='storm_spirit_ball_lightning',remnant='storm_spirit_static_remnant',
  vortex='storm_spirit_electric_vortex',pull='modifier_'+vortex+'_pull',overload='storm_spirit_overload';
 const trollAxes='troll_warlord_whirling_axes_melee',trollTrance='troll_warlord_battle_trance',
  trollRage='troll_warlord_berserkers_rage',trollRoot='modifier_'+trollRage+'_ensnare',trollBuff='modifier_'+trollTrance;
 const gaze='medusa_stone_gaze',gazeSelf='modifier_'+gaze,stone=gazeSelf+'_stone',coldBlood='medusa_cold_blooded';
 const controlIcons=Object.freeze({modifier_faceless_void_timelock_freeze:'faceless_void_time_lock'});
 const maledict='witch_doctor_maledict',maledictMod='modifier_maledict';
 const callDown='gyrocopter_call_down',flak='gyrocopter_flak_cannon';
 const gyroMapHidden=new Set(['gyrocopter_rocket_barrage','gyrocopter_side_gunner_spawn_ability','gyrocopter_afterburner']);
 const gyroPulseOnly=new Set([flak]);
 const gyroHiddenState=k=>typeof k==='string'&&/^modifier_gyrocopter_(?:rocket_barrage|flak_cannon|call_down|side_gunner|afterburner)(?:_|$)/.test(k);
 const scatter='snapfire_scatterblast',cookie='snapfire_firesnap_cookie',shredder='snapfire_lil_shredder',
  kisses='snapfire_mortimer_kisses',gobble='snapfire_gobble_up',spit='snapfire_spit_creep',
  belly='modifier_snapfire_gobble_up_belly_has_unit',boomstick='snapfire_boomstick';
 const snapHidden=k=>/^modifier_snapfire_/.test(k);
 const snapPool=k=>k===kisses||k===cookie||k===spit;
 const centaur='centaur_',stomp=centaur+'hoof_stomp',edge=centaur+'double_edge',stampede=centaur+'stampede',
  cart=centaur+'work_horse',mount=centaur+'mount',stampState='modifier_'+stampede,cartState='modifier_centaur_hitched_into_cart',mountState='modifier_centaur_mounted';
 const centaurPassive=new Set([centaur+'return',centaur+'horsepower']);
 const centaurHidden=s=>centaurPassive.has(s.skill)||s.kind==='modifier_'+stomp+'_windup'||
  s.kind==='modifier_centaur_mount_toss'||s.kind==='modifier_'+stampede+'_slow'||s.kind.startsWith('modifier_'+edge);
 const centaurBadge=s=>s.kind===stampState&&s.skill===stampede||s.kind===cartState&&s.skill===cart||s.kind===mountState&&s.skill===mount||
  s.kind==='modifier_stunned'&&s.skill===stomp;
 const tide='tidehunter_',tideGush=tide+'gush',tideKraken=tide+'kraken_shell',tideAnchor=tide+'anchor_smash',
  tideRavage=tide+'ravage',tideDead=tide+'dead_in_the_water',tideInnate=tide+'leviathans_catch',
  tideFish='item_tidehunter_fish',tideKrakenBoost='modifier_'+tideKraken+'_boost',
  tideKrakenPurge=tideKraken+'_purge',tideAnchorAuto=tide+'anchor_hero',
  tideRavageMod='modifier_'+tideRavage,tideDeadMod='modifier_'+tideDead;
 const tideHidden=s=>s.skill===tideInnate||s.skill===tideFish||
  s.kind==='modifier_'+tideGush||s.kind==='modifier_'+tideAnchor||s.kind==='modifier_'+tideAnchor+'_caster'||
  s.kind==='modifier_tidehunter_smash_attack'||s.kind==='modifier_'+tideKraken||
  s.kind==='modifier_'+tideKraken+'_damage_reduction'||s.kind===tideDeadMod||
  s.kind==='modifier_tidehunter_anchor_unit'||/^modifier_tidehunter_leviathans_catch(?:_|$)/.test(s.kind);
 const nightVoid='night_stalker_void',nightFear='night_stalker_crippling_fear',nightDark='night_stalker_darkness',nightFeast='night_stalker_midnight_feast';
 const nightAura='modifier_'+nightFear+'_aura',nightSilence='modifier_'+nightFear,nightBuff='modifier_'+nightDark;
 const nightHunter='night_stalker_hunter_in_the_night',nightVoidSlow=k=>k==='modifier_'+nightVoid||k==='modifier_'+nightVoid+'_slow';
 const nightMapHiddenState=s=>s.kind===nightAura||nightVoidSlow(s.kind)||s.skill===nightFeast||s.skill===nightHunter;
 const sd='shadow_demon_',sdDisrupt=sd+'disruption',sdPoison=sd+'shadow_poison',sdRelease=sdPoison+'_release',
  sdPurge=sd+'demonic_purge',sdCleanse=sd+'demonic_cleanse',sdShared='modifier_shadow_demon_purge_slow';
 const sdBadges=new Map([
  ['modifier_'+sdDisrupt,'sd-disrupt'],['modifier_'+sdPoison,'sd-poison'],
  [sdShared,'sd-purge'],['modifier_shadow_demon_cleanse','sd-cleanse'],
  ['modifier_shadow_demon_purge_break','sd-break'],
 ]);
 const sdHidden=s=>s.skill===sd+'menace'||/^modifier_shadow_demon_menace(?:_|$)/.test(s.kind);
 const ss='shadow_shaman_',ssShock=ss+'ether_shock',ssHex=ss+'voodoo',ssShackles=ss+'shackles',ssFowl=ss+'fowl_play',
  ssWards=ss+'mass_serpent_ward',ssUrn=ss+'urnaconda',ssFriend='modifier_'+ssShackles+'_ally',
  ssChicken='modifier_'+ss+'self_hex',ssChickenSpeed='modifier_'+ss+'chicken_speed',
  ssBreak='modifier_'+ssHex+'_break';
 const ssDetailed=new Set(['modifier_'+ssHex,'modifier_'+ssShackles,ssChicken,ssChickenSpeed,ssBreak]);
 const rm='ringmaster_',rmBox=rm+'the_box',rmDagger=rm+'impalement',rmWheel=rm+'wheel',rmSpot=rm+'spotlight',
  rmWhip=rm+'tame_the_beasts',rmTonic=rm+'strongman_tonic',rmMirror=rm+'funhouse_mirror',
  rmCushion=rm+'whoopee_cushion',rmRide=rm+'summon_unicycle',rmBoxDagger=8192,rmHit=16384;
 const rmBadges=new Map([
  ['modifier_'+rmBox+'_buff',[rmBox,'rm-box','逃生技']],
  ['modifier_'+rmWheel+'_mesmerize_pull',[rmWheel,'rm-charm','魅惑']],
  ['modifier_'+rmWheel+'_knockback',[rmWheel,'rm-knock','击退']],
  ['modifier_'+rmWhip+'_fear',[rmWhip,'rm-fear','恐惧']],
  ['modifier_ringmaster_unicycle_movement',[rmRide,'rm-ride','独轮车']],
 ]);
 const rmMapHidden=s=>!rmBadges.has(s.kind)&&(s.skill?.startsWith(rm)||s.kind.startsWith('modifier_'+rm));
 const brewSplit='brewmaster_primal_split',brewRock='brewmaster_earth_hurl_boulder',
  brewCyclone='brewmaster_storm_cyclone',brewPull='brewmaster_fire_pull';
 const brewActions=new Map([[brewRock,'earth'],[brewCyclone,'storm'],[brewPull,'fire']]);
 const wolves='lycan_summon_wolves',howl='lycan_howl',wolfBite='lycan_wolf_bite',wolfShift='lycan_shapeshift',
  wolfForm='modifier_'+wolfShift,wolfPrep=wolfForm+'_transform',packHunter='lycan_pack_hunter';
 const lycanAux=k=>k==='modifier_'+howl||k.startsWith('modifier_'+packHunter)||
  k.startsWith('modifier_'+wolves+'_')||k.startsWith(wolfForm+'_')||k.startsWith('modifier_'+wolfBite);
 const bear='lone_druid_spirit_bear',bearReturn=bear+'_return',roar='lone_druid_savage_roar',
  bearRoar=roar+'_bear',entangle='lone_druid_entangle',trueForm='lone_druid_true_form';
 const druidEffects=new Map([
  ['modifier_'+bear+'_entangle_effect',[entangle,'缠绕']],
  ['modifier_'+roar,[roar,'恐惧']],['modifier_'+trueForm,[trueForm,'真熊形态']],
 ]);
 const druidAux=k=>k==='modifier_lone_druid_entangle_counter'||k==='modifier_'+bear+'_entangle'||
  k==='modifier_lone_druid_spirit_link'||k==='modifier_lone_druid_rabid';
 const dzPoison='dazzle_poison_touch',dzGrave='dazzle_shallow_grave',dzWave='dazzle_shadow_wave',
  dzSpirit='dazzle_nothl_projection',dzEnd=dzSpirit+'_end',dzRealm='dazzle_through_the_realm',
  dzPoisonMod='modifier_'+dzPoison,dzGraveMod='modifier_'+dzGrave,dzHex='modifier_hexxed',
  dzHeal=1<<20,dzTouch=1<<21;
 const cinder='brewmaster_cinder_brew',clap='brewmaster_thunder_clap',wet='modifier_'+cinder;
 const silLast='silencer_last_word',silGlobal='silencer_global_silence',silCurse='silencer_curse_of_the_silent',
  silGlaives='silencer_glaives_of_wisdom';
 const silKinds=['modifier_'+silLast,'modifier_'+silLast+'_disarm','modifier_'+silGlobal,'modifier_'+silCurse];
 const silSkills=[silLast,silLast,silGlobal,silCurse],silLabels=['遗言 · 等待触发','遗言沉默','全领域静默'];
 const cg='rattletrap_',cgHook=cg+'hookshot',cgCogs=cg+'power_cogs',cgFlare=cg+'rocket_flare',
  cgJet=cg+'jetpack',cgOver=cg+'overclocking',cgBattery=cg+'battery_assault';
 const clockMarks=new Map([
  ['modifier_'+cgJet,[cgJet,'喷气背包','buff']],['modifier_'+cgOver,[cgOver,'超速运转','buff']],
  ['modifier_rattletrap_overheated',[cgOver,'过热','other']],['modifier_'+cgBattery,[cgBattery,'弹幕冲击','buff']],
  ['modifier_rattletrap_cog_push',[cgCogs,'齿轮击退','stun']],['modifier_stunned',[cgHook,'钩爪眩晕','stun']],
  ['modifier_'+cgFlare+'_slow',[cgFlare,'火箭减速','other']]
 ]);
 const esStone='earth_spirit_stone_caller',esSmash='earth_spirit_boulder_smash',
  esRoll='earth_spirit_rolling_boulder',esGrip='earth_spirit_geomagnetic_grip',
  esMag='earth_spirit_magnetize',esPetrify='earth_spirit_petrify';
 const esSkills=[esMag,esGrip,esPetrify,esRoll],
  esKinds=['modifier_'+esMag,'modifier_'+esGrip+'_debuff','modifier_earthspirit_petrify','modifier_stunned'];
 const esHiddenMods=new Set(['modifier_earth_spirit_stone_caller_innate','modifier_earth_spirit_stone_caller_charge_counter','modifier_earth_spirit_stone_thinker',
  'modifier_'+esSmash+'_debuff','modifier_'+esSmash,'modifier_'+esRoll+'_caster','modifier_'+esGrip]);
 const esHidden=s=>esHiddenMods.has(s.kind);
 const grasp='medusa_gorgon_grasp',graspRoot='modifier_'+grasp+'_root';
 const coldSnap='modifier_invoker_cold_snap',coldFreeze=coldSnap+'_freeze',ghostWalk='modifier_invoker_ghost_walk_self';
 const millis=t=>Math.floor(t*1000+.000001);
 const globalNames={death:'阵亡',shield:'破盾',tower:'掉塔',barracks:'掉兵营',roshan:'击杀肉山',aegis:'拿盾',buyback:'买活'};
 const globals=Object.keys(globalNames);
 const layers={areas:'范围',flights:'弹道',items:'物品',states:'受控'};
 const unitLayers={lanes:'兵线',neutrals:'野怪'};
 const categories={control:'群体控制',stun:'眩晕与限制行动',silence:'沉默与缴械',root:'缠绕',buff:'关键增益',other:'其他效果'};
 const groupKeys={global:'全局事件',skill:'技能释放',item:'物品使用',state:'增益和减益'};
 const recommendedItems=new Set(('blink overwhelming_blink swift_blink arcane_blink force_staff hurricane_pike cyclone '+
  'wind_waker black_king_bar sheepstick mask_of_madness sphere blade_mail satanic lotus_orb manta tpscroll '+
  'bloodthorn orchid diffusal_blade disperser refresher refresher_shard meteor_hammer abyssal_blade dust '+
  'glimmer_cape nullifier guardian_greaves cheese shivas_guard invis_sword silver_edge aeon_disk').split(' ').map(k=>'item_'+k));
 const ioSpirits='wisp_spirits', ioRadiusButtons=new Set(['wisp_spirits_in','wisp_spirits_out']);
 // A definition owns no replay state. Its factory runs on first use, and
 // create() below makes an isolated instance for each replay. The original
 // source key always wins over the roster slot of the actual caster.
 const registrations=BattleModules;
 const owners=new Map(Object.entries(BattleOwnership)),streamOwners=new Map(),definitions=new Map();
 function route(map,key,id){
  if(map.has(key)&&map.get(key)!==id)throw Error('战斗模块重复注册 '+key);
  map.set(key,id);
 }
 for(const [id,spec] of registrations){
  route(owners,id,id);
  for(const key of spec.aliases||[])route(owners,key,id);
  for(const field of spec.fields||[])route(streamOwners,field,id);
 }
 function owner(key){
  if(!validKey(key))return null;
  const direct=owners.get(key);
  if(direct)return direct;
  // Imported files can carry a generated suffix, a modifier prefix or
  // an ability learned after the original roster became known.
  let name=key.startsWith('modifier_')?key.slice(9):key;
  for(;name;){
   const id=owners.get(name);
   if(id)return id;
   const pivot=name.lastIndexOf('_');
   if(pivot<0)break;
   name=name.slice(0,pivot);
  }
  return null;
 }
 function definition(id){
  const spec=registrations.get(id);
  if(!spec)return null;
  if(!definitions.has(id))definitions.set(id,Object.freeze({id,...spec.make()}));
  return definitions.get(id);
 }
 function involved(data){
  const result=new Set(),raw=data.battle;
  const seen=new Set();
  function use(k){
   if(!k||seen.has(k))return;
   seen.add(k);
   const id=owner(k);
   if(id)result.add(id);
  }
  function gear(k){
   if(typeof k==='string'&&k)use(k.startsWith('item_')?k:'item_'+k);
  }
  for(const name of data.heroNames||[])use(Replay.key(name));
  for(const name of data.itemKeys||[])gear(name);
  for(const name of data.skillKeys||[])use(name);
  if(Array.isArray(raw?.names))for(const key of raw.names)use(key);
  if(raw)for(const field of Object.keys(raw)){
   const id=streamOwners.get(field);
   if(id&&raw[field]?.length)result.add(id);
  }
  for(const e of data.events||[]){use(e[5]);use(e[9]);use(e[13])}
  // Some older replays have no dictionaries. Include gear held at frame 0,
  // temporary gear, neutral slots and ability replacements between casts.
  if(!Array.isArray(data.itemKeys)||!Array.isArray(data.skillKeys)){
   const visited=new WeakSet();
   for(const f of data.frames||[])for(const row of f[2]||[]){
    if(!Array.isArray(row)||visited.has(row))continue;
    visited.add(row);
    for(const k of Array.isArray(row[8])?row[8]:[])gear(Array.isArray(k)?k[0]:k);
    for(const s of Array.isArray(row[9])?row[9]:[])use(Array.isArray(s)?s[0]:s);
    for(const i of [18,19,20])gear(row[i]?.[0]);
   }
  }
  return result;
 }
 const breath='jakiro_dual_breath',icePath='jakiro_ice_path',pyre='jakiro_macropyre',
  iceStun='modifier_jakiro_ice_path_stun',pyreBurn='modifier_jakiro_macropyre_burn',iceSlow='modifier_jakiro_macropyre_ice_edge_slow';
 const jakiroAxis=k=>k===breath||k===icePath||k===pyre;
 const lance='phantom_lancer_spirit_lance',rush='phantom_lancer_phantom_edge',doppel='phantom_lancer_doppelwalk',
  juxta='phantom_lancer_juxtapose',juxtaMod='modifier_'+juxta+'_invisibility',
  phantasm='chaos_knight_phantasm',bolt='chaos_knight_chaos_bolt',rift='chaos_knight_reality_rift',
  charge='chaos_knight_armageddon',halt='chaos_knight_armageddons_flank_end';
 const fist='ember_spirit_sleight_of_fist',chains='ember_spirit_searing_chains',guard='ember_spirit_flame_guard',
  fire='ember_spirit_fire_remnant',activate='ember_spirit_activate_fire_remnant',
  guardMod='modifier_'+guard,chainsMod='modifier_'+chains;
 const importantSkills=new Set(([scatter,cookie,shredder,kisses,gobble,spit,napalm,flame,firefly,lasso,swarm,shukuchi,lapse,allyLapse,edge,cart,mount,tideGush,tideKraken,tideAnchor,tideDead,tideRavage,ssShock,ssHex,ssShackles,ssFowl,ssUrn,callDown,flak,missile,ioSpirits,ioOvercharge,nightVoid,nightFear,nightDark,nightFeast,sdDisrupt,sdPoison,sdRelease,sdPurge,sdCleanse,rmBox,rmDagger,rmWheel,rmSpot,rmWhip,rmTonic,rmMirror,rmCushion,rmRide].join(' ')+' '+splitShot+' '+restoration+' medusa_mystic_snake sniper_shrapnel shadow_demon_shadow_poison zuus_cloud invoker_sun_strike '+
  'windrunner_powershot invoker_emp invoker_tornado invoker_ice_wall invoker_chaos_meteor abyssal_underlord_firestorm '+blast+' '+
  'witch_doctor_paralyzing_cask lion_impale lion_voodoo lion_mana_drain mirana_arrow sven_storm_bolt '+
  'spirit_breaker_charge_of_darkness wisp_tether pudge_meat_hook '+relocate+' '+perch+' '+spring+' '+swap+' '+walk+' '+reverse+' '+trollAxes+' '+trollRage+' '+gaze+' '+coldBlood+' '+deathWard+' '+switcheroo).split(' '));
 for(const k of [dkBreath,dkTail,dkForm,dkGround])importantSkills.add(k);
 for(const k of [sbCharge,sbBash,sbNet,sbPocket])importantSkills.add(k);
 for(const k of [alchAcid,alchMix,alchThrow,alchRage])importantSkills.add(k);
 for(const k of [illuminate,blind,form,ignis,inner,spear,leap,burn,ice,curse,splinter])importantSkills.add(k);
 for(const k of [cgHook,cgCogs,cgFlare,cgJet,cgOver,cgBattery])importantSkills.add(k);
 for(const k of [amBlink,counter,manaVoid,silLast,silGlobal,silCurse,waveform,adaptive,morph,morphBack,strShift,agiShift,esStone,esSmash,esRoll,esGrip,esMag,esPetrify])importantSkills.add(k);
 for(const k of [dragon,strikeArray,laguna,flameCloak,smoke,blinkStrike,tricks,cloak,plasma,staticLink,eye,clap,cinder])importantSkills.add(k);
 for(const k of [brewSplit,...brewActions.keys()])importantSkills.add(k);
 for(const k of [wolves,howl,wolfShift,wolfBite])importantSkills.add(k);
 for(const k of [bear,bearReturn,entangle,roar,bearRoar,trueForm])importantSkills.add(k);
 for(const k of [breath,icePath,pyre])importantSkills.add(k);
 for(const k of [fist,chains,guard,fire,activate,lance,rush,doppel,juxta,phantasm,bolt,rift,charge,halt])importantSkills.add(k);
 for(const k of [tbReflect,tbWave,tbSunder,tbMeta,tbImage])importantSkills.add(k);
 for(const k of [dagger,strike,blur,fan,vacuum,wall,shell,surge,punch,fissure,shock,totem,echo,"earthshaker_slugger",timber,whirl,chakram])importantSkills.add(k);
 for(const k of [iceShards,snow,walrusPunch,kick,buddies])importantSkills.add(k);
 for(const k of [venomGale,plague,plagueWard])importantSkills.add(k);
 for(const k of [ball,remnant,vortex,overload])importantSkills.add(k);
 for(const k of [vsMissile,vsWave,vsSwap,vsShade])importantSkills.add(k);
 for(const k of [earth,edict,lightning,nihil,nova])importantSkills.add(k);
 for(const k of [lick,frog,rhapsody,...songs])importantSkills.add(k);
 for(const k of [torrent,xMark,ship,tidal])importantSkills.add(k);
 for(const k of [lift,fadeBolt,steal])importantSkills.add(k);
 for(const k of [wrShackle,windrun,gale,focus])importantSkills.add(k);
 importantSkills.add(assassinate);
 importantSkills.add(grenade);
 // Reusable targeted channeled disables (horizontal caster bar + target lock).
 const nightmare='bane_nightmare',grip='bane_fiends_grip',sleep='modifier_'+nightmare,
  invulnerable=sleep+'_invulnerable',gripped='modifier_'+grip,gripCopy=gripped+'_cast_illusion';
 importantSkills.add(nightmare);importantSkills.add(grip);
 const targetedChannels={
  [grip]:{label:'魔爪',color:'#e5a5ff'},
  pudge_dismember:{label:'肢解',color:'#ff5d73'},
  [ssShackles]:{label:'枷锁',color:'#ffcc78'}
 };
 const groupControl={modifier_faceless_void_chronosphere_freeze:'faceless_void_chronosphere',
  modifier_enigma_black_hole_pull:'enigma_black_hole'};
 const priority=(k,flags)=>Object.keys(categories).indexOf(category(k,flags));
 const generic=rank=>Object.values(categories)[rank]||'状态效果';
 function category(k,flags=0){
  if(k==='modifier_marci_unleash')return 'buff';
  if(k==='modifier_legion_commander_press_the_attack'||k==='modifier_clinkz_wind_walk'||k==='modifier_mars_bulwark_active'||
     k==='modifier_kez_falcon_rush'||k==='modifier_kez_ravens_veil_buff')return 'buff';
  if(k==='modifier_kez_katana_shard_debuff')return 'stun';
  if(k==='modifier_'+vsMissile)return 'stun';
  if(k===rikiFade||k===sbRun||k===sbGuard||k===dkDragon)return 'buff';
  if(k===sbKnock)return 'stun';
  if(k==='modifier_'+smoke)return 'silence';
  if(k===liftMod)return 'control';
  if(k===forced||k===frozen)return 'control';
  if(statusClocks.has(k))return statusClocks.get(k)[2];
  if(timers.has(k))return timers.get(k)[2];
  if(k===invulnerable||k===gripCopy)return 'buff';
  if(k==='modifier_'+brewCyclone)return 'stun';
  if(k===chainsMod)return 'root';
  if(k===guardMod||k===juxtaMod||k==='modifier_'+edict||k===decrepify+'_aura')return 'buff';
  if(k==='modifier_'+trueForm)return 'buff';
  if(k==='modifier_'+roar)return 'stun';
  if(k!=='modifier_stunned'&&clockMarks.has(k))return clockMarks.get(k)[2];
  if(k===morphManager||k==='modifier_'+strShift||k==='modifier_'+agiShift)return 'buff';
  if(k===tbAura||k===tbForm)return 'buff';
  if(k==='modifier_'+fan)return 'silence';
  if(k===blurred||k==='modifier_'+totem||k==='modifier_'+surge||k==='modifier_'+shell)return 'buff';
  if(k===windrunMod||k===focusMod)return 'buff';
  if(k==='modifier_'+counter)return 'buff';
  if(k===lassoState)return 'stun';
  if(k===golemState||k===dirgeState||k===bunkerState||k===tideKrakenBoost)return 'buff';
  if(k===tideRavageMod)return 'stun';
  if(k===biteState)return 'silence';
  if(k===ssChicken||k===ssChickenSpeed)return 'buff';
  if(k==='modifier_'+ssHex||k==='modifier_'+ssShackles)return 'stun';
  if(k===ssFriend)return 'other';
  if(rmBadges.has(k))return k==='modifier_'+rmBox+'_buff'||k==='modifier_ringmaster_unicycle_movement'?'buff':'stun';
  if(k===nightSilence||k===silKinds[1]||k===silKinds[2]||k===esKinds[1])return 'silence';
  if(k==='modifier_'+sdDisrupt)return 'stun';
  if(k==='modifier_shadow_demon_cleanse')return 'buff';
  if(k===nightAura||nightVoidSlow(k))return 'other';
  if(k===wolfForm||k===nightBuff)return 'buff';
  if(k===ghostWalk||k===shukuchiState||k===trollBuff||k===gazeSelf||k===stampState||k===cartState||k===mountState)return 'buff';
  if(k===stone||k===esKinds[2]||k==='modifier_'+walrusPunch+'_air_time'||k==='modifier_'+kick+'_air_time')return 'stun';
  if(Object.hasOwn(groupControl,k))return 'control';
  // Hexes also set the silence bit. The full effect is a hex.
  if(k==='modifier_sheepstick_debuff'||k==='modifier_lion_voodoo'||k==='modifier_eul_cyclone'||k==='modifier_wind_waker')return 'stun';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(/_counter$|_cast_illusion$|_precastroot$|^modifier_(pangolier_swashbuckle_stunned|item_basher_cd|axe_berserkers_call_armor|lone_druid_spirit_bear_entangle|drow_ranger_wave_of_silence_buff|pudge_dismember_pull|pudge_meat_hook_followthrough|pudge_meat_hook_reveal)$/.test(k))return 'other';
  if(/stun|bashed|shackle|berserkers_call|freeze|hexed|sheepstick|cyclone|duel$|fiends_grip|dismember|tornado$|ravage$|nightmare$|sleep$|taunt|fear$|vortex_pull|sprout_trap|knockback|lion_impale$|pudge_meat_hook$/.test(k))return 'stun';
  if(/_silence($|_)|disarm|orchid_malevolence|bloodthorn_debuff|doom_bringer_doom$/.test(k))return 'silence';
  if(/root|ensnare|overgrowth|frostbite|entangle/.test(k))return 'root';
  if(/black_king_bar_immune|mask_of_madness_berserk|satanic_unholy|blade_mail_reflect|lotus_orb_active|shallow_grave|borrowed_time|false_promise|enrage$|guardian_angel|_rage$|blade_fury|lion_mana_drain_immunity$|lion_finger_punch$/.test(k))return 'buff';
  return 'other';
 }
 function defaults(){
  return {layers:{areas:true,flights:true,items:true,states:true,attacks:false,lanes:true,neutrals:true},global:true,skill:true,item:true,state:true,
   globalMode:'default',skillMode:'default',itemMode:'default',stateMode:'default',overrides:{},categories:{}};
 }
 const storageKey='replay.map.v1';
 function preferences(){
  const p=defaults();
  try{
   const saved=JSON.parse(localStorage.getItem(storageKey));
   if(!saved)return p;
   for(const key of Object.keys(groupKeys)){
    if(typeof saved[key]==='boolean')p[key]=saved[key];
    if(['default','all','none','ultimate'].includes(saved[key+'Mode']))p[key+'Mode']=saved[key+'Mode'];
   }
   for(const key of Object.keys(p.layers))if(typeof saved.layers?.[key]==='boolean')p.layers[key]=saved.layers[key];
   for(const key of Object.keys(categories))if(typeof saved.categories?.[key]==='boolean')p.categories[key]=saved.categories[key];
   for(const [key,value] of Object.entries(saved.overrides||{}))
    if(/^(global|item|skill|state):[a-z0-9_]{1,96}$/.test(key)&&typeof value==='boolean')p.overrides[key]=value;
  }catch{ /* Private storage may be unavailable. Keep session preferences. */ }
  return p;
 }
 function save(p){
  try{localStorage.setItem(storageKey,JSON.stringify(p));return true}catch{return false}
 }
 function select(p,g,mode){
  p[g]=true;p[g+'Mode']=mode;
  for(const k of Object.keys(p.overrides))if(k.startsWith(g+':'))delete p.overrides[k];
  if(g==='state')p.categories={};
 }
 function chosen(p,g,k,flags){
  const override=p.overrides[g+':'+k];
  if(typeof override==='boolean')return override;
  if(g==='state'&&Object.hasOwn(p.categories,category(k,flags)))return p.categories[category(k,flags)];
  const mode=p[g+'Mode'];
  if(mode==='none'||mode==='all')return mode==='all';
  if(g==='global')return true;
  if(g==='item')return recommendedItems.has(k);
  if(g==='state'&&plagueMods.includes(k))return true;
  if(g==='state'&&definition(owner(k))?.recommendedStates?.has(k))return true;
  if(g==='state'&&(k===pyreBurn||k===iceSlow))return true;
  if(g==='state')return k===wet||k===grenadeSlow||k===tbSlow||k==='modifier_kez_ravens_veil_blind'||clockMarks.has(k)||k===dzGraveMod||k===silKinds[0]||k===esKinds[0]||k===oilState||k===spearState||k===swarmState||k===stampState||k===cartState||k===mountState||ssDetailed.has(k)||sdBadges.has(k)||rmBadges.has(k)||k===coldSnap||k===maledictMod||category(k,flags)!=='other';
  if(mode==='ultimate')return isLapse(k)||BattleCatalog.ultimates.has(k);
  if(g==='skill'&&flags===true)return true; // a visible stolen cast, never the held spell
  if(k===silGlaives||k==='silencer_brain_drain')return false;
  return k===maledict||undyingSkills.has(k)||importantSkills.has(k)||definition(owner(k))?.skills?.includes(k)||BattleCatalog.recommended.has(k);
 }
 function allowed(p,g,k,flags){return p[g]&&chosen(p,g,k,flags)}
 function visible(mask,side){
  if(side==='all')return true;
  const both=side==='rad'?5:10;
  return Number.isInteger(mask)&&(mask&both)===both;
 }
 function last(list,time,stride=2){
  let lo=0,hi=Math.floor(list.length/stride);
  while(lo<hi){const m=(lo+hi)>>>1;if(list[m*stride]<=time)lo=m+1;else hi=m}
  return (lo-1)*stride;
 }
 function decode(raw){
  if(!Array.isArray(raw)||raw.length%3!==0)return null;
  const result=new Int32Array(raw.length/3*4);
  let t=0,x=0,y=0;
  for(let i=0,j=0;i<raw.length;i+=3,j+=4){
   const dt=raw[i];
   if(!Number.isInteger(dt)||!Number.isInteger(raw[i+1])||!Number.isInteger(raw[i+2]))return null;
   result[j]=t+=dt<0?-dt-1:dt;
   result[j+1]=x+=raw[i+1];result[j+2]=y+=raw[i+2];
   result[j+3]=+(dt<0);
   if(x<0||x>32768||y<0||y>32768||t>86401000)return null;
  }
  return result;
 }
 function sample(path,time){
  if(!path)return null;
  const i=last(path,time,4);
  if(i<0)return null;
  let x=path[i+1],y=path[i+2];
  if(i+4<path.length&&!path[i+7]&&path[i+4]>path[i]){
   const f=(time-path[i])/(path[i+4]-path[i]);
   x+=(path[i+5]-x)*f;y+=(path[i+6]-y)*f;
  }
  return [x,y];
 }
 // Only lane creeps and wild neutral units are public in every view. Their
 // tracks never participate in hero visibility or spell attribution.
 function creepIndex(raw,duration){
  const fail=()=>{throw Error('兵线或野怪数据损坏，请重新解析')};
  if(raw.version!==1||!Array.isArray(raw.names)||!Array.isArray(raw.tracks)||raw.names.length>1024||
     raw.names.some(k=>!validKey(k))||raw.tracks.length>50000||!finite(duration))fail();
  const bins=new Map(),ends=new Map(),span=15000,limit=Math.round(duration*1000)+1;
  let samples=0,refs=0;
  for(const r of raw.tracks){
   if(!Array.isArray(r)||r.length<9||(r.length-5)%4||(samples+=(r.length-5)/4)>1200000||
      !r.every(Number.isSafeInteger))fail();
   const [handle,index,kind,team,end,from]=r;
   if(handle<=0||handle>=16777215||index<0||index>=raw.names.length||kind<0||kind>7||
      (kind<4?team!==2&&team!==3:team!==4)||from<0||from>=end||end>limit||end>86400001||
      from<(ends.get(handle)??0))fail();
   ends.set(handle,end);
   const path=new Int32Array(r.length-5);
   let t=0,x=0,y=0;
   for(let i=5;i<r.length;i+=4){
    const dt=r[i],hp=r[i+3];
    t+=Math.abs(dt);x+=r[i+1];y+=r[i+2];
    if(t>=end||i>5&&dt===0||x<=0||x>=32768||y<=0||y>=32768||hp<1||hp>100)fail();
    path[i-5]=t;path[i-4]=x;path[i-3]=y;path[i-2]=dt<0?-hp:hp;
   }
   const unit={handle,key:raw.names[index],kind,team,from,end,path};
   for(let i=Math.floor(from/span);i<=Math.floor((end-1)/span);i++){
    if(++refs>250000)fail();
    if(!bins.has(i))bins.set(i,[]);
    bins.get(i).push(unit);
   }
  }
  return (t,layers,flights,connection)=>{
   const result=[];
   for(const u of bins.get(Math.floor(t/span))||[]){
    // A connection names a particular lifetime of a creep, just like a
    // projectile does. Do not reacquire it after conversion or respawn.
    if(connection&&(connection[3]!==u.handle||connection[0]<u.from))continue;
    if(t<u.from||t>=u.end||!(u.kind<4?layers.lanes:layers.neutrals))continue;
    const {handle,key,kind,team,path}=u,i=last(path,t,4);
    let x=path[i+1],y=path[i+2];
    // Health changes are steps. A negative next health marks a jump.
    if(i+4<path.length&&path[i+7]>0){
     const f=(t-path[i])/(path[i+4]-path[i]);
     x+=(path[i+5]-x)*f;y+=(path[i+6]-y)*f;
    }
    // Only a visible projectile with the full handle can mark a target.
    // A later lifetime of the same handle must never inherit its ring.
    const targeted=flights?.some(f=>f.targetHandle===handle&&f.from>=u.from)??false;
    result.push({handle,key,kind,team,x,y,hp:Math.abs(path[i+3]),targeted});
   }
   return result;
  };
 }
 // Small immutable time buckets avoid replaying all casts after a drag.
 // Cap fan-out for long-lived wards and reject invalid interval endpoints.
 class Intervals{
  constructor(){this.bySecond=new Map();this.long=[]}
  add(kind,row,from,end,extra){
   if(!Number.isSafeInteger(from)||!Number.isSafeInteger(end)||end<=from||from<0||end>86500000)return;
   const event={kind,row,from,end,extra};
   if(end-from>16000){this.long.push(event);return}
   for(let i=Math.floor(from/1000);i<=Math.floor((end-1)/1000);i++){
    if(!this.bySecond.has(i))this.bySecond.set(i,[]);
    this.bySecond.get(i).push(event);
   }
  }
  // A low-frequency device may skip an entire short channel. Present the
  // original start frame once. Never shift the interval's actual end.
  missed(from,to,permitted){
   if(to<=from||to-from>1000)return null;
   let selected=null;
   for(let i=Math.floor(from/1000);i<=Math.floor(to/1000);i++){
    for(const e of this.bySecond.get(i)||[])if(e.kind==='channels'&&e.from>from&&e.end<=to&&
        (selected===null||e.from<selected)&&permitted(e.row))selected=e.from;
   }
   return selected;
  }
  at(time){
   const live=e=>e.from<=time&&time<e.end;
   return (this.bySecond.get(Math.floor(time/1000))||[]).filter(live).concat(this.long.filter(live));
  }
 }
 // Mirror the library's limits for files served by a desktop player.
 // A damaged reference must not silently select another ability or cast.
 function validate(raw,players,duration){
  const fail=(field,i)=>{throw Error('战斗数据 '+field+(i==null?'':' 第 '+(i+1)+' 条')+' 损坏，请重新解析')};
  const widths={casts:[16,25],actions:[9,9],innates:[9,9],regions:[16,27],flights:[17,22],moves:[9,12],channels:[7,12],
   hits:[8,14],links:[9,14],globals:[6,8],shields:[8,8],connections:[10,10],heroMarks:[4,4],swaps:[8,8]};
  for(const field of ['names','paths','life',...Object.keys(widths)]){
   if(['actions','shields','innates','connections','heroMarks','swaps'].includes(field)&&raw[field]===undefined)continue;
   if(!Array.isArray(raw[field]))fail(field);
  }
  if(raw.names.length>16384||raw.names.some(k=>!validKey(k)))fail('names');
  if(raw.paths.length!==players||raw.life.length!==players)fail('paths');
  const ref=(id,rows)=>Number.isInteger(id)&&id>=0&&id<rows.length;
  const stamp=t=>Number.isInteger(t)&&t>=0&&t<=86500000;
  let count=0,points=0;
  function track(a,stride){
   if(!Array.isArray(a)||a.length%stride||(points+=a.length/stride)>2600000)return false;
   if(stride===3)return true; // Coordinate deltas are checked by decode().
   for(let j=0;j<a.length;j+=stride){
    if(!stamp(a[j])||j&&a[j]<a[j-stride])return false;
    if(stride===2?(a[j+1]!==0&&a[j+1]!==1):
      !(a[j+1]>=0&&a[j+1]<=32768&&a[j+2]>=0&&a[j+2]<=32768&&finite(a[j+3])))return false;
   }
   return true;
  }
  for(let i=0;i<players;i++){
   if(!track(raw.life[i],2))fail('life',i);
   if(!track(raw.paths[i],3))fail('paths',i);
  }
  for(const [field,[min,max]] of Object.entries(widths)){
   const rows=raw[field]||[];
   if((count+=rows.length)>350000)fail(field);
   for(let i=0;i<rows.length;i++){
    const r=rows[i];
    if(!Array.isArray(r)||r.length<min||r.length>max||!stamp(r[0]))fail(field,i);
    if(field==='heroMarks'){
     if(!r.every(Number.isInteger)||!stamp(r[1])||r[1]<=r[0]||!ref(r[2],raw.life)||![0,1].includes(r[3]))fail(field,i);
    }else if(field==='swaps'){
     const c=raw.casts[r[2]];
     if(!stamp(r[1])||r[1]<=r[0]||!ref(r[3],raw.life)||c?.[2]!==r[3]||
        raw.names[c?.[1]]!==swap||r[0]<c[0]||r[1]-r[0]>1500||
        !r.slice(4).every(x=>finite(x)&&x>0&&x<32768)||r[4]===r[6]&&r[5]===r[7])fail(field,i);
    }else if(field==='innates'){
     if(!r.every(x=>x===(x|0))||!stamp(r[1])||r[1]<=r[0]||!ref(r[2],raw.life)||
        r[3]<=0||r[3]>=16777215||r[4]<=0||r[4]>=16777215||
        !ref(r[5],raw.names)||!ref(r[6],raw.names)||r[7]<0)fail(field,i);
    }else if(field==='actions'){
     if(!r.every(Number.isInteger)||!ref(r[1],raw.names)||!ref(r[2],raw.life)||
        r[5]<0||r[5]>3||(r[6]!==-1&&!ref(r[6],raw.life)))fail(field,i);
    }else if(field==='casts'||field==='hits'){
     if(!ref(r[1],raw.names))fail(field,i);
     if(field==='hits'&&r[13]!=null&&r[13]!==-1&&!ref(r[13],raw.casts))fail(field,i);
    }else if(field==='connections'){
     const c=raw.casts[r[2]],k=raw.names[c?.[1]];
     if(!r.every(x=>x===(x|0))||!stamp(r[1])||r[0]>=r[1]||!ref(r[2],raw.casts)||r[0]<c[0]||
        !ref(c[2],raw.life)||r[3]<=0||r[3]>=16777215||r[3]===c[5]||r[4]===c[2]||
        r[4]!==-1&&!ref(r[4],raw.life)||r[5]<0||r[7]<c[8]||r[7]>500000||r[8]<0||r[9]<0||r[9]>1||
        (k==='huskar_life_break'?r[5]<=0||r[6]!==0||!r[8]:
         k==='lion_mana_drain'||k==='pudge_meat_hook'?r[6]<=0||r[8]!==0:
         r[5]<=0||r[6]<=0||k!=='spirit_breaker_charge_of_darkness'&&k!=='wisp_tether'&&k!==trollTrance&&k!==mount||(k===trollTrance||k===mount)&&r[8]!==0||k===mount&&(r[4]<0||r[5]!==r[6])))
      fail(field,i);
    }else if(field==='regions'||field==='channels'||field==='moves'){
     if(!ref(r[2],raw.casts)||!stamp(r[1]))fail(field,i);
     // A generic Spring channel may serialize outcome 0 and no proof clock.
     // A recorded outcome still needs a valid timestamp at or after the observed end.
     if(field==='channels'&&raw.names[raw.casts[r[2]]?.[1]]===spring&&r[9]!=null&&
        (![0,1,2,3].includes(r[9])||r[1]<=r[0]||r[10]!=null&&(!stamp(r[10])||r[9]!==0&&r[10]<r[1])))fail(field,i);
     if(field==='regions'&&r.length===27&&(raw.names[r[25]]!=='dota_item_rune'||
        !Number.isInteger(r[26])||r[26]< -1||r[26]>255))fail(field,i);
     if(field==='regions'&&(!track(r[11],4)||!track(r[12],4)||(r[9]&32768||r.length>25)&&!ref(r[25],raw.names)))fail(field,i);
    }else if(field==='flights'){
     if(!stamp(r[1])||![0,1,2].includes(r[5])||(r[5]!==0&&!ref(r[2],raw.names))||
        (r[6]!==-1&&!ref(r[6],raw.casts))||(r[5]===2?r.length<18:!track(r[13],3)))fail(field,i);
    }else if(field==='links'&&!ref(r[2],raw.names))fail(field,i);
   }
  }
  if(raw.baneStates!==undefined){
   const rows=raw.baneStates,field='baneStates',handle=h=>h>0&&h<16777215;
   if(!Array.isArray(rows)||(count+=rows.length)>350000)fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==14||!r.slice(0,13).every(Number.isSafeInteger))fail(field,i);
    const [from,end,id,kind,target,unit,source,button,serial,normal,dx,dy,old,path]=r,c=raw.casts[id];
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||!ref(id,raw.casts)||from<c[0]||
       !ref(c[2],raw.life)||kind<0||kind>3||raw.names[c[1]]!==(kind<2?nightmare:grip)||
       target!==-1&&!ref(target,raw.life)||![unit,source,button].every(handle)||serial<0||normal<=0||normal>86500000||
       (kind===3?c[5]===source||c[6]===button||!((c[10]&2)):c[5]!==source||c[6]!==button)||
       Math.abs(dx)>32768||Math.abs(dy)>32768||old<0||old>=16777215||old===unit||kind!==0&&(dx||dy||old)||
       !track(path,7)||path[0]!==from)fail(field,i);
    for(let n=0;n<path.length;n+=7)
     if(path[n]>=end||!path.slice(n+1,n+7).every(Number.isSafeInteger)||
       [path[n+1],path[n+2],path[n+4],path[n+5]].some(v=>v<=0||v>=32768)||
       path[n+3]<0||path[n+3]>15||path[n+6]<0||path[n+6]>15)fail(field,i);
   }
  }
  for(const field of ['replicas','phases']){
   const rows=raw[field],copies=field==='replicas',width=copies?10:13;
   if(rows===undefined)continue;
   if(!Array.isArray(rows)||(count+=rows.length)>350000)fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==(copies?11:13)||!r.slice(0,width).every(Number.isSafeInteger)||
       !stamp(r[0])||!stamp(r[1])||r[1]<=r[0]||r[1]>Math.round(duration*1000)+1||!ref(r[2],raw.life))fail(field,i);
    if(copies){
     if(!ref(r[3],raw.life)||r[5]<=0||r[5]>=16777215||r[6]<=0||r[7]!==-1&&!ref(r[7],raw.names)||
        !track(r[10],4)||r[10][0]!==r[0])fail(field,i);
     const a=r[10];
     for(let n=0;n<a.length;n+=4)if(a[n]>=r[1]||n&&a[n]<=a[n-4]||
       !Number.isInteger(a[n+3])||a[n+3]<0||a[n+3]>3231)fail(field,i);
    }else if(!ref(r[3],raw.names)||r[4]<=0||r[4]>=16777215||r[5]!==-1&&!ref(r[5],raw.life)||
       r.slice(6,10).some(v=>v<0||v>32768)||r[10]<0||r[10]>15)fail(field,i);
   }
  }
  if(raw.remnants!==undefined){
   const rows=raw.remnants,field='remnants';
   if(!Array.isArray(rows)||(count+=rows.length)>350000)fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==9||!r.slice(0,8).every(Number.isSafeInteger)||!stamp(r[0])||
       !stamp(r[1])||r[1]<=r[0]||r[1]>Math.round(duration*1000)+1||!ref(r[2],raw.life)||
       r[3]<=0||r[3]>=16777215||r[4]<=0||r[5]<=0||r[6]<0||r[6]>2||r[7]<0||r[7]>1||
       !track(r[8],4)||r[8][0]!==r[0])fail(field,i);
    const a=r[8];
    for(let n=0;n<a.length;n+=4)if(a[n]>=r[1]||n&&a[n]<=a[n-4]||!Number.isInteger(a[n+3])||a[n+3]<0||a[n+3]>15)fail(field,i);
   }
  }
  if(raw.sunders!==undefined){
   const field='sunders',rows=raw[field];
   if(!Array.isArray(rows)||(count+=rows.length)>350000)fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==14||!r.every(x=>Number.isSafeInteger(x)&&x>=0))fail(field,i);
    const c=raw.casts[r[1]];
    if(!stamp(r[0])||!c||raw.names[c[1]]!==tbSunder||r[0]<c[0]||!ref(c[2],raw.life)||
       !r[2]||r[2]>=16777215||c[7]&&r[2]!==c[7]||!!r[3]!==!!(c[10]&128)||
       !r[3]&&!ref(c[3],raw.life)||r[4]>15||r[5]>15)fail(field,i);
   }
  }
  if(raw.seerUnits!==undefined){
   const field='seerUnits',rows=raw[field];
   if(!Array.isArray(rows)||(count+=rows.length)>350000)fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==11||!r.slice(0,10).every(Number.isSafeInteger)||
       !stamp(r[0])||!stamp(r[1])||r[1]<=r[0]||r[2]<0||r[2]>6||!ref(r[3],raw.life)||
       (r[2]===4?r[0]:r[1])>Math.round(duration*1000)+1||
       !(r[4]===-1&&(r[2]===0||r[2]===4)||ref(r[4],raw.life))||
       !r.slice(5,8).every(h=>h>0&&h<16777215)||r[8]<=0||r[9]<0||r[9]>=16777215||
       r[2]===4&&(r[9]<1||r[9]>1000)||!track(r[10],4)||!r[10].length)fail(field,i);
    for(let j=0;j<r[10].length;j+=4)if(r[10][j]<r[0]||r[10][j]>r[1]||
        !Number.isInteger(r[10][j+3])||r[10][j+3]<0||r[10][j+3]>15)fail(field,i);
   }
  }
  for(const [field,width,ability] of [['fadeBolts',12,fadeBolt],['spellSteals',6,steal]]){
   const rows=raw[field];
   if(rows===undefined)continue;
   if(!Array.isArray(rows)||(count+=rows.length)>350000)fail(field);
   const handle=h=>h>0&&h<16777215;
   for(let i=0;i<rows.length;i++){
    const r=rows[i];
    if(!Array.isArray(r)||r.length!==width||!r.every(x=>x===(x|0))||!stamp(r[0])||!ref(r[1],raw.casts))fail(field,i);
    const c=raw.casts[r[1]];
    if(raw.names[c[1]]!==ability||r[0]<c[0]||!handle(r[3]))fail(field,i);
    if(ability===steal){
     if(!ref(r[2],raw.names)||r[4]<=0||r[5]<=0)fail(field,i);
    }else if(!handle(r[2])||r[2]===r[3]||r.slice(4,6).some(j=>j!==-1&&!ref(j,raw.life))||
     r.slice(6,10).some(x=>x<=0||x>=32768)||r.slice(10).some(m=>m<0||m>15))fail(field,i);
   }
  }
  if(raw.windTargets!==undefined){
   const rows=raw.windTargets,field='windTargets',handle=h=>h>0&&h<16777215;
   if(!Array.isArray(rows)||(count+=rows.length)>350000)fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==11||!r.slice(0,10).every(Number.isSafeInteger))fail(field,i);
    const [from,end,id,type,a,j,first,b,k,second,path]=r,c=raw.casts[id];
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||!ref(id,raw.casts)||from<c[0]||
       !ref(c[2],raw.life)||type<0||type>2||raw.names[c[1]]!==(type===2?focus:wrShackle)||
       !handle(a)||first<=0||j!==-1&&!ref(j,raw.life)||k!==-1&&!ref(k,raw.life)||
       (type===0?b!==0||k!==-1:!handle(b)||a===b)||(type===1?second<=0:second!==0)||
       (type===2?c[2]!==j||c[5]!==a||c[7]!==b||c[3]!==k:c[7]!==a||c[3]!==j)||
       !track(path,7)||path[0]!==from)fail(field,i);
    for(let n=0;n<path.length;n+=7)
     if(path[n]>=end||!path.slice(n+1,n+7).every(Number.isSafeInteger)||
       [path[n+1],path[n+2],path[n+4],path[n+5]].some(v=>v<=0||v>=32768)||
       path[n+3]<0||path[n+3]>15||path[n+6]<0||path[n+6]>15)fail(field,i);
   }
  }
  if(raw.deathTombs!==undefined){
   if(!Array.isArray(raw.deathTombs)||(count+=raw.deathTombs.length)>350000)fail('deathTombs');
   const point=(x,y)=>x>0&&x<32768&&y>0&&y<32768;
   for(const [i,r] of raw.deathTombs.entries()){
    if(!Array.isArray(r)||r.length!==11||!r.slice(0,10).every(Number.isInteger)||!stamp(r[0])||!stamp(r[1])||
       r[1]<=r[0]||r[1]>Math.round(duration*1000)+1||r[2]<=0||!ref(r[3],raw.life)||r[4]<=0||r[4]>=16777215||
       !point(r[5],r[6])||r[7]<=0||r[7]>86500000||r[8]<0||r[8]>15||r[9]<=0||!track(r[10],4))fail('deathTombs',i);
    const a=r[10];
    for(let j=0;j<a.length;j+=4)if(a[j]<r[0]||a[j]>=r[1]||!a.slice(j+1,j+4).every(Number.isInteger)||
       !point(a[j+1],a[j+2])||a[j+3]<0||a[j+3]>15)fail('deathTombs',i);
   }
  }
  if(raw.ioTethers!==undefined){
   if(!Array.isArray(raw.ioTethers)||(count+=raw.ioTethers.length)>350000)fail('ioTethers');
   const confirmed=new Map((raw.connections||[]).filter(r=>raw.names[raw.casts[r[2]]?.[1]]===ioTether)
    .map(r=>[r.slice(0,4).join(':'),r])),seen=new Set();
   for(const [i,r] of raw.ioTethers.entries()){
    if(!Array.isArray(r)||r.length!==7||!r.slice(0,5).every(Number.isInteger))fail('ioTethers',i);
    const id=r.slice(0,4).join(':'),row=confirmed.get(id);
    if(!row||seen.has(id)||r[4]<0||r[4]>2||!Array.isArray(r[5])||r[5].length%2||
       !track(r[6],4)||row[4]!==-1&&r[6].length||!r[5].length&&!r[6].length)fail('ioTethers',i);
    seen.add(id);
    for(let j=0,end=r[0];j<r[5].length;j+=2){
     const a=r[5][j],b=r[5][j+1];
     if(!stamp(a)||!stamp(b)||a<end||b<=a||b>r[1])fail('ioTethers',i);
     end=b;
    }
    for(let j=0;j<r[6].length;j+=4)if(r[6][j]<r[0]||r[6][j]>=r[1]||
      !r[6].slice(j+1,j+4).every(Number.isInteger)||r[6][j+1]<=0||r[6][j+1]>=32768||
      r[6][j+2]<=0||r[6][j+2]>=32768||r[6][j+3]<0||r[6][j+3]>15)fail('ioTethers',i);
   }
  }

  for(const field of ['brewSpirits','brewPulls'])if(raw[field]!==undefined){
   const rows=raw[field],pull=field==='brewPulls',seen=new Set();
   if(!Array.isArray(rows)||(count+=rows.length)>350000)fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==(pull?12:6)||!r.slice(0,-1).every(Number.isInteger))fail(field,i);
    const [from,end,id,a,b]=r,c=raw.casts[id],path=r.at(-1),stride=pull?7:2;
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||!ref(id,raw.casts)||from<c[0]||
       raw.names[c[1]]!==(pull?brewPull:brewSplit)||!Array.isArray(path)||path[0]!==from||path.length%stride||
       (points+=path.length/stride)>2600000||!path.every(Number.isSafeInteger))fail(field,i);
    const token=pull?id:id+':'+a;
    if(seen.has(token))fail(field,i);
    seen.add(token);
    if(pull){
     if(c[2]!==-1||from!==c[0]||a<=0||b<=0||a===b||r[5]<0||r[5]>1||r[10]<0||r[10]>15||
       r.slice(6,10).some(v=>v<0||v>=32768)||!r[6]!==!r[7]||!r[8]!==!r[9])fail(field,i);
    }else if(!ref(c[2],raw.life)||a<=0||a>=16777215||b<0||b>3)fail(field,i);
    for(let n=0;n<path.length;n+=stride){
     if(n&&path[n]<=path[n-stride]||path[n]>=end)fail(field,i);
     if(pull){
      for(const j of [n+1,n+4])if(path[j]<=0||path[j]>=32768||path[j+1]<=0||path[j+1]>=32768||
          path[j+2]<0||path[j+2]>15)fail(field,i);
     }else if(path[n+1]<=0||path[n+1]>100)fail(field,i);
    }
   }
  }
  if(raw.spiritBears!==undefined){
   const field='spiritBears',rows=raw[field],ends=new Map();
   if(!Array.isArray(rows)||(count+=rows.length)>350000)fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==6||!r.slice(0,4).every(Number.isSafeInteger))fail(field,i);
    const [from,end,owner,handle,path,hp]=r;
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||!ref(owner,raw.life)||
       from<ends.get(owner)||handle<=0||handle>=16777215||!track(path,4)||!Array.isArray(hp)||
       !hp.length||hp.length%2||(points+=hp.length/2)>2600000)fail(field,i);
    ends.set(owner,end);
    for(let j=0;j<path.length;j+=4)if((j?path[j]<=path[j-4]:path[j]!==from)||path[j]>=end||
      !path.slice(j+1,j+4).every(Number.isInteger)||path[j+1]<=0||path[j+1]>=32768||
      path[j+2]<=0||path[j+2]>=32768||path[j+3]<0||path[j+3]>15)fail(field,i);
    for(let j=0;j<hp.length;j+=2)if(!stamp(hp[j])||(j?hp[j]<=hp[j-2]:hp[j]!==from)||hp[j]>=end||
      !Number.isInteger(hp[j+1])||hp[j+1]<1||hp[j+1]>100)fail(field,i);
   }
  }
  if(raw.dazzleProjection!==undefined){
   const field='dazzleProjection',rows=raw[field];
   if(!Array.isArray(rows)||(count+=rows.length)>350000)fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==8||!r.slice(0,7).every(Number.isSafeInteger))fail(field,i);
    const [from,end,actor,body,soul,phase,normal,path]=r;
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||!ref(actor,raw.life)||
       body<=0||body>=16777215||soul<=0||soul>=16777215||body===soul||phase<0||phase>2||
       normal<=0||normal>86500000||!track(path,7)||!path.length||path[0]!==from)fail(field,i);
    for(let j=0;j<path.length;j+=7)
     if(path[j]>=end||!path.slice(j+1,j+7).every(Number.isSafeInteger)||
       [path[j+1],path[j+2],path[j+4],path[j+5]].some(n=>n<=0||n>=32768)||
       path[j+3]<0||path[j+3]>15||path[j+6]<0||path[j+6]>15)fail(field,i);
   }
  }
  if(raw.plagueWards!==undefined){
   const field='plagueWards',rows=raw[field];
   if(!Array.isArray(rows)||(count+=rows.length)>350000)fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==11||!r.slice(0,10).every(Number.isSafeInteger))fail(field,i);
    const [from,end,id,actor,handle,x,y,normal,mask,trigger,path]=r,c=raw.casts[id];
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||!ref(actor,raw.life)||
       handle<=0||handle>=16777215||x<=0||x>=32768||y<=0||y>=32768||normal< -1||normal>86500000||
       mask<0||mask>15||trigger<0||trigger>=16777215||!track(path,4)||
       (id===-1?trigger!==0:!ref(id,raw.casts)||c[2]!==actor||raw.names[c[1]]!==venomGale||!(c[10]&4)||c[0]>from))
     fail(field,i);
    for(let j=0;j<path.length;j+=4)if(path[j]<from||path[j]>=end||!path.slice(j+1,j+4).every(Number.isInteger)||
       path[j+1]<=0||path[j+1]>=32768||path[j+2]<=0||path[j+2]>=32768||path[j+3]<0||path[j+3]>15)fail(field,i);
   }
  }
  for(const [field,maxKind] of [['silencerStates',3],['brewStates',2],['venomancerStates',3]])if(raw[field]!==undefined){
   const rows=raw[field],venom=field==='venomancerStates';
   if(!Array.isArray(rows)||(count+=rows.length)>350000)fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==(venom?13:12)||!r.slice(0,11).every(Number.isSafeInteger))fail(field,i);
    const [from,end,kind,target,actor,handle,serial,normal,tm,sm,copy,samples,ability]=r;
    if(venom&&(!Number.isInteger(ability)||ability<=0||ability>=16777215))fail(field,i);
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||kind<0||kind>maxKind||
       !ref(target,raw.life)&&!(venom&&copy===1&&kind<3&&target===-1)||!ref(actor,raw.life)||target===actor||handle<=0||handle>=16777215||serial<0||
       normal< -1||normal>86500000||tm<0||tm>15||sm<0||sm>15||(copy!==0&&copy!==1)||
       !track(samples,4)||Boolean(samples.length)!==Boolean(copy))fail(field,i);
    for(let j=0;j<samples.length;j+=4)
     if(samples[j]<from||samples[j]>=end||!samples.slice(j+1,j+4).every(Number.isInteger)||
        samples[j+1]<=0||samples[j+1]>=32768||samples[j+2]<=0||samples[j+2]>=32768||samples[j+3]<0||samples[j+3]>15)
      fail(field,i);
   }
  }
  if(raw.tideAnchors!==undefined){
   if(!Array.isArray(raw.tideAnchors)||(count+=raw.tideAnchors.length)>350000)fail('tideAnchors');
   const point=(x,y)=>x>0&&x<32768&&y>0&&y<32768,limit=Math.round(duration*1000)+1;
   for(const [i,r] of raw.tideAnchors.entries()){
    if(!Array.isArray(r)||r.length!==12||!r.slice(0,11).every(Number.isInteger)||!stamp(r[0])||!stamp(r[1])||
       r[1]<=r[0]||r[1]>limit||(r[2]!==-1&&!ref(r[2],raw.casts))||!ref(r[3],raw.life)||!ref(r[4],raw.life)||
       r[3]===r[4]||r[5]<=0||r[5]>=16777215||!point(r[6],r[7])||r[8]<0||r[8]>86500000||
       r[9]<0||r[9]>15||r[10]<0||r[10]>15||!Array.isArray(r[11])||!r[11].length||r[11].length%5)
     fail('tideAnchors',i);
    const a=r[11];
    if((points+=a.length/5)>2600000)fail('tideAnchors',i);
    for(let j=0,prev=r[0]-1;j<a.length;j+=5){
     const t=a[j],px=a[j+1],py=a[j+2],m=a[j+3],hp=a[j+4];
     if(!a.slice(j,j+5).every(Number.isInteger)||t<=prev||t>=r[1]||(j===0&&t!==r[0])||
        !point(px,py)||m<0||m>15||hp<1||hp>16)fail('tideAnchors',i);
     prev=t;
    }
   }
  }
  for(const id of new Set(Object.keys(raw).map(k=>streamOwners.get(k)).filter(Boolean)))
   definition(id)?.validate?.(raw,players,duration,fail,track);
  if(raw.earthSpiritStates!==undefined){
   const field='earthSpiritStates',rows=raw[field],maxEnd=Math.round(duration*1000)+1;
   if(!Array.isArray(rows)||(count+=rows.length)>350000)fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==12||!r.slice(0,11).every(Number.isSafeInteger))fail(field,i);
    const [from,end,kind,target,actor,handle,serial,normal,tm,sm,flags,samples]=r;
    const stone=kind===2&&!!(flags&4);
    if(!stamp(from)||!stamp(end)||end<=from||end>maxEnd||kind<0||kind>3||
       !ref(actor,raw.life)||handle<=0||handle>=16777215||serial<0||
       normal<-1||normal>86500000||tm<0||tm>15||sm<0||sm>15||flags<0||flags>7||
       !track(samples,4)||Boolean(samples.length)!==stone)fail(field,i);
    if(stone){
     if(target!==-1||flags!==4)fail(field,i);
    }else{
     if(!ref(target,raw.life))fail(field,i);
     const ok=kind===0?(flags===0&&target!==actor||flags===2&&target===actor):
      kind===1||kind===3?(target!==actor&&(flags===0||flags===1)):
      kind===2?(flags===1&&target===actor||(flags===0||flags===2)&&target!==actor):false;
     if(!ok)fail(field,i);
    }
    for(let j=0;j<samples.length;j+=4)
     if(samples[j]<from||samples[j]>=end||!samples.slice(j+1,j+4).every(Number.isInteger)||
        samples[j+1]<=0||samples[j+1]>=32768||samples[j+2]<=0||samples[j+2]>=32768||samples[j+3]<0||samples[j+3]>15)
      fail(field,i);
   }
  }
  if(raw.earthSpiritFlows!==undefined){
   const field='earthSpiritFlows',rows=raw[field],maxEnd=Math.round(duration*1000)+1;
   const pt=(x,y)=>x>0&&x<32768&&y>0&&y<32768;
   if(!Array.isArray(rows)||(count+=rows.length)>350000)fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==15||!r.slice(0,14).every(Number.isSafeInteger))fail(field,i);
    const [from,end,cast,kind,actor,handle,prepEnd,stoneAt,outcome,mask,x0,y0,x1,y1,samples]=r;
    if(!stamp(from)||!stamp(end)||end<=from||end>maxEnd||!ref(cast,raw.casts)||kind<0||kind>2||
       !ref(actor,raw.life)||handle<=0||handle>=16777215||mask<0||mask>15||
       !track(samples,4)||!samples.length)fail(field,i);
    if(kind===0){
     if(prepEnd<from||prepEnd>end||(stoneAt!==-1&&(stoneAt<from||stoneAt>end))||
        outcome<0||outcome>4||!((x0===0&&y0===0)||pt(x0,y0))||
        (stoneAt<0?(x1!==0||y1!==0):!pt(x1,y1)))fail(field,i);
    }else{
     if(prepEnd!==0||stoneAt!==0||![0,1,4].includes(outcome)||!pt(x0,y0)||!pt(x1,y1))fail(field,i);
    }
    let prev=from-1;
    for(let j=0;j<samples.length;j+=4){
     if(samples[j]<=prev||samples[j]>end||!samples.slice(j+1,j+4).every(Number.isInteger)||
        !pt(samples[j+1],samples[j+2])||samples[j+3]<0||samples[j+3]>15)fail(field,i);
     prev=samples[j];
    }
   }
  }
 }
 function create(data,statuses,publicEvents,towers,invoked){
  const raw=data.battle, enhanced=raw?.version===1;
  if(raw!=null&&!enhanced)throw Error('战斗数据版本暂不支持，请更新播放器');
  if(enhanced)validate(raw,data.heroNames.length,data.duration);
  const b=enhanced?raw:null, hasMonkeyKing=Array.isArray(b?.heroMarks), frames=data.frames,index=new Intervals();
  const skills=new Map(),effects=new Map(),correspondence=new Map(),trackCache=new WeakMap();
  const p=preferences(), paths=b?.paths.map(decode);
  const creeps=data.creeps==null?null:creepIndex(data.creeps,data.duration);
  const unitsAt=(ms,flights)=>creeps?creeps(ms,p.layers,flights):[];
  if(enhanced&&paths.some(t=>!t))
   throw Error('英雄轨迹或存活时段损坏，请重新解析');
  const cfg=k=>Number.isInteger(k)?b?.names[k]:null;
  const castKey=c=>cfg(c?.[1]);
  const bearer=c=>/^npc_dota_lone_druid_bear[1-4]?$/.test(cfg(c[23]))?'熊灵':
    c[22]>=0&&c[22]===c[24]?'分身':'';
  const slot=j=>Number.isInteger(j)&&j>=0&&j<data.heroNames.length;
  const water=j=>slot(j)&&Replay.key(data.heroNames[j])==='morphling';
  const storm=j=>slot(j)&&Replay.key(data.heroNames[j])==='storm_spirit';
  // Per-cast provenance survives Rubick losing the skill or moving it
  // between slots. Never infer ownership from the ability's name alone.
  const stolen=c=>!!c&&data.heroNames[c[2]]==='rubick'&&(c[10]&33)===1&&
   c[5]>0&&c[5]<16777215&&c[6]>0&&c[6]<16777215;
  const monkey=c=>hasMonkeyKing&&!!c&&(data.heroNames[c[2]]==='monkey_king'||castKey(c)===spring&&water(c[2])||stolen(c));
  const stormCast=c=>storm(c?.[2])||stolen(c)&&(castKey(c)===ball||castKey(c)===remnant);
  const same=(j,side)=>slot(j)&&(data.teams?.[j]===(side==='rad'?2:3));
  const own=(j,side)=>side==='all'||(side==='rad'||side==='dire')&&same(j,side);
  const hiddenSwaps=b?.heroMarks?.some(r=>r[3]===1)?new Intervals():null;
  if(hiddenSwaps)for(const r of b.heroMarks)if(r[3]===1)hiddenSwaps.add('disguise',r,r[0],r[1]);
  // Blur's active spell outlasts concealment. Fog must work even when
  // the viewer has turned off every effect or hidden the status layer.
  const blurTimes=new Map();
  function hide(j,from,end){
   if(!slot(j)||end<=from)return;
   if(!blurTimes.has(j))blurTimes.set(j,new Intervals());
   blurTimes.get(j).add('hide',j,from,end);
   index.add('blur',j,from,end);
  }
  for(const r of b?.links||[])if(cfg(r[2])===blurred&&cfg(r[8])===blur&&r[1]===r[3]&&r[6]===r[7]&&r[6]>0)
   hide(r[1],r[0],r[9]<0?millis(data.duration)+1:r[9]);
  // Legacy files may only have combat log transitions for this indefinite status.
  if(!blurTimes.size&&data.heroNames.includes('phantom_assassin')){
   const starts=new Map();
   for(const e of data.events||[])if(e[5]===blurred&&e[3]===e[4]){
    const j=data.heroNames.indexOf(Replay.key(e[4]));
    if(e[2]==='modifier_add'&&!starts.has(j))starts.set(j,millis(e[1]));
    if(e[2]==='modifier_remove'&&starts.has(j)){hide(j,starts.get(j),millis(e[1]));starts.delete(j)}
   }
   for(const [j,start] of starts)hide(j,start,millis(data.duration)+1);
  }
  const rowAt=(j,t)=>frames[Replay.frameIndex(frames,t/1000)]?.[2]?.[j];
  const disguiseStart=(j,t,side)=>own(j,side)?null:
   blurTimes.get(j)?.at(t)[0]?.from??hiddenSwaps?.at(t).find(({row})=>row[2]===j)?.from??null;
  const sheltered=new Map(),inTomb=(j,t)=>sheltered.get(j)?.some(([a,b])=>a<=t&&t<b);
  const known=(j,t,side)=>own(j,side)||slot(j)&&!inTomb(j,t)&&Replay.visible(rowAt(j,t),side)===true&&
   disguiseStart(j,t,side)===null&&!ambiguous(j,t,side)&&!hiddenFade(j,t,side)&&!vanished(j,t);
  function knownDuring(j,from,to,side){
   if(own(j,side))return true;
   if(!known(j,from,side)||!known(j,to,side))return false;
   for(let n=Replay.frameIndex(frames,from/1000)+1,last=Replay.frameIndex(frames,to/1000);n<=last;n++)
    if(!known(j,millis(frames[n][1]),side))return false;
   return true;
  }
  function alive(j,t){
   const log=b?.life[j];
   if(Array.isArray(log)){
    const i=last(log,t);
    if(i>=0)return log[i+1]===1;
   }
   return rowAt(j,t)?.[2]>0;
  }
  const replicaLives=new Intervals(),hiddenBodies=new Intervals(),twinModels=new Set(),vengeReplicas=new Map();
  for(const r of b?.replicas||[]){
   replicaLives.add('replica',r,r[0],r[1]);
   if(cfg(r[7])===vsShade&&r[2]===r[3]&&data.heroNames[r[3]]==='vengefulspirit'){
    if(!vengeReplicas.has(r[5]))vengeReplicas.set(r[5],new Intervals());
    vengeReplicas.get(r[5]).add('shade',r,r[0],r[1]);
   }
   twinModels.add(r[2]);
  }
  const worldPoint=point=>point.every(n=>finite(n)&&n>0&&n<32768);
  const steps=new Intervals(),invisibility=new Intervals();
  // A channel hides the body even with its artwork switched off. Track
  // this separately from player vision, so a visible cast can still show
  // its ground effect. Ground targeting never identifies a host.
  const linaEffects=new Set(),legacyLaguna=new Set(),legacyWaves=new Map();
  const directLina=b?.diagnostics?.linaEvidence===1;
  if(!directLina&&b?.names.includes(laguna))for(const e of data.events||[]){
   if(e[2]==='modifier_remove'&&e[5]==='modifier_'+laguna&&e[9]===laguna)
    legacyLaguna.add([millis(e[1]),Replay.key(e[3]),Replay.key(e[4])].join('/'));
  }
  if(!directLina&&b?.names.includes(dragon))for(const f of b.flights){
   if(cfg(f[2])!==dragon||f[5]!==2||castKey(b.casts[f[6]])!==dragon)continue;
   if(!legacyWaves.has(f[3]))legacyWaves.set(f[3],new Intervals());
   legacyWaves.get(f[3]).add('wave',f,f[0],f[1]+1);
  }
  const trickLives=new Intervals(),trickChannels=new Map(),trickZones=new Map();
  const rikiCuts=new Map(),smokeCasts=new Set();
  if(data.heroNames.includes('riki'))effects.set(rikiFade,['刀光谍影 · 隐身',cloak,true]);
  const inTricks=(j,t)=>trickChannels.size&&trickLives.at(t).some(e=>e.extra===j);
  for(const r of b?.channels||[]){
   const c=b.casts[r[2]];
   if(castKey(c)!==tricks||!slot(c[2])||r[4]!==c[6]||r[1]<=r[0])continue;
   const from=Math.max(r[0],c[0]);
   trickChannels.set(r[2],r);
   trickLives.add('tricks',r,from,r[1],c[2]);
   index.add('tricks',r,from,r[1],c);
  }
  // Cap each blink's two flashes at the next jump or disappearance.
  for(const r of b?.moves||[])if(castKey(b.casts[r[2]])===blinkStrike){
   if(!rikiCuts.has(r[3]))rikiCuts.set(r[3],[]);
   rikiCuts.get(r[3]).push(r[0]);
  }
  for(const [id,r] of trickChannels)rikiCuts.get(b.casts[id][2])?.push(r[0]);
  for(const cuts of rikiCuts.values())cuts.sort((a,b)=>a-b);
  const pinnedEdicts=new Map(),boltHits=new Set(),plasmaCasts=new Set();
  for(const r of b?.remnants||[])index.add('remnant',r,r[0],r[1]+(r[7]?350:0));
  for(const r of b?.phases||[]){
   const key=cfg(r[3]),vanish=key===doppel||key===phantasm;
   if(key===edict){
    // Only the FIRST death in this particular modifier interval applies.
    // A buyback may move the hero but can never move this field.
    const death=b.globals.find(g=>g[1]===0&&g[2]===r[2]&&r[0]<=g[0]&&g[0]<r[1]);
    if(death)pinnedEdicts.set(r,death);
   }
   if(key===lightning&&slot(r[5]))boltHits.add(r[0]+':'+r[5]);
   if(vanish)hiddenBodies.add('hidden',r,r[0],r[1]);
   if(key===fist&&r[12]===1)steps.add('step',r,r[0],r[1]);
   // On a return packet the combat log can precede the ordinary path
   // sample by one server tick. Only bridge to the identical next point.
   if((key===activate||key===fist&&r[12]===0)&&worldPoint(r.slice(8,10))){
    const path=paths[r[2]],i=last(path,r[1],4)+4;
    if(path[i]<=r[1]+35&&path[i+1]===r[8]&&path[i+2]===r[9])
     steps.add('landing',r,r[1],path[i]);
   }
   if(key===juxta)invisibility.add('invisible',r,r[0],r[1]);
   const hold=key===lightning?219:key===rift?540:vanish||key===activate||key===charge&&r[12]===1?450:key===rush?180:key===chains?319:
    key===fist?(r[12]===0?220:r[12]===1?0:129):0;
   index.add('phase',r,r[0],r[1]+hold,key);
  }
  const hiddenFade=(j,t,side)=>!own(j,side)&&invisibility.at(t).some(({row})=>
   row[2]===j&&t<row[0]+40&&!visible(row[10],side));
  const vanished=(j,t)=>hiddenBodies.at(t).some(e=>e.row[2]===j);
  function replicaPoint(row,t,side){
   const path=row[10],i=last(path,t,4);
   if(i<0||path[i+3]&16||!own(row[3],side)&&!visible(path[i+3],side))return null;
   const point=path.slice(i+1,i+3);
   // Never interpolate into a hidden interval or an instantaneous move.
   if(i+4<path.length&&path[i+4]-path[i]<=100&&((path[i+7]^path[i+3])&31)===0&&
      Math.hypot(point[0]-path[i+5],point[1]-path[i+6])<90){
    const part=(t-path[i])/(path[i+4]-path[i]);
    point[0]+=(path[i+5]-point[0])*part;point[1]+=(path[i+6]-point[1])*part;
   }
   return {point,hp:path[i+3]>>5};
  }
  // In fog all indistinguishable visible units, including the selected
  // hero, enter the same anonymous pin list. Never lock the camera to one.
  function ambiguous(j,t,side){
   return twinModels.has(j)&&!own(j,side)&&replicaLives.at(t).some(({row})=>
    row[2]===j&&!own(row[3],side)&&replicaPoint(row,t,side));
  }
  const forms=new Intervals();
  for(const r of b?.links||[])if(cfg(r[8])===tbMeta&&[tbForm,tbAura].includes(cfg(r[2]))&&
      r[6]>0&&r[6]===r[7]&&r[5]>0&&r[11]>0){
   forms.add(cfg(r[2]),r,r[0],r[9]<0?millis(data.duration)+1:r[9]);
  }
  for(const r of b?.sunders||[])index.add('sunder',r,r[0],r[0]+1200);
  function exchange(out,r,t,side){
   if(!p.layers.flights||!allowedKey(tbSunder))return;
   const [from,id,handle,serial,am,bm]=r,c=b.casts[id],actor=c[2],target=c[3];
   const pair=(i)=>r.slice(i,i+4).every(n=>n>0)&&r[i]<=r[i+1]&&r[i+2]<=r[i+3]?
    [Math.round(r[i]*100/r[i+1]),Math.round(r[i+2]*100/r[i+3])]:null;
   const endpoint=(j,mask,i)=>{
    if(!own(j,side)&&(!visible(mask,side)||!visible(c[4],side)||!known(j,from,side)))return null;
    const point=hero(j,t,side);
    return point?{actor:j,point,health:pair(i)}:null;
   };
   const source=endpoint(actor,am,6);
   const copy=serial&&out.replicas.find(q=>q.handle===handle&&q.serial===serial&&q.from<=from);
   const dest=serial?(copy?{point:copy.point,handle,health:pair(10)}:null):endpoint(target,bm,10);
   if(source||dest)out.sunders.push({cast:id,source,dest,from});
  }
  function unitScene(out,t,side){
   out.replicas=[];out.anonymous=new Set();out.blinks=[];out.trails=[];
   out.sunders=[];
   const form=p.layers.states&&allowedKey(tbMeta)&&allowed(p,'state',tbAura)?forms.at(t):[];
   for(const {row:r,from} of replicaLives.at(t)){
    const value=replicaPoint(r,t,side);
    if(!value)continue;
    const model=r[2],owner=r[3],key=cfg(r[7]);
    if(!own(owner,side)){
     out.anonymous.add(model);
     out.replicas.push({...value,model,anonymous:true});
    }else if(p.layers.areas&&allowedKey(key|| (data.heroNames[owner]==='terrorblade'?tbImage:data.heroNames[owner]==='chaos_knight'?phantasm:juxta))){
     const meta=form.some(m=>m.kind===tbForm&&m.row[6]===r[5]&&m.from>=from-70);
     out.replicas.push({...value,model,owner,handle:r[5],serial:r[6],key,variant:r[9],from,...(meta?{meta}: {})});
    }
   }
   for(const j of out.anonymous){
    const r=rowAt(j,t);
    if(!alive(j,t)||vanished(j,t)||hiddenFade(j,t,side)||Replay.visible(r,side)!==true||inTomb(j,t))continue;
    const point=sample(paths[j],t);
    if(point)out.replicas.push({model:j,point,hp:r[3]>0?Math.max(1,Math.round(100*r[2]/r[3])):0,anonymous:true});
   }
   if(out.anonymous.size)out.replicas.sort((a,b)=>a.model-b.model||a.point[0]-b.point[0]||a.point[1]-b.point[1]);
   for(const {kind,row:r} of form){
    const actor=r[1];
    if(kind!==tbForm||!slot(actor)||!hero(actor,t,side)||!known(actor,r[0],side)||
       !own(actor,side)&&!visible(r[12],side))continue;
    const aura=form.find(m=>m.kind===tbAura&&m.row[6]===r[6]&&m.row[11]===r[11]);
    const left=aura?aura.from+aura.row[10]-t:0;
    out.badges.set(actor,[{key:tbAura,skill:tbMeta,detail:'tb-form',rank:priority(tbAura),benefit:true,
     label:'魔化',remaining:left>0?Math.max(.1,left/1000).toFixed(1):null}]);
   }
  }
  function hero(j,t,side){
   if(!slot(j)||!known(j,t,side)||!alive(j,t)||inTomb(j,t)||vanished(j,t)||inTricks(j,t))return null;
   const row=rowAt(j,t);
   if(data.heroNames[j]==='ember_spirit'){
    const step=steps.at(t).find(({row})=>row[2]===j);
    if(step){
     const r=step.row;
     if(step.kind==='cast')return own(j,side)||visible(r[4],side)?r.slice(13,15):null;
     if(!own(j,side)&&!visible(r[10],side))return null;
     return step.kind==='landing'?r.slice(8,10):r.slice(6,8);
    }
   }
   const path=paths?.[j];
   // The portrait and attached effects must stop together at fog. Never
   // blend with a concealed landing or resume from a hidden departure.
   if(path?.length&&!own(j,side)){
    const i=last(path,t,4);
    if(i>=0&&path[i]<t){
     if(!known(j,path[i],side))return row&&worldPoint(row.slice(0,2))?row.slice(0,2):null;
     if(i+4<path.length&&!path[i+7]&&!knownDuring(j,t,path[i+4],side))
      return [path[i+1],path[i+2]];
    }
   }
   return sample(path,t)??(row&&finite(row[0])&&finite(row[1])?row.slice(0,2):null);
  }
  // Reuse the summon region's samples when there is a successful cast.
  // Opening bears have no cast and carry their own path. Never let a
  // repeated entity handle bridge two distinct lives.
  const bearLives=new Intervals(),summons=new Map(),roars=new Map();
  if(data.heroNames.includes('lone_druid')){
   for(const z of b?.regions||[])if((z[9]&16)&&castKey(b.casts[z[2]])===bear)
    summons.set(z[3]+':'+z[0],z);
   const records=b?.spiritBears??[...summons.values()].map(z=>[z[0],z[1],b.casts[z[2]][2],z[3],[],[]]);
   for(const [from,end,owner,handle,path,hp] of records){
    const z=summons.get(handle+':'+from);
    if(data.heroNames[owner]!=='lone_druid'||!path.length&&(!z||z[1]!==end||b.casts[z[2]][2]!==owner))continue;
    bearLives.add('bear',{handle,owner,hp,track:path.length?path:z[11],region:z},from,end);
   }
   for(const c of b?.casts||[])if(castKey(c)===roar||castKey(c)===bearRoar)roars.set(c[0],c);
  }
  function bearAt(t,side,handle){
   for(const {row:r,from} of bearLives.at(t)){
    if(handle&&r.handle!==handle)continue;
    const a=r.track,i=last(a,t,4),z=r.region;
    if(i<0&&(!z||t<z[14]))continue;
    if(!own(r.owner,side)&&!visible(i<0?z[8]:a[i+3],side))continue;
    const point=i<0?z.slice(4,6):a.slice(i+1,i+3),j=last(r.hp,t);
    return {handle:r.handle,owner:r.owner,point,from,hp:j<0?null:r.hp[j+1]};
   }
   return null;
  }
  // A Split belongs to the caster, each action to one living Brewling.
  // The owner can be invisible while one of the units is in plain sight.
  const brewLives=new Map(),brewGroups=new Map(),brewCast=new Map(),brewStops=new Map();
  const brewHealth=new Map((b?.brewSpirits||[]).map(r=>[r[2]+':'+r[3],r]));
  const brewDetails=new Set(),brewBodies=new Map();
  for(const z of b?.regions||[]){
   const c=b.casts[z[2]],kind=/^npc_dota_brewmaster_(earth|storm|fire)_[1-4]$/.exec(cfg(z[25]))?.[1];
   if(!kind||castKey(c)!==brewSplit||!slot(c[2])||(z[9]&17)!==17||z[0]<c[0]||z[0]>=z[1]||
      !Array.isArray(z[11])||z[3]<=0||z[3]>=16777215)continue;
   const row=brewHealth.get(z[2]+':'+z[3]),life=row?.[0]===z[0]&&row[1]===z[1]?row:null;
   const unit={z,kind,life,owner:c[2]};
   if(!brewLives.has(z[3]))brewLives.set(z[3],[]);
   brewLives.get(z[3]).push(unit);
   if(!brewGroups.has(z[2]))brewGroups.set(z[2],[]);
   brewGroups.get(z[2]).push(unit);
  }
  if(brewGroups.size){
   for(const r of b.links){
    const c=b.casts[r[13]];
    if(castKey(c)===brewSplit&&r[2]>=0&&cfg(r[2])==='modifier_'+brewSplit&&r[6]===c[5]&&r[7]===c[5]&&
       r[1]===c[2]&&r[8]===c[1]&&r[11]===c[6]&&r[0]>=c[0]&&r[10]>0)brewBodies.set(r[13],r);
   }
   for(const [cast,group] of brewGroups){
    const state=brewBodies.get(cast),owner=group[0].owner;
    // Keep portrait priority independent of the future order of deaths.
    const order=['earth','storm','fire'];
    group.sort((a,b)=>order.indexOf(a.kind)-order.indexOf(b.kind));
    const start=state?.[0]??Math.min(...group.map(u=>u.z[0]));
    const end=state?(state[9]===-1?millis(data.duration)+1:state[9]):Math.max(...group.map(u=>u.z[1]));
    if(end<=start)continue;
    if(!sheltered.has(owner))sheltered.set(owner,[]);
    sheltered.get(owner).push([start,end]);
    const normal=state?.[10]??group[0].z[7];
    index.add('splitUnits',group,start,end,{cast,normal});
    const cancel=group.some(u=>u.life?.[4]===3&&u.z[1]===end);
    if(state&&group.some(u=>u.life?.[4]>=2&&u.z[1]===end))
     index.add('splitReturn',owner,end,end+650,cancel);
   }
   for(const [id,c] of b.casts.entries()){
    const kind=brewActions.get(castKey(c));
    if(!kind||c[2]!==-1||!slot(c[24]))continue;
    const unit=brewLives.get(c[5])?.find(u=>u.kind===kind&&u.owner===c[24]&&
     u.z[0]<=c[0]&&c[0]<u.z[1]&&cfg(u.z[25])===cfg(c[23]));
    if(unit)brewCast.set(id,unit);
   }
   // The combat clock can differ from the packet by one tick. Require
   // the same spell, target, source and matching application or removal.
   const logs=new Map();
   for(const list of statuses)for(const s of list)if(brewActions.has(s.skill)){
    if(!logs.has(s.skill))logs.set(s.skill,[]);
    logs.get(s.skill).push(s);
   }
   function timed(c,from,end){
    const matches=logs.get(castKey(c))?.filter(s=>s.target===c[3]&&s.actor===cfg(c[23])&&
      Math.abs(millis(s.from)-from)<=70);
    if(matches?.length===1){
     const s=matches[0];
     brewDetails.add(s);
     return [Math.max(c[0],millis(s.from)),s.end>s.from&&Math.abs(millis(s.end)-end)<=70?millis(s.end):end];
    }
    return [Math.max(c[0],from),end];
   }
   for(const r of b.links){
    const id=r[13],c=b.casts[id],k=castKey(c);
    if(!brewCast.has(id)||!slot(r[1])||r[1]!==c[3]||r[6]!==c[7]||r[7]!==c[5]||r[8]!==c[1]||
       r[11]!==c[6]||r[10]<=0||!(k===brewRock&&cfg(r[2])==='modifier_stunned'||
       k===brewCyclone&&cfg(r[2])==='modifier_'+brewCyclone))continue;
    const [from,end]=timed(c,r[0],r[9]===-1?millis(data.duration)+1:r[9]);
    if(k===brewRock)brewStops.set(id,from);
    index.add('brewControl',r,from,end,{unit:brewCast.get(id),c,mask:r[12]});
   }
   // A verified tracking shot can outlive or lack the cast event.
   // Bind such a stun only if the independent projectile, modifier
   // and log all agree. Keep the cast count and source slot intact.
   const loose=b.flights.filter(f=>f[6]===-1&&f[5]===1&&cfg(f[2])===brewRock&&slot(f[4]));
   if(loose.length)for(const r of b.links){
    if(r.length!==12||cfg(r[2])!=='modifier_stunned'||cfg(r[8])!==brewRock||r[10]<=0)continue;
    const shots=loose.filter(f=>f[4]===r[1]&&f[7]===r[7]&&f[8]===r[6]&&f[16]===r[11]&&
     f[0]<=r[0]&&r[0]<=f[1]+70);
    if(shots.length!==1)continue;
    const f=shots[0],unit=brewLives.get(f[7])?.find(u=>u.kind==='earth'&&u.z[0]<=f[0]&&f[0]<u.z[1]);
    if(!unit)continue;
    const matches=logs.get(brewRock)?.filter(s=>s.target===r[1]&&s.actor===cfg(unit.z[25])&&
     Math.abs(millis(s.from)-r[0])<=70&&Math.abs(millis(s.end)-r[9])<=70);
    if(matches?.length!==1)continue;
    const s=matches[0],from=Math.max(f[0],millis(s.from));
    brewDetails.add(s);brewStops.set(f,from);
    index.add('brewControl',r,from,millis(s.end),{unit,mask:s.mask});
   }
   for(const r of b.brewPulls||[]){
    const c=b.casts[r[2]];
    if(!brewCast.has(r[2]))continue;
    const [from,end]=timed(c,r[0],r[1]);
    index.add('brewDrag',r,from,r[8]?end:Math.min(r[1],end),c);
    if(r[8])index.add('brewLand',r,Math.max(end,r[1]),Math.max(end,r[1])+380,c);
   }
  }
  function brewAt(unit,t,side){
   const {owner,kind,z,life}=unit;
   if(t<z[0]||t<z[14]||t>=z[1])return null;
   const a=z[11],i=last(a,t,4);
   if(!own(owner,side)&&!visible(i<0?z[8]:a[i+3],side))return null;
   const point=i<0?z.slice(4,6):a.slice(i+1,i+3),j=life?last(life[5],t):-1;
   return {owner,kind,point,handle:z[3],hp:j<0?null:life[5][j+1]};
  }
  const seeBrew=(unit,c,t,side)=>own(unit.owner,side)||
   visible(c[4],side)&&brewAt(unit,c[0],side)&&brewAt(unit,t,side);
  function brewScene(out,ev,t,side){
   const {kind,row:r,from,extra}=ev;
   if(kind==='splitUnits'){
    if(!p.layers.areas||!allowedKey(brewSplit))return;
    const c=b.casts[extra.cast],units=r.map(u=>brewAt(u,t,side)).filter(Boolean);
    const clock=own(c[2],side)||visible(c[4],side)&&known(c[2],c[0],side);
    if(units.length)out.brewSpirits.push({units,remaining:clock?Math.max(0,extra.normal-(t-from)):0});
    return;
   }
   if(kind==='splitReturn'){
    if(p.layers.areas&&allowedKey(brewSplit)&&own(r,side)&&hero(r,t,side))
     out.brewControls.push({key:brewSplit,target:r,label:extra?'提前合体':'合体'});
    return;
   }
   if(kind==='brewControl'){
    const k=cfg(r[8]),target=r[1],{unit,c,mask}=extra;
    if(!allowedKey(k)||!p.layers.states||!allowed(p,'state',cfg(r[2]))||!hero(target,t,side)||
       !own(target,side)&&(!visible(mask,side)||!known(target,from,side)))return;
    const reveal=c?seeBrew(unit,c,t,side):own(unit.owner,side);
    out.brewControls.push({key:reveal?k:null,target,label:k===brewRock?'眩晕':'滞空',
     remaining:Math.max(0,r[10]-(t-from))});
    return;
   }
   const c=extra,target=c[3],unit=brewCast.get(r[2]);
   if(!allowedKey(brewPull)||!p.layers.flights||!seeBrew(unit,c,t,side))return;
   const landed=kind==='brewLand',a=r[11],i=last(a,t,7),fire=[],trail=[];
   if(i<0||slot(target)&&!alive(target,t)||side!=='all'&&(!slot(target)||!known(target,from,side)||!known(target,t,side)))return;
   for(let j=0;j<=i;j+=7){
    if(!own(unit.owner,side)&&!visible(a[j+3],side)||!own(target,side)&&
       (!visible(a[j+6],side)||!known(target,a[j],side)))return;
    fire.push(a.slice(j+1,j+3));trail.push(a.slice(j+4,j+6));
   }
   if(landed){
    if(!visible(r[10],side))return;
    // A simultaneous displacement may put the target well beyond
    // one final server tick of the charge. Mark the observed release
    // point, but never connect that discontinuity to the carried path.
    const lastPoint=trail.at(-1);
    if(Math.hypot(r[8]-lastPoint[0],r[9]-lastPoint[1])>180)trail.length=0;
    trail.push(r.slice(8,10));
   }
   // Never expose the future release position. Only the owner and
   // observer receive the selected direction, without the click distance.
   const dx=r[6]-fire[0][0],dy=r[7]-fire[0][1],len=Math.hypot(dx,dy);
   const direction=!landed&&r[6]&&len&&own(unit.owner,side)?[dx/len,dy/len]:null;
   out.brewDrags.push({target,handle:c[5],ally:!!r[5],landed,fire,trail,direction});
  }
  const bearCast=c=>c[2]<0&&bearer(c)==='熊灵'&&data.heroNames[c[24]]==='lone_druid'&&
   (castKey(c)?.startsWith('item_')||castKey(c)===bearRoar||castKey(c)===bearReturn);
  function observedBear(c,t,side){
   const unit=bearAt(t,side,c[5]);
   return unit&&unit.from<=c[0]&&unit.owner===c[24]&&(own(unit.owner,side)||
    visible(c[4],side)&&bearAt(c[0],side,c[5]))?unit:null;
  }
  const vengeShadeAt=(handle,t)=>vengeReplicas.get(handle)?.at(t)[0]?.row;
  const vengeShadeCast=c=>{
   const k=castKey(c);
   if(c?.[2]!==-1||!(c[10]&32)||![vsMissile,vsWave,vsSwap].includes(k))return null;
   const row=vengeShadeAt(c[5],c[0]);
   return row?.[3]===c[24]?row:null;
  };
  const shadeVisible=(c,side,t)=>{
   const row=vengeShadeCast(c);
   return !!row&&(own(row[3],side)||visible(c[4],side)&&
    !!replicaPoint(row,c[0],side)&&t<row[1]&&!!replicaPoint(row,t,side));
  };
  const showCast=(c,side,t)=>c&&c[0]<=t&&(vengeShadeCast(c)?shadeVisible(c,side,t):bearCast(c)&&b.spiritBears?!!observedBear(c,t,side):
   side==='all'||slot(c[2])&&
   (same(c[2],side)||visible(c[4],side)&&known(c[2],c[0],side)&&known(c[2],t,side)));
  const dazzle=j=>slot(j)&&Replay.key(data.heroNames[j])==='dazzle';
  const projectionTracks=new Map(),realms=new Map();
  for(const row of b?.dazzleProjection||[]){
   const [from,end,actor,body,soul,phase]=row;
   if(!dazzle(actor))continue;
   const id=actor+':'+soul;
   if(!projectionTracks.has(id))projectionTracks.set(id,new Intervals());
   projectionTracks.get(id).add('dazzleProjection',row,from,end);
   index.add('dazzleProjection',row,from,end);
   if(phase===2){
    if(!realms.has(actor))realms.set(actor,new Intervals());
    realms.get(actor).add('realm',row,from-70,end+70);
   }
  }
  function dzSample(row,t,offset,lerp=true){
   const path=row[7],i=last(path,t,7);
   if(i<0||t>=row[1])return null;
   const xy=path.slice(i+offset,i+offset+2),mask=path[i+offset+2];
   if(lerp&&i+7<path.length&&path[i+offset+9]===mask&&path[i+7]-path[i]<=100){
    const next=path.slice(i+offset+7,i+offset+9),f=(t-path[i])/(path[i+7]-path[i]);
    if(Math.hypot(next[0]-xy[0],next[1]-xy[1])<180)
     return {point:xy.map((x,k)=>x+(next[k]-x)*f),mask};
   }
   return {point:xy,mask};
  }
  const trackSpirit=(actor,soul,t)=>projectionTracks.get(actor+':'+soul)?.at(t)
    .find(e=>e.row[5]!==1)?.row??null;
  const spiritSeen=(row,t,side)=>own(row[2],side)||visible(dzSample(row,t,4,false)?.mask,side);
  const faceless=j=>slot(j)&&Replay.key(data.heroNames[j])==='faceless_void';
  const allowedKey=(k,j,c)=>validKey(k)&&k!==boomstick&&k!=='morphling_ebb_and_flow'&&!gyroMapHidden.has(k)&&k!==nightHunter&&k!==resin&&k!=='weaver_threads_of_fate'&&!centaurPassive.has(k)&&k!==tideInnate&&k!==tideFish&&(k.startsWith('item_')?p.layers.items&&allowed(p,'item',k):
   allowed(p,'skill',k,stolen(c))&&((k!==walk&&k!==reverse)||faceless(j)||p.skillMode!=='default'||
    Object.hasOwn(p.overrides,'skill:'+k)));
  // Private detail data. A visible enemy, including a public kill,
  // never grants access to the hero's hidden counters or future values.
  const innateByHero=new Map();
  for(const r of b?.innates||[]){
   if(!innateByHero.has(r[2]))innateByHero.set(r[2],new Intervals());
   innateByHero.get(r[2]).add('innate',r,r[0],r[1]);
  }
  function innates(j,seconds,side){
   const t=millis(seconds);
   if(!slot(j)||!alive(j,t)||!(side==='all'||side==='rad'&&same(j,side)||side==='dire'&&same(j,side)))return [];
   const seen=new Map();
   for(const {row:r} of innateByHero.get(j)?.at(t)||[]){
    const key=cfg(r[5]);
    if(!seen.has(key))seen.set(key,{key,records:[]});
    seen.get(key).records.push({kind:cfg(r[6]),serial:r[7],at:r[0]/1000,count:r[8]});
   }
   return [...seen.values()];
  }
  function stateAllowed(s,side,t){
   if(s.kind===lock&&!own(data.heroNames.indexOf(Replay.key(s.actor)),side))return false;
   if(s.bane&&!baneTarget(s.bane,t,side))return false;
   // These non-piercing effects can remain attached during immunity. The
   // underlying interval is kept, but its control cue is suspended.
   if(s.nonPiercingImmunity?.some(([from,end])=>from<=t&&t<end))return false;
   if(s.kind===ghostWalk&&side!=='all'&&!same(s.target,side))return false;
   if(s.kind===shukuchiState&&!s.weaverNative&&side!=='all'&&!same(s.target,side))return false;
   return alive(s.target,t)&&known(s.target,t,side)&&
    (side==='all'||same(s.target,side)||visible(s.mask,side)&&known(s.target,millis(s.from),side));
  }
  // A visible control may have a hidden source. Only the target badge
  // crosses that boundary, never the owner's direction, loadout or location.
  function sourceKnown(s,side,t){
   if(s.bane&&!showCast(b.casts[s.bane[2]],side,t))return false;
   if(s.control&&!showCast(b.casts[s.control.cast],side,t))return false;
   const actor=data.heroNames.indexOf(Replay.key(s.actor));
   if(s.vengeSource&&side!=='all'&&!own(actor,side)){
    const shadow=vengeShadeAt(s.vengeSource,millis(s.from));
    if(shadow)return visible(s.mask,side)&&!!replicaPoint(shadow,millis(s.from),side)&&
     t<shadow[1]&&!!replicaPoint(shadow,t,side);
   }
   return side==='all'||slot(actor)&&(same(actor,side)||
    visible(s.mask,side)&&known(actor,millis(s.from),side)&&known(actor,t,side));
  }
  if(data.heroNames.includes('rubick'))effects.set(liftMod,['升空',lift,false]);
  for(const [i,heroName] of data.heroNames.entries()){
   const k=Replay.key(heroName);
   skills.set(i,new Set((BattleCatalog.heroes[k]||[]).filter(sk=>sk!==boomstick&&sk!=='morphling_ebb_and_flow'&&!gyroMapHidden.has(sk)&&!ioRadiusButtons.has(sk)&&!centaurPassive.has(sk)&&sk!==nightHunter&&sk!==resin&&sk!==tideInnate)));
   if(hasMonkeyKing&&k==='monkey_king')skills.get(i).add(spring);
   if(k==='brewmaster')for(const sk of brewActions.keys())skills.get(i).add(sk);
   if(k==='lone_druid'){skills.get(i).add(bearReturn);skills.get(i).add(bearRoar)}
   if(k==='faceless_void')skills.get(i).add(reverse);
   if(k==='alchemist')skills.get(i).add(alchThrow);
   if(k==='centaur')skills.get(i).add(mount);
   if(k==='earth_spirit')for(const sk of [esStone,esSmash,esRoll,esGrip,esMag,esPetrify])skills.get(i).add(sk);
  }
  for(const [k,v] of Object.entries(Replay.effect))if(!gyroHiddenState(k)&&!snapHidden(k)&&!razorAux(k)&&!tideHidden({kind:k,skill:v[1]})&&!esHiddenMods.has(k))effects.set(k,v);
  if(data.heroNames.includes('brewmaster'))effects.set('modifier_'+brewCyclone,['龙卷风 · 滞空',brewCyclone,false]);
  for(const r of b?.links||[]){
   if(!Array.isArray(r)||!slot(r[1]))continue;
   const k=r[1]+':'+cfg(r[2]);
   if(!correspondence.has(k))correspondence.set(k,[]);
   correspondence.get(k).push(r);
  }
  // The same target may be acquired again after a cancellation. Match
  // only the flight emitted within this serial, by all three handles.
  const bullets=(b?.flights||[]).filter(f=>Array.isArray(f)&&f[5]===1&&cfg(f[2])===assassinate);
  for(const r of b?.links||[]){
   if(!Array.isArray(r))continue;
   const kind=cfg(r[2]),skill=cfg(r[8]),target=r[1],actor=r[3];
   if(skill!==assassinate&&skill!==grenade||!slot(target)||!slot(actor)||
      ![r[6],r[7],r[11]].every(h=>Number.isInteger(h)&&h>0&&h<16777215))continue;
   const end=r[9]===-1?millis(data.duration)+1:r[9];
   if(!(end>r[0]))continue;
   if(kind===lock&&skill===assassinate&&[500,2000].includes(r[13])){
    const shot=bullets.find(f=>f[3]===actor&&f[4]===target&&f[7]===r[7]&&f[8]===r[6]&&
     f[16]===r[11]&&f[0]>=r[0]&&f[0]<end);
    // Combat timestamps resolve consecutive actions in a single packet.
    const state=statuses[target]?.find(s=>s.kind===lock&&s.skill===assassinate&&
     data.heroNames[actor]===Replay.key(s.actor)&&Math.abs(millis(s.from)-r[0])<=70);
    const start=state?millis(state.from):r[0];
    const stop=finite(state?.removed)&&Math.abs(millis(state.removed)-end)<=70?millis(state.removed):end;
    const cast=shot&&b.casts[shot[6]],release=cast&&cast[1]===r[8]&&cast[6]===r[11]&&
     cast[0]>=start&&Math.abs(cast[0]-shot[0])<=70?Math.min(cast[0],shot[0]):shot?.[0];
    index.add('sight',r,start,stop,release??start+r[13]);
   }else if(kind===grenadeSlow&&skill===grenade){
    const c=b.casts[r[13]];
    if(c&&c[1]===r[8]&&c[5]===r[7]&&c[6]===r[11]&&c[2]===actor&&
       target!==actor&&data.teams[target]!==data.teams[actor]&&r[0]>=c[0]&&r[10]>0)
     index.add('disarmed',r,r[0],end,c);
   }
  }
  // A passenger occupies just one place even with the spell layer off.
  // Reuse the same map shelter rule as Undying's Tombstone.
  for(const r of b?.links||[]){
   const k=cfg(r[8]),c=b.casts[r[13]];
   if(!c||c[1]!==r[8]||c[2]!==r[3]||c[5]!==r[7]||c[6]!==r[11]||!slot(r[3])||!(r[10]>0))continue;
   const end=r[9]===-1?Math.min(r[0]+r[10],millis(data.duration)+1):r[9];
   if(end<=r[0])continue;
   if(cfg(r[2])===wolfPrep&&data.heroNames[r[3]]==='lycan'&&r[0]===c[0]&&r[5]>0&&
      (k===wolfShift&&r[6]===c[5]&&r[1]===c[2]||k===wolfBite&&r[6]===c[7]&&r[1]===c[3]&&
       slot(r[1])&&data.teams[r[1]]===data.teams[c[2]])){
    index.add('wolfPrep',r,r[0],end,c);
    continue;
   }
   if(k===gobble&&cfg(r[2])===belly&&r[6]===r[7]&&r[0]===c[0]&&c[7]>0&&c[7]<16777215&&
      c[3]!==c[2]&&(c[3]===-1||slot(c[3])&&data.teams[c[3]]===data.teams[c[2]])){
    index.add('gobble',r,r[0],end,c);
    if(slot(c[3])){
     if(!sheltered.has(c[3]))sheltered.set(c[3],[]);
     sheltered.get(c[3]).push([r[0],end]);
    }
   }else if((k===cookie||k===spit)&&r[1]===-1&&cfg(r[2])==='modifier_stunned'&&r[6]>0)
    index.add('snapStun',r,r[0],end,c);
  }
  // The aura's own serial survives a duration update. Its nearby victims
  // carry the primary handle, not a cast target of their own.
  const winterCasts=[],winterRows=[],winterStates=new Set();
  for(const c of b?.casts||[])if(castKey(c)===curse&&slot(c[3]))winterCasts.push(c);
  for(const r of b?.links||[]){
   const kind=cfg(r[2]);
   if(cfg(r[8])!==curse||kind!==forced&&kind!==frozen||!slot(r[1])||!slot(r[3])||
      ![r[6],r[7],r[11]].every(h=>Number.isInteger(h)&&h>0&&h<16777215))continue;
   const primary=kind===frozen;
   const c=winterCasts.findLast(c=>c[5]===r[7]&&c[6]===r[11]&&c[2]===r[3]&&
    c[7]===(primary?r[6]:r[4])&&(primary?c[3]===r[1]:c[3]!==r[1])&&c[0]<=r[0]+70&&r[0]-c[0]<6500);
   if(!c)continue;
   const state=statuses[r[1]]?.find(s=>s.kind===kind&&s.skill===curse&&
    Replay.key(s.actor)===Replay.key(data.heroNames[r[3]])&&Math.abs(millis(s.from)-(primary?c[0]:r[0]))<=70);
   const start=Math.max(c[0],r[0],state?millis(state.from):0);
   let stop=r[9]<0?millis(data.duration)+1:r[9];
   if(finite(state?.removed)&&Math.abs(millis(state.removed)-stop)<=70)stop=millis(state.removed);
   if(stop<=start)continue;
   winterRows.push({r,start,stop,primary,c,state});
   if(state)winterStates.add(state);
  }
  for(const q of winterRows)index.add('winter',q,q.start,q.stop);
  const alchemist=j=>slot(j)&&Replay.key(data.heroNames[j])==='alchemist';
  const ownSpell=(c,test)=>c&&test(c[2])&&!(c[10]&(1|32|256));
  const alchRadii=new Map();
  for(const r of b?.phases||[]){
   const c=b.casts[r[11]],k=cfg(r[3]);
   if([alchMix,alchThrow].includes(k)&&castKey(c)===k&&r[0]===c[0]&&r[1]===r[0]+1&&
      r[2]===c[2]&&r[4]===c[5]&&r[12]>=250&&r[12]<=1000)alchRadii.set(c,r[12]);
  }
  const mixing=(b?.casts||[]).filter(c=>castKey(c)===alchMix&&ownSpell(c,alchemist));
  const thrown=(b?.casts||[]).filter(c=>castKey(c)===alchThrow&&ownSpell(c,alchemist));
  const chemical=new WeakSet(),mixStates=new Set(),mixEvidence=[],liveBrews=new Set();
  const liveUntil=millis(data.duration)+1;
  function addBrew(begin,start,stop,mask){
   if(!begin||liveBrews.has(begin)||stop<=start)return;
   const j=begin[2],commit=thrown.find(c=>c[2]===j&&c[5]===begin[5]&&c[0]>=start&&c[0]<=Math.min(stop+70,start+5600));
   const end=Math.min(stop,commit?.[0]??Infinity,start+5550);
   if(end<=start)return;
   liveBrews.add(begin);
   mixEvidence.push([start,end,j,begin]);
   index.add('alchMix',{j,mask,begin,cast:b.casts.indexOf(begin)},start,end);
   mixStates.add(j);
  }
  for(const r of b?.links||[]){
   const j=r[1],k=cfg(r[2]),key=cfg(r[8]);
   if(k!==alchMixMod||key!==alchMix||j!==r[3]||!alchemist(j)||r[6]!==r[7]||!(r[6]>0&&r[11]>0))continue;
   const begin=mixing.findLast(c=>c[2]===j&&c[5]===r[6]&&c[6]===r[11]&&Math.abs(c[0]-r[0])<=100);
   addBrew(begin,r[0],r[9]>=0?r[9]:liveUntil,r[12]);
  }
  for(const c of mixing){
   const state=statuses[c[2]]?.find(s=>s.kind===alchMixMod&&s.skill===alchMix&&s.actor==='alchemist'&&
    !s.stolen&&Math.abs(millis(s.from)-c[0])<=70);
   if(state)addBrew(c,Math.max(c[0],millis(state.from)),millis(state.end),state.mask);
  }
  const mixHits=(b?.hits||[]).filter(h=>[alchMix,alchThrow].includes(cfg(h[1]))&&alchemist(h[2])&&h[9]>0);
  // A self damage record must belong to the live brew and to Alchemist.
  // A released bottle is never eligible for a self explosion.
  for(const [start,end,j,begin] of mixEvidence){
   const hit=mixHits.find(h=>h[2]===j&&h[3]===j&&h[8]===begin[5]&&
    h[0]>=Math.max(start+5300,end-100)&&h[0]<=end+70);
   if(!hit||thrown.some(c=>c[2]===j&&c[5]===begin[5]&&c[0]>=start&&c[0]<=hit[0]))continue;
   const at=hit[0],point=hit.slice(5,7);
   if(!worldPoint(point))continue;
   chemical.add(hit);
   index.add('alchBurst',{j,point,mask:hit[4],key:alchMix,self:true,c:begin,cast:b.casts.indexOf(begin),radius:alchRadii.get(begin)??250},at,at+330);
  }
  // A tracking projectile plus its confirmed impact on the actual
  // target locates the splash. An incidental secondary hit cannot locate
  // the center, and a disjointed projectile never produces a circle.
  for(const f of b?.flights||[]){
   const c=b.casts[f[6]];
   if(cfg(f[2])!==alchThrow||f[5]!==1||f[15]===2||f[15]===3||!ownSpell(c,alchemist)||
     castKey(c)!==alchThrow||f[7]!==c[5]||f[16]!==c[6]||!(f[8]>0))continue;
   const hit=mixHits.find(h=>cfg(h[1])===alchThrow&&h[2]===c[2]&&h[8]===f[8]&&
    Math.abs(h[0]-f[1])<=150&&(h[13]===f[6]||h[13]==null||h[13]===-1));
   if(!hit||chemical.has(hit)||!worldPoint(hit.slice(5,7)))continue;
   chemical.add(hit);
   index.add('alchBurst',{j:c[2],point:hit.slice(5,7),mask:hit[4],key:alchThrow,target:hit[3],c,cast:f[6],radius:alchRadii.get(c)??250},hit[0],hit[0]+330);
  }
  const breaker=j=>slot(j)&&Replay.key(data.heroNames[j])==='spirit_breaker';
  const sbNative=new Set();
  if(data.heroNames.includes('spirit_breaker')){
   effects.set(sbRun,['暗影冲刺',sbCharge,true]);
   effects.set(sbKnock,['巨力重击 · 眩晕',sbBash,false]);
   effects.set(sbGuard,['位面空洞',sbPocket,true]);
  }
  for(const r of b?.phases||[]){
   if(cfg(r[3])!==sbNet||!breaker(r[2])||r[4]<=0)continue;
   if(r[12]===0&&r[11]===1000&&r[1]-r[0]<=1700){
    index.add('sbPrep',r,r[0],r[1]);
   }else if(r[12]===1&&r[1]===r[0]+1&&worldPoint(r.slice(6,8))&&worldPoint(r.slice(8,10))){
    const c=b.casts[r[11]];
    if(c&&castKey(c)===sbNet&&c[2]===r[2]&&c[0]===r[0]&&c[5]===r[4]&&c[3]===r[5]){
     index.add('sbJump',r,r[0],r[0]+475,c);
    }
   }
  }
  const sbRows=[];
  function breakerState({from,end,target,actor,kind,skill,mask,expected,handle=0,legacy=false}){
   if(!breaker(actor)||!slot(target)||end<=from)return;
   if(kind===sbRun&&skill===sbCharge&&target!==actor||
      kind===sbKnock&&skill!==sbBash||kind===sbGuard&&skill!==sbPocket)return;
   const id=target+':'+kind+':'+from;
   if(sbNative.has(id))return;
   sbNative.add(id);
   const row={target,actor,kind,skill,mask,expected,handle,legacy};
   index.add('sbState',row,from,end);
   if(kind===sbGuard)sbRows.push({from,end,...row});
   if(kind!==sbKnock)return;
   const track=paths[target],start=sample(track,Math.max(0,from-1));
   if(!start||!worldPoint(start))return;
   // Stop at the first pause/turn. Prefer no arrow to borrowing a
   // later movement, a teleport, or another knockback.
   let stop=from,prev=start,origin=start;
   for(let i=last(track,from,4)+4;i<track.length&&track[i]<Math.min(from+650,end);i+=4){
    const point=track.slice(i+1,i+3),dt=track[i]-stop,step=Math.hypot(point[0]-prev[0],point[1]-prev[1]);
    if(dt>180||step<Math.max(3,dt*.085)||step>Math.max(105,dt*4.8))break;
    const a=[prev[0]-origin[0],prev[1]-origin[1]],b=[point[0]-prev[0],point[1]-prev[1]];
    if(a[0]*b[0]+a[1]*b[1]<0)break;
    stop=track[i];prev=[...point];
   }
   if(stop<=from||Math.hypot(prev[0]-origin[0],prev[1]-origin[1])<22)return;
   index.add('sbPush',{...row,origin,dest:prev,stop},from,stop+320);
  }
  for(const r of b?.links||[]){
   const kind=cfg(r[2]);
   if(![sbRun,sbKnock,sbGuard].includes(kind)||r[6]<=0||r[7]<=0||r[11]<=0)continue;
   breakerState({from:r[0],end:r[9]>=0?r[9]:liveUntil,target:r[1],actor:r[3],
    kind,skill:cfg(r[8]),mask:r[12],expected:r[10],handle:r[6]});
  }
  const sbActor=data.heroNames.findIndex(k=>Replay.key(k)==='spirit_breaker');
  if(sbActor>=0)for(const states of statuses)for(const s of states){
   if(![sbRun,sbKnock,sbGuard].includes(s.kind)||s.actor!=='spirit_breaker'||s.stolen)continue;
   const from=millis(s.from);
   if(sbNative.has(s.target+':'+s.kind+':'+from))continue;
   if(s.kind===sbKnock&&!b.hits.some(h=>cfg(h[1])===sbBash&&h[2]===sbActor&&h[3]===s.target&&
      !(h[12]&(32|128))&&Math.abs(h[0]-from)<=35))continue;
   breakerState({from,end:millis(s.end),target:s.target,actor:sbActor,kind:s.kind,skill:s.skill,
    mask:s.mask,expected:finite(s.expectedEnd)?millis(s.expectedEnd)-from:0,legacy:true});
  }
  for(const c of b?.casts||[]){
   const [from,,actor,target,,,button,,tick,,flags]=c;
   if(castKey(c)!==sbPocket||!breaker(actor)||target!==actor||!(flags&256))continue;
   const redirected=b.casts.filter(a=>a!==c&&a[8]===tick&&a[0]===from&&slot(a[2])&&slot(a[3])&&
    a[2]!==actor&&a[3]!==actor&&a[11]===6&&a[7]>0&&!(a[10]&(32|128|256))&&
    (a[16]&2)&&data.teams[a[2]]!==data.teams[actor]&&
    sbRows.some(s=>s.target===a[3]&&s.actor===actor&&s.from<=from&&s.end>from));
   if(redirected.length!==1)continue;
   const original=redirected[0],key=castKey(original);
   const received=statuses[actor]?.some(s=>millis(s.from)===from&&s.actor===data.heroNames[original[2]]&&s.skill===key)||
    (data.events||[]).some(e=>e[0]===tick&&e[2]==='modifier_add'&&Replay.key(e[3])===data.heroNames[original[2]]&&
     Replay.key(e[4])===data.heroNames[actor]&&e[9]===key)||
    b.hits.some(h=>h[7]===tick&&h[2]===original[2]&&h[3]===actor&&h[8]===c[5]&&cfg(h[1])===key&&h[9]>0);
   if(!received)continue;
   index.add('sbRelay',{c,original},from,from+520);
  }
  const dragonKnight=j=>slot(j)&&Replay.key(data.heroNames[j])==='dragon_knight';
  const formCasts=(b?.casts||[]).filter(c=>castKey(c)===dkForm&&ownSpell(c,dragonKnight));
  const formsSeen=new Set();
  if(formCasts.length)effects.set(dkDragon,['古龙形态',dkForm,true]);
  function dragonForm(j,from,end,mask,normal){
   const c=formCasts.findLast(a=>a[2]===j&&Math.abs(a[0]-from)<=100);
   if(!c||formsSeen.has(c)||end<=from)return;
   const marked=statuses[j]?.some(s=>s.kind===dkBlack&&Math.abs(millis(s.from)-from)<=70&&s.skill===dkForm);
   const level=marked?4:Math.min(4,c[9]+(c[9]<4&&(c[10]&2)?1:0));
   if(level<1||level>4)return;
   formsSeen.add(c);
   index.add('dkForm',{j,c,mask,level,normal},Math.max(c[0],from),end);
  }
  for(const r of b?.links||[])if(cfg(r[2])===dkDragon&&cfg(r[8])===dkForm&&dragonKnight(r[1])&&
   r[1]===r[3]&&r[6]===r[7]&&r[6]>0&&r[11]>0)
   dragonForm(r[1],r[0],r[9]>=0?r[9]:liveUntil,r[12],r[10]);
  for(const j of new Set(formCasts.map(c=>c[2])))for(const s of statuses[j]||[])
   if(s.kind===dkDragon&&s.skill===dkForm&&s.actor==='dragon_knight'&&!s.stolen)
    dragonForm(j,millis(s.from),millis(s.end),s.mask,finite(s.expectedEnd)?millis(s.expectedEnd)-millis(s.from):0);
  const exactTimers=new Set();
  for(const [kind,[key,label,group]] of timers)effects.set(kind,[label,key,group==='buff']);
  for(const r of b?.links||[]){
   const kind=cfg(r[2]),key=cfg(r[8]),target=r[1],actor=r[3];
   if((key===eye||key===flameCloak)&&(actor!==target||r[6]!==r[7]||!(r[5]>0)))continue;
   if(!timers.has(kind)||timers.get(kind)[0]!==key||!slot(actor)||!slot(target)||!Number.isInteger(r[12])||
      ![r[6],r[7],r[11]].every(h=>Number.isInteger(h)&&h>0&&h<16777215))continue;
   const end=r[9]===-1?millis(data.duration)+1:r[9];
   if(!Number.isInteger(end)||end<=r[0])continue;
   exactTimers.add(target+':'+kind);
   index.add('timer',r,r[0],end,kind);
  }
  const clockLinks=new Set(),latches=new Map(),pullEnds=new Map();
  for(const r of b?.moves||[])if(castKey(b.casts[r[2]])===cgHook)pullEnds.set(r[2],r[1]);
  for(const r of b?.links||[]){
   const kind=cfg(r[2]),spec=clockMarks.get(kind),key=cfg(r[8]),actor=r[3],target=r[1];
   if(!spec||spec[0]!==key||data.heroNames[actor]!=='rattletrap'||!slot(target)||!Number.isInteger(r[12])||
      ![r[6],r[7],r[11]].every(h=>Number.isInteger(h)&&h>0&&h<16777215)||
      (spec[2]==='buff'||key===cgOver)&&(target!==actor||r[6]!==r[7]))continue;
   const end=r[9]===-1?Math.round(data.duration*1000)+1:r[9];
   if(!Number.isInteger(end)||end<=r[0])continue;
   clockLinks.add(target+':'+kind+':'+key);
   index.add('clockStatus',r,r[0],end,kind);
  }
  const venomNative=Array.isArray(b?.venomancerStates);
  if(venomNative)for(const [i,k] of plagueMods.entries())
   effects.set(k,[['恶性瘟疫','瘟疫传染','瘟疫扩散'][i],plague,false]);
  const clapHits=new Set();
  for(const r of b?.brewStates||[]){
   const [from,end,phase,target,actor,,,,,,copy]=r;
   if(data.teams[target]===data.teams[actor]||copy&&Replay.key(data.heroNames[target])!=='meepo')continue;
   if(phase===2)clapHits.add(actor+':'+target+':'+from);
   index.add(phase===2?'clapHit':'brewState',r,from,phase===2?from+330:end);
  }
  const baneKinds=[sleep,invulnerable,gripped,gripCopy],baneRows=b?.baneStates||[],motion=[];
  // A transfer needs a verified attack in the DEM and an exact handoff on
  // this caster's own spell. A stolen cast has a different cast and handle.
  if(baneRows.length){
   const ends=new Map(),awake=new Set(),damage=new Set(),purged=new Set(),death=new Set(),wakeTimes=new Set();
   const precise=new Set(),earlyMotionEnd=new Set();
   const token=(t,j,k,actor)=>[t,j,k,Replay.key(actor)].join(':');
   for(const r of baneRows){
    index.add('bane',r,r[0],r[1]);
    if(r[3]===0){
     ends.set([r[1],r[2],r[5]].join(':'),r);
     wakeTimes.add(r[1]);
    }
    if(slot(r[4]))precise.add(token(r[0],r[4],baneKinds[r[3]],data.heroNames[b.casts[r[2]][2]]));
   }
   for(const c of b.casts)if(castKey(c)===nightmare+'_end'&&c[11]===9)awake.add(c[0]+':'+c[5]);
   for(const e of data.events){
    const t=millis(e[1]);
    // Some motion controllers are removed before their add in the same
    // packet. Such a zero-length push must not block later sleepwalking.
    if(e[2]==='modifier_remove'&&(e[12]&16))
     earlyMotionEnd.add(token(t,data.heroNames.indexOf(Replay.key(e[4])),e[5],e[3]));
    if(!wakeTimes.has(t))continue;
    const stamp=t+':'+Replay.key(e[4]);
    if(e[2]==='death')death.add(stamp);
    else if(e[2]==='damage'&&e[6]>0)damage.add(stamp);
    else if(e[2]==='modifier_remove'&&e[5]===sleep&&(e[12]&1))purged.add(stamp);
   }
   for(const e of data.extraDamage||[])if(e[5]>0&&wakeTimes.has(millis(e[1]))&&slot(e[3]))
    damage.add(millis(e[1])+':'+Replay.key(data.heroNames[e[3]]));
   // Share the native per-serial lifetimes with the selected hero panel.
   // Keep unmatched combat entries as generic fallback for partial exports.
   for(const [j,list] of statuses.entries()){
    statuses[j]=list.filter(s=>!baneKinds.includes(s.kind)||!precise.has(token(millis(s.from),j,s.kind,s.actor)));
    motion[j]=list.filter(s=>(s.flags&16)&&!earlyMotionEnd.has(token(millis(s.from),j,s.kind,s.actor)))
     .map(s=>[millis(s.from),millis(s.end)]);
   }
   for(const r of b.moves)if(slot(r[3]))motion[r[3]].push(r);
   for(const r of baneRows)if(slot(r[4])){
    const [from,end,id,mode,target]=r,c=b.casts[id],kind=baneKinds[mode],skill=castKey(c);
    statuses[target].push({from:from/1000,end:end/1000,target,actor:data.heroNames[c[2]],kind,skill,
     expectedEnd:(from+r[9])/1000,tag:mode<2?Replay.effect[kind][0]:'魔爪',
     benefit:mode===1||mode===0&&data.teams[c[2]]===data.teams[target],flags:0,mask:r[13][3],stacks:[],bane:r});
   }
   for(const r of baneRows)if(r[12]){
    const old=ends.get([r[0],r[2],r[12]].join(':'));
    if(!old||old[6]!==r[6]||old[7]!==r[7]||old[6]===r[5])continue;
    index.add('transfer',r,r[0],Math.min(r[0]+500,r[1]),old);
    ends.delete([r[0],r[2],r[12]].join(':'));
   }
   for(const r of ends.values()){
    if(!slot(r[4]))continue;
    const stamp=r[1]+':'+Replay.key(data.heroNames[r[4]]);
    const reason=death.has(stamp)?'阵亡':purged.has(stamp)?'驱散':awake.has(r[1]+':'+r[6])?'主动解除':
     r[1]-r[0]>=r[9]-35?'醒来':damage.has(stamp)?'受伤醒来':'解除';
    index.add('wake',r,r[1],r[1]+430,reason);
   }
  }
  function baneTarget(r,t,side){
   const j=r[4],path=r[13],i=last(path,t,7);
   if(i<0||!own(j,side)&&(!visible(path[3],side)||!visible(path[i+3],side)||
      slot(j)&&(!known(j,r[0],side)||!known(j,t,side))))return null;
   return slot(j)?hero(j,t,side):path.slice(i+1,i+3);
  }
  function sleepwalk(r,t,side){
   // Require the vector order, continuous observed movement at 7.42's
   // 110 units/s and no overlapping motion controller. Never extrapolate.
   const a=r[13],i=last(a,t,7);
   if(!r[10]||!r[11]||i<14||t-a[i]>70)return null;
   let j=i-14;
   while(j>=7&&a[i]-a[j]<120)j-=7;
   const dt=a[i]-a[j],x=a[i+1]-a[j+1],y=a[i+2]-a[j+2],len=Math.hypot(x,y);
   if(dt<90||dt>230||len<dt*.095||len>dt*.125)return null;
   for(let k=j;k<=i;k+=7){
    if(!own(r[4],side)&&(!visible(a[k+3],side)||slot(r[4])&&!known(r[4],a[k],side)))return null;
    if(k===j)continue;
    const stride=Math.hypot(a[k+1]-a[k-6],a[k+2]-a[k-5]);
    if(Math.abs(stride-(a[k]-a[k-7])*.11)>1.5)return null;
   }
   if(motion[r[4]]?.some(s=>s[0]<=t&&s[1]>a[j]))return null;
   return [x/len,y/len];
  }
  function baneEffect(out,ev,t,side){
   const {row:r,kind,extra}=ev,[from,,id,mode,target,unit,source,,,normal]=r;
   const c=b.casts[id],actor=c[2],key=castKey(c),a=r[13];
   if(!p.layers.states||!allowedKey(key,actor))return;
   const point=baneTarget(r,t,side);
   if(kind==='wake'){
    // The end reason uses private combat facts and appears only at removal.
    const at=extra==='阵亡'?a.slice(-6,-4):point;
    if(at&&own(target,side)&&allowed(p,'state',sleep))
     out.baneWakes.push({key,target,point:at,reason:extra});
    return;
   }
   if(kind==='transfer'){
    if(!point||!allowed(p,'state',sleep)||!p.layers.flights||!slot(extra[4])||!slot(target))return;
    const origin=baneTarget(extra,t,side);
    if(origin&&known(extra[4],from,side))out.baneTransfers.push({key,origin,point,old:extra[4],target});
    return;
   }
   const elapsed=t-from,remaining=Math.max(0,normal-elapsed),i=last(a,t,7);
   const visibleActor=showCast(c,side,t),copy=mode===3;
   if(copy&&allowed(p,'state',gripCopy)&&i>=0&&(own(actor,side)||
      visible(a[6],side)&&visible(a[i+6],side)&&visible(c[4],side)&&known(actor,c[0],side))){
    const origin=a.slice(i+4,i+6);
    out.grips.push({key,origin,source,copy,portrait:data.heroNames[actor],elapsed,normal,
     point:allowed(p,'state',gripped)?point:null});
   }
   if(!point||!allowed(p,'state',mode<2?baneKinds[mode]:gripped))return;
   if(mode===2&&visibleActor&&out.channels.some(q=>q.cast===id&&!q.interrupted)){
    const origin=hero(actor,t,side);
    if(origin&&(own(actor,side)||visible(a[6],side)&&visible(a[i+6],side)))
     out.grips.push({key,source,copy,origin,point});
   }
   // The victim has one control clock. No information about a hidden
   // emitter's identity, position or interruption is attached to the timer.
   const type=mode===0?'sleep':mode===1?'shield':'grip',group=unit+':'+type;
   const prior=out.baneStates.get(group);
   if(prior&&prior.remaining>=remaining)return;
   const role=!visibleActor?'':unit===c[5]?'自救':data.teams[actor]===data.teams[target]?'友军':'敌人';
   out.baneStates.set(group,{key,type,target,unit,point,remaining,role:mode===0?role:'',
    direction:mode===0?sleepwalk(r,t,side):null});
  }
  const axe=j=>slot(j)&&Replay.key(data.heroNames[j])==='axe';
  const axeTaunts=new Map(),nativeAxeTaunts=new Map();
  for(const r of b?.links||[]){
   const [from,target,kind,actor,,serial,parent,source,key,end,duration,ability,mask,id]=r;
   const c=b.casts[id];
   if(castKey(c)!==axeCall||cfg(kind)!==axeTaunt||cfg(key)!==axeCall||!axe(actor)||c[2]!==actor||
      c[5]!==source||c[6]!==ability||!parent||!serial||duration<=0||Math.abs(c[0]-from)>80||
      (slot(target)?target===actor||data.teams[target]===data.teams[actor]:target!==-1))continue;
   const stop=Math.min(end<0?Infinity:end,from+duration);
   if(stop<=from)continue;
   const taunt={c,from,target,parent,mask,duration};
   index.add('axeTaunt',taunt,from,stop);
   if(!axeTaunts.has(id))axeTaunts.set(id,[]);
   axeTaunts.get(id).push(taunt);
   if(target>=0){
    if(!nativeAxeTaunts.has(target))nativeAxeTaunts.set(target,[]);
    nativeAxeTaunts.get(target).push(taunt);
   }
  }
  const seenAxeTaunt=(m,t,side)=>m.from<=t&&showCast(m.c,side,t)&&
   (own(m.target,side)||visible(m.mask,side)&&known(m.target,m.from,side)&&known(m.target,t,side));
  const silNative=Array.isArray(b?.silencerStates);
  const silencer=j=>slot(j)&&Replay.key(data.heroNames[j])==='silencer';
  const esNative=Array.isArray(b?.earthSpiritStates)&&Array.isArray(b?.earthSpiritFlows);
  const earthSpirit=j=>slot(j)&&Replay.key(data.heroNames[j])==='earth_spirit';
  const curseCastTimes=(b?.casts||[]).filter(c=>silencer(c[2])&&!(c[10]&(1|32|256))&&
   (castKey(c)===silCurse||castKey(c)===silGlobal&&(c[10]&2))).map(c=>c[0]).sort((a,b)=>a-b);
  const curseApplication=from=>{
   const i=last(curseCastTimes,from+35,1);
   return i>=0&&from-curseCastTimes[i]<=70;
  };
  const realmCasts=new Map();
  for(const c of b?.casts||[])if(castKey(c)===dzRealm&&dazzle(c[2])){
   const phase=realms.get(c[2])?.at(c[0]).find(e=>[e.row[3],e.row[4]].includes(c[5]));
   if(phase){const old=realmCasts.get(phase.row);if(!old||c[0]<old[0])realmCasts.set(phase.row,c);}
  }
  const onTongue=new Set(),lickTargets=new Map();
  const lassoTargets=new Map(),switchEnds=new Map(),stormImmune=new Map(),
   castDuration=k=>k===silGlobal?1450:k.startsWith('item_')?1450:760;
  for(const list of statuses)for(const s of list){
   if(s.bane)continue;
   const from=millis(s.from);
   if(s.stormImmunity)stormImmune.set(s.target,s.stormImmunity);
   let owner=0;
   if(Object.hasOwn(groupControl,s.kind)){
    const candidates=(correspondence.get(s.target+':'+s.kind)||[]).filter(r=>Math.abs(r[0]-from)<=70&&
     (r[3]<0||!s.actor||Replay.key(s.actor)===data.heroNames[r[3]]));
    // An aura may be removed and immediately re-applied by the same
    // thinker. Distinct serials still identify one controlling area.
    const owners=new Set(candidates.map(r=>r[4]));
    if(owners.size===1)owner=candidates[0][4];
   }
   if(enhanced&&validKey(s.kind)){
    const end=millis(finite(s.end)?s.end:data.duration);
    // Older exports identify a hero by name. They cannot distinguish
    // Geomancers. For unique heroes only, a post-splash tick is evidence
    // of burning at that instant, never a reason to backdate ignition.
    if(!s.brewNative&&s.kind===wet&&Replay.key(data.heroNames[s.target])!=='meepo'){
     const actor=data.heroNames.findIndex(k=>Replay.key(k)===Replay.key(s.actor));
     if(slot(actor)&&data.teams[actor]!==data.teams[s.target]){
      const splash=b.regions.find(r=>r[0]>=from-35&&r[0]<end&&cfg(b.casts[r[2]][1])===cinder&&
       b.casts[r[2]][2]===actor&&b.casts[r[2]][0]<=from+35&&(r[9]&2048));
      const hit=splash&&b.hits.find(h=>h[0]>splash[0]+70&&h[0]<end&&h[2]===actor&&h[3]===s.target&&
        cfg(h[1])===cinder&&h[9]>0&&!(h[12]&(32|128)));
      const normal=finite(s.expectedEnd)?millis(s.expectedEnd)-from:0;
      index.add('brewState',[from,end,0,s.target,actor,0,0,normal,s.mask,0,0,[]],from,hit?hit[0]:end);
      if(hit){
       const stop=finite(s.removed)?Math.min(millis(s.removed),end+3070):end;
       index.add('brewState',[hit[0],stop,1,s.target,actor,0,0,0,s.mask&hit[4],0,0,[]],hit[0],stop);
      }
     }
    }
    const si=silKinds.indexOf(s.kind);
    if(!silNative&&si>=0&&Replay.key(s.actor)==='silencer'&&!s.stolen&&Replay.key(data.heroNames[s.target])!=='meepo'){
     const actor=data.heroNames.findIndex(k=>Replay.key(k)==='silencer');
     const row=[from,end,si,s.target,actor,0,0,finite(s.expectedEnd)?millis(s.expectedEnd)-from:0,s.mask,0,0,[]];
     if(si!==3||curseApplication(from))index.add(si===3?'silencerCurse':'silencerState',row,from,si===3?from+330:end);
    }
    if(!esNative&&Replay.key(s.actor)==='earth_spirit'&&!s.stolen){
     const ei=s.kind===esKinds[0]?0:s.kind===esKinds[1]?1:s.kind===esKinds[2]?2:
      s.kind===esKinds[3]&&s.skill===esRoll?3:-1;
     const actor=data.heroNames.findIndex(k=>Replay.key(k)==='earth_spirit');
     if(ei>=0&&actor>=0&&end>from){
      const flags=ei===0?(s.target===actor?2:0):ei===2?(s.target===actor?1:data.teams[s.target]===data.teams[actor]?2:0):0;
      const row=[from,end,ei,s.target,actor,0,0,finite(s.expectedEnd)?millis(s.expectedEnd)-from:0,s.mask,s.mask,flags,[]];
      index.add('esState',row,from,end);
     }
    }
    if(s.lassoCast!=null){
     const c=b.casts[s.lassoCast];
     if(c[3]===s.target&&c[7]===s.handle)lassoTargets.set(s.lassoCast,s);
    }
    index.add('state',s,Math.max(0,from),end,owner);
    if(s.control&&Object.hasOwn(s.control,'removeMask')&&s.removed===s.end&&end>=from)
     index.add('controlEnd',s,end,end+450);
    if(s.switchCast!=null){
     switchEnds.set(s.switchCast,end);
     index.add('toggle',s,from+castDuration(s.skill),end,s.switchCast);
    }else if(s.openingSwitch)index.add('toggle',s,0,end,null);
    if(s.purged&&!s.quietPurge&&finite(s.removed))index.add('purge',s,millis(s.removed),millis(s.removed)+450);
   }
  }
  // Defaults are entirely versioned. Extra names (e.g. stolen abilities or
  // sub-skills absent from the hero page) require past, visible evidence.
  // Rebuild the list on opening settings, including after a backwards seek.
  function choices(seconds,side){
   const time=millis(seconds);
   const groups=new Map([...skills].map(([slot,keys])=>[slot,new Set(keys)]));
   const states=new Map(effects),items=new Set(BattleCatalog.items),flags=new Map();
   items.delete(tideFish);
   for(const c of b?.casts||[]){
    if(!Array.isArray(c)||c[0]>time||!showCast(c,side,c[0]))continue;
    const k=castKey(c);
    if(k===launchSnow&&snowLaunches.has(c)||landButton(k)||k===cgJet+'_toggle'||k===cg+'junk_mail'||k==='kunkka_return')continue;
    if(!validKey(k)||k===returnChakram||k===boomstick||k==='morphling_ebb_and_flow'||gyroMapHidden.has(k)||ioRadiusButtons.has(k)||k===nightHunter||k===resin||k===tideInnate||k===tideFish)continue;
    if(k.startsWith('item_'))items.add(k);
    else{
     // A clone can share the selected hero's name but never its handle.
     // Keep spells without a confirmed roster owner in their own group.
     const owner=slot(c[2])?c[2]:slot(c[24])?c[24]:slot(c[22])?c[22]:-1;
     if(!groups.has(owner))groups.set(owner,new Set());
     groups.get(owner).add(k);
     if(stolen(c))flags.set(owner+':'+k,true);
    }
   }
   for(const list of statuses)for(const s of list){
    if(!validKey(s.kind)||esHidden(s)||lycanAux(s.kind)||rubickAux(s.kind)||sawState(s)||wrHidden(s)||druidAux(s.kind)||snapHidden(s.kind)||morphHidden(s)||batHidden(s)||hiddenUndyingState(s.kind)||hiddenWeaverState(s.kind)||rmMapHidden(s)||centaurHidden(s)||razorAux(s.kind)||tideHidden(s)||nightMapHiddenState(s)||sdHidden(s)||gyroHiddenState(s.kind)||gyroMapHidden.has(s.skill)||gyroPulseOnly.has(s.skill)||s.skill===callDown||s.end<=s.from)continue;
    const t=millis(s.from);
    if(t>time||!stateAllowed(s,side,t)||!sourceKnown(s,side,t))continue;
    if(s.flags)flags.set(s.kind,s.flags);
    if(!states.has(s.kind)&&validKey(s.skill))states.set(s.kind,[s.tag,s.skill,s.benefit]);
   }
   return {groups,states,items,flags};
  }
  const where=new Map();
  for(const r of b?.globals||[]){
   if(!Array.isArray(r)||!globals[r[1]])continue;
   const id=r[5]+':'+globals[r[1]]+':'+(r[1]<=1||r[1]===5?r[2]:cfg(r[6])||'');
   where.set(id,where.has(id)?null:r);
  }
  for(const e of publicEvents){
   const g=e.aegis?'shield':e[2];
   if(!Object.hasOwn(globalNames,g))continue;
   const at=millis(e[1]), h=g==='aegis'?e.actor:e.target;
   const ref=where.get(e[0]+':'+g+':'+(['death','shield','aegis'].includes(g)?h:g==='roshan'?'npc_dota_roshan':g==='barracks'?data.objectives?.find(o=>o[0]===e[0]&&o[2]==='barracks'&&e.eventId?.endsWith(o[4]))?.[4]:e[4]));
   let point=ref?.[3]>0&&ref?.[4]>0?[ref[3],ref[4]]:null;
   if(!point&&g==='tower'){
    const matching=towers.filter(s=>s.publicDeath===e[1]);
    if(matching.length===1)point=[matching[0].x,matching[0].y];
   }
   const title=g==='aegis'&&e.caption?.includes('首次')?'首次持有':g==='barracks'?e.caption.replace(/被摧毁$/,''):globalNames[g];
   index.add('global',e,at,at+2100,{g,h,title,point,eventId:e.eventId});
  }
  // An ordinary death, a buyback or an Aegis never supplies this cue.
  // Match the known innate trigger to the same death tick, at the death point.
  const undead=data.heroNames.indexOf('undying');
  if(undead>=0&&b)for(const e of data.events||[]){
   if(e[2]!=='modifier_add'||e[5]!==dirgeState||e[9]!==dirge||
      Replay.key(e[3])!=='undying'||Replay.key(e[4])!=='undying')continue;
   const death=where.get(e[0]+':death:'+undead);
   if(!death||!death[3]||!death[4])continue;
   const from=Math.max(death[0],millis(e[1]));
   index.add('dirge',e,from,from+Math.min(2000,e[7]>0?millis(e[7]):2000),death.slice(3,5));
  }
  for(const r of b?.shields||[]){
   if(!Array.isArray(r)||r[1]!==0||!r[4]||!r[5])continue;
   const pickup=b.shields.find(q=>q[1]===1&&q[0]>=r[0]);
   index.add('ground',r,r[0],Math.min(r[0]+1700,pickup?.[0]??Infinity));
  }
  // A packet can contain several successful Power Treads uses and just
  // one final m_iStat. Never label an earlier use with that later value.
  const decayPackets=new Set(),ripTargets=new Map(),undyingPacket=(actor,tick,value)=>actor+':'+tick+':'+value;
  const treadPackets=new Map(),treadPacket=c=>c[8]+':'+c[5]+':'+c[6];
  for(const [i,c] of (b?.casts||[]).entries()){
   if(!Array.isArray(c)||!castKey(c))continue;
   const at=c[0];
   if(castKey(c)===firefly&&slot(c[2])){
    const trail=correspondence.get(c[2]+':modifier_'+firefly)?.find(r=>r[3]===c[2]&&r[6]===c[5]&&r[7]===c[5]&&
     r[11]===c[6]&&r[8]===c[1]&&r[0]>=at&&r[0]-at<=100&&r[10]>0&&r[10]<=60000&&r[13]>=100&&r[13]<=1500);
    if(trail)index.add('firefly',trail,trail[0],trail[0]+trail[10],i);
   }
   if(castKey(c)===lick&&slot(c[3]))lickTargets.set(c[8]+':'+c[3],c);
   if(castKey(c)===decay&&slot(c[2])&&!(c[10]&32))decayPackets.add(undyingPacket(c[2],c[8],at));
   if(castKey(c)===soulRip&&slot(c[2])&&c[7]>0&&c[7]<16777215&&!(c[10]&(32|128))){
    const id=undyingPacket(c[2],c[8],c[7]);
    ripTargets.set(id,ripTargets.has(id)?null:c);
   }
   if(castKey(c)==='item_power_treads'&&c[6]>0){
    const id=treadPacket(c),prev=treadPackets.get(id);
    if(!prev||prev[0]<=at)treadPackets.set(id,c);
   }
   // A regular Chains cast can also land between ordinary path samples.
   // Give the packet position priority at that instant only. During
   // Sleight the held position above is authoritative.
   if(b.phases&&castKey(c)===chains&&data.heroNames[c[2]]==='ember_spirit'&&
      c[5]>0&&worldPoint(c.slice(13,15))&&!steps.at(at).some(e=>e.row[2]===c[2]))
    steps.add('cast',c,at,at+1);
   index.add('cast',c,at,at+castDuration(castKey(c)),i);
  }
  // Regeneration can also come from a kill. Only an attributed purge
  // on the actual target, in the release packet, warrants a dispel cue.
  if(lickTargets.size)for(const e of data.events){
   if(e[2]!=='modifier_remove'||!(e[12]&1)||e[13]!==lick)continue;
   const target=data.heroNames.indexOf(Replay.key(e[4])),c=lickTargets.get(e[0]+':'+target),at=millis(e[1]);
   if(c&&c[0]<=at&&at-c[0]<=70)index.add('lickPurge',c,at,at+450,e[10]);
  }
  for(const a of b?.actions||[])index.add('action',a,a[0],a[0]+760);
  // An order that names the right unit type may still point to another
  // illusion or creep. Compare the first direct launch from this exact
  // caster and ability. Keep the original order and every flight intact.
  const silencerCopies=new Map();
  for(const r of b?.silencerStates||[]){
   const [from,end,kind,target,actor,,,,,,copy]=r;
   if(!silencer(actor)||data.teams[actor]===data.teams[target]||copy&&Replay.key(data.heroNames[target])!=='meepo')continue;
   if(kind!==3||curseApplication(from))index.add(kind===3?'silencerCurse':'silencerState',r,from,kind===3?from+330:end);
   if(copy&&kind===1){
    if(!silencerCopies.has(r[5]))silencerCopies.set(r[5],[]);
    silencerCopies.get(r[5]).push(r);
   }
  }
  const esMagStoneTimes=new Map();
  for(const r of b?.regions||[]){
   if(Array.isArray(r)&&castKey(b.casts[r[2]])===esMag&&(r[9]&256)&&r[3]>0){
    const prev=esMagStoneTimes.get(r[3]);
    if(prev==null||r[0]<prev)esMagStoneTimes.set(r[3],r[0]);
   }
  }
  for(const r of b?.earthSpiritStates||[]){
   const [from,end,,target,actor]=r;
   if(!earthSpirit(actor)||end<=from)continue;
   if(target>=0&&!slot(target))continue;
   index.add('esState',r,from,end);
  }
  for(const r of b?.earthSpiritFlows||[]){
   const [from,end,,kind,actor]=r;
   if(!earthSpirit(actor)||end<=from)continue;
   index.add('esFlow',r,from,end+(kind===0?480:320));
  }
  const firstLaunch=new Map();
  const firstConnection=new Map();
  const hookCatch=new Map();
  const ioFacts=new Map((b?.ioTethers||[]).map(r=>[r.slice(0,4).join(':'),r]));
  for(const r of b?.connections||[]){
   let end=r[1];
   const c=b.casts[r[2]];
   if(castKey(c)===leap){
    const charge=statuses[c[2]]?.find(s=>s.kind==='modifier_'+leap+'_charge'&&s.skill===leap&&
     Math.abs(millis(s.from)-r[0])<=70&&finite(s.removed)&&Math.abs(millis(s.removed)-end)<=70);
    if(charge)end=millis(charge.removed);
   }
   index.add('connections',r,r[0],end);
   if(!firstConnection.has(r[2]))firstConnection.set(r[2],r[0]);
  }
  // Never keep the rope after either hero was freed. A player slot
  // needs its own native serial; nonheroes use the sampled full handle.
  if(b?.windTargets?.length){
   const observed=new Map();
   for(const list of statuses)for(const s of list)if(s.windSerial){
    const key=s.handle+':'+s.windSerial;
    if(!observed.has(key))observed.set(key,[]);
    observed.get(key).push(s);
   }
   for(const r of b.windTargets){
    const [from,end,id,type,a,j,first,h,k,second]=r,c=b.casts[id];
    if(Replay.key(data.heroNames[c[2]])!=='windrunner')continue;
    // A refresh may preserve the serial while moving the reticle.
    const state=(handle,serial,target)=>observed.get(handle+':'+serial)?.find(s=>
     s.target===target&&s.windCaster===c[5]&&s.windButton===c[6]&&millis(s.from)<end&&millis(s.end)>from);
    const states=[];
    if(slot(j))states.push(state(a,first,j));
    if(type===1&&slot(k))states.push(state(h,second,k));
    if(states.some(s=>!s||s.kind!==(type===2?focusMod:wrShackleMod)))continue;
    index.add('windTarget',r,Math.max(from,...states.map(s=>millis(s.from))),
     Math.min(end,...states.map(s=>millis(s.end))),states);
   }
  }
  const exactTroll=new Set();
  for(const r of b?.links||[]){
   const mod=cfg(r[2]),k=cfg(r[8]),target=r[1],actor=r[3],from=r[0],end=r[9];
   if(!((mod===trollRoot&&k===trollRage)||(mod===trollBuff&&k===trollTrance&&target===actor))
     ||Replay.key(data.heroNames[actor])!=='troll_warlord'||end!==-1&&end<=from)continue;
   exactTroll.add(target+':'+mod);
   index.add('trollState',r,from,end>=0?end:Math.min(millis(data.duration)+1,r[10]>0?from+r[10]:Infinity));
  }
  const exactGaze=Array.isArray(b?.medusaGaze);
  if(exactGaze)for(const r of b.medusaGaze){
   const [from,end,kind,target,actor,parent,caster,serial,source,normal,tm,sm,radius,path]=r;
   const hand=v=>Number.isInteger(v)&&v>0&&v<16777215;
   const mask=v=>Number.isInteger(v)&&v>=0&&v<=15;
   const k=cfg(source);
   if(![0,1,2].includes(kind)||!(end>from)||!slot(target)||Replay.key(data.heroNames[actor])!=='medusa'||
      !hand(parent)||!hand(caster)||!Number.isInteger(serial)||!mask(tm)||!mask(sm)||!Array.isArray(path)||
      (kind===0?!(k===gaze&&target===actor&&parent===caster&&radius>=1200&&radius<=4000):
       parent===caster||![gaze,coldBlood].includes(k)||kind===2&&Replay.key(data.heroNames[target])!=='meepo'))continue;
   index.add('medusaGaze',r,from,end);
  }
  const exactWard=Array.isArray(b?.deathWards);
  const wardChannels=new Set();
  if(exactWard)for(const r of b?.channels||[]){
   const c=b.casts[r[2]];
   if(castKey(c)===deathWard&&Replay.key(data.heroNames[c[2]])==='witch_doctor')wardChannels.add(r[2]);
  }
  if(exactWard)for(const r of b.deathWards){
   if(!Array.isArray(r))continue;
   const [start,end,kind,actor,handle,x,y,normal,mask,source,track]=r;
   if(!(end>start)||![0,1].includes(kind)||!slot(actor)||Replay.key(data.heroNames[actor])!=='witch_doctor'||
     !Number.isInteger(handle)||handle<=0||handle>=16777215||![x,y].every(n=>finite(n)&&n>0&&n<32768)||
     !Array.isArray(track)||track.length%4!==0)continue;
   index.add('deathWard',r,start,end);
  }
  if(raw?.ioSpirits!==undefined){
   const bad=()=>{throw Error('战斗数据 ioSpirits 损坏，请重新解析')};
   if(!Array.isArray(raw.ioSpirits)||raw.ioSpirits.length>10000)bad();
   let samples=0;
   for(const r of raw.ioSpirits){
    if(!Array.isArray(r)||r.length!==6)bad();
    const [from,end,actor,owner,form,track]=r;
    if(!r.slice(0,5).every(Number.isSafeInteger)||from<0||end<=from||end>Math.round(data.duration*1000)+1||
       !slot(actor)||owner<=0||owner>=16777215||form<0||form>1||Replay.key(data.heroNames[actor])!=='wisp'||
       !Array.isArray(track)||track.length<3||track.length%3||track[0]!==from)bad();
    let prev=from-1;
    for(let i=0;i<track.length;i+=3){
     const t=track[i],r=track[i+1],enemy=track[i+2];
     if(++samples>400000||![t,r,enemy].every(Number.isSafeInteger)||t<=prev||t>=end||
        r<150||r>750||enemy!==0&&(enemy<150||enemy>750))bad();
     prev=t;
    }
    index.add('ioSpirits',r,from,end);
   }
  }
  for(const r of b?.heroMarks||[])index.add('heroMark',r,r[0],r[1]);
  for(const r of b?.swaps||[])index.add('swaps',r,r[0],r[1]);
  function endedEarly([from,end,id,normal,handle,,,source,tick,serial]){
   const c=b.casts[id],k=castKey(c),tolerance=k===powershot?30:80;
   if(source===-3||end-from>=normal-tolerance)return false;
   if(k!=='item_tpscroll')return true;
   // TP's cast log can trail the actual channel. Never reveal its
   // destination before the cast. At the end, require the same hero
   // and scroll to have cut short their modifier's duration as well.
   if(!slot(c[2])||!(c[5]>0&&c[5]<16777215&&handle>0&&handle<16777215&&handle===c[6]))return false;
   const links=correspondence.get(c[2]+':modifier_teleporting')||[];
   const same=links.filter(l=>l[6]===c[5]&&l[11]===handle&&l[10]===normal&&
    l[0]<=end&&Math.abs(l[0]-from)<=200&&
    (source!==-2||c[8]===tick&&l[5]===serial&&l[0]===from&&l[7]===c[5]));
   return same.length===1&&end-same[0][0]<normal-tolerance;
  }
  // Treat overlapping out/return/next-out arrows as one passage. A new
  // observed movement supersedes an older arrow only at its own start.
  const walks=new Map(),untilNextWalk=new WeakMap(),hasReturn=new Set();
  const ballFlights=new Intervals(),ballCasts=new Set();
  for(const r of b?.moves||[]){
   const k=castKey(b.casts[r[2]]);
   if(k===ball){
    const c=b.casts[r[2]];
    if(!stormCast(c)||r[3]!==c[2]||r[0]<c[0]||r[0]>=r[1]||ballCasts.has(r[2]))continue;
    ballCasts.add(r[2]);
    ballFlights.add('ball',r,r[0],r[1]);
   }else if(k!==amBlink&&(!faceless(r[3])||(k!==walk&&k!==reverse)))continue;
   if(k===reverse)hasReturn.add(r[2]);
   if(!walks.has(r[3]))walks.set(r[3],[]);
   walks.get(r[3]).push(r);
  }
  for(const records of walks.values()){
   records.sort((a,b)=>a[0]-b[0]||a[2]-b[2]);
   for(let i=1;i<records.length;i++)untilNextWalk.set(records[i-1],records[i][0]);
  }
  // The launcher button is optional. Only a movement serial on the caster
  // creates a ball, and only a friendly serial on that same cast adds a rider.
  const snowCasts=new Map(),snowLaunches=new Set(),tuskStates=new WeakSet(),tuskMotions=new Map();
  const exactTusk=(r,c)=>c&&r[8]===c[1]&&r[3]===c[2]&&c[5]===r[7]&&c[6]===r[11];
  const tuskInterval=r=>{
   const from=r[0],end=r[9]<0?Math.min(from+r[10],millis(data.duration)+1):r[9];
   // Combat time and the entity packet can be one tick apart. Keep
   // each hero's own log boundary when the same serial is corroborated.
   const state=statuses[r[1]]?.find(s=>s.kind===cfg(r[2])&&s.skill===cfg(r[8])&&
    Replay.key(s.actor)===Replay.key(data.heroNames[r[3]])&&Math.abs(millis(s.from)-from)<=70);
   if(state)tuskStates.add(state);
   return {from:state?millis(state.from):from,end:finite(state?.removed)&&Math.abs(millis(state.removed)-end)<=70?
    millis(state.removed):end};
  };
  const tuskLinks=(b?.links??[]).filter(r=>r.length===14&&slot(r[3])&&
   [snow,walrusPunch,kick,buddies].includes(cfg(r[8]))&&r[10]>0&&r[10]<=10000&&
   [r[5],r[6],r[7],r[11]].every(h=>Number.isInteger(h)&&h>0&&h<16777215));
  const snowStarts=[];
  for(const r of tuskLinks){
   const mod=cfg(r[2]),key=cfg(r[8]),{from,end}=tuskInterval(r);
   if(end<=from)continue;
   if(key===snow&&mod===roll&&r[6]===r[7]&&r[1]===r[3]){
    const cast=b.casts.findIndex(c=>exactTusk(r,c)&&Math.abs(c[0]-r[0])<=150);
    if(cast<0)continue;
    const c=b.casts[cast],start=Math.max(c[0],from);
    const button=b.casts.find(a=>castKey(a)===launchSnow&&a[5]===r[7]&&a[0]>=start&&a[0]<=end);
    if(button)snowLaunches.add(button);
    const launched=button?.[0]??(r[13]>=start&&r[13]<=end?r[13]:null);
    const ball={cast,c,actor:r[3],mask:r[12],from:start,end,launched,riders:[],victim:null};
    snowCasts.set(cast,ball);
   }else if(key===snow&&(mod===rider||mod===snowTarget))snowStarts.push({r,mod,from,end});
   else if((key===walrusPunch||key===kick)&&mod==='modifier_'+key+'_air_time'||key===snow&&mod==='modifier_stunned'){
    if(slot(r[1])&&r[1]===r[3])continue;
    index.add('tuskControl',r,from,end,key);
    if(key===kick)tuskMotions.set(r[5],{r,from,end});
   }else if(key===buddies&&mod==='modifier_'+buddies+'_pull')tuskMotions.set(r[5],{r,from,end});
  }
  for(const {r,mod,from,end} of snowStarts){
   const ball=snowCasts.get(r[13]);
   if(!ball||!exactTusk(r,ball.c)||r[6]===r[7]||from>=ball.end||end<=ball.from)continue;
   const copy=r[1]===-1,target=copy?data.heroNames.indexOf('meepo'):r[1];
   const seat={from:Math.max(ball.from,from),end:Math.min(ball.end,end),target,copy,handle:r[6],mask:r[12]};
   if(mod===snowTarget){
    if(!copy&&slot(target)&&ball.c[7]===r[6]&&ball.c[3]===target)ball.victim=seat;
   }else if(slot(target)&&data.teams[target]===data.teams[ball.actor]){
    // The passenger's release can be logged one tick after the ball
    // breaks. Keep their seat for that tick without extending the roll.
    if(end>ball.end&&end-ball.end<=70)seat.end=end;
    ball.riders.push(seat);
    if(!copy){
     if(!sheltered.has(target))sheltered.set(target,[]);
     sheltered.get(target).push([seat.from,seat.end]);
    }
   }
  }
  for(const ball of snowCasts.values())index.add('snowball',ball,ball.from,
   Math.max(ball.end,...ball.riders.map(m=>m.end)));
  for(const k of [walrusPunch,kick])effects.set('modifier_'+k+'_air_time',[k===kick?'飞踢':'击飞',k,false]);
  const twinPulls=new Map();
  for(const r of b?.moves||[]){
   const c=b.casts[r[2]],key=castKey(c);
   if(key!==kick&&key!==buddies)continue;
   const m=tuskMotions.get(r[11]);
   if(!m||!exactTusk(m.r,c)||m.r[13]!==r[2]||m.r[6]!==r[9]||m.r[1]!==r[3]||
      !worldPoint(r.slice(4,6))||!worldPoint(r.slice(6,8))||Math.abs(m.end-r[1])>70||Math.abs(m.from-r[0])>70)continue;
   const start=Math.max(c[0],m.from),row=[start,m.end,...r.slice(2)];
   if(m.end<=start)continue;
   if(key===kick){
    // The kick can kill a creep on contact. Keep its air-time trace
    // independent of the public creep layer's live health and position.
    if(r[3]===-1){
     const trace=b.regions.find(z=>z[2]===r[2]&&z[3]===r[9]&&z[15]===r[11]&&
      z[0]===r[0]&&z[1]===r[1]&&z[9]===9&&z[13]===3&&z[11].length);
     const life=trace&&data.creeps?.tracks?.find(a=>a[0]===r[9]&&a[5]<=r[0]&&a[4]>=r[0]-70);
     if(life)m.trace={path:trace[11],layer:life[2]<4?'lanes':'neutrals'};
    }
    index.add('tuskMove',row,start,m.end+360,m.r);
   }
   else if(slot(r[3])&&data.teams[r[3]]===data.teams[c[2]]){
    if(!twinPulls.has(r[2]))twinPulls.set(r[2],[]);
    twinPulls.get(r[2]).push({row,link:m.r});
   }
  }
  for(const [id,pair] of twinPulls){
   const c=b.casts[id];
   if(pair.length!==2||!pair.some(x=>x.row[9]===c[5])||!pair.some(x=>x.row[9]===c[7])||c[5]===c[7])continue;
   for(const {row,link} of pair)index.add('tuskMove',row,row[0],row[1]+360,link);
  }
  // A Relocate command point is not a successful displacement. Reserve a
  // single viewer cue for each independently witnessed phase and its own
  // passenger. Old imports without this optional stream keep their cues.
  const exactRelocates=new Set();
  for(const r of Array.isArray(b?.relocates)?b.relocates:[]){
   if(!Array.isArray(r)||r.length<18)continue;
   const [start,end,cast,phase,actor,passenger,ox,oy,dx,dy,,,normal]=r,c=b.casts[cast];
   if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<=start||
      ![0,1,2,3].includes(phase)||castKey(c)!==relocate||c[2]!==actor||Replay.key(data.heroNames[actor])!=='wisp'||
      phase!==0&&(!worldPoint([ox,oy])||!worldPoint([dx,dy])))continue;
   const pulse=phase===1||phase===3;
   exactRelocates.add(cast);
   index.add('ioRelocate',r,start,pulse?start+1040:end);
  }
  for(const r of b?.regions||[]){
   const c=b.casts[r[2]];
   if(castKey(c)!==missile||(r[9]&17)!==17||(r.length>25&&cfg(r[25])!==missileUnit)||
       !Number.isInteger(r[3])||r[3]<=0||r[3]>=16777215||!worldPoint(r.slice(4,6)))continue;
   const track=r[11],initial=r.slice(4,6);
   let moving=Infinity;
   for(let i=0;i<track.length;i+=4){
    if(track[i]<r[0]||track[i]>=r[1]||!worldPoint(track.slice(i+1,i+3)))continue;
    if(Math.hypot(track[i+1]-initial[0],track[i+2]-initial[1])>=2){moving=track[i];break}
   }
   const from=Math.max(r[0],r[14],r[22]??0),end=r[1];
   if(!(end>from))continue;
   index.add('missileUnit',r,from,end,moving);
  }
  // Index summoned tombs by full handle. The talent contributes a native
  // entity interval without inventing a cast. Never reuse a spawn timer.
  const tombs=new Map(),placedTombs=new Map();
  function addTomb(from,end,actor,handle,point,normal,mask,track){
   if(!slot(actor)||!(end>from)||!Number.isInteger(handle)||handle<=0||handle>=16777215||!worldPoint(point))return;
   const tomb={from,end,actor,handle,point,normal,mask,track,occupants:[]};
   if(!tombs.has(handle))tombs.set(handle,[]);
   tombs.get(handle).push(tomb);
   index.add('tomb',tomb,from,end);
   return tomb;
  }
  for(const z of b?.regions||[]){
   const c=b.casts[z[2]];
   if(castKey(c)!==tombstone||(z[9]&17)!==17||z.length>25&&!/^npc_dota_unit_tombstone[1-5]$/.test(cfg(z[25])))continue;
   placedTombs.set(z[2],addTomb(Math.max(z[0],z[14],c[0]),z[1],c[2],z[3],z.slice(4,6),z[7],z[8],z[11]));
  }
  for(const r of b?.deathTombs||[]){
   const death=where.get(r[2]+':death:'+r[3]);
   if(undead===r[3]&&death&&r[0]>=death[0]&&r[0]-death[0]<=100)
    addTomb(r[0],r[1],r[3],r[4],r.slice(5,7),r[7],r[8],r[10]);
  }
  for(const r of b?.links||[]){
   const mod=cfg(r[2]),target=r[1];
   if((mod!==bunkerState&&mod!==bunkerState+'_friendly')||cfg(r[8])!==tombstone||!slot(target)||!slot(r[3])||
      data.teams[target]!==data.teams[r[3]]||!(r[5]>0&&r[6]>0&&r[7]>0&&r[13]>0))continue;
   const z=tombs.get(r[13])?.find(o=>o.actor===r[3]&&o.from<=r[0]+70&&r[0]<o.end);
   if(!z)continue;
   const from=Math.max(r[0],z.from),life=b.life[target],at=last(life,from);
   if(at>=0&&life[at+1]!==1)continue;
   const end=Math.min(z.end,r[9]===-1?z.end:r[9],at>=0?life[at+2]??Infinity:Infinity);
   if(!Number.isInteger(from)||!Number.isInteger(end)||end<=from)continue;
   z.occupants.push([from,end,target]);
   if(!sheltered.has(target))sheltered.set(target,[]);
   sheltered.get(target).push([from,end]);
  }
  function tombPoint(z,t,side){
   if(!z||t<z.from||t>=z.end)return null;
   const i=last(z.track,t,4),mask=i<0?z.mask:z.track[i+3];
   if(!own(z.actor,side)&&!visible(mask,side))return null;
   return i<0?z.point:z.track.slice(i+1,i+3);
  }
  function ripTomb(c,t,side){
   const z=tombs.get(c[7])?.find(o=>o.from<=c[0]&&c[0]<o.end);
   return tombPoint(z,c[0],side)&&tombPoint(z,t,side);
  }
  // A released Powershot is a real linear launch even if the player
  // channelled only a few packets. Never classify that release as a cancel.
  const arrows=new Map(),shackleImpact=new Map();
  for(const r of b?.flights||[]){
   const c=b.casts[r[6]];
   if(r[5]===1&&cfg(r[2])===wrShackle&&castKey(c)===wrShackle&&c[5]===r[7]&&c[7]===r[8]){
    // The pursuit estimate can trail the actual control by a packet.
    // Ending a projectile early is safe only for the same primary handle.
    const hit=statuses[r[4]]?.find(s=>s.skill===wrShackle&&s.handle===r[8]&&
     millis(s.from)>=r[0]&&millis(s.from)<=r[1]+70);
    shackleImpact.set(r[6],hit?Math.min(millis(hit.from),r[1]):r[1]);
   }
   if(r[5]===2&&cfg(r[2])===powershot&&castKey(c)===powershot&&c[5]===r[7]&&r[3]===c[2])
    arrows.set(r[6],r[0]);
  }
  for(const r of b?.tideAnchors||[])index.add('tideAnchor',r,r[0],r[1]);
  for(const r of b?.links||[]){
   const mod=cfg(r[2]),sk=cfg(r[8]),actor=r[1],from=r[0];
   if(mod===tideKrakenPurge&&sk===tideKraken&&slot(actor)&&r[3]===actor&&r[6]>0&&r[6]===r[7])
    index.add('tideKrakenPurge',r,from,from+900);
   else if(mod===tideAnchorAuto&&sk===tideAnchor&&slot(actor)&&r[3]===actor&&r[6]>0&&r[6]===r[7]&&r[13]>=300&&r[13]<=2000)
    index.add('tideAnchorAuto',r,from,from+275);
  }
  const whipStrikes=new Map((b?.regions||[]).filter(z=>castKey(b.casts[z[2]])===rmWhip&&(z[9]&2048))
   .map(z=>[z[2],z[0]]));
  const sawPasses=new Intervals(),sawCasts=new Set(),sawFlights=new WeakSet();
  for(const r of b?.flights||[]){
   const k=cfg(r[2]),c=b.casts[r[6]];
   if((k!==chakram&&k!==timber)||!c||castKey(c)!==k||c[2]!==r[3]||c[5]!==r[7]||
      r[5]!==2&&!(k===chakram&&r[5]===1))continue;
   if(k===chakram){
    if(r[5]===1&&(r[8]!==c[5]||r[16]!==c[6]||r[4]!==r[3]))continue;
    // A point-blank launch and stop can share the native packet.
    // Allow its own cast tick to prove a hit without extending the flight.
    if(r[5]===2&&r[0]===r[1]&&r[0]>c[0]&&r[0]-c[0]<=70)
     sawPasses.add('instant',r,c[0],r[0],c[8]);
    sawPasses.add('pass',r,Math.max(r[0],c[0]),r[1]+1);
   }else if(r[21]===1)index.add('miss',r,r[1],r[1]+390);
   sawFlights.add(r);sawCasts.add(r[6]);
  }
  // Only an actual trigger (bit 8) can reverse a spell. Match the
  // reversed recipient, not a nearby incoming cast. A projectile can
  // arrive much later, or an extra multicast can have no new cast log.
  const returns=new Map(),returnFlights=new Map(),returnHits=new Map(),voidPackets=new Set();
  const am=data.heroNames.indexOf('antimage');
  if(am>=0&&b){
   const triggers=new Intervals(),impacts=new Intervals();
   for(const c of b.casts){
    if(castKey(c)===manaVoid)voidPackets.add(c[8]);
    if(c[2]!==am||castKey(c)!==counter||!(c[10]&256)||!slot(c[3])||c[10]&(32|128))continue;
    triggers.add('trigger',c,c[0],c[0]+71);
    returns.set(c,{keys:new Set(),flight:null});
   }
   const trigger=(at,target)=>{
    const match=triggers.at(at).filter(v=>v.row[3]===target);
    return match.length===1?match[0].row:null;
   };
   for(const f of b.flights){
    if(f[3]!==am||f[5]!==1||f[6]!==-1)continue;
    const c=trigger(f[0],f[4]);
    if(!c||c[5]!==f[7]||c[7]!==f[8])continue;
    const info=returns.get(c);
    info.keys.add(cfg(f[2]));info.flight=f;
    returnFlights.set(f,c);
    impacts.add('arrival',f,Math.max(f[0],f[1]-180),f[1]+71);
   }
   for(const list of statuses)for(const m of list){
    if(m.actor!=='antimage'||!m.skill||m.skill.startsWith('antimage_'))continue;
    const c=trigger(millis(m.from),m.target);
    if(c&&millis(m.from)===c[0])returns.get(c).keys.add(m.skill);
   }
   for(const h of b.hits){
    const k=cfg(h[1]);
    if(h[2]!==am||!slot(h[3])||k.startsWith('antimage_')||h[12]&(32|128))continue;
    const c=trigger(h[0],h[3]);
    if(c&&h[7]===c[8]&&h[8]===c[7]){
     returns.get(c).keys.add(k);returnHits.set(h,c);
    }else{
     const f=impacts.at(h[0]).find(e=>e.row[2]===h[1]&&e.row[8]===h[8]);
     if(f)returnHits.set(h,returnFlights.get(f.row));
    }
   }
  }
  const rewinds=new Map(),targetVisibleUntil=new WeakMap();
  function seenTrackingFlight(row,side,t){
   const target=row[4],from=row[0];
   if(!slot(target)||!visible(row[14],side)||!known(target,from,side)||!known(target,t,side))return false;
   if(!targetVisibleUntil.has(row)){
    let limit=row[1];
    for(let i=Replay.frameIndex(frames,from/1000)+1;i<frames.length&&frames[i][1]*1000<=limit;i++)
     if(!same(target,side)&&(Replay.visible(frames[i][2]?.[target],side)!==true||
         !known(target,millis(frames[i][1]),side))){limit=millis(frames[i][1]);break;}
    targetVisibleUntil.set(row,limit); // only ever queried by the caster's team
   }
   return t<targetVisibleUntil.get(row);
  }
  const weaver=j=>slot(j)&&Replay.key(data.heroNames[j])==='weaver';
  const validRewind=(r,c,k)=>weaver(c?.[2])&&slot(r[3])&&r[0]===r[1]&&
   r[0]>=c[0]&&r[0]-c[0]<=70&&worldPoint(r.slice(4,6))&&worldPoint(r.slice(6,8))&&
   (k===lapse?r[3]===c[2]:r[3]===c[3]&&r[3]!==c[2]&&data.teams[r[3]]===data.teams[c[2]]);
  const vengePrimary=new Map();
  for(const r of b?.flights||[]){
   const c=b.casts[r[6]];
   if(r[5]===1&&castKey(c)===vsMissile&&r[7]===c[5]&&r[8]===c[7]&&r[16]===c[6])
    vengePrimary.set(r[6],r);
  }
  const vengeSwaps=new Map(),pendingVenge=new Map();
  for(const r of b?.moves||[]){
   const c=b.casts[r[2]];
   if(castKey(c)!==vsSwap)continue;
   if(!pendingVenge.has(r[2]))pendingVenge.set(r[2],[]);
   pendingVenge.get(r[2]).push(r);
  }
  for(const [id,pair] of pendingVenge){
   const c=b.casts[id],shade=vengeShadeCast(c),owner=shade?.[3]??c[2];
   if(pair.length!==2||data.heroNames[owner]!=='vengefulspirit'||!slot(c[3])||
      c[5]===c[7]||c[10]&(1|128|256))continue;
   const a=pair.find(r=>r[9]===c[5]&&r[3]===c[2]),q=pair.find(r=>r[9]===c[7]&&r[3]===c[3]);
   const distance=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1]);
   if(!a||!q||a[0]!==q[0]||a[0]!==a[1]||q[0]!==q[1]||a[0]<c[0]||a[0]-c[0]>100||
      a[8]!==q[8]||a[8]<0||a[8]>15||
      ![a,q].every(r=>worldPoint(r.slice(4,8)))||
      distance(a.slice(4,6),q.slice(4,6))<24||
      distance(a.slice(4,6),q.slice(6,8))>72||distance(q.slice(4,6),a.slice(6,8))>72)continue;
   vengeSwaps.set(id,[a,q]);
   index.add('vengeSwap',a,a[0],a[0]+650,q);
  }
  const strikes=new Set((b?.moves||[]).filter(r=>castKey(b.casts[r[2]])===strike).map(r=>r[2]));
  const vacuumEnds=new Map();
  for(const r of b?.moves||[])if(castKey(b.casts[r[2]])===vacuum)
   vacuumEnds.set(r[2],Math.max(r[1],vacuumEnds.get(r[2])||0));
  for(const r of b?.seerUnits||[])index.add('seer',r,r[0],r[1]);
  // Attribute positive damage, including late reflections, to a single
  // release by the same real caster. Only count targets already hit.
  const echoHits=new Map(),slams=new Map();
  for(const [id,c] of (b?.casts||[]).entries())if(castKey(c)===echo&&slot(c[2])){
   if(!slams.has(c[2]))slams.set(c[2],[]);
   slams.get(c[2]).push(id);
  }
  if(slams.size)for(const h of b.hits)if(cfg(h[1])===echo&&h[9]>0&&!(h[12]&(32|128))&&
      slot(h[3])&&data.teams[h[3]]!==data.teams[h[2]]){
   const id=slams.get(h[2])?.findLast(i=>b.casts[i][0]<=h[0]);
   if(id==null||h[0]-b.casts[id][0]>1600)continue;
   if(!echoHits.has(id))echoHits.set(id,[]);
   echoHits.get(id).push(h);
  }
  const shukuchiWindows=[];
  for(const c of b?.casts||[])if(castKey(c)===shukuchi&&weaver(c[2]))shukuchiWindows.push(c);
  shukuchiWindows.sort((a,b)=>a[0]-b[0]);
  const shukuchiTimes=shukuchiWindows.map(r=>r[0]);
  const shukuchiFirst=new Map();
  for(const r of (shukuchiWindows.length?b.hits:[])){
   if(cfg(r[1])!==shukuchi||!weaver(r[2])||!slot(r[3])||r[9]<=0||r[12]&(32|128)||
       data.teams[r[2]]===data.teams[r[3]])continue;
   // The combat log may precede the same-packet cast by one tick. Each
   // real inflictor/target pair contributes only its first positive hit.
   const ref=last(shukuchiTimes,r[0]+35,1),c=shukuchiWindows[ref];
   if(!c||c[2]!==r[2]||r[0]-c[0]>4050)continue;
   const id=ref+':'+r[8],prior=shukuchiFirst.get(id);
   if(!prior||r[0]<prior[0])shukuchiFirst.set(id,r);
  }
  const shukuchiHits=new Set(shukuchiFirst.values());
  // Only group projectile handles bound to the same cast. A shard's
  // native source is a location. It is never the caster's current pin.
  const balls=new Map(),shards=new Map(),iceHits=new Map();
  for(const h of b?.hits||[])if(cfg(h[1])===splinter&&h[2]!==h[3]&&slot(h[3])&&h[9]>0&&!(h[12]&(32|128))){
   const id=h[2]+':'+h[8];
   if(!iceHits.has(id))iceHits.set(id,[]);
   iceHits.get(id).push(h);
  }
  for(const r of b?.flights||[])if(cfg(r[2])===splinter&&r[5]===1){
   const c=b.casts[r[6]];
   if(!c||c[1]!==r[2]||r[3]!==c[2]||!worldPoint(r.slice(10,12))||!r[8])continue;
   // A queued second click can name a different creep before the first
   // cast finishes. The native launch still names the actual unit.
   if(r[7]===c[5]&&r[16]===c[6]&&Math.abs(r[0]-c[0])<=100&&
      (!c[7]||r[8]===c[7]||c[3]===-1&&r[4]===-1))balls.set(r[6],r);
   else if(!r[7]&&!r[16]){
    if(!shards.has(r[6]))shards.set(r[6],[]);
    shards.get(r[6]).push(r);
   }
  }
  for(const [id,ball] of balls){
   const group=(shards.get(id)||[]).filter(f=>f[0]>=ball[0]&&f[0]-ball[0]<=1800&&f[8]!==ball[8]);
   const split=group[0],point=split?.slice(10,12);
   const grouped=split&&group.every(f=>f[0]===split[0]&&f[10]===point[0]&&f[11]===point[1]);
   const stop=grouped?split[0]:ball[1];
   if(stop>ball[0])index.add('snow',ball,ball[0],stop,{ball,point:grouped?point:null});
   if(!grouped)continue;
   index.add('burst',ball,stop,stop+300,{ball,point});
   for(const f of group)if(slot(f[4])){
    const hit=iceHits.get(f[3]+':'+f[8])?.find(h=>h[3]===f[4]&&h[0]>=stop&&Math.abs(h[0]-f[1])<=200);
    const end=hit&&f[15]!==2&&f[15]!==3?hit[0]:f[1];
    if(end>stop)index.add('snow',f,stop,end,{ball});
   }
  }
  const lastRain=new Map();
  // The same handle may receive primary and contagious together. Keep
  // the two lifetimes, but count a single recipient per application packet.
  const infections=new Map(),incoming=new Map(),primaryEnd=new Map();
  for(const r of b?.venomancerStates||[]){
   const [from,end,mode,target,actor,h,,,,,copy]=r;
   if(slot(target)&&(data.teams[actor]===data.teams[target]||copy&&data.heroNames[target]!=='meepo'))continue;
   if(mode===3){index.add('venomHit',r,from,Math.min(from+340,end),venomGale);continue}
   index.add('infection',r,from,end);
   if(!infections.has(h))infections.set(h,[]);
   infections.get(h).push(r);
  }
  for(const r of b?.plagueWards||[]){
   const [from,end,,actor,handle,x,y,,mask,,track]=r;
   index.add('plagueWard',{from,end,actor,handle,point:[x,y],mask,track},from,end);
  }
  if(venomNative)for(const f of b.flights){
   if(f[5]!==1||cfg(f[2])!==plague||f[7]===f[8])continue;
   const c=b.casts[f[6]],first=castKey(c)===plague&&c[5]===f[7]&&c[6]===f[16]&&c[2]===f[3];
   if(first)primaryEnd.set(f,f[1]);
   if(f[15]!==1&&f[15]!==4)continue;
   // Tracking end is geometric and can lag the actual impact. Require
   // the exact ability and destination handles, then a unique onset.
   const candidates=(infections.get(f[8])||[]).filter(r=>r[12]===f[16]&&r[0]>=f[0]&&
    r[0]>=f[1]-135&&r[0]<=f[1]+70);
   if(!candidates.length||candidates.some(r=>r[0]!==candidates[0][0]))continue;
   const r=candidates.find(r=>r[2]===0)||candidates[0];
   if(first&&c[2]===r[4]){
    primaryEnd.set(f,Math.min(f[1],r[0]));
    index.add('venomHit',r,r[0],Math.min(r[0]+340,r[1]),plague);
    continue;
   }
   const source=(infections.get(f[7])||[]).find(s=>s[12]===r[12]&&s[4]===r[4]&&
    s[1]<=f[0]+35&&s[1]>=f[0]-400);
   // Do not choose between two casters by proximity. Duplicate native
   // projectiles from the same carrier still get only one link.
   const id=r[5]+':'+r[0],prior=incoming.get(id);
   if(!prior||prior.f[7]!==f[7])incoming.set(id,prior===undefined?{f,r,source}:null);
  }
  for(const link of incoming.values())if(link?.source){
   const {r,f}=link;
   index.add('plagueLine',link,f[0],Math.min(r[1],r[0]+240));
  }
  function infectionPoint(r,t,side){
   const target=r[3],ally=own(target,side);
   if(!ally&&!visible(r[8],side))return null;
   if(!r[10])return known(target,r[0],side)?hero(target,t,side):null;
   const i=last(r[11],t,4);
   return i<0||!ally&&!visible(r[11][i+3],side)?null:r[11].slice(i+1,i+3);
  }
  // Both broadsides and forward cannonballs use the Ghostship skill
  // name. Filter before indexing so no display preference can revive them.
  // Older exports already have unambiguous 7.42 kinematics for the hull.
  const hulls=new Map(),anchors=new Map(),waveStarts=new Map();
  for(const f of b?.flights||[])if(cfg(f[2])===ship&&f[5]===2&&f[4]===-1&&f[9]>0){
   const c=b.casts[f[6]],speed=Math.hypot(f[12],f[13]);
   if(c&&c[1]===f[2]&&c[2]===f[3]&&slot(c[2])&&c[5]===f[7]&&c[5]>0&&c[5]<16777215&&
      c[6]>0&&c[6]<16777215&&f[1]>f[0]&&
      worldPoint(f.slice(10,12))&&Math.abs(f[16]-2000)<1&&Math.abs(speed-650)<1&&!f[14]&&!f[15])
    hulls.set(f[6]+':'+f[9],f);
  }
  // Acquisition is an event, not a held-ability interval. The result
  // is keyed by the cast, independent of any later changes in either slot.
  const acquisitions=new Map(),liftRegions=new Map();
  for(const r of b?.spellSteals||[]){
   const c=b.casts[r[1]];
   if(acquisitions.has(r[1])||data.heroNames[c[2]]!=='rubick'||r[0]-c[0]>5000)continue;
   const life=b.life[c[2]],i=last(life,r[0]);
   const death=i>=0?life[i+2]??Infinity:Infinity;
   acquisitions.set(r[1],r[0]);
   index.add('acquire',r,r[0],Math.min(death,r[0]+castDuration(steal)),c);
  }
  const creepAt=(handle,t)=>creeps?.(t,{lanes:true,neutrals:true},null,[t,0,0,handle])?.[0];
  const priorHop=new Map();
  for(const r of b?.fadeBolts||[]){
   // The target can die on this tick. Keep its category for the next
   // particle's fixed launch point without reacquiring a later lifetime.
   const prev=priorHop.get(r[1]);
   const source=prev?.target===r[2]?prev.kind:null;
   const kind=r[5]>=0?null:(creepAt(r[3],r[0])??creepAt(r[3],r[0]-1))?.kind;
   priorHop.set(r[1],{target:r[3],kind});
   index.add('fadeBolt',r,r[0],r[0]+470,{source,kind});
  }
  for(const r of b?.regions||[])if(castKey(b.casts[r[2]])===lift&&(r[9]&8)&&!(r[9]&2048))
   liftRegions.set(r[2],r);
  function rubickTarget(j,handle,mask,from,t,side,hop=false,kind=null){
   if(slot(j))return own(j,side)||visible(mask,side)&&knownDuring(j,from,t,side);
   if(hop)return kind==null?side==='all':(kind<4?p.layers.lanes:p.layers.neutrals)&&(side==='all'||visible(mask,side));
   const unit=creepAt(handle,from);
   if(!unit)return side==='all'; // no team inference for unseen summons or illusions
   if(!(unit.kind<4?p.layers.lanes:p.layers.neutrals))return false;
   return side==='all'||visible(mask,side)&&!!creeps(t,p.layers,null,[from,0,0,handle]).length;
  }
  for(const kind of ['regions','channels','flights','moves','hits'])for(const r of b?.[kind]||[]){
   if(!Array.isArray(r))continue;
   if(kind==='flights'&&cfg(r[2])===dragon){
    const c=b.casts[r[6]];
    if(castKey(c)!==dragon||r[5]!==2||r[4]!==-1||r[3]!==c[2]||r[7]!==c[5]||
       !(r[16]>0&&r[18]>0&&r[19]>0&&r[1]>c[0])||!worldPoint(r.slice(10,12)))continue;
    linaEffects.add(r[6]);
   }
   if(kind==='flights'&&cfg(r[2])===ship&&hulls.get(r[6]+':'+r[9])!==r)continue;
   if(kind==='regions'&&castKey(b.casts[r[2]])===xMark){
    const c=b.casts[r[2]];
    if(!slot(c[3])||!(c[7]>0&&c[7]<16777215)||c[7]!==r[3]||!(r[15]>0)||(r[9]&11)!==11||
       !worldPoint(r.slice(4,6)))continue;
    anchors.set(r[2],r);
   }
   if(kind==='regions'&&castKey(b.casts[r[2]])===ship){
    const hull=hulls.get(r[2]+':'+r[3]);
    if(!hull||hull[20]&4096||hull[1]!==r[0]||(r[9]&2062)!==2062||!worldPoint(r.slice(4,6))||
       !(r[6]>=450&&r[6]<2000))continue;
   }
   if(kind==='flights'&&cfg(r[2])===dagger&&r[5]===1&&(r[15]===2||r[15]===3))
    index.add('daggerEnd',r,r[1],r[1]+420);
   if(kind==='hits'&&cfg(r[1])===shrapnel){
    const id=r[2]+':'+r[8]+':'+r[13],prev=lastRain.get(id);
    lastRain.set(id,r[0]);
    if(r[0]-prev<=1100)continue;
   }
   // Combat-log damage rows for Meepos all name the selected hero.
   // Each confirmed copy instead gets its own track and disarm.
   if(kind==='hits'&&cfg(r[1])===grenade&&data.heroNames[r[3]]==='meepo')continue;
   if(kind==='regions'&&castKey(b.casts[r[2]])===assassinate&&cfg(r[25])===lock){
    const c=b.casts[r[2]];
    if(c[3]===-1&&c[7]===r[3]&&r[3]>0&&r[15]>0&&Array.isArray(r[11])&&
       (r[9]&9)===9&&[500,2000].includes(r[7])&&r[0]<=c[0]&&c[0]<r[1])
     index.add('sightCopy',r,r[0],r[1],c);
    continue;
   }
   if(kind==='regions'&&castKey(b.casts[r[2]])===grenade&&!(r[9]&2048)){
    const name=cfg(r[25]);
    if((name===knock||name===grenadeSlow)&&Array.isArray(r[11])&&r[3]>0&&r[15]>0&&(r[9]&9)===9&&r[1]>r[0])
     index.add('grenadeCopy',r,r[0],r[1]+(name===knock?360:0),name);
    continue;
   }
   if(kind==='flights'&&cfg(r[2])===splinter)continue;
   if(kind==='flights'&&cfg(r[2])===plague&&venomNative){
    if(primaryEnd.has(r))index.add(kind,r,r[0],primaryEnd.get(r));
    continue;
   }
   if(kind==='regions'&&castKey(b.casts[r[2]])===plagueWard){
    // Older exports attributed Shard summons to a recent manual Ward.
    // Their entity, position and death are reliable, the cast id is not.
    const [from,end,id,handle,x,y,,,mask,,,track]=r;
    if((r[9]&17)===17&&handle>0&&Array.isArray(track)&&cfg(r[25])==='npc_dota_'+plagueWard)
     index.add('plagueWard',{from,end,actor:b.casts[id][2],handle,point:[x,y],mask,track},from,end);
    continue;
   }
   if(kind==='regions'&&castKey(b.casts[r[2]])===kick)continue;
   if(kind==='regions'&&(!Array.isArray(r[11])||!Array.isArray(r[12])||castKey(b.casts[r[2]])===tombstone||castKey(b.casts[r[2]])===bear&&(r[9]&16)))continue;
   if(kind==='regions'){
    const c=b.casts[r[2]],key=castKey(c);
    if(key?.startsWith('marci_')&&(r[9]&2048)){
     // Native Dispose, Rebound and Unleash particles are instantaneous.
     if((r[9]&2062)===2062&&r[3]===c[5]&&r[15]>0&&r[6]>0&&r[6]<4000&&
        r[0]>=c[0]&&r[0]===r[1]&&worldPoint(r.slice(4,6)))
      index.add('impact',r,r[0],r[0]+450);
     continue;
    }
    if(key===strikeArray){
     // The entity identifies the landing site. Only its release particle
     // authorizes a flash. Never use a later particle to size the warning.
     if(!slot(c[2])||!(r[9]&1)||!worldPoint(r.slice(4,6)))continue;
     const burst=!!(r[9]&1024)&&r[18]>=c[0]&&r[6]>0&&r[6]<4000;
     const start=Math.max(c[0],r[0],r[14]),stop=burst?r[18]:r[1];
     if(start<stop&&r[21]>0&&r[21]<4000){
      index.add('strikeWarning',r,start,stop,c);
      linaEffects.add(r[2]);
     }
     if(burst){
      index.add('strikeBurst',r,r[18],r[18]+400,c);
      linaEffects.add(r[2]);
     }
     continue;
    }
    if(key===laguna){
     const reflected=cfg(r[25])===counter||cfg(r[25])==='item_lotus_orb';
     if(r[13]===3&&slot(c[2])&&r[3]>0&&(reflected?r[3]===c[5]&&slot(c[3]):!c[7]||r[3]===c[7])&&
        worldPoint(r.slice(4,6))&&worldPoint(r.slice(16,18))){
      const start=Math.max(c[0],r[0]);
      index.add('laguna',r,start,r[1]>start?r[1]:start+250,reflected);
      linaEffects.add(r[2]);
     }
     continue;
    }
    if(key===smoke)smokeCasts.add(r[2]);
    if(key===tricks){
     if(r[6]>0&&r[6]<4000&&worldPoint(r.slice(4,6))&&(r[9]&6)===6){
      trickZones.set(r[2],r);
      if(!trickChannels.has(r[2]))index.add('trickZone',r,Math.max(c[0],r[0],r[14]),r[1],c);
     }
     continue;
    }
    if(key===plasma){
     // Two thinkers can spawn together. Only their particles identify
     // separate starts and turns. Never replay a legacy summon as a ring.
     if((r[9]&30)===30&&slot(c[2])&&r[6]>0&&r[6]<4000&&r[10]>=c[0]&&r[10]<r[1]){
      const turn=r[12][0];
      if(turn>r[10]&&turn<r[1]){
       plasmaCasts.add(r[2]);
       index.add('plasma',r,r[10],r[1],turn);
      }
     }
     continue;
    }
    if(songs.has(key)){
     if((r[9]&2062)===2062&&r[0]===c[0]&&r[3]===c[5]&&slot(c[2])&&
        r[6]>0&&r[6]<4000&&worldPoint(r.slice(4,6)))index.add('song',r,r[0],r[0]+480,c);
     continue;
    }
    if(key===lick){
     const rune=cfg(r[25])==='dota_item_rune';
     if((r[9]&11)===11&&slot(c[2])&&r[0]===c[0]&&r[1]>r[0]&&r[3]>0&&r[3]<16777215&&
        c[7]===r[3]&&(!rune||c[11]===26&&c[3]===-1)&&r[7]>=100&&r[7]<=10000&&
        worldPoint(r.slice(4,6))&&worldPoint(r.slice(16,18))){
      onTongue.add(r[2]);
      // A killed creep can disappear in the release packet. Only the
      // cosmetic may complete its return using the confirmed endpoint.
      const end=slot(c[3])?r[1]:Math.max(r[1],r[0]+Math.ceil(2*lickTravel(r)+55));
      index.add('tongue',r,r[0],end,c);
     }
     continue;
    }
   }
   // Stay and return particles can be born together. The generic
   // CP0-only region then spans the returning projectile and has no
   // thinker. Keep just the native flight for this immediate turnaround.
   if(kind==='regions'&&castKey(b.casts[r[2]])===chakram&&!r[3])continue;
   if(kind==='regions'&&castKey(b.casts[r[2]])===earth&&(r[9]&72)===72){
    const c=b.casts[r[2]],at=r[10],secondary=!!(r[9]&256);
    if(r[0]<c[0]||!worldPoint(r.slice(4,6))||secondary&&(!(c[10]&4)||!(r[9]&2)))continue;
    if(r[6]>0&&r[6]<4000)index.add('earthWarning',r,Math.max(r[0],r[14],r[18]),r[1]);
    if((r[9]&128)&&at===r[1]&&r[12].length===4&&r[12][0]===at&&r[12][3]>0&&r[12][3]<4000)
     index.add('earthBurst',r,at,at+275);
    continue;
   }
   if(kind==='regions'&&castKey(b.casts[r[2]])===tbWave){
    if((r[9]&2056)===2056&&r[6]>0&&r[6]<=4000&&r[7]>0&&r[7]<=5000)
     index.add('quake',r,r[0],r[0]+r[7],tbWave);
    continue;
   }
   if(kind==='regions'&&castKey(b.casts[r[2]])===lift){
    if(r[9]&8){
     if(r[9]&2048)index.add('landing',r,r[0],r[0]+420,liftRegions.get(r[2]));
     else index.add('lift',r,r[0],r[1]);
    }
    continue;
   }
   if(kind==='regions'&&castKey(b.casts[r[2]])===fan){
    if((r[9]&2048)&&r[6]>0&&r[6]<=2000)index.add('quake',r,r[0],r[0]+r[6],fan);
    continue;
   }
   if(kind==='regions'&&(r[9]&2048)&&(cfg(r[25])===shock||castKey(b.casts[r[2]])===echo)){
    const key=cfg(r[25])===shock?shock:echo;
    index.add('quake',r,r[0],r[0]+(key===echo?1600:410),key);
    continue;
   }
   let hold=1450;
   if(kind==='moves'){
    const c=b.casts[r[2]],key=castKey(c);
    // These rows carry a motion serial. Resolve the leg and its actor
    // together in the hero rule, never through the generic endpoint.
    if(r.length===12&&['marci_grapple','marci_companion_run','enchantress_bunny_hop'].includes(key))continue;
    if(key===kick||key===buddies||key===vsSwap)continue;
    if(key===timber){
     if(r.length!==12||r[0]<c[0]||r[1]<r[0]||r[3]!==c[2]||!worldPoint(r.slice(9,11)))continue;
     hold=r[11]<0?390:0;
    }else if(key===ball||key===vortex){
     if(!stormCast(c)||!slot(r[3])||r[0]<c[0]||r[1]<=r[0]||
        !worldPoint(r.slice(4,6))||!worldPoint(r.slice(6,8))||(key===ball)!==(r[3]===c[2]))continue;
     hold=key===ball?320:0;
    }
    if(key===tidal){
     // A later blink or another motion controller can move the hero on
     // removal. Keep only displacement along this wave, never the disarm.
     const wave=b.flights.find(f=>f[6]===r[2]&&f[5]===2&&f[7]===c[5]&&f[0]<=r[0]&&r[0]<=f[1]);
     const push=b.links.find(l=>l[1]===r[3]&&l[7]===c[5]&&l[11]===c[6]&&cfg(l[8])===tidal&&
      cfg(l[2])==='modifier_knockback'&&Math.abs(l[0]-r[0])<=80&&Math.abs(l[9]-r[1])<=80);
     const dx=r[6]-r[4],dy=r[7]-r[5];
     if(!wave||!push||r[1]<=r[0]||dx*wave[12]+dy*wave[13]<=0||
        Math.abs(dx*wave[13]-dy*wave[12])>32*Math.hypot(wave[12],wave[13]))continue;
     waveStarts.set(r,push[12]);
    }
    if(key===xMark||key===tidal)hold=650;
    if(key===totem||key===vacuum)hold=0;
    if(key===blinkStrike){
     if(r[0]!==r[1]||c[2]!==r[3]||r[0]<c[0]||!worldPoint(r.slice(4,6))||
        !worldPoint(r.slice(6,8))||r[4]===r[6]&&r[5]===r[7])continue;
     const cuts=rikiCuts.get(r[3]),next=cuts[last(cuts,r[0],1)+1];
     hold=Math.min(420,(next??Infinity)-r[0]);
    }
    if(key===amBlink||key===strike)hold=600;
    if(key===cookie||key===spit)hold=380;
    if(key===bearReturn)hold=760;
    if(key===cgHook||key===cgCogs||key===blind||key===inner||key===grenade)hold=360;
    if(key===waveform||key===adaptive){
     hold=key===waveform?760:420;
     if(!(water(c[2])||stolen(c))||r[0]<c[0]||r[1]<r[0]||!worldPoint(r.slice(4,6))||!worldPoint(r.slice(6,8))||
        (key===waveform?r[3]!==c[2]:!slot(c[3])||r[3]!==c[3]||r[3]===c[2]))continue;
    }
    if(key===esSmash||key===esGrip){
     hold=650;
     if(!earthSpirit(c[2])||r[0]<c[0]||r[1]<=r[0]||!slot(r[3])||
        !worldPoint(r.slice(4,6))||!worldPoint(r.slice(6,8)))continue;
    }
    if(isLapse(key)){
     if(!validRewind(r,c,key)||rewinds.has(r[2]))continue;
     rewinds.set(r[2],r);
    }
   }
   const end=kind==='hits'?r[0]+(cfg(r[1])===axeCull&&(r[12]&axeExecute)?760:360):kind==='moves'?Math.min(Math.max(r[0],r[1])+hold,untilNextWalk.get(r)??Infinity):r[1];
   if(kind==='moves'&&castKey(b.casts[r[2]])===inner){
    // Motion packets may lead the combat clock by one simulation step.
    const state=statuses[r[3]]?.find(s=>s.kind==='modifier_'+inner+'_knockback'&&s.skill===inner&&
     millis(s.from)===r[0]&&finite(s.removed)&&Math.abs(millis(s.removed)-r[1])<=70);
    if(state){
     const stop=millis(state.removed);
     index.add(kind,[r[0],stop,...r.slice(2)],r[0],stop+hold);
     continue;
    }
   }
   index.add(kind,r,r[0],end);
   if(kind==='regions'&&castKey(b.casts[r[2]])===whirl&&(r[9]&2048))sawCasts.add(r[2]);
   if(kind==='flights'&&cfg(r[2])===cgHook&&r[5]===2)latches.set(r[6],r);
   if(kind==='regions'&&castKey(b.casts[r[2]])==='pudge_meat_hook'&&(r[9]&2048)){
    const info=hookCatch.get(r[2])||{slot:-1,handle:0,catchUnit:null};
    info.handle=r[3];
    info.catchUnit=r.length>25?cfg(r[25]):null;
    hookCatch.set(r[2],info);
   }
   if(kind==='flights'&&r[5]===2&&cfg(r[2])==='pudge_meat_hook'&&r[6]>=0&&(r[4]>=0||r[8]>0)){
    const info=hookCatch.get(r[6])||{slot:-1,handle:0,catchUnit:null};
    if(r[4]>=0)info.slot=r[4];
    if(r[8]>0)info.handle=r[8];
    hookCatch.set(r[6],info);
   }
   if(kind==='flights'&&r[5]===1&&r[6]>=0){
    const c=b.casts[r[6]];
    if(c[3]<0&&c[16]===3&&c[6]>0&&c[6]<16777215&&r[7]===c[5]&&r[16]===c[6]&&
       r[2]===c[1]&&Math.abs(r[0]-c[0])<=70){
     const first=firstLaunch.get(c);
     if(!first||r[0]<first.time)firstLaunch.set(c,{time:r[0],matches:r[8]===c[7]});
     else if(r[0]===first.time&&r[8]===c[7])first.matches=true;
    }
   }
   // A terminal particle proves an effect at a point; it does not
   // prolong the warning or identify any particular victim.
   if(kind==='regions'&&(r[9]&2048)){
    const rk=castKey(b.casts[r[2]]);
    if(rk===vacuum&&vacuumEnds.has(r[2])){
     index.add('impact',r,r[0],vacuumEnds.get(r[2]));continue;
    }
    const latch=rk===cgHook&&r[6]===0;
    index.add('impact',r,r[0],Math.max(r[0]+(rk===axeCall?575:rk===esMag||rk===esPetrify?420:275),latch?pullEnds.get(r[2])||0:0));
   }
   else if(kind==='regions'&&(r[9]&1024)&&r[6]>0&&r[18]>=r[0])index.add('impact',r,r[18],r[18]+275);
   if(kind==='channels'&&[illuminate,kisses,tricks].includes(castKey(b.casts[r[2]]))){
    continue;
   }
   const jumping=kind==='channels'&&castKey(b.casts[r[2]])===spring&&monkey(b.casts[r[2]]);
   if(kind==='channels'&&(r[3]>0||jumping)&&(end>r[0]||r[7]===-1&&end===r[0])){
    if(jumping){
     if(springEnds[r[9]]){
      const proof=Math.max(end,r[10]??end);
      index.add('springEnd',r,proof,proof+700);
     }
    }else if(castKey(b.casts[r[2]])===powershot){
     if(endedEarly(r)&&!arrows.has(r[2]))index.add('interrupted',r,end,end+550);
    }else if(castKey(b.casts[r[2]])===rmWhip&&endedEarly(r)){
     // Crack can fire a few packets after a manually stopped channel.
     // Only show the interrupt cue once the native strike window closed.
     const release=Math.abs(whipStrikes.get(r[2])-end)<=300;
     if(!release)index.add('interrupted',r,end+300,end+850);
    }else if(endedEarly(r))index.add('interrupted',r,end,end+700);
   }
  }
  function lickTravel(r){
   return Math.max(35,Math.hypot(r[16]-r[4],r[17]-r[5])*1000/r[7]);
  }
  function tongue(out,r,c,t,side){
   const [from,,cast,handle,x,y,,,mask,,,track]=r,actor=c[2],target=c[3];
   if(!allowedKey(lick)||!p.layers.flights||!showCast(c,side,t)||!hero(actor,t,side))return;
   const rune=cfg(r[25])==='dota_item_rune',self=actor===target,at=last(track,t,4);
   const tip=r.slice(16,18),origin=[x,y],elapsed=t-from;
   const travel=lickTravel(r);
   const total=self?300:travel*2+55;
   if(!rune&&elapsed>=total)return;
   const ownTarget=slot(target)&&own(target,side);
   if(!ownTarget&&(!visible(mask,side)||at>=0&&!visible(track[at+3],side)))return;
   if(slot(target)&&(!known(target,from,side)||!hero(target,t,side)))return;
   let point=at<0?tip:track.slice(at+1,at+3);
   if(!worldPoint(point))return;
   if(rune){
    if(t<r[1])out.runes.set(handle,{point,type:r[26],kind:'modifier_rune_'+(runeKinds[r[26]]||'unknown')});
    if(elapsed>=total)return;
   }
   // Creep and hero pins have their own clocks. Don't move a pin to
   // meet the tongue or infer a pull from distance and ability level.
   if(slot(target))point=hero(target,t,side);
   else if(!rune&&t<r[1]){
    const u=creeps?.(t,p.layers,null,r)[0];
    if(u)point=[u.x,u.y];
   }
   const trail=[];
   if(t<r[1]&&(rune||r[15]>0&&(!r[23]||t<r[23]))){
    trail.push(tip);
    for(let i=0;i<=at;i+=4){
     if(!ownTarget&&!visible(track[i+3],side)){trail.length=0;continue;}
     trail.push(track.slice(i+1,i+3));
    }
   }
   const stage=self?'self':elapsed<travel?'out':elapsed<travel+55?'contact':'back';
   const fraction=Math.min(1,elapsed/travel,(total-elapsed)/travel);
   const head=origin.map((v,i)=>v+(point[i]-v)*fraction);
   out.licks.push({key:lick,actor,target,handle,cast,from,origin,point,head,trail,stage,
    phase:elapsed/total,ally:slot(target)&&data.teams[actor]===data.teams[target],rune});
  }
  // Trace Wind Waker only along observed positions through the playhead.
  // A jump starts a fresh segment. Enemy paths stay private in team views.
  function windTrails(j,start,now,side,dashing=false){
   const path=paths?.[j];
   if(!path?.length||side!=='all'&&!same(j,side))return [];
   const at=sample(path,start),trails=at?[[at]]:[];
   for(let i=last(path,start,4)+4;i<path.length&&path[i]<=now;i+=4){
    // Fast remnant travel exceeds the ordinary walk threshold. Join
    // consecutive observed dash samples only, never a gap or a teleport.
    const fast=dashing&&i>=4&&path[i]-path[i-4]<=70&&
     Math.hypot(path[i+1]-path[i-3],path[i+2]-path[i-2])<=520;
    if(path[i+3]&&!fast||!trails.length)trails.push([]);
    trails.at(-1).push([path[i+1],path[i+2]]);
   }
   if(trails.length&&path[last(path,now,4)]<now)trails.at(-1).push(sample(path,now));
   return trails;
  }
  let immunity;
  function immune(j,t){
   immunity??=typeof recordedDebuffImmunity==='function'?recordedDebuffImmunity(b,statuses):[];
   return !!immunity[j]?.some(([from,end])=>from<=t&&t<end);
  }
  const active=involved(data);
  const heroRules=Array.from(active,id=>registrations.get(id)).filter(s=>s?.drawOrder!=null)
   .sort((a,b)=>a.drawOrder-b.drawOrder).map(s=>definition(s.id));
  const scenes=b?heroRules.map(rule=>rule.create({
   data,b,statuses,cfg,castKey,Intervals,hero,known,own,visible,showCast,allowedKey,allowed,p,
   millis,alive,effects,last,worldPoint,stateAllowed,sourceKnown,paths,sample,priority,category,visibleDuring:knownDuring,immune
  })).filter(Boolean):[];
  function at(seconds,side){
   const t=millis(seconds),out={badges:new Map(),purges:new Set(),casts:[],toggles:[],actions:[],areas:[],flights:[],moves:[],connections:[],hits:[],channels:[],globals:[],cards:[],ground:[],itemControls:[],trollStates:new Map(),medusaStates:new Map(),heroMarks:new Map(),missiles:[],deathWards:[],wardForms:new Map(),relocates:[],swaps:[]};
   out.baneStates=new Map();out.grips=[];out.baneTransfers=[];out.baneWakes=[];
   out.brewSpirits=[];out.brewCasts=[];out.brewControls=[];out.brewDrags=[];
   unitScene(out,t,side);
   out.remnants=[];out.bursts=[];out.chains=[];out.rifts=[];
   out.seerUnits=[];out.daggerEnds=[];
   out.snowballs=[];out.tuskCreeps=[];
   out.spellSteals=[];out.fadeBolts=[];out.lifts=[];
   out.focusTargets=[];
   out.aimBars=[];out.crosshairs=[];out.copyDisarms=[];
   out.plagueWards=[];out.plagues=new Map();out.plagueLines=[];
   out.shields=new Map();out.reflections=[];
   out.wolfForms=[];
   out.druidStates=new Map();
   if(p.layers.areas&&allowedKey(bear))out.spiritBear=bearAt(t,side);
   out.dazzleSpirits=[];out.dazzleStates=new Map();
   out.passengers=[];out.snapStuns=[];
   out.tombstones=[];out.revivals=[];out.silencerStates=new Map();out.spellAlerts=[];out.tideAnchors=[];out.krakenPurges=[];
   out.brewStates=new Map();
   out.clockStates=new Map();out.skillTimers=new Map();
   out.licks=[];out.songs=[];out.runes=new Map();
   out.iceRings=[];out.curseLines=[];
   out.splitEarth=[];out.leshAuras=[];out.stormBolts=[];
   out.earthSpiritStates=new Map();out.earthSpiritFlows=[];
   out.axeBearTaunt=null;
   const primaries=new Map(),attackers=[];
   const items=new Set(),controls=new Map();
   let shownSwitches,baneEvents;
   for(const ev of index.at(t)){
    const {kind,row:r,from,end,extra}=ev;
    if(kind==='bane'||kind==='wake'||kind==='transfer'){
     (baneEvents??=[]).push(ev);continue;
    }
    if(kind==='splitUnits'||kind==='splitReturn'||kind==='brewControl'||kind==='brewDrag'||kind==='brewLand'){
     brewScene(out,ev,t,side);continue;
    }
    if((kind==='state'||kind==='purge'||kind==='controlEnd')&&brewDetails.has(r))continue;
    if(kind==='lickPurge'){
     if(p.layers.states&&allowedKey(lick)&&showCast(r,side,t)&&hero(r[3],t,side)&&
        (own(r[3],side)||known(r[3],from,side)&&visible(extra,side)))out.purges.add(r[3]);
     continue;
    }
    if(kind==='tongue'){tongue(out,r,extra,t,side);continue}
    if(kind==='song'){
     const actor=extra[2],key=castKey(extra);
     if(!p.layers.areas||!allowedKey(key)||!showCast(extra,side,t)||!hero(actor,t,side)||
        !own(actor,side)&&!visible(r[8],side))continue;
     let beat=out.songs.find(b=>b.actor===actor&&b.from===from);
     if(!beat)out.songs.push(beat={actor,from,point:r.slice(4,6),radius:r[6],phase:(t-from)/(end-from),keys:[]});
     if(!beat.keys.includes(key))beat.keys.push(key);
     continue;
    }
    if(kind==='remnant'){
     const [start,stop,actor,handle,,normal,source,consumed,path]=r;
     if(!own(actor,side)||!p.layers.areas)continue;
     const i=last(path,Math.min(t,stop-1),4);
     if(i<0)continue;
     const point=path.slice(i+1,i+3);
     if(t>=stop){
      if(consumed&&allowedKey(activate))out.bursts.push({point,at:stop,actor,handle,radius:450});
     }else if(allowedKey(fire)){
      const trail=[];
      if(p.layers.flights)for(let n=i;n>=0&&path[n]>=t-230;n-=4)trail.unshift(path.slice(n+1,n+3));
      out.remnants.push({actor,handle,point,trail,death:source===2,remaining:Math.max(0,start+normal-t)});
     }
     continue;
    }
    if(kind==='strikeWarning'||kind==='strikeBurst'){
     const c=extra,actor=c[2],warning=kind==='strikeWarning';
     if(!p.layers.areas||!allowedKey(strikeArray)||!showCast(c,side,t)||
        !own(actor,side)&&(warning||!visible(r[8],side)||!known(actor,from,side)))continue;
     out.areas.push({key:strikeArray,actor,cast:r[2],owner:r[3],point:r.slice(4,6),
      radius:warning?r[21]:r[6],warning,from,phase:(t-from)/(end-from)});
     continue;
    }
    if(kind==='laguna'){
     const c=b.casts[r[2]],reflected=extra,actor=reflected?c[3]:c[2],target=reflected?c[2]:c[3];
     if(!p.layers.flights||!allowedKey(laguna)||!showCast(c,side,t)||!hero(actor,t,side)||
        slot(target)&&!hero(target,t,side))continue;
     if(side!=='all'&&(!c[7]||!slot(c[3])||!visible(r[8],side)||!known(c[3],c[0],side)||
        !known(c[3],from,side)||!known(c[3],t,side)))continue;
     out.areas.push({key:laguna,actor,target,cast:r[2],owner:r[3],point:r.slice(4,6),axis:r.slice(16,18),
      radius:0,reflected,from});
     continue;
    }
    if(kind==='tricks'||kind==='trickZone'){
     const c=extra,cast=r[2],actor=c[2],z=trickZones.get(cast);
     if(!allowedKey(tricks)||!showCast(c,side,t)||!alive(actor,t))continue;
     const riding=!!(z?.[9]&32),host=riding&&c[7]===z[3]?c[3]:-1;
     const i=riding?last(z[11],t,4):-1;
     if(z&&!own(actor,side)&&(!visible(z[8],side)||i>=0&&!visible(z[11][i+3],side)))continue;
     if(riding&&slot(host)&&(!known(host,from,side)||!hero(host,t,side)))continue;
     // A legacy channel can lack a zone. Its own point is useful for
     // placing the bar only, never for manufacturing an attack radius.
     const point=riding&&slot(host)?hero(host,t,side):i>=0?z[11].slice(i+1,i+3):
      z?z.slice(4,6):own(actor,side)?c.slice(13,15):null;
     if(!point||!worldPoint(point))continue;
     if(z&&p.layers.areas&&t>=z[0]&&t<z[1])out.areas.push({key:tricks,actor,cast,owner:z[3],point,radius:z[6],from});
     if(kind==='tricks'&&p.layers.states)out.channels.push({key:tricks,actor,cast,point,host,
      elapsed:t-from,normal:r[3],remaining:Math.max(0,r[3]-(t-from))});
     continue;
    }
    if(kind==='plasma'){
     const c=b.casts[r[2]],actor=c[2],point=hero(actor,t,side);
     if(!p.layers.areas||!allowedKey(plasma)||!point||!showCast(c,side,t)||
        !own(actor,side)&&!known(actor,from,side))continue;
     const returning=t>=extra,ratio=returning?(end-t)/(end-extra):(t-from)/(extra-from);
     out.areas.push({key:plasma,cast:r[2],actor,owner:r[3],point,radius:r[6]*ratio,returning,from});
     continue;
    }
    if(kind==='earthWarning'||kind==='earthBurst'){
     const c=b.casts[r[2]],impact=kind==='earthBurst',secondary=!!(r[9]&256);
     // The first warning is private. A Shard's next telegraph reveals
     // the ground position only, never the caster, heading or victims.
     if(!p.layers.areas||!allowedKey(earth)||!secondary&&!own(c[2],side))continue;
     out.splitEarth.push({key:earth,point:r.slice(4,6),radius:impact?r[12][3]:r[6],
      from,impact,warning:!impact,secondary});
     continue;
    }
    if(kind==='phase'){
     const [start,stop,actor,,handle,target,x,y,tx,ty,mask,normal,detail]=r,key=extra;
     if(key===staticLink){
      // Non-roster recipients (including illusions) have their own
      // per-packet samples. Buff and debuff expiry never extend the beam.
      const c=b.casts[detail],origin=hero(actor,t,side);
      if(!origin||!p.layers.flights||!allowedKey(key)||castKey(c)!==key||c[2]!==actor||
         !showCast(c,side,t)||!visible(mask,side)||normal<0||normal>start)continue;
      const dest=slot(target)?known(target,normal,side)&&hero(target,t,side):[tx,ty];
      if(dest&&worldPoint(dest)&&!out.connections.some(m=>m.key===key&&
         (m.actor===actor&&m.handle===handle||m.actor===target&&m.target===actor)))
       out.connections.push({key,actor,source:actor,target,cast:detail,handle,origin,dest,from:normal});
      continue;
     }
     if(key===earth){
      if(p.layers.states&&allowedKey(key)&&own(actor,side)&&hero(actor,t,side))
       out.earthWindup={key,actor,elapsed:t-start,normal};
      continue;
     }
     if(key===edict||key===nihil){
      if(!allowedKey(key)||!p.layers.areas&&!p.layers.states||
         !own(actor,side)&&(!visible(mask,side)||!known(actor,start,side)))continue;
      const death=pinnedEdicts.get(r),frozen=!!death&&death[0]<=t;
      if(frozen&&!own(actor,side))continue;
      const point=frozen?death.slice(3,5):hero(actor,t,side);
      if(!point||!worldPoint(point))continue;
      const state=key===edict?'modifier_'+edict:decrepify+'_aura';
      const timer=p.layers.states&&allowed(p,'state',state);
      const radius=p.layers.areas&&detail>0&&detail<4000?detail:0;
      if(radius||timer)out.leshAuras.push({key,actor,point,from:start,frozen,radius,
       remaining:timer&&normal>0?Math.max(0,start+normal-t):0});
      continue;
     }
     if(key===lightning){
      const previous=(detail&15)-1;
      if(!allowedKey(key)||!p.layers.flights||!worldPoint([x,y])||!worldPoint([tx,ty])||
         side!=='all'&&(!visible(mask,side)||!known(actor,start,side)||!known(actor,t,side)))continue;
      // Non-roster handles need a continuous visible track in team views.
      const shown=(j,h)=>side==='all'||(slot(j)?known(j,start,side)&&known(j,t,side):
       creeps&&creeps(t,p.layers,null,[start,stop,0,h]).length>0);
      if(!shown(previous,normal)||!shown(target,handle))continue;
      out.stormBolts.push({key,actor,target,handle,previous,automatic:!!(detail&16),from:start,
       origin:[x,y],dest:[tx,ty],fade:(t-start)/(end-start)});
      continue;
     }
     if(key===rift){
      if(!p.layers.flights||!allowedKey(key)||!own(actor,side)||!worldPoint([x,y])||!worldPoint([tx,ty]))continue;
      if(detail===1&&side!=='all'&&(!visible(mask,side)||!slot(target)||!known(target,start,side)||!known(target,t,side)))continue;
      out.rifts.push({actor,handle,target,role:detail,origin:[x,y],dest:[tx,ty]});
      continue;
     }
     if(key===charge){
      if(!allowedKey(key)||!own(actor,side))continue;
      if(detail===0&&p.layers.states&&hero(actor,t,side))out.windup={key,actor,elapsed:t-start,normal};
      if(!p.layers.flights)continue;
      if(detail===1){
       const at=Math.min(stop,t);
       for(const trail of windTrails(actor,Math.max(start,at-1150),at,side))
        if(trail.length>1)out.trails.push({key,actor,trail});
       if(t>=stop&&worldPoint([tx,ty]))out.blinks.push({key,actor,arrival:true,point:[tx,ty]});
      }
      if(detail===2){
       const copy=replicaLives.at(t).find(e=>e.row[5]===handle)?.row;
       if(!copy||!replicaPoint(copy,t,side))continue;
       const path=copy[10],trail=[];
       for(let i=last(path,t,4);i>=0&&path[i]>=Math.max(start,t-320);i-=4){
        if(path[i+3]&16||trail.length&&Math.hypot(path[i+1]-trail[0][0],path[i+2]-trail[0][1])>150)break;
        trail.unshift(path.slice(i+1,i+3));
       }
       if(trail.length>1)out.trails.push({key,actor,handle,trail});
      }
      continue;
     }
     if(key===chains){
      if(!p.layers.flights||!allowedKey(key)||!known(actor,start,side)||!known(actor,t,side)||
         !own(actor,side)&&!visible(mask,side)||!worldPoint([x,y])||!worldPoint([tx,ty]))continue;
      if(slot(target)){
       if(!known(target,start,side)||!known(target,t,side)||!alive(target,t)||
          !own(target,side)&&!visible(mask,side))continue;
       // The hero and a Tempest Double can share a combat-log name.
       // The first status may be superseded at the very same instant.
       const states=statuses[target].filter(s=>s.kind===chainsMod&&millis(s.from)===start);
       if(states.length&&!states.some(s=>millis(s.end)>t&&stateAllowed(s,side,t)))continue;
      }else if(!own(actor,side)||side!=='all'&&!visible(mask,side))continue;
      out.chains.push({actor,target,handle,from:start,origin:[x,y],dest:[tx,ty]});
      continue;
     }
     if(key===fist){
      if(!allowedKey(key)||!hero(actor,t,side)||!own(actor,side))continue;
      if(detail===0&&p.layers.areas){
       if(t<stop)out.sleight={actor,origin:[x,y],point:hero(actor,t,side)};
       else if(worldPoint([tx,ty]))out.blinks.push({actor,key,point:[tx,ty],arrival:true});
      }else if(detail===1&&p.layers.flights&&t-start<155&&worldPoint([tx,ty])){
       out.trails.push({key,actor,trail:[[tx,ty],[x,y]]});
      }else if(detail>=2&&p.layers.flights&&(side==='all'||visible(mask,side)&&
          (target<0||known(target,t,side)&&known(target,start,side)))){
       out.strike={at:start,handle,target,kind:detail,point:[tx,ty]};
      }
      continue;
     }
     if(key===activate){
      if(!p.layers.flights||!allowedKey(key)||!own(actor,side))continue;
      const ended=t>=stop,at=Math.min(t,stop);
      const pieces=windTrails(actor,Math.max(start,at-600),at,side,true);
      if(ended&&pieces.length&&worldPoint([tx,ty])){
       const piece=pieces.at(-1),tail=piece.at(-1);
       if(tail&&Math.hypot(tx-tail[0],ty-tail[1])<=520)piece.push([tx,ty]);
      }
      for(const trail of pieces)if(trail.length>1)out.trails.push({key,actor,trail});
      if(ended&&worldPoint([tx,ty]))out.blinks.push({key,actor,point:[tx,ty],arrival:true});
      continue;
     }
     if(key===guard){
      if(allowedKey(key)&&hero(actor,t,side)&&p.layers.states&&allowed(p,'state',guardMod)&&
         (own(actor,side)||visible(mask,side)&&known(actor,start,side))){
       if(!out.badges.has(actor))out.badges.set(actor,[]);
       out.badges.get(actor).push({skill:key,key:guardMod,detail:'flame-guard',rank:4,label:'烈火罩',
        remaining:normal>0?Math.max(.1,(normal-t+start)/1000).toFixed(1):null});
      }
      continue;
     }
     if(!allowedKey(key,actor)||!own(actor,side))continue;
     if(key===doppel||key===phantasm){
      const arrival=t>=stop,point=arrival?[tx,ty]:[x,y];
      if(p.layers.areas&&worldPoint(point)&&(arrival||t-start<420))
       out.blinks.push({key,actor,point,arrival});
     }else if(key===rush&&p.layers.flights&&hero(actor,t,side)){
      const trail=windTrails(actor,Math.max(start,t-380),Math.min(t,stop),side).at(-1);
      if(trail?.length>1)out.trails.push({key,actor,trail});
     }else if(key===juxta&&p.layers.states&&hero(actor,t,side)&&allowed(p,'state',juxtaMod)){
      if(!out.badges.has(actor))out.badges.set(actor,[]);
      out.badges.get(actor).push({skill:key,key:juxtaMod,detail:'pl-invisible',rank:4,label:'并列 · 隐身',
       remaining:normal>0?(Math.max(0,normal-t+start)/1000).toFixed(1):null});
     }
     continue;
    }
    if(kind==='sunder'){exchange(out,r,t,side);continue}
    if(kind==='acquire'){
     const actor=extra[2];
     if(allowedKey(steal)&&own(actor,side)&&hero(actor,t,side)&&hero(actor,from,side))
      out.spellSteals.push({actor,cast:r[1],key:cfg(r[2]),at:from});
     continue;
    }
    if(kind==='fadeBolt'){
     const c=b.casts[r[1]],actor=c[2];
     if(!p.layers.flights||!allowedKey(fadeBolt)||!showCast(c,side,t)||!known(actor,from,side)||
        !rubickTarget(r[4],r[2],r[10],from,t,side,true,extra.source)||
        !rubickTarget(r[5],r[3],r[11],from,t,side,true,extra.kind))continue;
     out.fadeBolts.push({actor,cast:r[1],source:r[2],target:r[3],origin:r.slice(6,8),dest:r.slice(8,10),
      sourceSlot:r[4],targetSlot:r[5],sourceWild:extra.source>=4,targetWild:extra.kind>=4,
      at:from,phase:(t-from)/(end-from)});
     continue;
    }
    if(kind==='lift'||kind==='landing'){
     const c=b.casts[r[2]],actor=c[2],target=c[7]===r[3]?c[3]:-1,landed=kind==='landing';
     if(!allowedKey(lift)||!showCast(c,side,t)||!known(actor,from,side)||
        !rubickTarget(target,r[3],r[8],from,t,side)||!worldPoint(r.slice(4,6)))continue;
     const z=landed?extra:r,i=z?last(z[11],t,4):-1;
     if(!own(target,side)&&i>=0&&!visible(z[11][i+3],side))continue;
     const point=landed||i<0?r.slice(4,6):z[11].slice(i+1,i+3);
     const cue={actor,target,cast:r[2],handle:r[3],point,landed};
     const canTrace=z&&z[3]===r[3]&&z[15]===r[15]&&p.layers.flights&&own(actor,side)&&
      rubickTarget(target,z[3],z[8],z[0],t,side);
     if(landed){
      if(p.layers.areas&&r[6]>0&&r[6]<=2000){cue.radius=r[6];cue.phase=(t-from)/(end-from)}
      if(canTrace&&Math.hypot(point[0]-z[4],point[1]-z[5])>=8)cue.origin=z.slice(4,6);
     }else{
      if(slot(target)&&!hero(target,t,side))continue;
      const m=last(r[12],t,4);
      let stop=from+r[7];
      if(m>=0){
       // Ally throws advertise a fresh delay when the landing point is set.
       const team=slot(target)?data.teams[target]:creepAt(r[3],from)?.team;
       if(team===data.teams[actor])stop=r[12][m]+r[12][m+3];
       if(canTrace&&worldPoint(r[12].slice(m+1,m+3)))cue.aim=r[12].slice(m+1,m+3);
      }
      if(p.layers.states&&allowed(p,'state',liftMod)){
       const remaining=Math.max(1,stop-t);
       if(slot(target))out.skillTimers.set(target+':'+liftMod,{key:lift,label:'升空',caption:true,target,from,remaining});
       else cue.remaining=remaining;
      }
     }
     if(cue.aim||cue.origin||cue.radius||cue.remaining)out.lifts.push(cue);
     continue;
    }
    if(kind==='daggerEnd'){
     // A disappearance is not proof of damage or a spell block.
     if(!p.layers.flights||!allowedKey(dagger)||!own(r[3],side)||
        side!=='all'&&(!seenTrackingFlight(r,side,from-1)||!known(r[4],from,side)||!known(r[4],t,side)))continue;
     if(!trackCache.has(r))trackCache.set(r,decode(r[13]));
     const point=sample(trackCache.get(r),from);
     if(point)out.daggerEnds.push({key:dagger,point,handle:r[9],dodged:r[15]===2});
     continue;
    }
    if(kind==='blur'){
     if(p.layers.states&&allowedKey(blur)&&allowed(p,'state',blurred)&&own(r,side)&&hero(r,t,side)){
      const marks=out.badges.get(r)||[];
      marks.push({key:blurred,skill:blur,detail:'pa-blur',label:'模糊',rank:priority(blurred),benefit:true});
      out.badges.set(r,marks);
     }
     continue;
    }
    if(kind==='seer'){
     const [,,type,actor,target,handle,original,,,value,path]=r;
     const key=[shell,wall,punch,punch,surge,punch,punch][type],i=last(path,t,4);
     if(i<0||!allowedKey(key))continue;
     const point=path.slice(i+1,i+3);
     if(type===0){
      if(!p.layers.states||!allowed(p,'state','modifier_'+shell)||!visible(path[i+3],side)||
         !own(actor,side)&&(!known(actor,from,side)||!known(actor,t,side)))continue;
      out.seerUnits.push({key,handle,point,from});
     }else if(type===4){
      if(p.layers.areas&&own(actor,side))
       out.seerUnits.push({key,handle,point,radius:value,fade:(end-t)/(end-from)});
     }else if(type===5||type===6){
      // Only an observer can identify the opposing illusion that was hit.
      if(side!=='all')continue;
      if(type===5&&p.layers.flights)out.seerUnits.push({key,handle,point,origin:path.slice(1,3),endPoint:path.slice(-3,-1)});
      if(type===6&&p.layers.states&&allowed(p,'state','modifier_stunned'))
       out.seerUnits.push({key,handle,point,actor:target,copy:data.heroNames[target],
        stun:Math.max(.1,(value-t+from)/1000).toFixed(1)});
     }else if(type===3){
      if(!p.layers.flights||!known(target,from,side)||!known(target,t,side)||!hero(target,t,side)||
         !own(actor,side)&&(!known(actor,from,side)||!known(actor,t,side))||
         !own(target,side)&&(!visible(path[3],side)||!visible(path[i+3],side)))continue;
      out.seerUnits.push({key,handle,target,point,origin:path.slice(1,3),endPoint:side==='all'?path.slice(-3,-1):point});
     }else if(p.layers.areas&&own(actor,side)){
      out.seerUnits.push({key,handle,point,actor,copy:data.heroNames[target],original,wall:value});
     }
     continue;
    }
    if(kind==='quake'){
     const c=b.casts[r[2]],actor=c[2];
     if(!p.layers.areas||!allowedKey(extra)||!showCast(c,side,t)||!worldPoint(r.slice(4,6))||
        !own(actor,side)&&(!visible(r[8],side)||!known(actor,from,side)))continue;
     const targets=new Set();
     if(extra===echo)for(const h of echoHits.get(r[2])||[])
      if(h[0]<=t&&visible(h[4],side)&&known(h[3],h[0],side)&&known(h[3],t,side))targets.add(h[3]);
     out.areas.push({key:extra,actor,cast:r[2],point:r.slice(4,6),radius:r[6],from,
      phase:(t-from)/(extra===tbWave?r[7]:extra===fan?r[6]:extra===echo?650:410),count:targets.size,impact:true});
     continue;
    }
    if(kind==='sight'||kind==='sightCopy'){
     const copy=kind==='sightCopy',actor=copy?extra[2]:r[3],target=r[1];
     if(!allowedKey(assassinate)||!p.layers.states||!copy&&!alive(target,t))continue;
     if(t<(copy?extra[0]:extra)&&known(actor,from,side)&&hero(actor,t,side))
      out.aimBars.push({key:assassinate,actor,from,elapsed:t-from,normal:copy?r[7]:r[13]});
     if(copy){
      const track=r[11],i=last(track,t,4);
      if(own(actor,side)&&visible(r[8],side)&&(i<0||visible(track[i+3],side)))
       out.crosshairs.push({key:assassinate,actor,target:-1,handle:r[3],from,point:i<0?r.slice(4,6):track.slice(i+1,i+3)});
      continue;
     }
     if(own(actor,side)&&visible(r[12],side)&&known(target,from,side)&&hero(target,t,side))
      out.crosshairs.push({key:assassinate,actor,target,from,point:hero(target,t,side)});
     continue;
    }
    if(kind==='disarmed'){
     const target=r[1];
     if(allowedKey(grenade)&&p.layers.states&&allowed(p,'state',grenadeSlow)&&
        (own(target,side)||visible(r[12],side)&&known(target,from,side))&&hero(target,t,side))
      out.skillTimers.set(target+':'+grenade,{key:grenade,target,from,label:'缴械',caption:true,
       remaining:Math.max(1,from+r[10]-t)});
     continue;
    }
    if(kind==='grenadeCopy'){
     const c=b.casts[r[2]],track=r[11],i=last(track,t,4);
     if(!allowedKey(grenade)||!showCast(c,side,t)||!visible(r[8],side)||
        i>=0&&!visible(track[i+3],side))continue;
     const point=i<0?r.slice(4,6):track.slice(i+1,i+3);
     if(extra===knock&&p.layers.flights&&i>=0&&side==='all')
      out.moves.push({key:grenade,actor:-1,handle:r[3],cast:r[2],origin:r.slice(4,6),dest:point,ended:t>=r[1]});
     if(extra===grenadeSlow&&p.layers.states&&allowed(p,'state',grenadeSlow))
      out.copyDisarms.push({key:grenade,handle:r[3],point,label:'缴械',remaining:Math.max(1,from+r[7]-t)});
     continue;
    }
    if(kind==='snowball'){
     const {actor,c,cast,launched,victim}=r,rolling=launched!=null&&launched<=t;
     if(!allowedKey(snow)||!p.layers.flights||!showCast(c,side,t)||!hero(actor,t,side)||
        !own(actor,side)&&!visible(r.mask,side))continue;
     const active=m=>m&&m.from<=t&&t<m.end;
     const passengers=[{target:actor,handle:c[5]}];
     for(const m of r.riders){
      if(!active(m)||passengers.some(v=>v.handle===m.handle)||!m.copy&&!alive(m.target,t))continue;
      if(!own(m.target,side)&&(m.copy||!visible(m.mask,side)||
         !Replay.visible(rowAt(m.target,m.from),side)||!Replay.visible(rowAt(m.target,t),side)))continue;
      passengers.push({target:m.target,handle:m.handle,copy:m.copy});
     }
     const target=active(victim)&&known(victim.target,victim.from,side)&&
      (own(victim.target,side)||visible(victim.mask,side))&&hero(victim.target,t,side)?victim.target:null;
     out.snowballs.push({key:snow,actor,cast,passengers,rolling,breaking:t>=r.end,target,point:hero(actor,t,side),
      remaining:Math.max(0,3000-(t-(rolling?launched:from))),
      trails:rolling?windTrails(actor,Math.max(launched,t-450),t,side):[]});
     continue;
    }
    if(kind==='tuskControl'){
     const key=extra,actor=r[3],target=r[1],mod=cfg(r[2]);
     if(!p.layers.states||!allowedKey(key)||!allowed(p,'state',mod)||
        !own(actor,side)&&(!visible(r[12],side)||!known(actor,from,side)||!known(actor,t,side)))continue;
     const label=key===kick?'飞踢':key===walrusPunch?'击飞':'撞晕',remaining=Math.max(0,r[10]-(t-from));
     if(slot(target)){
      if(!hero(target,t,side)||!own(target,side)&&(!visible(r[12],side)||!known(target,from,side)))continue;
      out.skillTimers.set(target+':'+key,{key,target,from,label,caption:true,remaining});
     }else if(creeps&&(side==='all'||visible(r[12],side)&&own(actor,side))&&
      creeps(t,p.layers,null,[from,end,0,r[6]]).length)out.tuskCreeps.push({key,handle:r[6],label,remaining});
     continue;
    }
    if(kind==='tuskMove'){
     const c=b.casts[r[2]],key=castKey(c),actor=r[3],ended=t>=r[1];
     if(!allowedKey(key)||!showCast(c,side,t))continue;
     const unit=slot(actor)?hero(actor,t,side):creeps?.(Math.min(t,r[1]-1),p.layers,null,[from,end,0,r[9]])[0];
     const trace=!unit&&side==='all'&&tuskMotions.get(r[11])?.trace;
     if(!unit&&(!trace||!p.layers[trace.layer]))continue;
     if(side!=='all'&&(!slot(actor)||!visible(extra[12],side)||!known(actor,from,side)||!known(actor,extra[0],side)||
        ended&&(!visible(r[8],side)||!known(actor,r[1],side)||!known(actor,extra[9],side))))continue;
     const sample=trace?last(trace.path,t,4):-1;
     const dest=ended?r.slice(6,8):slot(actor)?unit:unit?[unit.x,unit.y]:
      sample<0?r.slice(4,6):trace.path.slice(sample+1,sample+3);
     if(p.layers.flights)out.moves.push({key,actor,cast:r[2],origin:r.slice(4,6),dest,ended,handle:r[9],
      ...trace&&!ended?{airborne:true,remaining:Math.max(0,extra[10]-(t-from))}:{}});
     if(ended&&key===kick&&p.layers.areas&&r[10]>0&&r[10]<=1000)
      out.areas.push({key,actor:c[2],cast:r[2],owner:r[9],point:dest,radius:r[10],impact:true,from:r[1],phase:(t-r[1])/360});
     continue;
    }
    if(kind==='plagueWard'){
     if(!p.layers.areas||!allowedKey(plagueWard))continue;
     const point=tombPoint(r,t,side);
     if(point&&!out.plagueWards.some(w=>w.handle===r.handle))
      out.plagueWards.push({key:plagueWard,point,handle:r.handle});
     continue;
    }
    if(kind==='infection'||kind==='venomHit'){
     const [start,,mode,target,actor,handle,,normal,,sourceMask,copy]=r,key=extra||plague;
     if(!allowedKey(key))continue;
     const point=infectionPoint(r,t,side);
     if(!point)continue;
     if(kind==='venomHit'){
      if(!p.layers.flights||!known(actor,from,side)||!known(actor,t,side)||!own(actor,side)&&!visible(sourceMask,side))continue;
      if(!out.hits.some(h=>h.key===key&&h.handle===handle&&h.at===start))
       out.hits.push({key,point,actor,target:copy?-1:target,handle,at:start,phase:(t-from)/(end-from)});
      continue;
     }
     if(!p.layers.states||!allowed(p,'state',plagueMods[mode]))continue;
     const prior=out.plagues.get(handle);
     if(!prior||prior.from<start||prior.from===start&&mode<prior.mode)
      out.plagues.set(handle,{key,mode,target,handle,point,copy:!!copy,from:start,
       label:'恶性瘟疫',remaining:normal>0?Math.max(0,normal-(t-start)):0});
     continue;
    }
    if(kind==='plagueLine'){
     if(!p.layers.flights||!allowedKey(plague))continue;
     const {source,f,r:dest}=r,arrived=t>=dest[0];
     // Unselected carriers have no independent vision samples in
     // transit. Only their own team knows both endpoints throughout.
     if(side!=='all'&&(!visible(f[14],side)||!(own(source[3],side)&&own(dest[3],side))&&
        (source[10]||dest[10]||!known(source[3],from,side)||!known(source[3],t,side)||
         !seenTrackingFlight(f,side,Math.min(t,f[1]-1)))))continue;
     if(arrived&&!infectionPoint(dest,t,side))continue;
     if(!trackCache.has(f))trackCache.set(f,decode(f[13]));
     const path=trackCache.get(f),i=path&&!own(dest[3],side)?last(path,t,4):-1;
     const head=arrived?infectionPoint(dest,dest[0],side):
      i>=0&&i+4<path.length&&!known(dest[3],path[i+4],side)?path.slice(i+1,i+3):sample(path,t);
     if(head)out.plagueLines.push({key:plague,source:f[7],handle:f[8],from,origin:f.slice(10,12),head,arrived});
     continue;
    }
    if(kind==='gobble'||kind==='snapStun'){
     const actor=r[3],key=cfg(r[8]);
     if(!p.layers.states||!own(actor,side)||!allowedKey(key)||!showCast(extra,side,t))continue;
     if(kind==='gobble'){
      if(hero(actor,t,side)&&(!slot(extra[3])||alive(extra[3],t)))
       out.passengers.push({key,actor,target:extra[3],handle:extra[7],remaining:Math.max(0,r[10]-(t-from))});
     }else if(allowed(p,'state','modifier_stunned',1))out.snapStuns.push(r[6]);
     continue;
    }
    if(kind==='winter'){
     const {c,primary,r:link,state}=r,target=link[1],key=primary?frozen:forced;
     if(!allowedKey(curse)||!allowed(p,'state',key)||!hero(target,t,side)||
        !own(target,side)&&(!visible(link[12]??state?.mask,side)||!known(target,from,side)))continue;
     if(primary){
      primaries.set(c,target);
      if(p.layers.areas)out.iceRings.push({key:curse,target,point:hero(target,t,side),radius:link[13]>=525&&link[13]<=2000?link[13]:525});
     }else attackers.push({c,target});
     if(p.layers.states)out.skillTimers.set(target+':'+key,{key:curse,target,from,caption:true,
      label:primary?'冰冻':'强攻',remaining:primary&&link[10]>0?Math.max(1,c[0]+link[10]-t):0});
     continue;
    }
    if(kind==='snow'||kind==='burst'){
     const {ball,point}=extra,c=b.casts[ball[6]],first=r===ball,actor=c[2],target=r[4];
     if(!allowedKey(splinter)||!p.layers.flights||!own(actor,side)||!showCast(c,side,t))continue;
     const moving=first&&kind==='snow',atPivot=moving?t:from;
     let current;
     if(side!=='all'){
      if(slot(ball[4])){
       if(!seenTrackingFlight(ball,side,Math.min(atPivot,ball[1]-1)))continue;
       current=hero(ball[4],atPivot,side);
      }else{
       const u=creeps?.(atPivot,p.layers,null,[ball[0],0,0,ball[8]])?.[0];
       if(u)current=[u.x,u.y];
      }
      if(!current||!first&&(!seenTrackingFlight(r,side,Math.min(t,r[1]-1))||!known(target,t,side)))continue;
     }
     if(kind==='burst'){
      if(p.layers.areas)out.iceRings.push({key:splinter,actor,cast:ball[6],handle:ball[9],point,phase:(t-from)/(end-from),
       radius:ball[17]>=500&&ball[17]<=2000?ball[17]:500});
      continue;
     }
     if(!trackCache.has(r))trackCache.set(r,decode(r[13]));
     const path=trackCache.get(r),origin=r.slice(10,12);
     const follow=when=>{
      const progress=(when-from)/(end-from);
      // In team views aim only at the currently observed pivot. Observer
      // paths retain their native curvature and meet the actual split.
      if(first&&current)return origin.map((x,i)=>x+(current[i]-x)*progress);
      const at=from+progress*(r[1]-from),i=last(path,at,4);
      if(first&&point){
       const pos=sample(path,at),lastPoint=sample(path,r[1]);
       if(pos&&lastPoint)return pos.map((x,i)=>x+(point[i]-lastPoint[i])*progress);
      }
      if(side!=='all'&&i>=0&&i+4<path.length&&slot(target)&&!known(target,path[i+4],side))return path.slice(i+1,i+3);
      return sample(path,at);
     };
     const head=path&&follow(t),tail=path&&follow(Math.max(from,t-150));
     if(head&&tail)out.flights.push({key:splinter,actor,target,from,origin,head,tail,cast:r[6],
      handle:r[9],targetHandle:slot(target)?0:r[8],shard:!first,attack:false});
     continue;
    }
    if(kind==='dkForm'){
     const {j,c,mask,level,normal}=r;
     if(p.layers.states&&allowedKey(dkForm,j,c)&&allowed(p,'state',dkDragon)&&hero(j,t,side)&&showCast(c,side,t)&&
        (own(j,side)||visible(mask,side)&&known(j,from,side))){
      const id=j+':'+dkDragon;
      if(!out.skillTimers.has(id)||out.skillTimers.get(id).from<=from)
       out.skillTimers.set(id,{key:dkForm,target:j,from,level,label:dkNames[level],caption:true,remaining:normal>0?Math.max(1,normal-(t-from)):0});
     }
     continue;
    }
    if(kind==='sbPrep'||kind==='sbJump'){
     const j=r[2],key=sbNet;
     if(!allowedKey(key,j)||!hero(j,t,side))continue;
     if(kind==='sbPrep'){
      if(p.layers.states&&own(j,side))
       out.channels.push({key,actor:j,sbPrep:true,from,elapsed:t-from,normal:r[11],remaining:Math.max(0,r[11]-(t-from))});
     }else if(p.layers.flights&&own(j,side)&&known(r[5],from,side)&&known(r[5],t,side))
      out.moves.push({key,actor:j,cast:r[11],origin:r.slice(6,8),dest:r.slice(8,10),ended:true});
     continue;
    }
    if(kind==='sbState'||kind==='sbPush'){
     const {target,actor,kind:key,skill,mask,expected}=r;
     if(!hero(target,t,side)||!allowedKey(skill,actor)||!own(target,side)&&(!visible(mask,side)||!known(target,from,side)))continue;
     if(kind==='sbPush'){
      if(!p.layers.flights||!own(actor,side)||!knownDuring(target,Math.max(0,from-1),t,side))continue;
      const dest=t>=r.stop?r.dest:hero(target,t,side);
      if(dest&&Math.hypot(dest[0]-r.origin[0],dest[1]-r.origin[1])>=9&&
        !out.moves.some(m=>m.key===skill&&m.actor===target))out.moves.push({key:skill,actor:target,source:actor,from,origin:r.origin,dest,ended:t>=r.stop});
      continue;
     }
     const reveal=own(actor,side)||visible(mask,side)&&known(actor,from,side)&&known(actor,t,side);
     if(!p.layers.states||!allowed(p,'state',key,key===sbKnock?1:0)||!reveal&&key!==sbKnock)continue;
     const label=key===sbKnock?'眩晕':key===sbRun?'冲刺':'位面空洞',id=target+':'+key;
     const remaining=expected>0?Math.max(1,expected-(t-from)):0;
     if(!out.skillTimers.has(id)||out.skillTimers.get(id).from<=from)
      out.skillTimers.set(id,{key:reveal?skill:null,target,from,caption:key===sbKnock||key===sbRun,label,remaining});
     if(key===sbRun&&p.layers.flights&&own(actor,side)){
      const trail=windTrails(actor,Math.max(from,t-450),t,side,true).at(-1)||[];
      if(trail.length>1)out.trails.push({key:sbCharge,actor,trail});
     }
     continue;
    }
    if(kind==='sbRelay'){
     const {c,original}=r,actor=c[2],target=original[3];
     if(p.layers.flights&&own(actor,side)&&allowedKey(sbPocket,actor,c)&&known(target,from,side)&&known(actor,from,side)){
      const origin=hero(target,t,side),dest=hero(actor,t,side);
      if(origin&&dest)out.connections.push({key:sbPocket,actor,target,origin,dest,from,cast:b.casts.indexOf(c),redirect:true});
     }
     continue;
    }
    if(kind==='alchMix'){
     const {j,mask,begin,cast}=r;
     if(p.layers.states&&allowedKey(alchMix,j,begin)&&hero(j,t,side)&&showCast(begin,side,t)&&
        (own(j,side)||visible(mask,side)&&known(j,from,side)))
      out.channels.push({key:alchMix,actor:j,cast,alch:true,
       elapsed:t-from,normal:5000,remaining:Math.max(0,5500-(t-from)),danger:t-from>=5000});
     continue;
    }
    if(kind==='alchBurst'){
     const {j,point,mask,key,target,c,cast,self,radius}=r;
     if(p.layers.areas&&allowedKey(key,j,c)&&(own(j,side)||showCast(c,side,t)&&visible(mask,side)&&
        known(j,from,side)&&known(j,t,side)&&(self||slot(target)&&known(target,from,side)&&known(target,t,side))))
      out.areas.push({key,actor:j,cast,point,radius,impact:true,self,from,phase:(t-from)/(end-from)});
     continue;
    }
    if(kind==='timer'){
     const target=r[1],actor=r[3],[key,label]=timers.get(extra);
     if(!p.layers.states||!allowedKey(key)||!allowed(p,'state',extra)||!hero(target,t,side)||
        !own(target,side)&&(!visible(r[12],side)||!known(target,from,side))||
        !own(actor,side)&&(!known(actor,from,side)||!known(actor,t,side)))continue;
     const id=target+':'+extra,old=out.skillTimers.get(id);
     const remaining=Math.max(0,r[10]-(t-from));
     if(key===eye&&old){
      // One icon, one clock per active modifier serial, earliest first.
      old.clocks=(old.clocks||[old.remaining]).concat(remaining).sort((a,b)=>a-b);
     }else if(!old||old.from<=from)out.skillTimers.set(id,{key,label,target,from,remaining});
     continue;
    }
    if(kind==='clockStatus'){
     const target=r[1],actor=r[3],[key,label]=clockMarks.get(extra);
     if(!p.layers.states||!allowedKey(key)||!allowed(p,'state',extra)||!hero(target,t,side)||
        !own(target,side)&&(!visible(r[12],side)||!known(target,from,side)))continue;
     const reveal=own(actor,side)||visible(r[12],side)&&known(actor,from,side)&&known(actor,t,side);
     if(!reveal&&target===actor)continue;
     const id=target+':'+(reveal?key:'control'),old=out.clockStates.get(id);
     if(!old||old.from<=from)out.clockStates.set(id,{key:reveal?key:null,target,from,
      label:reveal?label:'受控',remaining:Math.max(0,r[10]-(t-from)),hot:extra==='modifier_rattletrap_overheated'});
     continue;
    }
    if(kind==='dazzleProjection'){
     const [, ,actor,body,soul,phase,normal]=r;
     const key=phase===2?dzRealm:dzSpirit;
     if(!allowedKey(key,actor)||!(phase===0?p.layers.states:p.layers.flights)||!alive(actor,t))continue;
     // The travelling return has no world-vision stream. Enemies may
     // see a native spirit while it's independently visible, not its path
     // to an unseen body, or an observer-only endpoint.
     if(!own(actor,side)&&(phase!==0||!spiritSeen(r,t,side)))continue;
     const anchor=dzSample(r,t,1),ghost=dzSample(r,t,4);
     if(!ghost||!anchor)continue;
     const bodyPoint=own(actor,side)||visible(anchor.mask,side)&&known(actor,t,side)?anchor.point:null;
     const offset=phase===1?4:1,start=phase===0?null:dzSample(r,from,offset,false)?.point;
     const trail=[];
     if(phase!==0){
      for(let i=0;i<r[7].length&&r[7][i]<=t;i+=7){
       const point=r[7].slice(i+offset,i+offset+2),prev=trail.at(-1);
       if(!prev||point[0]!==prev[0]||point[1]!==prev[1])trail.push(point);
      }
      const head=phase===1?ghost.point:anchor.point,prev=trail.at(-1);
      if(!prev||head[0]!==prev[0]||head[1]!==prev[1])trail.push(head);
     }
     out.dazzleSpirits.push({actor,soul,phase,key,point:ghost.point,body:bodyPoint,start,trail,
      remaining:phase===0?Math.max(0,normal-(t-from)):0,from});
     continue;
    }
    if(kind==='brewState'||kind==='clapHit'){
     const [start,stop,mode,target,actor,handle,,normal,mask,sourceMask,copy,samples]=r;
     const hit=kind==='clapHit',key=hit?clap:cinder;
     if(!allowedKey(key,actor)||!(hit?p.layers.areas:p.layers.states&&allowed(p,'state',wet)))continue;
     if(!own(target,side)&&!visible(mask,side))continue;
     let point;
     if(copy){
      const j=last(samples,t,4);
      if(j<0||!own(target,side)&&(t>=stop||!visible(samples[j+3],side)))continue;
      point=hit?samples.slice(1,3):samples.slice(j+1,j+3);
     }else{
      if(!known(target,start,side)||!known(target,t,side))continue;
      point=hero(target,hit?start:t,side);
     }
     if(!point)continue;
     if(hit){
      if(!own(actor,side)&&(!visible(sourceMask,side)||!known(actor,start,side)||!known(actor,t,side)))continue;
      out.hits.push({key,actor,target:copy?-1:target,handle,point,at:start,phase:(t-start)/(end-start)});
     }else{
      const id=handle||'hero:'+target,prior=out.brewStates.get(id);
      if(!prior||prior.from<=start)out.brewStates.set(id,{key,target,handle,copy:!!copy,point,from:start,
       burning:mode===1,remaining:Math.max(0,normal-(t-start))});
     }
     continue;
    }
    if(kind==='esState'){
     const [start,,mode,target,actor,handle,,normal,tMask,,flags,samples]=r,key=esSkills[mode];
     if(!allowedKey(key,actor)||!p.layers.states||!allowed(p,'state',esKinds[mode],mode===1?4:0))continue;
     const stone=mode===2&&!!(flags&4);
     let point;
     if(stone){
      const j=last(samples,t,4);
      if(j<0)continue;
      if(!own(actor,side)&&(!visible(tMask,side)||!visible(samples[j+3],side)||
          !known(actor,start,side)||!known(actor,t,side)))continue;
      point=samples.slice(j+1,j+3);
     }else{
      const ownTarget=own(target,side);
      if(!ownTarget&&!visible(tMask,side))continue;
      if(!known(target,start,side)||!known(target,t,side)||!alive(target,t))continue;
      point=hero(target,t,side);
     }
     if(!point)continue;
     const remaining=normal>0?Math.max(0,normal-(t-start)):0;
     const id=(stone?'stone:'+handle:'hero:'+target)+':'+mode,prior=out.earthSpiritStates.get(id);
     if(!prior||prior.from<start||prior.from===start&&remaining>prior.remaining){
      const label=mode===0?(flags&2?'磁化自身':'磁化'):mode===1?(flags&1?'磁化沉默':'地磁沉默'):
       mode===2?(stone?'残岩魔咒':flags&1?'石化自身':flags&2?'石化队友':'石化'):'翻滚眩晕';
      out.earthSpiritStates.set(id,{key,mode,target,actor,handle,stone,flags,point,from:start,normal,remaining,label});
     }
     continue;
    }
    if(kind==='esFlow'){
     const [start,stop,castId,mode,actor,handle,prepEnd,stoneAt,outcome,mask,x0,y0,x1,y1,samples]=r;
     const key=mode===0?esRoll:mode===1?esSmash:esGrip,c=b.casts[castId];
     if(!p.layers.flights||!allowedKey(key,actor)||!showCast(c,side,t))continue;
     const ownActor=own(actor,side);
     if(!ownActor&&!visible(mask,side))continue;
     const pts=[];
     for(let j=0;j<samples.length&&samples[j]<=t;j+=4){
      if(!ownActor&&!visible(samples[j+3],side))continue;
      const pt=[samples[j+1],samples[j+2]],prev=pts.at(-1);
      if(!prev||prev[0]!==pt[0]||prev[1]!==pt[1])pts.push(pt);
     }
     if(mode===0){
      const livePt=t<stop?hero(actor,t,side):null;
      if(livePt){
       const prev=pts.at(-1);
       if(!prev||Math.hypot(prev[0]-livePt[0],prev[1]-livePt[1])>=1)pts.push(livePt);
      }
      if(!pts.length)continue;
      const phase=t<prepEnd?'prep':t<stop?'roll':'done';
      const enhanced=stoneAt>=0&&t>=stoneAt;
      const stonePoint=enhanced&&x1>0&&y1>0?[x1,y1]:null;
      const aim=x0>0&&y0>0?[x0,y0]:null;
      const prepNominal=600;
      const prepRemaining=phase==='prep'?Math.max(0,prepNominal-(t-start)):0;
      const prepProgress=phase==='prep'?Math.min(1,Math.max(0,(t-start)/prepNominal)):1;
      out.earthSpiritFlows.push({key,mode,cast:castId,actor,handle,from:start,end:stop,phase,enhanced,
       stoneAt:enhanced?stoneAt:-1,stonePoint,aim,outcome:t>=stop?outcome:-1,
       prepRemaining,prepProgress,points:pts,fade:t>=stop?Math.min(1,(t-stop)/480):0});
     }else{
      if(!pts.length)continue;
      const done=t>=stop;
      out.earthSpiritFlows.push({key,mode,cast:castId,actor,handle,from:start,end:stop,done,
       outcome:done?outcome:-1,origin:[x0,y0],head:pts.at(-1),points:pts,
       fade:done?Math.min(1,(t-stop)/320):0});
     }
     continue;
    }
    if(kind==='silencerState'||kind==='silencerCurse'){
     const [start,,mode,target,actor,handle,,normal,mask,,copy,samples]=r,key=silSkills[mode];
     if(!allowedKey(key,actor)||kind==='silencerCurse'&&!p.layers.areas||
         kind==='silencerState'&&(!p.layers.states||!allowed(p,'state',silKinds[mode])))continue;
     const ownTarget=own(target,side);
     if(!ownTarget&&!visible(mask,side))continue;
     let point;
     if(copy){
      const j=last(samples,t,4);
      if(j<0||!ownTarget&&!visible(samples[j+3],side))continue;
      point=(mode===3?samples.slice(1,3):samples.slice(j+1,j+3));
     }else{
      if(!known(target,from,side)||!known(target,t,side))continue;
      // A curse cue is anchored to the application packet, not the
      // target's later position. Live states still require a live pin.
      point=hero(target,mode===3?from:t,side);
     }
     if(!point)continue;
     if(kind==='silencerCurse'){
      if(!known(actor,from,side)||!known(actor,t,side))continue;
      const victim=copy?-1:target;
      if(!out.hits.some(h=>h.key===key&&h.target===victim&&h.handle===handle&&h.at===start))
       out.hits.push({key,point,actor,target:victim,handle,at:start,phase:(t-from)/(end-from)});
     }else{
      const id=(copy?'copy:'+handle:'hero:'+target)+':'+mode,prior=out.silencerStates.get(id);
      if(!prior||prior.from<=start)out.silencerStates.set(id,{key,mode,target,handle,copy:!!copy,point,from:start,
       label:silLabels[mode],remaining:normal>0?Math.max(0,normal-(t-start)):0});
     }
     continue;
    }
    if(kind==='tideAnchor'){
     const [, ,castId,actor,target,handle,,,normal,anchorMask,targetMask,track]=r;
     if(!p.layers.areas||!allowedKey(tideDead,actor))continue;
     const i=last(track,t,5);
     if(i<0)continue;
     const point=[track[i+1],track[i+2]],mask=track[i+3],hp=track[i+4];
     const ownCast=own(actor,side),ownTarget=own(target,side);
     if(!ownCast&&!visible(mask,side))continue;
     const targetPoint=hero(target,t,side);
     const showTimer=(ownCast||ownTarget||visible(anchorMask,side)&&visible(targetMask,side))&&normal>0;
     const remaining=showTimer?Math.max(0,normal-(t-from)):0;
     out.tideAnchors.push({key:tideDead,cast:castId,actor,target:targetPoint?target:-1,handle,point,
      targetPoint:targetPoint||null,hp,maxHp:16,remaining,normal:showTimer?normal:0,from});
     continue;
    }
    if(kind==='tideKrakenPurge'){
     const actor=r[1],mask=r[12];
     if(!p.layers.states||!allowedKey(tideKraken,actor)||!alive(actor,t)||!known(actor,t,side))continue;
     if(!own(actor,side)&&(!visible(mask,side)||!known(actor,from,side)))continue;
     const entry={key:tideKraken,actor,at:from,purged:!!r[13],phase:(t-from)/(end-from)};
     const prev=out.krakenPurges.findIndex(q=>q.actor===actor);
     if(prev<0)out.krakenPurges.push(entry);else if(from>=out.krakenPurges[prev].at)out.krakenPurges[prev]=entry;
     continue;
    }
    if(kind==='tideAnchorAuto'){
     const actor=r[1],radius=r[13],mask=r[12];
     if(!p.layers.areas||!allowedKey(tideAnchor,actor))continue;
     if(!own(actor,side)&&(!visible(mask,side)||!known(actor,from,side)||!known(actor,t,side)))continue;
     const point=hero(actor,from,side)??hero(actor,t,side);
     if(!point)continue;
     if(!out.areas.some(a=>a.key===tideAnchor&&a.actor===actor&&Math.abs(a.from-from)<=70))
      out.areas.push({key:tideAnchor,actor,cast:-1,owner:r[6],point,radius,impact:true,auto:true,phase:(t-from)/(end-from),from});
     continue;
    }
    if(kind==='firefly'){
     const actor=r[3];
     if(!p.layers.areas||!allowedKey(firefly)||!own(actor,side))continue;
     // Fire remains on the ground through the original expiry. Stop
     // extending it on death, even when buyback happens within the spell.
     const life=b.life[actor],next=last(life,from)+2;
     const death=life[next+1]===0?life[next]:Infinity;
     const until=Math.min(t,death-1,r[9]>=0?r[9]-1:Infinity);
     if(until<from)continue;
     const trails=windTrails(actor,from,until,side);
     if(trails[0]?.length)out.areas.push({key:firefly,cast:extra,actor,point:trails[0][0],trails,radius:r[13],from});
     continue;
    }
    if(kind==='dirge'){
     if(!alive(undead,t)&&p.layers.states&&allowedKey(dirge)&&allowed(p,'state',dirgeState)&&
        (own(undead,side)||visible(r[10],side)&&known(undead,from,side)&&known(undead,t,side)))
      out.revivals.push({key:dirge,actor:undead,point:extra,at:from});
     continue;
    }
    if(kind==='tomb'){
     if(!p.layers.areas||!allowedKey(tombstone))continue;
     const point=tombPoint(r,t,side);
     if(!point)continue;
     const ownTomb=own(r.actor,side);
     const occupant=ownTomb&&p.layers.states&&allowed(p,'state',bunkerState)?
      r.occupants.find(([a,b,j])=>a<=t&&t<b&&alive(j,t))?.[2]:null;
     // Hide the start time of a tomb first seen through fog. A future
     // destruction packet may remove it early, never shorten its clock.
     const remaining=(ownTomb||visible(r.mask,side))&&r.normal>0?Math.max(0,r.normal-(t-from)):0;
     out.tombstones.push({key:tombstone,handle:r.handle,point,remaining,occupant:occupant??null});
     continue;
    }
    if(kind==='ioRelocate'){
     const [start,end,cast,phase,actor,passenger,ox,oy,dx,dy,,,normal,,px0,py0,px1,py1]=r;
     if(!own(actor,side)||!allowedKey(relocate,actor)||!alive(actor,t))continue;
     const origin=worldPoint([ox,oy])?[ox,oy]:null,dest=worldPoint([dx,dy])?[dx,dy]:null;
     const confirmed=passenger!==actor&&slot(passenger)&&data.teams[actor]===data.teams[passenger]&&
      worldPoint([px0,py0])&&worldPoint([px1,py1])?passenger:null;
     if(phase===0){
      // Use a live hero position for the bar. The destination is omitted
      // if the player double-clicked or an order could not be observed.
      out.channels.push({key:relocate,actor,cast,dest:p.layers.areas?dest:null,
       elapsed:t-start,normal,remaining:normal>0?Math.max(0,normal-t+start):null});
     }else if(phase!==2||p.layers.areas){
      out.relocates.push({actor,cast,phase,origin,dest,passenger:confirmed,at:start,
       remaining:phase===2&&normal>0?Math.max(0,normal-t+start):null});
     }
     continue;
    }
    if(kind==='missileUnit'){
     const c=b.casts[r[2]],actor=c[2];
     if(!p.layers.flights||!allowedKey(missile,actor))continue;
     const track=r[11],lastPoint=last(track,t,4),mask=lastPoint>=0?track[lastPoint+3]:r[8];
     if(!own(actor,side)&&!visible(mask,side))continue;
     const point=lastPoint>=0?track.slice(lastPoint+1,lastPoint+3):r.slice(4,6);
     if(!worldPoint(point))continue;
     // Only use the roster slot backed by the selected full entity handle.
     // An unresolved illusion or creep is not its owner's current portrait.
     const reveal=showCast(c,side,t),target=c[3];
     const life=b.life[target],latest=life?last(life,t):null;
     // A respawn must not reconnect the old missile to the new life.
     const originalLife=latest==null||latest<0||life[latest]<=c[0];
     const dest=originalLife&&c[7]>0&&c[7]<16777215&&(c[16]&1)&&reveal&&
       (own(actor,side)||known(target,c[0],side))?hero(target,t,side):null;
     const past=last(track,t-100,4),tail=past>=0?track.slice(past+1,past+3):r.slice(4,6);
     out.missiles.push({key:missile,cast:reveal?r[2]:null,handle:r[3],point,
      moving:t>=extra,tail:worldPoint(tail)&&own(actor,side)?tail:null,
      dest:dest&&worldPoint(dest)?dest:null});
     continue;
    }
    if(kind==='trollState'){
     const target=r[1],actor=r[3],mod=cfg(r[2]),k=cfg(r[8]);
     if(!p.layers.states||!allowedKey(k,actor)||!hero(target,t,side)||
         !allowed(p,'state',mod)||!known(target,from,side))continue;
     // Visible victim may reveal it is rooted, but never identify a hidden attacker.
     const reveal=own(actor,side)||known(actor,from,side)&&known(actor,t,side);
     if(!reveal&&mod!==trollRoot)continue;
     const label=mod===trollRoot?'缠绕':'战斗专注',nominal=reveal?r[10]:0;
     const mark={key:reveal?k:null,target,reveal,label,normal:nominal,remaining:Math.max(0,nominal-(t-from)),from};
     const id=target+':'+mod,prior=out.trollStates.get(id);
     if(!prior||prior.from<=from)out.trollStates.set(id,mark);
     continue;
    }
    if(kind==='ioSpirits'){
     const actor=r[2],track=r[5],i=last(track,t,3);
     if(i<0||!p.layers.areas||!allowedKey(ioSpirits,actor))continue;
     const ownOrbit=own(actor,side);
     let radius=ownOrbit?track[i+1]:track[i+2];
     if(!radius)continue;
     // Interpolate only adjacent native samples for the caster/all view.
     // A gap, a reset or the opposing side never borrows a future radius.
     if(ownOrbit&&i+3<track.length){
      const dt=track[i+3]-track[i],change=track[i+4]-radius;
      if(dt>0&&dt<=70&&Math.abs(change)<=25)radius+=change*(t-track[i])/dt;
     }
     const point=hero(actor,t,side);
     if(!point)continue;
     out.areas.push({key:ioSpirits,actor,owner:r[3],point,radius,shape:1,orbit:true,from});
     continue;
    }
    if(kind==='medusaGaze'){
     const [, ,type,target,actor,handle,,,source,normal,mask,sourceMask,radius,track]=r;
     const k=cfg(source),state=type===0?gazeSelf:stone;
     if(!allowedKey(k,actor))continue;
     const reveal=own(actor,side)||visible(sourceMask,side)&&known(actor,from,side)&&known(actor,t,side);
     let point,copy=false;
     if(type===2){
      const i=last(track,t,4); copy=true;
      if(i<0||!own(target,side)&&(!visible(mask,side)||!visible(track[i+3],side)))continue;
      point=track.slice(i+1,i+3);
      if(!point.every(x=>finite(x)&&x>0&&x<32768))continue;
     }else{
      if(!own(target,side)&&(!visible(mask,side)||!known(target,from,side)))continue;
      point=hero(target,t,side);
     }
     if(!point||type===0&&!reveal)continue;
     if(type===0&&p.layers.areas)out.areas.push({key:gaze,actor,point,radius,cast:-1,from});
     if(!p.layers.states||!allowed(p,'state',state))continue;
     const remaining=Math.max(0,normal-(t-from)),label=type===0?'石化凝视':'石化';
     const id=handle+':'+type,prior=out.medusaStates.get(id);
     if(!prior||prior.from<=from)out.medusaStates.set(id,{key:reveal?k:null,state,target,handle,copy,point,
      reveal,label,normal,remaining,from});
     continue;
    }
    if(kind==='deathWard'){
     const [,,type,actor,handle,x,y,normal,initial,source,track]=r;
     const form=type===1;
     const i=last(track,t,4),mask=i>=0?track[i+3]:initial,point=i>=0?track.slice(i+1,i+3):[x,y];
     if(!point.every(n=>finite(n)&&n>0&&n<32768))continue;
     const folded=own(actor,side)||visible(source,side)&&known(actor,from,side);
     const visibleWard=own(actor,side)||visible(mask,side);
     // Filtering an anonymous enemy summon must not disclose its variant.
     const key=form&&folded?switcheroo:deathWard,enabled=allowedKey(key,actor);
     const canShowForm=folded&&visibleWard;
     if(form)out.wardForms.set(actor,{point:canShowForm?point:null,enabled:canShowForm&&enabled,
      key:canShowForm?key:null,handle:canShowForm?handle:0,remaining:canShowForm?Math.max(0,normal-(t-from)):0,
      normal:canShowForm?normal:0});
     if(!visibleWard||!enabled||form&&folded)continue;
     out.deathWards.push({key,form:form&&folded,actor:folded?actor:-1,handle,point,
      remaining:form&&folded?Math.max(0,normal-(t-from)):0});
     continue;
    }
    if(kind==='windTarget'){
     const [,,cast,type,,source,,handle,target,,path]=r,c=b.casts[cast],key=castKey(c),actor=c[2];
     if(!p.layers.states||!allowedKey(key)||!allowed(p,'state',type===2?focusMod:wrShackleMod)||
        !showCast(c,side,t)||extra.some(s=>!stateAllowed(s,side,t)))continue;
     const i=last(path,t,7);
     if(i<0)continue;
     const endpoint=(j,offset)=>{
      if(!own(j,side)&&(!visible(path[i+offset+2],side)||!visible(path[offset+2],side)||
         slot(j)&&!known(j,from,side)))return null;
      return slot(j)?hero(j,t,side):path.slice(i+offset,i+offset+2);
     };
     if(!own(actor,side)&&(type===0||!known(actor,from,side)))continue;
     const origin=endpoint(source,1);
     // The tree has no point-vision mask. Only draw it on the
     // caster's team or in observer view, with the actual victim.
     const dest=type===0?path.slice(4,6):endpoint(target,4);
     if(!origin||!dest)continue;
     if(type===2)out.focusTargets.push({key,actor,cast,target,handle,point:dest});
     else out.connections.push({key,actor,cast,source,target,handle,origin,dest,from,tree:type===0});
     continue;
    }
    if(kind==='wolfPrep'){
     const target=r[1],key=castKey(extra);
     if(p.layers.states&&allowedKey(key)&&allowed(p,'state',wolfForm)&&hero(target,t,side)&&
        showCast(extra,side,t)&&(own(target,side)||visible(r[12],side)&&known(target,from,side)))
      out.wolfForms.push({key,target,prep:true,elapsed:t-from,normal:r[10],remaining:Math.max(0,r[10]-t+from)});
     continue;
    }
    if(kind==='heroMark'){
     const actor=r[2],key=r[3]===0?perch:swap;
     // The observer's true position and disguise must stay private.
     if(!p.layers.states||!own(actor,side)||!allowedKey(key)||!hero(actor,t,side))continue;
     let marks=out.heroMarks.get(actor);
     if(!marks)out.heroMarks.set(actor,marks=[]);
     if(!marks.includes(r[3]))marks.push(r[3]);
     continue;
    }
    if(kind==='swaps'){
     if(own(r[3],side)&&allowedKey(swap)&&hero(r[3],t,side))
      out.swaps.push({key:swap,actor:r[3],origin:r.slice(4,6),dest:r.slice(6,8)});
     continue;
    }
    if(kind==='global'){
     if(allowed(p,'global',extra.g))out.globals.push({...extra,at:from});
     continue;
    }
    if(kind==='action'){
     // Keep autocast and passive triggers private, even if the hero is visible.
     const key=cfg(r[1]),actor=r[2];
     if(key===shredder||gyroPulseOnly.has(key)||!allowedKey(key)||side!=='all'&&!same(actor,side))continue;
     const point=hero(actor,t,side);
     if(point)out.actions.push({key,actor,point,at:from,type:r[5]});
     continue;
    }
    if(kind==='ground'){
     if(visible(r[6],side)&&allowed(p,'global','aegis'))out.ground.push(r.slice(4,6));
     continue;
    }
    if(kind==='toggle'&&r.skill===burn)continue;
    if(kind==='toggle'){
     const key=r.skill,actor=r.target,item=key.startsWith('item_');
     if(key===splitShot||key===restoration||gyroPulseOnly.has(key)||!allowedKey(key)||!stateAllowed(r,side,t)||!r.openingSwitch&&!showCast(b.casts[extra],side,t))continue;
     const point=hero(actor,t,side);
     if(!point)continue;
     if(item)items.add(actor+':'+key);
     out.toggles.push({key,actor,point,item,cast:extra});
     continue;
    }
    if((kind==='state'||kind==='purge')&&(r.kind===lock||r.skill===grenade&&(r.kind===knock||r.kind===grenadeSlow)))continue;
    if(kind==='state'&&r.skill===assassinate&&r.kind==='modifier_stunned'){
     if(!p.layers.states||!allowedKey(assassinate)||!allowed(p,'state',r.kind,r.flags)||
        !stateAllowed(r,side,t)||!own(r.target,side)&&!sourceKnown(r,side,t))continue;
     const id=r.target+':'+assassinate,remaining=finite(r.expectedEnd)?Math.max(1,millis(r.expectedEnd)-t):0;
     if(!out.skillTimers.has(id)||out.skillTimers.get(id).remaining<remaining)
      out.skillTimers.set(id,{key:assassinate,target:r.target,from,label:'眩晕',caption:true,remaining});
     continue;
    }
    if(kind==='state'&&(r.kind===dkDragon||r.kind===dkBlack||r.skill===dkGround||r.skill===dkBreath)&&
       r.actor==='dragon_knight'&&!r.stolen)continue;
    if(kind==='state'&&[sbRun,sbKnock,sbGuard,'modifier_spirit_breaker_planar_pocket_aura'].includes(r.kind)&&
       r.actor==='spirit_breaker'&&!r.stolen)continue;
    if(kind==='state'&&r.skill===alchRage&&r.kind==='modifier_'+alchRage&&alchemist(r.target)&&r.actor==='alchemist'){
     const id=r.target+':'+r.kind;
     if(!exactTimers.has(id)&&p.layers.states&&allowedKey(alchRage)&&allowed(p,'state',r.kind,r.flags)&&
        stateAllowed(r,side,t)&&hero(r.target,t,side)&&(own(r.target,side)||sourceKnown(r,side,t)))
      out.skillTimers.set(id,{key:alchRage,label:'化学狂暴',target:r.target,from,
       remaining:finite(r.expectedEnd)?Math.max(0,millis(r.expectedEnd)-t):0});
     continue;
    }
    if(kind==='state'&&((r.kind===alchMixMod&&mixStates.has(r.target))||r.skill===alchAcid||r.skill==='alchemist_berserk_potion'))continue;
    if(kind==='state'&&venomNative&&plagueMods.includes(r.kind))continue;
    if(kind==='state'&&(r.kind==='modifier_'+edict||r.kind===decrepify+'_aura'||
       r.kind==='modifier_'+nova||r.kind.startsWith('modifier_'+lightning)||r.skill==='leshrac_defilement'))continue;
    if(kind==='state'&&r.kind.startsWith('modifier_largo_')){
     if(r.kind==='modifier_'+rhapsody+'_self'&&p.layers.states&&r.switchCast!=null&&allowedKey(rhapsody)&&
        stateAllowed(r,side,t)&&showCast(b.casts[r.switchCast],side,t))
      out.skillTimers.set(r.target+':'+rhapsody,{key:rhapsody,label:'演奏',caption:true,target:r.target,from});
     continue;
    }
    if(kind==='state'&&definition(owner(r.skill)||owner(r.kind))?.replaces?.(r))continue;
    if(kind==='state'&&r.skill===lift){
     const state=r.kind===liftMod+'_stun'?liftMod:r.kind;
     if((state===liftMod||state==='modifier_stunned')&&p.layers.states&&allowedKey(lift)&&
        allowed(p,'state',state,r.flags)&&stateAllowed(r,side,t)&&(own(r.target,side)||sourceKnown(r,side,t))){
      const id=r.target+':'+state;
      const prior=out.skillTimers.get(id);
      if(!prior||r.kind===liftMod&&prior.label==='眩晕')
       out.skillTimers.set(id,{key:lift,label:r.kind===liftMod?'升空':'眩晕',caption:true,target:r.target,from,
        remaining:finite(r.expectedEnd)?Math.max(1,millis(r.expectedEnd)-t):0});
     }
     continue;
    }
    if((kind==='state'||kind==='purge'||kind==='controlEnd')&&rubickAux(r.kind))continue;
    if(kind==='state'&&r.skill===splinter){
     if(r.kind==='modifier_stunned'&&p.layers.states&&allowedKey(splinter)&&allowed(p,'state',r.kind,r.flags)&&
        stateAllowed(r,side,t)&&(own(r.target,side)||sourceKnown(r,side,t)))
      out.skillTimers.set(r.target+':'+splinter,{key:splinter,label:'眩晕',caption:true,target:r.target,from,
       remaining:finite(r.expectedEnd)?Math.max(1,millis(r.expectedEnd)-t):0});
     continue;
    }
    if(kind==='state'&&(winterStates.has(r)||r.skill===burn&&r.kind!=='modifier_'+burn+'_flight'||
       r.skill===ice&&r.kind!=='modifier_'+ice))continue;
    if(kind==='state'&&r.skill===tidal&&r.kind==='modifier_knockback'){
     if(p.layers.states&&allowedKey(tidal)&&allowed(p,'state',r.kind,r.flags)&&
        stateAllowed(r,side,t)&&(own(r.target,side)||sourceKnown(r,side,t)))
      out.skillTimers.set(r.target+':'+tidal,{key:tidal,label:'卷走',target:r.target,from,caption:true,
       remaining:finite(r.expectedEnd)?Math.max(0,millis(r.expectedEnd)-t):0});
     continue;
    }
    if(kind==='axeTaunt'){
     if(!p.layers.states||!allowedKey(axeCall)||!allowed(p,'state',axeTaunt)||!showCast(r.c,side,t))continue;
     const remaining=Math.max(1,from+r.duration-t);
     if(r.target===-1){
      const unit=bearAt(t,side,r.parent);
      if(unit&&unit.from<=from&&(own(unit.owner,side)||visible(r.mask,side)&&bearAt(from,side,r.parent)))
       out.axeBearTaunt={handle:r.parent,remaining};
     }else if(alive(r.target,t)&&seenAxeTaunt(r,t,side)){
      const id=r.target+':'+axeTaunt;
      if((out.skillTimers.get(id)?.from??-1)<from)
       out.skillTimers.set(id,{key:axeCall,label:'嘲讽',target:r.target,from,remaining,caption:true});
     }
     continue;
    }
    if(kind==='state'&&r.kind===axeTaunt&&r.skill===axeCall&&!r.stolen&&
       nativeAxeTaunts.get(r.target)?.some(m=>Math.abs(m.from-from)<=80&&seenAxeTaunt(m,t,side)))continue;
    if(kind==='state'&&statusClocks.has(r.kind)){
     const [key,label]=statusClocks.get(r.kind);
     if(key!==r.skill||key===inner&&!(r.flags&4)||!p.layers.states||!allowedKey(key)||
        !allowed(p,'state',r.kind,r.flags)||!stateAllowed(r,side,t)||!own(r.target,side)&&!sourceKnown(r,side,t))continue;
     // The 50 ms duration is an aura refresh interval, not a countdown.
     const remaining=key!==nihil&&finite(r.expectedEnd)?Math.max(1,millis(r.expectedEnd)-t):0;
     out.skillTimers.set(r.target+':'+r.kind,{key,label,target:r.target,from,remaining,caption:true});
     continue;
    }
    if(kind==='state'&&tuskStates.has(r))continue;
    if(kind==='state'&&(r.kind==='modifier_'+inner+'_knockback'||r.kind==='modifier_'+leap+'_charge'||
        r.skill===spear&&r.kind!==spearState))continue;
    if(kind==='state'&&r.kind==='modifier_'+ignis){
     if(p.layers.states&&allowedKey(ignis)&&allowed(p,'state',r.kind)&&stateAllowed(r,side,t)&&
        (own(r.target,side)||sourceKnown(r,side,t)))
      out.skillTimers.set(r.target+':'+r.kind,{key:ignis,label:'牵引',target:r.target,from,remaining:0});
     continue;
    }
    if(kind==='state'&&(r.kind==='modifier_'+laguna||r.skill==='lina_slow_burn'||r.skill==='lina_fiery_soul'))continue;
    if(kind==='state'&&r.kind==='modifier_invisible'&&r.skill===cloak&&Replay.key(r.actor)==='riki'&&
       data.heroNames[r.target]==='riki'){
     // A sentry may grant sight long after fade. Test the present
     // perspective, not the visibility mask at modifier creation.
     if(p.layers.states&&allowedKey(cloak)&&allowed(p,'state',rikiFade)&&hero(r.target,t,side)){
      const list=out.badges.get(r.target)||[];
      if(!list.some(b=>b.key===rikiFade))list.push({key:rikiFade,skill:cloak,detail:'riki-fade',rank:4,label:'刀光谍影 · 隐身'});
      out.badges.set(r.target,list);
     }
     continue;
    }
    if(kind==='state'&&(r.skill===eye||r.skill===flameCloak)&&r.kind==='modifier_'+r.skill){
     const id=r.target+':'+r.kind;
     if(!exactTimers.has(id)&&p.layers.states&&allowedKey(r.skill)&&allowed(p,'state',r.kind)&&
        stateAllowed(r,side,t)&&sourceKnown(r,side,t))
      out.skillTimers.set(id,{key:r.skill,label:timers.get(r.kind)[1],target:r.target,from,
       remaining:finite(r.expectedEnd)?Math.max(0,millis(r.expectedEnd)-t):0});
     continue;
    }
    if(kind==='state'&&(exactTimers.has(r.target+':'+r.kind)||r.kind==='modifier_'+blind||
       r.kind==='modifier_blinding_light_knockback'))continue;
    if(kind==='state'&&Replay.key(r.actor)==='rattletrap'&&!r.stolen){
     const spec=clockMarks.get(r.kind);
     if(r.skill===cgBattery&&r.kind==='modifier_stunned'||r.kind.startsWith('modifier_rattletrap_')&&!spec||
        spec&&r.skill===spec[0]&&(clockLinks.has(r.target+':'+r.kind+':'+r.skill)||!allowedKey(r.skill)))continue;
    }
    if(kind==='state'||kind==='purge'||kind==='controlEnd'){
     if(definition(owner(r.kind)||owner(r.skill))?.specialState?.(r))continue;
     const pulling=r.kind===pull&&r.skill===vortex&&!r.stolen&&Replay.key(r.actor)==='storm_spirit';
     if(pulling&&!allowedKey(vortex))continue;
     if(!pulling&&!r.stolen&&r.kind.startsWith('modifier_storm_spirit_')&&p.stateMode==='default'&&
        !p.overrides['state:'+r.kind])continue;
     if(r.kind==='modifier_'+counter&&r.skill===counter){
      if(kind==='state'&&p.layers.states&&allowedKey(counter)&&allowed(p,'state',r.kind,r.flags)&&stateAllowed(r,side,t)){
       const since=millis(r.from),until=finite(r.expectedEnd)?millis(r.expectedEnd):since+1300;
       if((out.shields.get(r.target)?.since??-1)<=since)
        out.shields.set(r.target,{since,remaining:Math.max(0,until-t)});
      }
      continue;
     }
     if(lycanAux(r.kind)||r.skill===packHunter||r.skill===howl)continue;
     if(r.kind===wolfForm&&Replay.key(r.actor)==='lycan'&&!r.stolen){
      const actor=data.heroNames.indexOf('lycan'),key=actor===r.target?wolfShift:wolfBite;
      if(kind==='state'&&p.layers.states&&allowedKey(key)&&allowed(p,'state',wolfForm)&&
         stateAllowed(r,side,t)&&sourceKnown(r,side,t)&&data.teams[actor]===data.teams[r.target])
       out.wolfForms.push({key,target:r.target,prep:false,remaining:finite(r.expectedEnd)?Math.max(0,millis(r.expectedEnd)-t):0});
      continue;
     }
     if(druidAux(r.kind))continue;
     if(druidEffects.has(r.kind)&&!r.stolen){
      const [skill,label]=druidEffects.get(r.kind);
      const start=millis(r.from),cast=skill===roar?roars.get(start):null;
      const key=cast?castKey(cast):skill;
      if(kind!=='state'||!p.layers.states||!allowed(p,'state',r.kind,r.flags)||!allowedKey(key)||
          cast&&!own(cast[2]<0?cast[24]:cast[2],side)&&!showCast(cast,side,t)||
          !stateAllowed(r,side,t))continue;
      const bearSource=/^npc_dota_lone_druid_bear[1-4]?$/.test(r.actor);
      if(bearSource){
       const u=bearAt(t,side);
       if(side!=='all'&&(!u||u.from>start||!bearAt(start,side,u.handle)||!own(u.owner,side)&&!visible(r.mask,side)))continue;
      }else if(!sourceKnown(r,side,t))continue;
      const id=r.target+':'+r.kind,prior=out.druidStates.get(id);
      if(!prior||prior.from<start)out.druidStates.set(id,{key,label,target:r.target,from:start,
       remaining:finite(r.expectedEnd)?Math.max(0,millis(r.expectedEnd)-t):0});
      continue;
     }
     if(!r.stolen&&Replay.key(r.actor)==='dazzle'&&
        (r.kind===dzGraveMod||r.kind===dzHex&&r.skill===dzPoison)){
      if(kind!=='state'||!p.layers.states||!allowedKey(r.skill)||!allowed(p,'state',r.kind,r.flags)||
        !stateAllowed(r,side,t))continue;
      const key=r.skill,mode=key===dzGrave?'grave':'hex',id=r.target+':'+mode;
      const since=millis(r.from),prior=out.dazzleStates.get(id);
      if(!prior||prior.since<=since)out.dazzleStates.set(id,{target:r.target,key,mode,since,
       remaining:finite(r.expectedEnd)?Math.max(0,millis(r.expectedEnd)-t):0});
      continue;
     }
     if(!r.stolen&&Replay.key(r.actor)==='dazzle'&&
        (r.kind.startsWith('modifier_'+dzSpirit)||r.kind===dzPoisonMod||r.kind==='modifier_'+dzRealm||
          r.kind===dzPoisonMod+'_self'||r.skill==='dazzle_innate_weave'))continue;
     if(b?.phases&&(r.kind.startsWith('modifier_'+charge)||r.kind==='modifier_'+rift+'_debuff'||
        r.kind==='modifier_'+phantasm||r.skill==='chaos_knight_chaos_strike'))continue;
     if(b?.phases&&(r.kind===guardMod||r.kind===guardMod+'_debuff'||r.kind.startsWith('modifier_ember_spirit_immolation')||
       r.kind.startsWith('modifier_'+fist)||r.kind.startsWith('modifier_'+fire)))continue;
     if(b?.phases&&(r.kind===juxtaMod||r.kind==='modifier_'+rush+'_boost'||r.kind==='modifier_'+juxta+'_cache'))continue;
     if(Replay.key(r.actor)==='silencer'&&!r.stolen&&(silKinds.includes(r.kind)||
        r.skill===silGlaives||r.skill==='silencer_brain_drain'))continue;
     if(Replay.key(r.actor)==='earth_spirit'&&!r.stolen&&(r.kind===esKinds[0]||r.kind===esKinds[1]||
        r.kind===esKinds[2]||r.kind===esKinds[3]&&r.skill===esRoll))continue;
     if(r.kind.startsWith('modifier_terrorblade_')&&r.kind!==tbSlow&&r.kind!==tbFear)continue;
     if((r.kind===wet||r.kind==='modifier_'+clap)&&(kind!=='purge'||!allowedKey(r.skill)))continue;
     if(baneKinds.includes(r.kind)&&!allowedKey(r.kind.startsWith(sleep)?nightmare:grip))continue;
     if(r.skill===blur||r.kind===blurred||r.skill===strike||r.skill==='phantom_assassin_coup_de_grace'||
        r.kind==='modifier_phantom_assassin_mark_of_death')continue;
     if(sawState(r)||r.skill===breath||r.skill===punch&&r.kind==='modifier_knockback')continue;
     if(r.skill===smoke&&(r.kind!=='modifier_'+smoke||!allowedKey(smoke))||
        r.skill===blinkStrike||r.skill===tricks||r.skill===cloak)continue;
     if(r.skill===vsWave||r.skill===vsSwap&&r.kind.startsWith('modifier_'+vsSwap))continue;
     if(esHidden(r)||razorAux(r.kind)||wrHidden(r)||snapHidden(r.kind)||morphHidden(r)||batHidden(r)||hiddenUndyingState(r.kind)||r.kind===dirgeState||r.kind===bunkerState||r.kind===bunkerState+'_friendly'||hiddenWeaverState(r.kind)||rmMapHidden(r)||centaurHidden(r)||tideHidden(r)||r.kind===ssFriend||r.skill===ssFowl&&!ssDetailed.has(r.kind)||sdHidden(r)||nightMapHiddenState(r)||r.kind===splitShotState||r.kind===restorationOn||gyroHiddenState(r.kind)||gyroMapHidden.has(r.skill)||gyroPulseOnly.has(r.skill)||r.skill===callDown||!p.layers.states||!stateAllowed(r,side,t)||!allowed(p,'state',r.kind,r.flags))continue;
     if(kind==='purge'){
      if(side==='all'||same(r.target,side))out.purges.add(r.target);
      continue;
     }
     const weaverStatus=r.kind===swarmState&&r.skill===swarm||
      r.kind===shukuchiState&&r.skill===shukuchi;
     // The affected team can see its own beetle without learning where
     // Weaver is. Any enemy specialist badge still requires real vision.
     const speared=r.kind===spearState&&r.skill===spear;
     const batStatus=r.kind===oilState&&r.skill===napalm||r.kind===lassoState&&r.skill===lasso;
     const undeadStatus=r.kind===golemState&&r.skill===fleshGolem||r.kind===biteState&&r.skill===bite;
     const reveal=(r.kind===tbSlow||r.kind===tbFear||pulling||weaverStatus||speared||batStatus||undeadStatus)&&own(r.target,side)||sourceKnown(r,side,t);
     if((speared||batStatus||undeadStatus)&&(!reveal||!allowedKey(r.skill)))continue;
     if(weaverStatus&&(!reveal||!allowedKey(r.skill)||r.kind===shukuchiState&&!r.weaverNative))continue;
     if(reveal&&r.skill===manaVoid&&!allowedKey(manaVoid))continue;
     if(r.kind===iceStun||r.kind===pyreBurn||r.kind===iceSlow){
      if(!reveal&&r.kind!==iceStun||reveal&&!allowedKey(r.skill))continue;
     }
     if(reveal&&(r.kind===graspRoot&&!allowedKey(grasp)||r.kind==='modifier_stunned'&&r.skill===nightVoid&&!allowedKey(nightVoid)))continue;
     const ended=kind==='controlEnd';
     if(r.control&&reveal&&allowedKey(r.skill)){
      const {cast,role,removeMask}=r.control,target=r.target;
      const own=side==='all'||same(target,side);
      if(!ended||own||!r.purged&&visible(removeMask,side)&&known(target,from,side)){
       const at=ended?from:t,point=hero(target,at,side),start=millis(r.from);
       // Only the advertised duration is available while the control
       // is live. A later dispel or death must not shorten this timer.
       const normal=finite(r.expectedEnd)?Math.round((r.expectedEnd-r.from)*1000):0;
       if(point)out.itemControls.push({key:r.skill,cast,role,target,point,from:start,ended,
        purged:ended&&!!r.purged,normal,remaining:ended?0:Math.max(0,normal-(t-start)),
        trails:r.skill==='item_wind_waker'?windTrails(target,start,at,side):[]});
      }
     }
     if(ended)continue;
     if(exactTroll.has(r.target+':'+r.kind)||(r.kind===gazeSelf+'_facing'||r.kind===gazeSelf+'_slow')||exactGaze&&Replay.key(r.actor)==='medusa'&&(r.kind===gazeSelf||r.kind===stone))continue;
     const pr=priority(r.kind,r.flags);
     if(r.kind===mountState&&!own(r.target,side))continue;
     let holder=out.badges.get(r.target);
     if(!holder){holder=[];out.badges.set(r.target,holder)}
     const icon=Object.hasOwn(controlIcons,r.kind)?controlIcons[r.kind]:null;
     const mark={key:reveal?r.kind:null,skill:reveal?r.skill:null,rank:pr,benefit:r.benefit};
     // A single affected target has one badge for a particular control
     // family. Keep overlapping/refreshed intervals without counting twice.
     // A reflected Beam has a matched serial. A copied spell on an older
     // recording retains its normal status, as does an unseen source.
     const timed=r.skill==='luna_lucent_beam'&&(!reveal||!r.serial&&Replay.key(r.actor)!=='luna')?
      null:timedState(r.skill,r.kind);
     if((r.kind===chainsMod&&r.skill===chains||r.kind==='modifier_stunned'&&r.skill===bolt)&&reveal){
      if(!allowedKey(r.skill))continue;
      mark.detail=r.skill===chains?'searing-chains':'chaos-stun';
      mark.label=r.skill===chains?'炎阳索 · 缠绕':'混乱之箭 · 眩晕';
      if(finite(r.expectedEnd))mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      const old=holder.findIndex(m=>m.detail===mark.detail);
      if(old<0)holder.push(mark);else holder[old]=mark;
     }else if(timed){
      if(!allowedKey(r.skill)||!reveal&&!timed.stun)continue;
      mark.label=!reveal?'眩晕':timed.label;mark.detail=timed.detail;
      if(timed.detail!=='totem'&&timed.detail!=='shell'&&finite(r.expectedEnd)&&
         (millis(r.expectedEnd)>t||timed.detail==='luna-stun'))
       mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      const old=holder.findIndex(m=>m.detail===mark.detail);
      if(old<0)holder.push(mark);
      else if(Number(mark.remaining||0)>=Number(holder[old].remaining||0))holder[old]=mark;
     }else if((r.kind===wrShackleMod||r.kind==='modifier_stunned')&&r.skill===wrShackle||
         r.kind===windrunMod&&r.skill===windrun||r.kind===focusMod&&r.skill===focus){
      if(!allowedKey(r.skill))continue;
      const stun=r.skill===wrShackle&&(r.kind==='modifier_stunned'||!reveal);
      if(!reveal&&!stun)continue;
      mark.detail=stun?'wr-stun':r.skill===wrShackle?'wr-shackle':r.skill===windrun?'wr-run':'wr-focus';
      mark.label=stun?'眩晕':r.skill===wrShackle?'束缚击':r.skill===windrun?'风行':'集中火力';
      if(finite(r.expectedEnd)&&(r.windSerial||millis(r.expectedEnd)>t))
       mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      const old=holder.findIndex(m=>m.detail===mark.detail);
      if(old<0)holder.push(mark);else holder[old]=mark;
     }else if(reveal&&(r.kind===iceStun||r.kind===pyreBurn||r.kind===iceSlow)){
      const stun=r.kind===iceStun;
      mark.detail=stun?'jakiro-stun':r.kind===iceSlow?'jakiro-slow':'jakiro-burn';
      mark.label=stun?'冰封路径 · 眩晕':r.kind===iceSlow?'冰墙减速':'烈焰焚身 · 灼烧';
      // Damage and edge slow refresh without a new cast. Neither is a
      // second stun; do not advertise their linger as total time left.
      if(stun&&finite(r.expectedEnd))mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      const i=holder.findIndex(m=>m.detail===mark.detail);
      if(i<0)holder.push(mark);else holder[i]=mark;
     }else if(shiftSkill(r.skill)&&r.kind==='modifier_'+r.skill&&water(r.target)){
      // A tap followed by an immediate off event must not leave a
      // 760 ms cast caption. Only the active toggle receives an icon.
      if(!reveal||!allowedKey(r.skill)||r.switchCast==null||!showCast(b.casts[r.switchCast],side,t))continue;
      mark.detail=r.skill===strShift?'morph-str':'morph-agi';
      mark.label=r.skill===strShift?'转力量':'转敏捷';
      holder.push(mark);
     }else if(r.kind===morphManager&&water(r.target)){
      if(!reveal||!r.copiedHero||!r.forms||!allowedKey(morph))continue;
      const form=r.forms.find(([start,end])=>start<=t&&t<end);
      // The stored return window is private when back in base form.
      // A visible transformation never reveals the copied hero's position.
      if(!own(r.target,side)&&(!form||!visible(form[2],side)||!known(r.target,form[0],side)||
         !known(r.copySlot,millis(r.from),side)))continue;
      mark.detail=form?'morph-copy':'morph-base';mark.copy=r.copiedHero;
      mark.label=(form?'变形 · ':'本体 · 可切换为')+Replay.name(mark.copy);
      if(finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
       mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      holder.push(mark);
     }else if(r.kind==='modifier_stunned'&&r.skill===adaptive){
      if(reveal){
       if(!allowedKey(adaptive))continue;
       mark.detail='morph-stun';mark.label='变体打击 · 眩晕';
       if(finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
        mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      }
      holder.push(mark);
     }else if(speared||batStatus){
      if(speared||r.kind===oilState){
       const stack=[...r.stacks].reverse().find(([when])=>millis(when)<=t);
       if(!stack||stack[1]<=0||!own(r.target,side)&&!visible(stack[2],side))continue;
       mark.detail=speared?'spear':'bat-oil';mark.count=stack[1];
      }else{
       mark.detail='bat-lasso';
       if(finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
        mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
       const cast=r.lassoCast,c=b.casts[cast],main=lassoTargets.get(cast);
       // A second leash starts at the primary victim. It requires a
       // simultaneous native mark from this same Scepter cast.
       if(main&&own(c[2],side)&&alive(c[2],t)&&showCast(c,side,t)&&
          stateAllowed(main,side,t)&&known(main.target,from,side)&&
          millis(main.from)<=t&&t<millis(main.end)&&(main===r||c[10]&2&&r.handle!==main.handle)){
        const source=main===r?c[2]:main.target,origin=hero(source,t,side),dest=hero(r.target,t,side);
        if(origin&&dest)out.connections.push({key:lasso,cast,actor:c[2],target:r.target,handle:r.handle,
         origin,dest,from,source});
       }
      }
      const previous=holder.findIndex(m=>m.detail===mark.detail);
      if(previous<0)holder.push(mark);else holder[previous]=mark;
     }else if(undeadStatus){
      mark.detail=r.kind===golemState?'undying-golem':'undying-bite';
      mark.label=r.kind===golemState?'血肉傀儡':'僵尸撕咬';
      if(finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
       mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      const previous=holder.findIndex(m=>m.detail===mark.detail);
      if(previous<0)holder.push(mark);else holder[previous]=mark;
     }else if(r.kind==='modifier_stunned'&&(r.skill===cookie||r.skill===spit)){
      if(reveal&&!allowedKey(r.skill))continue;
      if(reveal){
       mark.detail='snap-stun';mark.label=(r.skill===cookie?'龙炎饼干':'喷吐')+' · 眩晕';
       if(finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
        mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      }
      holder.push(mark);
     }else if(centaurBadge(r)){
      if(reveal&&!allowedKey(r.skill)||!reveal&&r.skill!==stomp)continue;
      mark.family=r.kind;
      if(reveal){
       mark.detail=r.skill===stomp?'centaur-stun':r.skill===cart?'centaur-cart':r.skill===mount?'centaur-passenger':'centaur-stampede';
       mark.label=r.skill===stomp?'马蹄践踏 · 眩晕':r.skill===cart?'马到成功':r.skill===mount?'便车':'奔袭冲撞';
       if(finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
        mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      }
      const previous=holder.findIndex(m=>m.family===r.kind);
      if(previous<0)holder.push(mark);else if(mark.detail||!holder[previous].detail)holder[previous]=mark;
     }else if(r.kind===tideKrakenBoost&&r.skill===tideKraken){
      if(!reveal||!allowedKey(tideKraken))continue;
      mark.detail='tide-kraken';mark.label='海妖外壳';
      if(finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
       mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      const previous=holder.findIndex(m=>m.detail===mark.detail);
      if(previous<0)holder.push(mark);else holder[previous]=mark;
     }else if(r.kind===tideRavageMod&&r.skill===tideRavage){
      if(reveal&&!allowedKey(tideRavage))continue;
      mark.family=r.kind;
      if(reveal){
       mark.detail='tide-ravage';mark.label='毁灭 · 眩晕';
       if(finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
        mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      }
      const previous=holder.findIndex(m=>m.family===r.kind);
      if(previous<0)holder.push(mark);else if(mark.detail||!holder[previous].detail)holder[previous]=mark;
     }else if(ssDetailed.has(r.kind)){
      const fowl=r.kind===ssChicken||r.kind===ssChickenSpeed;
      if(fowl&&(!reveal||!own(r.target,side)))continue;
      if(reveal&&!allowedKey(r.skill))continue;
      if(!reveal&&r.kind===ssBreak)continue;
      mark.family=fowl?ssChicken:r.kind;
      if(reveal){
       mark.detail=r.kind===ssBreak?'ss-break':'ss-status';
       if(r.kind!==ssBreak&&finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
        mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      }
      const previous=holder.findIndex(m=>m.family===mark.family);
      if(previous<0)holder.push(mark);else if((!fowl||r.kind===ssChicken)&&(mark.detail||!holder[previous].detail))holder[previous]=mark;
     }else if(rmBadges.has(r.kind)){
      const [skill,detail,label]=rmBadges.get(r.kind);
      if(!allowedKey(skill))continue;
      // Status identity may be known without the enemy caster being visible.
      // Do not show skill ownership for controls in that case.
      if(reveal||skill===rmRide&&own(r.target,side)){
       mark.skill=skill;mark.detail=detail;mark.label=label;
       if(skill!==rmRide&&finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
        mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      }else if(skill===rmRide||skill===rmBox)continue;
      mark.family=r.kind;
      const previous=holder.findIndex(m=>m.family===r.kind);
      if(previous<0)holder.push(mark);else if(mark.detail||!holder[previous].detail)holder[previous]=mark;
     }else if(r.kind===nightSilence||r.kind===nightBuff){
      const skill=r.kind===nightBuff?nightDark:nightFear;
      if((reveal&&!allowedKey(skill))||(!reveal&&skill===nightDark))continue;
      mark.family=r.kind;
      if(reveal){
       mark.skill=skill;
       mark.detail=skill===nightDark?'night-darkness':'night-silence';
       if(skill===nightDark&&finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
        mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      }
      const previous=holder.findIndex(m=>m.family===r.kind);
      if(previous<0)holder.push(mark);
      else if(mark.detail||!holder[previous].detail)holder[previous]=mark;
     }else if(sdBadges.has(r.kind)){
      if(r.kind!=='modifier_'+sdDisrupt&&(!reveal||!allowedKey(r.skill))||
         r.kind==='modifier_'+sdDisrupt&&reveal&&!allowedKey(sdDisrupt))continue;
      mark.family=r.kind;
      if(reveal){
       mark.detail=sdBadges.get(r.kind);
       if(mark.detail==='sd-poison'){
        const stack=[...r.stacks].reverse().find(([when])=>millis(when)<=t);
        if(!stack||stack[1]<=0||!own(r.target,side)&&!visible(stack[2],side))continue;
        mark.count=stack[1];
       }else if(mark.detail!=='sd-break'&&finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
        mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      }
      const previous=holder.findIndex(m=>m.family===r.kind);
      if(previous<0)holder.push(mark);else if(mark.detail||!holder[previous].detail)holder[previous]=mark;
     }else if(r.kind===maledictMod&&r.skill===maledict&&Replay.key(r.actor)==='witch_doctor'){
      if(!reveal||!allowedKey(maledict))continue;
      mark.detail='maledict';
      if(finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
       mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      const previous=holder.findIndex(m=>m.detail===mark.detail);
      if(previous<0)holder.push(mark);else holder[previous]=mark;
     }else if(r.kind===graspRoot&&r.skill===grasp){
      mark.family=r.kind;
      if(reveal){
       mark.detail='gorgon-root';
       if(finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
        mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      }
      const previous=holder.findIndex(m=>m.family===r.kind);
      if(previous<0)holder.push(mark);
      else if(mark.detail||!holder[previous].detail)holder[previous]=mark;
     }else if(pulling&&reveal){
      // 7.42 keeps the debuff attached through BKB. Show its timer but
      // distinguish an inactive application from actual displacement.
      const idle=r.stormImmunity?.find(([a,b])=>a<=t&&t<b);
      if(idle&&!known(r.target,idle[0],side))continue;
      mark.detail=idle?'storm-immune':'storm-pull';
      mark.label=idle?'电子涡流 · 减益免疫':'电子涡流 · 牵引';
      if(finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
       mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      const previous=holder.findIndex(m=>m.detail===mark.detail);
      if(previous<0)holder.push(mark);else holder[previous]=mark;
     }else if(weaverStatus){
      mark.detail=r.kind===swarmState?'weaver-swarm':'weaver-shukuchi';
      mark.label=r.kind===swarmState?'虫群附着':'缩地';
      if(r.kind===shukuchiState&&finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
       mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      const previous=holder.findIndex(m=>m.detail===mark.detail);
      if(previous<0)holder.push(mark);else holder[previous]=mark;
     }else if(reveal&&(r.kind===coldSnap||r.kind===coldFreeze||r.kind===ghostWalk)){
      mark.detail=r.kind===coldSnap?'cold-snap':r.kind===coldFreeze?'cold-freeze':'ghost-walk';
      if(r.kind===coldSnap&&finite(r.expectedEnd)&&millis(r.expectedEnd)>t)
       mark.remaining=Math.max(.1,(millis(r.expectedEnd)-t)/1000).toFixed(1);
      // Re-applied instances need only one icon, with the newest known timer.
      const previous=holder.findIndex(m=>m.detail===mark.detail);
      if(previous<0)holder.push(mark);
      else holder[previous]=mark;
     }else if(icon){
      if(reveal&&r.skill===icon&&Replay.key(r.actor)==='faceless_void')mark.icon=icon;
      const existing=holder.findIndex(m=>m.family===r.kind);
      mark.family=r.kind; // local only, stripped before returning the scene
      if(existing<0)holder.push(mark);
      else if(mark.icon&&!holder[existing].icon)holder[existing]=mark;
     }else holder.push(mark);
     if(extra&&Object.hasOwn(groupControl,r.kind)){
      if(!controls.has(extra))controls.set(extra,new Set());
      controls.get(extra).add(r.target);
     }
     continue;
    }
    if(kind==='miss'){
     const c=b.casts[r[6]];
     if(p.layers.flights&&allowedKey(timber)&&own(r[3],side)&&showCast(c,side,t))
      out.moves.push({key:timber,actor:r[3],cast:r[6],origin:r.slice(10,12),dest:hero(r[3],from,side)??r.slice(10,12),missed:true,ended:true});
     continue;
    }
    if(kind==='hits'){
     const named=cfg(r[1]),pulse=named===ssShackles&&!!(r[12]&8192),k=named===sdPoison&&(r[12]&4096)?sdRelease:pulse?ssShock:named;
     if(k===axeCull&&axe(r[2])&&r[13]>=0){
      const c=b.casts[r[13]],target=r[3],actor=r[2];
      if(!p.layers.areas||!allowedKey(k,actor)||castKey(c)!==k||c[2]!==actor||
         c[3]!==target||c[7]!==r[8]||c[0]!==from||c[8]!==r[7]||r[9]<=0||
         r[12]&(1|32|128|256)||!showCast(c,side,t)||!worldPoint(r.slice(5,7))||
         side!=='all'&&(!own(target,side)&&!visible(r[4],side)||!known(target,from,side)||!known(target,t,side))||
         out.hits.some(h=>h.key===k&&h.cast===r[13]))continue;
      out.hits.push({key:k,actor,target,cast:r[13],axeCut:true,executed:!!(r[12]&axeExecute),
       point:r.slice(5,7),at:from,amount:r[9],phase:(t-from)/(end-from)});
      continue;
     }
     if(k===blinkStrike||k===cloak||k===backstab&&inTricks(r[2],from))continue;
     if(k===tricks&&(!p.layers.areas||!slot(r[2])||!slot(r[3])||!(r[9]>0)||r[12]&(32|128)||
        out.hits.some(h=>h.key===k&&h.at===from&&h.actor===r[2]&&h.target===r[3])))continue;
     if(k===strikeArray||k===flameCloak||k==='lina_slow_burn'||k==='lina_fiery_soul')continue;
     if(k===dragon||k===laguna){
      const cast=b.casts[r[13]],target=r[3],actor=r[2];
      // Old damage rows can include a periodic tick under the same spell
      // name. Require a live wave or a recorded discharge in that packet.
      if(!directLina&&(k===dragon?!legacyWaves.get(actor)?.at(from).length:
         !legacyLaguna.has([from,data.heroNames[actor],data.heroNames[target]].join('/'))))continue;
      if(!p.layers.flights||!allowedKey(k)||!(r[9]>0)||!slot(r[2])||
         directLina&&castKey(cast)!==k||
         (k===dragon||side!=='all'||!directLina)&&(!slot(r[3])||r[12]&(32|128))||
         !visible(r[4],side)||!known(r[2],from,side)||!known(r[2],t,side)||
         !known(r[3],from,side)||!known(r[3],t,side)||!worldPoint(r.slice(5,7))||
         out.hits.some(h=>h.key===k&&h.actor===r[2]&&h.handle===r[8]&&h.at===from))continue;
      out.hits.push({key:k,actor:r[2],target:r[3],handle:r[8],point:r.slice(5,7),at:from,
       amount:r[9],phase:(t-from)/(end-from)});
      continue;
     }
     if(k===eye||k===staticLink)continue;
     if(k===plasma&&(!p.layers.areas||!slot(r[2])||!slot(r[3])||!(r[9]>0)||r[12]&(32|128)||
        data.teams[r[2]]===data.teams[r[3]]||out.hits.some(h=>h.key===k&&h.at===from&&h.target===r[3]&&h.actor===r[2])))continue;
     if(k===ship||k===torrent||k===tidal||k==='kunkka_tidebringer')continue;
     if(k===packHunter||k===howl||k===shell||k===lift||k==='phantom_assassin_coup_de_grace')continue;
     // A missing or hidden hop still leaves its independently recorded hit.
     if(k===fadeBolt&&out.fadeBolts.some(f=>f.actor===r[2]&&f.target===r[8]&&Math.abs(f.at-from)<=70))continue;
     if(k===edict||k===nova||k===earth&&(!p.layers.areas||!(r[9]>0)||r[12]&(32|128))||k===lightning&&(!p.layers.flights||boltHits.has(from+':'+r[3])))continue;
     if(songs.has(k)||k===frog||k==='largo_croak_of_genius'||k===lick&&lickTargets.has(r[7]+':'+r[3]))continue;
     if(k===dagger&&(!p.layers.flights||!(r[9]>0)||r[12]&(32|128)||
        out.hits.some(h=>h.key===k&&h.actor===r[2]&&h.handle===r[8]&&h.at===from)))continue;
     if((k===snow||k===iceShards)&&!p.layers.flights||k===kick&&!p.layers.areas||
        (k===snow||k===iceShards||k===kick||k===walrusPunch)&&(!slot(r[3])||r[12]&(32|128)||
         out.hits.some(h=>h.key===k&&h.actor===r[2]&&h.target===r[3]&&h.at===from)))continue;
     if(k===plagueWard)continue;
     if(k===venomGale||k===plague){
      if(venomNative||!p.layers.flights||!slot(r[3])||data.heroNames[r[3]]==='meepo'||
         !statuses[r[3]]?.some(s=>(k===plague?plagueMods.includes(s.kind):s.kind==='modifier_'+k)&&
          millis(s.from)===from)||out.hits.some(h=>h.key===k&&h.at===from&&h.target===r[3]))continue;
     }
     if(jakiroAxis(k))continue; // statuses and axes already carry the map cues
     if(k===cinder||k===clap&&(clapHits.has(r[2]+':'+r[3]+':'+from)||Replay.key(data.heroNames[r[3]])==='meepo'))continue;
     if(k===timber||k===whirl||k===chakram||k===clap){
      if(!slot(r[2])||!slot(r[3])||r[12]&(32|128)||!(r[9]>0)||data.teams[r[2]]===data.teams[r[3]]||
         !(k===whirl||k===clap?p.layers.areas:p.layers.flights)||out.hits.some(h=>h.key===k&&h.target===r[3]&&h.at===from&&h.actor===r[2]))continue;
      // The stationary pulse has exactly the same inflictor as both passes.
      if(k===chakram&&!sawPasses.at(from).some(e=>e.row[3]===r[2]&&(e.kind==='pass'||e.extra===r[7])))continue;
     }
     if(k===ice||k===burn||k===curse||k===splinter&&(!p.layers.flights||r[2]===r[3]||!slot(r[3])||
        r[9]<=0||r[12]&(32|128)||out.hits.some(h=>h.key===k&&h.target===r[3]&&h.at===from)))continue;
     if(k===spear||k===leap&&(r[2]===r[3]||!p.layers.flights)||k===inner&&(r[2]===r[3]||!p.layers.areas))continue;
     if((k===inner||k===leap)&&(!slot(r[3])||!(r[9]>0)||r[12]&(32|128)||
        out.hits.some(h=>h.key===k&&h.actor===r[2]&&h.target===r[3]&&h.at===from)))continue;
     if(k===grip||k===ignis||k===illuminate||k===kisses||k===shredder||k===boomstick)continue;
     if(k===cookie&&r[12]&dzHeal){
      if(p.layers.areas&&allowedKey(k)&&r[9]>0&&slot(r[3])&&data.teams[r[2]]===data.teams[r[3]]&&visible(r[4],side)&&
         known(r[2],from,side)&&known(r[2],t,side)&&known(r[3],from,side)&&known(r[3],t,side))
       out.hits.push({key:k,actor:r[2],target:r[3],at:from,point:r.slice(5,7),phase:(t-from)/(end-from),heal:true,amount:r[9]});
      continue;
     }
     const returned=returnHits.get(r);
     if(k===manaVoid||returned){
      if(!p.layers.areas||!allowedKey(returned?counter:k)||!slot(r[3])||r[9]<=0||r[12]&(32|128)||
         k===manaVoid&&!voidPackets.has(r[7])||!visible(r[4],side)||
         !known(r[2],from,side)||!known(r[2],t,side)||!known(r[3],from,side)||!known(r[3],t,side)||
         out.hits.some(h=>h.key===k&&h.actor===r[2]&&h.target===r[3]&&h.at===from))continue;
      out.hits.push({key:k,actor:r[2],target:r[3],at:from,point:r.slice(5,7),amount:r[9],countered:!!returned,phase:(t-from)/(end-from)});
      continue;
     }
     if(dazzle(r[2])&&[dzPoison,dzWave,dzGrave,dzSpirit].includes(k)){
      const heal=!!(r[12]&dzHeal),touch=!!(r[12]&dzTouch),target=r[3];
      if(k===dzSpirit||k===dzPoison&&!touch||k===dzGrave&&!heal||k!==dzPoison&&!(r[9]>0)||
         !slot(target)||!!(r[12]&(1|32|128))||!p.layers.areas||!allowedKey(k,r[2])||
         heal!==(data.teams[r[2]]===data.teams[target])||
         side!=='all'&&!same(target,side)&&(!visible(r[4],side)||!known(target,from,side)||!known(target,t,side)))continue;
      if(!out.hits.some(h=>h.key===k&&h.target===target&&h.actor===r[2]&&h.at===from&&!!h.heal===heal))
       out.hits.push({key:k,actor:r[2],at:from,target,point:r.slice(5,7),phase:(t-from)/(end-from),heal,dazzle:true});
      continue;
     }
     // Shard-enhanced attacks name the ally who attacked.
     if(k===sbNet&&b.hits.some(h=>cfg(h[1])===sbBash&&h[2]===r[2]&&h[3]===r[3]&&h[7]===r[7]&&h[8]===r[8]))continue;
     if(k===dkForm||k===dkGround||k==='dragon_knight_wyrms_wrath')continue;
     if((k===dkBreath||k===dkTail)&&(!(r[9]>0)||!slot(r[3])||r[12]&(32|128)||
        out.hits.some(h=>h.key===k&&h.target===r[3]&&h.actor===r[2]&&h.at===from)))continue;
     if(k===alchAcid||k===alchMix||k==='alchemist_berserk_potion')continue;
     if(k===alchThrow&&(!(r[9]>0)||!slot(r[3])||r[2]===r[3]||r[12]&128||
        out.hits.some(h=>h.key===k&&h.actor===r[2]&&h.target===r[3]&&h.at===from)))continue;
     if(k==='chaos_knight_chaos_strike'||k===rift||k===charge&&(!slot(r[3])||!p.layers.flights||
        r[9]<=0||r[12]&(32|128)||out.hits.some(h=>h.key===k&&h.target===r[3]&&h.at===from)))continue;
     if(k===guard||k===chains||k===fire||k===activate||k==='ember_spirit_immolation')continue;
     if(k===overload&&!(r[12]&1)||k===vortex&&storm(r[2]))continue;
     if((k===ball||k===remnant)&&storm(r[2])){
      if(!slot(r[3])||!(r[9]>0)||r[12]&(32|128)||!worldPoint(r.slice(5,7))||
         !(k===ball?p.layers.flights:p.layers.areas)||
         out.hits.some(h=>h.key===k&&h.at===from&&h.target===r[3]&&h.actor===r[2]))continue;
     }
     if(k===cgBattery||k===cgHook&&(!p.layers.areas||r[9]<=0||r[12]&(32|128)))continue;
     if((k===silCurse||k===silGlaives||k==='silencer_brain_drain')&&silencer(r[2]))continue; // keep periodic and attack damage in details
     if(k===esMag&&earthSpirit(r[2]))continue; // omit periodic Magnetize DoT flashes on map
     if((k===esSmash||k===esRoll||k===esGrip||k===esPetrify)&&earthSpirit(r[2])){
      if(!slot(r[3])||!(r[9]>0)||r[12]&(32|128)||data.teams?.[r[2]]===data.teams?.[r[3]])continue;
      if(out.hits.some(h=>h.key===k&&h.at===from&&h.actor===r[2]&&h.target===r[3]))continue;
     }
     if(k===silLast&&silencer(r[2])){
      if(!(r[9]>0)||r[12]&(32|128)||!p.layers.areas||!worldPoint(r.slice(5,7)))continue;
      if(out.hits.some(h=>h.key===k&&h.actor===r[2]&&h.handle===r[8]&&h.at===from))continue;
      if(!slot(r[3])){
       const trace=silencerCopies.get(r[8])?.find(row=>row[4]===r[2]&&Math.abs(row[0]-from)<=35);
       if(!trace||!known(r[2],from,side)||!known(r[2],t,side))continue;
       const j=last(trace[11],t,4);
       if(!own(trace[3],side)&&(j<0||t>=trace[1]||!visible(r[4],side)||
           !visible(trace[8],side)||!visible(trace[11][j+3],side)))continue;
       out.hits.push({key:k,actor:r[2],at:from,target:-1,handle:r[8],point:r.slice(5,7),phase:(t-from)/(end-from)});
       continue;
      }
      // Old exports assign identical-name Geomancer damage to the main
      // hero. They lack the native identity needed to flash this hit.
      if(!silNative&&Replay.key(data.heroNames[r[3]])==='meepo')continue;
     }
     if(k===soulRip){
      // Siphoned neighbours have the same inflictor and tick. Only the
      // ordered handle may flash, and only a measured heal is green.
      const c=ripTargets.get(undyingPacket(r[2],r[7],r[8])),heal=!!(r[12]&ripHeal);
      if(!c||c[3]!==r[3]||r[0]!==c[0]||!(r[9]>0)||r[12]&(32|128)||!worldPoint(r.slice(5,7))||
         !p.layers.areas||!allowedKey(k)||!showCast(c,side,t)||!visible(r[4],side))continue;
      if(slot(r[3])){
       if(!known(r[3],from,side)||!known(r[3],t,side)||heal!==(data.teams[r[2]]===data.teams[r[3]]))continue;
      }else if(side!=='all'&&!ripTomb(c,t,side))continue;
      if(!out.hits.some(h=>h.key===k&&h.actor===r[2]&&h.handle===r[8]&&h.at===from))
       out.hits.push({key:k,actor:r[2],at:from,target:r[3],handle:r[8],point:r.slice(5,7),phase:(t-from)/(end-from),heal});
      continue;
     }
     // Reflected or periodic damage can inherit Decay as the inflictor.
     if(k===decay&&(!p.layers.areas||!slot(r[3])||r[9]<=0||r[12]&(32|128)||
         !decayPackets.has(undyingPacket(r[2],r[7],r[0]))))continue;
     // For Ringmaster, periodic damage is not a fresh impact. Fresh
     // exports mark actual qualifying packets; legacy files retain only
     // damage records whose original spell is independently unambiguous.
     if(k.startsWith(rm)&&(r[3]<0||r[9]<=0||
       ![rmWhip,rmBox,rmDagger,rmWheel].includes(k)||
       !(r[12]&rmHit)&&k!==rmWhip&&k!==rmBox))continue;
     if((k===waveform||k===adaptive)&&(!slot(r[3])||!(r[9]>0)||r[12]&(32|128)))continue;
     if(k===focus||k===gale||k===powershot&&(!slot(r[3])||!(r[9]>0)||r[12]&(32|128)))continue;
     if(k.startsWith('batrider_'))continue; // ongoing burn and passive damage
     if(k===swarm||k===shukuchi&&(!shukuchiHits.has(r)||!p.layers.flights))continue;
     const burst=k===maledict&&!!(r[12]&2048),flash=k===sdRelease||k===sdCleanse;
     if(k===maledict&&b?.diagnostics?.maledictEvidence&&Replay.key(data.heroNames[r[2]])==='witch_doctor'&&!burst)continue;
     if((k===stomp||k===edge||k===stampede||k===tideGush||k===tideAnchor||k===tideRavage)&&(!slot(r[2])||!slot(r[3])||
        r[9]<=0||r[12]&32||r[12]&128||data.teams?.[r[2]]===data.teams?.[r[3]]))continue;
     if((k===stomp||k===edge||k===stampede||k===tideGush||k===tideAnchor||k===tideRavage)&&out.hits.some(h=>h.key===k&&h.at===from&&h.target===r[3]&&h.actor===r[2]))continue;
     if(k===ssShackles||((k===ssShock||k===ssUrn)&&(!slot(r[3])||!(r[9]>0)||
        r[12]&32||data.teams?.[r[2]]===data.teams?.[r[3]])))continue;
     if(k===ioSpirits||k===nightFear||k===nightFeast||k===nightDark||gyroPulseOnly.has(k)||((burst||flash||k===callDown)&&!p.layers.areas))continue;
     if(!allowedKey(k)||!visible(r[4],side)||!known(r[3],from,side)||!known(r[3],t,side))continue;
     if(side!=='all'&&(!known(r[2],from,side)||!known(r[2],t,side)))continue;
     if(k===assassinate&&out.hits.some(h=>h.key===k&&h.actor===r[2]&&h.target===r[3]&&
        (h.at===from||r[13]>=0&&h.cast===r[13])))continue;
     if(k.startsWith(rm)&&out.hits.some(h=>h.key===k&&h.actor===r[2]&&h.target===r[3]&&Math.abs(h.at-from)<=70))continue;
     if((k===ssShock||k===ssUrn)&&out.hits.some(h=>h.key===k&&h.at===from&&h.actor===r[2]&&h.target===r[3]&&!!h.pulse===pulse))continue;
     if(k===cgHook){
      if(!slot(r[3])&&creeps&&!creeps(t,p.layers,null,[from,end,0,r[8]]).length)continue;
      out.hits.push({key:k,actor:r[2],at:from,target:r[3],point:r.slice(5,7),phase:(t-from)/(end-from),
       amount:r[9],handle:r[8],collision:!!(r[12]&(1<<22)),arrival:!!(r[12]&(1<<23))});
      continue;
     }
     out.hits.push({key:k,actor:r[2],at:from,target:r[3],...(k===assassinate?{cast:r[13]}:{}),...(k===silLast||k===dagger?{handle:r[8]}:{}),point:r.slice(5,7),phase:(t-from)/(end-from),...(burst?{burst:true}:flash?{flash:true}:{}),...(pulse?{pulse:true}:{})});
     continue;
    }
    if(kind==='vengeSwap'){
     const c=b.casts[r[2]],shade=vengeShadeCast(c),owner=shade?.[3]??c[2],target=c[3];
     // A paired arrow encodes four points, not just the currently visible
     // endpoint. Require the combined pre/post packet mask for both sides.
     if(!p.layers.flights||!allowedKey(vsSwap,owner,c)||!visible(r[8],side)||
        !knownDuring(target,Math.max(0,from-1),t,side)||
        !(shade?shadeVisible(c,side,t):knownDuring(owner,Math.max(0,from-1),t,side)))continue;
     for(const leg of [r,extra])out.moves.push({key:vsSwap,actor:leg[3],cast:r[2],origin:leg.slice(4,6),dest:leg.slice(6,8),
      from,ended:true,ally:data.teams[owner]===data.teams[target],phase:(t-from)/(end-from)});
     continue;
    }
    if(kind==='flights'){
     const k=cfg(r[2]),attack=r[5]===0;
     if(k===steal&&r[6]>=0&&(t<b.casts[r[6]][0]||t>=acquisitions.get(r[6])))continue;
     // Existing observer-only bounce trajectories remain available when
     // selected explicitly. The default cue is for the Shard cast only.
     if(k===wrShackle&&t>=shackleImpact.get(r[6]))continue;
     // Bounce packets can have no actor slot even when the cast is known.
     if(k===overload&&(r[3]===-1||storm(r[3]))&&p.skillMode==='default'&&!p.overrides['skill:'+k])continue;
     if(k===shredder||k===snow&&snowCasts.has(r[6]))continue;
     const reflected=returnFlights.get(r);
     const meteor=k==='invoker_chaos_meteor'&&r[5]===2&&r[18]>0&&r[18]===r[19];
     const ringDagger=k===rmDagger&&r[5]===2;
     const boxDagger=ringDagger&&!!(r[20]&rmBoxDagger);
     if(dazzle(r[3])&&[dzWave,dzSpirit,dzRealm].includes(k)||gyroMapHidden.has(k)||gyroPulseOnly.has(k)||k===callDown||!p.layers.flights||!(attack?p.layers.attacks:allowedKey(reflected?counter:boxDagger?rmBox:k,r[3],reflected||boxDagger?null:b.casts[r[6]])))continue;
     // Generic observer trajectories have no team field. The two
     // Invoker exceptions show an own spell's native flight only, not
     // enemy targets or hidden hit records.
     const naval=k===ship||k===tidal;
     const launchCast=naval?b.casts[r[6]]:null;
     if(naval&&(!launchCast||launchCast[1]!==r[2]||r[5]!==2||r[4]!==-1||launchCast[2]!==r[3]||
         launchCast[5]!==r[7]||!own(r[3],side)||launchCast[0]>r[0]+70||!worldPoint(r.slice(10,12))||
         !(Math.hypot(r[12],r[13])>0&&r[16]>0)))continue;
     const ownMeteor=meteor&&Replay.key(data.heroNames[r[3]])==='invoker'&&same(r[3],side);
     const originCast=k===blast&&r[5]===2&&r[6]>=0?b.casts[r[6]]:null;
     const ownJar=k===ssUrn&&r[5]===2&&same(r[3],side)&&showCast(b.casts[r[6]],side,t);
     const ownBlast=originCast&&r[7]===originCast[5]&&r[3]===originCast[2]&&r[18]>=175&&r[19]-r[18]===50&&
      Replay.key(data.heroNames[r[3]])==='invoker'&&same(r[3],side)&&showCast(originCast,side,t);
     const ownRing=[rmDagger,rmWheel,rmTonic].includes(k)&&own(r[3],side)&&
      (!boxDagger||slot(b.casts[r[6]]?.[3])&&own(b.casts[r[6]][3],side));
     // Untargeted swarm packets carry real linear paths, not the later
     // beetle attachment target. Only the caster's team sees those paths.
     const swarmCast=k===swarm?b.casts[r[6]]:null;
     const ownSwarm=k===swarm&&r[5]===2&&r[4]===-1&&weaver(r[3])&&same(r[3],side)&&
      swarmCast?.[2]===r[3]&&swarmCast[5]===r[7]&&swarmCast[0]<=t;
     const shot=(k===flame||k===cinder)&&r[5]===2&&r[4]===-1?b.casts[r[6]]:null;
     const ownThrown=shot&&castKey(shot)===k&&r[3]===shot[2]&&r[7]===shot[5]&&
      same(r[3],side)&&showCast(shot,side,t);
     const saw=sawFlights.has(r);
     if(!saw&&(k===timber||k===chakram)&&(r[5]===1||r[6]>=0))continue;
     if(saw&&(!own(r[3],side)||!showCast(b.casts[r[6]],side,t)))continue;
     const rock=k===brewRock&&r[5]===1&&brewCast.has(r[6])?b.casts[r[6]]:null;
     if(k===brewRock&&t>=brewStops.get(r))continue;
     if(rock&&(t>=brewStops.get(r[6])||t<rock[0]||rock[5]!==r[7]||rock[7]!==r[8]||rock[6]!==r[16]))continue;
     const vengeCast=b.casts[r[6]],vengeOwner=vengeShadeCast(vengeCast)?.[3]??vengeCast?.[2];
     const ourVenge=(k===vsWave&&r[5]===2||k===vsMissile&&r[5]===1)&&
      data.heroNames[vengeOwner]==='vengefulspirit'&&same(vengeOwner,side)&&castKey(vengeCast)===k&&
      vengeCast[0]<=t&&showCast(vengeCast,side,t)&&
      (k===vsWave?r[7]===vengeCast[5]:seenTrackingFlight(r,side,t)&&
       (r[7]===vengeCast[5]||(()=>{
        const pivot=vengePrimary.get(r[6]);
        return pivot?.[8]===r[7]&&pivot[1]===from&&slot(pivot[4])&&known(pivot[4],from,side);
       })()));
     const ownTracked=side!=='all'&&r[5]===1&&(k===vsMissile&&ourVenge||((rock?same(rock[24],side)&&r[4]===rock[3]:
      (k===alchThrow||k===dkTail||k===lance||k===bolt||reflected||k===plague&&primaryEnd.has(r)||k===assassinate||k===dagger||k===dzPoison&&dazzle(r[3]))&&same(r[3],side))&&seenTrackingFlight(r,side,t)));
     const launch=(k===kisses||k===cookie||k===scatter)?b.casts[r[6]]:null;
     const ownSnap=launch&&launch[1]===r[2]&&same(r[3],side)&&launch[2]===r[3]&&launch[5]===r[7]&&
      showCast(launch,side,t)&&(r[5]===2&&r[4]===-1||
       k===cookie&&r[5]===1&&launch[7]===r[8]&&same(r[4],side)&&r[4]===launch[3]);
     const clockShot=(k===cgHook||k===cgFlare||k===illuminate||k==='clinkz_burning_barrage'||k===iceShards||k===venomGale||k===grenade||
      k==='mars_spear'&&data.heroNames[r[3]]==='mars'||k==='magnataur_shockwave'&&data.heroNames[r[3]]==='magnataur')&&
      r[5]===2&&castKey(b.casts[r[6]])===k&&
      r[7]===b.casts[r[6]][5]&&r[3]===b.casts[r[6]][2]&&own(r[3],side)&&showCast(b.casts[r[6]],side,t);
     if((k===cgHook||k===cgFlare)&&!clockShot)continue;
     if((k===dragon||k===dkBreath)&&r[6]>=0&&t<b.casts[r[6]][0])continue;
     const gushCast=(k===tideGush||k===dragon||k===dkBreath)&&r[5]===2&&r[4]===-1&&r[6]>=0?b.casts[r[6]]:null;
     const ownGush=gushCast&&castKey(gushCast)===k&&r[3]===gushCast[2]&&r[7]===gushCast[5]&&
      same(r[3],side)&&showCast(gushCast,side,t);
     const tideTrackCast=(k===tideGush||k===tideDead)&&r[5]===1&&r[6]>=0?b.casts[r[6]]:null;
     const ownTideTrack=tideTrackCast&&castKey(tideTrackCast)===k&&r[3]===tideTrackCast[2]&&
      same(r[3],side)&&slot(r[4])&&visible(r[14],side)&&known(r[4],from,side)&&known(r[4],t,side)&&
      alive(r[4],t)&&showCast(tideTrackCast,side,t);
     if(side!=='all'&&!ourVenge&&!naval&&!saw&&!clockShot&&!ownSnap&&!ownTracked&&!ownMeteor&&!ownBlast&&!ownRing&&!ownJar&&!ownSwarm&&!ownThrown&&!ownGush&&!ownTideTrack)continue;
     // Projectiles towards a unit have no mask per path sample. A friendly
     // tonic never exposes an opponent's target or an unverified unit.
     if(k===rmTonic&&side!=='all'&&(!slot(r[4])||!own(r[4],side)))continue;
     const elapsed=(t-from)/1000;
     let head,tail,cone;
     if(r[5]===2){
      const line=s=>{
       const v=Math.hypot(r[12],r[13]),acc=Math.hypot(r[14],r[15]);
       let dt=s;
       if(acc>0&&r[17]>0)dt=Math.min(s,Math.max(0,(r[17]-v)/acc));
       const x=r[12]*s+r[14]*dt*(s-dt/2),y=r[13]*s+r[15]*dt*(s-dt/2);
       const f=r[16]>0?Math.min(1,r[16]/(Math.hypot(x,y)||1)):1;
       return [r[10]+x*f,r[11]+y*f];
      };
      head=line(elapsed);tail=line(Math.max(0,elapsed-.24));
      if(!naval&&k!==illuminate&&!meteor&&k!==chakram&&p.layers.areas&&r[18]>0&&r[19]>0&&r[16]>0){
       const fraction=Math.min(1,Math.hypot(head[0]-r[10],head[1]-r[11])/r[16]);
       cone=[r[10],r[11],r[18],r[18]+(r[19]-r[18])*fraction];
      }
     }else{
      if(!trackCache.has(r))trackCache.set(r,decode(r[13]));
      const path=trackCache.get(r);
      const follow=at=>{
       const i=ownTracked&&path?last(path,at,4):-1;
       if(i>=0&&i+4<path.length&&!known(r[4],path[i+4],side))return [path[i+1],path[i+2]];
       return sample(path,at);
      };
      head=follow(t);tail=follow(Math.max(from,t-(attack?95:180)));
     }
     if(head&&tail&&head.every(finite)&&tail.every(finite)){
      const hook=k==='pudge_meat_hook'&&r[5]===2;
      const retract=hook&&r[18]===0&&r[19]===0;
      const entry={key:k,actor:r[3],target:r[4],attack,head,tail,cone,cast:r[6],handle:r[9],
       from,targetHandle:(r[5]!==2||hook)&&r[4]<0?r[8]:0,
       ...((k==='witch_doctor_death_ward'||k==='witch_doctor_voodoo_switcheroo')&&r[5]===1
        ?{wardFlight:true,wardHandle:r[17]??0,wardPrior:r[18]??0}:{}),
       ...(reflected?{reflected:true}:{}),
       ...(boxDagger?{boxDagger:true}:{}),
       ...(meteor?{meteorRadius:p.layers.areas?r[18]:0}:{})};
      if(k===chakram){
       const radius=r[5]===1?r[18]:r[18]||200;
       entry.retract=r[5]===1;
       if(p.layers.areas&&radius>0&&radius<=4000)entry.radius=radius;
      }
      if(k===lance||k===bolt){
       if(r[3]<0)entry.imitation=true;
       else if(r[6]>=0&&t<b.casts[r[6]][0])continue;
      }
      if(k===timber)entry.casterPoint=hero(r[3],t,side);
      if(hook){
       entry.origin=r.slice(10,12);
       entry.retract=retract;
       entry.casterPoint=hero(r[3],t,side);
       if(retract){
        if(slot(r[4]))entry.targetPoint=hero(r[4],t,side);
        entry.ally=slot(r[4])&&data.teams?.[r[3]]===data.teams?.[r[4]];
        entry.catchUnit=hookCatch.get(r[6])?.catchUnit??null;
       }
      }
      if(r[5]===2&&(k===cookie||k===kisses))entry.fireball=true;
      if(naval){
       entry.stolen=!!(launchCast[10]&1);
       entry.origin=r.slice(10,12);
       entry.dest=[r[10]+r[12]*r[16]/Math.hypot(r[12],r[13]),r[11]+r[13]*r[16]/Math.hypot(r[12],r[13])];
       if(k===tidal&&p.layers.areas&&r[18]===r[19]&&r[18]>=750&&r[18]<2000)entry.width=r[18];
      }
      if((k===illuminate||k===venomGale)&&p.layers.areas)entry.width=r[18];
      if(clockShot){entry.origin=r.slice(10,12);entry.target=-1;}
      out.flights.push(entry);
     }
     continue;
    }
    const c=kind==='cast'?r:b.casts[r[2]],k=castKey(c);
    if(kind==='cast'&&k===brewSplit&&inTomb(c[2],t))continue;
    if(kind==='regions'&&k===brewSplit&&brewGroups.has(r[2]))continue;
    if(kind==='cast'&&brewCast.has(extra)){
     const unit=brewCast.get(extra);
     if(!allowedKey(k)||!seeBrew(unit,c,t,side)||!worldPoint(c.slice(13,15)))continue;
     const target=c[3],aim=slot(target)&&known(target,from,side)?hero(target,t,side):null;
     out.brewCasts.push({key:k,point:c.slice(13,15),handle:c[5],target:aim?target:-1,aim,cast:extra});
     continue;
    }
    if((kind==='impact'||kind==='regions')&&(k===guard||k===chains||k===fire&&b.remnants||k===activate&&b.phases))continue;
    if(k===packHunter||k===howl&&kind!=='cast')continue;
    // Wolves can scout outside their owner's vision. Query only the last
    // sample of this life, never a later position or a sibling's health.
    if(kind==='regions'&&k===wolves&&(r[9]&16)){
     // Older exports may backdate a spawn to its combat log. The
     // creation packet is the first proof of the new generation.
     const born=Math.max(from,r[22]??from);
     if(!p.layers.areas||!allowedKey(k)||t<born||t<r[14]||t<c[0]||!slot(c[2])||
        r[25]!=null&&!/^npc_dota_lycan_wolf[1-4]$/.test(cfg(r[25])))continue;
     const i=last(r[11],t,4),j=last(r[12],t,4),friendly=own(c[2],side);
     if(!friendly&&!visible(i<0?r[8]:r[11][i+3],side))continue;
     const point=i<0?r.slice(4,6):r[11].slice(i+1,i+3);
     if(!worldPoint(point))continue;
     const [life,max,stealth]=j<0?[]:r[12].slice(j+1,j+4);
     const hp=life>0&&max>=life?Math.max(1,Math.round(100*life/max)):null;
     out.areas.push({key:k,unit:true,unitKey:cfg(r[25]),owner:r[3],radius:0,point,hp,team:data.teams[c[2]],
      invisible:stealth===2,actor:friendly?c[2]:-1,cast:friendly?r[2]:null,from:friendly?born:null});
     continue;
    }
    if(kind==='regions'&&k===wolfBite&&(r[9]&32768)){
     const mod=cfg(r[25]),i=last(r[11],t,4),point=i<0?r.slice(4,6):r[11].slice(i+1,i+3);
     if(own(c[2],side)&&c[7]===r[3]&&r[0]>=c[0]&&t>=r[14]&&[wolfPrep,wolfForm].includes(mod)&&
        p.layers.states&&allowedKey(k)&&allowed(p,'state',wolfForm)&&worldPoint(point))
      out.wolfForms.push({key:k,target:-1,handle:r[3],point,prep:mod===wolfPrep,
       normal:r[7],elapsed:t-from,remaining:Math.max(0,r[7]-t+from)});
     continue;
    }
    if(kind==='cast'&&(songs.has(k)||k===lick&&onTongue.has(extra)))continue;
    if(k===tricks&&(kind!=='cast'||trickChannels.has(extra)||trickZones.has(extra)))continue;
    if(kind==='cast'&&(k===blinkStrike||k===smoke&&smokeCasts.has(extra)))continue;
    if(kind==='cast'&&(linaEffects.has(extra)||k===flameCloak||k==='lina_fiery_soul'||k==='lina_slow_burn'))continue;
    if(kind==='cast'&&(k===rush||k===staticLink||k===eye||k===plasma&&plasmaCasts.has(extra)))continue;
    if(kind==='cast'&&(k==='terrorblade_demon_zeal'||k==='terrorblade_dark_unity'))continue;
    if(kind==='cast'&&(k===ship||k===tidal||k===torrent||k==='kunkka_return'))continue;
    if(kind==='moves'&&(k===xMark||k===tidal)){
     const target=r[3],ended=t>=r[1],anchor=anchors.get(r[2]);
     if(!p.layers.flights||!allowedKey(k)||!showCast(c,side,t)||!slot(target)||!known(target,from,side)||
        !hero(target,t,side)||!worldPoint(r.slice(4,6))||!worldPoint(r.slice(6,8))||
        k===xMark&&(target!==c[3]||r[0]!==r[1]||!anchor||anchor[15]!==r[9]||anchor[1]!==r[0]||
         !known(target,anchor[0],side)||!own(target,side)&&!visible(anchor[8],side))||
        k===tidal&&!own(target,side)&&!visible(waveStarts.get(r),side)||
        !own(target,side)&&ended&&(!visible(r[8],side)||!known(target,r[1],side)))continue;
     const button=k===xMark?b.casts[r[10]]:null;
     const manual=castKey(button)==='kunkka_return'&&button[5]===c[5]&&showCast(button,side,t);
     out.moves.push({key:k,actor:target,cast:r[2],origin:r.slice(4,6),dest:ended?r.slice(6,8):hero(target,t,side),ended,manual});
     continue;
    }
    if(kind==='cast'&&(landButton(k)||k===steal&&own(c[2],side)&&t>=acquisitions.get(extra)))continue;
    if(kind==='cast'&&(k===shell||k===surge||k===blur||k===strike&&strikes.has(extra)||k===fan||k===dagger))continue;
    if(kind==='moves'&&k===strike){
     const actor=c[2],team=r[9];
     if(!p.layers.flights||!allowedKey(k)||!own(actor,side)||!slot(actor)||actor!==r[3]||
        !showCast(c,side,t)||r[10]!==c[7]||!worldPoint(r.slice(4,6))||!worldPoint(r.slice(6,8)))continue;
     const relation=team!==2&&team!==3?'neutral':team===data.teams[actor]?'ally':'enemy';
     out.moves.push({key:k,actor,cast:r[2],origin:r.slice(4,6),dest:r.slice(6,8),relation});
     continue;
    }
    if((kind==='regions'||kind==='impact')&&(k===surge||k===shell))continue;
    if(kind==='moves'&&k===vacuum){
     const target=r[3];
     if(!p.layers.flights||!allowedKey(k)||!showCast(c,side,t)||!known(target,from,side)||
        !own(target,side)&&!visible(r[8],side))continue;
     const point=hero(target,t,side);
     if(point)out.moves.push({key:k,actor:target,cast:r[2],origin:r.slice(4,6),
      dest:side==='all'?r.slice(6,8):point,point});
     continue;
    }
    if(kind==='regions'&&k===fissure){
     if(!p.layers.areas||!allowedKey(k)||!showCast(c,side,t)||r[13]!==2||!worldPoint(r.slice(16,18))||
         !own(c[2],side))continue;
     const wave=last(r[12],t,4);
     out.areas.push({key:k,cast:r[2],actor:c[2],point:r.slice(4,6),axis:r.slice(16,18),from,
      glow:wave>=0&&allowedKey(shock)&&t-r[12][wave]<380});
     continue;
    }
    if(kind==='cast'&&(snowLaunches.has(c)||k===snow&&snowCasts.has(extra)))continue;
    if(kind==='regions'&&k===iceShards){
     // A point-blank shard can arrive in the same server packet as
     // launch, one update before the combat-log cast timestamp.
     if(!p.layers.areas||!allowedKey(k)||!own(c[2],side)||c[0]>from+70||r[13]!==2||
        (r[9]&10)!==10||r[12].length!==28||!(r[7]>0&&r[7]<=15000))continue;
     const stones=[];
     for(let i=0;i<28;i+=4)if(r[12][i]===from&&worldPoint(r[12].slice(i+1,i+3)))stones.push(r[12].slice(i+1,i+3));
     if(stones.length===7)out.areas.push({key:k,actor:c[2],cast:r[2],owner:r[15],point:stones[3],radius:0,
      stones,from,remaining:Math.max(0,r[7]-(t-from))});
     continue;
    }
    if(kind==='cast'&&(k===returnChakram||sawCasts.has(extra)))continue;
    if(kind==='cast'&&stormCast(c)&&(k===remnant&&storm(c[2])||k===ball&&
       (ballCasts.has(extra)||ballFlights.at(from).some(({row:r})=>r[3]===c[2]))||k===overload&&
       (!(c[10]&4)||c[10]&(1|32|256))))continue;
    if((kind==='impact'||kind==='regions')&&stormCast(c)&&(k===remnant||k===ball||k===vortex)){
     // A talent remnant belongs to its generating flight, but uses the
     // remnant filter, icon and radius. Never draw the summon's lifetime.
     const key=k===vortex?vortex:remnant,actor=c[2];
     if(kind!=='impact'||!(r[9]&8)||!p.layers.areas||!allowedKey(key)||!showCast(c,side,t)||
        !worldPoint(r.slice(4,6))||!(r[6]>0&&r[6]<=4000)||
        (key===vortex?!(c[10]&2):cfg(r[25])!=='npc_dota_stormspirit_remnant')||
        !own(actor,side)&&(!visible(r[8],side)||!known(actor,from,side)))continue;
     out.areas.push({key,actor,cast:r[2],owner:r[3],point:r.slice(4,6),radius:r[6],impact:true,
      from,phase:(t-from)/(end-from)});
     continue;
    }
    if(kind==='cast'&&(k===ice||k===burn||k===curse||k===splinter&&balls.has(extra)))continue;
    if(kind==='cast'&&(k===spear||k===leap&&firstConnection.has(extra)||k===illuminate+'_end'||k===form&&exactTimers.has(c[2]+':modifier_'+form)))continue;
    if(k===illuminate&&kind==='channels'&&r[7]===-4){
     if(own(c[2],side)&&showCast(c,side,t)&&p.layers.states&&allowedKey(k)&&worldPoint(r.slice(5,7)))
      out.channels.push({key:k,actor:c[2],cast:r[2],point:r.slice(5,7),detached:r[8]!==c[5],
       direction:p.layers.flights&&worldPoint(r.slice(9,11))?r.slice(9,11):null,elapsed:t-from,normal:r[3]});
     continue;
    }
    if(kind==='moves'&&(k===cookie||k===spit)&&!p.layers.flights)continue;
    if(kind==='channels'&&k===kisses&&(!p.layers.states||!alive(c[2],t)))continue;
    if((kind==='regions'||kind==='impact')&&snapPool(k)&&(!own(c[2],side)||!(r[9]&8)))continue;
    if(kind==='cast'&&k===silGlobal&&silencer(c[2])&&!(c[10]&(1|32|256))){
     // The ultimate is a public, non-positional cue. Do not include
     // the caster's position, targets, or the number of affected heroes.
     if(allowedKey(k,c[2])&&!out.spellAlerts.some(a=>a.key===k))out.spellAlerts.push({key:k,at:from});
     continue;
    }
    const spiritCast=kind==='cast'&&dazzle(c?.[2])?trackSpirit(c[2],c[5],from):null;
    if(kind==='cast'&&k===dzRealm&&dazzle(c[2])){
     const phase=realms.get(c[2])?.at(from).find(e=>[e.row[3],e.row[4]].includes(c[5]));
     // On new streams only the motion controller's first cast is drawn.
     if(b.dazzleProjection&&(!phase||realmCasts.get(phase.row)!==c||!own(c[2],side)))continue;
    }
    if(kind==='cast'&&dazzle(c[2])&&(c[10]&(1<<19)))continue;
    if(kind==='cast'&&k===dzEnd&&dazzle(c[2])&&b.dazzleProjection)continue;
    if((kind==='regions'||kind==='impact')&&dazzle(c?.[2])&&[dzPoison,dzGrave,dzWave,dzSpirit,dzRealm].includes(k))continue;
    if(kind==='regions'&&k===silLast&&!own(c[2],side))continue;
    if(kind==='impact'&&k===silLast&&(!own(c[2],side)||c[11]!==5||!(r[9]&8)))continue;
    if(kind==='regions'&&k===cgFlare&&(!(r[9]&8)||!own(c[2],side)))continue;
    if(kind==='regions'&&k===cgCogs&&!(r[9]&16)&&!(r[9]&8))continue;
    if(kind==='cast'&&k===cgJet&&clockLinks.has(c[2]+':modifier_'+cgJet+':'+cgJet))continue;
    if(kind==='cast'&&[cgJet+'_toggle',cg+'armor_power',cg+'junk_mail'].includes(k))continue;
    if(kind==='regions'&&(k===missile||k===ssWards&&!(r[9]&16)||k===tideDead&&(r[9]&16)&&Array.isArray(b?.tideAnchors)))continue;
    if((kind==='regions'||kind==='impact')&&(k===swarm||k===shukuchi||isLapse(k)))continue;
    if((kind==='regions'||kind==='impact')&&k?.startsWith(rm)&&
       !([rmWhip,rmWheel,rmSpot,rmBox].includes(k)&&
        (k===rmWhip||k===rmWheel&&kind==='regions'&&(r[9]&16)||k===rmWheel&&kind==='impact'&&(r[9]&8)||
         k===rmSpot&&(r[9]&8)||k===rmBox&&kind==='impact'&&(r[9]&8))))continue;
    // Ground evidence for Box and Spotlight lacks a point-vision stream.
    // Restrict these cues to full map and caster side.
    if((kind==='regions'||kind==='impact')&&(k===rmSpot||k===rmBox||k===rmWheel)&&!own(c[2],side))continue;
    if(k===nightmare+'_end'||k===grip&&(kind==='channels'||kind==='interrupted')&&
       (!p.layers.states||!alive(c[2],t)))continue;
    if(kind==='moves'&&k===amBlink&&!p.layers.flights)continue;
    if(kind==='moves'&&k===rmCushion&&!p.layers.flights)continue;
    if(kind==='cast'&&k===rmWhip+'_crack')continue;
    if(kind==='cast'&&k===sbPocket&&(c[10]&256))continue;
    if(exactWard&&Replay.key(data.heroNames[c?.[2]])==='witch_doctor'&&
       (kind==='regions'&&k===deathWard||kind==='cast'&&wardChannels.has(extra)||
        kind==='cast'&&k===switcheroo&&b.deathWards.some(w=>w[2]===1&&w[3]===c[2]&&Math.abs(w[0]-c[0])<=70)||
        kind==='interrupted'&&k===deathWard))continue;
    const replica=kind==='regions'&&(r[9]&32768)?cfg(r[25]):null;
    // A Spring channel can start on the entity clock before the combat
    // log. Only its owner/full view may see that exact first tick.
    if(kind==='channels'&&monkey(c)&&k===spring){if(!own(c[2],side))continue;}
    else if(kind==='channels'&&k===deathWard&&Replay.key(data.heroNames[c[2]])==='witch_doctor'&&own(c[2],side)){}
    else if(spiritCast){
     if(!spiritSeen(spiritCast,from,side)||!own(c[2],side)&&
        (!visible(c[4],side)||!spiritSeen(spiritCast,t,side)))continue;
    }else if(!(kind==='regions'&&monkey(c)&&k===army&&(r[9]&8)&&own(c[2],side))&&
        !showCast(c,side,t))continue;
    if(replica){
     if(!p.layers.states||side!=='all'||!allowed(p,'state',replica))continue;
    }else if(!allowedKey(k,c[2],c))continue;
    const actor=c[2],target=c[3];
    if(k===blinkStrike&&kind==='moves'){
     if(p.layers.flights&&hero(actor,t,side)&&(own(actor,side)||visible(r[8],side)&&known(actor,from,side)))
      out.moves.push({key:k,actor,cast:r[2],origin:r.slice(4,6),dest:r.slice(6,8),ended:true,phase:(t-from)/420});
     continue;
    }
    const carrier=bearCast(c)?observedBear(c,t,side):null;
    if(k===bearReturn&&bearCast(c)){
     if(!carrier)continue;
     if(kind==='channels'&&p.layers.states)
      out.channels.push({key:k,actor,cast:r[2],point:carrier.point,elapsed:t-from,normal:r[3]||3000});
     if(kind==='moves'&&p.layers.flights&&own(carrier.owner,side)&&worldPoint(r.slice(4,6))&&worldPoint(r.slice(6,8)))
      out.moves.push({key:k,actor:carrier.owner,cast:r[2],origin:r.slice(4,6),dest:r.slice(6,8),ended:true});
     continue;
    }
    if(kind==='impact'&&(k===roar||k===bearRoar)){
     const owner=actor>=0?actor:c[24],body=k===roar?r[3]===c[5]:r[3]!==c[5];
     if(!p.layers.areas||!(r[9]&8)||!worldPoint(r.slice(4,6))||r[6]<=0||r[6]>4000)continue;
     if(!own(owner,side)&&(!visible(r[8],side)||!(body?
       known(owner,from,side)&&known(owner,t,side):bearAt(from,side,r[3])&&bearAt(t,side,r[3]))))continue;
     out.areas.push({key:k,actor,cast:r[2],owner:r[3],point:r.slice(4,6),radius:r[6],impact:true,phase:(t-from)/(end-from),from});
     continue;
    }
    if((gyroPulseOnly.has(k)||k===nightFeast||k===nightDark)&&kind!=='cast')continue;
    if(kind==='regions'||kind==='impact'){
     if(k===edge||k===stampede||k===cart||k===mount)continue;
     if(k===stomp&&(!(r[9]&8)||!(own(actor,side)||visible(r[8],side)&&known(actor,t,side))))continue;
     if(k===tideAnchor&&(kind!=='impact'||!(r[9]&8)||!(own(actor,side)||visible(r[8],side)&&known(actor,from,side)&&known(actor,t,side))))continue;
    }
    if(k===relocate&&exactRelocates.has(kind==='cast'?extra:r[2]))continue;
    if((kind==='regions'||kind==='impact')&&(k===nightVoid||k===nightFear)){
     if(!(r[9]&8)||k===nightVoid&&kind!=='impact'||k===nightFear&&kind!=='regions')continue;
     if(k===nightVoid&&(!(r[9]&2048)||!r.slice(4,6).every(x=>finite(x)&&x>0&&x<32768)||r[6]!==400))continue;
    }
    if(kind==='impact'&&k===ship){
     if(p.layers.areas&&own(actor,side))
      out.areas.push({key:k,actor,cast:r[2],owner:r[3],point:r.slice(4,6),radius:r[6],stolen:!!(c[10]&1),impact:true,phase:(t-from)/(end-from),from});
     continue;
    }
    if(kind==='regions'&&k===xMark){
     const dest=hero(target,t,side);
     if(p.layers.areas&&dest&&known(target,from,side)&&(own(target,side)||visible(r[8],side)))
      out.areas.push({key:k,actor,cast:r[2],owner:r[3],target,point:r.slice(4,6),radius:0,
       dest:p.layers.flights?dest:null,from});
     continue;
    }
    if(kind==='impact'&&k===axeCall&&axe(actor)){
     if(!p.layers.areas||!showCast(c,side,t)||(r[9]&2057)!==2057||r[3]!==c[5]||
        !worldPoint(r.slice(4,6))||r[6]<=0||r[6]>1000||
        !own(actor,side)&&!visible(r[8],side))continue;
     const hits=new Set((axeTaunts.get(r[2])??[]).filter(m=>m.target>=0&&seenAxeTaunt(m,t,side)).map(m=>m.target));
     out.areas.push({key:k,actor,cast:r[2],point:r.slice(4,6),radius:r[6],impact:true,from,
      axeCount:hits.size,phase:(t-from)/(end-from)});
     continue;
    }
    if(kind==='impact'&&k===manaVoid){
     if(p.layers.areas&&(r[9]&2056)===2056&&worldPoint(r.slice(4,6))&&r[6]>=400&&r[6]<=1200&&
        (side==='all'||visible(r[8],side)&&known(target,from,side)&&known(target,t,side)))
      out.areas.push({key:k,actor,cast:r[2],owner:r[3],point:r.slice(4,6),radius:r[6],impact:true,phase:(t-from)/(end-from),from});
     continue;
    }
    if(kind==='impact'&&k===cgHook&&r[6]===0){
     if(!p.layers.flights||!p.layers.areas||!own(actor,side))continue;
     const row=latches.get(r[2]),j=row?.[4]??-1;
     if(!row||row[1]!==from||row[8]!==r[3]||!worldPoint(r.slice(4,6)))continue;
     const unit=cfg(r[25]),ally=slot(j)&&data.teams[j]===data.teams[actor];
     if(slot(j)&&(!known(j,from,side)||!known(j,t,side)))continue;
     if(r[3]>0&&!slot(j)&&side!=='all'&&!creeps?.(t,p.layers,null,r)?.length)continue;
     out.areas.push({key:k,actor,cast:r[2],from,owner:r[3],point:r.slice(4,6),radius:0,impact:true,latch:true,
      target:j,ally,unitKey:unit,phase:(t-from)/(end-from)});
     continue;
    }
    if(kind==='impact'){
     if(!p.layers.areas)continue;
     if(k===dkTail){
      if((r[9]&2057)===2057&&worldPoint(r.slice(4,6))&&(own(actor,side)||
         visible(r[8],side)&&known(actor,from,side)&&known(target,from,side)&&known(target,t,side)))
       out.areas.push({key:k,actor,cast:r[2],owner:r[3],point:r.slice(4,6),radius:r[6],impact:true,from,
        phase:(t-from)/(end-from)});
      continue;
     }
     if(side!=='all'&&!same(actor,side)){
      if(k===inner||k===blind||k===stomp||k===whirl||k===clap||k===tideAnchor||k===esMag){if(!visible(r[8],side)||!known(actor,from,side)||!known(actor,t,side))continue;}
      else if(k===esPetrify){if(!visible(r[8],side)||!known(actor,from,side)||!known(actor,t,side)||slot(target)&&(!known(target,from,side)||!known(target,t,side)))continue;}
      else if(k!==nightVoid||!visible(r[8],side)||!known(target,from,side)||!known(target,t,side))continue;
     }
     const mark={key:k,actor,cast:r[2],owner:r[3],point:r.slice(4,6),radius:r[6],impact:true,phase:(t-from)/(end-from)};
     if(k===nightVoid||k===rmBox||k===rmWheel||k===tideAnchor||k===esMag||k===esPetrify)mark.from=from;
     if(k===esMag)mark.secondary=!!(r[9]&256);
     if(k==='pudge_meat_hook'){
      const info=hookCatch.get(r[2]);
      mark.catchUnit=r.length>25?cfg(r[25]):null;
      mark.target=info?.slot??-1;
      mark.ally=slot(mark.target)&&data.teams?.[actor]===data.teams?.[mark.target];
     }
     if((r[9]&512)&&(r[9]&2048)){
      if(r[13]!==3||![r[4],r[5],r[16],r[17]].every(x=>finite(x)&&x>0&&x<32768)||
         !finite(r[6])||r[6]<0||r[6]>4000)continue;
      mark.axis=r.slice(16,18);
      mark.shape=r[13];
     }
     if(k===tideAnchor){
      const dup=out.areas.findIndex(a=>a.key===tideAnchor&&a.actor===actor&&Math.abs(a.from-from)<=70);
      if(dup>=0){if(out.areas[dup].auto)out.areas[dup]=mark;}else out.areas.push(mark);
     }else out.areas.push(mark);
    }else if(kind==='regions'){
     // A native Shrapnel charge and its ground marker can arrive in
     // the same packet with the particle clock one game tick later.
     const armed=k===shrapnel&&(r[9]&16384)&&r[14]===r[22]&&r[14]-from<=70;
     if((!replica&&!p.layers.areas)||t<r[14]&&!armed||k==='zuus_thundergods_wrath'||k===grasp&&!own(actor,side))continue;
     const unitKey=r[9]&16?cfg(r[25]):null;
     // An entity mask alone cannot establish enemy true sight.
     if(side!=='all'&&!same(actor,side)&&(k.startsWith('item_ward_')||k==='broodmother_sticky_snare'))continue;
     const change=last(r[11],t,4);
     const mask=change<0?r[8]:r[11][change+3];
     if(side!=='all'&&!same(actor,side)&&(!visible(mask,side)||!visible(r[8],side)))continue;
     if(side!=='all'&&k==='lion_finger_of_death'&&(r[9]&256)&&!visible(r[8],side))continue;
     if(k===dkGround){
      if(own(actor,side)&&(r[9]&15)===15&&r[6]>0&&worldPoint(r.slice(4,6)))
       out.areas.push({key:k,actor,cast:r[2],owner:r[3],point:r.slice(4,6),radius:r[6],from,
        remaining:Math.max(0,(r[7]>0?from+r[7]:end)-t)});
      continue;
     }
     if(k===alchAcid){
      if(r[6]>0&&worldPoint(r.slice(4,6)))
       out.areas.push({key:k,actor,cast:r[2],owner:r[3],point:r.slice(4,6),radius:r[6],from,
        remaining:Math.max(0,(r[7]>0?from+r[7]:end)-t)});
      continue;
     }
     if(k===smoke){
      // The aura on each victim is refreshed in 50 ms steps. Only
      // the fixed thinker has the smoke screen's normal duration.
      if(r[6]>0&&r[6]<4000&&worldPoint(r.slice(4,6)))
       out.areas.push({key:k,actor,cast:r[2],owner:r[3],point:r.slice(4,6),from,radius:r[6],
        remaining:Math.max(0,r[7]-(t-from))});
      continue;
     }
     if(k===torrent){
      // Old exports contain a thinker position but no splash clock. Never
      // reveal its location to opponents based on the thinker's mask alone.
      const measured=(r[9]&74)===74&&r[10]>from&&r[10]<r[1],start=measured?r[10]:from+1600,warning=t<start;
      if(!measured&&!warning||warning&&!own(actor,side)||!worldPoint(r.slice(4,6)))continue;
      out.areas.push({key:k,actor,cast:r[2],owner:r[3],point:r.slice(4,6),from,warning,stolen:!!(c[10]&1),
       radius:r[6]>0&&r[6]<2000?r[6]:0,remaining:warning?start-t:0});
      continue;
     }
     if(side!=='all'&&(r[9]&32)&&(!known(target,from,side)||!known(target,t,side)))continue;
     if(k===ignis&&unitKey==='npc_dota_ignis_fatuus'&&r[12].length){
      const i=last(r[12],t,4),point=change<0?r.slice(4,6):r[11].slice(change+1,change+3);
      if(i<0||!(r[6]>0&&r[6]<2000)||!worldPoint(point))continue;
      const [hp,max,on]=r[12].slice(i+1,i+4);
      if(hp>0&&hp<=max)out.areas.push({key:k,actor,cast:r[2],owner:r[3],point,radius:r[6],from,
       pips:Math.ceil(8*hp/max),lit:on===1});
      continue;
     }
     if(jakiroAxis(k)){
      const point=r.slice(4,6),axis=r.slice(16,18),radius=r[6],normal=r[7],secondary=!!(r[9]&256);
      // A particle does not establish the enemy's vision along the axis.
      if(!own(actor,side)||(r[9]&522)!==522||r[13]!== (k===breath?4:3)||axis.length!==2||
         !worldPoint(point)||!worldPoint(axis)||!(normal>0&&normal<=15000&&radius>=0&&radius<=1000))continue;
      const elapsed=t-from;
      // Macropyre's sweep is a visual transition into its first 0.5s
      // burn check. Target effects are sourced exclusively from modifiers.
      const progress=Math.min(1,k===breath?elapsed/normal:k===pyre?elapsed/500:1);
      const front=axis.map((v,i)=>point[i]+(v-point[i])*progress);
      out.areas.push({key:k,actor,cast:r[2],owner:r[3],from,point,axis,radius,normal,secondary,front,
       warning:t<r[10],remaining:Math.max(0,normal-elapsed),frontRadius:k===breath?radius+125*progress:radius});
      continue;
     }
     if(k===cgCogs||k===cgHook){
      const unit=!!(r[9]&16);
      if(!unit&&(!(r[9]&8)||!p.layers.states||!allowed(p,'state',k===cgHook?'modifier_stunned':'modifier_rattletrap_cog_push')))continue;
      if(!unit&&(!visible(mask,side)||!visible(r[8],side)))continue;
      // An unselected hero entity can be pushed as well. Show its own
      // samples to observers, never borrow the selected hero's position.
      const copy=!unit&&k===cgCogs&&data.heroNames.includes(cfg(r[25]));
      if(copy?side!=='all':!unit&&creeps&&!creeps(t,p.layers,null,r).length)continue;
      const point=change<0?r.slice(4,6):r[11].slice(change+1,change+3),wave=last(r[12],t,4);
      if(!worldPoint(point))continue;
      // Charge is independent of life. A spent cog can still be moving.
      const recent=change>=0&&own(actor,side)&&t-r[11][change]<120&&p.layers.flights;
      const prev=recent?last(r[11],t-220,4):-1;
      const trail=recent?(prev<0?r.slice(4,6):r[11].slice(prev+1,prev+3)):null;
      out.areas.push({key:k,actor,cast:r[2],owner:r[3],from,point,radius:0,unit,unitKey,
       charged:wave>=0?r[12][wave+3]>0:null,enhanced:wave>=0&&r[12][3]===115,
       shape:r[13],trail,remaining:Math.max(0,r[7]-(t-from))});
      continue;
     }
     // Arena stores wall impacts here. The circle itself stays put.
     const wave=k==='mars_arena_of_blood'?-1:last(r[12],t,4);
     const freshWave=wave>=0&&(change<0||r[12][wave]>=r[11][change]);
     const point=k===trollAxes||k===nightFear||k===stomp?hero(actor,t,side):k===rmWheel||k===tideRavage?r.slice(4,6):freshWave?r[12].slice(wave+1,wave+3):change>=0?r[11].slice(change+1,change+3):r.slice(4,6);
     if((r[9]&1024)&&t>=r[18])continue;
     const radius=wave>=0?r[12][wave+3]:t<(r[18]??from)&&k!=='invoker_chaos_meteor'?0:r[6];
     if(!point?.every(finite)||!finite(radius)||radius<0||radius>4000)continue;
     out.areas.push({key:k,actor,cast:r[2],owner:r[3],point,radius:(k===ssWards||k===ssUrn)&&(r[9]&16)?0:radius,replica,bearer:replica?bearer(c):null,warning:t<r[10],shape:r[13],unit:!!(r[9]&16),unitKey,
      ...(k===shrapnel?{remaining:Math.max(0,(t<r[10]?r[10]:r[9]&4096?from+r[7]:end)-t)}:{}),
      axis:r[16]>0&&r[17]>0&&(k!==gale||r[9]&512)?r.slice(16,18):null,secondary:!!(r[9]&256),thread:!!(r[9]&131072),
      reflected:k==='lion_finger_of_death'&&cfg(r[25])==='item_lotus_orb',
      ...(k===esStone&&esMagStoneTimes.has(r[3])&&t>=esMagStoneTimes.get(r[3])?{magnetized:true}:{}),
      ...(k===rmWheel?{wheel:true,remaining:wave>=0&&t<r[12][wave]+(r[7]||2500)?r[12][wave]+(r[7]||2500)-t:0}:
       k===rmSpot?{spotlight:true,remaining:Math.max(0,(r[7]||0)-(t-from))}:
       k===tideRavage?{ravage:true}:{}),
      ...(k===frog?{stomping:wave>=0&&t-r[12][wave]<220}:{}),
      formation:r[9]&8192?Math.max(0,t-r[10])*.6:null,
      phase:wave>=0?(t-r[12][wave])/1000:(t-(k===grasp||k===callDown?r[10]:from))/1000,normal:r[7],from});
    }else if(kind==='cast'){
     if(k===wrShackle&&t>=shackleImpact.get(extra)||k===xMark&&anchors.has(extra))continue;
     if(k==='windrunner_tailwind'||(k===windrun||k===focus)&&b.windTargets&&Replay.key(data.heroNames[actor])==='windrunner')continue;
     if(k===amBlink||k===totem||k===shock||k===echo&&echoHits.has(extra))continue;
     if(k===counter&&actor===am){
      const info=returns.get(c);
      if(info&&t-from<430&&(p.layers.states||p.layers.flights)){
       const visiblePair=visible(c[4],side)&&known(target,from,side)&&known(target,t,side);
       const spell=visiblePair&&p.layers.flights&&info.keys.size===1&&(!info.flight||t>=info.flight[0])?[...info.keys][0]:null;
       const aim=spell&&spell!==laguna&&!info.flight&&worldPoint(c.slice(17,19))&&worldPoint(c.slice(13,15));
       out.reflections.push({actor,at:from,cast:extra,spell,flash:p.layers.states,
        target:aim?target:null,origin:aim?c.slice(13,15):null,aim:aim?c.slice(17,19):null});
      }
      continue;
     }
     if(ioRadiusButtons.has(k)||k===ssFowl||k===mount||k===dirge||k===esStone&&earthSpirit(actor))continue;
     if(k===ssShock&&(c[10]&256))continue;
     if(k===reverse&&hasReturn.has(extra))continue;
     const item=k.startsWith('item_');
     const projectionPoint=spiritCast&&worldPoint(c.slice(13,15))?c.slice(13,15):null;
     const inFlight=(storm(actor)||data.heroNames[actor]==='rubick')&&worldPoint(c.slice(13,15))&&ballFlights.at(from).some(({row:r})=>
      r[3]===actor&&(own(actor,side)||visible(r[8],side)&&showCast(b.casts[r[2]],side,t)));
     const duringFist=data.heroNames[actor]==='ember_spirit'&&steps.at(from).some(e=>e.kind==='step');
     const shade=kind==='cast'?vengeShadeCast(c):null;
     const shadeOrigin=shade&&shadeVisible(c,side,t)&&worldPoint(c.slice(13,15))?c.slice(13,15):null;
     const point=carrier?.point??projectionPoint??shadeOrigin??(duringFist&&own(actor,side)&&worldPoint(c.slice(13,15))?c.slice(13,15):null)??(inFlight?c.slice(13,15):hero(actor,t,side))??(side==='all'&&c[13]>0?c.slice(13,15):null);
     if(!point)continue;
     if(item)items.add(actor+':'+k);
     const aimAt=c[19]??from;
     let aim=null;
     const liveAim=t>=(firstConnection.get(extra)??Infinity)&&(side==='all'||same(actor,side));
     if(k!==tbSunder&&(k!==lift||!liftRegions.has(extra))&&(k!==fadeBolt||!b.fadeBolts)&&k!==plague&&k!==venomGale&&k!==strike&&k!==assassinate&&k!==grenade&&k!==focus&&k!==gale&&k!==powershot&&(k!==vortex||!storm(actor))&&k!==cgHook&&k!==cgFlare&&(k!==silLast||c[11]!==5)&&k!==esRoll&&k!==esSmash&&k!==esGrip&&k!==gobble&&k!==lasso&&k!==callDown&&k!==missile&&k!==flak&&k!==nightFeast&&k!==nightDark&&k!==nightFear&&t>=aimAt&&actor!==target&&!liveAim){
      if(slot(target)&&known(target,aimAt,side)&&known(target,t,side))
       aim=c[17]>0&&c[18]>0?c.slice(17,19):hero(target,aimAt,side);
      else if(k===soulRip&&target<0&&c[16]===3&&side!=='all')aim=ripTomb(c,t,side);
      else if(side==='all'&&c[16]>0&&c[17]>0&&c[18]>0){
       const first=firstLaunch.get(c);
       if(!first||first.matches&&first.time<=t)aim=c.slice(17,19);
      }
     }
     // A unit-order pointer and a rewind are distinct. Point the first
     // at the ally's departure position only once that packet is known.
     const rewind=k===allyLapse?rewinds.get(extra):null;
     if(rewind){
      aim=own(actor,side)&&t>=rewind[0]?rewind.slice(4,6):null;
     }
     if(k===laguna||k===dragon||k===strikeArray||k===activate&&b.remnants||k===rift&&out.rifts.length||k===lightning||k===vsSwap&&vengeSwaps.has(extra))aim=null;
     const switchWard=k==='item_ward_dispenser'&&c[11]===9&&(side==='all'||same(actor,side));
     const treads=k==='item_power_treads'&&c[6]>0;
     const stat=treads&&treadPackets.get(treadPacket(c))!==c?-1:c[20];
     out.casts.push({key:k,item,actor,point,aim,origin:c.slice(13,15),at:from,cast:extra,...(inFlight?{inFlight:true}:{}),...(projectionPoint?{spirit:true}:{}),bearer:item&&actor<0?bearer(c):'',
      toggle:c[10]&24,stat,charges:c[21],trigger:!!(c[10]&256),switchWard,
      ...(k===esSmash?{castType:c[11]}:{})});
     if(k===howl){
      const scope=c[10]&(3<<24);
      out.casts.at(-1).scope=scope===(1<<24)?'局部':scope===(2<<24)?'全图':'';
     }
     if(k===cookie&&own(actor,side)&&slot(target)&&data.teams[actor]===data.teams[target])
      out.casts.at(-1).fed=target;
     if(k===tombstone&&p.layers.areas&&tombPoint(placedTombs.get(extra),t,side))out.casts.at(-1).deployed=true;
     if(k==='invoker_invoke'&&invoked?.has(extra)&&(side==='all'||same(actor,side)))
      out.casts.at(-1).invoked=invoked.get(extra);
     if(t>=switchEnds.get(extra))out.casts.at(-1).superseded=true;
     if(treads||((c[10]&24)&&c[5]>0&&c[6]>0)){
      // Keep every log event for review. Draw one label per entity,
      // selecting only among switches visible at the requested instant.
      if(!shownSwitches)shownSwitches=new Map();
      const id=c[5]+':'+c[6],current=out.casts.at(-1),prev=shownSwitches.get(id);
      if(prev&&(prev.at>from||prev.at===from&&prev.cast>extra))current.superseded=true;
      else{
       if(prev)prev.superseded=true;
       shownSwitches.set(id,current);
      }
     }
    }else if(kind==='connections'){
     // Unit locations are global. A hero's pursuit or tether still
     // belongs to that hero's side and requires a live, visible endpoint.
     if(side!=='all'&&!same(actor,side))continue;
     if(k===mount&&(!p.layers.states||!allowed(p,'state',mountState)||!slot(r[4])||data.teams?.[r[4]]!==data.teams?.[actor]))continue;
     const origin=hero(actor,t,side),recipient=r[4];
     if(!origin)continue;
     let dest;
     const extraIo=k===ioTether?ioFacts.get(r.slice(0,4).join(':')):null;
     if(slot(recipient)){
      if(known(recipient,from,side))dest=hero(recipient,t,side);
     }else{
      const u=k===trollTrance&&side!=='all'?null:creeps?.(t,p.layers,null,r)[0];
      if(u)dest=[u.x,u.y];
      else if(extraIo&&(extraIo[4]!==1||p.layers.lanes)&&(extraIo[4]!==2||p.layers.neutrals)){
       const track=extraIo[6],i=last(track,t,4);
       if(i>=0&&visible(track[i+3],side))dest=track.slice(i+1,i+3);
      }
     }
     const boost=extraIo&&allowedKey(ioOvercharge,actor)?last(extraIo[5],t,2):-1;
     if(dest)out.connections.push({key:k,cast:r[2],actor,target:recipient,handle:r[3],origin,dest,from,
      ally:slot(recipient)&&data.teams?.[actor]===data.teams?.[recipient],
      ...(k===sbCharge&&p.layers.flights?{pursuit:true}:{}),
      ...(k===leap&&p.layers.flights?{trails:windTrails(actor,from,t,side)}:{}),
      ...(boost>=0&&t<extraIo[5][boost+1]?{overcharged:true}:{})});
    }else if(kind==='moves'){
     if(k===timber){
      if(!p.layers.flights||!own(actor,side))continue;
      const dest=t>=r[1]?r.slice(6,8):hero(actor,t,side);
      if(dest)out.moves.push({key:k,actor,cast:r[2],origin:r.slice(4,6),dest,tree:r.slice(9,11),ended:t>=r[1]});
      continue;
     }
     if(!known(r[3],from,side)||!known(r[3],t,side))continue;
     if(k===totem){
      const dest=hero(actor,t,side);
      if(p.layers.flights&&dest&&own(actor,side)&&r[3]===actor)
       out.moves.push({key:k,cast:r[2],actor,origin:r.slice(4,6),dest,trail:windTrails(actor,from,t,side).at(-1)||[]});
      continue;
     }
     if(k===ball){
      if(!p.layers.flights||!alive(actor,t)||!own(actor,side)&&!visible(r[8],side))continue;
      const ended=t>=r[1],now=Math.min(t,r[1]),dest=ended?r.slice(6,8):hero(actor,t,side);
      if(!dest||ended&&!own(actor,side)&&!known(actor,now,side))continue;
      const tail=windTrails(actor,Math.max(from,now-380),now,side).at(-1)||[];
      out.moves.push({key:k,cast:r[2],actor,origin:r.slice(4,6),dest,ended,trail:tail,
       elapsed:t-from,fade:ended?(t-r[1])/320:0});
      continue;
     }
     if(k===vortex){
      if(!p.layers.flights||!p.layers.states||!allowed(p,'state',pull)||!visible(r[8],side)&&!own(r[3],side))continue;
      // Discard voluntary movement during immunity. Restart at the
      // actual position when control becomes effective.
      let since=from;
      for(const [,end] of stormImmune.get(r[3])||[])if(end>since&&end<=t)since=end;
      const origin=since===from?r.slice(4,6):hero(r[3],since,side);
      const dest=hero(r[3],t,side);
      if(dest&&origin)out.moves.push({key:k,cast:r[2],actor:r[3],origin,dest,ended:false});
      continue;
     }
     if(isLapse(k)){
      if(!p.layers.flights||!own(actor,side)||!own(r[3],side)||!alive(r[3],t))continue;
      const origin=r.slice(4,6),dest=r.slice(6,8);
      out.moves.push({key:k,cast:r[2],origin,dest,actor:r[3],ended:true,
       rewind:true,ally:k===allyLapse,at:from,phase:(t-from)/(end-from)});
      continue;
     }
     if((k===blast||k===adaptive||k===flame||k===waveform||k===cgHook||k===cgCogs||k===blind||k===inner||k===grenade||k===esSmash||k===esGrip)&&!p.layers.flights)continue;
     if(side!=='all'){
      if(k===blast||k===adaptive||k===flame||k===cgCogs||k===blind||k===inner||k===grenade||k===esSmash||k===esGrip){
       if(!visible(r[8],side)||!showCast(c,side,from)||!showCast(c,side,t)||
          t>=r[1]&&!known(r[3],r[1],side))continue;
      }else if(!same(r[3],side)||!same(actor,side))continue;
     }
     // During a push expose only the distance already travelled.
     const dest=k!==amBlink&&t<r[1]?hero(r[3],t,side):r.slice(6,8);
     if(dest)out.moves.push({key:k,...(k===amBlink?{phase:(t-from)/(end-from)}:{}),cast:r[2],origin:r.slice(4,6),dest,actor:r[3],ended:t>=r[1],
      ...(k===grenade?{handle:r[11]}:{}),
      ally:slot(actor)&&slot(r[3])&&data.teams?.[actor]===data.teams?.[r[3]],
      ...(k===esSmash||k===esGrip?{self:r[3]===actor,castType:c[11]}:{})});
    }else if(kind==='springEnd'){
     if(own(actor,side))out.channels.push({key:k,actor,cast:r[2],outcome:springEnds[r[9]]});
    }else if(kind==='interrupted'){
     const cue={key:k,actor,cast:r[2],interrupted:true};
     if(k===powershot)cue.charge=true;
     if(Object.hasOwn(targetedChannels,k)){
      cue.bar=true;
      cue.reason=slot(target)&&(k!==grip||known(target,t,side))&&!alive(target,r[1])?'target_dead':'interrupted';
     }
     out.channels.push(cue);
    }else if(kind==='channels'){
     const place=(side==='all'||same(actor,side))&&r[5]>0?r.slice(5,7):null;
     const dest=r[7]>0?null:place;
     if(r[7]>0&&place&&p.layers.areas&&t>=r[8])
      out.areas.push({key:k,actor,cast:r[2],point:place,radius:r[7],warning:true,phase:(t-from)/1000});
     const cue={key:k,actor,cast:r[2],dest,elapsed:t-from,normal:r[3]};
     if(k===kisses)cue.remaining=Math.max(0,r[3]-cue.elapsed);
     if(k===rmWhip||k===powershot)cue.charge=true;
     if(k===deathWard&&Replay.key(data.heroNames[actor])==='witch_doctor')cue.remaining=Math.max(0,r[3]-cue.elapsed);
     if(r[7]===-3&&t===end-1)cue.truncated=true;
     if(Object.hasOwn(targetedChannels,k)){
      cue.bar=true;
      // Grip is linked only while the corresponding target modifier lives.
      if(k===grip){out.channels.push(cue);continue}
      cue.target=target;
      cue.targetHandle=c[7];
      if(slot(target))cue.targetPoint=hero(target,t,side);
      else if(c[7]>0){
       const samples=k===ssShackles&&Array.isArray(r[10])&&r[9]===c[7]?r[10]:null;
       const sampleAt=samples?last(samples,t,4):-1;
       if(sampleAt>=0&&visible(samples[sampleAt+3],side)&&worldPoint(samples.slice(sampleAt+1,sampleAt+3)))
        cue.targetPoint=samples.slice(sampleAt+1,sampleAt+3);
       const u=!samples&&!cue.targetPoint&&creeps?.(t,p.layers,null,[r[0],r[1],r[2],c[7]])[0];
       if(u)cue.targetPoint=[u.x,u.y];
       else if(k===ssShackles&&!samples&&!cue.targetPoint){
        const ward=shamanWards.get(c[7])?.find(z=>z[0]<=t&&t<z[1]);
        if(ward){
         const change=last(ward[11],t,4);
         const mask=change<0?ward[8]:ward[11][change+3];
         if(own(actor,side)||visible(mask,side)&&visible(ward[8],side))
          cue.targetPoint=change<0?ward.slice(4,6):ward[11].slice(change+1,change+3);
        }
       }
      }
     }
     out.channels.push(cue);
    }
   }
   for(const scene of scenes)scene.at(out,t,side);
   if(baneEvents)for(const ev of baneEvents)baneEffect(out,ev,t,side);
   for(const [j,marks] of out.badges){
    const display=marks.filter(m=>!items.has(j+':'+m.skill))
     .sort((a,b)=>a.rank-b.rank||Number(!!b.icon)-Number(!!a.icon));
    for(const mark of display)delete mark.family;
    if(display.length)out.badges.set(j,display);else out.badges.delete(j);
   }
   if(out.moves.some(m=>m.key===vortex))out.moves=out.moves.filter(m=>m.key!==vortex||
    out.badges.get(m.actor)?.some(mark=>mark.detail==='storm-pull'));
   for(const z of out.areas){
    if(!controls.has(z.owner)||!p.layers.states)continue;
    const remaining=z.normal>0?Math.max(0,z.normal-(t-z.from)):null;
    out.cards.push({key:z.key,count:controls.get(z.owner).size,remaining,normal:z.normal,point:z.point});
   }
   if(p.layers.states&&p.layers.flights)for(const {c,target} of attackers){
    const primary=primaries.get(c);
    if(primary!==undefined)out.curseLines.push({source:target,target:primary,
     origin:hero(target,t,side),dest:hero(primary,t,side)});
   }
   return out;
  }
  const shamanWards=new Map();
  for(const z of b?.regions??[]){
   const k=castKey(b.casts[z[2]]);
   if((k!==ssWards&&k!==ssUrn)||!(z[9]&16))continue;
   if(!shamanWards.has(z[3]))shamanWards.set(z[3],[]);
   shamanWards.get(z[3]).push(z);
  }
  function playbackTime(from,to,side){
   const missed=index.missed(millis(from),millis(to),r=>{
    const c=b.casts[r[2]];
    return allowedKey(castKey(c),c[2],c)&&(monkey(c)&&castKey(c)===spring?own(c[2],side):showCast(c,side,r[0]));
   });
   return missed===null?to:missed/1000;
  }
  return {at,active,heroRules,hero,alive,known,disguiseStart,enhanced,stolen,hasMonkeyKing,hasCreeps:!!creeps,unitsAt,innates,stateAllowed,sourceKnown,p,skills,effects,choices,playbackTime};
 }
 return {create,owner,involved,timedState,category,priority,generic,globals,globalNames,layers,unitLayers,categories,groupKeys,targetedChannels,save,select,chosen,defaults,visible};
})();
