package io.github.fenghanyue.dotareplay;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.Debug;
import android.os.SystemClock;
import android.util.Log;
import android.view.ViewGroup;
import android.webkit.WebView;
import java.io.*;
import java.lang.reflect.Proxy;
import java.math.BigInteger;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;

/** Test-only instrumentation for the real offline MainActivity. Use an
 * isolated AVD and a throw-away local certificate (run-battle-device.sh). */
public class BattleDevice extends Instrumentation {
    private Bundle arguments;
    private static final String TAG="ReplayTest";
    private long start;
    private long peak;
    private WebView web;

    @Override public void onCreate(Bundle args){arguments=args;start();}
    private void report(String what){
        long pss=Debug.getPss();
        peak=Math.max(peak,pss);
        Log.i(TAG,(SystemClock.elapsedRealtime()-start)+"ms "+what+" pss="+pss+"KiB");
    }
    private String js(String expression)throws Exception{
        ArrayBlockingQueue<String> q=new ArrayBlockingQueue<>(1);
        runOnMainSync(()->web.evaluateJavascript(expression,s->q.add(s==null?"null":s)));
        String result=q.poll(600,TimeUnit.SECONDS);
        if(result==null)throw new IOException("WebView timeout "+expression);
        return result;
    }
    private void parse(File raw,File output)throws Exception{
        // Keep the harness independent of native parser dependencies.
        Class<?> parser=Class.forName("io.github.fenghanyue.dotareplay.ReplayDemImporter");
        Class<?> callback=Class.forName(parser.getName()+"$Progress");
        long[] last={0};
        Object progress=Proxy.newProxyInstance(callback.getClassLoader(),new Class[]{callback},(proxy,method,args)->{
            long now=SystemClock.elapsedRealtime();
            if(now-last[0]>10000){
                report(args[0]+" "+args[1]+"/"+args[2]);
                last[0]=now;
            }
            return null;
        });
        parser.getMethod("export",File.class,File.class,callback).invoke(null,raw,output,progress);
    }
    private void exercise()throws Exception{
        Context app=getTargetContext();
        ReplayLibrary library=ReplayLibrary.get(app.getFilesDir(),app.getSharedPreferences("replay-library",0));
        boolean legacy="true".equals(arguments.getString("legacy"));
        String id=arguments.getString("stored");
        if(id==null||id.isEmpty())id=installFixture(app,library,legacy);
        else if(!ReplayLibrary.validId(id)||!library.contains(id))throw new IOException("Unknown test fixture");
        // The import job can verify all three files before restarting the
        // app. The next instrumentation process opens the persisted entry.
        if(!"true".equals(arguments.getString("importOnly")))exerciseWebView(app,id,legacy);
    }
    private static String digest(File output)throws Exception{
        MessageDigest sha=MessageDigest.getInstance("SHA-256");
        try(InputStream in=new FileInputStream(output)){
            byte[] buffer=new byte[65536];
            int n;
            while((n=in.read(buffer))!=-1)sha.update(buffer,0,n);
        }
        return String.format(Locale.ROOT,"%064x",new BigInteger(1,sha.digest()));
    }
    private String installFixture(Context app,ReplayLibrary library,boolean legacy)throws Exception{
        File dir=app.getCacheDir(),payload=new File(dir,"fixture.dat"),output=new File(dir,"fixture.json");
        boolean raw="true".equals(arguments.getString("raw"));
        report("copy");
        try(InputStream in=getContext().getAssets().open("fixture.dat");
            OutputStream out=new FileOutputStream(raw?payload:output)){
            byte[] buffer=new byte[65536];
            long copied=0,limit=raw?ReplaySource.MAX_BYTES:ReplaySource.MAX_REPLAY_JSON_BYTES;
            int n;
            while((n=in.read(buffer))!=-1){
                if((copied+=n)>limit)throw new IOException("Fixture exceeds Android import limit "+limit);
                out.write(buffer,0,n);
            }
        }
        if(raw){
            report("start DEM");
            try{parse(payload,output);}finally{payload.delete();}
        }
        report("validate "+output.length());
        // Both jobs print the bytes they actually read. Cross-check the
        // APK parser against the desktop exporter, including event order.
        String actual=digest(output),expected=arguments.getString("sha256");
        report("replay sha256 "+actual);
        if(expected!=null&&!actual.equals(expected)){
            throw new IOException("Desktop replay "+expected+" differs from Android replay "+actual);
        }
        ReplayLibrary.validate(output);
        report("index");
        ReplayLibrary.Entry entry=ReplayLibrary.prepare(output,raw);
        if(entry.capabilities.contains("battle:1")==legacy)throw new IOException("Unexpected battle capability");
        if(entry.capabilities.contains("creeps:1")==legacy)throw new IOException("Unexpected map unit capability");
        ReplayLibrary.sync(output);
        library.publish(output,entry,entry.id);
        report("published "+entry.id);
        return entry.id;
    }
    private void exerciseWebView(Context app,String id,boolean legacy)throws Exception{
        Activity activity=startActivitySync(new Intent().setClassName(app,app.getPackageName()+".MainActivity")
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        runOnMainSync(()->web=(WebView)((ViewGroup)activity.findViewById(android.R.id.content)).getChildAt(0));
        String replay="https://dota-replay.local/replay.html?source=import&matchId="+id+"&t=1848.565";
        report("load WebView "+WebView.getCurrentWebViewPackage().versionName);
        // Let the normal cold launch finish before navigating to the
        // recording. Avoid racing the WebView's first document load.
        long limit=SystemClock.elapsedRealtime()+240000;
        while(!"true".equals(js("location.pathname==='/library.html'&&document.readyState==='complete'"))){
            if(SystemClock.elapsedRealtime()>limit)throw new IOException("library startup timeout");
            SystemClock.sleep(100);
        }
        report("library ready");
        long load=SystemClock.elapsedRealtime();
        runOnMainSync(()->web.loadUrl(replay));
        long deadline=load+1200000;
        while(!"true".equals(js("!!document.querySelector('#roster button')"))){
            if(SystemClock.elapsedRealtime()>deadline)throw new IOException("load failure "+js("document.querySelector('#card')?.textContent"));
            SystemClock.sleep(100);
        }
        report("ready in "+(SystemClock.elapsedRealtime()-load)+"ms "+
            js("[innerWidth,innerHeight,devicePixelRatio,document.querySelectorAll('#roster button').length]"));
        double window=Double.parseDouble(arguments.getString("seconds","2476"));
        if(!Double.isFinite(window)||window<0)throw new IOException("Invalid benchmark window");
        org.json.JSONObject tests=new org.json.JSONObject(asset("device-checks.json"));
        String result=js("(()=>{stop();setView('all');seek(1848.565);"+
                "const enhanced=typeof battle!=='undefined'&&!!battle?.enhanced;"+
                "if(enhanced==="+legacy+")return 'FAIL feature';"+
                "const scene=enhanced&&battle.at(seekTime,view),all=scene&&[scene.cards[0]?.count,scene.areas.length,"+
                "scene.flights.length,scene.hits.length,document.querySelectorAll('.mapState.state0').length];"+
                tests.getString("initial")+
                "const cost=f=>{const t=performance.now();for(let i=0;i<10;i++){seek(f(i));void document.body.offsetWidth}"+
                "return Math.round((performance.now()-t)*10)/100};"+
                "const drag=cost(i=>(i*757.28)%data.duration),frame=cost(i=>Math.min("+window+",data.duration-2)+i/30);"+
                "setView('rad');seek(1843.7);setView('all');seek(1848.565);"+
                "if(document.body.scrollWidth>innerWidth||document.querySelectorAll('#roster button').length!==10)return 'FAIL layout';"+
                "return 'PASS '+all+' seek(ms)='+drag+' frame(ms)='+frame})()");
        report(result);
        if(!result.startsWith("\"PASS"))throw new IOException(result);
        if(!legacy){
            checkMapTiles();checkMapUnits();
            checkPhase(tests.getJSONArray("before"),id);
        }
        checkPlayback(window);
        if(!legacy)checkPhase(tests.getJSONArray("after"),id);
        runOnMainSync(activity::finish);
    }

    // Source-specific rules are packaged with the test APK only. Inputs and
    // results travel through the same WebView as the public offline player.
    private void checkPhase(org.json.JSONArray suites,String id)throws Exception{
        for(int i=0;i<suites.length();i++){
            org.json.JSONObject suite=suites.getJSONObject(i);
            if(suite.has("match")&&!id.equals(suite.getString("match")))continue;
            String body=suite.getString("script");
            if(suite.has("file"))body+=org.json.JSONObject.quote(asset(suite.getString("file")))+")";
            String result=js(body);
            report(result);
            if(!result.startsWith("\"PASS "+suite.getString("label")))throw new IOException(result);
            if(suite.has("repeat"))checkRepeatedSeeks(suite.getJSONObject("repeat"));
        }
    }
    private void checkRepeatedSeeks(org.json.JSONObject repeat)throws Exception{
        checkPlayback(repeat.getDouble("window"));
        for(int pass=1;pass<=repeat.getInt("passes");pass++){
            String count=js(repeat.getString("count"));
            if(Integer.parseInt(count)!=repeat.getInt("expected"))throw new IOException(repeat.getString("fail")+pass);
            report(repeat.getString("report")+pass+" visible="+count);
        }
        js(repeat.getString("restore"));
    }
    // These short DEM extracts live only in the instrumentation APK.
    // Use the installed player's own decoder after timing the full match.
    private String asset(String file)throws IOException{
        ByteArrayOutputStream fixture=new ByteArrayOutputStream();
        try(InputStream in=getContext().getAssets().open(file)){
            byte[] bytes=new byte[8192];
            int n;
            while((n=in.read(bytes))!=-1)fixture.write(bytes,0,n);
        }
        return fixture.toString("UTF-8");
    }
    private void checkMapTiles()throws Exception{
        String started=js(asset("tiles.js"));
        if(!"true".equals(started))throw new IOException(started);
        long deadline=SystemClock.elapsedRealtime()+90000;
        String result;
        while("null".equals(result=js("window.tileResult"))){
            if(SystemClock.elapsedRealtime()>deadline)throw new IOException("map tile timeout");
            SystemClock.sleep(100);
        }
        report(result);
        if(!result.startsWith("\"PASS"))throw new IOException(result);
    }
    private void checkMapUnits()throws Exception{
        String result=js(asset("units.js"));
        report(result);
        if(!result.startsWith("\"PASS"))throw new IOException(result);
    }
    // Count updates of the real play loop separately from fixed 30 Hz steps.
    // Only time player work plus layout within each update, excluding waits.
    private void checkPlayback(double window)throws Exception{
        String started=js("(()=>{stop();seek(Math.max(0,Math.min("+window+",endTime()-6)));"+
                "const draw=seek,start=seekTime,cost=[];window.testRun=null;"+
                "seek=(...args)=>{const t=performance.now();draw(...args);void document.body.offsetWidth;"+
                "cost.push(performance.now()-t)};const began=performance.now();play();"+
                "setTimeout(()=>{stop();seek=draw;cost.sort((a,b)=>a-b);"+
                "const q=p=>cost[Math.floor((cost.length-1)*p)]?.toFixed(2);"+
                "const rate=cost.length*1000/(performance.now()-began);"+
                "window.testRun=cost.length&&seekTime>start?"+
                "'PASS updates='+cost.length+' median(ms)='+q(.5)+' p95(ms)='+q(.95)+' updates/s='+rate.toFixed(2):'FAIL playback';" +
                "},6000);return true})()");
        if(!"true".equals(started))throw new IOException("Could not start playback");
        long deadline=SystemClock.elapsedRealtime()+120000;
        SystemClock.sleep(6000);
        String result;
        while("null".equals(result=js("window.testRun"))){
            if(SystemClock.elapsedRealtime()>deadline)throw new IOException("Playback timeout");
            SystemClock.sleep(100);
        }
        report(result);
        if(!result.startsWith("\"PASS"))throw new IOException(result);
    }
    @Override public void onStart(){
        Bundle results=new Bundle();
        start=SystemClock.elapsedRealtime();
        try{
            exercise();
            results.putString("result","PASS sample peak PSS "+peak+" KiB");
            finish(Activity.RESULT_OK,results);
        }catch(Throwable err){
            Log.e(TAG,"FAIL",err);
            results.putString("result",Log.getStackTraceString(err));
            finish(Activity.RESULT_CANCELED,results);
        }
    }
}
