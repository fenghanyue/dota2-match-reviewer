// Check the real replay route and rendered markers, including a fresh WebView.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {pageFor}=require('../../../scripts/capture-battle-scenes.cjs');
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,
  args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const page=await pageFor(browser,'9166599927',581.84);
  const check=async()=>{
   const frames=await page.evaluate(()=>{
    stop();
    const snap=()=>[Math.round(seekTime*1000),...Array.from(document.querySelectorAll('.spellAcquired b'),el=>el.textContent)];
    const entry=snap();
    setView('dire');const enemy=snap();
    setView('all');seek(582.6);const held=snap();
    seek(581.84);return [entry,enemy,held,snap()];
   });
   const got=[581840,'裂地尖刺'];
   assert.deepEqual(frames,[got,[581840],[582600],got]);
  };
  await check();
  await page.reload();
  await page.waitForFunction(()=>typeof battle!=='undefined'&&battle?.enhanced,null,{timeout:45000});
  await check();
  const filters=await page.evaluate(()=>{
   seek(584);mapUI.settings('skill');
   const buttons=Array.from(document.querySelectorAll('[data-choice="lion_impale"]'));
   const read=()=>buttons.map(b=>b.getAttribute('aria-pressed'));
   const before=read();buttons[0].click();const off=read();buttons[1].click();
   return [before,off,read()];
  });
  assert.deepEqual(filters,[['true','true'],['false','false'],['true','true']]);
  await page.close();
  const miner=await pageFor(browser,'9169499989',793.15);
  assert.deepEqual(await miner.evaluate(()=>{
   const mark=document.querySelector('.spellAcquired');
   return [mark?.textContent,mark?.querySelector('svg')?.dataset.symbol];
  }),['矿工猛击','miners']);
  console.log('PASS local pickaxe symbol for stolen Miner’s Slam');
  console.log('PASS direct import URL, reload, opponent, held slot, rewind and both skill switches');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
