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
    private static final int NATIVE_REVISION=1;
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
        try(JsonReader j=new JsonReader(new BufferedReader(new InputStreamReader(new FileInputStream(data),StandardCharsets.UTF_8),65536))){
            j.beginObject();
            while(j.hasNext()){
                String key=j.nextName();
                switch(key){
                    case "id": entry.id=j.nextString();put(entry.card,key,entry.id);break;
                    case "duration": {double v=j.nextDouble();if(!(v>0&&v<=86400))throw new IOException("invalid duration");put(entry.card,key,v);break;}
                    case "heroNames": put(entry.card,key,list(j,true));break;
                    case "teams":
                    case "scores": put(entry.card,key,list(j,false));break;
                    case "winner": if(j.peek()==JsonToken.NUMBER)put(entry.card,key,j.nextInt());else j.skipValue();break;
                    case "mapBuild":
                        if(j.peek()==JsonToken.STRING){
                            String build=j.nextString();
                            if(build.equals("dota_v7053")||build.equals("dota_v7054"))entry.capabilities.add("map:"+build);
                        }else j.skipValue();
                        break;
                    case "frames": frameCapabilities(j,entry.capabilities);break;
                    default:
                        if(j.peek()==JsonToken.BEGIN_ARRAY && (key.endsWith("Events")||key.equals("wards")||key.equals("fountains"))) {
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
        entry.nativeRevision=nativeInput?NATIVE_REVISION:0;
        return entry;
    }
    private Entry readCached(File file,String id) {
        try {
            JSONObject stored=new JSONObject(prefs.getString("meta:"+id,""));
            JSONObject card=stored.getJSONObject("card");
            if(!id.equals(card.getString("id"))||file.length()!=card.getLong("bytes")||
                file.lastModified()!=stored.getLong("mtime"))return null;
            Entry e=new Entry();e.id=id;
            for(java.util.Iterator<String> keys=card.keys();keys.hasNext();){String key=keys.next();put(e.card,key,card.get(key));}
            e.mtime=stored.getLong("mtime");e.nativeRevision=stored.optInt("nativeRevision");
            JSONArray caps=stored.getJSONArray("capabilities");
            for(int i=0;i<caps.length();i++)e.capabilities.add(caps.getString(i));
            return e;
        }catch(org.json.JSONException|RuntimeException e){return null;}
    }
    private void persist(Entry e) {
        JSONObject j=new JSONObject();
        put(j,"card",e.card);put(j,"mtime",e.mtime);put(j,"nativeRevision",e.nativeRevision);
        put(j,"capabilities",new JSONArray(e.capabilities));
        prefs.edit().putString("meta:"+e.id,j.toString()).apply();
    }
    synchronized void warm(){
        if(loaded)return;
        if(!folder.isDirectory()&&!folder.mkdirs())return;
        loaded=true;
        File[] files=folder.listFiles();
        if(files!=null)for(File f:files){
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
    // uses only numeric fields and short machine identifiers (no user strings).
    private static void inspectValue(JsonReader j, int depth) throws IOException {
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
                        double duration = j.nextDouble();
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
                        break;
                    case "frames":
                        j.beginArray();
                        if (!j.hasNext()) throw new IOException("no replay frames");
                        while (j.hasNext()) {
                            if (j.peek() != JsonToken.BEGIN_ARRAY) throw new IOException("invalid frame");
                            inspectValue(j,1);
                        }
                        j.endArray();
                        break;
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
            if (j.peek() != JsonToken.END_DOCUMENT || !required.contains("id")
                || !required.contains("schema") || !required.contains("duration") || !required.contains("heroNames")
                || !required.contains("teams") || !required.contains("frames")
                || !required.contains("events") || !required.contains("scores") || !required.contains("summary")) throw new IOException("invalid replay schema");
        }
    }

}
