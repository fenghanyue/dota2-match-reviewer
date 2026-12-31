'use strict';
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
async function record(page,client,tmp,at,filename,out){
 // Preserve wall-clock frame spacing, including compositor stalls. No
 // synthetic animation, replacement layers or offline replay of seek calls.
 const frames=[];
 client.on('Page.screencastFrame',({data,metadata,sessionId})=>{
  client.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});
  frames.push({data,t:metadata.timestamp});
 });
 await page.evaluate(t=>{stop();seek(t)},at);
 await client.send('Page.startScreencast',{format:'jpeg',quality:90,everyNthFrame:1});
 await page.waitForTimeout(350);
 const start=await page.evaluate(()=>{const t=Date.now()/1000;play();return t});
 await page.waitForFunction(end=>seekTime>=end,at+20,{timeout:35000});
 await page.evaluate(()=>stop());
 await client.send('Page.stopScreencast');
 const first=Math.max(0,frames.findIndex(f=>f.t>start)-1);
 const live=frames.slice(first).filter(f=>f.t<=start+20);
 assert(live.length>100,'too few captured frames '+live.length);
 assert(live[0].t<start+.25&&live.at(-1).t>start+19.75);
 const list=[];
 for(const [i,f] of live.entries()){
  fs.writeFileSync(path.join(tmp,i+'.jpg'),Buffer.from(f.data,'base64'));
  list.push("file '"+i+".jpg'",'duration '+Math.max(.001,(live[i+1]?.t??start+20)-Math.max(start,f.t)));
 }
 list.push("file '"+(live.length-1)+".jpg'");
 fs.writeFileSync(path.join(tmp,'frames.txt'),list.join('\n'));
 execFileSync('ffmpeg',['-loglevel','error','-y','-f','concat','-i','frames.txt','-t','20',
  '-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2,fps=25','-pix_fmt','yuv420p','-c:v','libx264','-crf','21','-movflags','+faststart',
  path.join(out,filename)],{cwd:tmp});
 console.log('Recorded',filename,'at 1× from',live.length,'compositor frames');
}
module.exports={record};
