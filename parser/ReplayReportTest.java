package io.github.fenghanyue.dotareplay;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Arrays;
import java.util.Map;
import skadistats.clarity.wire.shared.demo.proto.Demo.CGameInfo.CDotaGameInfo;

/** Cases not covered by the ten heroes in the public test match. */
public final class ReplayReportTest {
  public static void main(String[] args) throws Exception {
    assert ReplayExport.shareWeaverLapseCooldown(0f,30f).floatValue()==30f; // first ally packet
    assert ReplayExport.shareWeaverLapseCooldown(30f,0f).floatValue()==30f; // first self packet
    assert ReplayExport.shareWeaverLapseCooldown(null,0f).floatValue()==0f;
    assert ReplayExport.shareWeaverLapseCooldown(null,null)==null;
    // The two Plasma Field thinkers can be born together. Preserve the
    // observed launch offset (including packet quantisation) exactly once.
    assert BattleExport.plasmaStart(1033,1000,1000,false)==1033;
    assert BattleExport.plasmaStart(1033,1000,1000,true)==1033;
    assert BattleExport.plasmaStart(1033,1000,1800,true)==1833;
    assert BattleExport.plasmaStart(1033,1000,1867,true)==1900;
    assert BattleExport.plasmaStart(1033,1000,1800,false)==-1;
    assert BattleExport.plasmaStart(1033,1000,2600,true)==-1;
    // A shared hero name never promotes an illusion or a clone to a
    // roster target. The particle still identifies its own unit handle.
    assert BattleExport.blinkTarget(0,true,3,2,"bex")==1;
    assert BattleExport.blinkTarget(0,true,2,2,"crystal_maiden")==2;
    assert BattleExport.blinkTarget(0,false,2,2,"npc_dota_creep_lane")==3;
    assert BattleExport.blinkTarget(0,false,3,2,"npc_dota_creep_siege")==3;
    assert BattleExport.blinkTarget(0,false,4,2,"npc_dota_creep_neutral")==4;
    assert BattleExport.blinkTarget(128,true,3,2,"spirit_breaker")==5;
    assert BattleExport.blinkTarget(0,false,3,2,"meepo")==6;
    assert BattleExport.blinkTarget(0,false,0,2,null)==6;
    BattleRules rikiRules=new BattleRules("dota_v7056");
    String trade="riki_tricks_of_the_trade";
    assert BattleCatalog.channel(trade,1)==2000;
    assert rikiRules.size(trade,"riki_tricks",425,425,425,425)==425;
    assert rikiRules.size(trade,"riki_tricks",425,450,450,450)==0;
    assert BattleCatalog.radius("riki_smoke_screen",1)+
        BattleCatalog.radiusBonus("riki_smoke_screen",java.util.Set.of("special_bonus_unique_riki_7"))==450;
    // Laguna Blade uses the actual CP handles. A reflected particle cannot
    // authorize a forward beam, or a hit on the illusion's owner.
    assert BattleExport.lagunaPair(101,202,101,202,false);
    assert !BattleExport.lagunaPair(101,202,101,203,false);
    assert !BattleExport.lagunaPair(101,202,202,101,false);
    assert BattleExport.lagunaPair(101,202,202,101,true);
    assert !BattleExport.lagunaPair(101,0,202,101,true);
    assert !BattleExport.lagunaPair(101,202,0,0,false);
    assert !BattleExport.lagunaPair(101,0,101,16777215,false);
    BattleRules linaRules=new BattleRules("dota_v7055");
    assert linaRules.shape(BattleRules.LAGUNA)==BattleRules.BAND;
    assert new BattleRules("unknown").shape(BattleRules.LAGUNA)==0;
    assert linaRules.width("lina_dragon_slave",1075).equals(new BattleRules.Width(275,200));
    assert linaRules.width("lina_dragon_slave",1275).equals(new BattleRules.Width(275,200));
    assert BattleCatalog.radius("lina_light_strike_array",1)==250;
    assert linaRules.size("lina_light_strike_array","lina_spell_light_strike_array",250,250,250,250)==250;
    assert linaRules.size("lina_light_strike_array","lina_spell_light_strike_array",250,0,0,0)==0;
    var clock = new ReplayExport("1", 2, 0, null, null, 0);
    clock.startTick=clock.previousTick=100;
    clock.updateClock(100,false,20);
    clock.updateClock(130,false,20);
    clock.updateClock(131,true,20);
    clock.updateClock(331,true,20);
    assert Math.round(clock.estimatedClock*1000)==1000;
    clock.updateClock(332,false,223);
    assert Math.round(clock.estimatedClock*1000)==1000; // resume never winds back
    clock.updateClock(363,false,223);
    assert Math.round(clock.estimatedClock*1000)==2000;
    clock.updateClock(364,true,223);
    clock.updateClock(394,false,252);
    assert clock.pausedTicks==232&&clock.pauses.size()==2;
    var units=new BattleCreeps();
    var wave=units.new Track(10,0,0,2);
    for(int i=0;i<=50;i++)wave.sample(i*33-33,i*33,500+i*10,300,100);
    wave.sample(2970,3000,1100,300,75);
    wave.sample(3000,3033,6000,500,50);
    wave.close(3040);
    assert wave.row.equals(Arrays.asList(10,0,0,2,3040,0,500,300,100,1650,500,0,100,
        1320,0,0,100,30,100,0,75,-33,4900,200,50));
    var clipped=units.new Track(12,0,4,4);
    for (int i=0;i<=5;i++)clipped.sample(i*33-33,i*33,500,300,100-i);
    clipped.close(99);
    assert clipped.row.equals(Arrays.asList(12,0,4,4,99,0,500,300,100,33,0,0,99,33,0,0,98));
    var rest=units.new Track(13,0,1,2);
    rest.sample(0,0,500,300,100);
    rest.sample(933,967,500,300,4);
    rest.sample(1033,1066,519,318,4);
    rest.close(1067);
    assert rest.row.equals(Arrays.asList(13,0,1,2,1067,0,500,300,100,967,0,0,4,66,0,0,4,33,19,18,4));
    // A synthetic tick and the first packet after a pause may share a
    // clock. Preserve the stationary interval and the subsequent turn.
    var resumed=units.new Track(14,0,0,3);
    resumed.sample(0,0,500,300,100);
    resumed.sample(166,166,504,289,100);
    resumed.sample(200,233,508,274,100);
    resumed.sample(267,300,513,253,100);
    resumed.sample(333,366,497,247,100);
    resumed.close(400);
    assert resumed.row.equals(Arrays.asList(14,0,0,3,400,0,500,300,100,
        -166,4,-11,100,134,9,-36,100,66,-16,-6,100)):resumed.row;
    var frozen=units.new Track(15,0,4,4);
    frozen.sample(0,0,800,500,100);
    frozen.sample(500,500,785,495,90);
    frozen.sample(500,533,781,493,90);
    frozen.close(534);
    assert frozen.row.equals(Arrays.asList(15,0,4,4,534,0,800,500,100,
        -500,-15,-5,90,33,-4,-2,90)):frozen.row;
    assert BattleExport.howlScope(16383,.25f,.75f,false,false,false)==BattleExport.HOWL_DAY;
    assert BattleExport.howlScope(49151,.25f,.75f,false,false,false)==BattleExport.HOWL_NIGHT;
    assert BattleExport.howlScope(1024,.25f,.75f,false,false,false)==BattleExport.HOWL_NIGHT;
    assert BattleExport.howlScope(26000,.25f,.75f,true,false,false)==
      (BattleExport.HOWL_NIGHT|BattleExport.HOWL_OVERRIDE);
    assert BattleExport.howlScope(26000,.25f,.75f,false,true,false)==
      (BattleExport.HOWL_NIGHT|BattleExport.HOWL_OVERRIDE);
    assert BattleExport.howlScope(1000,.25f,.75f,false,false,true)==
      (BattleExport.HOWL_DAY|BattleExport.HOWL_OVERRIDE);
    assert BattleExport.howlScope(26000,.25f,.75f,true,false,true)==0;
    assert BattleExport.howlScope(-1,.25f,.75f,false,false,false)==0;
    assert BattleExport.howlScope(26000,.25f,.75f,null,false,false)==0;
    assert BattleCreeps.kind("CDOTA_BaseNPC_Creep_Neutral","npc_dota_lycan_wolf2",3,false)<0;
    assert BattleCreeps.kind("CDOTA_BaseNPC_Creep_Neutral","npc_dota_neutral_black_dragon",2,true)<0;
    assert BattleCreeps.kind("CDOTA_BaseNPC_Creep_Neutral","npc_dota_neutral_black_dragon",4,true)==5;
    assert BattleCreeps.kind("CDOTA_BaseNPC_Creep_Lane","npc_dota_creep_badguys_flagbearer_upgraded_mega",3,false)==2;
    System.out.println("OK pause counter, creep identity, motion compression, idle, health and teleport");
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert BattleExport.lateAim(108,6,false,4802009,4802009);
    assert BattleExport.lateAim(102,5,true,0,0);
    assert BattleExport.lateAim(91,6,false,8405336,8405336);
    assert BattleExport.lateAim(120,5,true,0,0);
    assert !BattleExport.lateAim(90,5,true,0,0);
    assert !BattleExport.lateAim(121,5,true,0,0);
    assert !BattleExport.lateAim(108,6,false,4802009,0);
    assert !BattleExport.lateAim(108,6,false,4802009,4802009+16384);
    assert !BattleExport.lateAim(108,5,true,0,4802009);
    assert !BattleExport.lateAim(108,5,false,0,0);
    assert !BattleExport.lateAim(108,7,true,0,0);
    // Listener ties previously made identical DEMs lose areas on Android.
    var tick=ReplayExport.class.getMethod("tick",skadistats.clarity.processor.runner.Context.class,boolean.class);
    var order=tick.getAnnotation(skadistats.clarity.event.Order.class);
    assert order!=null && order.value()>0;

    // The size is checked separately from the visual scale. A Nova
    // particle also occurs with a smaller size on other effects.
    var rules=new BattleRules("dota_v7055");
    for (String r:new String[]{"luna_glaive_bounce","luna_moon_glaive_bounce",
        "luna_ti9_gold_moon_glaive_bounce","luna_ti9_moon_glaive_bounce"}) {
      assert "luna_moon_glaive".equals(rules.linear(r));
      assert new BattleRules("unknown").linear(r)==null;
    }
    assert rules.linear("luna_moon_glaive_impact")==null;
    assert "hoodwink_acorn_shot".equals(rules.linear("hoodwink_acorn_shot_tracking"));
    var learned=java.util.List.of(java.util.Set.of("special_bonus_unique_storm_spirit_7"),
        java.util.Set.of("special_bonus_unique_witch_doctor_maledict_spread"));
    assert "storm_spirit_overload".equals(rules.talentFlight("stormspirit_base_attack",1400,learned));
    assert "witch_doctor_maledict".equals(rules.talentFlight("witchdoctor_maledict_projectile",1200,learned));
    assert rules.talentFlight("stormspirit_base_attack",1400,java.util.List.of())==null;
    assert rules.talentFlight("stormspirit_base_attack",1200,learned)==null;
    assert rules.talentFlight("witchdoctor_maledict_projectile",1200,java.util.List.of())==null;
    assert rules.talentFlight("witchdoctor_maledict_aoe",1200,learned)==null;
    assert new BattleRules("unknown").talentFlight("stormspirit_base_attack",1400,learned)==null;
    assert rules.falconParticle("kez_sai_afterimage_tracking",71000,71000);
    assert !rules.falconParticle("kez_sai_afterimage_buff",71000,71000);
    assert !rules.falconParticle("kez_sai_afterimage_tracking",71000,71000+16384);
    assert !rules.falconParticle("kez_sai_afterimage_tracking",0,0);
    assert !rules.falconParticle("kez_sai_afterimage_tracking",16777215,16777215);
    assert !new BattleRules("unknown").falconParticle("kez_sai_afterimage_tracking",71000,71000);
    assert rules.staffAxis("monkey_king_strike",1100.0004);
    assert !rules.staffAxis("monkey_king_strike_cast",1100);
    assert !rules.staffAxis("monkey_king_strike_slow_impact",1100);
    assert !rules.staffAxis("monkey_king_strike",926.648);
    assert !rules.staffAxis("monkey_king_strike",Double.NaN);
    assert !new BattleRules("unknown").staffAxis("monkey_king_strike",1100);
    String wisp="dark_willow_willowisp_base_attack";
    assert rules.bedlamShot("dark_willow_bedlam",wisp,1500);
    assert rules.bedlamShot("dark_willow_bedlam","dw_2021_willow_wisp_bedlam_projectile",1500);
    assert !rules.bedlamShot("dark_willow_bedlam","dw_2021_willow_wisp_bedlam_projectile_impact",1500);
    assert !rules.bedlamShot("dark_willow_bedlam",wisp,1400);
    assert !rules.bedlamShot("dark_willow_bedlam","dark_willow_base_attack",1500);
    assert !rules.bedlamShot("dark_willow_terrorize",wisp,1500);
    assert !rules.bedlamShot(null,wisp,1500);
    assert !new BattleRules("unknown").bedlamShot("dark_willow_bedlam",wisp,1500);
    assert BattleRules.curiosityBonus(53,null)==106;
    assert BattleRules.curiosityBonus(53,java.util.Set.of("special_bonus_unique_rubick_5"))==106;
    assert BattleRules.curiosityBonus(53,java.util.Set.of("special_bonus_unique_rubick_curiosity_factor"))==159;
    assert !BattleRules.mapObject("undying_tombstone","npc_dota_unit_undying_zombie","modifier_undying_tombstone_zombie_modifier");
    assert !BattleRules.mapObject("broodmother_spin_web","npc_dota_broodmother_spiderling","modifier_broodmother_spin_web");
    assert "undying_tombstone".equals(rules.summon("npc_dota_unit_undying_tombstone","npc_dota_unit_tombstone4"));
    assert "broodmother_spin_web".equals(rules.summon("npc_dota_broodmother_web","npc_dota_broodmother_web"));
    String avalanche="tiny_avalanche",nova="crystal_maiden_crystal_nova";
    int[] radius={325,340,355,370};
    float[] scale={234.00002f,244.8f,255.6f,266.40002f};
    for (int i=0;i<radius.length;i++) {
      float x=scale[i];
      String name=avalanche+"_lvl"+(4-i);
      assert rules.size(avalanche,name,radius[i],x,x,x)==radius[i];
      assert rules.size(avalanche,name,radius[(i+1)%4],x,x,x)==0;
      assert rules.size(avalanche,name,radius[i],x,0,0)==0;
      assert rules.size(avalanche,avalanche+"_other",radius[i],x,x,x)==0;
    }
    assert rules.size(nova,"maiden_crystal_nova",425,425,2,1000)==425;
    assert rules.size(nova,"maiden_crystal_nova",425,250,2,1000)==0;
    assert rules.size(nova,"maiden_crystal_nova",425,425,1,1000)==0;
    assert rules.size(nova,"maiden_crystal_nova",425,425,2,999)==0;
    assert new BattleRules("unknown").size(nova,"maiden_crystal_nova",425,425,2,1000)==0;
    for (int range:new int[]{900,1000,1100,1200})
      assert new BattleRules.Width(125,125).equals(rules.width("mars_spear",range));
    assert rules.width("mars_spear",700)==null;
    assert new BattleRules("unknown").width("mars_spear",1200)==null;
    assert BattleExport.marsSweep(560,0,1400,0,334,1200,1);
    assert BattleExport.marsSweep(560,149,1400,0,400,1200,150);
    assert !BattleExport.marsSweep(560,152,1400,0,400,1200,150);
    assert !BattleExport.marsSweep(560,0,-1400,0,400,1200,1);
    assert !BattleExport.marsSweep(560,0,1400,0,800,1200,1);
    assert !BattleExport.marsSweep(1300,0,1400,0,930,1200,1);
    assert !BattleExport.marsSweep(0,0,0,0,0,1200,1);
    // 9167749591, 43:34.000. One impact, with an older Pendulum tick
    // logged against the same hero and spell in the same millisecond.
    String pendulum="modifier_item_prophets_pendulum",victim="dawnbreaker";
    var release=Arrays.asList(
        new Object[]{10,0,"modifier_stack_event",victim,victim,pendulum,298},
        new Object[]{12,1,"damage","luna",victim,"luna_lucent_beam",3},
        new Object[]{12,1,"modifier_stack_event",victim,victim,pendulum,244},
        new Object[]{12,1,"modifier_stack_event",victim,victim,pendulum,267},
        new Object[]{12,1,"damage","luna",victim,"luna_lucent_beam",54});
    assert BattleExport.releasedBeams(release,12,victim)==1;
    assert BattleExport.releasedBeams(release,12,"axe")==0;
    assert BattleExport.releasedBeams(release.subList(1,5),12,victim)==0;
    assert BattleExport.releasedBeams(release.subList(0,4),12,victim)==0;
    assert BattleExport.releasedBeams(Arrays.asList(release.get(1),release.get(4)),12,victim)==0;
    assert new BattleRules.Width(140,140).equals(rules.width("lion_impale",925));
    assert new BattleRules.Width(140,140).equals(rules.width("lion_impale",1525));
    assert new BattleRules("unknown").width("lion_impale",925)==null;
    assert rules.shape("lion_finger_of_death")==BattleRules.BAND;
    assert new BattleRules("unknown").shape("lion_finger_of_death")==0;

    // A late packet can correct the game clock backwards by several ticks.
    // Keep the earlier positions, permit simultaneous waves and replace the
    // future tail. The separate life clock uses pairs instead of quadruples.
    var track = new ArrayList<>(Arrays.asList(90,8,9,5, 100,9,9,5, 100,10,9,5, 133,11,9,5, 166,12,9,5));
    assert !BattleExport.trimAfter(track,4,166);
    assert BattleExport.trimAfter(track,4,100);
    assert track.equals(Arrays.asList(90,8,9,5, 100,9,9,5, 100,10,9,5));
    var life = new ArrayList<>(Arrays.asList(40,1, 130,0));
    assert BattleExport.trimAfter(life,2,109) && life.equals(Arrays.asList(40,1));
    assert BattleExport.trimAfter(life,2,0) && life.isEmpty();
    assert !BattleExport.trimAfter(life,2,0);

    // The clock listener can run before the combat-log listener.
    assert BattleExport.closingLog(72,72,20.4,20.4);
    assert BattleExport.closingLog(72,72,20.37,20.4);
    assert !BattleExport.closingLog(72,72,20.4001,20.4);
    assert !BattleExport.closingLog(73,72,20.4,20.4);
    assert !BattleExport.closingLog(-1,-1,0,0);

    var active = new HashMap<String,Integer>();
    for (String name : new String[] {
        "modifier_item_ultimate_scepter", "modifier_item_moon_shard",
        "modifier_item_aghanims_shard_wait_for_upgrade_selected",
        "modifier_pudge_flesh_heap_block", "modifier_silencer_glaives_of_wisdom_buff",
        "modifier_silencer_brain_drain_permanent_debuff", "modifier_legion_commander_duel"
    }) ReplayExport.recordPermanent(active, name, 17);
    ReplayExport.recordPermanent(active, "modifier_pudge_innate_graft_flesh", 0);
    assert active.isEmpty();
    ReplayExport.recordPermanent(active, "modifier_item_ultimate_scepter_consumed", 0);
    assert active.remove("ultimate_scepter_2") == 1;
    ReplayExport.recordPermanent(active, "modifier_item_ultimate_scepter_consumed_alchemist", 0);
    ReplayExport.recordPermanent(active, "modifier_item_moon_shard_consumed", 0);
    ReplayExport.recordPermanent(active, "modifier_item_aghanims_shard", 0);
    ReplayExport.recordPermanent(active, "modifier_pudge_innate_graft_flesh", 7);
    ReplayExport.recordPermanent(active, "modifier_silencer_brain_drain", 19);
    ReplayExport.recordPermanent(active, "modifier_legion_commander_duel_damage_boost", 48);
    assert active.equals(Map.of("ultimate_scepter_2",1, "moon_shard",1, "aghanims_shard",1,
        "flesh_heap",7, "int_stolen",19, "duel_damage",48));

    // Ordinary heroes have ID 0 even with active upgrades. An Alchemist
    // gift/consumed Scepter can be active with no item in the main slots.
    assert Arrays.equals(ReplayExport.upgrades("axe",active,false,0,0), new String[]{"active","active"});
    assert Arrays.equals(ReplayExport.upgrades("axe",Map.of(),true,0,0), new String[]{"active","none"});
    assert Arrays.equals(ReplayExport.upgrades("axe",Map.of(),false,1,2), new String[]{"none","none"});
    // Invoker's two independent choices, pending activation and sold Scepter.
    String[] orbs={"none","quas","wex","exort"};
    for(int s=0;s<orbs.length;s++)for(int m=0;m<orbs.length;m++)
      assert Arrays.equals(ReplayExport.upgrades("invoker",active,false,s,m), new String[]{orbs[s],orbs[m]});
    assert Arrays.equals(ReplayExport.upgrades("invoker",Map.of("aghanims_shard",1),false,3,2),
        new String[]{"none","wex"});
    assert Arrays.equals(ReplayExport.upgrades("invoker",Map.of(),true,1,0), new String[]{"quas","none"});
    assert Arrays.equals(ReplayExport.upgrades("invoker",active,false,null,77), new String[]{"active","active"});
    System.out.println("OK equipped and consumed Scepters, independent Invoker elements and inactive upgrades");

    for (String passive : ReplayExport.PASSIVE_ULTIMATES) {
      assert "unlearned".equals(ReplayExport.ultimateState(passive,0,0,false,0,0,0,0));
      assert "ready".equals(ReplayExport.ultimateState(passive,1,8,true,0,10,0,100));
    }
    assert ReplayExport.PASSIVE_ULTIMATES.contains("phantom_assassin_coup_de_grace");
    String ultimate = "axe_culling_blade";
    assert "unlearned".equals(ReplayExport.ultimateState(ultimate,0,0,false,null,null,100,75));
    assert "cooldown".equals(ReplayExport.ultimateState(ultimate,1,0.1,false,null,null,74,75));
    assert "cooldown".equals(ReplayExport.ultimateState(ultimate,1,0,true,null,null,75,75));
    assert "mana".equals(ReplayExport.ultimateState(ultimate,1,0,false,null,null,74.9,75));
    assert "ready".equals(ReplayExport.ultimateState(ultimate,1,0,false,null,null,75,75));
    assert "ready".equals(ReplayExport.ultimateState("invoker_invoke",1,0,false,null,null,null,0));
    assert "cooldown".equals(ReplayExport.ultimateState("techies_land_mines",1,0,false,0,7,200,100));
    assert "ready".equals(ReplayExport.ultimateState("techies_land_mines",1,0,false,1,7,200,100));
    assert ReplayExport.ultimateState(ultimate,1,null,false,null,null,100,75)==null;
    assert ReplayExport.ultimateState(ultimate,1,0,false,null,null,null,75)==null;
    assert ReplayExport.ultimateState(ultimate,1,0,false,null,null,100,null)==null;
    assert ReplayExport.ultimateState("axe_battle_hunger",1,0,false,null,null,100,50)==null;
    System.out.println("OK ultimate ranks, passives, mana, charge restoration and missing data");

    assert ReplayExport.playerName("\u2067\u202e\n ") == null;
    assert "a".repeat(127).equals(ReplayExport.playerName("a".repeat(127) + "🙂"));
    var parser = new ReplayExport("1", 2, 0, null, null, 0);
    parser.teams[0] = 2; parser.heroNames[0] = "axe";
    parser.teams[1] = 3; parser.heroNames[1] = "axe";
    var game = CDotaGameInfo.newBuilder();
    for (int side : new int[]{3, 2, 3}) {
      game.addPlayerInfo(CDotaGameInfo.CPlayerInfo.newBuilder().setGameTeam(side)
          .setHeroName("npc_dota_hero_axe").setPlayerName(side == 2 ? " 🪓<A>\n\u202e丁 " : "duplicate"));
    }
    parser.matchPlayers(game.build());
    assert "🪓<A>丁".equals(parser.playerNames[0]);
    assert parser.playerNames[1] == null;
    assert parser.steamIds[0] == null;
    for (String side : new String[]{"goodguys","badguys"})
      for (String type : new String[]{"melee","range"})
        for (String lane : new String[]{"top","mid","bot"})
          assert ReplayExport.BARRACKS.matcher("npc_dota_"+side+"_"+type+"_rax_"+lane).matches();
    assert !ReplayExport.BARRACKS.matcher("npc_dota_badguys_tower3_top").matches();
    assert "modifier_pudge_dismember".equals(BattleRules.channelModifier(BattleRules.DISMEMBER));
    assert BattleRules.channelModifier("unknown_channel") == null;
    assert BattleRules.pullMotion(BattleRules.DISMEMBER, "modifier_pudge_dismember_pull");
    assert !BattleRules.pullMotion(BattleRules.DISMEMBER, "modifier_pudge_dismember");
    System.out.println("OK permanent modifier mappings, display names and barracks keys");
  }
}
