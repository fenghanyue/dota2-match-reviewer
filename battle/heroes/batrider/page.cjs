'use strict';
require('../../../scripts/build-player.cjs').ensure();
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [dir,out]=process.argv.slice(2),id='9165679734',origin='http://localhost',web=path.resolve(__dirname,'../../../web');
if(!dir||!out)throw Error('Usage: node scripts/capture-battle-batrider.cjs <exports> <screenshots>');
const cases=[
 [.29,4,'01-napalm'],[141.38,8,'02-flight'],[141.65,8,'03-knockback'],
 [310,8,'04-after-death'],[829.3,8,'05-lasso'],[1846.8,8,'06-attack'],
 [2048.33,8,'07-control'],[2049.25,8,'08-released']
];
async function observe(page,t,z,side='all'){
 return page.evaluate(({t,z,side})=>{
  stop();setView(side);selectHero(null);seek(t);setZoom(z);
  const actor=data.heroNames.indexOf('batrider'),clock=Math.round(t*1000),s=battle.at(t,side);
  const area=k=>s.areas.find(r=>r.key==='batrider_'+k);
  const lasso=s.connections.find(r=>r.key==='batrider_flaming_lasso');
  const shot=s.flights.find(r=>r.key==='batrider_flamebreak');
  const fire=area('firefly')?.trails.flat(),oil=area('sticky_napalm'),blast=area('flamebreak');
  const marks=[...s.badges].flatMap(([target,a])=>a.filter(m=>m.detail?.startsWith('bat-')).map(m=>({...m,target})));
  const victim=marks.find(m=>m.count===3);
  const focus=lasso?.dest??shot?.head??blast?.point??oil?.point??
   (victim&&battle.hero(victim.target,clock,side))??fire?.at(-1)??battle.hero(actor,clock,side);
  if(focus){
   const [x,y]=pos(...focus);manualCamera=true;follow=false;panX=.5-x/100*z;panY=.5-y/100*z;renderMap();
  }
  const icons=[...document.querySelectorAll('.mapStateDetail-bat-oil,.mapStateDetail-bat-lasso')];
  const canvas=document.querySelector('#battleCanvas'),ctx=canvas.getContext('2d');
  const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  let warm=0;
  for(let i=0;i<rgba.length;i+=4)if(rgba[i]>215&&rgba[i+1]>54&&rgba[i+2]<145&&rgba[i+3]>35)warm++;
  return {team:data.teams[actor]===2?'rad':'dire',width:document.documentElement.scrollWidth,zoom,
   labels:icons.map(i=>i.getAttribute('aria-label')),counts:marks.map(r=>r.count),warm,
   oil:oil?.radius,blast:blast?.radius,lasso:!!lasso,shot:!!shot,fire:fire?.length,
   knockback:s.moves.some(m=>m.key==='batrider_flamebreak'),alive:battle.alive(actor,clock)};
 },{t,z,side});
}
async function art(page){
 await page.waitForFunction(()=>[...document.images].every(i=>i.complete)&&
  document.querySelector('.map-bg')?.naturalWidth&&
  [...document.querySelectorAll('.mapStateDetail-bat-oil img,.mapStateDetail-bat-lasso img')].every(i=>i.naturalWidth>0),
  null,{timeout:30000});
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const errors=[],browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const u=new URL(route.request().url()),file=path.resolve(web,'.'+u.pathname);
   if(u.origin!==origin||!file.startsWith(web+path.sep))return route.abort();
   if(u.pathname==='/import/'+id+'/replay.json')return route.fulfill({path:path.join(dir,id+'.json'),contentType:'application/json'});
   return route.fulfill(fs.existsSync(file)?{path:file}:{status:404});
  });
  await page.goto(origin+'/replay.html?source=import&matchId='+id);
  await page.waitForFunction(id=>typeof battle!=='undefined'&&battle?.enhanced&&String(data.id)===id,id,{timeout:60000});
  for(const [t,z,name] of cases){
   const s=await observe(page,t,z);console.log(name,s);
   assert.equal(s.width,393);assert.equal(s.zoom,z);assert.ok(s.warm>0);
   if(t===.29)assert.ok(s.oil===375&&s.counts.includes(2)&&s.counts.includes(1));
   if(t===141.38)assert.ok(s.shot);
   if(t===141.65)assert.ok(s.blast===400&&s.knockback);
   if(t===310)assert.ok(s.fire>1&&!s.alive);
   if(t===829.3||t===2048.33)assert.ok(s.lasso&&s.labels.some(l=>l.includes('燃烧枷锁')));
   if(t===1846.8)assert.ok(s.labels.some(l=>l.includes('3 层')));
   if(t===2049.25)assert.ok(!s.lasso);
   await art(page);await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
  }
  for(const z of [2,4,8])for(const side of ['rad','dire','all']){
   const s=await observe(page,829.3,z,side);
   assert.equal(s.zoom,z);assert.equal(s.width,393);
   assert.equal(s.lasso,side===s.team||side==='all');assert.equal(!!s.fire,s.lasso);
  }
  await observe(page,829.3,8);
  await page.locator('#mapLayers').tap();
  const areas=page.locator('#quickLayers [data-layer="areas"]');
  await areas.tap();assert.ok(await page.evaluate(()=>!battle.at(seekTime,view).areas.some(z=>z.trails)));
  await areas.tap();assert.ok(await page.evaluate(()=>battle.at(seekTime,view).areas.some(z=>z.trails)));
  assert.deepEqual(errors,[]);
  console.log('PASS',cases.length,'Batrider screenshots, 9 zoom/view combinations and the area toggle');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
