'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
async function capture({browser,samples,openPlayer,origin,waitForArtwork,out}){
 const page=await openPlayer(browser,path.resolve(samples,'9166189874.json'));
 await page.goto(origin+'/replay.html?t=105.4');
 await page.waitForSelector('#roster button');
 const status=async(t,side)=>page.evaluate(({t,side})=>{
  stop();setView(side);seek(t);
  selectHero(data.heroNames.indexOf('alchemist'));
  const button=document.querySelector('#card .statusIcon.innate');
  return button?JSON.parse(button.dataset.status):null;
 },{t,side});
 assert.equal((await status(105.399,'all')).count,2);
 assert.equal((await status(105.4,'rad')).count,4);
 assert.equal((await status(106.667,'all')).count,6);
 assert.equal(await status(105.4,'dire'),null);
 const back=await status(105.4,'all');
 assert.equal(back.count,4);
 assert.equal(back.from,105.4);
 const button=page.locator('#card .statusIcon.innate');
 await button.scrollIntoViewIfNeeded();
 await page.screenshot({path:path.join(out,'innate-hero.png')});
 await button.tap();
 await page.waitForSelector('#sheet h2');
 const sheet=await page.locator('#sheet').innerText();
 assert.ok(sheet.includes('贪魔的贪婪')&&sheet.includes('状态计数')&&sheet.includes('4'),sheet);
 await page.screenshot({path:path.join(out,'innate-detail.png')});
 await page.close();
}
module.exports={capture};
