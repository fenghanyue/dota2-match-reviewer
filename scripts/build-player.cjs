// Rebuild locally from the checked-out modules. Dependencies are hashed, so
// switching branches or removing a specialist also invalidates the bundle.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const steps=['bundle-battle-catalog.cjs','bundle-battle-index.cjs','bundle-battle-view.cjs'].filter(s=>fs.existsSync(path.join(__dirname,s)));
const outputs=['battle-catalog.js','battle-index.js'];
if(steps.includes('bundle-battle-view.cjs'))outputs.push('battle-draw.js','report-player.js','library.js','equipment.js','breakdown.js','report.js','data.js','common.js','battle-status.js','player-controls.js');
const stamp=path.join(root,'.battle-player-cache');
function digest(){
 const h=crypto.createHash('sha256');
 function add(file){
  const data=fs.readFileSync(path.resolve(root,file));
  h.update(file).update('\0').update(String(data.length)).update('\0').update(data);
 }
 function visit(dir){
  if(!fs.existsSync(path.resolve(root,dir)))return;
  const files=fs.readdirSync(path.resolve(root,dir),{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:1);
  for(const entry of files){
   const file=dir+'/'+entry.name;
   if(entry.isDirectory())visit(file);
   else if(entry.isFile()&&/\.(js|json)$/.test(file))add(file);
  }
 }
 for(const file of [...steps,'build-player.cjs','bundle-labels.cjs'])add('scripts/'+file);
 for(const dir of ['battle','web/battle','web/battle-view','web/replay'])visit(dir);
 for(const out of outputs)add('web/'+out);
 return h.digest('hex');
}
function ensure(force=false){
 if(!force&&fs.existsSync(stamp)&&outputs.every(f=>fs.existsSync(path.resolve(root,'web',f)))&&
  fs.readFileSync(stamp,'utf8')===digest())return;
 for(const file of steps)execFileSync(process.execPath,[path.resolve(__dirname,file)],{cwd:root,stdio:'inherit'});
 fs.writeFileSync(stamp,digest());
}
if(require.main===module){
 ensure(!process.argv.includes('--if-needed'));
 if(process.argv.includes('--check'))for(const file of steps)
  execFileSync(process.execPath,[path.resolve(__dirname,file),'--check'],{cwd:root,stdio:'inherit'});
}
module.exports={ensure};
