'use strict';
const assert=require('node:assert/strict');
const shackle='windrunner_shackleshot';
module.exports={
 samples:[
  [5,'9167599923',1248500,1249900,shackle]
 ],
 check({key,id,at,b,start}){
  if(key===shackle){
   const [dart]=b.flights;
   assert.equal(dart[15],2);
   assert.equal(at(1249.399).flights.length,1);
   assert.equal(at(1249.4).flights.length,0);
   assert.equal(at(1249.4).hits.length,0);
   for(const view of ['rad','dire'])assert.equal(at(1249,view).flights.length,0);
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
