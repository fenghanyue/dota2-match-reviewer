// Rebuild the offline seed only when updating the artwork. Normal builds
// consume the pinned ZIP, without sharp or a connection to the image host.
// node scripts/build-map-tiles.cjs source.jpeg output.zip
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
const sharp=require('sharp');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
// https://i.redd.it/ku78nii8ru2i1.jpeg
const sourceHash='cca1fb8bcae1bfaa8f105756d3378823afd1eff3d42026195f2c40a03825eb16';
async function main(input,output){
 if(!input||!output||fs.existsSync(output))throw Error('Provide a source JPEG and a new output ZIP path');
 const jpeg=fs.readFileSync(input);
 if(sha(jpeg)!==sourceHash)throw Error('Wrong 7.42 map source');
 if(sharp.versions.sharp!=='0.35.5'||sharp.versions.webp!=='1.6.0')throw Error('Use sharp 0.35.5 / WebP 1.6.0');
 const width=8192,height=Math.round(width*2259/2400),side=1024;
 // Resize once before splitting. All tiles share the projection in data.js.
 const rgb=await sharp(jpeg).resize(width,height,{fit:'fill',kernel:'lanczos3',fastShrinkOnLoad:false})
  .removeAlpha().raw().toBuffer();
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'map-742-')),files=[];
 try{
  for(let y=0;y<height;y+=side)for(let x=0;x<width;x+=side){
   const name=y/side+'-'+x/side+'.webp',file=path.join(dir,name);
   const bytes=await sharp(rgb,{raw:{width,height,channels:3}})
    .extract({left:x,top:y,width:Math.min(side,width-x),height:Math.min(side,height-y)})
    .webp({quality:75,effort:4}).toBuffer();
   fs.writeFileSync(file,bytes);
   fs.chmodSync(file,0o644);
   fs.utimesSync(file,315532800,315532800);
   files.push(name);
  }
  execFileSync('zip',['-q','-0','-X',path.resolve(output),...files],{cwd:dir,env:{...process.env,TZ:'UTC'}});
  console.log(files.length+' tiles, '+width+'×'+height+', SHA-256 '+sha(fs.readFileSync(output)));
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
main(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
