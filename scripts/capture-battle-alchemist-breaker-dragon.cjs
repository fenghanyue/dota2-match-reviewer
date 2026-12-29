'use strict';
// The same imported replay route used by the Android WebView.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [dir,out,batch='all']=process.argv.slice(2);
if(!dir||!out)throw Error('Usage: node scripts/capture-battle-alchemist-breaker-dragon.cjs <exports> <screenshots> [ga|sb|dk]');
const web=path.resolve(__dirname,'../web'),origin='http://localhost',errors=[];
const cases=[
 ['ga','9166189874',43,'alchemist','acid','alchemist_acid_spray','areas'],
 ['ga','9166189874',167.933,'alchemist','full-brew','alchemist_unstable_concoction','channels'],
 ['ga','9166189874',168.32,'alchemist','late-bottle','alchemist_unstable_concoction_throw','flights'],
 ['ga','9166189874',168.66,'alchemist','late-impact','alchemist_unstable_concoction_throw','areas'],
 ['ga','9166189874',504.6,'alchemist','self-blast','alchemist_unstable_concoction','areas'],
 ['ga','9166189874',622.8,'alchemist','rage','alchemist_chemical_rage','skillTimers'],
 ['sb','9165249190',998.46,'spirit_breaker','charge-hit','spirit_breaker_charge_of_darkness','connections'],
 ['sb','9165539324',556.1,'spirit_breaker','charge-switch','spirit_breaker_charge_of_darkness','connections'],
 ['sb','9165249190',339.5,'spirit_breaker','bash','spirit_breaker_greater_bash','moves'],
 ['sb','9165249190',479.8,'spirit_breaker','nether-windup','spirit_breaker_nether_strike','channels'],
 ['sb','9165249190',480.35,'spirit_breaker','nether-step','spirit_breaker_nether_strike','moves'],
 ['sb','9166599844',2316.68,'spirit_breaker','planar','spirit_breaker_planar_pocket','connections'],
 ['dk','9165034472',147.17,'dragon_knight','fire','dragon_knight_breathe_fire','flights'],
 ['dk','9165034472',6.65,'dragon_knight','tail-human','dragon_knight_dragon_tail','areas'],
 ['dk','9165034472',514.05,'dragon_knight','tail-flight','dragon_knight_dragon_tail','flights'],
 ['dk','9165034472',508.6,'dragon_knight','green-dragon','dragon_knight_elder_dragon_form','skillTimers'],
 ['dk','9165034472',1180,'dragon_knight','red-dragon','dragon_knight_elder_dragon_form','skillTimers'],
 ['dk','9165034472',1684,'dragon_knight','blue-dragon','dragon_knight_elder_dragon_form','skillTimers'],
 ['dk','9165034472',2267,'dragon_knight','black-dragon','dragon_knight_elder_dragon_form','skillTimers'],
 ['dk','9168599941',1172,'dragon_knight','fireball','dragon_knight_fireball','areas'],
].filter(r=>batch==='all'||batch===r[0]);
const report=[];
fs.mkdirSync(out,{recursive:true});
async function open(browser,id){
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),file=path.resolve(web,'.'+url.pathname);
  if(url.origin!==origin||!file.startsWith(web+path.sep))return route.abort();
  if(url.pathname==='/import/'+id+'/replay.json')return route.fulfill({path:path.join(dir,id+'.json'),contentType:'application/json'});
  if(!fs.existsSync(file))return route.fulfill({status:404});
  return route.fulfill({path:file});
 });
 await page.goto(origin+'/replay.html?source=import&matchId='+id);
 await page.waitForFunction(id=>typeof battle!=='undefined'&&battle?.enhanced&&String(data.id)===id,id,{timeout:60000});
 return page;
}
const scene=(page,opts)=>page.evaluate(({time,side,z,champ,key,field})=>{
 stop();setView(side);selectHero(null);seek(time);setZoom(z);
 const s=battle.at(time,side),actor=data.heroNames.indexOf(champ),set=s[field],rows=[...(set.values())].filter(r=>r.key===key);
 const focus=rows[0]?.point??rows[0]?.head??rows[0]?.origin??battle.hero(actor,Math.round(time*1000),side);
 if(focus&&z>1){const [x,y]=pos(...focus);manualCamera=true;follow=false;panX=.5-x/100*z;panY=.5-y/100*z;renderMap()}
 return {rows,actor,team:data.teams[actor],width:document.documentElement.scrollWidth};
},opts);
const testClock=(page,args)=>page.evaluate(({time,field,key})=>{
 const own=Object.getOwnPropertyDescriptor(performance,'now'),raf=window.requestAnimationFrame,caf=window.cancelAnimationFrame;
 let clock=0,cb=null;
 const snap=()=>JSON.stringify([...battle.at(seekTime,view)[field].values()].filter(r=>r.key===key));
 const tick=d=>{const f=cb;cb=null;clock+=d;if(!f)throw Error('playback did not request frame');f(clock)};
 try{
  Object.defineProperty(performance,'now',{configurable:true,value:()=>clock});
  window.requestAnimationFrame=f=>{cb=f;return 1};window.cancelAnimationFrame=()=>{cb=null};
  stop();setView('all');seek(time);const direct=snap();
  for(const rate of [.25,1,2]){
   speed=rate;seek(time-.18);play();tick(100/rate);stop();
   const paused=snap();clock+=120;
   if(cb||paused!==snap())throw Error('paused scene moved '+time);
   play();tick((time-seekTime)*1000/rate+.00001);stop();
   if(Math.abs(time-seekTime)>1e-6||snap()!==direct)throw Error('playback diverged '+time+' '+rate);
   setView('rad');seek(time+.7);setView('dire');setView('all');seek(time);
   if(snap()!==direct)throw Error('back-seek diverged '+time);
  }
 }finally{
  stop();speed=1;
  if(own)Object.defineProperty(performance,'now',own);else delete performance.now;
  window.requestAnimationFrame=raf;window.cancelAnimationFrame=caf;
 }
},args);
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
 try{
  let page,last;
  for(const [hero,id,time,champ,name,key,field] of cases){
   if(last!==id){await page?.close();page=await open(browser,id);last=id;}
   let r;
   for(const side of ['rad','dire','all'])for(const z of [2,4,8]){
    r=await scene(page,{time,side,z,champ,key,field});
    assert.ok(r.width<=393,'portrait overflow');
   }
   assert.ok(r.rows.length,id+' '+time+' '+field+' '+key);
   await scene(page,{time:time+.8,side:'all',z:4,champ,key,field});
   const before=await scene(page,{time,side:'all',z:4,champ,key,field});
   assert.deepEqual(before.rows,r.rows,'seek changed effect');
   await testClock(page,{time,field,key});
   await page.waitForFunction(()=>document.querySelector('.map-bg')?.naturalWidth>0,null,{timeout:30000});
   await page.waitForTimeout(230);
   await page.screenshot({path:path.join(out,hero+'-'+name+'.png')});
   report.push({id,time,name,zoom:4,views:3,checks:9,playbackCases:3});
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,batch+'-capture.json'),JSON.stringify(report,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
