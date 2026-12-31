'use strict';
require('../../../scripts/build-player.cjs').ensure();
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),http=require('node:http');
const {once}=require('node:events');
const {chromium}=require('playwright');
const [dir,out]=process.argv.slice(2),web=path.resolve(__dirname,'../../../web');
assert.ok(dir&&out,'usage: node scripts/capture-io-tether.cjs EXPORTS SCREENSHOTS');
const frames=[
 ['9168079887','01-tether',34.000,'ordinary'],
 ['9168079887','02-overcharge',115.000,'boosted'],
 ['9168079887','03-before-break',631.400,'boosted'],
 ['9168079887','04-after-break',631.800,'detached'],
 ['9167749591','05-creep-tether',1314.000,'creep'],
 ['9168079887','06-spirits-before-expand',1367.800,'orbit',425],
 ['9168079887','07-spirits-after-expand',1368.800,'orbit',650],
 ['9168079887','08-spirits-before-contract',1454.667,'orbit',633],
 ['9168079887','09-spirits-after-contract',1455.050,'orbit',537]
];
(async()=>{
 let input;
 const types={js:'text/javascript',html:'text/html',css:'text/css',json:'application/json',svg:'image/svg+xml'};
 const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost'),file=url.pathname==='/data/replay.json'?input:path.resolve(web,'.'+url.pathname);
  if(!file||!(file===input||file.startsWith(web+path.sep))||!fs.existsSync(file)||!fs.statSync(file).isFile()){
   res.writeHead(404);return res.end();
  }
  const ext=path.extname(file).slice(1);
  res.setHeader('Content-Type',types[ext]||'image/'+ext);res.setHeader('Cache-Control','no-store');
  fs.createReadStream(file).pipe(res);
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const host='http://127.0.0.1:'+server.address().port;
 let b;
 try{
  b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  fs.mkdirSync(out,{recursive:true});
  let page;
  const errors=[];
  for(const [id,name,t,type,radius] of frames){
   if(process.env.IO_SHOTS==='spirits'&&type!=='orbit')continue;
   const next=path.resolve(type==='orbit'&&process.env.IO_SPIRIT_DIR||dir,id+'.json');
   if(next!==input){
    if(page)await page.close();
    page=await b.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
    page.on('pageerror',e=>errors.push(e.message));
    input=next;await page.goto(host+'/replay.html?t='+t);
    await page.waitForSelector('#roster button',{timeout:90000});
   }
   const r=await page.evaluate(({t,type})=>{
    stop();setView('all');seek(t);setZoom(5);
    const s=battle.at(t,view),j=data.heroNames.indexOf('wisp'),line=s.connections.find(c=>c.actor===j&&c.key==='wisp_tether');
    const orbit=s.areas.find(a=>a.actor===j&&a.orbit&&a.key==='wisp_spirits');
    const here=type==='orbit'?orbit?.point:line?line.origin.map((x,i)=>(x+line.dest[i])/2):battle.hero(j,Math.round(t*1000),view);
    if(here){const [x,y]=pos(...here);manualCamera=true;follow=false;panX=.5-zoom*x/100;panY=.5-zoom*y/100;renderMap()}
    return type==='orbit'?orbit??null:line??null;
   },{t,type});
   if(type==='orbit')assert.ok(r&&Math.abs(r.radius-radius)<=4,name+' confirmed radius: '+r?.radius);
   else if(type==='detached')assert.equal(r,null);
   else{
    assert.ok(r,name);
    assert.equal(Boolean(r.overcharged),type==='boosted',name);
    if(type==='creep')assert.deepEqual([r.target,r.handle],[-1,6261393]);
   }
   await page.waitForFunction(()=>{
    const c=document.querySelector('#mapTiles');
    return !!c&&!c.hidden&&[.2,.5,.8].every(v=>c.getContext('2d').getImageData(c.width*v,c.height*.5,1,1).data[3]===255);
   },null,{timeout:60000});
   await page.screenshot({path:path.join(out,name+'.png')});
  }
  assert.deepEqual(errors,[]);
  console.log('PASS 393×852 real Io frames: ordinary/boosted tether, disconnect, creep and two Spirits-radius comparisons');
 }finally{if(b)await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
