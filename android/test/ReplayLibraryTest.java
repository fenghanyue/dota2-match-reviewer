package io.github.fenghanyue.dotareplay;

import android.content.SharedPreferences;
import org.json.JSONObject;
import org.json.JSONArray;
import java.io.*;
import java.lang.reflect.Proxy;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.*;

public final class ReplayLibraryTest {
    private static final String A="9165234123",B="9166522313";
    private static final Map<String,Object> preferences=new HashMap<>();

    private static SharedPreferences prefs() {
        return (SharedPreferences)Proxy.newProxyInstance(ReplayLibraryTest.class.getClassLoader(),
            new Class[]{SharedPreferences.class},(self,method,args)->{
            switch(method.getName()){
                case "getString":
                case "getBoolean": return preferences.getOrDefault((String)args[0],args[1]);
                case "edit":
                    Map<String,Object> put=new HashMap<>();
                    Set<String> remove=new HashSet<>();
                    return Proxy.newProxyInstance(ReplayLibraryTest.class.getClassLoader(),
                        new Class[]{SharedPreferences.Editor.class},(editor,action,values)->{
                        switch(action.getName()){
                            case "putString":
                            case "putBoolean": put.put((String)values[0],values[1]);return editor;
                            case "remove": remove.add((String)values[0]);return editor;
                            case "apply":
                                for(String key:remove)preferences.remove(key);
                                preferences.putAll(put);return null;
                            default: throw new AssertionError(action.getName());
                        }
                    });
                default: throw new AssertionError(method.getName());
            }
        });
    }
    private static void check(boolean value,String message){
        if(!value)throw new AssertionError(message);
    }
    private static JSONObject decoded(ReplayLibrary lib)throws Exception{
        return new JSONObject(lib.describe());
    }
    private static JSONObject card(ReplayLibrary lib,String id)throws Exception{
        JSONArray rows=decoded(lib).getJSONArray("matches");
        for(int i=0;i<rows.length();i++){
            JSONObject row=rows.getJSONObject(i);
            if(row.getString("id").equals(id))return row;
        }
        throw new AssertionError("missing "+id);
    }
    private static File fixture(File p,String id,boolean map,int score)throws Exception{
        String value="{\"schema\":1,\"id\":\""+id+"\",\"duration\":128.3,\"heroNames\":[\"bex\"],"+
            "\"winner\":3,\"teams\":[2],\"scores\":[1,"+score+"],\"frames\":[[1,0,[[2,3]]]],\"events\":[],\"summary\":[]"
            +(map?",\"mapBuild\":\"dota_v7053\"":"")+"}";
        Files.write(p.toPath(),value.getBytes(StandardCharsets.UTF_8));
        return p;
    }
    private static String publish(ReplayLibrary lib,File p,boolean parsed,String expected)throws Exception{
        ReplayLibrary.validate(p);
        ReplayLibrary.Entry entry=ReplayLibrary.prepare(p,parsed);
        ReplayLibrary.sync(p);
        try{return lib.publish(p,entry,expected);}finally{p.delete();}
    }
    private static int score(ReplayLibrary lib,String id)throws Exception{
        return card(lib,id).getJSONArray("scores").getInt(1);
    }
    private static File playerFixture(File pending,String fields)throws IOException{
        String value="{\"schema\":1,\"id\":\""+A+"\",\"duration\":125.5,\"heroNames\":[\"axe\",\"invoker\"],"+
            "\"teams\":[2,3],\"scores\":[7,8],\"frames\":[[1,0,[[2,3]]]],\"events\":[],"+
            "\"summary\":[[20,7,8,5,14000],[12,null,7,3]]"+fields+"}";
        Files.writeString(pending.toPath(),value);
        return pending;
    }
    private static void playerMetadata()throws Exception{
        File dir=Files.createTempDirectory("library-players").toFile(),pending=new File(dir,"pending");
        String first=Long.toString(76561197960265728L+1),second=Long.toString(76561197960265728L+2);
        String partial=",\"steamIds\":[\""+first+"\",null]";
        String complete=",\"steamIds\":[\""+first+"\",\""+second+"\"]";
        String tournament=",\"teamTags\":[\"Team.A\",\"天辉-2\"],\"leagueId\":42,\"kda\":[[7,8,5],null]";
        try{
            ReplayLibrary lib=new ReplayLibrary(dir,prefs());
            publish(lib,playerFixture(pending,""),true,null);
            lib.savePosition(A,31);
            JSONObject old=card(lib,A);
            check(old.getJSONArray("steamIds").length()==2&&old.getJSONArray("steamIds").isNull(0),"legacy accounts unknown");
            check(old.getJSONArray("teamTags").isNull(1)&&old.isNull("leagueId"),"legacy tournament unknown");
            check(old.getJSONArray("kda").toString().equals("[[7,8,5],null]"),"derive complete KDA only");
            JSONObject cached=new JSONObject((String)preferences.get("meta:"+A));
            cached.put("nativeRevision",3);
            cached.remove("indexVersion");
            for(String key:List.of("kda","steamIds","teamTags","leagueId"))cached.getJSONObject("card").remove(key);
            preferences.put("meta:"+A,cached.toString());
            lib=new ReplayLibrary(dir,prefs());
            check(card(lib,A).getJSONArray("kda").toString().equals("[[7,8,5],null]"),"reindexed pre-upgrade card");
            check(card(lib,A).getLong("importedAt")==old.getLong("importedAt"),"keep import timestamp");
            publish(lib,playerFixture(pending,partial),false,null);
            check(card(lib,A).getJSONArray("steamIds").isNull(0),"migration keeps native protection");
            publish(lib,playerFixture(pending,partial),true,null);
            check(first.equals(card(lib,A).getJSONArray("steamIds").get(0)),"lossless string account");
            publish(lib,playerFixture(pending,complete+tournament),true,null);
            lib=new ReplayLibrary(dir,prefs());
            JSONObject current=card(lib,A);
            check(second.equals(current.getJSONArray("steamIds").get(1)),"second account added on reparse");
            check(current.getDouble("resume")==31&&current.getInt("leagueId")==42,"preserve position and league");
            check("天辉-2".equals(current.getJSONArray("teamTags").getString(1)),"team tag survives restart");
            publish(lib,playerFixture(pending,partial+tournament),true,A);
            check(second.equals(card(lib,A).getJSONArray("steamIds").get(1)),"cannot lose a known account");
            publish(lib,playerFixture(pending,complete),true,A);
            check(card(lib,A).getInt("leagueId")==42,"cannot lose tournament metadata");
            for(String invalid:List.of(
                ",\"aghanimUpgrades\":null",
                ",\"aghanimUpgrades\":[[null,null]]",
                ",\"aghanimUpgrades\":[null,[\"none\",\"active\"]]",
                ",\"aghanimUpgrades\":[[null,null],[\"none\"]]",
                ",\"aghanimUpgrades\":[[null,null],[null,null,null]]",
                ",\"aghanimUpgrades\":[[null,null],[1,\"active\"]]",
                ",\"aghanimUpgrades\":[[null,null],[\"other\",\"active\"]]",
                ",\"aghanimUpgrades\":[[\"wex\",null],[null,null]]",
                ",\"aghChanges\":[[[1,\"wex\",null]],[]]",
                ",\"aghChanges\":[[],[[1,null,\"bad\"]]]",
                ",\"aghChanges\":[[]]",
                ",\"ultChanges\":[[[1,\"unknown\"]],[]]",
                ",\"ultChanges\":[[[5,\"ready\"],[4,null]],[]]",
                ",\"ultChanges\":[[[5,\"mana\",null]],[]]",
                ",\"playerNames\":[\"solo\"]",
                ",\"playerNames\":[7,null]",
                ",\"playerNames\":[\"a\\nb\",null]",
                ",\"playerNames\":[\"a\\u202eb\",null]",
                ",\"playerNames\":[\"a\\u200bb\",null]",
                ",\"playerNames\":[\"a\\u061cb\",null]",
                ",\"playerNames\":[\"a\\u2028b\",null]",
                ",\"playerNames\":[\"a\\ufeffb\",null]",
                ",\"playerNames\":[\""+ "x".repeat(129)+"\",null]",
                ",\"steamIds\":["+first+",null]",
                ",\"steamIds\":[\""+first+"\",\""+first+"\"]",
                ",\"steamIds\":[\""+first+"\"]",
                ",\"steamIds\":[\"0\",null]",
                ",\"teamTags\":[\"<script>\",null]",
                ",\"teamTags\":[\"A\",\"B\",\"C\"]",
                ",\"leagueId\":-1",
                ",\"kda\":[[0,0,0],null]")){
                try{publish(lib,playerFixture(pending,invalid),true,A);throw new AssertionError("accepted invalid player metadata");}
                catch(IOException expected){}
            }
            String additions=",\"playerNames\":[\"点 & <测试> 🎯\",null],\"permanentBuffs\":[[[\"moon_shard\",1]],[]],"
                    +"\"objectives\":[[75,2.5,\"roshan\",0,2],[80,2.7,\"aegis\",1,\"pickup\"],[90,3,\"roshan\",0,2],"
                    +"[600,20,\"barracks\",0,\"npc_dota_badguys_melee_rax_mid\"]]";
            String detail=complete+tournament+additions+",\"purchases\":[[30,1,0,\"blink\"]],\"skillUpgrades\":[[60,2,1,\"hit\",1]],"
                    +"\"extraDamage\":[[90,3,0,1]],\"support\":[[0,0,0,0,0]],\"killsByOpponent\":[[0,7],[8,0]]";
            publish(lib,playerFixture(pending,detail),true,null);
            lib=new ReplayLibrary(dir,prefs());
            File stored=new File(dir,"replay-library/"+A+".json");
            String original=Files.readString(stored.toPath());
            for(String reduced:List.of(
                detail.replace("[[[\"moon_shard\",1]],[]]","[null,null]"),
                detail.replace("[[[\"moon_shard\",1]],[]]","[[],[[\"moon_shard\",1]]]"),
                detail.replace("moon_shard","aghanims_shard"),
                detail.replace(",[90,3,\"roshan\",0,2]",""),
                detail.replace("[80,2.7,\"aegis\",1,\"pickup\"],",""),
                detail.replace("melee_rax_mid","range_rax_mid"),
                detail.replace("pickup","held"),
                detail.replace("\"roshan\",0,2","\"roshan\",-1,2"))){
                check(!reduced.equals(detail),"changed downgrade fixture");
                publish(lib,playerFixture(pending,reduced),true,A);
                check(original.equals(Files.readString(stored.toPath())),"protect individual effects and objectives");
            }
            publish(lib,playerFixture(pending,detail.replace("[75,2.5,","[75,2.51,")),true,A);
            check(Files.readString(stored.toPath()).contains("[75,2.51,"),"accept time correction");
            publish(lib,playerFixture(pending,complete+tournament),true,A);
            String saved=new JSONObject((String)preferences.get("meta:"+A)).getJSONArray("capabilities").toString();
            check(!card(lib,A).has("playerNames"),"keep player names out of the preference index");
            for(String field:List.of("purchases","skillUpgrades","extraDamage","support","killsByOpponent","name:0","permanentBuffs","objectives"))
                check(saved.contains(field),"reparse must keep "+field);
            check(card(lib,A).getDouble("resume")==31,"keep position after stats upgrade");
            String prefix=detail+",\"aghanimUpgrades\":[[\"active\",\"none\"],";
            String generic=prefix+"[\"active\",null]]";
            publish(lib,playerFixture(pending,generic),true,null);
            check(Files.readString(stored.toPath()).contains(generic),"new upgrade data replaces legacy data");
            String orbs=prefix+"[\"exort\",\"wex\"]]";
            publish(lib,playerFixture(pending,orbs),true,null);
            String precise=Files.readString(stored.toPath());
            check(precise.contains(orbs),"identify each Invoker upgrade separately");
            lib=new ReplayLibrary(dir,prefs());
            for(String reduced:List.of(detail,generic,prefix+"[\"active\",\"wex\"]]",prefix+"[\"exort\",\"active\"]]",
                    prefix+"[null,\"wex\"]]",orbs.replace("\"active\"","\"none\""))){
                publish(lib,playerFixture(pending,reduced),true,A);
                check(precise.equals(Files.readString(stored.toPath())),"keep known upgrades after restart");
            }
            String corrected=prefix+"[\"quas\",\"wex\"]]";
            publish(lib,playerFixture(pending,corrected),true,A);
            check(Files.readString(stored.toPath()).contains(corrected),"allow a more accurate orb assignment");
            check(card(lib,A).getDouble("resume")==31&&!card(lib,A).has("aghanimUpgrades"),"retain resume and compact card");
            String replayTracks=corrected+",\"aghChanges\":[[[0,\"none\",null]],[[2,\"quas\",\"wex\"]]]"
                +",\"ultChanges\":[[[0,null],[30,\"ready\"]],[[2,\"mana\"],[12,\"cooldown\"]]]";
            publish(lib,playerFixture(pending,replayTracks),true,null);
            check(Files.readString(stored.toPath()).contains(replayTracks),"upgrade cached replay with time-based changes");
            lib=new ReplayLibrary(dir,prefs());
            publish(lib,playerFixture(pending,corrected),true,A);
            check(Files.readString(stored.toPath()).contains(replayTracks),"keep timelines when importing old JSON");
            check(card(lib,A).getDouble("resume")==31&&!card(lib,A).has("aghChanges"),"retain resume without indexing full tracks");
            check(new JSONObject((String)preferences.get("meta:"+A)).getInt("nativeRevision")>=5,"native revision upgraded");
            check(lib.delete(A),"cleanup player fixture");
        }finally{
            pending.delete();new File(dir,"replay-library").delete();dir.delete();preferences.clear();
        }
    }
    private static void directoryRetry()throws Exception{
        File dir=Files.createTempDirectory("library-retry").toFile(),folder=new File(dir,"replay-library");
        try{
            check(folder.createNewFile(),"obstruct library directory");
            ReplayLibrary lib=new ReplayLibrary(dir,prefs());
            lib.warm();
            JSONObject failure=decoded(lib);
            check(failure.has("error")&&!failure.has("matches"),"unavailable directory is not an empty library");
            check(folder.delete(),"remove obstruction");
            JSONObject empty=decoded(lib);
            check(!empty.has("error")&&empty.getJSONArray("matches").length()==0&&empty.getLong("totalBytes")==0,
                "retry on the same instance opens an empty library");
        }finally{
            folder.delete();dir.delete();preferences.clear();
        }
    }
    private static void replayEncoding()throws Exception{
        File dir=Files.createTempDirectory("library-encoding").toFile();
        File file=new File(dir,"incoming");
        try{
            ReplayLibrary lib=new ReplayLibrary(dir,prefs());
            String legacy=Files.readString(fixture(file,A,true,4).toPath());
            publish(lib,file,false,null);
            lib.savePosition(A,40);
            String extended=legacy.replace("1,4","1,9").replace("[[2,3]]]]",
                    "[[2,3]],[]],[2,0.1,[[-1,6]],[]],[3,0.2,[0],[]]]");
            String versioned=extended.substring(0,extended.length()-1)+
                ",\"frameDeltas\":1,\"battle\":{\"version\":1,\"names\":[],\"casts\":[],"+
                "\"regions\":[],\"flights\":[],\"channels\":[],\"moves\":[],\"links\":[],\"hits\":[],"+
                "\"globals\":[],\"life\":[[0,1]],\"paths\":[[-1,2,3,100,4,0]]}}";
            String rune="[100,433,0,811,12000,13000,0,1200,15,11,100,[100,12400,13000,15],[],0,100,0,12400,13000,100,-1,0,0,100,0,-1,1,1]";
            String lick=versioned.replace("\"names\":[]","\"names\":[\"largo_catchy_lick\",\"dota_item_rune\"]")
                    .replace("\"casts\":[]","\"casts\":[[100,0,0,-1,15,401,502,811,28,1,0,26,0,12000,13000,26]]")
                    .replace("\"regions\":[]","\"regions\":["+rune+"]");
            Files.writeString(file.toPath(),lick);
            ReplayLibrary.validate(file);
            for(String bad:List.of(lick.replace("dota_item_rune","npc_dota_creep"),
                    lick.replace("-1,1,1]","-1,1,1.5]"),lick.replace("-1,1,1]","-1,1,256]"))){
                Files.writeString(file.toPath(),bad);
                try{ReplayLibrary.validate(file);throw new AssertionError("accepted invalid rune region");}
                catch(IOException expected){}
            }
            String passive=versioned.replace("\"names\":[]","\"names\":[\"sniper_keen_scope\",\"modifier_sniper_keen_scope\"],"+
                    "\"innates\":[[100,400,0,22,33,0,1,77,2]]");
            Files.writeString(file.toPath(),passive);
            ReplayLibrary.validate(file);
            for(int map=7053;map<=7057;map++){
                Files.writeString(file.toPath(),versioned.replace("7053",""+map));
                ReplayLibrary.validate(file);
                ReplayLibrary.Entry entry=ReplayLibrary.prepare(file,false);
                check(entry.capabilities.contains("map:dota_v"+map)&&entry.capabilities.contains("battle:1"),"build and battle capability");
            }
            Files.writeString(file.toPath(),versioned);
            publish(lib,file,false,null);
            check(score(lib,A)==9&&card(lib,A).getDouble("resume")==40,"new battle data upgrades legacy and preserves resume");
            String lane="[321,0,0,2,1001,0,100,200,100,-300,200,-10,80]";
            String mapped=versioned.substring(0,versioned.length()-1)+
                    ",\"creeps\":{\"version\":1,\"tracks\":["+lane+"],\"names\":[\"npc_dota_creep_goodguys_melee\"]}}";
            Files.writeString(file.toPath(),mapped);
            ReplayLibrary.validate(file);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("creeps:1"),"record public unit tracks");
            publish(lib,file,false,null);
            Files.writeString(file.toPath(),versioned);
            publish(lib,file,true,A);
            File stored=new File(dir,"replay-library/"+A+".json");
            check(Files.readString(stored.toPath()).equals(mapped),"keep creep data across downgrade");
            for(String bad:List.of(
                    mapped.replace("\"creeps\":{\"version\":1","\"creeps\":{\"version\":2"),
                    mapped.replace(lane,lane+","+lane),mapped.replace(lane,"[]"),
                    mapped.replace("321,0,0,2","321,1,0,2"),mapped.replace("321,0,0,2","321,0,4,2"),
                    mapped.replace("1001,0,100","128302,0,100"),mapped.replace("1001,0,100","300,0,100"),
                    mapped.replace("-300,200","0,200"),mapped.replace("-300,200","-2147483648,200"),
                    mapped.replace("-300,200","-300,32767"),mapped.replace("-10,80]","-10,0]"),
                    mapped.replace("-10,80]","-10]"),mapped.replace("npc_dota_creep_goodguys_melee","<bad>"))){
                Files.writeString(file.toPath(),bad);
                try{publish(lib,file,true,A);throw new AssertionError("accepted malformed public units");}
                catch(IOException expected){}
            }
            check(Files.readString(stored.toPath()).equals(mapped)&&card(lib,A).getDouble("resume")==40,
                    "failed public unit import preserves existing data and resume");
            String connection="[100,500,0,321,-1,202,203,44,1054,0]";
            String tether=mapped.replace("\"names\":[],\"casts\":[]",
                    "\"names\":[\"wisp_tether\"],\"casts\":[[100,0,0,-1,15,66,77,321,44,1,0,6,0,12000,13000,42]],"+
                    "\"connections\":["+connection+"]");
            Files.writeString(file.toPath(),tether);
            ReplayLibrary.validate(file);
            String drain=tether.replace("wisp_tether","lion_mana_drain").replace(connection,"[100,500,0,321,-1,0,203,44,0,0]");
            Files.writeString(file.toPath(),drain);
            ReplayLibrary.validate(file);
            for(String bad:List.of(connection.replace("500","100"),connection.replace(",0,321",",1,321"),
                    connection.replace("-1","1"),connection.replace("321","16777215"),connection.replace("44","1.5"),
                    connection.replace(",202,203,",",0,0,"),
                    connection.replace(",0]",",2]"),connection.replace(",1054,0]",",0]"))){
                Files.writeString(file.toPath(),tether.replace(connection,bad));
                try{publish(lib,file,true,A);throw new AssertionError("accepted invalid connection "+bad);}
                catch(IOException expected){}
            }
            String path="[100,12000,13000,15,300,12001,13000,12]";
            String shackles=mapped.replace("\"names\":[],\"casts\":[]",
                    "\"names\":[\"shadow_shaman_shackles\"],\"casts\":[[100,0,0,-1,15,66,77,321,44,1,0,6,0,12000,13000,42]]")
                    .replace("\"channels\":[]","\"channels\":[[100,500,0,2400,77,0,0,0,44,321,"+path+"]]");
            for(String good:List.of(shackles,shackles.replace(path,"[]"))){
                Files.writeString(file.toPath(),good);
                ReplayLibrary.validate(file);
            }
            for(String bad:List.of("[100,12000,13000]","[100,12000,13000,16]","[100,-1,13000,15]",
                    "[100,1,1,15,90,1,1,15]","[100,1,1,[]]","[],42")){
                Files.writeString(file.toPath(),shackles.replace(path,bad));
                try{ReplayLibrary.validate(file);throw new AssertionError("accepted invalid Shackles track "+bad);}
                catch(IOException expected){}
            }
            String marks="[100,400,0,0]";
            String swap="[149,300,0,0,12000,13000,12100,13200]";
            String monkey=mapped.replace("\"names\":[],\"casts\":[]",
                    "\"names\":[\"monkey_king_transfiguration\"],\"casts\":[[100,0,0,-1,15,66,77,0,44,1,0,6,0,12000,13000,42]],"+
                    "\"heroMarks\":["+marks+"],\"swaps\":["+swap+"]");
            Files.writeString(file.toPath(),monkey);
            ReplayLibrary.validate(file);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("monkeyKing:1"),"record Monkey King layer");
            for(String bad:List.of(monkey.replace(marks,"[100,100,0,0]"),
                    monkey.replace(marks,"[100,400,1,0]"),monkey.replace(marks,"[100,400,0,9]"),
                    monkey.replace(swap,"[149,300,1,0,12000,13000,12100,13200]"),
                    monkey.replace(swap,"[149,300,0,0,0,13000,12100,13200]"))){
                Files.writeString(file.toPath(),bad);
                try{publish(lib,file,true,A);throw new AssertionError("accepted invalid Monkey King layer");}
                catch(IOException expected){}
            }
            String gaze="[100,450,0,0,0,22,22,15,1,350,15,15,1200,[]]";
            String clone="[120,280,2,0,0,23,22,16,1,160,15,15,0,[120,12000,13000,15]]";
            String medusa=monkey.replace("\"names\":[\"monkey_king_transfiguration\"]",
                    "\"names\":[\"monkey_king_transfiguration\",\"medusa_stone_gaze\"],\"medusaGaze\":["+gaze+","+clone+"]");
            Files.writeString(file.toPath(),medusa);
            ReplayLibrary.validate(file);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("medusa:1"),"record Medusa layer");
            for(String bad:List.of(medusa.replace(gaze,gaze.replace("100,450","100,100")),
                    medusa.replace(gaze,gaze.replace("22,22","22,23")),medusa.replace(gaze,gaze.replace("1200","1199")),
                    medusa.replace(clone,clone.replace("23,22,16,1","23,22,16,2")),
                    medusa.replace(clone,clone.replace("[120,12000,13000,15]","[]")),
                    medusa.replace(clone,clone.replace("13000,15","13000,16")),
                    medusa.replace(clone,clone.replace("[120,12000","[280,12000")))){
                Files.writeString(file.toPath(),bad);
                try{publish(lib,file,true,A);throw new AssertionError("accepted invalid Medusa layer");}
                catch(IOException expected){}
            }
            String silencerState="[100,500,1,1,0,22,91,3000,15,13,1,[100,12000,13000,15]]";
            String silencerBattle=",\"battle\":{\"version\":1,\"names\":[],\"casts\":[],\"regions\":[],\"flights\":[],"+
                "\"channels\":[],\"moves\":[],\"links\":[],\"hits\":[],\"globals\":[],\"life\":[[0,1],[0,1]],"+
                "\"paths\":[[],[]],\"silencerStates\":["+silencerState+"]}";
            String brewBattle=silencerBattle.replace("silencerStates","brewStates");
            playerFixture(file,brewBattle);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("brewStates:1"),"record Cinder Brew intervals");
            playerFixture(file,brewBattle.replace("500,1,1","500,3,1"));
            try{ReplayLibrary.validate(file);throw new AssertionError("accepted invalid brew phase");}
            catch(IOException expected){}
            playerFixture(file,silencerBattle);
            ReplayLibrary.validate(file);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("silencer:1"),"record native Silencer intervals");
            for(String bad:List.of(silencerState.replace("500,1,1","500,4,1"),
                    silencerState.replace("500,1,1","500,1,2"),silencerState.replace("13000,15","13000,16"),
                    silencerState.replace("[100,12000","[500,12000"),silencerState.replace("13,1,[","13,0,["),
                    silencerState.replace("100,500","100,125502"))){
                playerFixture(file,silencerBattle.replace(silencerState,bad));
                try{ReplayLibrary.validate(file);throw new AssertionError("accepted invalid Silencer interval "+bad);}
                catch(IOException expected){}
            }
            String bane="[100,500,0,0,1,22,11,13,37,3000,0,0,0,[100,12000,13000,15,13000,14000,13]]";
            String withBane=silencerBattle.replace("\"hits\":[]","\"hits\":[],\"baneStates\":["+bane+"]")
                .replace("\"names\":[],\"casts\":[]","\"names\":[\"bane_nightmare\"],\"casts\":[[100,0,0,1,15,11,13,22,3,1,0,6,0,13000,14000,3]]");
            playerFixture(file,withBane);
            ReplayLibrary.validate(file);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("bane:1"),"record Bane states");
            for(String bad:List.of(bane.replace("500,0","500,1"),bane.replace(",1,22,",",2,22,"),
                    bane.replace("11,13","11,0"),bane.replace("14000,13","14000,16"),
                    bane.replace("[100,12000","[99,12000"),bane.replace("100,500","100,125502"))){
                playerFixture(file,withBane.replace(bane,bad));
                try{ReplayLibrary.validate(file);throw new AssertionError("accepted invalid Bane interval "+bad);}
                catch(IOException expected){}
            }
            String replica="[100,500,1,0,1,22,91,330,17,11,[100,12000,13000,15]]";
            String withReplica=silencerBattle.replace("\"hits\":[]","\"hits\":[],\"seerUnits\":["+replica+"]");
            playerFixture(file,withReplica);
            ReplayLibrary.validate(file);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("seerUnits:1"),"keep native replica track");
            for(String bad:List.of(replica.replace("500,1","500,7"),replica.replace("100,500","100,125502"),
                    replica.replace("13000,15","13000,16"),replica.replace("22,91","22,0"),
                    replica.replace("[100,12000","[600,12000"),replica.replace("0,1,22","0,2,22"))){
                playerFixture(file,withReplica.replace(replica,bad));
                try{ReplayLibrary.validate(file);throw new AssertionError("accepted invalid replica "+bad);}
                catch(IOException expected){}
            }
            String venomState="[100,500,0,1,0,22,91,4000,15,13,1,[100,12000,13000,15],88]";
            String wardLife="[0,400,-1,0,32,11200,12200,0,13,0,[200,11200,12200,15]]";
            String venomBattle=silencerBattle.replace("silencerStates","venomancerStates")
                .replace(silencerState,venomState).replace("\"hits\":[]","\"hits\":[],\"plagueWards\":["+wardLife+"]");
            playerFixture(file,venomBattle);
            ReplayLibrary.validate(file);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("venomancer:1"),"record plague carriers");
            for(String bad:List.of(venomBattle.replace("15],88","15],0"),venomBattle.replace("500,0,1","500,4,1"),
                    venomBattle.replace("400,-1,0","400,0,0"),venomBattle.replace("12200,15","12200,16"),
                    venomBattle.replace("200,11200","400,11200"),venomBattle.replace("0,400,-1","0,125502,-1"))){
                playerFixture(file,bad);
                try{ReplayLibrary.validate(file);throw new AssertionError("accepted invalid plague interval");}
                catch(IOException expected){}
            }
            String bear="[0,500,1,22,[0,12000,13000,15],[0,100,450,10]]";
            String withBear=silencerBattle.replace("\"hits\":[]","\"hits\":[],\"spiritBears\":["+bear+",[500,601,1,22,[],[500,100]]]");
            playerFixture(file,withBear);
            ReplayLibrary.validate(file);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("spiritBears:1"),"record Spirit Bear lifetimes");
            for(String bad:List.of(bear.replace("500,1","501,1"),bear.replace("500,1","500,2"),
                    bear.replace(",22,",",0,"),bear.replace("13000,15","13000,16"),
                    bear.replace("[0,12000","[1,12000"),bear.replace("450,10","500,10"),
                    bear.replace("450,10","0,10"),bear.replace("450,10","450,101"),
                    bear.replace("[0,100,450,10]","[]"))){
                playerFixture(file,withBear.replace(bear,bad));
                try{ReplayLibrary.validate(file);throw new AssertionError("accepted invalid bear "+bad);}
                catch(IOException expected){}
            }
            String dazzle="[100,500,1,22,23,0,12000,[100,12000,13000,13,14000,15000,15]]";
            String withProjection=silencerBattle.replace("\"hits\":[]","\"hits\":[],\"dazzleProjection\":["+dazzle+"]");
            playerFixture(file,withProjection);
            ReplayLibrary.validate(file);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("dazzle:1"),"record Dazzle projection layer");
            for(String bad:List.of(dazzle.replace("22,23,0","22,22,0"),dazzle.replace("22,23,0","22,23,3"),
                    dazzle.replace("15000,15","15000,16"),dazzle.replace("[100,12000","[101,12000"),
                    dazzle.replace("100,500","100,125502"))){
                playerFixture(file,withProjection.replace(dazzle,bad));
                try{ReplayLibrary.validate(file);throw new AssertionError("accepted invalid Dazzle phase "+bad);}
                catch(IOException expected){}
            }
            String stolen="[370,0,1,43,15,1073741827]",bolt="[600,1,22,39,0,-1,12000,13000,12100,13200,15,13]";
            String rubick=silencerBattle.replace("\"names\":[]","\"names\":[\"rubick_spell_steal\",\"lion_impale\",\"rubick_fade_bolt\"]")
                .replace("\"casts\":[]","\"casts\":[[50,0,0,1,15,22,12,33,1,1,0,6,0,12000,13000,0],[600,2,0,-1,15,22,13,39,2,1,0,6,0,12000,13000,0]]")
                .replace("\"hits\":[]","\"hits\":[],\"spellSteals\":["+stolen+"],\"fadeBolts\":["+bolt+"]");
            playerFixture(file,rubick);
            ReplayLibrary.validate(file);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("rubick:1"),"record Rubick events");
            for(String bad:List.of(rubick.replace("370,0,1,43","370,2,1,43"),rubick.replace("370,0,1,43","370,0,3,43"),
                    rubick.replace("22,39,0,-1","22,39,0,2"),rubick.replace("22,39,0,-1","22,22,0,-1"),
                    rubick.replace("13200,15,13","13200,16,13"),rubick.replace("13200,15,13","13200,15"))){
                playerFixture(file,bad);
                try{ReplayLibrary.validate(file);throw new AssertionError("accepted invalid Rubick event");}
                catch(IOException expected){}
            }
            String pair="[100,500,0,1,22,1,71,23,0,72,[100,12000,13000,13,14000,15000,15]]";
            String wind=silencerBattle.replace("\"names\":[]","\"names\":[\"windrunner_shackleshot\"]")
                .replace("\"casts\":[]","\"casts\":[[50,0,0,1,15,55,12,22,0,1,0,6,0,12000,13000,0]]")
                .replace("\"hits\":[]","\"hits\":[],\"windTargets\":["+pair+"]");
            playerFixture(file,wind);
            ReplayLibrary.validate(file);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("windTargets:1"),"record Windranger targets");
            playerFixture(file,wind.replace("0,1,22,1,71,23,0,72","0,0,22,1,71,0,-1,0"));
            ReplayLibrary.validate(file);
            for(String bad:List.of(pair.replace("0,1,22","1,1,22"),pair.replace("0,1,22","0,3,22"),
                    pair.replace("23,0,72","22,0,72"),pair.replace("23,0,72","23,2,72"),
                    pair.replace("23,0,72","23,0,0"),pair.replace("15000,15","15000,16"),
                    pair.replace("100,500","100,125502"),pair.replace("[100,12000","[110,12000"),
                    pair.replace("15000,15","15000"),pair.replace("14000,15000","0,15000"))){
                playerFixture(file,wind.replace(pair,bad));
                try{ReplayLibrary.validate(file);throw new AssertionError("accepted invalid Windranger endpoints "+bad);}
                catch(IOException expected){}
            }
            String esCast="[100,0,0,-1,15,21,31,0,10,1,1,5,12,0,0,10]";
            String esStateSelfMag="[100,500,0,0,0,21,91,6000,15,15,2,[]]";
            String esStateStonePet="[100,500,2,-1,0,88,92,2400,15,15,4,[100,12000,13000,15]]";
            String esFlowRoll="[100,900,0,0,0,21,700,760,1,15,12600,13400,12300,13200,[100,12000,13000,15,900,12500,13350,15]]";
            String esFlowStone="[100,600,0,1,0,88,0,0,0,15,12000,13000,12800,13600,[100,12000,13000,15,600,12800,13600,15]]";
            String esBattle=",\"battle\":{\"version\":1,\"names\":[\"earth_spirit_rolling_boulder\"],\"casts\":["+esCast+"],\"regions\":[],\"flights\":[],"+
                "\"channels\":[],\"moves\":[],\"links\":[],\"hits\":[],\"globals\":[],\"life\":[[0,1],[0,1]],"+
                "\"paths\":[[],[]],\"earthSpiritStates\":["+esStateSelfMag+","+esStateStonePet+"],\"earthSpiritFlows\":["+esFlowRoll+","+esFlowStone+"]}";
            playerFixture(file,esBattle);
            ReplayLibrary.validate(file);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("earthSpirit:1"),"record native Earth Spirit capability");
            for(String bad:List.of(
                    esBattle.replace(esStateSelfMag,esStateSelfMag.replace(",2,[]",",0,[]")),
                    esBattle.replace(esStateSelfMag,esStateSelfMag.replace("500,0,0","500,4,0")),
                    esBattle.replace(esStateStonePet,esStateStonePet.replace("[100,12000,13000,15]","[]")),
                    esBattle.replace(esStateStonePet,esStateStonePet.replace("13000,15","13000,16")),
                    esBattle.replace(esStateStonePet,esStateStonePet.replace("[100,12000","[500,12000")),
                    esBattle.replace(esFlowRoll,esFlowRoll.replace("700,760","950,760")),
                    esBattle.replace(esFlowRoll,esFlowRoll.replace("700,760","700,-1")),
                    esBattle.replace(esFlowRoll,esFlowRoll.replace("100,900","100,125502")),
                    esBattle.replace(esFlowStone,esFlowStone.replace("0,0,0,15","50,0,0,15")),
                    esBattle.replace(esFlowStone,esFlowStone.replace(",600,12800",",100,12800")),
                    esBattle.replace(esFlowStone,esFlowStone.replace("0,1,0,88","1,1,0,88")))){
                playerFixture(file,bad);
                try{ReplayLibrary.validate(file);throw new AssertionError("accepted invalid Earth Spirit payload");}
                catch(IOException expected){}
            }
            String phxEgg="[100,900,2,0,0,21,6000,1200,1,0,[100,12000,13000,15,10,10,200,12000,13000,15,8,10]]";
            String phxBattle=silencerBattle.replace("\"names\":[]","\"names\":[\"phoenix_supernova\"]")
                .replace("\"casts\":[]","\"casts\":[[100,0,0,1,15,21,31,22,10,1,0,6,0,12000,13000,0]]")
                .replace("\"hits\":[]","\"hits\":[],\"phoenixCues\":["+phxEgg+"]");
            playerFixture(file,phxBattle);
            ReplayLibrary.validate(file);
            for(String bad:List.of(phxEgg.replace("100,900","100,100"),phxEgg.replace("100,900","100,125502"),
                    phxEgg.replace("0,0,21","0,2,21"),phxEgg.replace("1200,1","1200,0"),
                    phxEgg.replace("13000,15","13000,16"),phxEgg.replace(",8,10",",12,10"),
                    phxEgg.replace("200,12000","100,12000"),phxEgg.replace("200,12000","900,12000"),
                    phxEgg.replace("8,10","8"))){
                playerFixture(file,phxBattle.replace(phxEgg,bad));
                try{ReplayLibrary.validate(file);throw new AssertionError("accepted invalid Phoenix cue "+bad);}
                catch(IOException expected){}
            }
            String tomb="[100,500,41,0,22,12000,13000,30000,15,777,[100,12000,13000,15]]";
            String undead=medusa.replace("\"hits\":[]","\"deathTombs\":["+tomb+"],\"hits\":[]");
            Files.writeString(file.toPath(),undead);
            ReplayLibrary.validate(file);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("undyingDeathTomb:1"),"record death talent Tombstone");
            for(String bad:List.of(tomb.replace("100,500","100,100"),tomb.replace("100,500","100,10000000"),
                    tomb.replace("500,41,0","500,0,0"),tomb.replace("500,41,0","500,41,3"),
                    tomb.replace(",22,",",16777215,"),tomb.replace("[100,12000","[500,12000"),
                    tomb.replace(",777,",",0,"),tomb.replace(",30000,",",0,"),
                    tomb.replace("13000,15]","13000,16]"),tomb.replace("13000,15]","13000]"))){
                Files.writeString(file.toPath(),undead.replace(tomb,bad));
                try{publish(lib,file,true,A);throw new AssertionError("accepted invalid death talent Tombstone");}
                catch(IOException expected){}
            }
            String ward="[100,500,0,0,22,12000,13000,400,15,15,[100,12000,13000,15]]";
            String witch=medusa.replace("\"hits\":[]","\"deathWards\":["+ward+"],\"hits\":[]");
            Files.writeString(file.toPath(),witch);
            ReplayLibrary.validate(file);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("witchDoctorWard:1"),"record Witch Doctor ward layer");
            for(String bad:List.of(ward.replace("100,500","100,100"),ward.replace("100,500","100,10000000"),
                    ward.replace("500,0,0","500,2,0"),ward.replace("500,0,0","500,0,3"),
                    ward.replace(",22,",",16777215,"),ward.replace("[100,12000","[500,12000"),
                    ward.replace("13000,15]","13000,16]"),ward.replace("13000,15]","13000]"))){
                Files.writeString(file.toPath(),witch.replace(ward,bad));
                try{publish(lib,file,true,A);throw new AssertionError("accepted invalid Witch Doctor ward layer");}
                catch(IOException expected){}
            }
            String anchor="[100,500,-1,0,1,22,12000,13000,10000,15,15,[100,12000,13000,15,16,300,12040,13050,15,12]]";
            String twoPlayers=medusa.replace("\"heroNames\":[\"bex\"]","\"heroNames\":[\"tidehunter\",\"weaver\"]")
                    .replace("\"teams\":[2]","\"teams\":[2,3]")
                    .replace("[[2,3]],[]","[[2,3],[4,5]],[]")
                    .replace("[[-1,6]],[]","[[-1,6],[0]],[]")
                    .replace("[0],[]","[0,0],[]")
                    .replace("\"life\":[[0,1]]","\"life\":[[0,1],[0,1]]")
                    .replace("\"paths\":[[-1,2,3,100,4,0]]","\"paths\":[[-1,2,3,100,4,0],[-1,4,5,100,0,0]]");
            String tide=twoPlayers.replace("\"hits\":[]","\"tideAnchors\":["+anchor+"],\"hits\":[]");
            Files.writeString(file.toPath(),tide);
            ReplayLibrary.validate(file);
            check(ReplayLibrary.prepare(file,false).capabilities.contains("tidehunterAnchor:1"),"record Tidehunter anchor layer");
            for(String bad:List.of(anchor.replace("100,500","100,100"),anchor.replace("100,500","100,10000000"),
                    anchor.replace("-1,0,1","9,0,1"),anchor.replace("-1,0,1","-1,0,0"),
                    anchor.replace(",22,",",16777215,"),anchor.replace("[100,12000","[120,12000"),
                    anchor.replace(",15,16,",",15,17,"),anchor.replace(",15,12]",",15,0]"),
                    anchor.replace("300,12040","500,12040"),anchor.replace("15,12]","15]"))){
                Files.writeString(file.toPath(),tide.replace(anchor,bad));
                try{ReplayLibrary.validate(file);throw new AssertionError("accepted invalid Tidehunter anchor "+bad);}
                catch(IOException expected){}
            }
            for(String bad:List.of(
                    versioned.replace("frameDeltas\":1","frameDeltas\":2"),
                    versioned.replace("\"frameDeltas\":1,",""),
                    versioned.replace("[-1,6]","[-4,6]"),
                    versioned.replace("[-1,6]","[-3,6]"),
                    versioned.replace("[[2,3]]","[0]"),
                    versioned.replace("version\":1","version\":3"),
                    versioned.replace("\"hits\":[],",""),
                    versioned.replace("\"casts\":[]","\"casts\":[[1]]"),
                    passive.replace("100,400,0,22","100,100,0,22"),
                    passive.replace("100,400,0,22","100,400,1,22"),
                    passive.replace("22,33,0,1,77","22,33,0,2,77"),
                    passive.replace("22,33,0,1,77","22,16777215,0,1,77"),
                    passive.replace("0,1,77,2","0,1,77,1.5"),
                    versioned.replace("\"links\":[]","\"links\":[[1,0,99,0,0,1,2,3,4]]"),
                    versioned.replace("\"hits\":[]","\"hits\":[[1,0,2,3,0,0,0,1,2,0,0,0,0,42]]")
                            .replace("\"names\":[]","\"names\":[\"item_sheepstick\"]"),
                    versioned.replace("\"names\":[]","\"names\":[\"<bad>\"]"),
                    versioned.replace("[[0,1]]","[[0,1,3]]"),
                    versioned.replace("[[0,1]]","[[0,1],[]]"),
                    versioned.replace("100,4,0","100,40000,0"),
                    versioned.replace("\"moves\":[]","\"moves\":[[0,0,0,0,1,1,3,2,15]]"))){
                Files.writeString(file.toPath(),bad);
                try{publish(lib,file,true,A);throw new AssertionError("accepted malformed battle or delta");}
                catch(IOException expected){}
            }
            Files.writeString(file.toPath(),legacy);publish(lib,file,true,A);
            check(score(lib,A)==9&&card(lib,A).getDouble("resume")==40,"bad or poorer replacement protected");
            Files.writeString(file.toPath(),monkey);
            publish(lib,file,false,null);
            Files.writeString(file.toPath(),mapped);
            publish(lib,file,true,A);
            check(Files.readString(stored.toPath()).equals(monkey)&&card(lib,A).getDouble("resume")==40,
                    "older replay preserves Monkey King layer and progress");
            Files.writeString(file.toPath(),medusa);
            publish(lib,file,false,null);
            Files.writeString(file.toPath(),monkey);
            publish(lib,file,true,A);
            check(Files.readString(stored.toPath()).equals(medusa)&&card(lib,A).getDouble("resume")==40,
                    "older replay preserves Medusa layer and progress");
            Files.writeString(file.toPath(),witch);
            publish(lib,file,false,null);
            Files.writeString(file.toPath(),medusa);
            publish(lib,file,true,A);
            check(Files.readString(stored.toPath()).equals(witch)&&card(lib,A).getDouble("resume")==40,
                    "older replay preserves Witch Doctor ward layer and progress");
            System.out.println("PASS battle capability, packed frames, malformed streams, downgrade and resume protection");
        }finally{
            try(java.util.stream.Stream<java.nio.file.Path> files=Files.walk(dir.toPath())){
                files.sorted(Comparator.reverseOrder()).forEach(path->path.toFile().delete());
            }
            preferences.clear();
        }
    }
    private static void realFixtures(String[] paths)throws Exception{
        File dir=Files.createTempDirectory("library14-real").toFile();
        try{
            String first=null;Set<String> all=new HashSet<>();
            ReplayLibrary library=new ReplayLibrary(dir,prefs());
            for(String path:paths){
                File replay=new File(path);
                File pending=Files.createTempFile(dir.toPath(),"pending",".new").toFile();
                Files.copy(replay.toPath(),pending.toPath(),java.nio.file.StandardCopyOption.REPLACE_EXISTING);
                ReplayLibrary.validate(pending);
                ReplayLibrary.Entry e=ReplayLibrary.prepare(pending,true);
                check(all.add(e.id),"fixtures must be different matches");
                if(first==null)first=e.id;
                ReplayLibrary.sync(pending);check(library.publish(pending,e,null).equals(e.id),"real import id");
                check(card(library,e.id).getLong("bytes")==replay.length(),"real replay bytes");
                JSONObject row=card(library,e.id);
                int players=row.getJSONArray("heroNames").length();
                check(row.getJSONArray("steamIds").length()==players&&row.getJSONArray("kda").length()==players,"player slots");
                System.out.println("imported actual "+e.id+" "+e.card.getJSONArray("scores"));
            }
            library.savePosition(first,64.5);
            ReplayLibrary restarted=new ReplayLibrary(dir,prefs());
            check(decoded(restarted).getJSONArray("matches").length()==all.size(),"real fixtures after restart");
            check(card(restarted,first).getDouble("resume")==64.5,"real resume");
            check(restarted.delete(first),"delete one imported fixture");
            check(decoded(restarted).getJSONArray("matches").length()==all.size()-1,"only one real fixture deleted");
        }finally{
            try(java.util.stream.Stream<java.nio.file.Path> pathsInDir=Files.walk(dir.toPath())){
                pathsInDir.sorted(Comparator.reverseOrder()).forEach(f->f.toFile().delete());
            }
            preferences.clear();
        }
    }
    public static void main(String[] args)throws Exception{
        directoryRetry();
        replayEncoding();
        if(args.length>0)realFixtures(args);
        playerMetadata();
        File dir=Files.createTempDirectory("library14").toFile(), stage=new File(dir,"incoming");
        File original=new File(dir,"input.dem");
        Files.write(original.toPath(),new byte[]{10,20,30});
        File legacy=fixture(new File(dir,"imported-replay.json"),A,false,5);
        ReplayLibrary lib=new ReplayLibrary(dir,prefs());
        check(lib.latest().equals(A)&&!legacy.exists(),"migrate legacy atomically");
        check(score(lib,A)==5,"legacy card metadata");
        publish(lib,fixture(stage,B,false,6),false,null);
        publish(lib,fixture(stage,B,true,8),false,null);
        check(score(lib,B)==8,"desktop-only fresh JSON upgrades a legacy JSON by adding a proven map");
        check(lib.contains(A)&&lib.contains(B),"two concurrently stored matches");
        publish(lib,fixture(stage,B,true,7),true,null);
        check(score(lib,B)==8,"same-capability duplicate opens stored replay");
        publish(lib,fixture(stage,A,true,9),true,null);
        check(score(lib,A)==9,"fresh native parse with richer map upgrades legacy");
        publish(lib,fixture(stage,A,false,1),false,null);
        check(score(lib,A)==9,"older JSON cannot downgrade");
        // New links and moves reuse existing layer names. An on-device
        // reimport must be able to upgrade those rows with the same index.
        JSONObject prior=new JSONObject((String)preferences.get("meta:"+A));
        lib.savePosition(A,42.5);
        preferences.put("meta:"+A,prior.put("nativeRevision",11).toString());
        lib=new ReplayLibrary(dir,prefs());
        publish(lib,fixture(stage,A,true,11),true,null);
        check(score(lib,A)==11,"reimport upgrades pre-58 battle rows");
        check(card(lib,A).getDouble("resume")==42.5,"upgrading battle rows keeps the saved position");
        lib.savePosition(A,51.25);
        prior=new JSONObject((String)preferences.get("meta:"+A));
        preferences.put("meta:"+A,prior.put("nativeRevision",12).toString());
        lib=new ReplayLibrary(dir,prefs());
        publish(lib,fixture(stage,A,true,12),true,null);
        check(score(lib,A)==12&&score(lib,B)==8&&card(lib,A).getDouble("resume")==51.25,
                "reimport upgrades Luna, Magnus and Mars rows in place and preserves progress");
        publish(lib,fixture(stage,A,true,13),true,null);
        check(score(lib,A)==12,"same exporter still deduplicates");
        publish(lib,fixture(stage,A,true,10),true,A);
        check(score(lib,A)==10&&score(lib,B)==8,"explicit comparable reparse only updates requested match");
        try{publish(lib,fixture(stage,B,true,3),true,A);throw new AssertionError("wrong match accepted");}
        catch(IOException expected){}
        check(score(lib,A)==10&&score(lib,B)==8,"wrong match preserved both");
        fixture(stage,A,true,13);
        ReplayLibrary.Entry failed=ReplayLibrary.prepare(stage,true);
        stage.delete();
        try{lib.publish(stage,failed,A);throw new AssertionError("missing rename source accepted");}
        catch(IOException expected){}
        check(score(lib,A)==10,"failed publish preserved old replay");
        lib.savePosition(A,Double.POSITIVE_INFINITY);lib.savePosition(A,47.25);lib.savePosition(B,500);
        ReplayLibrary reopened=new ReplayLibrary(dir,prefs());
        check(card(reopened,A).getDouble("resume")==47.25,"resume retained");
        check(card(reopened,B).getDouble("resume")==128.3,"resume clamped");
        long bytes=decoded(reopened).getLong("totalBytes");
        check(bytes==card(reopened,A).getLong("bytes")+card(reopened,B).getLong("bytes"),"payload bytes");
        check(reopened.latest().equals(A),"latest successfully replaced match");
        try(InputStream in=reopened.read(B)){check(in.read()=='{',"strict requested file");}
        check(!reopened.delete("../"+A)&&!reopened.delete("0"+A),"forbidden path/id");
        check(reopened.delete(A)&&!reopened.contains(A)&&reopened.contains(B),"single delete");
        check(Files.readAllBytes(original.toPath())[2]==30,"original DEM untouched");
        preferences.remove("meta:"+B);
        check(new ReplayLibrary(dir,prefs()).contains(B),"index rebuilt after interrupted metadata write");
        stage=new File(dir,"imported-replay.json");
        Files.write(stage.toPath(),"invalid".getBytes(StandardCharsets.UTF_8));
        preferences.remove("legacyMigrated");
        check(new ReplayLibrary(dir,prefs()).contains(B)&&stage.isFile(),"unreadable legacy retained");
        for(File f:Objects.requireNonNull(new File(dir,"replay-library").listFiles()))f.delete();
        new File(dir,"replay-library").delete();original.delete();stage.delete();dir.delete();
        System.out.println("PASS native replay library migration, two-match isolation, idempotence, upgrades, failures, resume, deletion, and index recovery");
    }
}
