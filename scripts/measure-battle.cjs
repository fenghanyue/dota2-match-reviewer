// Rebuild the version inventory and evidence tables from local exports.
// Works without a DEM or network connection. See docs/BATTLE_REPLAY.md.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {unique,read}=require('./battle-tests/measure/helpers.cjs');
const {createInventory}=require('./battle-tests/measure/inventory.cjs');
const {inspect}=require('./battle-tests/measure/inspect.cjs');
const {generate}=require('./battle-tests/measure/write.cjs');
function diff(a,b){
 const rows=dir=>new Map(read(path.join(dir,'identity.tsv')).trim().split('\n').slice(1).map(r=>{
  const [kind,k]=r.split('\t');return [kind+'/'+k,r];
 }));
 const old=rows(a),next=rows(b);
 for(const key of unique([...old.keys(),...next.keys()])){
  if(!old.has(key))console.log('+',key);
  else if(!next.has(key))console.log('-',key);
  else if(old.get(key)!==next.get(key))console.log('~',key);
 }
}
async function main(argv){
 if(argv[0]==='--diff')return diff(argv[1],argv[2]);
 const full=argv[0]==='--full';
 if(full)argv.shift();
 const [dir,...args]=argv;
 if(!dir||!args.length)throw Error('node scripts/measure-battle.cjs [--full] output-dir replay.json ...');
 const files=args.flatMap(p=>fs.statSync(p).isDirectory()?fs.readdirSync(p).filter(k=>/^\d+\.json$/.test(k)).map(k=>path.join(p,k)):[p]);
 const ctx=createInventory();
 for(const file of files.sort((a,b)=>path.basename(a).localeCompare(path.basename(b)))){
  inspect(file,full,ctx);
  // Complete pending VM startup jobs before dropping the previous WebView
  // model. Large matches must be collectable before decoding the next one.
  await new Promise(resolve=>setImmediate(resolve));
  if(global.gc)global.gc();
  if(process.env.REPLAY_AUDIT_VERBOSE)console.error(path.basename(file),Math.round(process.memoryUsage().heapUsed/1048576),'MiB');
 }
 generate(dir,full,ctx);
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
