'use strict';
const assert=require('node:assert/strict');
module.exports={
 samples:[
  [34,'9166828402',3079600,3079667,'item_harpoon']
 ],
 check({key,id,d,index,at,b,start,end}){
  if(key==='item_harpoon'){
   // Both the end clock and the cast arrived on this packet. Keep the
   // item, actual caster and target, without moving it one tick earlier.
   const [c]=b.casts;
   assert.equal(b.casts.length,1);
   assert.equal(c[0],Math.round(d.duration*1000));
   assert.equal(c[8],100670);
   assert.deepEqual([d.heroNames[c[2]],d.heroNames[c[3]]],['magnataur','invoker']);
   assert.deepEqual([c[5],c[6],c[7]],[11404760,2246927,312748]);
   index.p.overrides['item:'+key]=true;
   const aimed=t=>at(t).casts.filter(a=>a.key===key);
   assert.equal(aimed((c[0]-1)/1000).length,0);
   const shown=aimed(d.duration);
   assert.equal(shown.length,1);
   assert.equal(shown[0].actor,c[2]);
   assert.deepEqual([...shown[0].aim],[23242,21193]);
   // There is a launch on the final tick, but no subsequent impact.
   const [f]=b.flights;
   assert.equal(b.flights.length,1);
   assert.deepEqual([f[0],f[1],f[15]],[c[0],c[0]+1,5]);
   assert.deepEqual([f[7],f[8],f[16]],[c[5],c[7],c[6]]);
   assert.equal(at((c[0]-1)/1000).flights.length,0);
   assert.equal(at(d.duration).flights.length,1);
   assert.equal(at(d.duration).hits.length,0);
   assert.equal(at((c[0]+1)/1000).flights.length,0);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
