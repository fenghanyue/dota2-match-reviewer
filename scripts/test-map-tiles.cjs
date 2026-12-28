'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

async function testMapTiles(){
 const frames=new Map(),live=new Set(),reads=[],draws=[],failed=new Set();
 let clock=0,active=0,peak=0,hold;
 const ctx={clearRect(){draws.length=0},drawImage(b,x,y,w,h){draws.push([b.name,x,y,w,h])}};
 const canvas={hidden:true,width:0,height:0,getContext(){return ctx}};
 const env={
  window:{devicePixelRatio:3},document:{hidden:false},AbortController,
  requestAnimationFrame(cb){frames.set(++clock,cb);return clock},
  cancelAnimationFrame(n){frames.delete(n)},
  async fetch(url){
   assert.match(url,/^assets\/map742\/[0-7]-[0-7]\.webp$/);
   const key=path.basename(url,'.webp');reads.push(key);
   return {ok:!failed.has(key),blob:async()=>key};
  },
  async createImageBitmap(name,options){
   active++;peak=Math.max(peak,active);
   await hold;active--;
   const b={name,width:options.resizeWidth||1024,height:options.resizeHeight||(name.startsWith('7-')?543:1024),
    close(){assert(live.delete(this),'closed twice')}};
   live.add(b);return b;
  }
 };
 const src=fs.readFileSync(path.join(__dirname,'../web/map-tiles.js'),'utf8');
 const tiles=vm.runInNewContext(src+'\nMapTiles',env);
 const reset=()=>{assert(canvas.hidden);assert.equal(canvas.width*canvas.height,0);assert.equal(live.size,0)};
 const flush=async()=>{
  await new Promise(r=>setImmediate(r));
  for(const [k,cb] of frames){frames.delete(k);cb()}
 };
 // Independent intersection test across the grid, including both padded
 // edges, exactly aligned boundaries and the partial bottom row.
 for(const z of [1.5,1.75,2,2.6,3.4,4,5,6,7.5,7.66,8,9,10]){
  for(let a=0;a<=12;a++)for(let b=0;b<=12;b++){
   const x=(1-z)*a/12,y=(1-z)*b/12;
   const {cells,size}=tiles.plan(1440,1355,z,x,y);
   assert(size<=1024&&cells.length*size*size*4<=24*1024**2);
   const expected=[];
   for(let r=0;r<8;r++)for(let c=0;c<8;c++)
    if(c*z/8+x<1-1e-10&&(c+1)*z/8+x>1e-10&&r*1024*z/7711+y<1-1e-10&&(r+1)*1024*z/7711+y>1e-10)
     expected.push(r+'-'+c);
   assert.deepEqual(Array.from(cells,t=>t.key).sort(),expected,[z,x,y].join(','));
  }
 }
 const renderer=tiles.mount(canvas,'assets/map742/');
 const move=(z,x,y)=>renderer.update(360,339,z,x,y);
 move(1,0,0);reset();assert.equal(reads.length,0);
 move(10,-4.5,-4.5);await flush();
 assert.equal(canvas.width,1080);assert.equal(canvas.height,1017);
 assert.equal(peak,2);assert.equal(live.size,4);assert.equal(draws.length,4);
 assert.equal([...live].reduce((n,b)=>n+b.width*b.height*4,0),16*1024**2);
 const firstX=draws[0][1];
 move(10,-4.49,-4.5);
 assert.notEqual(firstX,draws[0][1],'cached terrain moves in the current frame');
 await flush();assert.equal(reads.length,4,'same tiles decoded twice');
 move(10,-9,-9);await flush();
 assert.equal(live.size,2);assert(draws.every(([k])=>k.endsWith('-7')));
 const [,l,t,w,h]=draws.find(([k])=>k==='7-7');
 assert.equal(l+w,canvas.width);assert.equal(t+h,canvas.height);
 const upper=draws.find(([k])=>k==='6-7');
 assert.equal(upper[2]+upper[4],t,'gap above partial row');
 move(2.6,-.8,-.8);await flush();
 assert([...live].every(b=>b.width===384));assert.equal(live.size,16);
 env.document.hidden=true;move(2.6,-.8,-.8);reset();env.document.hidden=false;
 failed.add('0-0');move(10,0,0);await flush();
 assert.equal(draws.length,0);assert.equal(live.size,0);
 const count=reads.length;
 move(10,-.01,0);await flush();assert.equal(reads.length,count,'error retried every frame');
 failed.clear();
 let release;
 hold=new Promise(r=>{release=r});
 move(10,-4.5,-4.5);await flush();assert.equal(active,2);
 move(10,-9,-9);move(1,0,0);release();await flush();
 reset();assert.equal(peak,2);assert.equal(frames.size,0);
 move(10,0,0);await flush();assert.equal(live.size,1);
 renderer.clear();reset();
 console.log('PASS 8K tile coverage, resolution, memory budget, cancellation, fallback and release');
}
if(require.main===module)testMapTiles().catch(e=>{console.error(e);process.exitCode=1});
module.exports=testMapTiles;
