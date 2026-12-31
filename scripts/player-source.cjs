// Run the same offline scripts as replay.html. Older fixtures can omit
// Review, the map, or even the data loader when supplying their own mock.
'use strict';
require('./build-player.cjs').ensure();
const fs=require('node:fs'),path=require('node:path');
const web=path.resolve(__dirname,'../web');
const source=file=>fs.readFileSync(path.join(web,file),'utf8');
const scripts=Array.from(source('replay.html').matchAll(/<script src="([a-z0-9.-]+\.js)"><\/script>/g),m=>m[1]);
function files(mode='all'){
 switch(mode){
  case 'all':return scripts.slice();
  case 'battle':return scripts.filter(s=>!['battle-draw.js','battle-view.js','map-tiles.js'].includes(s));
  case 'controls':return scripts.filter(s=>['replay-profile.js','data.js','common.js','battle-status.js','player-controls.js','replay.js'].includes(s));
  case 'panels':return scripts.filter(s=>['replay-profile.js','data.js','battle-status.js','player-controls.js','replay.js'].includes(s));
  case 'renderer':return scripts.filter(s=>['replay-profile.js','battle-status.js','player-controls.js','replay.js'].includes(s));
  default:throw Error('Unknown replay loader '+mode);
 }
}
function replay(boot=true){
 return files('renderer').map(file=>{
  const text=source(file);
  return file==='replay.js'&&!boot?text.split('(async()=>{')[0]:text;
 }).join('\n');
}
module.exports={files,source,replay};
