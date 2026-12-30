package io.github.fenghanyue.dotareplay;

import android.content.SharedPreferences;
import android.util.JsonReader;
import android.util.JsonToken;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/** The replay file is authoritative; preferences are a rebuildable compact index. */
final class ReplayLibrary {
    private final File folder,legacy;
    private final SharedPreferences prefs;
    private final Map<String,Entry> matches = new HashMap<>();
    private boolean loaded;
    private static ReplayLibrary instance;
    static synchronized ReplayLibrary get(File files,SharedPreferences prefs) {
        if(instance==null)instance=new ReplayLibrary(files,prefs);
        return instance;
    }
    static final class Entry {
        final JSONObject card=new JSONObject();
        final Set<String> capabilities=new HashSet<>();
        String id;
        int nativeRevision;
        long mtime;
    }
    // Only app-produced exports receive a revision. Bump when a future native
    // exporter delivers additional capabilities not represented in this index.
    private static final int NATIVE_REVISION=13;
    private static final int INDEX_VERSION=4;
    ReplayLibrary(File files,SharedPreferences prefs) {
        this.folder=new File(files,"replay-library");
        this.legacy=new File(files,"imported-replay.json");
        this.prefs=prefs;
    }
    static boolean validId(String id) { return ReplaySource.validId(id); }
    private File file(String id) { return new File(folder,id+".json"); }
    private static void put(JSONObject j,String key,Object value) {
        try { j.put(key,value); } catch(org.json.JSONException e) { throw new IllegalArgumentException(key,e); }
    }
    private static void setFile(Entry e,File file,long imported) {
        put(e.card,"bytes",file.length());
        put(e.card,"importedAt",imported);
        e.mtime=file.lastModified();
    }
    private static JSONArray list(JsonReader j,boolean strings)throws IOException {
        JSONArray list=new JSONArray();
        j.beginArray();
        while(j.hasNext()){
            if(list.length()>=40)throw new IOException("too many match summary entries");
            if(j.peek()==JsonToken.NULL){j.nextNull();list.put(JSONObject.NULL);}
            else if(strings)list.put(j.nextString());
            else list.put(j.nextInt());
        }
        j.endArray();
        return list;
    }
    private static JSONArray nulls(int count){
        JSONArray rows=new JSONArray();
        while(rows.length()<count)rows.put(JSONObject.NULL);
        return rows;
    }
    // Display names belong to the replay, not the preferences index. Preserve
    // Unicode and punctuation, but refuse control characters and bidi overrides.
    private static final Pattern NAME_CONTROLS=Pattern.compile("[\\p{Cc}\\p{Zl}\\p{Zp}\\u061c\\u200b\\u200e\\u200f\\u202a-\\u202e\\u2066-\\u206f\\ufeff]");
    private static int playerNames(JsonReader j,Set<String> capabilities)throws IOException{
        int count=0;
        j.beginArray();
        while(j.hasNext()){
            if(count>=32)throw new IOException("too many players");
            if(j.peek()==JsonToken.NULL)j.nextNull();
            else{
                if(j.peek()!=JsonToken.STRING)throw new IOException("invalid player name");
                String text=j.nextString();
                if(text.length()>128||text.trim().isEmpty()||NAME_CONTROLS.matcher(text).find())
                    throw new IOException("invalid player name");
                if(capabilities!=null)capabilities.add("name:"+count);
            }
            count++;
        }
        j.endArray();
        return count;
    }
    // An outer array can be all null when the modifier table was unavailable.
    // Protect each recorded benefit, allowing a corrected stack count.
    private static void permanentCapabilities(JsonReader j,Set<String> caps)throws IOException{
        j.beginArray();
        for(int slot=0;j.hasNext();slot++){
            if(slot>=32)throw new IOException("too many modifier rows");
            if(j.peek()==JsonToken.NULL){j.nextNull();continue;}
            j.beginArray();
            for(int n=0;j.hasNext();n++){
                if(n>=64)throw new IOException("too many permanent modifiers");
                j.beginArray();
                String key=j.nextString();
                if(j.nextInt()>0&&safeToken(key))caps.add("permanentBuffs:"+slot+":"+key);
                j.endArray();
            }
            j.endArray();
        }
        j.endArray();
    }
    private static String upgradeState(JsonReader j)throws IOException{
        if(j.peek()==JsonToken.NULL){j.nextNull();return null;}
        if(j.peek()!=JsonToken.STRING)throw new IOException("invalid upgrade state");
        String state=j.nextString();
        switch(state){
            case "none": case "active": case "quas": case "wex": case "exort": return state;
            default: throw new IOException("unknown upgrade state");
        }
    }
    // Stream sparse change records. Only retain which heroes have usable
    // observations, since heroNames can occur after the tracks in the JSON.
    private static int[] changes(JsonReader j,boolean agh)throws IOException{
        if(j.peek()!=JsonToken.BEGIN_ARRAY)throw new IOException("expected hero tracks");
        int[] flags=new int[32];
        int slot=0;
        j.beginArray();
        while(j.hasNext()){
            if(slot>=flags.length||j.peek()!=JsonToken.BEGIN_ARRAY)throw new IOException("invalid hero track");
            j.beginArray();
            int last=-1;
            while(j.hasNext()){
                if(j.peek()!=JsonToken.BEGIN_ARRAY)throw new IOException("expected change record");
                j.beginArray();
                if(j.peek()!=JsonToken.NUMBER)throw new IOException("expected change tick");
                int tick=j.nextInt();
                if(tick<=last)throw new IOException("unordered change ticks");
                last=tick;
                if(agh){
                    for(int item=0;item<2;item++){
                        String value=upgradeState(j);
                        if(value==null)continue;
                        flags[slot]|=1<<item;
                        if(!value.equals("active")&&!value.equals("none"))flags[slot]|=4<<item;
                    }
                }else if(j.peek()==JsonToken.NULL)j.nextNull();
                else{
                    if(j.peek()!=JsonToken.STRING)throw new IOException("invalid ultimate state");
                    switch(j.nextString()){
                        case "ready": case "mana": case "cooldown": case "unlearned": flags[slot]=1;break;
                        default: throw new IOException("unknown ultimate state");
                    }
                }
                if(j.hasNext())throw new IOException("too many fields in change record");
                j.endArray();
            }
            j.endArray();
            slot++;
        }
        j.endArray();
        return java.util.Arrays.copyOf(flags,slot);
    }
    private static void indexChanges(Entry entry,String key,int[] flags)throws IOException{
        if(flags==null)return;
        JSONArray heroes=entry.card.optJSONArray("heroNames");
        if(flags.length!=heroes.length())throw new IOException("hero track count mismatch");
        for(int slot=0;slot<flags.length;slot++){
            String hero=heroes.optString(slot);
            if((flags[slot]&12)!=0&&!hero.equals("invoker")&&!hero.equals("npc_dota_hero_invoker"))
                throw new IOException("orb track on another hero");
            for(int bit=1;bit<=8;bit<<=1)if((flags[slot]&bit)!=0)entry.capabilities.add(key+":"+slot+":"+bit);
        }
    }
    private static ArrayList<String[]> aghanimUpgrades(JsonReader j)throws IOException{
        ArrayList<String[]> rows=new ArrayList<>();
        if(j.peek()!=JsonToken.BEGIN_ARRAY)throw new IOException("invalid upgrade list");
        j.beginArray();
        while(j.hasNext()){
            if(rows.size()>=32||j.peek()!=JsonToken.BEGIN_ARRAY)throw new IOException("invalid upgrade row");
            j.beginArray();
            String[] pair=new String[2]; // Scepter, Shard
            for(int i=0;i<pair.length;i++){
                pair[i]=upgradeState(j);
            }
            if(j.hasNext())throw new IOException("too many upgrade states");
            j.endArray();
            rows.add(pair);
        }
        j.endArray();
        return rows;
    }
    // Track the precision of each item separately. A newly identified orb
    // can replace a generic activation, and a reparse can correct the orb.
    private static void indexUpgrades(Entry e,ArrayList<String[]> rows)throws IOException{
        JSONArray heroes=e.card.optJSONArray("heroNames");
        if(rows.size()!=heroes.length())throw new IOException("upgrade count mismatch");
        for(int slot=0;slot<rows.size();slot++){
            String[] pair=rows.get(slot);
            for(int item=0;item<pair.length;item++){
                String state=pair[item];
                if(state==null)continue;
                String key="aghanim:"+slot+":"+item;
                e.capabilities.add(key);
                if(state.equals("none"))continue;
                e.capabilities.add(key+":active");
                if(state.equals("active"))continue;
                String hero=heroes.optString(slot);
                if(!hero.equals("invoker")&&!hero.equals("npc_dota_hero_invoker"))
                    throw new IOException("orb upgrade on another hero");
                e.capabilities.add(key+":orb");
            }
        }
    }
    // Preserve repeated kills and pickups. Avoid using the timestamp as an
    // identity, so a more precise clock or a newly identified killer can win.
    private static void countObjective(Set<String> caps,Map<String,Integer> counts,String key){
        caps.add("objectives:"+key+":"+counts.merge(key,1,Integer::sum));
    }
    private static void objectiveCapabilities(JsonReader j,Set<String> caps)throws IOException{
        Map<String,Integer> counts=new HashMap<>();
        j.beginArray();
        for(int index=0;j.hasNext();index++){
            if(index>=2048)throw new IOException("too many objectives");
            j.beginArray();
            int tick=j.nextInt();double time=j.nextDouble();
            String kind=j.nextString();
            int slot=j.nextInt();
            String detail=j.nextString();
            j.endArray();
            if(tick<0||time<0||!safeToken(kind)||!safeToken(detail))continue;
            countObjective(caps,counts,kind);
            if(slot>=0)countObjective(caps,counts,kind+":hero:"+slot);
            if(kind.equals("barracks")||(kind.equals("roshan")&&!detail.equals("0"))||
                    (kind.equals("aegis")&&detail.equals("pickup")))
                countObjective(caps,counts,kind+":"+detail);
        }
        j.endArray();
    }
    private static JSONArray tags(JsonReader j)throws IOException {
        if(j.peek()==JsonToken.NULL){j.nextNull();return nulls(2);}
        JSONArray tags=new JSONArray();
        j.beginArray();
        while(j.hasNext()){
            if(tags.length()>=2)throw new IOException("too many team tags");
            if(j.peek()==JsonToken.NULL){j.nextNull();tags.put(JSONObject.NULL);continue;}
            if(j.peek()!=JsonToken.STRING)throw new IOException("invalid team tag");
            String tag=j.nextString();
            if(!tag.matches("[\\p{L}\\p{M}\\p{N} ._+()!#@/·:\\-]{1,32}")||!tag.equals(tag.trim()))
                throw new IOException("invalid team tag");
            tags.put(tag);
        }
        j.endArray();
        if(tags.length()!=2)throw new IOException("invalid team tags");
        return tags;
    }
    private static JSONArray accounts(JsonReader j)throws IOException {
        if(j.peek()==JsonToken.NULL){j.nextNull();return null;}
        JSONArray ids=new JSONArray();
        Set<String> seen=new HashSet<>();
        j.beginArray();
        while(j.hasNext()){
            if(ids.length()>=32)throw new IOException("too many accounts");
            if(j.peek()==JsonToken.NULL){j.nextNull();ids.put(JSONObject.NULL);continue;}
            if(j.peek()!=JsonToken.STRING)throw new IOException("account must be a string");
            String value=j.nextString();
            if(!value.matches("[0-9]{17}")||!seen.add(value))throw new IOException("invalid or duplicate account");
            long id=Long.parseLong(value)-76561197960265728L;
            if(id<=0||id>=0xffffffffL)throw new IOException("invalid account");
            ids.put(value);
        }
        j.endArray();
        return ids;
    }
    private static Object league(JsonReader j)throws IOException{
        if(j.peek()==JsonToken.NULL){j.nextNull();return JSONObject.NULL;}
        if(j.peek()!=JsonToken.NUMBER)throw new IOException("invalid league");
        int value=j.nextInt();
        if(value<0)throw new IOException("invalid league");
        return value==0?JSONObject.NULL:value;
    }
    // Derive each triple from the same final player stats used by the report.
    // Legacy exports can have empty/partial summaries or unavailable counters.
    private static JSONArray stats(JsonReader j,boolean summary)throws IOException{
        JSONArray rows=new JSONArray();
        j.beginArray();
        while(j.hasNext()){
            if(rows.length()>=32)throw new IOException("too many player rows");
            if(j.peek()==JsonToken.NULL){j.nextNull();rows.put(JSONObject.NULL);continue;}
            j.beginArray();
            if(summary&&j.hasNext())j.skipValue(); // level
            JSONArray triple=new JSONArray();
            int columns=0;
            while(j.hasNext()){
                if(++columns>3||j.peek()!=JsonToken.NUMBER){j.skipValue();continue;}
                double value=j.nextDouble();
                if(value>=0&&value==(int)value)triple.put((int)value);
            }
            j.endArray();
            if(!summary&&(columns!=3||triple.length()!=3))throw new IOException("invalid KDA");
            rows.put(triple.length()==3?triple:JSONObject.NULL);
        }
        j.endArray();
        return rows;
    }
    private static void indexPlayers(Entry e,JSONArray accounts,JSONArray summary,JSONArray explicit)throws IOException{
        JSONArray heroes=e.card.optJSONArray("heroNames"),teams=e.card.optJSONArray("teams");
        int size=heroes.length();
        if(accounts==null)accounts=nulls(size);
        if(accounts.length()!=size||summary.length()>size)throw new IOException("player count mismatch");
        while(summary.length()<size)summary.put(JSONObject.NULL);
        if(explicit!=null&&!summary.toString().equals(explicit.toString()))throw new IOException("inconsistent KDA");
        put(e.card,"steamIds",accounts);put(e.card,"kda",summary);
        if(!e.card.has("teamTags"))put(e.card,"teamTags",nulls(2));
        if(!e.card.has("leagueId"))put(e.card,"leagueId",JSONObject.NULL);
        for(int i=0;i<size;i++){
            if(!summary.isNull(i))e.capabilities.add("kda:"+i);
            if(accounts.isNull(i))continue;
            int side=teams.optInt(i,0);
            if(side!=2&&side!=3)throw new IOException("account missing team");
            for(int k=0;k<size;k++)
                if(k!=i&&teams.optInt(k,0)==side&&heroes.optString(i).equals(heroes.optString(k)))
                    throw new IOException("ambiguous account");
            e.capabilities.add("account:"+i);
        }
        for(int i=0;i<2;i++)if(!e.card.optJSONArray("teamTags").isNull(i))e.capabilities.add("teamTag:"+i);
        if(!e.card.isNull("leagueId"))e.capabilities.add("leagueId");
    }
    private static void frameCapabilities(JsonReader j,Set<String> caps)throws IOException {
        j.beginArray();
        if(j.hasNext()){
            j.beginArray();
            int shape=0;
            while(j.hasNext()){
                if(shape++!=2||j.peek()!=JsonToken.BEGIN_ARRAY){j.skipValue();continue;}
                j.beginArray();
                while(j.hasNext()){
                    if(j.peek()!=JsonToken.BEGIN_ARRAY){j.skipValue();continue;}
                    j.beginArray();
                    int i=0;
                    while(j.hasNext()){
                        if(j.peek()==JsonToken.BEGIN_ARRAY) {
                            if(i==19)caps.add("neutral");
                            if(i==20)caps.add("hero20");
                            if(i==21)caps.add("hero21");
                            if(i==22)caps.add("hero22");
                        }
                        ++i;j.skipValue();
                    }
                    j.endArray();
                }
                j.endArray();
            }
            j.endArray();
        }
        while(j.hasNext())j.skipValue();
        j.endArray();
    }
    static Entry prepare(File data,boolean nativeInput)throws IOException {
        Entry entry=new Entry();
        JSONArray ids=null,summary=new JSONArray(),kda=null;
        ArrayList<String[]> upgrades=null;
        int[] aghTracks=null,ultTracks=null;
        int nameCount=-1;
        try(JsonReader j=new JsonReader(new BufferedReader(new InputStreamReader(new FileInputStream(data),StandardCharsets.UTF_8),65536))){
            j.beginObject();
            while(j.hasNext()){
                String key=j.nextName();
                switch(key){
                    case "id": entry.id=j.nextString();put(entry.card,key,entry.id);break;
                    case "duration": {double v=j.nextDouble();if(!(v>0&&v<=86400))throw new IOException("invalid duration");put(entry.card,key,v);break;}
                    case "heroNames": put(entry.card,key,list(j,true));break;
                    case "steamIds": ids=accounts(j);break;
                    case "playerNames": nameCount=playerNames(j,entry.capabilities);break;
                    case "permanentBuffs": permanentCapabilities(j,entry.capabilities);break;
                    case "aghChanges": aghTracks=changes(j,true);break;
                    case "ultChanges": ultTracks=changes(j,false);break;
                    case "aghanimUpgrades": upgrades=aghanimUpgrades(j);break;
                    case "objectives": objectiveCapabilities(j,entry.capabilities);break;
                    case "summary": summary=stats(j,true);break;
                    case "kda": if(j.peek()==JsonToken.NULL)j.nextNull();else kda=stats(j,false);break;
                    case "teamTags": put(entry.card,key,tags(j));break;
                    case "leagueId": put(entry.card,key,league(j));break;
                    case "teams":
                    case "scores": put(entry.card,key,list(j,false));break;
                    case "winner": if(j.peek()==JsonToken.NUMBER)put(entry.card,key,j.nextInt());else j.skipValue();break;
                    case "mapBuild":
                        if(j.peek()==JsonToken.STRING){
                            String build=j.nextString();
                            if(build.matches("dota_v705[3-7]"))entry.capabilities.add("map:"+build);
                        }else j.skipValue();
                        break;
                    case "battle":
                        // validate() has checked the complete v1 stream before publication.
                        j.beginObject();
                        while(j.hasNext()){
                            String layer=j.nextName();
                            if(layer.equals("heroMarks"))entry.capabilities.add("monkeyKing:1");
                            if(layer.equals("sunders"))entry.capabilities.add("sunders:1");
                            if(layer.equals("baneStates"))entry.capabilities.add("bane:1");
                            if(layer.equals("seerUnits"))entry.capabilities.add("seerUnits:1");
                            if(layer.equals("spellSteals")||layer.equals("fadeBolts"))entry.capabilities.add("rubick:1");
                            if(layer.equals("windTargets"))entry.capabilities.add("windTargets:1");
                            if(layer.equals("brewSpirits"))entry.capabilities.add("brewSpirits:1");
                            if(layer.equals("spiritBears"))entry.capabilities.add("spiritBears:1");
                            if(layer.equals("dazzleProjection"))entry.capabilities.add("dazzle:1");
                            if(layer.equals("venomancerStates"))entry.capabilities.add("venomancer:1");
                            if(layer.equals("brewStates"))entry.capabilities.add("brewStates:1");
                            if(layer.equals("silencerStates"))entry.capabilities.add("silencer:1");
                            if(layer.equals("earthSpiritStates")||layer.equals("earthSpiritFlows"))
                                entry.capabilities.add("earthSpirit:1");
                            if(layer.equals("medusaGaze"))entry.capabilities.add("medusa:1");
                            if(layer.equals("deathWards"))entry.capabilities.add("witchDoctorWard:1");
                            if(layer.equals("deathTombs"))entry.capabilities.add("undyingDeathTomb:1");
                            if(layer.equals("tideAnchors"))entry.capabilities.add("tidehunterAnchor:1");
                            j.skipValue();
                        }
                        j.endObject();
                        entry.capabilities.add("battle:1");break;
                    case "creeps":
                        j.skipValue();entry.capabilities.add("creeps:1");break;
                    case "frames": frameCapabilities(j,entry.capabilities);break;
                    default:
                        if(j.peek()==JsonToken.BEGIN_ARRAY && (key.endsWith("Events")||key.equals("wards")||key.equals("fountains")
                                ||key.equals("purchases")||key.equals("extraDamage")||key.equals("skillUpgrades")||key.equals("support")
                                ||key.equals("killsByOpponent"))) {
                            j.beginArray();
                            if(j.hasNext())entry.capabilities.add(key);
                            while(j.hasNext())j.skipValue();
                            j.endArray();
                        }else j.skipValue();
                }
            }
            j.endObject();
        }
        if(!validId(entry.id)||!entry.card.has("duration")||!entry.card.has("heroNames")
            ||!entry.card.has("teams")||!entry.card.has("scores"))throw new IOException("missing replay summary");
        if(!entry.card.has("winner")) put(entry.card,"winner",JSONObject.NULL);
        if(nameCount>=0&&nameCount!=entry.card.optJSONArray("heroNames").length())throw new IOException("player name count mismatch");
        indexPlayers(entry,ids,summary,kda);
        if(upgrades!=null)indexUpgrades(entry,upgrades);
        indexChanges(entry,"aghChanges",aghTracks);
        indexChanges(entry,"ultChanges",ultTracks);
        entry.nativeRevision=nativeInput?NATIVE_REVISION:0;
        return entry;
    }
    private Entry readCached(File file,String id) {
        try {
            JSONObject stored=new JSONObject(prefs.getString("meta:"+id,""));
            JSONObject card=stored.getJSONObject("card");
            if(!id.equals(card.getString("id"))||file.length()!=card.getLong("bytes")||
                file.lastModified()!=stored.getLong("mtime"))return null;
            // Rebuild old indexes from the local export without discarding either
            // the native downgrade guard or the original import timestamp.
            if(stored.optInt("indexVersion")!=INDEX_VERSION||card.optJSONArray("steamIds")==null||
                    card.optJSONArray("kda")==null||card.optJSONArray("teamTags")==null||!card.has("leagueId")){
                Entry rebuilt=prepare(file,false);
                if(!id.equals(rebuilt.id))return null;
                rebuilt.nativeRevision=stored.optInt("nativeRevision");
                setFile(rebuilt,file,card.optLong("importedAt",file.lastModified()));
                persist(rebuilt);
                return rebuilt;
            }
            Entry e=new Entry();e.id=id;
            for(java.util.Iterator<String> keys=card.keys();keys.hasNext();){String key=keys.next();put(e.card,key,card.get(key));}
            e.mtime=stored.getLong("mtime");e.nativeRevision=stored.optInt("nativeRevision");
            JSONArray caps=stored.getJSONArray("capabilities");
            for(int i=0;i<caps.length();i++)e.capabilities.add(caps.getString(i));
            return e;
        }catch(org.json.JSONException|IOException|RuntimeException e){return null;}
    }
    private void persist(Entry e) {
        JSONObject j=new JSONObject();
        put(j,"indexVersion",INDEX_VERSION);
        put(j,"card",e.card);put(j,"mtime",e.mtime);put(j,"nativeRevision",e.nativeRevision);
        put(j,"capabilities",new JSONArray(e.capabilities));
        prefs.edit().putString("meta:"+e.id,j.toString()).apply();
    }
    synchronized void warm(){
        if(loaded)return;
        File[] files;
        try{
            if(!folder.isDirectory()&&!folder.mkdirs())return;
            files=folder.listFiles();
        }catch(SecurityException denied){return;}
        if(files==null)return; // Retry on the next request instead of caching an empty library.
        loaded=true;
        for(File f:files){
            String name=f.getName();
            if(!name.endsWith(".json")||!f.isFile())continue;
            String id=name.substring(0,name.length()-5);
            if(!validId(id))continue;
            Entry e=readCached(f,id);
            if(e==null)try{
                validate(f);
                e=prepare(f,false);
                if(!id.equals(e.id))continue;
                setFile(e,f,f.lastModified());persist(e);
            }catch(IOException|RuntimeException bad){continue;}
            matches.put(id,e);
        }
        if(legacy.isFile()&&!prefs.getBoolean("legacyMigrated",false))try{
            validate(legacy);
            Entry e=prepare(legacy,false);
            if(!matches.containsKey(e.id)&&!file(e.id).exists()){
                long imported=legacy.lastModified();
                if(legacy.renameTo(file(e.id))){
                    setFile(e,file(e.id),imported);matches.put(e.id,e);persist(e);
                    prefs.edit().putBoolean("legacyMigrated",true).apply();
                }
            } else if(matches.containsKey(e.id))prefs.edit().putBoolean("legacyMigrated",true).apply();
        }catch(IOException|RuntimeException ignored){/* Keep unreadable legacy data untouched. */}
    }
    private double resume(Entry e){
        try{return Math.max(0,Math.min(e.card.optDouble("duration",0),
                Double.parseDouble(prefs.getString("resume:"+e.id,"0"))));}
        catch(RuntimeException ignored){return 0;}
    }
    private ArrayList<Entry> ordered(){
        ArrayList<Entry> entries=new ArrayList<>(matches.values());
        Collections.sort(entries,Comparator.<Entry>comparingLong(x->x.card.optLong("importedAt")).reversed()
                .thenComparing(x->x.id));
        return entries;
    }
    synchronized String describe(){
        warm();
        if(!loaded)return "{\"error\":\"library_unavailable\"}";
        long bytes=0;JSONArray cards=new JSONArray();JSONObject root=new JSONObject();
        for(Entry e:ordered()){
            bytes+=e.card.optLong("bytes");
            put(e.card,"resume",resume(e));cards.put(e.card);
        }
        put(root,"matches",cards);put(root,"totalBytes",bytes);return root.toString();
    }
    synchronized boolean contains(String id){warm();return validId(id)&&matches.containsKey(id);}
    synchronized String latest(){warm();ArrayList<Entry> e=ordered();return e.isEmpty()?null:e.get(0).id;}
    synchronized InputStream read(String id)throws IOException{
        if(id==null)id=latest();
        if(!contains(id))throw new IOException("unknown replay");
        return new FileInputStream(file(id));
    }
    synchronized boolean delete(String id){
        if(!contains(id)||!file(id).delete())return false;
        matches.remove(id);prefs.edit().remove("resume:"+id).remove("meta:"+id).apply();return true;
    }
    synchronized void savePosition(String id,double at){
        if(!contains(id)||!Double.isFinite(at))return;
        Entry e=matches.get(id);
        double time=Math.max(0,Math.min(at,e.card.optDouble("duration",0)));
        if(Math.abs(resume(e)-time)<0.05)return;
        prefs.edit().putString("resume:"+id,Double.toString(time)).apply();
    }
    static void sync(File pending)throws IOException{
        try(java.io.RandomAccessFile fd=new java.io.RandomAccessFile(pending,"rw")){ fd.getFD().sync(); }
    }
    synchronized String publish(File pending,Entry entry,String expectedId)throws IOException{
        warm();
        if(expectedId!=null&&!expectedId.equals(entry.id))throw new IOException("different match");
        File dest=file(entry.id);
        Entry old=matches.get(entry.id);
        if(old!=null){
            boolean noLoss=entry.capabilities.containsAll(old.capabilities);
            boolean richer=noLoss&&(entry.capabilities.size()>old.capabilities.size()
                    ||(old.nativeRevision>0&&entry.nativeRevision>old.nativeRevision));
            boolean protectsNative=entry.nativeRevision>=old.nativeRevision;
            if(!noLoss||!protectsNative||(expectedId==null&&!richer))return old.id;
        } else if(dest.exists())throw new IOException("unreadable previous replay");
        // The caller syncs the staged contents; rename never unlinks the old replay first.
        if(!pending.renameTo(dest))throw new IOException("replay storage unavailable");
        setFile(entry,dest,System.currentTimeMillis());
        matches.put(entry.id,entry);persist(entry);
        return entry.id;
    }
    private static boolean safeToken(String value) {
        if (value.length() > 96) return false;
        for (int i=0; i<value.length(); i++) {
            char c=value.charAt(i);
            if (!(c>='a' && c<='z' || c>='A' && c<='Z' || c>='0' && c<='9' || c=='_' || c=='-'))
                return false;
        }
        return true;
    }

    // Disk imports are data, not arbitrary WebView content. The exported format
    // uses numeric fields and short machine identifiers, except separately checked team tags and player names.
    static void inspectValue(JsonReader j, int depth) throws IOException {
        if (depth > 16) throw new IOException("unexpected nesting");
        switch (j.peek()) {
            case BEGIN_ARRAY:
                j.beginArray();
                while (j.hasNext()) inspectValue(j,depth+1);
                j.endArray();
                break;
            case BEGIN_OBJECT:
                j.beginObject();
                while (j.hasNext()) {
                    if (!safeToken(j.nextName())) throw new IOException("invalid key");
                    inspectValue(j,depth+1);
                }
                j.endObject();
                break;
            case STRING:
                if (!safeToken(j.nextString())) throw new IOException("invalid data string");
                break;
            case NUMBER:
                if (!Double.isFinite(j.nextDouble())) throw new IOException("invalid number");
                break;
            case NULL: j.nextNull(); break;
            case BOOLEAN: j.nextBoolean(); break;
            default: throw new IOException("invalid value");
        }
    }

    static void validate(File file) throws IOException {
        Set<String> required = new HashSet<>();
        ReplayEncoding encoding=new ReplayEncoding();
        int players=0;
        double duration=0;
        try (JsonReader j = new JsonReader(new BufferedReader(new InputStreamReader(new FileInputStream(file),StandardCharsets.UTF_8)))) {
            j.setLenient(false);
            j.beginObject();
            while (j.hasNext()) {
                String key = j.nextName();
                if (!safeToken(key) || !required.add(key)) throw new IOException("invalid or duplicate field");
                switch (key) {
                    case "schema":
                        if (j.peek() != JsonToken.NUMBER || j.nextInt() != 1) throw new IOException("schema mismatch");
                        break;
                    case "id":
                        if (j.peek() != JsonToken.STRING || !ReplayLibrary.validId(j.nextString())) throw new IOException("invalid id");
                        break;
                    case "duration":
                        if (j.peek() != JsonToken.NUMBER) throw new IOException("invalid duration");
                        duration = j.nextDouble();
                        if (!(duration > 0 && duration <= 24 * 60 * 60)) throw new IOException("invalid duration");
                        break;
                    case "heroNames":
                        j.beginArray();
                        int n = 0;
                        while (j.hasNext()) {
                            if (++n > 32 || j.peek() != JsonToken.STRING || !j.nextString().matches("[a-zA-Z_0-9-]{1,96}"))
                                throw new IOException("invalid hero");
                        }
                        j.endArray();
                        if (n < 1) throw new IOException("missing hero");
                        players=n;
                        break;
                    case "steamIds": accounts(j);break;
                    case "playerNames": playerNames(j,null);break;
                    case "aghanimUpgrades": aghanimUpgrades(j);break;
                    case "aghChanges": changes(j,true);break;
                    case "ultChanges": changes(j,false);break;
                    case "teamTags": tags(j);break;
                    case "leagueId": league(j);break;
                    case "kda": if(j.peek()==JsonToken.NULL)j.nextNull();else stats(j,false);break;
                    case "frameDeltas":
                        if(ReplayEncoding.number(j,key)!=1)throw new IOException("unsupported frame encoding");
                        break;
                    case "battle": encoding.battle(j);break;
                    case "creeps": encoding.creeps(j);break;
                    case "frames": encoding.frames(j);break;
                    case "purchases":
                    case "extraDamage":
                    case "permanentBuffs":
                    case "objectives":
                    case "skillUpgrades":
                    case "support":
                    case "killsByOpponent":
                    case "summary":
                    case "events":
                    case "scores":
                    case "teams":
                        if (j.peek() != JsonToken.BEGIN_ARRAY) throw new IOException("invalid array");
                        inspectValue(j,1);
                        break;
                    default:
                        inspectValue(j,1);
                }
            }
            j.endObject();
            encoding.check(required.contains("frameDeltas"),players,duration);
            if (j.peek() != JsonToken.END_DOCUMENT || !required.contains("id")
                || !required.contains("schema") || !required.contains("duration") || !required.contains("heroNames")
                || !required.contains("teams") || !required.contains("frames")
                || !required.contains("events") || !required.contains("scores") || !required.contains("summary")) throw new IOException("invalid replay schema");
        }catch(IllegalStateException|NumberFormatException err){
            throw new IOException("invalid replay encoding",err);
        }
    }

}
