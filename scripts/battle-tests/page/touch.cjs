'use strict';
const assert=require('node:assert/strict');
async function testGestures(page,client){
 const box=await page.locator('.map').boundingBox();
 const cx=box.x+box.width/2,cy=box.y+box.height/2;
 const touch=(type,...offsets)=>client.send('Input.dispatchTouchEvent',{
  type,touchPoints:offsets.map((dx,id)=>({x:cx+dx,y:cy,id:id+1}))
 });
 const state=()=>page.evaluate(()=>[zoom,panX,panY,manualCamera,detail]);
 await touch('touchStart',-25,25);
 for(const d of [44,72,100])await touch('touchMove',-d,d);
 await touch('touchEnd');
 const a=await state();
 assert(Math.abs(a[0]-4)<.05&&Math.abs(a[1]+1.5)<.05&&a[3]&&!a[4],String(a));
 await touch('touchStart',-70);
 await touch('touchMove',-45);
 await touch('touchMove',-10);
 await touch('touchEnd');
 const b=await state();
 assert(b[1]>a[1]+.1&&!b[4],String(b));
 await page.evaluate(()=>{setView('rad');selectHero(3);seek(1848);selectHero(null);setView('all')});
 assert.deepEqual(await state(),b,'the player must retain manual framing');
 await page.locator('#zoomMap').tap();
 assert.deepEqual(await state(),[1,0,0,false,false]);
}
module.exports={testGestures};
