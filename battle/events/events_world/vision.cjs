'use strict';
const assert=require('node:assert/strict');
module.exports={
 publicEvents:['death','tower','roshan','barracks','buyback'],
 publicMarker(event,marker){
  if(event[2]==='buyback')assert.equal(marker.point,null);
 }
};
