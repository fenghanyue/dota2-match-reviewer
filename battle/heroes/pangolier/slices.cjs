'use strict';
const assert=require('node:assert/strict');
const crash='pangolier_shield_crash';
const slash='pangolier_swashbuckle';
module.exports={
 samples:[
  [12,'9167099856',2151200,2152000,crash],
  [13,'9168599919',2377600,2379000,slash]
 ],
 check({key,id,index,at,b,start}){
  if(key===crash||key===slash){
   index.p.overrides['skill:'+key]=true;
   const zs=b.regions.filter(r=>r[13]===3),active=t=>at(t/1000).areas.filter(a=>a.shape===3);
   assert.equal(zs.length,key===crash?8:2);
   for(const z of zs){
    assert.ok(Math.abs(Math.hypot(z[16]-z[4],z[17]-z[5])-1050)<2);
    assert.equal(z[6],key===crash?215:155);
    assert.equal(!!(z[9]&256),key===crash);
    const same=v=>v.from===z[0]&&v.axis[0]===z[16]&&v.axis[1]===z[17];
    assert.ok(active(z[0]).some(same));
    assert.ok(!active(z[1]).some(same));
   }
   if(key===crash)assert.equal(new Set(active(zs[0][0]).map(z=>z.axis.join(','))).size,4);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
