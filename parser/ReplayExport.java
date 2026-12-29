package io.github.fenghanyue.dotareplay;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.Pattern;
import skadistats.clarity.Clarity;
import skadistats.clarity.event.Insert;
import skadistats.clarity.event.Order;
import skadistats.clarity.io.Util;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.gameevents.OnCombatLogEntry;
import skadistats.clarity.processor.reader.OnMessage;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.processor.stringtables.*;
import skadistats.clarity.source.Source;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.DOTA_MODIFIER_ENTRY_TYPE;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.CDOTAUserMsg_ChatEvent;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.DOTA_CHAT_MESSAGE;
import skadistats.clarity.wire.shared.demo.proto.Demo.CGameInfo.CDotaGameInfo;

@UsesEntities @UsesStringTable("EntityNames")
public class ReplayExport {
 @Insert private Entities entities;
 @Insert private StringTables tables;
 Entity resource,radiant,dire,rules;
 final String[] heroNames=new String[10];
 final String[] playerNames=new String[10], steamIds=new String[10];
 final Object[] teams=new Object[10], summary=new Object[10];
 final int[] previousMask=new int[10], seenR=new int[10], seenD=new int[10];
 final Entity[] heroes=new Entity[10];
 final Object[][] lastSeen=new Object[10][2];
 final List<Entity> towers=new ArrayList<>(), fountains=new ArrayList<>();
 final List<Object> events=new ArrayList<>(), towerSpec=new ArrayList<>(), fountainSpec=new ArrayList<>();
 final List<Object> pauses=new ArrayList<>(), scoreEvents=new ArrayList<>();
 final List<Object[]> purchases=new ArrayList<>(), extraDamage=new ArrayList<>(), skillUpgrades=new ArrayList<>();
 final List<Object[]> objectives=new ArrayList<>();
 final Object[] permanentBuffs=new Object[10];
 final String[][] aghanimUpgrades=new String[10][2];
 private int aegisSlot=-1;
 final Object[] support=new Object[10];
 private final Integer[][] opponentKills=new Integer[10][10];
 private final Set<Integer> changedAbilities=new HashSet<>();
 private final Map<DTClass,FieldPath> levelFields=new IdentityHashMap<>();
 private final int[] spentPoints=new int[10];
 private final int[] attributeLevels=new int[10];
 int previousRadScore=-1,previousDireScore=-1;
 final Set<String> itemKeys=new TreeSet<>(), skillKeys=new TreeSet<>();
 FrameDelta frameDelta;
 BattleExport battle;
 BattleCreeps creeps;
 final Writer framesOut;
 final Progress progress;
 final long parseBytes;
 interface Progress {void update(String stage,long completed,long total)throws IOException;}
 final String id;
 final int winner,gameMode;
 int startTick=-1,endTick=-1,previousTick,frameCount,pausedTicks,pauseStart=-1;
 int pausesAtStart=-1;
 double tickMs=1000d/30, startTime=Double.NaN,endTime=Double.NaN, estimatedClock;
 boolean active;
 static final Pattern MAP_BUILD=Pattern.compile("(?:.*/)?(dota_v[0-9]{1,8})/dota/?");
 static final Pattern SAFE_NAME=Pattern.compile("[a-zA-Z0-9_]+");
 static final Pattern BARRACKS=Pattern.compile("npc_dota_(goodguys|badguys)_(melee|range)_rax_(top|mid|bot)");
 static final Pattern NAME_CONTROLS=Pattern.compile("[\\p{Cc}\\p{Zl}\\p{Zp}\\u061c\\u200b\\u200e\\u200f\\u202a-\\u202e\\u2066-\\u206f\\ufeff]");
 static final Map<String,String> EFFECT_ICONS=Map.of("modifier_legion_commander_intimidate_slow","legion_commander_overwhelming_odds","modifier_windrunner_windrun","windrunner_windrun","modifier_windrunner_shackle_shot","windrunner_shackleshot","modifier_axe_berserkers_call","axe_berserkers_call","modifier_item_black_king_bar_immune","black_king_bar");
 static final Set<String> BUFF=Set.of("modifier_windrunner_windrun","modifier_windrunner_tailwind_counter","modifier_item_black_king_bar_immune","modifier_fountain_aura_buff","modifier_tower_aura_bonus","modifier_rune_haste","modifier_rune_regen");
 static final Set<String> DEBUFF=Set.of("modifier_legion_commander_intimidate_slow","modifier_stunned","modifier_windrunner_shackle_shot","modifier_axe_berserkers_call","modifier_silence","modifier_bashed","modifier_rooted");
 static final int[] COOLDOWN_ITEM_SLOTS={0,1,2,3,4,5,6,7,8,15,16,17};
 static final String[] SHORT=new String[256];
 static {for(int i=0;i<SHORT.length;i++)SHORT[i]=Util.arrayIdxToString(i);}
 ReplayExport(String id,int winner,int gameMode,Writer framesOut,Progress progress,long parseBytes){this.id=id;this.winner=winner;this.gameMode=gameMode;this.framesOut=framesOut;this.progress=progress;this.parseBytes=parseBytes;Arrays.fill(previousMask,-1);Arrays.fill(seenR,-1);Arrays.fill(seenD,-1);}
 static String name(Entity e){return e.getDtClass().getDtName();}
 static Object p(Entity e,String key){return e!=null&&e.hasProperty(key)?e.getProperty(key):null;}
 static Number n(Entity e,String key){Object x=p(e,key);return x instanceof Number?(Number)x:null;}
 static int integer(Object o,int missing){return o instanceof Number?((Number)o).intValue():missing;}
 static float real(Object o,float missing){return o instanceof Number?((Number)o).floatValue():missing;}
 static Object[] a(Object... o){return o;}
 static Float coord(Entity e,String axis){var cell=n(e,"CBodyComponent.m_cell"+axis);var v=n(e,"CBodyComponent.m_vec"+axis);return cell==null||v==null?null:128f*cell.intValue()+v.floatValue();}
 Entity reference(Entity e,String key){Number h=n(e,key);if(h==null||h.intValue()==16777215)return null;var r=entities.getByHandle(h.intValue());return r!=null&&r.isExistent()?r:null;}
 static String safe(String raw){return raw!=null&&SAFE_NAME.matcher(raw).matches()?raw:null;}
 String entityKey(Entity e,String type) {
  if(e==null)return null;
  StringTable names=tables.forName("EntityNames");
  for(String prop:new String[]{"m_pEntity.m_nameStringTableIndex","m_pEntity.m_nameStringableIndex","m_iUnitNameStringTableIndex"}){
   Number ix=n(e,prop); if(ix!=null&&names!=null&&names.hasIndex(ix.intValue())){
    String value=names.getNameByIndex(ix.intValue());if(value==null)continue;
    if(type.equals("raw")&&value.startsWith("npc_"))return keyCombat(value);
    if(type.equals("hero")&&value.startsWith("npc_dota_hero_"))return safe(value.substring(14));
    if(type.equals("item")&&value.startsWith("item_"))return safe(value.substring(5));
    if(type.equals("ability")&&!value.startsWith("npc_")&&!value.startsWith("item_")&&value.contains("_"))return safe(value);
    if(type.equals("unit")&&value.startsWith("npc_")&&(value.contains("_tower")||value.contains("fountain")))return safe(value);
   }
  }
  String base=name(e);
  if(type.equals("hero")&&base.startsWith("CDOTA_Unit_Hero_")){
    String key=base.substring(16).toLowerCase(Locale.ROOT);
    return key.equals("dragonknight")?"dragon_knight":key.equals("legioncommander")?"legion_commander":key;
  }
  return null;
 }
 String unitName(Entity e){return entityKey(e,"raw");}
 boolean hasUpgrade(int handle,boolean scepter){
  return (scepter?scepterOwners:shardOwners).containsValue(handle);
 }
 @OnEntityCreated(classPattern=".*") public void created(Entity e){
  String s=name(e);
  switch(s){case "CDOTAGamerulesProxy":case "CDOTA_GamerulesProxy":rules=e;break;
  case "CDOTA_PlayerResource":resource=e;break;
  case "CDOTA_DataRadiant":case "CDOTADataRadiant":radiant=e;break;
  case "CDOTA_DataDire":case "CDOTADataDire":dire=e;break;
  case "CDOTA_BaseNPC_Tower":towers.add(e); break;
  default:if(s.toLowerCase(Locale.ROOT).contains("fountain"))fountains.add(e);
  }
 }
 Entity td(int team){return team==2?radiant:team==3?dire:null;}
 int visibility(Entity e){
   int ix=e.getIndex();
   String k="m_bNPCVisibleState."+SHORT[ix>>>6];
   Number r=n(radiant,k),d=n(dire,k);
   long bit=1L<<(ix&63);
   return (r!=null?4+((r.longValue()&bit)!=0?1:0):0)+(d!=null?8+((d.longValue()&bit)!=0?2:0):0);
 }
 String itemAt(Entity hero,int slot){
  String key=entityKey(reference(hero,"m_hItems."+SHORT[slot]),"item");
  if(key!=null)itemKeys.add(key);
  return key;
 }
 Object[] inventory(Entity hero){
  Object[] list=new Object[9];for(int j=0;j<list.length;j++)list[j]=itemAt(hero,j);
  return list;
 }
 Object[] neutralEquipment(Entity hero){
  // Source 2 inventory: neutral artifact and its enchantment are separate item entities.
  return a(itemAt(hero,16),itemAt(hero,17));
 }
 Object[] teleport(Entity hero){
  // Source 2 stores the dedicated TP scroll in slot 15, separate from main/backpack.
  String slot="m_hItems."+SHORT[15];
  Number handle=n(hero,slot);
  if(handle==null)return null;
  if(handle.intValue()==16777215)return a();
  Entity item=reference(hero,slot);
  if(!"tpscroll".equals(entityKey(item,"item")))return null;
  itemKeys.add("tpscroll");
  Number charges=n(item,"m_iCurrentCharges");
  return a("tpscroll",charges!=null&&charges.intValue()>=0?charges:null);
 }
 List<Object[]> itemCooldowns(Entity hero){
  // Store only positive per-entity values. These are sampled amounts, not inferred timers.
  List<Object[]> cooldowns=new ArrayList<>();
  for(int slot:COOLDOWN_ITEM_SLOTS){
   Number cd=n(reference(hero,"m_hItems."+SHORT[slot]),"m_fCooldown");
   if(cd!=null&&Float.isFinite(cd.floatValue())&&cd.floatValue()>0){
    long tenths=Math.max(1,Math.round(cd.doubleValue()*10));
    cooldowns.add(a(slot,tenths));
   }
  }
  return cooldowns;
 }
 // 7.42 Valve herodata, all 128 responses verified against skills-coverage-7.42.json.
 // Type 1 denotes an ultimate. Only behavior == 2 (pure passive) ignores cooldown.
 // The name whitelist prevents a moved spell or placeholder from being called an ultimate.
 static final Set<String> PASSIVE_ULTIMATES=Set.of(
  "bristleback_warpath","drow_ranger_marksmanship","enchantress_untouchable",
  "meepo_divided_we_stand","ogre_magi_multicast","phantom_assassin_coup_de_grace",
  "phantom_lancer_juxtapose","riki_backstab","tiny_grow");
 static final Set<String> ACTIVE_ULTIMATES=Set.of(
  "abaddon_borrowed_time","abyssal_underlord_dark_portal","alchemist_chemical_rage",
  "ancient_apparition_ice_blast","antimage_mana_void","arc_warden_tempest_double",
  "axe_culling_blade","bane_fiends_grip","batrider_flaming_lasso",
  "beastmaster_primal_roar","bex_howling_mass","bex_engorge",
  "bloodseeker_rupture","bounty_hunter_track","brewmaster_primal_split",
  "broodmother_spawn_spiderlings","centaur_stampede","chaos_knight_phantasm",
  "chen_hand_of_god","clinkz_wind_walk","crystal_maiden_freezing_field",
  "dark_seer_wall_of_replica","dark_willow_bedlam","dark_willow_terrorize",
  "dawnbreaker_solar_guardian","dazzle_nothl_projection","death_prophet_exorcism",
  "disruptor_static_storm","doom_bringer_doom","dragon_knight_elder_dragon_form",
  "earth_spirit_magnetize","earthshaker_echo_slam","elder_titan_earth_splitter",
  "ember_spirit_fire_remnant","enigma_black_hole","faceless_void_chronosphere",
  "furion_wrath_of_nature","grimstroke_soul_chain","gyrocopter_call_down",
  "hoodwink_sharpshooter","huskar_life_break","invoker_invoke",
  "jakiro_macropyre","juggernaut_omni_slash","keeper_of_the_light_spirit_form",
  "kez_raptor_dance","kez_ravens_veil","kunkka_ghostship",
  "largo_amphibian_rhapsody","legion_commander_duel","leshrac_pulse_nova",
  "lich_chain_frost","life_stealer_infest","lina_laguna_blade",
  "lion_finger_of_death","lone_druid_true_form","luna_eclipse",
  "lycan_shapeshift","magnataur_reverse_polarity","marci_unleash",
  "mars_arena_of_blood","medusa_stone_gaze","mirana_invis",
  "monkey_king_wukongs_command","morphling_replicate","muerta_pierce_the_veil",
  "naga_siren_song_of_the_siren","necrolyte_reapers_scythe","nevermore_requiem",
  "night_stalker_darkness","nyx_assassin_vendetta","obsidian_destroyer_sanity_eclipse",
  "omniknight_guardian_angel","oracle_false_promise","pangolier_gyroshell",
  "phoenix_supernova","primal_beast_pulverize","puck_dream_coil",
  "pudge_dismember","pugna_life_drain","queenofpain_sonic_wave",
  "rattletrap_hookshot","razor_eye_of_the_storm","ringmaster_wheel",
  "rubick_spell_steal","sandking_epicenter","shadow_demon_demonic_purge",
  "shadow_shaman_mass_serpent_ward","shredder_chakram","silencer_global_silence",
  "skeleton_king_reincarnation","skywrath_mage_mystic_flare","slardar_amplify_damage",
  "slark_shadow_dance","snapfire_mortimer_kisses","sniper_assassinate",
  "spectre_haunt","spirit_breaker_nether_strike","storm_spirit_ball_lightning",
  "sven_gods_strength","techies_land_mines","templar_assassin_psionic_trap",
  "terrorblade_sunder","tidehunter_ravage","tinker_rearm",
  "treant_overgrowth","troll_warlord_battle_trance","tusk_walrus_punch",
  "undying_flesh_golem","ursa_enrage","vengefulspirit_nether_swap",
  "venomancer_noxious_plague","viper_viper_strike","visage_summon_familiars",
  "void_spirit_astral_step","warlock_rain_of_chaos","weaver_time_lapse","weaver_time_lapse_ally",
  "windrunner_focusfire","winter_wyvern_winters_curse","wisp_relocate",
  "witch_doctor_death_ward","zuus_thundergods_wrath");

 private static List<List<Object[]>> changeLog(){
  List<List<Object[]>> result=new ArrayList<>();
  for(int i=0;i<10;i++)result.add(new ArrayList<>());
  return result;
 }
 private final List<List<Object[]>> aghChanges=changeLog(),ultChanges=changeLog();
 private void trackUltimate(int slot,int tick,String state)throws IOException{
  List<Object[]> log=ultChanges.get(slot);
  if(!log.isEmpty()&&Objects.equals(log.get(log.size()-1)[1],state))return;
  if(log.size()>=8192)throw new SizeLimit();
  log.add(a(tick,state));
 }

 // Index the active modifier table itself. A table index can be cleared or
 // reused; a parent handle can have both equipped and consumed modifiers.
 // Copy no buff state from split units or illusions to the selected hero.
 private final Map<Integer,Integer> scepterOwners=new HashMap<>(),shardOwners=new HashMap<>();
 private final Set<Integer> unreadableMods=new HashSet<>();
 private boolean upgradesAvailable;
 @OnStringTableClear public void clearUpgrades(){
  if(battle!=null)battle.reset();
  scepterOwners.clear();shardOwners.clear();unreadableMods.clear();upgradesAvailable=false;
 }
 @OnStringTableEntry("ActiveModifiers")
 public void upgradeEntry(StringTable table,int index,String name,skadistats.clarity.protobuf.ByteString raw){
  scepterOwners.remove(index);
  shardOwners.remove(index);
  unreadableMods.remove(index);
  if(raw==null||raw.isEmpty()){
   if(battle!=null)battle.modifier(index,null,null);
   return;
  }
  CDOTAModifierBuffTableEntry entry;
  try{entry=CDOTAModifierBuffTableEntry.parseFrom(raw);}
  catch(IOException broken){unreadableMods.add(index);return;}
  if(entry.getEntryType()!=DOTA_MODIFIER_ENTRY_TYPE.DOTA_MODIFIER_ENTRY_TYPE_ACTIVE){
   if(battle!=null)battle.modifier(index,null,null);
   return;
  }
  StringTable names=tables.forName("ModifierNames");
  int id=entry.getModifierClass();
  if(names==null||id<0||!names.hasIndex(id))return;
  String key=names.getNameByIndex(id);
  if(key==null)return;
  if(battle!=null)battle.modifier(index,key,entry);
  upgradesAvailable=true;
  switch(key){
   case "modifier_item_ultimate_scepter", "modifier_item_ultimate_scepter_consumed",
        "modifier_item_ultimate_scepter_consumed_alchemist" -> scepterOwners.put(index,entry.getParent());
   case "modifier_item_aghanims_shard" -> shardOwners.put(index,entry.getParent());
  }
 }
 private void trackUpgrades(int slot,int tick,Entity hero)throws IOException{
  String scepter=null,shard=null;
  if(hero!=null&&heroNames[slot]!=null&&upgradesAvailable&&unreadableMods.isEmpty()){
   boolean invoker=heroNames[slot].equals("invoker");
   int handle=hero.getHandle();
   scepter=aghanim(scepterOwners.containsValue(handle),invoker,invoker?n(hero,"m_nScepterUpgradeID"):null);
   shard=aghanim(shardOwners.containsValue(handle),invoker,invoker?n(hero,"m_nShardUpgradeID"):null);
  }
  List<Object[]> log=aghChanges.get(slot);
  Object[] prev=log.isEmpty()?null:log.get(log.size()-1);
  if(prev!=null&&Objects.equals(prev[1],scepter)&&Objects.equals(prev[2],shard))return;
  if(log.size()>=8192)throw new SizeLimit();
  log.add(a(tick,scepter,shard));
 }

 static String ultimateState(String key,Number level,Number cd,boolean indefinite,Number charges,
                             Number restore,Number mana,Number cost){
  if(key==null||(!ACTIVE_ULTIMATES.contains(key)&&!PASSIVE_ULTIMATES.contains(key)))return null;
  if(level==null||level.intValue()<0)return null;
  if(level.intValue()==0)return "unlearned";
  if(PASSIVE_ULTIMATES.contains(key))return "ready";
  // A charge-based ability can have zero normal cooldown while recharging.
  if(indefinite||(integer(charges,-1)==0&&real(restore,0)>0))return "cooldown";
  if(cd==null||!Float.isFinite(cd.floatValue()))return null;
  if(cd.floatValue()>0)return "cooldown";
  if(cost==null||cost.intValue()<0)return null;
  if(cost.intValue()==0)return "ready";
  if(mana==null||!Float.isFinite(mana.floatValue()))return null;
  return mana.floatValue()<cost.intValue()?"mana":"ready";
 }

 static Number shareWeaverLapseCooldown(Number self,Number ally){
  if(self==null||!Float.isFinite(self.floatValue()))return ally;
  if(ally==null||!Float.isFinite(ally.floatValue()))return self;
  return self.floatValue()>=ally.floatValue()?self:ally;
 }
 private static boolean isWeaverLapse(String key){
  return "weaver_time_lapse".equals(key)||"weaver_time_lapse_ally".equals(key);
 }
 List<Object> abilities(Entity e,int slot,int tick)throws IOException{
  Entity ultimate=null;
  String ultimateKey=null;
  String hero=heroNames[slot];
  Object[] selfLapse=null,allyLapse=null;
  String prefix="sand_king".equals(hero)?"sandking_":hero+"_";
  List<Object> result=new ArrayList<>();
  for(int j=0;j<24;j++){
    Entity a=reference(e,"m_vecAbilities."+SHORT[j]); String key=entityKey(a,"ability");
    if(key==null||key.startsWith("special_bonus")||key.startsWith("generic_hidden")||Boolean.TRUE.equals(p(a,"m_bHidden")))continue;
    if(!key.startsWith("ability_")&&!key.equals("attribute_bonus")){
      // Prefer the dedicated button when two ultimates are exposed (Dark Willow).
      // A stolen ultimate on another button must not replace Spell Steal.
      if((ultimate==null||j==5)&&key.startsWith(prefix)
           &&(ACTIVE_ULTIMATES.contains(key)||PASSIVE_ULTIMATES.contains(key))){
       ultimate=a;
       ultimateKey=key;
      }
      skillKeys.add(key);
      Object[] row=a(key,n(a,"m_iLevel"),n(a,"m_fCooldown"));
      result.add(row);
      if("weaver".equals(hero)&&integer((Number)row[1],0)>0){
        if("weaver_time_lapse".equals(key))selfLapse=row;
        else if("weaver_time_lapse_ally".equals(key))allyLapse=row;
      }
    }
  }
  Number cooldown=n(ultimate,"m_fCooldown");
  // A same-tick ally cast can report 30 s on that button before the self
  // button updates. Use the observed shared cooldown for both views.
  if(selfLapse!=null&&allyLapse!=null){
    selfLapse[2]=allyLapse[2]=shareWeaverLapseCooldown((Number)selfLapse[2],(Number)allyLapse[2]);
    if(isWeaverLapse(ultimateKey))cooldown=(Number)selfLapse[2];
  }
  String state=ultimate==null?null:ultimateState(ultimateKey,n(ultimate,"m_iLevel"),cooldown,
    Boolean.TRUE.equals(p(ultimate,"m_bInIndefiniteCooldown")),n(ultimate,"m_nAbilityCurrentCharges"),
    n(ultimate,"m_fAbilityChargeRestoreTimeRemaining"),n(e,"m_flMana"),n(ultimate,"m_iManaCost"));
  trackUltimate(slot,tick,state);
  return result;
 }
 // Track upgrades on the ability entity itself. Existing entities change slots
 // when invoking or stealing a spell. A slot transition alone proves nothing.
 @OnEntityUpdated(classPattern=".*Ability.*")
 public void abilityChanged(Entity e,FieldPath[] fields,int count){
  // m_iLevel is a scalar, stable for this class throughout this replay.
  FieldPath level=levelFields.computeIfAbsent(e.getDtClass(),k->e.getFieldPathForName("m_iLevel"));
  if(level==null)return;
  for(int j=0;j<count;j++)if(level.equals(fields[j])){
   changedAbilities.add(e.getHandle());
   break;
  }
 }
 private void trackSkills(int tick)throws IOException{
  if(changedAbilities.isEmpty())return;
  for(int i=0;i<heroNames.length;i++){
   Entity hero=reference(resource,"m_vecPlayerTeamData."+SHORT[i]+".m_hSelectedHero");
   if(hero==null)continue;
   int total=integer(n(hero,"m_iTotalAbilityPoints"),-1),left=integer(n(hero,"m_iAbilityPoints"),-1);
   int spent=total>=left&&left>=0?total-left:0;
   int used=spent-spentPoints[i];
   spentPoints[i]=spent;
   Map<String,Integer> paid=new LinkedHashMap<>();
   for(int j=0;j<32;j++){
    Number handle=n(hero,"m_vecAbilities."+SHORT[j]);
    if(handle==null||!changedAbilities.contains(handle.intValue()))continue;
    Entity spell=entities.getByHandle(handle.intValue());
    String key=entityKey(spell,"ability");
    int level=integer(n(spell,"m_iLevel"),0);
    if(key==null||level<1||key.startsWith("ability_")||key.startsWith("generic_hidden"))continue;
    // Talents have separate picks. Attributes, like normal skills, use points.
    boolean bonus=key.startsWith("special_bonus_");
    if(bonus&&!key.equals("special_bonus_attributes"))recordSkill(tick,i,key,level);
    else if(used>0&&(bonus||!Boolean.TRUE.equals(p(spell,"m_bHidden"))))paid.put(key,level);
   }
   // Linked release/cancel buttons can level on the same tick as their parent.
   paid.keySet().removeIf(k->k.endsWith("_release")&&paid.containsKey(k.substring(0,k.length()-8)));
   if(paid.size()<=used)for(var entry:paid.entrySet()){
    int level=entry.getValue();
    // One packet can spend two points on attributes. Both ranks share the
    // packet time only when the independent spent-point change agrees.
    if(entry.getKey().equals("special_bonus_attributes")){
     if(paid.size()==1&&used>1&&used<=7&&attributeLevels[i]+used==level)
      for(int rank=attributeLevels[i]+1;rank<level;rank++)recordSkill(tick,i,entry.getKey(),rank);
     attributeLevels[i]=level;
    }
    recordSkill(tick,i,entry.getKey(),level);
   }
  }
  changedAbilities.clear();
 }
 private void recordSkill(int tick,int slot,String key,int level)throws IOException{
  if(battle!=null)battle.talent(slot,key);
  if(skillUpgrades.size()>=4096)throw new SizeLimit();
  skillUpgrades.add(a(tick,startTick<0?null:Math.round(estimatedClock*1000)/1000d,slot,key,level));
 }
 private void finalTeamStats(int slot,Entity hero,Entity data,String prefix){
  int playerId=integer(n(hero,"m_iPlayerID"),-1);
  if(playerId<0||playerId!=integer(n(data,prefix+"m_nPlayerID"),-1))return;
  support[slot]=a(n(data,prefix+"m_iObserverWardsPlaced"),n(data,prefix+"m_iSentryWardsPlaced"),
    n(data,prefix+"m_iWardsDestroyed"),n(data,prefix+"m_iGoldSpentOnSupport"),n(data,prefix+"m_iSmokesUsed"));
  // The vector uses global player slots, independent of the raw player IDs.
  for(int j=0;j<heroNames.length;j++)
   opponentKills[slot][j]=integer(n(data,prefix+"m_nKillsPerOpposingTeamMember."+SHORT[j]),-1);
 }
 private boolean validKillMatrix(){
  long[] deaths=new long[heroNames.length];
  for(int i=0;i<heroNames.length;i++){
   if(!(summary[i] instanceof Object[] stats))return false;
   long count=0;
   for(int j=0;j<heroNames.length;j++){
    Integer k=opponentKills[i][j];
    if(k==null||k<0||k>0&&Objects.equals(teams[i],teams[j]))return false;
    count+=k;
    deaths[j]+=k;
   }
   if(count!=integer(stats[1],-1))return false;
  }
  // Some deaths, e.g. a neutral creep kill, are credited to neither team.
  for(int j=0;j<heroNames.length;j++)if(deaths[j]>integer(((Object[])summary[j])[2],-1))return false;
  return true;
 }
 // Source 2 broadcasts this public integer timer on CDOTA_PlayerResource, not on the hero.
 // A small transition stream keeps the frame rows and old JSON readers unchanged.
 private final List<Object> respawnEvents=new ArrayList<>();
 private final Integer[] respawnPrevious=new Integer[10];
 private final double[] lastBuyback=new double[10];
 private final boolean[] boughtBack=new boolean[10];
 private void trackRespawn(int slot,int tick,String pre){
  Number raw=n(resource,pre+"m_iRespawnSeconds"), buyback=n(resource,pre+"m_flLastBuybackTime");
  Integer seconds=raw==null||raw.intValue()<0?null:raw.intValue();
  boolean cleared=seconds!=null&&seconds==0, buybackNow=false;
  if(cleared)boughtBack[slot]=false;
  if(buyback!=null){
   double stamp=buyback.doubleValue();
   if(Double.isFinite(stamp)&&stamp>=startTime&&stamp>lastBuyback[slot]&&
       (seconds!=null&&seconds>0||respawnPrevious[slot]!=null&&respawnPrevious[slot]>0)){
    buybackNow=true;
    boughtBack[slot]=!cleared;
   }
   lastBuyback[slot]=stamp;
  }
  if(boughtBack[slot])seconds=0;
  if(!Objects.equals(respawnPrevious[slot],seconds)){
   respawnEvents.add(buybackNow?a(tick,Math.round(estimatedClock*1000)/1000d,slot,seconds,"buyback"):
                                a(tick,Math.round(estimatedClock*1000)/1000d,slot,seconds));
   respawnPrevious[slot]=seconds;
  }
 }
 // Resolve only the modifier attached to the selected hero at match end.
 // Copies on illusions, purchases, active inventory scepters and temporary
 // intelligence changes cannot establish a permanent benefit.
 static void recordPermanent(Map<String,Integer> result,String modifier,int stacks){
  switch(modifier){
   case "modifier_item_aghanims_shard" -> result.put("aghanims_shard",1);
   case "modifier_item_ultimate_scepter_consumed", "modifier_item_ultimate_scepter_consumed_alchemist" ->
    result.put("ultimate_scepter_2",1);
   case "modifier_item_moon_shard_consumed" -> result.put("moon_shard",1);
   case "modifier_legion_commander_duel_damage_boost" -> {if(stacks>0)result.put("duel_damage",stacks);}
   case "modifier_pudge_innate_graft_flesh" -> {if(stacks>0)result.put("flesh_heap",stacks);}
   case "modifier_silencer_brain_drain" -> {if(stacks>0)result.put("int_stolen",stacks);}
  }
 }
 // Invoker retains his selection when he sells the Scepter. Only an active
 // benefit can light either indicator. In 7.42 each upgrade ID comes from
 // the corresponding ability definitions in heroes/npc_dota_hero_invoker.txt.
 private static String aghanim(boolean active,boolean invoker,Number choice){
  if(!active)return "none";
  if(!invoker||choice==null)return "active";
  return switch(choice.intValue()){
   case 0 -> "none"; // item waiting for the player to select an upgrade
   case 1 -> "quas";
   case 2 -> "wex";
   case 3 -> "exort";
   default -> "active"; // don't guess the element for an unrecognized ID
  };
 }
 static String[] upgrades(String hero,Map<String,Integer> effects,boolean equipped,Number scepter,Number shard){
  boolean invoker="invoker".equals(hero);
  return new String[]{
   aghanim(equipped||effects.containsKey("ultimate_scepter_2"),invoker,scepter),
   aghanim(effects.containsKey("aghanims_shard"),invoker,shard)
  };
 }
 @UsesStringTable("ActiveModifiers")
 public void readPermanentBuffs(){
  StringTable mods=tables.forName("ActiveModifiers"),names=tables.forName("ModifierNames");
  if(mods==null||names==null||mods.getEntryCount()==0)return;
  Map<Integer,Map<String,Integer>> byHero=new HashMap<>();
  Set<Integer> equippedScepters=new HashSet<>();
  for(Entity hero:heroes)if(hero!=null)byHero.put(hero.getHandle(),new TreeMap<>());
  for(int j=0;j<mods.getEntryCount();j++){
   var raw=mods.getValueByIndex(j);
   if(raw==null||raw.isEmpty())continue;
   CDOTAModifierBuffTableEntry entry;
   try{entry=CDOTAModifierBuffTableEntry.parseFrom(raw);}
   catch(IOException badRecord){return;} // Do not report a broken table as zero stacks.
   if(entry.getEntryType()!=DOTA_MODIFIER_ENTRY_TYPE.DOTA_MODIFIER_ENTRY_TYPE_ACTIVE)continue;
   Map<String,Integer> effects=byHero.get(entry.getParent());
   int id=entry.getModifierClass();
   if(effects==null||id<0||!names.hasIndex(id))continue;
   String key=names.getNameByIndex(id);
   if("modifier_item_ultimate_scepter".equals(key))equippedScepters.add(entry.getParent());
   if(key!=null)recordPermanent(effects,key,entry.getStackCount());
  }
  for(int i=0;i<heroes.length;i++)if(heroes[i]!=null){
   Entity hero=heroes[i];
   Map<String,Integer> effects=byHero.get(hero.getHandle());
   List<Object[]> rows=new ArrayList<>();
   effects.forEach((key,value)->rows.add(a(key,value)));
   permanentBuffs[i]=rows;
   aghanimUpgrades[i]=upgrades(heroNames[i],effects,equippedScepters.contains(hero.getHandle()),
     n(hero,"m_nScepterUpgradeID"),n(hero,"m_nShardUpgradeID"));
  }
 }
 // The system pickup announcement uses the global player slot (0..9).
 // Its tick is on the replay clock, not the timestamp of Roshan's death.
 @OnMessage(CDOTAUserMsg_ChatEvent.class)
 public void pickup(CDOTAUserMsg_ChatEvent e){
  if(active&&e.getType()==DOTA_CHAT_MESSAGE.CHAT_MESSAGE_AEGIS&&e.hasPlayerid1()
      &&e.getPlayerid1()>=0&&e.getPlayerid1()<heroes.length)aegisSlot=e.getPlayerid1();
 }
 private void objective(Object[] event)throws IOException{
  if(objectives.size()>=2048)throw new SizeLimit();
  objectives.add(event);
 }
 // The pause flag arrives in snapshots. Counting only the gaps between
 // those snapshots loses a tick on some pauses and gains one on others.
 // Re-anchor at the server's cumulative count on unpause. Pre-game pauses
 // are already outside the elapsed match clock.
 void updateClock(int t,boolean paused,int total){
  if(t==startTick)pausesAtStart=total;
  if(paused){
   pausedTicks+=Math.max(0,t-previousTick);
   if(pauseStart<0)pauseStart=t;
  }else{
   if(pauseStart>=0){pauses.add(a(pauseStart,t));pauseStart=-1;}
   if(pausesAtStart>=0&&total>=pausesAtStart&&total-pausesAtStart<=t-startTick)
    pausedTicks=total-pausesAtStart;
  }
  previousTick=t;
  estimatedClock=Math.max(estimatedClock,(t-startTick-pausedTicks)*tickMs/1000);
 }
 @UsesStringTable("ModifierNames")
 // Clarity 5.1 flushes combat entries at OnTickEnd order 0. Tied
 // listeners can run in opposite orders on ART and the desktop JVM.
 // Bind casts, modifiers and newly created effects in the same packet.
 @Order(1)
 @OnTickEnd public void tick(Context ctx,boolean synthetic)throws IOException{
  int t=ctx.getTick();
  if(t>500000)throw new SizeLimit();
  if((t&1023)==0)progress.update("parse",0,parseBytes); if(t<0||resource==null||rules==null)return;
  Number gt0=n(rules,"m_pGameRules.m_flGameStartTime"),gt1=n(rules,"m_pGameRules.m_flGameEndTime");
  if(gt0==null||gt0.doubleValue()<=0){trackSkills(t);return;}
  if(ctx.getMillisPerTick()>20&&ctx.getMillisPerTick()<60)tickMs=ctx.getMillisPerTick();
  if(startTick<0){startTick=t;startTime=gt0.doubleValue();previousTick=t;active=true;}
  if(!active)return;
  boolean paused=Boolean.TRUE.equals(p(rules,"m_pGameRules.m_bGamePaused"));
  updateClock(t,paused,integer(n(rules,"m_pGameRules.m_nTotalPausedTicks"),-1));
  if(gt1!=null&&gt1.doubleValue()>startTime){endTick=t;endTime=gt1.doubleValue();active=false;estimatedClock=endTime-startTime;}
  int pickup=aegisSlot;
  if(aegisSlot>=0){
   objective(a(t,Math.round(estimatedClock*1000)/1000d,"aegis",aegisSlot,"pickup"));
   aegisSlot=-1;
  }
  trackSkills(t);
  boolean update=frameCount==0||!active||t%15==0;
  int radScore=0,direScore=0,scorePlayers=0;
  int[] groupOffset=new int[4];
  for(int i=0;i<10;i++){
   Entity e=reference(resource,"m_vecPlayerTeamData."+SHORT[i]+".m_hSelectedHero");
   heroes[i]=e;
   if(e!=null&&heroNames[i]==null)heroNames[i]=entityKey(e,"hero");
   trackUpgrades(i,t,e);
   if(e==null)continue;
   int team=integer(n(e,"m_iTeamNum"),0);if(team<2||team>3)continue;teams[i]=team;
   String playerPre="m_vecPlayerTeamData."+SHORT[i]+".";
   trackRespawn(i,t,playerPre);
   Number kills=n(resource,playerPre+"m_iKills");
   if(kills!=null){scorePlayers++;if(team==2)radScore+=kills.intValue();else direScore+=kills.intValue();}
   int m=visibility(e);
   if((m&5)==5||(m&10)==10){
    Object[] known=a(t,n(e,"m_iCurrentLevel"),inventory(e),neutralEquipment(e));
    if((m&5)==5){seenR[i]=t;lastSeen[i][0]=known;}
    if((m&10)==10){seenD[i]=t;lastSeen[i][1]=known;}
   }
   if(m!=previousMask[i])update=true;previousMask[i]=m;
  }
  if(battle!=null)battle.tick(t,pickup,synthetic);
  // Accumulate changes during a pause, then sample the complete live packet.
  if(creeps!=null&&(!paused||!active))creeps.tick((int)Math.round(estimatedClock*1000));
  if(!active)readPermanentBuffs();
  if(scorePlayers==10 && (radScore!=previousRadScore || direScore!=previousDireScore)){
   scoreEvents.add(a(t,Math.round(estimatedClock*1000)/1000d,radScore,direScore));
   previousRadScore=radScore;previousDireScore=direScore;
   update=true;
  }
  if(!update)return;
  List<Object> rows=new ArrayList<>(10);
  for(int i=0;i<10;i++){
   Entity e=heroes[i]; int team=integer(teams[i],0);if(e==null||team<2||team>3){
    trackUltimate(i,t,null);
    rows.add(null);continue;
   }
   String pre="m_vecPlayerTeamData."+SHORT[i]+".";Entity data=td(team);
   String teamPre="m_vecDataTeam."+SHORT[groupOffset[team]++] +".";
   Object[] inventory=inventory(e), neutral=neutralEquipment(e);
   Number net=n(data,teamPre+"m_iNetWorth"),xp=n(data,teamPre+"m_iTotalEarnedXP"), lh=n(data,teamPre+"m_iLastHitCount"),dn=n(data,teamPre+"m_iDenyCount");
   Number earnedXp=xp;
   if(xp==null)xp=n(e,"m_iCurrentXP");
   Number k=n(resource,pre+"m_iKills"),d=n(resource,pre+"m_iDeaths"),as=n(resource,pre+"m_iAssists"),lvl=n(e,"m_iCurrentLevel");
   rows.add(a(coord(e,"X"),coord(e,"Y"),n(e,"m_iHealth"),n(e,"m_iMaxHealth"),n(e,"m_flMana"),n(e,"m_flMaxMana"),lvl,previousMask[i],inventory,abilities(e,i,t),net,xp,k,d,as,lh,dn,a(seenR[i],seenD[i]),a((previousMask[i]&5)==4?lastSeen[i][0]:null,(previousMask[i]&10)==8?lastSeen[i][1]:null),neutral,teleport(e),itemCooldowns(e)));
   Number gold=n(data,teamPre+"m_iTotalEarnedGold");
   summary[i]=a(lvl,k,d,as,net,lh,dn,gold,earnedXp,n(data,teamPre+"m_flHeroDamage"),n(data,teamPre+"m_flTowerDamage"),n(data,teamPre+"m_fHealing"),inventory,neutral);
   if(!active)finalTeamStats(i,e,data,teamPre);
  }
  if(towerSpec.isEmpty()&&!towers.isEmpty())for(Entity e:towers)towerSpec.add(a(e.getIndex(),coord(e,"X"),coord(e,"Y"),n(e,"m_iTeamNum"),entityKey(e,"unit")));
  if(fountainSpec.isEmpty()&&!fountains.isEmpty())for(Entity e:fountains)if(coord(e,"X")!=null)fountainSpec.add(a(e.getIndex(),coord(e,"X"),coord(e,"Y"),n(e,"m_iTeamNum"),entityKey(e,"unit")));
  List<Object> ts=new ArrayList<>();
  for(Entity e:towers){Number hp=n(e,"m_iHealth");if(hp==null)continue;
   ts.add(a(e.getIndex(),coord(e,"X"),coord(e,"Y"),n(e,"m_iTeamNum"),hp,n(e,"m_iMaxHealth"),visibility(e)));
  }
  if(frameCount++>0)framesOut.write(',');
  double clock=Math.round(estimatedClock*1000)/1000d;
  json(frameDelta==null?a(t,clock,rows,ts):frameDelta.frame(t,clock,rows,ts),framesOut);
 }
 // In Source 2 this field is an index into CombatLogNames, not a numeric
 // catalog ability ID. It identifies the ability on this exact application.
 private String modifierAbility(CombatLogEntry entry){
  if(!entry.hasModifierAbility())return null;
  return combatAbility(entry.getModifierAbility());
 }
 private String combatAbility(int id){
  var names=tables.forName("CombatLogNames");
  if(names==null||id<0||!names.hasIndex(id))return null;
  String value=safe(names.getNameByIndex(id));
  if(value==null||!value.contains("_")||value.startsWith("modifier_")||value.startsWith("npc_"))return null;
  return value;
 }
 @UsesStringTable("CombatLogNames")
 @OnCombatLogEntry public void combat(Context ctx,CombatLogEntry e)throws IOException{
  if(!e.hasTimestamp()||!Float.isFinite(e.getTimestamp())||!e.hasType())return;
  String type=e.getType().name().replace("DOTA_COMBATLOG_","").toLowerCase(Locale.ROOT);
  String attacking=keyCombat(e.hasAttackerName()?e.getAttackerName():null),target=keyCombat(e.hasTargetName()?e.getTargetName():null), effect=safe(e.hasInflictorName()?e.getInflictorName():null);
  boolean ht=e.isTargetHero()&&!e.isTargetIllusion(),ha=e.isAttackerHero()&&!e.isAttackerIllusion();
  if(battle!=null)battle.combat(ctx.getTick(),e,type,attacking,target,effect,ha,ht);
  if(type.equals("death")&&target!=null){
   boolean roshan=target.equals("npc_dota_roshan");
   if(roshan||BARRACKS.matcher(target).matches()){
    int team=e.getAttackerTeam();
    objective(a(ctx.getTick(),e.getTimestamp(),roshan?"roshan":"barracks",
      ha?attacking:null,roshan?(team==2||team==3?team:0):target));
    return;
   }
  }
  // PURCHASE carries the buyer on target_name. Neither hero flag is set.
  // Its value is an item name index, not the amount paid, even for combines.
  if(type.equals("purchase")){
   String k=e.hasValue()?safe(e.getValueName()):null;
   if(target!=null&&k!=null&&k.startsWith("item_")&&k.length()>5){
    if(purchases.size()>=20000)throw new SizeLimit();
    purchases.add(a(ctx.getTick(),e.getTimestamp(),target,k.substring(5)));
   }
   return;
  }
  // Separate report-only hits to keep event IDs, visibility and the playback
  // feed unchanged. The owner may differ from the attacker's actual unit.
  Integer category=e.hasDamageCategory()?e.getDamageCategory():null;
  if(type.equals("damage")&&ht&&!ha){
   if(e.hasValue()&&e.getValue()>0){
    if(extraDamage.size()>=100000)throw new SizeLimit();
    String raw=e.hasDamageSourceName()?e.getDamageSourceName():null;
    String owner=raw!=null&&raw.startsWith("npc_dota_hero_")?keyCombat(raw):null;
    extraDamage.add(a(ctx.getTick(),e.getTimestamp(),owner,target,effect,e.getValue(),attacking,e.isAttackerIllusion(),category));
   }
   return;
  }
  boolean mod=type.startsWith("modifier_");
  if (type.equals("death")&&(e.isTargetBuilding()||target!=null&&target.contains("_tower")))type="tower";
  if(!(type.equals("death")&&ht || type.equals("tower")&&target!=null&&target.contains("_tower") || type.equals("damage")&&(ha&&ht) || (type.equals("ability")||type.equals("item"))&&ha || mod&&ht))return;
  if(mod && (e.hasHiddenModifier()&&e.getHiddenModifier()||e.hasModifierHidden()&&e.isModifierHidden()))return;
  Object val=type.equals("modifier_stack_event")&&e.hasStackCount()?Integer.valueOf(e.getStackCount()):e.hasValue()?Integer.valueOf(e.getValue()):null;
  Object dur=e.hasModifierDuration()&&mod?e.getModifierDuration():null;
  Object buff=effect==null?null:BUFF.contains(effect)?Boolean.TRUE:DEBUFF.contains(effect)?Boolean.FALSE:null;
  String knownSkill=mod?modifierAbility(e):null;
  if(knownSkill==null&&mod&&effect!=null)knownSkill=EFFECT_ICONS.get(effect);
  int vis=(e.hasVisibleRadiant()?4+(e.isVisibleRadiant()?1:0):0)+(e.hasVisibleDire()?8+(e.isVisibleDire()?2:0):0);
  if(events.size()>=250000)throw new SizeLimit();
  Object[] row=a(ctx.getTick(),e.getTimestamp(),type,attacking,target,effect,val,dur,buff,knownSkill,vis,e.hasInflictorIsStolenAbility()?e.isInflictorIsStolenAbility():null);
  if(type.equals("damage")){
   row=Arrays.copyOf(row,13);
   row[12]=category;
  }else if(mod && battle!=null){
   int flags=(e.isModifierPurged()?1:0)|(e.isRootModifier()?2:0)|(e.isSilenceModifier()?4:0)
       |(e.isAuraModifier()?8:0)|(e.isMotionControllerModifier()?16:0);
   if(flags!=0){
    row=Arrays.copyOf(row,flags%2==0?13:14);
    row[12]=flags;
    if((flags&1)!=0 && e.hasModifierPurgeAbility())row[13]=combatAbility(e.getModifierPurgeAbility());
   }
  }
  events.add(row);
 }
 static String keyCombat(String n){n=safe(n);return n!=null&&n.startsWith("npc_dota_hero_")?n.substring(14):n;}
 static void json(Object obj,Writer out)throws IOException{
  if(obj==null){out.write("null");return;}
  if(obj instanceof Number){ if(obj instanceof Double&&!Double.isFinite((Double)obj)||obj instanceof Float&&!Float.isFinite((Float)obj))out.write("null");else out.write(obj.toString());return;}
  if(obj instanceof Boolean){out.write(obj.toString());return;}
  if(obj instanceof String s){out.write('"');for(int i=0;i<s.length();i++){char c=s.charAt(i);if(c=='"'||c=='\\')out.write('\\');if(c<32){out.write(String.format("\\u%04x",(int)c));}else out.write(c);}out.write('"');return;}
  if(obj instanceof Object[]) {json(Arrays.asList((Object[])obj),out);return;}
  if(obj instanceof Collection<?>){out.write('[');boolean comma=false;for(Object val:(Collection<?>)obj){if(comma)out.write(',');comma=true;json(val,out);}out.write(']');return;}
  if(obj instanceof Map<?,?>){out.write('{');boolean comma=false;for(var ent:((Map<?,?>)obj).entrySet()){if(comma)out.write(',');comma=true;json(ent.getKey().toString(),out);out.write(':');json(ent.getValue(),out);}out.write('}');return;}
  throw new IllegalArgumentException(obj.getClass().getName());
 }
 static String playerName(String raw){
  String s=NAME_CONTROLS.matcher(raw).replaceAll("").trim();
  if(s.isEmpty())return null;
  if(s.length()<=128)return s;
  return s.substring(0,Character.isHighSurrogate(s.charAt(127))?127:128);
 }
 // The file trailer and player-resource entities have independent ordering.
 // Require a unique team+hero match on both sides. Never export bot IDs.
 void matchPlayers(CDotaGameInfo info){
  int[] matches=new int[heroNames.length];
  Set<Long> seen=new HashSet<>(), duplicate=new HashSet<>();
  for(var player:info.getPlayerInfoList()){
   long account=player.getSteamid();
   if(!seen.add(account))duplicate.add(account);
   int side=player.getGameTeam();
   String hero=keyCombat(player.getHeroName());
   if(hero==null||(side!=2&&side!=3))continue;
   int slot=-1;
   for(int i=0;i<heroNames.length;i++){
    if(side!=integer(teams[i],0)||!hero.equals(heroNames[i]))continue;
    if(slot>=0){slot=-1;break;}
    slot=i;
   }
   if(slot<0)continue;
   matches[slot]++;
   playerNames[slot]=matches[slot]==1?playerName(player.getPlayerName()):null;
   // Public, individual desktop SteamID64, excluding zero and anonymous account IDs.
   long id32=account-76561197960265728L;
   if(!player.getIsFakeClient()&&id32>0&&id32<0xffffffffL)steamIds[slot]=Long.toString(account);
  }
  for(int i=0;i<steamIds.length;i++)
   if(matches[i]!=1||steamIds[i]!=null&&duplicate.contains(Long.parseLong(steamIds[i])))steamIds[i]=null;
 }
 private static String teamTag(String tag){
  String s=tag.trim();
  return s.matches("[\\p{L}\\p{M}\\p{N} ._+()!#@/·:\\-]{1,32}")?s:null;
 }
 private Object[] kda(){
  Object[] out=new Object[summary.length];
  for(int i=0;i<out.length;i++){
   if(!(summary[i] instanceof Object[] stats))continue;
   if(integer(stats[1],-1)>=0&&integer(stats[2],-1)>=0&&integer(stats[3],-1)>=0)
    out[i]=a(stats[1],stats[2],stats[3]);
  }
  return out;
 }
 private Integer uniqueSlot(Object hero){
  if(hero==null)return null;
  Integer slot=null;
  for(int i=0;i<heroNames.length;i++)if(hero.equals(heroNames[i])){
   if(slot!=null)return null;
   slot=i;
  }
  return slot;
 }
 private boolean normalizeReportRow(Object[] row){
  double t=((Number)row[1]).doubleValue()-startTime;
  row[1]=Math.round(t*1000)/1000d;
  row[2]=uniqueSlot(row[2]);
  return t<=endTime-startTime;
 }
 private void prepareReport(){
  objectives.removeIf(row->{
   if("aegis".equals(row[2]))return false; // already on the elapsed-time clock
   double t=((Number)row[1]).doubleValue()-startTime;
   if(t<0||t>endTime-startTime)return true;
   row[1]=Math.round(t*1000)/1000d;
   Integer actor=uniqueSlot(row[3]);
   row[3]=actor==null?-1:actor;
   return false;
  });
  objectives.sort(Comparator.comparingDouble(row->(Double)row[1]));
  purchases.removeIf(row->!normalizeReportRow(row)||row[2]==null);
  extraDamage.removeIf(row->{
   row[3]=uniqueSlot(row[3]);
   return row[3]==null||!normalizeReportRow(row);
  });
  extraDamage.sort(Comparator.comparingInt(row->(Integer)row[0]));
  // Pregame ability changes occurred before we knew the match's start tick.
  for(Object[] row:skillUpgrades)if(row[1]==null)
    row[1]=Math.round(((Integer)row[0]-startTick)*tickMs)/1000d;
 }
 void finish(File name,File frames,long outputLimit,String mapBuild,CDotaGameInfo info)throws IOException{
  if(frameCount<2||startTick<0||endTick<0||!Double.isFinite(endTime)||!Double.isFinite(startTime)||events.isEmpty()||Arrays.stream(heroNames).anyMatch(Objects::isNull))throw new IOException("Missing complete match clock, events or heroes");
  List<Object> output=new ArrayList<>();
  double duration=endTime-startTime;
  for(Object event:events){
   Object[] e=(Object[])event;
   double gameTime=((Number)e[1]).doubleValue()-startTime;
   // A hit at the horn can precede the first tick callback. Classify by
   // the final clock to keep exactly-zero hits in the existing event stream.
   if(gameTime<0&&"damage".equals(e[2])&&integer(e[6],0)>0){
    extraDamage.add(a(e[0],e[1],e[3],e[4],e[5],e[6],e[3],false,e[12]));
   }
   if(gameTime<0&&!((String)e[2]).startsWith("modifier_")||gameTime< -90||gameTime>duration+.1)continue;
   e[1]=Math.round(gameTime*1000)/1000d;output.add(e);
  }
  prepareReport();
  Integer[] scores={0,0};for(int i=0;i<10;i++)if(summary[i]!=null&&teams[i] instanceof Number){int j=integer(teams[i],2)-2;scores[j]+=integer(((Object[])summary[i])[1],0);}
  Map<String,Object> res=new LinkedHashMap<>();res.put("schema",1);res.put("id",id);res.put("duration",Math.round(duration*1000)/1000d);res.put("startTick",startTick);res.put("endTick",endTick);res.put("frameStep",0.5);res.put("tickMs",tickMs);res.put("gameMode",gameMode);res.put("winner",winner);res.put("heroNames",heroNames);res.put("teams",teams);res.put("scores",scores);res.put("scoreEvents",scoreEvents);res.put("respawnEvents",respawnEvents);res.put("summary",summary);
  if(battle!=null)res.put("battle",battle.finish(output));
  if(creeps!=null)res.put("creeps",creeps.finish((int)Math.round(duration*1000)));
  if(frameDelta!=null)res.put("frameDeltas",1);
  matchPlayers(info);
  res.put("steamIds",steamIds);res.put("kda",kda());
  res.put("playerNames",playerNames);res.put("permanentBuffs",permanentBuffs);res.put("objectives",objectives);
  if(hasSupportedMap(mapBuild)){
   res.put("aghanimUpgrades",aghanimUpgrades);
   res.put("aghChanges",aghChanges);
   res.put("ultChanges",ultChanges);
  }
  res.put("purchases",purchases);res.put("extraDamage",extraDamage);
  res.put("skillUpgrades",skillUpgrades);res.put("support",support);
  if(validKillMatrix())res.put("killsByOpponent",opponentKills);
  res.put("teamTags",a(teamTag(info.getRadiantTeamTag()),teamTag(info.getDireTeamTag())));
  res.put("leagueId",info.getLeagueid()>0?info.getLeagueid():null);
  if(mapBuild!=null)res.put("mapBuild",mapBuild);
  res.put("towers",towerSpec);res.put("fountains",fountainSpec);res.put("pauses",pauses);res.put("itemKeys",itemKeys);res.put("skillKeys",skillKeys);try(OutputStream raw=new FileOutputStream(name);
      OutputStream bounded=new BoundedOutputStream(raw,outputLimit);
      Writer w=new BufferedWriter(new OutputStreamWriter(bounded,StandardCharsets.UTF_8),64*1024);
      Reader reader=new BufferedReader(new InputStreamReader(new FileInputStream(frames),StandardCharsets.UTF_8),64*1024)){
    w.write('{');
    boolean comma=false;
    for(var entry:res.entrySet()){
     if(comma)w.write(',');comma=true;
     json(entry.getKey(),w);w.write(':');json(entry.getValue(),w);
    }
    w.write(",\"frames\":[");
    char[] b=new char[65536];long done=0;
    for(int n;(n=reader.read(b))!=-1;){w.write(b,0,n);done+=n;progress.update("write",done,frames.length());}
    w.write("],\"events\":[");
    comma=false;int eventCount=0;
    for(Object e:output){if(comma)w.write(',');comma=true;json(e,w);if((++eventCount&255)==0)progress.update("write",done,frames.length());}
    w.write("]}");
  }
  System.out.printf("id=%s duration=%.3f ticks=%d..%d tickMs=%.4f winner=%d scores=%s frames=%d events=%d pauses=%s heroNames=%s towers=%d items=%d skills=%d%n",id,duration,startTick,endTick,tickMs,winner,Arrays.toString(scores),frameCount,output.size(),pauses.size(),Arrays.toString(heroNames),towerSpec.size(),itemKeys.size(),skillKeys.size());
 }
 static class SizeLimit extends IOException {
  SizeLimit(){super("Normalized replay exceeds configured limit");}
 }
 static final class BoundedOutputStream extends FilterOutputStream {
  long left;
  BoundedOutputStream(OutputStream out,long cap){super(out);left=cap;}
  @Override public void write(int v)throws IOException{if(left--<=0)throw new SizeLimit();out.write(v);}
  @Override public void write(byte[] b,int off,int n)throws IOException{if(n>left)throw new SizeLimit();left-=n;out.write(b,off,n);}
 }
 interface SourceFactory {Source open()throws IOException;}
 static void export(SourceFactory source,File output,long outputLimit,Progress progress)throws IOException {
  final String mapBuild;
  try(Source header=source.open()){mapBuild=readMapBuild(header);}
  final var fileInfo=readInfo(source);
  final var info=fileInfo.getGameInfo().getDota();
  if(!info.hasMatchId()||info.getMatchId()==0)throw new IOException("Replay has no Dota match ID");
  File frameFile=File.createTempFile("dota-frames-", ".tmp", output.getAbsoluteFile().getParentFile());
  try{
   ReplayExport parser;
   try(Writer frameOut=new BufferedWriter(new OutputStreamWriter(new BoundedOutputStream(new FileOutputStream(frameFile),outputLimit),StandardCharsets.UTF_8),64*1024);
       Source replay=source.open()){
    parser=new ReplayExport(Long.toUnsignedString(info.getMatchId()),info.getGameWinner(),info.getGameMode(),frameOut,progress,0);
    // On-device imports use the compact transport even for short matches.
    // Keep the desktop fixture readable by existing analysis tools.
    if(outputLimit!=Long.MAX_VALUE||fileInfo.getPlaybackTime()>54*60||Boolean.getBoolean("replay.compact"))
     parser.frameDelta=new FrameDelta();
    if(hasSupportedMap(mapBuild)){
     parser.battle=new BattleExport(parser,mapBuild);
     parser.creeps=new BattleCreeps();
     new SimpleRunner(replay).runWith(parser,parser.battle,parser.creeps);
    }else new SimpleRunner(replay).runWith(parser);
   }
   progress.update("write",0,frameFile.length());
   parser.finish(output,frameFile,outputLimit,mapBuild,info);
   progress.update("write",frameFile.length(),frameFile.length());
  }finally{frameFile.delete();}
 }
 static String readMapBuild(Source source)throws IOException{
  return mapBuildFromDirectory(Clarity.headerForSource(source).getGameDirectory());
 }
 static String mapBuildFromDirectory(String directory){
  if(directory==null)return null;
  var match=MAP_BUILD.matcher(directory.replace((char)92,'/'));
  return match.matches()?match.group(1):null;
 }
 static boolean hasSupportedMap(String build){
  return build!=null&&build.matches("dota_v705[3-7]");
 }
 private static skadistats.clarity.wire.shared.demo.proto.Demo.CDemoFileInfo readInfo(SourceFactory source)throws IOException{
  try(Source s=source.open()){return Clarity.infoForSource(s);}
 }
 public static void main(String[] args)throws Exception{
  if(args.length!=2)throw new IllegalArgumentException("Usage: ReplayExport file.dem replay.json");
  export(()->new MappedFileSource(args[0]),new File(args[1]),Long.MAX_VALUE,(stage,done,total)->{});
 }
}
