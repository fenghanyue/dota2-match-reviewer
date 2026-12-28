// The 7.42 WebPs are in row-column order. Keep the low-resolution map
// visible underneath while the local WebView reads the current window.
const MapTiles=(()=>{
 'use strict';
 const width=8192,height=7711,side=1024;
 const maxPixels=6*side*side; // 24 MiB of retained RGBA tiles
 function plan(w,h,z,x,y){
  // Budget for the worst alignment at this zoom so a pan across a seam
  // never changes resolution. Round up screen demand in 128-pixel steps.
  const cols=Math.min(8,Math.ceil(width/(side*z))+1);
  const rows=Math.min(8,Math.ceil(height/(side*z))+1);
  const limit=Math.floor(Math.sqrt(maxPixels/(cols*rows))/64)*64;
  const size=Math.min(side,limit,Math.ceil(Math.max(w/width,h/height)*z*side/128)*128);
  const left=-x*width/z,top=-y*height/z;
  const right=Math.min(width,left+width/z),bottom=Math.min(height,top+height/z);
  const cells=[];
  for(let row=Math.floor(top/side);row*side<bottom;row++){
   for(let col=Math.floor(left/side);col*side<right;col++){
    const dx=(col+.5)*side-(left+right)/2,dy=(row+.5)*side-(top+bottom)/2;
    cells.push({key:row+'-'+col,row,col,distance:dx*dx+dy*dy});
   }
  }
  return {size,cells:cells.sort((a,b)=>a.distance-b.distance)};
 }
 function mount(canvas,folder){
  if(typeof createImageBitmap!=='function'||typeof AbortController==='undefined')return null;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  let view=null,tiles=new Map(),busy=0,scheduled=0;
  function drop(tile){
   tile.request?.abort();
   tile.bitmap?.close();
  }
  function clear(){
   if(!view)return;
   view=null;
   cancelAnimationFrame(scheduled);scheduled=0;
   for(const t of tiles.values())drop(t);
   tiles.clear();
   canvas.hidden=true;
   canvas.width=canvas.height=0;
  }
  function paint(){
   const {w,h,z,x,y}=view;
   // Both neighbours use the exact same rounded screen edge, including
   // at fractional zoom and at the last row (only 543 pixels high).
   const X=i=>Math.round(w*(x+Math.min(width,i*side)*z/width));
   const Y=i=>Math.round(h*(y+Math.min(height,i*side)*z/height));
   ctx.clearRect(0,0,w,h);
   for(const {bitmap,col,row} of tiles.values()){
    if(!bitmap)continue;
    const l=X(col),t=Y(row);
    ctx.drawImage(bitmap,l,t,X(col+1)-l,Y(row+1)-t);
   }
  }
  async function load(t){
   busy++;
   const request=t.request=new AbortController();
   try{
    const response=await fetch(folder+t.key+'.webp',{signal:request.signal});
    if(!response.ok)return;
    const blob=await response.blob();
    if(request.signal.aborted)return;
    const rows=Math.round(t.size*Math.min(side,height-t.row*side)/side);
    const options=t.size===side?{}:{resizeWidth:t.size,resizeHeight:rows,resizeQuality:'high'};
    const bitmap=await createImageBitmap(blob,options);
    // Decoding can finish after a jump, a zoom reset or leaving the page.
    if(request.signal.aborted||bitmap.width!==t.size||bitmap.height!==rows){bitmap.close();return}
    t.bitmap?.close();
    t.bitmap=bitmap;
    if(!scheduled)scheduled=requestAnimationFrame(()=>{scheduled=0;paint()});
   }catch{
    // Missing tiles leave the base visible. Retry only on re-entry.
   }finally{
    busy--;t.request=null;
    pump();
   }
  }
  function pump(){
   for(const t of tiles.values()){
    if(busy>=2)break;
    if(!t.started){t.started=true;load(t)}
   }
  }
  function update(cssWidth,cssHeight,z,x,y){
   const scale=Math.min(window.devicePixelRatio||1,1440/Math.max(cssWidth,cssHeight));
   const w=Math.round(cssWidth*scale),h=Math.round(cssHeight*scale);
   if(document.hidden||z<1.5||w*z<=1100){clear();return}
   if(view&&w===view.w&&h===view.h&&z===view.z&&x===view.x&&y===view.y)return;
   view={w,h,z,x,y};
   const {size,cells}=plan(w,h,z,x,y),next=new Map();
   for(const cell of cells){
    const old=tiles.get(cell.key);
    if(old?.size===size)next.set(cell.key,old);
    else{
     const tile={...cell,size};
     // Keep the smaller bitmap visible until its sharper replacement arrives.
     if(old?.bitmap&&old.size<size){tile.bitmap=old.bitmap;old.bitmap=null}
     next.set(cell.key,tile);
    }
   }
   for(const [key,t] of tiles)if(t!==next.get(key))drop(t);
   tiles=next;
   if(canvas.width!==w)canvas.width=w;
   if(canvas.height!==h)canvas.height=h;
   canvas.hidden=false;
   // A following camera can move inside the player's animation callback.
   // Move the terrain in the same frame as the pins, even while still loading.
   if(scheduled){cancelAnimationFrame(scheduled);scheduled=0}
   paint();
   pump();
  }
  return {update,clear};
 }
 return {mount,plan};
})();
