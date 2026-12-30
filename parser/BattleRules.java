package io.github.fenghanyue.dotareplay;

import java.util.*;

/** Version-specific exceptions augment individual fields, never infer a
 * successful cast, visibility or damage. -Dreplay.disableRules=k1,k2 (or *)
 * provides a desktop differential test without changing the input DEM. */
final class BattleRules {
    static final Set<String> BLINK=Set.of("item_blink","item_overwhelming_blink","item_swift_blink","item_arcane_blink");
    static final String TROLL_AXES="troll_warlord_whirling_axes_melee", TROLL_TRANCE="troll_warlord_battle_trance",
        TROLL_ENSNARE="modifier_troll_warlord_berserkers_rage_ensnare";
    static final String WALK_REVERSE="faceless_void_time_walk_reverse";
    static final String BREATH="jakiro_dual_breath", ICE_PATH="jakiro_ice_path", PYRE="jakiro_macropyre";
    static final Set<String> PUSH=Set.of("item_force_staff","item_hurricane_pike","item_force_boots",
        "item_psychic_headband","item_tpscroll","furion_teleportation","antimage_blink","queenofpain_blink",
        "pangolier_swashbuckle","faceless_void_time_walk","slark_pounce","mirana_leap");
    static final String CHRONO="faceless_void_chronosphere", HOLE="enigma_black_hole",
        CLOUD="zuus_cloud", SHRAPNEL="sniper_shrapnel", STORM="abyssal_underlord_firestorm",
        CASK="witch_doctor_paralyzing_cask", WALL="invoker_ice_wall", BLAST="invoker_deafening_blast",
        SLASH="pangolier_swashbuckle", CRASH="pangolier_shield_crash", FIRE="dragon_knight_breathe_fire",
        WHIP="ringmaster_tame_the_beasts", REPLICA="dark_seer_wall_of_replica",
        ORB="puck_illusory_orb", SHIP="kunkka_ghostship", SEEKER="necrolyte_death_seeker",
        MARCH="tinker_march_of_the_machines", TURRET="tinker_deploy_turrets", NET="naga_siren_ensnare",
        HANDS="zuus_lightning_hands", ARC="zuus_arc_lightning", SNARE="broodmother_sticky_snare",
        JINADA="bounty_hunter_jinada", SHURIKEN="bounty_hunter_shuriken_toss",
        BUSH="hoodwink_bushwhack", PHANTOM="grimstroke_ink_creature",
        RIFT="puck_waning_rift", ARMY="monkey_king_wukongs_command",
        BOUNDLESS="monkey_king_boundless_strike", STAFF="monkey_king_strike",
        TREE_DANCE="monkey_king_tree_dance", SPRING="monkey_king_primal_spring",
        SPRING_EARLY="monkey_king_primal_spring_early", TRANSFIGURATION="monkey_king_transfiguration",
        SPIRIT="elder_titan_ancestral_spirit", COOKIE="snapfire_firesnap_cookie",
        SPARK="arc_warden_spark_wraith", BEDLAM="dark_willow_bedlam",
        OVERLOAD="storm_spirit_overload", MALEDICT="witch_doctor_maledict",
        FALCON="kez_falcon_rush", AFTERIMAGE="kez_sai_afterimage_tracking",
        CHARGE="spirit_breaker_charge_of_darkness", BREAK="huskar_life_break", TETHER="wisp_tether",
        IMPALE="lion_impale", VOODOO="lion_voodoo", DRAIN="lion_mana_drain", FINGER="lion_finger_of_death",
        LAGUNA="lina_laguna_blade",
        HOOK="pudge_meat_hook", DISMEMBER="pudge_dismember",
        SPHERE="item_sphere";
    static final int RING=1, BARRIER=2, BAND=3, CONE=4;
    static final int SECONDARY=256, VECTOR=512, TERMINAL=1024, INSTANT=2048, CLIPPED=4096, GLACIER=8192, LAUNCH=16384, CLONE_BUFF=32768, RAY=65536, THREAD=131072;
    static final int LOG_TARGET=1, UNIT_ORDER=2, PROJECTILE=4, LOG_POINT=8;
    static final int ENTITY=1, PARTICLE=2, SIZE=4, SPECIAL=8, SUMMON=16, FOLLOW=32, WARNING=64, WAVE=128;
    private final boolean known;
    private final Set<String> disabled;

    BattleRules(String build) {
        known=ReplayExport.hasSupportedMap(build);
        disabled=new HashSet<>(Arrays.asList(System.getProperty("replay.disableRules","").split(",")));
    }
    boolean enabled(String key) {return known && !disabled.contains("*") && !disabled.contains(key);}
    static String connectionSource(String modifier) {
        return switch (modifier) {
            case "modifier_spirit_breaker_charge_of_darkness" -> CHARGE;
            case "modifier_huskar_life_break_charge" -> BREAK;
            case "modifier_wisp_tether" -> TETHER;
            default -> null;
        };
    }
    static boolean connectionTarget(String key,String modifier) {
        return switch (key) {
            case CHARGE -> modifier.equals("modifier_spirit_breaker_charge_of_darkness_vision");
            case TETHER -> modifier.equals("modifier_wisp_tether_haste");
            default -> false;
        };
    }
    // Targeted channeled disables whose target modifier carries the exact
    // server-computed duration (talents, debuff amp and status resistance).
    static String channelModifier(String key) {
        return switch (key) {
            case DISMEMBER -> "modifier_pudge_dismember";
            case "shadow_shaman_shackles" -> "modifier_shadow_shaman_shackles";
            default -> null;
        };
    }
    static boolean pullMotion(String key,String modifier) {
        return DISMEMBER.equals(key) && "modifier_pudge_dismember_pull".equals(modifier);
    }
    static String normal(String key) {
        return key.replace("item_","").replace("_","").replace("zuus","zeus")
            .replace("abyssalunderlord","underlord");
    }
    static boolean blastModifier(String modifier) {
        return modifier.equals("modifier_invoker_deafening_blast_knockback")
            || modifier.equals("modifier_invoker_deafening_blast_disarm");
    }
    static boolean matches(String resource,String key) {
        if (resource.isEmpty() || key==null) return false;
        String a=normal(resource),b=normal(key);
        return b.length()>=5 && (a.startsWith(b) || a.endsWith(b));
    }
    // These effects have a one-shot control point. The particle's visual
    // lifetime is not a gameplay duration. CP0 must agree with the issuing
    // actor's own order; CP1 is checked independently against the definition.
    String flash(String resource) {
        String k=switch (resource) {
            case "sandking_scorpion_strike_aoe" -> "sandking_scorpion_strike";
            case "undying_decay" -> "undying_decay";
            case "batrider_stickynapalm_impact", "batrider_crownfall_immortal_sticky_napalm" -> "batrider_sticky_napalm";
            case "brewmaster_cinder_brew_aoe" -> "brewmaster_cinder_brew";
            case "ember_spirit_sleight_of_fist_cast" -> "ember_spirit_sleight_of_fist";
            case "silencer_curse_aoe" -> "silencer_curse_of_the_silent";
            case "witchdoctor_maledict_aoe" -> "witch_doctor_maledict";
            case "hoodwink_bushwhack","hoodwink_bushwhack_fail" -> BUSH;
            case "tiny_avalanche_lvl1","tiny_avalanche_lvl2","tiny_avalanche_lvl3","tiny_avalanche_lvl4" -> "tiny_avalanche";
            case "maiden_crystal_nova" -> "crystal_maiden_crystal_nova";
            case "dark_seer_vacuum" -> "dark_seer_vacuum";
            case "lone_druid_entangle_aoe" -> "lone_druid_entangle";
            case "death_prophet_silence" -> "death_prophet_silence";
            case "ringmaster_whip_crack_impact" -> WHIP;
            case "bex_cosmic_horrors_impact" -> "bex_cosmic_horrors";
            case "tinker_turret_drop_impact" -> "tinker_deploy_turrets";
            case "puck_waning_rift" -> RIFT;
            default -> null;
        };
        return k!=null && enabled(k)?k:null;
    }
    static int radiusPoint(String resource) {
        return switch (resource) {
            case "abyssal_underlord_firestorm_wave" -> 4;
            case "ancient_ice_vortex", "lich_ice_spire" -> 5;
            case "bex_cosmic_horrors_impact", "tidehunter_anchor_hero", "espirit_stone_explosion" -> 2;
            case "earthspirit_petrify_shockwave" -> 3;
            default -> 1;
        };
    }
    static boolean attached(String resource) {
        return resource.equals("lich_ice_spire") || resource.equals("riki_smokebomb");
    }
    // Crack radius contracts from 450 to 200 over a one-second channel.
    // Compare CP1 with the nearest integral game tick, allowing for packet
    // quantisation. Only the particle may confirm the exact size.
    static float whipSize(float measured,int duration,int bonus) {
        int ticks=Math.round((450+bonus-measured)*30/250);
        if (ticks<0 || ticks>30 || duration<=0 || Math.abs(ticks*1000/30d-duration)>70) return 0;
        double expected=450+bonus-ticks*250/30d;
        return Math.abs(measured-expected)<.05 ? (float)expected : 0;
    }
    boolean particle(String resource,String key) {
        if (matches(resource,key)) return true;
        if (!enabled(key)) return false;
        return switch (key) {
            case "item_dust" -> resource.equals("dust_of_appearance");
            case "ancient_apparition_ice_vortex" -> resource.equals("ancient_ice_vortex");
            case "riki_smoke_screen" -> resource.equals("riki_smokebomb");
            case "riki_tricks_of_the_trade" -> resource.equals("riki_tricks");
            case ARMY -> resource.equals("monkey_king_furarmy_ring");
            case "arc_warden_spark_wraith" -> resource.equals("arc_warden_wraith") || resource.equals("arc_warden_wraith_tempest");
            case "arc_warden_magnetic_field" -> resource.equals("arc_warden_magnetic");
            case "dark_willow_bramble_maze" -> resource.equals("dark_willow_bramble_wraith");
            case "lina_light_strike_array" -> resource.equals("lina_spell_light_strike_array");
            default -> false;
        };
    }
    boolean auxiliary(String key,String modifier) {
        if (!enabled(key)) return false;
        return switch (key) {
            // These effects have several co-located thinkers. The other
            // parents are not additional fields/traps/strikes.
            case "arc_warden_magnetic_field" -> !modifier.endsWith("_thinker_evasion");
            case "dark_willow_bramble_maze" -> modifier.endsWith("_creation_thinker");
            case "invoker_sun_strike" -> modifier.endsWith("_cataclysm_thinker");
            default -> false;
        };
    }
    static boolean impact(String key) {
        return key.equals("invoker_sun_strike") || key.equals("pugna_nether_blast") ||
            key.equals("lina_light_strike_array") || key.equals("leshrac_split_earth");
    }
    // 7.42 strike_cast_range. The click, wind-up and individual hit
    // particles cannot supply the endpoints of the completed strike.
    boolean staffAxis(String name, double length) {
        return STAFF.equals(name) && enabled(BOUNDLESS) && Math.abs(length-1100)<1;
    }
    boolean bedlamShot(String ability,String particle,int speed) {
        return BEDLAM.equals(ability) && enabled(BEDLAM) && speed==1500
            && ("dark_willow_willowisp_base_attack".equals(particle)
                || "dw_2021_willow_wisp_bedlam_projectile".equals(particle));
    }
    // The anonymous launch carries a position. The companion particle
    // independently binds CP7 to its owner and CP4 to that same position.
    boolean falconParticle(String name,int owner,int binding) {
        return AFTERIMAGE.equals(name) && owner>0 && owner<16777215 && owner==binding && enabled(FALCON);
    }
    // These location-based bounces have no caster or ability handle. An
    // attack by Storm Spirit uses the same art and is handled separately.
    String talentFlight(String resource,int speed,Collection<Set<String>> talents) {
        String key,required;
        if (resource.equals("stormspirit_base_attack") && speed==1400) {
            key=OVERLOAD;required="special_bonus_unique_storm_spirit_7";
        } else if (resource.equals("witchdoctor_maledict_projectile") && speed==1200) {
            key=MALEDICT;required="special_bonus_unique_witch_doctor_maledict_spread";
        } else return null;
        if (enabled(key)) for (Set<String> learned:talents) if (learned.contains(required)) return key;
        return null;
    }
    String linear(String resource) {
        // The cosmetic skin changes the particle filename, not the projectile.
        if (resource.startsWith("witchdoctor_cask_") && enabled(CASK)) return CASK;
        if ((resource.startsWith("luna_glaive_bounce") || resource.startsWith("luna_ti9_gold_moon_glaive_bounce")
                || resource.equals("luna_moon_glaive_bounce") || resource.equals("luna_ti9_moon_glaive_bounce"))
                && enabled("luna_moon_glaive")) return "luna_moon_glaive";
        String k=switch(resource) {
            case "mirana_spell_arrow","mirana_arrow" -> "mirana_arrow";
            case "lion_spell_impale","lion_spell_impale_shard" -> "lion_impale";
            case "windrunner_spell_powershot","windrunner_spell_powershot_channel" -> "windrunner_powershot";
            case BLAST -> BLAST;
            case "pudge_meathook" -> "pudge_meat_hook";
            case "witchdoctor_cask", "wd_ti8_immortal_bonkers_cask" -> CASK;
            case "earthshaker_slugger" -> "earthshaker_slugger";
            case "kunkka_cannonball" -> SHIP;
            case "siren_net_projectile" -> NET;
            case "tinker_linear_missile" -> TURRET;
            case "necrolyte_pulse_enemy", "necrolyte_pulse_friend",
                 "necrolyte_pulse_ka_enemy", "necrolyte_pulse_ka_friend" -> "necrolyte_death_pulse";
            case "shadow_demon_shadow_poison_projectile" -> "shadow_demon_shadow_poison";
            case "weaver_swarm_projectile" -> "weaver_the_swarm";
            case "troll_warlord_whirling_axe_ranged" -> "troll_warlord_whirling_axes_ranged";
            case "hero_snapfire_shotgun" -> "snapfire_scatterblast";
            case "lina_spell_dragon_slave" -> "lina_dragon_slave";
            case "vengeful_wave_of_terror" -> "vengefulspirit_wave_of_terror";
            case "queen_sonic_wave" -> "queenofpain_sonic_wave";
            case "drow_multishot_proj_linear_proj", "drow_arcana_multishot_linear_proj_frost" -> "drow_ranger_multishot";
            case "drow_silence_wave", "drow_arcana_silence_wave" -> "drow_ranger_wave_of_silence";
            case "tiny_tree_linear_proj" -> "tiny_tree_channel";
            case "tinker_machine" -> MARCH;
            case "ringmaster_wheel_dagger" -> "ringmaster_impalement";
            case "kunkka_shard_tidal_wave" -> "kunkka_tidal_wave";
            case "clinkz_searing_arrow_linear_proj" -> "clinkz_burning_barrage";
            case "frogmen_arm_of_the_deep_projectile" -> "frogmen_arm_of_the_deep";
            case "satyr_hellcaller" -> "satyr_hellcaller_shockwave";
            case "hoodwink_acorn_shot_tracking", "rbck_arcana_acorn_shot_tracking" -> "hoodwink_acorn_shot";
            case "wyvern_splinter_blast", "wyvern_crownfall_immortal_splinter_blast" -> "winter_wyvern_splinter_blast";
            case "lich_chain_frost", "lich_ti8_chain_frost" -> "lich_chain_frost";
            case "witchdoctor_ward_attack" -> "witch_doctor_death_ward";
            case "silencer_glaives_of_wisdom", "silencer_ti8_glaive" -> "silencer_glaives_of_wisdom";
            case "tusk_frostmage_snowball_tracking" -> "tusk_snowball";
            case "bristleback_ti7_nasal_goo_proj","bristleback_viscous_nasal_goo" -> "bristleback_viscous_nasal_goo";
            case "hoodwink_sharpshooter_projectile" -> "hoodwink_sharpshooter";
            case "tidehunter_gush", "tidehunter_arcana_gush", "tidehunter_gush_upgrade" -> "tidehunter_gush";
            case "tidehunter_anchor_chain_proj", "tidehunter_arcana_anchor_chain" -> "tidehunter_dead_in_the_water";
            default -> null;
        };
        return k!=null && enabled(k) ? k : null;
    }
    static boolean sameCast(String skill,String modifier) {
        return modifier!=null && (modifier.equals("modifier_"+skill) || modifier.startsWith("modifier_"+skill+"_"));
    }
    static boolean mapObject(String ability,String unit,String modifier) {
        if (unit==null || ability==null || unit.startsWith("npc_dota_hero_")) return false;
        if ("npc_dota_thinker".equals(unit)) return true;
        // Zombies, spiderlings and pre-spawned anchors are bound by their
        // own verified entities instead of generic modifier presence.
        if (ability.equals("undying_tombstone") || ability.equals("broodmother_spin_web")
                || ability.equals(SPIRIT) || ability.equals("tidehunter_dead_in_the_water")) return false;
        return (sameCast(ability,modifier) || "modifier_kill".equals(modifier))
            && !unit.startsWith("npc_dota_creep_") && !unit.startsWith("npc_dota_neutral_")
            && !unit.equals("npc_dota_roshan") && !unit.equals("npc_dota_base_additive");
    }
    // A dimension candidate is retained for measurement even if it differs
    // from the definition. A mismatch does not grant permission to draw it.
    float candidate(String key,String particle,float x,float y,float z) {
        if (!(x>=12 && x<=4000)) return 0;
        if (enabled(key)) {
            // CP1 scales Avalanche's visual radius equally on all three
            // axes. The particle suffix varies independently of skill rank.
            // size() still requires agreement with the caster's live radius.
            if (key.equals("tiny_avalanche") && key.equals(flash(particle)))
                return x==y && y==z ? x/.72f : 0;
            if (key.equals("crystal_maiden_crystal_nova") && particle.equals("maiden_crystal_nova"))
                return y==2 && z==1000 ? x : 0;
            // These CPs include padding around the gameplay boundary.
            if (particle.equals("mars_arena_of_blood") && y==0 && z==0) return x-50;
            if (particle.equals("underlord_pitofmalice_pre") && y==1 && z==1 ||
                    particle.equals("underlord_pitofmalice") && y==10 && z==0) return x-10;
        }
        if (x==y && y==z || y==z && (y==0 || y==1)) return x;
        if (!enabled(key)) return 0;
        if (CLOUD.equals(key) && y==1 && z==-x) return x;
        if (particle.equals("disruptor_kineticfield_formation") && x==y && z==0 ||
                particle.equals("disruptor_static_storm") && y==10 && z==6) return x-10;
        if (particle.equals("skywrath_mage_mystic_flare_ambient") && y==2 && z==.1f) return x;
        return 0;
    }
    int size(String key,String particle,int expected,float x,float y,float z) {
        float value=candidate(key,particle,x,y,z);
        if (value==0 || !known) return 0;
        if (enabled(key) && STORM.equals(key) && particle.equals("abyssal_underlord_firestorm_wave")
                && (value==425 || value==465 || value==485)) return (int)value;
        return Math.abs(value-expected)<.05f ? expected : 0;
    }
    // Valve 7.42 special values. A travel message alone supplies neither
    // width nor talent state. Only widen a resolved projectile at launch.
    record Width(int near,int far) {}
    Width width(String key,float distance) {
        if (!enabled(key) || !(distance>0)) return null;
        return switch (key) {
            case FIRE -> Math.abs(distance-750)<1 || Math.abs(distance-1100)<1 ? new Width(150,250) : null;
            case "lina_dragon_slave" -> distance>=1074 ? new Width(275,200) : null;
            case "snapfire_scatterblast" -> distance>=799 ? new Width(250,400) : null;
            case IMPALE -> new Width(140,140);
            case "mars_spear" -> distance>=899 ? new Width(125,125) : null;
            // Valve Invoker 7.42 hero data sha256 fc1e0b7… (skills-coverage-7.42.json).
            case BLAST -> new Width(175,225);
            case "mirana_arrow" -> Math.abs(distance-3000)<1 ? new Width(115,115) : null;
            case "shadow_demon_shadow_poison", "clinkz_burning_barrage" -> new Width(200,200);
            case "drow_ranger_wave_of_silence" -> new Width(250,250);
            case "drow_ranger_multishot" -> new Width(90,90);
            case "windrunner_powershot", "venomancer_venomous_gale" -> new Width(125,125);
            case "tidehunter_gush" -> distance>=2000 ? new Width(260,260) : null;
            default -> null;
        };
    }
    // Rubick's 1.5x Curiosity talent boosts the two units per stack.
    // Equipment bonuses are independent of the talent.
    static int curiosityBonus(int stacks,Set<String> talents) {
        return stacks*(talents!=null && talents.contains("special_bonus_unique_rubick_curiosity_factor")?3:2);
    }
    static int itemBonus(String name) {
        if (name==null) return 0;
        return switch(name) {
            case "chasm_stone" -> 40;
            case "shivas_guard", "gungir" -> 60;
            default -> 0;
        };
    }
    static boolean ward(String unit) {
        return "npc_dota_observer_wards".equals(unit) || "npc_dota_sentry_wards".equals(unit);
    }
    boolean placedWard(String item,String unit) {
        return enabled(item) && (item.equals("item_ward_dispenser")
            || item.equals("item_ward_observer") && unit.equals("npc_dota_observer_wards")
            || item.equals("item_ward_sentry") && unit.equals("npc_dota_sentry_wards"));
    }
    String summon(String unit,String specific) {
        // Several unrelated Techies abilities share CDOTA_NPC_TechiesMines.
        // The UnitNames entry distinguishes the moving bomb, proximity
        // mine, sign and innate mine. Never infer this from a nearby cast.
        if ("npc_dota_techies_mines".equals(unit)) return summon(specific);
        String typed=summon(specific);
        return typed!=null ? typed : summon(unit);
    }
    private String summon(String unit) {
        if (unit==null) return null;
        String k=switch (unit) {
            case "npc_dota_shadowshaman_serpentward", "npc_dota_shadow_shaman_ward", "npc_dota_shadow_shaman_ward_1",
                 "npc_dota_shadow_shaman_ward_2","npc_dota_shadow_shaman_ward_3" -> "shadow_shaman_mass_serpent_ward";
            case "npc_dota_zeus_cloud" -> CLOUD;
            case "npc_dota_tinker_turret" -> TURRET;
            case "npc_dota_lich_ice_spire" -> "lich_ice_spire";
            case "npc_dota_techies_sticky_bomb", "npc_dota_techies_remote_mine" -> "techies_sticky_bomb";
            case "npc_dota_techies_land_mine" -> "techies_land_mines";
            case "npc_dota_techies_minefield_sign" -> "techies_minefield_sign";
            case "npc_dota_juggernaut_healing_ward" -> "juggernaut_healing_ward";
            case "npc_dota_invoker_forged_spirit" -> "invoker_forge_spirit";
            case "npc_dota_lycan_wolf1", "npc_dota_lycan_wolf2",
                 "npc_dota_lycan_wolf3", "npc_dota_lycan_wolf4" -> "lycan_summon_wolves";
            case "npc_dota_aether_remnant" -> "void_spirit_aether_remnant";
            case "npc_dota_necronomicon_warrior_3", "npc_dota_necronomicon_archer_3" -> "item_demonicon";
            case "npc_dota_broodmother_web" -> "broodmother_spin_web";
            case "npc_dota_broodmother_sticky_web" -> "broodmother_sticky_snare";
            case "npc_dota_earth_spirit_stone" -> "earth_spirit_stone_caller";
            case "npc_dota_elder_titan_ancestral_spirit" -> SPIRIT;
            case "npc_dota_ember_spirit_remnant" -> "ember_spirit_fire_remnant";
            case "npc_dota_lesser_eidolon", "npc_dota_eidolon", "npc_dota_greater_eidolon",
                 "npc_dota_dire_eidolon", "npc_dota_dire_eidolon2" -> "enigma_demonic_conversion";
            case "npc_dota_furion_treant", "npc_dota_furion_treant_large" -> "furion_force_of_nature";
            case "npc_dota_gyrocopter_homing_missile" -> "gyrocopter_homing_missile";
            case "npc_dota_phoenix_sun" -> "phoenix_supernova";
            case "npc_dota_pugna_nether_ward" -> "pugna_nether_ward";
            case "npc_dota_rattletrap_cog" -> "rattletrap_power_cogs";
            case "npc_dota_rattletrap_rocket" -> "rattletrap_rocket_flare";
            case "npc_dota_ringmaster_wheel" -> "ringmaster_wheel";
            case "npc_dota_ringmaster_unicycle" -> "ringmaster_summon_unicycle";
            case "npc_dota_stormspirit_remnant" -> "storm_spirit_static_remnant";
            case "npc_dota_templar_assassin_psionic_trap" -> "templar_assassin_psionic_trap";
            case "npc_dota_treant_eyes" -> "treant_eyes_in_the_forest";
            case "npc_dota_unit_tombstone1", "npc_dota_unit_tombstone2", "npc_dota_unit_tombstone3",
                 "npc_dota_unit_tombstone4", "npc_dota_unit_tombstone5" -> "undying_tombstone";
            case "npc_dota_unit_underlord_portal" -> "abyssal_underlord_dark_portal";
            case "npc_dota_venomancer_plague_ward" -> "venomancer_plague_ward";
            case "npc_dota_visage_familiar1", "npc_dota_visage_familiar2",
                 "npc_dota_visage_familiar3" -> "visage_summon_familiars";
            case "npc_dota_warlock_golem" -> "warlock_rain_of_chaos";
            case "npc_dota_witch_doctor_death_ward" -> "witch_doctor_death_ward";
            case "npc_dota_beastmaster_boar" -> "beastmaster_summon_razorback";
            case "npc_dota_beastmaster_thunderhide" -> "beastmaster_summon_thunderhide";
            case "npc_dota_beastmaster_hawk" -> "beastmaster_summon_raptor";
            case "npc_dota_lone_druid_bear" -> "lone_druid_spirit_bear";
            case "npc_dota_brewmaster_earth","npc_dota_brewmaster_fire","npc_dota_brewmaster_storm",
                 "npc_dota_brewmaster_void" -> "brewmaster_primal_split";
            default -> null;
        };
        return k!=null && enabled(k) ? k : null;
    }
    // These source modifiers have their own serial on the selected hero.
    // A healing recipient or an illusion of the caster is a separate fact.
    String toggleSource(String modifier) {
        String skill=switch (modifier) {
            case "modifier_voodoo_restoration_aura" -> "witch_doctor_voodoo_restoration";
            case "modifier_troll_warlord_melee" -> "troll_warlord_switch_stance";
            case "modifier_medusa_split_shot" -> "medusa_split_shot";
            default -> null;
        };
        return skill!=null && enabled(skill)?skill:null;
    }
    boolean selfBuff(String key,String modifier) {
        if (!enabled(key)) return false;
        return switch (key) {
            case "item_black_king_bar" -> modifier.equals("modifier_black_king_bar_immune");
            case "item_phase_boots" -> modifier.equals("modifier_item_phase_boots_active");
            case "item_mask_of_madness" -> modifier.equals("modifier_item_mask_of_madness_berserk");
            case "item_blade_mail" -> modifier.equals("modifier_item_blade_mail_reflect");
            case "item_satanic" -> modifier.equals("modifier_item_satanic_unholy");
            case TROLL_TRANCE -> modifier.equals("modifier_"+TROLL_TRANCE);
            default -> false;
        };
    }
    // Some channeled attacks use a caster-owned status instead of a
    // continuously updated m_flChannelStartTime (including moving casts).
    boolean statusChannel(String k) {
        return switch(k) {
            case "drow_ranger_multishot", "bex_shriek", "crystal_maiden_freezing_field",
                 "puck_phase_shift", "tinker_rearm", "snapfire_mortimer_kisses" -> enabled(k);
            default -> false;
        };
    }
    static boolean direct(String k) {
        return k.equals("sniper_assassinate") || k.equals("sven_storm_bolt") ||
            k.equals("dragon_knight_dragon_tail") || k.equals("alchemist_unstable_concoction_throw") || k.equals(CASK) || k.equals("tidehunter_gush");
    }
    static boolean motion(String k) {
        return k.equals("modifier_item_forcestaff_active") || k.startsWith("modifier_item_hurricane_pike_active")
            || k.equals("modifier_faceless_void_time_walk") || k.equals("modifier_mirana_leap")
            || k.equals("modifier_slark_pounce") || k.equals("modifier_pangolier_swashbuckle_stunned");
    }
    static boolean control(String mod) {
        return mod.equals("modifier_faceless_void_chronosphere_freeze") ||
            mod.equals("modifier_enigma_black_hole_pull") || mod.equals(TROLL_ENSNARE);
    }
    static int delay(String k) {
        return switch (k) {
            case SHRAPNEL -> 1200;
            case "invoker_sun_strike" -> 1700;
            case "invoker_emp" -> 2900;
            case "arc_warden_spark_wraith" -> 1500;
            case "pugna_nether_blast" -> 800;
            case "lina_light_strike_array","item_meteor_hammer" -> 500;
            case "disruptor_kinetic_field" -> 1000;
            default -> 0;
        };
    }
    // The entity table omits the level suffix used by combat logs.
    // Never trim digits from arbitrary unit names (hero clones included).
    static boolean sameUnit(String log,String entity) {
        if (entity==null || log==null) return false;
        if (entity.equals(log)) return true;
        return switch(entity) {
            case "npc_dota_lone_druid_bear" -> log.matches("npc_dota_lone_druid_bear[1-4]");
            case "npc_dota_brewmaster_earth","npc_dota_brewmaster_fire","npc_dota_brewmaster_storm",
                 "npc_dota_brewmaster_void" -> log.startsWith(entity+"_") && log.length()==entity.length()+2
                    && log.charAt(log.length()-1)>='1' && log.charAt(log.length()-1)<='4';
            default -> false;
        };
    }
    // The combat log distinguishes lane and attack type. EntityNames calls
    // both of them creep_lane. Require the team and the actual order handle.
    static boolean targetMatches(String log,String actual,int team) {
        if (log==null || actual==null) return false;
        if (sameUnit(log,actual)) return true;
        if (!actual.equals("npc_dota_creep_lane") || (team!=2 && team!=3)) return false;
        String prefix=team==2?"npc_dota_creep_goodguys_":"npc_dota_creep_badguys_";
        return log.startsWith(prefix) && (log.endsWith("melee") || log.endsWith("ranged"));
    }
    static boolean samePacketSpawn(String ability) {
        return switch (ability) {
            case "item_demonicon", "lycan_summon_wolves", "invoker_forge_spirit",
                 "juggernaut_healing_ward", "enigma_demonic_conversion",
                 "techies_land_mines", "techies_sticky_bomb", "earth_spirit_stone_caller",
                 "venomancer_plague_ward", "furion_force_of_nature" -> true;
            default -> false;
        };
    }
    static boolean initialGroup(String k) {
        return "shadow_shaman_mass_serpent_ward".equals(k) || "techies_land_mines".equals(k);
    }
    int shape(String k) {
        if (!enabled(k)) return 0;
        return switch (k) {
            case "disruptor_kinetic_field", "mars_arena_of_blood", "monkey_king_wukongs_command" -> RING;
            case WALL, REPLICA, SNARE, "earthshaker_fissure" -> BARRIER;
            case SLASH, FINGER, LAGUNA, ICE_PATH, PYRE -> BAND;
            case FIRE, BREATH -> CONE;
            default -> 0;
        };
    }
}
