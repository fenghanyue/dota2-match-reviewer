'use strict';
const assert=require('node:assert/strict');
const rank=1,matches=15;
function ledger({samples,total}){
 for(const s of samples)assert.equal(s.kez_grappling_claw,s.tree+s.unit,s.id);
 assert.deepEqual(['unit','tree'].map(total),[380,251]);
}
function geometry(s,d){
 const b=d.battle,actor=c=>d.heroNames[c[2]];
 const units=new Set(),trees=new Set();
 let model;
 for(const z of b.regions){
  const i=z[2],c=b.casts[i],k=b.names[c[1]];
  if(actor(c)==='kez'&&k==='kez_grappling_claw'&&(z[9]&512)&&z[20]>0){
   assert.ok(z[1]>=z[0]&&z[16]>0&&z[17]>0,s.id+' claw anchor '+i);
   // Four point-blank unit casts create and destroy the particle in the
   // same packet. The real tracking projectile and hit survive separately.
   if(z[1]===z[0]){
    assert.ok(c[3]>=0&&c[7]===z[3]&&Math.hypot(z[4]-z[16],z[5]-z[17])<150,s.id);
    const hit=b.hits.find(h=>h[1]===c[1]&&h[2]===c[2]&&h[3]===c[3]&&h[0]>=c[0]&&h[0]<=c[0]+70);
    model??=require('../../../scripts/battle-tests/player.cjs').load(d);
    const launch=model.at((c[0]+1)/1000);
    assert.equal(launch.flights.filter(f=>f.cast===i).length,1,s.id);
    assert.ok(!launch.kez.some(cue=>cue.kind==='hook'),s.id);
    assert.ok(hit&&model.at(hit[0]/1000).hits.some(h=>h.key===k&&h.target===c[3]),s.id);
   }
   (z[3]===0?trees:units).add(i);
  }
 }
 assert.equal(units.size,s.unit,s.id+' unit anchors');
 assert.equal(trees.size,s.tree,s.id+' tree anchors');
}
module.exports={rank,matches,ledger,geometry};
