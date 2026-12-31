// Production replay path, local-only server, real DEM exports.
'use strict';
require('../../../scripts/build-player.cjs').ensure();
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [dir,out]=process.argv.slice(2);
if(!dir||!out)throw Error('Usage: node scripts/capture-battle-undying.cjs <exports> <screenshots>');
const web=path.resolve(__dirname,'../../../web'),origin='http://localhost';
const errors=[],results=[];
fs.mkdirSync(out,{recursive:true});
async function pageFor(browser,id,guest=false){
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
  const url=new URL(route.request().url()),file=path.resolve(web,'.'+url.pathname);
  if(url.origin!==origin||!file.startsWith(web+path.sep))return route.abort();
  if(url.pathname==='/import/'+id+'/replay.json'){
   const input=path.join(dir,id+'.json'),contentType='application/json';
   if(!guest)return route.fulfill({path:input,contentType});
   // The extra screenshot is a constructed entry/exit test, kept distinct
   // from the unmodified match recordings and never persisted in the input.
   const data=JSON.parse(fs.readFileSync(input)),b=data.battle;
   const z=b.regions.find(r=>r[3]===6293631),c=b.casts[z[2]],owner=c[2];
   const mod=b.names.push('modifier_undying_tombstone_bunker_friendly')-1;
   b.links.push([1116000,owner,mod,owner,0,990001,c[5],c[5],c[1],1117000,-1,c[6],15,z[3]]);
   return route.fulfill({body:JSON.stringify(data),contentType});
  }
  if(!fs.existsSync(file))return route.fulfill({status:404});
  return route.fulfill({path:file});
 });
 await page.goto(origin+'/replay.html?source=import&matchId='+id);
 await page.waitForFunction(id=>typeof battle!=='undefined'&&battle?.enhanced&&String(data.id)===id,id,{timeout:45000});
 return page;
}
async function artReady(page){
 await page.waitForFunction(()=>[...document.images].every(i=>i.complete)&&!!document.querySelector('.map-bg')?.naturalWidth&&
  (()=>{const c=document.querySelector('#mapTiles');if(!c||c.hidden)return true;
   const b=document.createElement('canvas');b.width=c.width;b.height=c.height;
   const ctx=b.getContext('2d',{willReadFrequently:true});ctx.drawImage(c,0,0);
   const pixels=ctx.getImageData(0,0,b.width,b.height).data;
   let visible=0,total=0;
   for(let x=8;x<b.width;x+=47)for(let y=8;y<b.height;y+=47){
    total++;
    if(pixels[(y*b.width+x)*4+3]===255)visible++;
   }
   return total>0&&visible/total>.85;})(),null,{polling:120,timeout:25000});
}
const cases=[
 ['9166249993',41,'01-decay'],['9166249993',472.25,'02-dirge'],['9166249993',474.25,'03-respawn'],
 ['9166249993',665,'04-golem'],['9166249993',788.63,'05-self-heal'],['9166249993',1118.31,'06-tomb-heal'],
 ['9166249993',1120.18,'07-destroyed'],['9166249993',1139.41,'08-ally-heal'],['9166249993',1368.56,'09-damage'],
 ['9168289932',984,'10-bite'],['9168289932',3596.9,'11-talent']
];
const show=(page,time,side)=>page.evaluate(({time,side})=>{
 stop();setView(side);selectHero(null);seek(time);setZoom(6);
 const actor=data.heroNames.indexOf('undying'),s=battle.at(time,side),ms=Math.round(time*1000);
 const hits=s.hits.filter(e=>e.key==='undying_soul_rip'),decay=s.areas.find(e=>e.key==='undying_decay');
 const guest=[...s.badges].find(([,marks])=>marks.some(m=>m.detail==='undying-bite'))?.[0];
 const target=s.revivals[0]?.point||hits[0]?.point||decay?.point||battle.hero(guest,ms,side);
 const a=battle.hero(actor,ms,side)||s.tombstones[0]?.point,b=target||s.tombstones.at(-1)?.point||a;
 if(a||b){
  const focus=target&&s.revivals.length?target:a&&b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:a||b;
  const [x,y]=pos(...focus);manualCamera=true;follow=false;panX=.5-x/100*zoom;panY=.5-y/100*zoom;renderMap();
 }
 const text=document.querySelector('#battleLabels').textContent;
 const count=selector=>document.querySelectorAll(selector).length;
 const canvas=document.querySelector('#battleCanvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
 const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
 let green=0,red=0;
 for(let i=0;i<rgba.length;i+=4){
  if(rgba[i+3]<90)continue;
  if(Math.abs(rgba[i]-107)<4&&rgba[i+1]>250&&Math.abs(rgba[i+2]-153)<4)green++;
  if(rgba[i]>250&&Math.abs(rgba[i+1]-112)<4&&Math.abs(rgba[i+2]-117)<4)red++;
 }
 return {time,side,green,red,text,hits,tombs:s.tombstones,revivals:s.revivals,hero:battle.hero(actor,ms,side),
  decay:decay?.radius,decayHits:s.hits.filter(h=>h.key==='undying_decay').length,width:document.documentElement.scrollWidth,
  guestImages:count('.battleTombstone img'),tombDOM:count('.battleTombstone'),bite:count('.mapStateDetail-undying-bite small'),golem:count('.mapStateDetail-undying-golem small')};
},{time,side});
function check(stem,s){
 assert.equal(s.width,393);
 switch(stem){
  case '01-decay':assert.equal(s.decay,325);assert.equal(s.decayHits,1);break;
  case '02-dirge':assert.match(s.text,/先天复活/);assert.equal(s.hero,null);break;
  case '03-respawn':assert.equal(s.revivals.length,0);assert.ok(s.hero?.every(v=>v<11000));break;
  case '04-golem':assert.equal(s.golem,1);break;
  case '05-self-heal':case '06-tomb-heal':case '08-ally-heal':case '09-damage':{
   const target={'05-self-heal':4,'06-tomb-heal':-1,'08-ally-heal':0,'09-damage':6}[stem];
   assert.equal(s.hits.length,1);assert.equal(s.hits[0].target,target);assert.equal(s.hits[0].heal,target!==6);
   assert.ok(target===6?s.red>10:s.green>10,JSON.stringify(s));
   if(target===-1)assert.equal(s.tombDOM,1);
   break;
  }
  case '07-destroyed':assert.equal(s.tombs.length,0);assert.equal(s.tombDOM,0);break;
  case '10-bite':assert.equal(s.bite,1);break;
  case '11-talent':assert.equal(s.tombDOM,2);assert.equal(s.tombs.length,2);break;
 }
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  let page,id;
  for(const [match,time,stem] of cases){
   if(match!==id){if(page)await page.close();page=await pageFor(browser,match);id=match}
   const s=await show(page,time,'all');
   check(stem,s);await artReady(page);
   await page.screenshot({path:path.join(out,stem+'.png'),animations:'disabled'});
   const rad=await show(page,time,'rad'),dire=await show(page,time,'dire');
   assert.deepEqual(await show(page,time,'all'),s,stem+' re-seek');
   results.push({id,stem,all:s,rad,dire});console.log('PASS',match,time,stem);
  }
  await page.close();
  page=await pageFor(browser,'9166249993',true);
  const before=await show(page,1115.99,'all'),guest=await show(page,1116.3,'all');
  assert.ok(before.hero);assert.equal(guest.hero,null);assert.equal(guest.guestImages,2);
  assert.equal(guest.tombs[0].occupant,4);
  await artReady(page);
  await page.screenshot({path:path.join(out,'12-bunker-fixture.png'),animations:'disabled'});
  const ally=await show(page,1116.3,'rad'),enemy=await show(page,1116.3,'dire'),after=await show(page,1117,'all');
  assert.equal(ally.guestImages,2);assert.ok(enemy.guestImages<2);assert.ok(after.hero);
  assert.equal(after.tombs[0].occupant,null);assert.equal(after.guestImages,1);
  console.log('PASS synthetic bunker enter/exit and fog');
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e,errors);process.exitCode=1});
