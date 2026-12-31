'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9165034472'({at,casts,by,match}){
  assert.equal(casts('zuus_thundergods_wrath').length,13);
  {
   const k='zuus_thundergods_wrath',when=1848.467;
   assert.equal(by(at(when-.001).casts,k).length,0,k+' appeared early');
   assert.equal(by(at(when).casts,k).length,1,k);
  }
  const scene=at(1848.565);
  {
   const k='zuus_cloud',x=13292.69,y=18688.31,radius=450;
   const [z]=by(scene.areas,k);assert.ok(z,k);assert.equal(z.radius,radius);
   match(z.point[0],x,.03);match(z.point[1],y,.03);
  }
  assert.equal(by(scene.flights,'zuus_thundergods_wrath').length,0);
  assert.equal(new Set(by(scene.hits,'zuus_thundergods_wrath').map(h=>h.target)).size,5);
 }
};
