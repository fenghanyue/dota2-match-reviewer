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
                System.out.println("imported actual "+e.id+" "+e.card.getJSONArray("scores")+" "+e.capabilities);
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
        if(args.length>0)realFixtures(args);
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
