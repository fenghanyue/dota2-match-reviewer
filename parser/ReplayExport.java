package io.github.fenghanyue.dotareplay;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.Pattern;
import skadistats.clarity.Clarity;
import skadistats.clarity.event.Insert;
import skadistats.clarity.io.Util;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.gameevents.OnCombatLogEntry;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.processor.stringtables.*;
import skadistats.clarity.source.Source;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.wire.shared.demo.proto.Demo.CGameInfo.CDotaGameInfo;

@UsesEntities @UsesStringTable("EntityNames")
public class ReplayExport {
 @Insert private Entities entities;
 @Insert private StringTables tables;
 Entity resource,radiant,dire,rules;
 final String[] heroNames=new String[10];
 final Object[] teams=new Object[10], summary=new Object[10];
 final int[] previousMask=new int[10], seenR=new int[10], seenD=new int[10];
 final Entity[] heroes=new Entity[10];
 final Object[][] lastSeen=new Object[10][2];
 final List<Entity> towers=new ArrayList<>(), fountains=new ArrayList<>();
 final List<Object> events=new ArrayList<>(), towerSpec=new ArrayList<>(), fountainSpec=new ArrayList<>();
 final List<Object> pauses=new ArrayList<>(), scoreEvents=new ArrayList<>();
 int previousRadScore=-1,previousDireScore=-1;
 final Set<String> itemKeys=new TreeSet<>(), skillKeys=new TreeSet<>();
 final Writer framesOut;
 final Progress progress;
 final long parseBytes;
 interface Progress {void update(String stage,long completed,long total)throws IOException;}
 final String id;
 final int winner,gameMode;
 int startTick=-1,endTick=-1,previousTick,frameCount,pausedTicks,pauseStart=-1;
 double tickMs=1000d/30, startTime=Double.NaN,endTime=Double.NaN, estimatedClock;
 boolean active;
 static final Pattern MAP_BUILD=Pattern.compile("(?:.*/)?(dota_v[0-9]{1,8})/dota/?");
 static final Pattern SAFE_NAME=Pattern.compile("[a-zA-Z0-9_]+");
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
 List<Object> abilities(Entity e){
  List<Object> result=new ArrayList<>();
  for(int j=0;j<24;j++){
    Entity a=reference(e,"m_vecAbilities."+SHORT[j]); String key=entityKey(a,"ability");
    if(key==null||key.startsWith("special_bonus")||key.startsWith("generic_hidden")||Boolean.TRUE.equals(p(a,"m_bHidden")))continue;
    if(!key.startsWith("ability_")&&!key.equals("attribute_bonus")){
      skillKeys.add(key);result.add(a(key,n(a,"m_iLevel"),n(a,"m_fCooldown")));
    }
  }
  return result;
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
 @OnTickEnd public void tick(Context ctx,boolean synthetic)throws IOException{
  int t=ctx.getTick();
  if(t>500000)throw new SizeLimit();
  if((t&1023)==0)progress.update("parse",0,parseBytes); if(t<0||resource==null||rules==null)return;
  Number gt0=n(rules,"m_pGameRules.m_flGameStartTime"),gt1=n(rules,"m_pGameRules.m_flGameEndTime");
  if(gt0==null||gt0.doubleValue()<=0)return;
  if(ctx.getMillisPerTick()>20&&ctx.getMillisPerTick()<60)tickMs=ctx.getMillisPerTick();
  if(startTick<0){startTick=t;startTime=gt0.doubleValue();previousTick=t;active=true;}
  if(!active)return;
  boolean paused=Boolean.TRUE.equals(p(rules,"m_pGameRules.m_bGamePaused"));
  if(paused){pausedTicks+=Math.max(0,t-previousTick);if(pauseStart<0)pauseStart=t;}
  else if(pauseStart>=0){pauses.add(a(pauseStart,t));pauseStart=-1;}
  previousTick=t;
  estimatedClock=Math.max(0,(t-startTick-pausedTicks)*tickMs/1000);
  if(gt1!=null&&gt1.doubleValue()>startTime){endTick=t;endTime=gt1.doubleValue();active=false;estimatedClock=endTime-startTime;}
  boolean update=frameCount==0||!active||t%15==0;
  int radScore=0,direScore=0,scorePlayers=0;
  int[] groupOffset=new int[4];
  for(int i=0;i<10;i++){
   Entity e=reference(resource,"m_vecPlayerTeamData."+SHORT[i]+".m_hSelectedHero");
   heroes[i]=e;if(e==null)continue;
   if(heroNames[i]==null)heroNames[i]=entityKey(e,"hero");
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
  if(scorePlayers==10 && (radScore!=previousRadScore || direScore!=previousDireScore)){
   scoreEvents.add(a(t,Math.round(estimatedClock*1000)/1000d,radScore,direScore));
   previousRadScore=radScore;previousDireScore=direScore;
   update=true;
  }
  if(!update)return;
  List<Object> rows=new ArrayList<>(10);
  for(int i=0;i<10;i++){
   Entity e=heroes[i]; int team=integer(teams[i],0);if(e==null||team<2||team>3){rows.add(null);continue;}
   String pre="m_vecPlayerTeamData."+SHORT[i]+".";Entity data=td(team);
   String teamPre="m_vecDataTeam."+SHORT[groupOffset[team]++] +".";
   Object[] inventory=inventory(e), neutral=neutralEquipment(e);
   Number net=n(data,teamPre+"m_iNetWorth"),xp=n(data,teamPre+"m_iTotalEarnedXP"), lh=n(data,teamPre+"m_iLastHitCount"),dn=n(data,teamPre+"m_iDenyCount");
   if(xp==null)xp=n(e,"m_iCurrentXP");
   Number k=n(resource,pre+"m_iKills"),d=n(resource,pre+"m_iDeaths"),as=n(resource,pre+"m_iAssists"),lvl=n(e,"m_iCurrentLevel");
   rows.add(a(coord(e,"X"),coord(e,"Y"),n(e,"m_iHealth"),n(e,"m_iMaxHealth"),n(e,"m_flMana"),n(e,"m_flMaxMana"),lvl,previousMask[i],inventory,abilities(e),net,xp,k,d,as,lh,dn,a(seenR[i],seenD[i]),a((previousMask[i]&5)==4?lastSeen[i][0]:null,(previousMask[i]&10)==8?lastSeen[i][1]:null),neutral,teleport(e),itemCooldowns(e)));
   Number gold=n(data,teamPre+"m_iTotalEarnedGold");
   summary[i]=a(lvl,k,d,as,net,lh,dn,gold,xp,n(data,teamPre+"m_flHeroDamage"),n(data,teamPre+"m_flTowerDamage"),n(data,teamPre+"m_fHealing"),inventory,neutral);
  }
  if(towerSpec.isEmpty()&&!towers.isEmpty())for(Entity e:towers)towerSpec.add(a(e.getIndex(),coord(e,"X"),coord(e,"Y"),n(e,"m_iTeamNum"),entityKey(e,"unit")));
  if(fountainSpec.isEmpty()&&!fountains.isEmpty())for(Entity e:fountains)if(coord(e,"X")!=null)fountainSpec.add(a(e.getIndex(),coord(e,"X"),coord(e,"Y"),n(e,"m_iTeamNum"),entityKey(e,"unit")));
  List<Object> ts=new ArrayList<>();
  for(Entity e:towers){Number hp=n(e,"m_iHealth");if(hp==null)continue;
   ts.add(a(e.getIndex(),coord(e,"X"),coord(e,"Y"),n(e,"m_iTeamNum"),hp,n(e,"m_iMaxHealth"),visibility(e)));
  }
  if(frameCount++>0)framesOut.write(',');
  json(a(t,Math.round(estimatedClock*1000)/1000d,rows,ts),framesOut);
 }
 // In Source 2 this field is an index into CombatLogNames, not a numeric
 // catalog ability ID. It identifies the ability on this exact application.
 private String modifierAbility(CombatLogEntry entry){
  if(!entry.hasModifierAbility())return null;
  var names=tables.forName("CombatLogNames");
  int id=entry.getModifierAbility();
  if(names==null||id<0||!names.hasIndex(id))return null;
  String value=safe(names.getNameByIndex(id));
  if(value==null||!value.contains("_")||value.startsWith("modifier_")||value.startsWith("npc_"))return null;
  return value;
 }
 @UsesStringTable("CombatLogNames")
 @OnCombatLogEntry public void combat(Context ctx,CombatLogEntry e)throws IOException{
  if(!e.hasTimestamp()||!e.hasType())return;
  String type=e.getType().name().replace("DOTA_COMBATLOG_","").toLowerCase(Locale.ROOT);
  String attacking=keyCombat(e.hasAttackerName()?e.getAttackerName():null),target=keyCombat(e.hasTargetName()?e.getTargetName():null), effect=safe(e.hasInflictorName()?e.getInflictorName():null);
  boolean ht=e.isTargetHero()&&!e.isTargetIllusion(),ha=e.isAttackerHero()&&!e.isAttackerIllusion();
  boolean mod=type.startsWith("modifier_");
  if (type.equals("death")&&(e.isTargetBuilding()||target!=null&&target.contains("_tower")))type="tower";
  if(!(type.equals("death")&&ht || type.equals("tower")&&target!=null&&target.contains("_tower") || type.equals("damage")&&(ha&&ht) || (type.equals("ability")||type.equals("item")||type.equals("purchase"))&&ha || mod&&ht))return;
  if(mod && (e.hasHiddenModifier()&&e.getHiddenModifier()||e.hasModifierHidden()&&e.isModifierHidden()))return;
  Object val=type.equals("modifier_stack_event")&&e.hasStackCount()?Integer.valueOf(e.getStackCount()):e.hasValue()?Integer.valueOf(e.getValue()):null;
  Object dur=e.hasModifierDuration()&&mod?e.getModifierDuration():null;
  Object buff=effect==null?null:BUFF.contains(effect)?Boolean.TRUE:DEBUFF.contains(effect)?Boolean.FALSE:null;
  String knownSkill=mod?modifierAbility(e):null;
  if(knownSkill==null&&mod&&effect!=null)knownSkill=EFFECT_ICONS.get(effect);
  if(type.equals("purchase")&&e.hasValue())effect=safe(e.getValueName());
  int vis=(e.hasVisibleRadiant()?4+(e.isVisibleRadiant()?1:0):0)+(e.hasVisibleDire()?8+(e.isVisibleDire()?2:0):0);
  if(events.size()>=250000)throw new SizeLimit();
  events.add(a(ctx.getTick(),e.getTimestamp(),type,attacking,target,effect,val,dur,buff,knownSkill,vis,e.hasInflictorIsStolenAbility()?e.isInflictorIsStolenAbility():null));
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
 // The file trailer and player-resource entities have independent ordering.
 // Require a unique match on both sides, and never export names or bot IDs.
 private String[] accountIds(CDotaGameInfo info){
  String[] result=new String[heroNames.length];
  int[] matches=new int[result.length];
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
   // Public, individual desktop SteamID64, excluding zero and anonymous account IDs.
   long id32=account-76561197960265728L;
   if(!player.getIsFakeClient()&&id32>0&&id32<0xffffffffL)result[slot]=Long.toString(account);
  }
  for(int i=0;i<result.length;i++)
   if(matches[i]!=1||result[i]!=null&&duplicate.contains(Long.parseLong(result[i])))result[i]=null;
  return result;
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
 void finish(File name,File frames,long outputLimit,String mapBuild,CDotaGameInfo info)throws IOException{
  if(frameCount<2||startTick<0||endTick<0||!Double.isFinite(endTime)||!Double.isFinite(startTime)||events.isEmpty()||Arrays.stream(heroNames).anyMatch(Objects::isNull))throw new IOException("Missing complete match clock, events or heroes");
  List<Object> output=new ArrayList<>();
  double duration=endTime-startTime;
  for(Object event:events){
   Object[] e=(Object[])event;
   double gameTime=((Number)e[1]).doubleValue()-startTime;
   if(gameTime<0&&!((String)e[2]).startsWith("modifier_")||gameTime< -90||gameTime>duration+.1)continue;
   e[1]=Math.round(gameTime*1000)/1000d;output.add(e);
  }
  Integer[] scores={0,0};for(int i=0;i<10;i++)if(summary[i]!=null&&teams[i] instanceof Number){int j=integer(teams[i],2)-2;scores[j]+=integer(((Object[])summary[i])[1],0);}
  Map<String,Object> res=new LinkedHashMap<>();res.put("schema",1);res.put("id",id);res.put("duration",Math.round(duration*1000)/1000d);res.put("startTick",startTick);res.put("endTick",endTick);res.put("frameStep",0.5);res.put("tickMs",tickMs);res.put("gameMode",gameMode);res.put("winner",winner);res.put("heroNames",heroNames);res.put("teams",teams);res.put("scores",scores);res.put("scoreEvents",scoreEvents);res.put("respawnEvents",respawnEvents);res.put("summary",summary);
  res.put("steamIds",accountIds(info));res.put("kda",kda());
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
  final var info=readInfo(source).getGameInfo().getDota();
  if(!info.hasMatchId()||info.getMatchId()==0)throw new IOException("Replay has no Dota match ID");
  File frameFile=File.createTempFile("dota-frames-", ".tmp", output.getAbsoluteFile().getParentFile());
  try{
   ReplayExport parser;
   try(Writer frameOut=new BufferedWriter(new OutputStreamWriter(new BoundedOutputStream(new FileOutputStream(frameFile),outputLimit),StandardCharsets.UTF_8),64*1024);
       Source replay=source.open()){
    parser=new ReplayExport(Long.toUnsignedString(info.getMatchId()),info.getGameWinner(),info.getGameMode(),frameOut,progress,0);
    new SimpleRunner(replay).runWith(parser);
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
  return "dota_v7053".equals(build)||"dota_v7054".equals(build);
 }
 private static skadistats.clarity.wire.shared.demo.proto.Demo.CDemoFileInfo readInfo(SourceFactory source)throws IOException{
  try(Source s=source.open()){return Clarity.infoForSource(s);}
 }
 public static void main(String[] args)throws Exception{
  if(args.length!=2)throw new IllegalArgumentException("Usage: ReplayExport file.dem replay.json");
  export(()->new MappedFileSource(args[0]),new File(args[1]),Long.MAX_VALUE,(stage,done,total)->{});
 }
}
