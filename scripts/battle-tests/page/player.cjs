// Shared local navigation for the actual replay page, including artwork readiness.
'use strict';
const fs=require('node:fs'),path=require('node:path');

function playerPages(dir){
 require('../../build-player.cjs').ensure();
 const errors=[];
 const web=path.resolve(__dirname,'../../../web'),origin='http://localhost';
 async function pageFor(browser,id,time){
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=path.resolve(web,'.'+url.pathname);
   if(url.origin!==origin||!file.startsWith(web+path.sep))return route.abort();
   if(url.pathname==='/import/'+id+'/replay.json')return route.fulfill({path:path.join(dir,id+'.json'),contentType:'application/json'});
   if(!fs.existsSync(file))return route.fulfill({status:404});
   return route.fulfill({path:file});
  });
  await page.goto(origin+'/replay.html?source=import&matchId='+id+(time==null?'':'&t='+time));
  await page.waitForFunction(id=>typeof battle!=='undefined'&&battle?.enhanced&&String(data.id)===id,id,{timeout:180000});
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
    return total>0&&visible/total>.85;})(),null,{polling:120,timeout:60000});
 }
 return {pageFor,artReady,errors};
}
module.exports={playerPages};
