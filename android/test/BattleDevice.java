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
        String result=js("(()=>{stop();setView('all');seek(1848.565);"+
                "const enhanced=typeof battle!=='undefined'&&!!battle?.enhanced;"+
                "if(enhanced==="+legacy+")return 'FAIL feature';"+
                "const scene=enhanced&&battle.at(seekTime,view),all=scene&&[scene.cards[0]?.count,scene.areas.length,"+
                "scene.flights.length,scene.hits.length,document.querySelectorAll('.mapState.state0').length];"+
                "if(enhanced&&data.id=='9165034472'&&(all[0]!==5||all[4]!==5))return 'FAIL '+all;"+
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
            if(id.equals("9169526277")||id.equals("9167647966")||id.equals("9169723650"))checkSplitWolvesSongs();
            if(id.equals("9169469888")||id.equals("9166249957")||id.equals("9170099995")||id.equals("9169039960"))checkHeroCues();
            if(java.util.Arrays.asList("9165034472","9166999913","9169591966","9169499895",
                    "9166249949","9167099869","9166249993","9165559999","9166639742",
                    "9167618065","9166828402","9166189874","9167119976","9166522960").contains(id))checkBattleHeroes();
        }
        checkPlayback(window);
        if(!legacy&&id.equals("9169723650"))checkGlaives();
        if(!legacy){checkConnections();checkBlocks();checkAim();}
        if(!legacy&&id.equals("9165034472")){checkInvoker();checkAuras();checkStances();}
        runOnMainSync(activity::finish);
    }
    private void checkHeroCues()throws Exception{
        String result=js("""
            (()=>{
              stop();setView('all');
              const at=t=>{seek(t);return battle.at(seekTime,view)};
              if(data.id=='9169469888'){
                const swap=at(1547.38).sunders[0];
                if(swap?.source?.health?.join()!=='37,100'||swap?.dest?.health?.join()!=='100,36')
                  return 'FAIL Sunder';
                if(at(1553.56).replicas.length||at(1750.4).replicas.filter(q=>q.meta).length!==3)
                  return 'FAIL reflection / images';
                setView('rad');
                if(at(1547.38).sunders.length)return 'FAIL hidden Sunder';
                setView('all');
              }
              if(data.id=='9166249957'){
                const ship='kunkka_ghostship',boats=t=>at(t).flights.filter(f=>f.key===ship);
                if(boats(1218.93).length!==2||boats(3484.55).filter(f=>f.stolen).length!==2)
                  return 'FAIL Ghostship hulls';
                for(const t of [2657.06,2657.8,2657.06]){
                  const got=at(t).spellSteals;
                  if(t===2657.8?got.length:got.length!==1||got[0].key!==ship)return 'FAIL Spell Steal '+t;
                }
                setView('dire');
                if(at(1585.8).areas.some(z=>z.key==='kunkka_torrent'&&!z.stolen))
                  return 'FAIL enemy Torrent warning';
                setView('all');
                for(const [time,n] of [[3610.45,3],[3610.84,2],[3613.17,1],[3616.18,0],[3610.45,3]]){
                  const s=at(time);
                  if(s.grips.length!==n||[...s.baneStates.values()].filter(m=>m.type==='grip').length!==+!!n)
                    return 'FAIL grip '+time;
                }
                if(!at(3933.17).baneTransfers.length)return 'FAIL Nightmare transfer';
              }
              if(data.id=='9170099995'){
                const s=at(1329.7);
                for(const k of ['jakiro_ice_path','jakiro_macropyre'])
                  if(!s.areas.some(z=>z.key===k&&z.axis))return 'FAIL '+k;
                if([...s.badges.values()].flat().filter(m=>m.detail==='jakiro-stun').length!==4)
                  return 'FAIL Ice Path targets';
              }
              if(data.id=='9169039960'){
                for(const [time,burn] of [[165.16,false],[166.15,true]]){
                  const marks=[...at(time).brewStates.values()];
                  if(marks.length!==2||marks.some(m=>m.burning!==burn))return 'FAIL brew '+time;
                }
                if(at(697.82).brewSpirits[0]?.units.length!==3||at(712.067).brewSpirits.length)
                  return 'FAIL Primal Split';
              }
              return 'PASS hero cues '+data.id;
            })()
            """);
        report(result);
        if(!result.startsWith("\"PASS hero cues"))throw new IOException(result);
    }
    private void checkSplitWolvesSongs()throws Exception{
        String result=js("""
            (()=>{
              stop();setView('all');setZoom(8);
              const at=t=>{seek(t);return battle.at(seekTime,view)};
              if(data.id=='9169526277'){
                for(const [time,radius] of [[2462.1,369],[2465,414],[2471,459],[2473,0],[2465,414]]){
                  const warnings=at(time).splitEarth.filter(z=>z.warning);
                  if(warnings.length!==Number(!!radius)||radius&&warnings[0].radius!==radius)
                    return 'FAIL Split Earth warning '+time;
                }
              }
              if(data.id=='9167647966'){
                const howl=at(1390.2).casts.find(c=>c.key==='lycan_howl');
                if(howl?.scope!=='全图')return 'FAIL Howl during Dark Ascension';
                for(const [time,count] of [[2157.4,1],[2158.3,2],[2176.2,1],[2183.2,0],[2158.3,2]]){
                  if(at(time).wolfForms.filter(f=>!f.prep).length!==count)return 'FAIL wolf forms '+time;
                }
              }
              if(data.id=='9169723650'){
                for(const [time,second] of [[1845.1,'good_vibrations'],[1846.1,'good_vibrations'],
                                             [1847.1,'double_time'],[1845.1,'good_vibrations']]){
                  const pulses=at(time).songs;
                  if(pulses.length!==1||pulses[0].keys.length!==2||
                     !['fight_song',second].every(k=>pulses[0].keys.includes('largo_song_'+k)))
                    return 'FAIL duet '+time;
                }
              }
              setZoom(1);
              return 'PASS split, wolves or songs '+data.id;
            })()
            """);
        report(result);
        if(!result.startsWith("\"PASS split, wolves or songs"))throw new IOException(result);
    }
    private void checkInvoker()throws Exception{
        String result=js("""
            (()=>{
              stop();setView('all');selectHero(data.heroNames.indexOf('invoker'));
              const orbs=t=>{
                seek(t);
                return [...document.querySelectorAll('#card .orb small')].map(e=>e.textContent).join('');
              };
              const last=()=>document.querySelector('#card .lastInvoke');
              if(orbs(0)!=='火火火'||orbs(46.599)!=='火火火'||orbs(46.6)!=='火火冰')return 'FAIL opening orbs';
              seek(47.599);if(last())return 'FAIL early invocation';
              seek(47.6);
              if(!last()?.textContent.includes('熔炉精灵')||
                 !document.querySelector('#card .skills [aria-label^="熔炉精灵"]'))return 'FAIL invoked slot';
              if(orbs(2494.267)!=='冰雷火'||!last()?.ariaLabel.includes('冰冰雷 · 幽灵漫步'))return 'FAIL packet order';
              setView('dire');if(last())return 'FAIL enemy invocation';
              setView('rad');seek(2494.8);last().click();
              const jump=document.querySelector('#sheet [data-a="goto:2494.267"]');
              if(!jump)return 'FAIL invoke detail';
              jump.click();
              if(seekTime!==2494.267||orbs(0)!=='火火火'||last())return 'FAIL rewind';
              return 'PASS Invoker';
            })()
            """);
        report(result);
        if(!result.startsWith("\"PASS Invoker"))throw new IOException(result);
    }
    private void checkAuras()throws Exception{
        String result=js("""
            (()=>{
              stop();setView('all');selectHero(data.heroNames.indexOf('invoker'));
              const heal=t=>{
                seek(t);
                return [...document.querySelectorAll('#card .statusIcon')].find(b=>JSON.parse(b.dataset.status).from===2022);
              };
              if(heal(2021.999)||!heal(2022)||heal(2022.5)?.querySelector('.statusTimer'))return 'FAIL aura start';
              if(!heal(2027.866)||heal(2027.867))return 'FAIL Healing Ward linger';
              heal(2026).click();
              const start=document.querySelector('#sheet [data-a="goto:2022"]');
              if(!start)return 'FAIL aura detail';
              start.click();if(seekTime!==2022)return 'FAIL aura seek';
              const key='item_berserkers_sabatons';
              battle.p.overrides['item:'+key]=true;
              selectHero(data.heroNames.indexOf('legion_commander'));
              const on=t=>{seek(t);return document.querySelector('#card .toggleOn')};
              const mark=()=>battle.at(seekTime,view).toggles.some(c=>c.key===key);
              if(on(2714.466)||!on(2714.467)||mark())return 'FAIL switch start';
              if(!on(2715.917)||!mark())return 'FAIL switch after item cue';
              battle.p.overrides['item:'+key]=false;
              if(!on(data.duration)||mark())return 'FAIL switch filters';
              delete battle.p.overrides['item:'+key];
              if(on(2714)||mark())return 'FAIL switch rewind';
              return 'PASS Auras';
            })()
            """);
        report(result);
        if(!result.startsWith("\"PASS Auras"))throw new IOException(result);
    }
    // These short DEM extracts live only in the instrumentation APK.
    // Use the installed player's own decoder after timing the full match.
    private String fixture(String file)throws IOException{
        ByteArrayOutputStream fixture=new ByteArrayOutputStream();
        try(InputStream in=getContext().getAssets().open(file)){
            byte[] bytes=new byte[8192];
            int n;
            while((n=in.read(bytes))!=-1)fixture.write(bytes,0,n);
        }
        return org.json.JSONObject.quote(fixture.toString("UTF-8"));
    }
    private void checkStances()throws Exception{
        String result=js("""
            (raw=>{
              const samples=JSON.parse(raw);
              if(samples.length!==3)return 'FAIL stance fixtures';
              for(const [i,d] of samples.entries()){
                const [key]=d.battle.names,rows=d.heroNames.map(()=>[]);
                packSourceToggles(d,rows);
                const m=BattleIndex.create(d,rows,[],[]),actor=d.battle.casts[0][2];
                const team=d.teams[actor]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
                BattleIndex.select(m.p,'skill','all');
                const on=(t,side='all')=>m.at(t,side).toggles.some(x=>x.key===key&&x.actor===actor);
                const cue=(t,flag,side='all')=>m.at(t,side).casts.some(x=>x.key===key&&x.actor===actor&&x.toggle===flag);
                const [open,start,end]=[[0,0,39.6],[551.8,552.56,556.367],[880.467,881.227,885.733]][i];
                const state=rows[actor].find(s=>s.skill===key&&s.switchSerial!=null);
                if(!state||state.from!==open||state.end!==end)return 'FAIL state '+key;
                if(i===0){
                  if(!on(start)||!on(end-.001,team)||on(end)||on(start,enemy))return 'FAIL interval '+key;
                  if(m.at(0,'all').casts.length)return 'FAIL opening cast';
                }else{
                  if(on(start)||on(end-.001,team)||on(end)||on(start,enemy))return 'FAIL hidden toggle '+key;
                  if(!cue(open,8,team)||!cue(end,16,team))return 'FAIL switch cue '+key;
                  if(cue(open,8,enemy)||cue(end,16,enemy))return 'FAIL private cue '+key;
                }
              }
              return 'PASS Stances';
            })(
            """+fixture("stances.json")+")");
        report(result);
        if(!result.startsWith("\"PASS Stances"))throw new IOException(result);
    }
    private void checkBattleHeroes()throws Exception{
        String result=js("""
            (()=>{
              stop();setView('all');setZoom(8);
              const at=t=>{seek(t);return battle.at(seekTime,view)};
              if(data.id=='9165034472'){
                const rain=t=>at(t).areas.filter(a=>a.key==='sniper_shrapnel');
                if(rain(519.5).length!==3||rain(529.467).length||rain(516).length!==2)return 'FAIL Shrapnel';
                if(at(418.933).crosshairs.length!==1||at(419.933).aimBars.length||at(1184).crosshairs.length)
                  return 'FAIL Assassinate';
                setView('rad');
                if(at(418.933).crosshairs.length||at(418.933).aimBars.length!==1)return 'FAIL enemy crosshair';
              }
              if(data.id=='9165559999'){
                const bounce=()=>at(91.233).flights.filter(f=>f.key==='luna_moon_glaive').length;
                if(bounce())return 'FAIL passive filter';
                BattleIndex.select(battle.p,'skill','all');
                if(!bounce())return 'FAIL passive playback';
                BattleIndex.select(battle.p,'skill','default');
                const stun=t=>[...at(t).badges.values()].flat().filter(m=>m.detail==='luna-stun').length;
                const beam=t=>at(t).hits.filter(h=>h.luna).map(h=>h.key).join();
                if(beam(519.1)!=='luna_eclipse'||stun(519.1)||beam(519.9)!=='luna_lucent_beam'||
                   stun(519.9)!==1||stun(520.467)||beam(521.6)!=='luna_eclipse')return 'FAIL Lucent Beam';
                const shield=t=>at(t).mars.filter(m=>m.kind==='shield').length;
                if(shield(2145.1)||shield(2145.2)!==1||shield(2149.833)||shield(2148)!==1)return 'FAIL Bulwark';
              }
              if(data.id=='9166639742'){
                const circles=t=>at(t).areas.filter(a=>a.luna).map(a=>a.key).sort().join();
                if(circles(1431.6)!=='luna_eclipse'||circles(1433)!=='luna_eclipse,luna_lunar_orbit'||
                   circles(1436.967)!=='luna_lunar_orbit')return 'FAIL lunar circles';
              }
              if(data.id=='9167618065'){
                const marks=(t,k)=>at(t).magnus.filter(m=>m.kind===k&&!m.ended);
                if(marks(2175.1,'ring')[0]?.count!==4||marks(2176.5,'carry').length!==3||
                   marks(2177.5,'carry').length||marks(2176.5,'carry').length!==3)return 'FAIL Skewer';
              }
              if(data.id=='9166828402'){
                const wave=t=>at(t).flights.find(f=>f.magnusWave);
                if(wave(2865.3)?.returning!==false||!wave(2866.4)?.returning||wave(2866.8))
                  return 'FAIL Shockwave';
              }
              if(data.id=='9167119976'){
                const axe=(t,key)=>at(t).magnus.some(m=>m.kind===key&&!m.ended&&data.heroNames[m.target]==='axe');
                if(!axe(1427.967,'toss')||axe(1428.133,'toss')||!axe(1428.133,'carry')||
                   !axe(1428.2,'stun')||axe(1428.9,'stun')||!axe(1428.9,'carry')||axe(1429.367,'carry'))
                  return 'FAIL Horn Toss to Skewer';
              }
              if(data.id=='9166522960'){
                const carried=t=>at(t).magnus.filter(m=>m.kind==='carry'&&!m.ended);
                if(carried(1425.034).length!==1||carried(1426.4).length!==1||carried(1426.733).length||
                   carried(1523.267).length||!at(1523.267).magnus.some(m=>m.kind==='touch'))
                  return 'FAIL Shard Skewer';
              }
              if(data.id=='9166189874'){
                const pins=t=>at(t).mars.filter(m=>m.kind==='pin').length;
                if(at(3106.2).flights.filter(f=>f.mars).length!==1||pins(3106.4)!==2||
                   pins(3106.6)!==1||pins(3107.067)||pins(3106.4)!==2)return 'FAIL Spear of Mars';
              }
              if(data.id=='9166249949'){
                const link=t=>at(t).connections.some(m=>m.key==='razor_static_link');
                const field=t=>at(t).areas.find(m=>m.key==='razor_plasma_field');
                if(!link(52.9)||link(53.333)||!link(52.9))return 'FAIL Static Link';
                if(field(136.8)?.returning!==false||!field(137.9)?.returning)return 'FAIL Plasma Field';
                if(![...at(548.4).skillTimers.values()].some(m=>m.key==='razor_eye_of_the_storm'&&m.remaining===22000))
                  return 'FAIL Eye of the Storm';
              }
              if(data.id=='9167099869'){
                const during=at(1055.433),after=at(1055.467),skill='riki_tricks_of_the_trade';
                if(!during.channels.some(x=>x.key===skill)||!during.areas.some(x=>x.key===skill)||
                   !after.areas.some(x=>x.key==='riki_smoke_screen')||after.areas.some(x=>x.key===skill)||
                   after.channels.some(x=>x.key===skill)||!at(1054.733).hits.some(h=>h.at===1054733&&h.key===skill))
                  return 'FAIL Tricks of the Trade';
              }
              if(data.id=='9166249993'){
                const strike=t=>at(t).areas.find(a=>a.key==='lina_light_strike_array');
                const beam=t=>at(t).areas.some(a=>a.key==='lina_laguna_blade');
                if(!at(1127.533).flights.some(f=>f.key==='lina_dragon_slave'&&f.cone[3]<f.cone[2]))
                  return 'FAIL Dragon Slave';
                if(!strike(1671.4)?.warning||strike(1671.733)?.warning!==false||
                   [...at(1671.8).badges.values()].flat().filter(m=>m.detail==='lina-stun').length!==2)
                  return 'FAIL Light Strike Array';
                if(!beam(642)||!at(642.2).hits.some(h=>h.key==='lina_laguna_blade'&&h.amount===254)||!beam(642))
                  return 'FAIL Laguna Blade';
              }
              if(data.id=='9166999913'){
                const seats=t=>at(t).snowballs[0]?.passengers.length||0;
                if(seats(9.7)!==1||seats(9.9)!==2||seats(10.49)!==3||seats(11.1)||seats(10.49)!==3)
                  return 'FAIL Snowball';
                if(!at(86.4).areas.some(a=>a.key==='tusk_ice_shards'&&a.stones.length===7))
                  return 'FAIL Ice Shards';
              }
              if(data.id=='9169591966'){
                const wards=t=>at(t).plagueWards.filter(w=>[2247982,11029025,14241151,16681164].includes(w.handle));
                if(wards(2037.65).length!==2||wards(2037.89).length!==4||wards(2077.7).length||wards(2037.89).length!==4)
                  return 'FAIL Shard wards';
              }
              if(data.id=='9169499895'){
                const lines=at(2779.21).plagueLines;
                if(lines.length!==6||lines.some(l=>l.source!==4770041)||at(2779.76).plagues.size!==6||
                   !at(2783.36).plagueLines.some(l=>l.source===3278972&&l.handle===4457979)||
                   at(2788.5).plagueLines.length||at(2779.21).plagueLines.length!==6)return 'FAIL Plague spread';
              }
              setView('all');setZoom(1);
              return 'PASS battle heroes '+data.id;
            })()
            """);
        report(result);
        if(!result.startsWith("\"PASS battle heroes"))throw new IOException(result);
    }
    private void checkConnections()throws Exception{
        String result=js("""
            (raw=>{
              const cases=JSON.parse(raw),checks=[
                ['spirit_breaker_charge_of_darkness',573600,13535363,575933],
                ['huskar_life_break',1297800,6914843,1298133],
                ['wisp_tether',1312720,6261393,1319467]
              ];
              if(cases.length!==checks.length)return 'FAIL fixture count';
              for(const [i,[skill,t,handle,end]] of checks.entries()){
                const d=cases[i].replay,m=BattleIndex.create(d,[],[],[]);
                const team=d.teams[d.battle.casts[0][2]]===2?'rad':'dire';
                BattleIndex.select(m.p,'skill','all');
                const lines=(ms,side='all')=>m.at(ms/1000,side).connections;
                const [a]=lines(t);
                if(a?.key!==skill||a.handle!==handle||lines(t).length!==1)return 'FAIL '+skill;
                if(lines(end).length||lines(t,team)[0]?.handle!==handle||
                   lines(t,team==='rad'?'dire':'rad').length)return 'FAIL visibility '+skill;
                const unit=m.unitsAt(t).find(u=>u.handle===handle);
                if(!unit||unit.x!==a.dest[0]||unit.y!==a.dest[1])return 'FAIL endpoint '+skill;
                if(i===0&&lines(t-1).some(r=>r.handle===handle))return 'FAIL early charge';
                m.p.layers[unit.kind<4?'lanes':'neutrals']=false;
                if(lines(t).length)return 'FAIL hidden unit '+skill;
              }
              return 'PASS connections '+cases.length;
            })(
            """+fixture("connections.json")+")");
        report(result);
        if(!result.startsWith("\"PASS connections"))throw new IOException(result);
    }
    private void checkAim()throws Exception{
        String result=js("""
            (raw=>{
              let spikes=0,staff=0;
              for(const d of JSON.parse(raw)){
                const b=d.battle,c=b.casts[0],k=b.names[c[1]],m=BattleIndex.create(d,[],[],[]);
                m.p.overrides['skill:'+k]=true;
                const at=(ms,side='all')=>m.at(ms/1000,side);
                const cast=at(c[0]).casts[0];
                if(!cast||!!cast.aim!==(c[3]>=0))return 'FAIL target '+c[8];
                if(k==='lion_impale'){
                  if(at(b.flights[0][0]+1).flights.length!==b.flights.length)return 'FAIL spikes '+c[8];
                  spikes++;
                }else{
                  const z=b.regions[0],t=z[0],team=d.teams[c[2]]===2?'rad':'dire';
                  const a=at(t).areas[0];
                  if(!a?.impact||a.axis?.[0]!==z[16]||a.axis[1]!==z[17]||a.radius!==z[6]||
                     at(t-1).areas.length||at(t+275).areas.length||at(t,team).areas.length!==1||
                     at(t,team==='rad'?'dire':'rad').areas.length)return 'FAIL staff '+c[8];
                  staff++;
                }
              }
              return spikes===7&&staff===5?'PASS spikes and staff':'FAIL aim count';
            })(
            """+fixture("aim.json")+")");
        report(result);
        if(!result.startsWith("\"PASS spikes and staff"))throw new IOException(result);
    }
    private void checkBlocks()throws Exception{
        String result=js("""
            (raw=>{
              const d=JSON.parse(raw).replay,m=BattleIndex.create(d,[],[],[]);
              const count=(t,side='all')=>m.at(t/1000,side).actions.filter(a=>a.key==='item_sphere'&&a.type===2).length;
              if(count(2749133)||count(2749134)!==1||count(2749893)!==1||count(2749894))return 'FAIL block interval';
              if(count(2749200,'dire')||count(2749200,'rad')!==1)return 'FAIL block privacy';
              if(m.at(2749.2,'all').connections.length)return 'FAIL blocked charge';
              m.p.layers.items=false;
              if(count(2749200))return 'FAIL hidden item';
              return 'PASS Linken block';
            })(
            """+fixture("blocks.json")+")");
        report(result);
        if(!result.startsWith("\"PASS Linken block"))throw new IOException(result);
    }
    private void checkMapTiles()throws Exception{
        String started=js("""
            (()=>{
              const canvas=document.querySelector('#mapTiles');
              if(!canvas?.hidden||canvas.width||canvas.height)return 'FAIL initial map';
              window.tileResult=null;
              (async()=>{
                const decode=window.createImageBitmap,images=[],samples=[];
                // Hold each native bitmap until reset, so only an explicit close
                // can return its dimensions to zero during this check.
                window.createImageBitmap=async(...args)=>{
                  const b=await decode.apply(window,args);images.push(b);return b;
                };
                try{
                  const probe=document.createElement('canvas'),reader=probe.getContext('2d',{willReadFrequently:true});
                  for(const z of [4,8]){
                    setZoom(z===8?12:z);
                    if(zoom!==z)throw Error('zoom limit '+zoom);
                    if(z===8){panX=panY=1-z;renderMap()}
                    const limit=performance.now()+30000;
                    for(;;){
                      await new Promise(resolve=>setTimeout(resolve,100));
                      if(performance.now()>limit)throw Error('incomplete tiles at '+z);
                      if(canvas.hidden||!canvas.width)continue;
                      probe.width=canvas.width;probe.height=canvas.height;
                      reader.drawImage(canvas,0,0);
                      if(reader.getImageData(0,0,probe.width,probe.height).data.every((v,i)=>i%4!==3||v===255))break;
                    }
                    const live=images.filter(b=>b.width),bytes=live.reduce((n,b)=>n+4*b.width*b.height,0);
                    if(!bytes||bytes>24*1024**2||probe.width>1440)throw Error('tile budget '+bytes);
                    samples.push(z+'x '+live.length+' tiles '+bytes+' B');
                    setZoom(1);
                    if(images.some(b=>b.width)||!canvas.hidden||canvas.width||canvas.height)throw Error('release');
                  }
                  return 'PASS map tiles '+samples.join(', ')+' reset 0 B';
                }finally{window.createImageBitmap=decode}
              })().then(s=>window.tileResult=s,e=>window.tileResult='FAIL '+e);
              return true;
            })()
            """);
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
        String result=js("""
            (()=>{
              if(!battle.hasCreeps)return 'FAIL missing map units';
              const menu=document.querySelector('#mapLayers');
              const toggle=k=>document.querySelector('#quickLayers [data-layer='+k+']').click();
              const canvas=document.querySelector('#battleCanvas');
              // Repeated reads from the map itself can switch Chromium
              // from GPU to software rasterization halfway through a test.
              const probe=document.createElement('canvas');
              const reader=probe.getContext('2d',{willReadFrequently:true});
              const pixels=()=>{
                probe.width=canvas.width;probe.height=canvas.height;
                reader.drawImage(canvas,0,0);
                return reader.getImageData(0,0,probe.width,probe.height).data;
              };
              const units=()=>battle.unitsAt(95000);
              const baseline=JSON.stringify(units());
              if(!units().some(u=>u.kind<4)||!units().some(u=>u.kind>=4))return 'FAIL empty layers';
              menu.click();
              for(const side of ['rad','dire','all']){
                setView(side);seek(95);
                if(JSON.stringify(units())!==baseline)return 'FAIL units in '+side;
                const all=pixels();
                toggle('lanes');
                const neutral=pixels();
                if(units().some(u=>u.kind<4)||all.every((v,i)=>v===neutral[i]))return 'FAIL lanes';
                toggle('neutrals');
                const off=pixels();
                if(units().length||off.every((v,i)=>v===neutral[i]))return 'FAIL neutrals';
                seek(20);seek(95);
                toggle('neutrals');toggle('lanes');
                if(JSON.stringify(units())!==baseline)return 'FAIL restored unit state '+side;
                const restored=pixels();
                if(restored.length!==all.length||restored.some((v,i)=>v!==all[i]))return 'FAIL restored pixels '+side;
              }
              menu.click();
              return 'PASS map units='+units().length+' in three views';
            })()
            """);
        report(result);
        if(!result.startsWith("\"PASS"))throw new IOException(result);
    }
    // This six-second window has the highest bounce count in the 12 Luna
    // matches. Sample app PSS outside playback and after each seek pass.
    private void checkGlaives()throws Exception{
        String result=js("""
            (()=>{
              stop();setView('all');seek(2360.334);setZoom(8);
              const [x,y]=pos(21664,20816);
              manualCamera=true;follow=false;panX=.5-x/100*zoom;panY=.5-y/100*zoom;
              window.glaivePrefs=JSON.stringify(battle.p);
              for(const g of Object.keys(BattleIndex.groupKeys))BattleIndex.select(battle.p,g,'all');
              battle.p.layers.attacks=true;
              renderMap();
              const key='luna_moon_glaive',n=data.battle.flights.filter(f=>
                data.battle.names[f[2]]===key&&f[0]>=2360334&&f[0]<2366334).length;
              if(n!==313||zoom!==8||!battle.p.layers.flights||!BattleIndex.chosen(battle.p,'skill',key))
                return 'FAIL Glaives '+n;
              window.glaiveSegments=()=>battle.at(seekTime,view).flights.filter(f=>f.key===key)
                .map(f=>[f.from,f.handle,f.target,f.targetHandle].join('/')).sort();
              const segments=window.glaiveSegments();
              if(segments.length!==28||new Set(segments).size!==28)return 'FAIL Glaives '+segments;
              window.initialGlaives=JSON.stringify(segments);
              return 'PASS Glaives 8x all '+n+' bounces visible='+segments.length;
            })()
            """);
        report(result);
        if(!result.startsWith("\"PASS Glaives"))throw new IOException(result);
        checkPlayback(2360.334);
        for(int pass=1;pass<=2;pass++){
            String count=js("""
                (()=>{
                  for(let i=0;i<100;i++)seek(endTime()*i/100);
                  seek(2360.334);
                  const segments=window.glaiveSegments();
                  return JSON.stringify(segments)===window.initialGlaives?segments.length:-1;
                })()
                """);
            if(Integer.parseInt(count)!=28)throw new IOException("Glaive segments changed after seek pass "+pass);
            report("Glaives 100 seeks pass "+pass+" visible="+count);
        }
        js("Object.assign(battle.p,JSON.parse(window.glaivePrefs));delete window.glaivePrefs;delete window.glaiveSegments;delete window.initialGlaives;setZoom(1);");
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
