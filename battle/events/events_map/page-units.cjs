'use strict';
const assert=require('node:assert/strict');
async function landscape(frame){
 const map=await frame('world',95,0,0,1);
 for(const kind of [0,1,4,5,6])assert.ok(map.types.includes(kind));
 const siege=await frame('lane',1863.5,10208,21240);
 for(const kind of [0,1,2,3])assert.ok(siege.types.includes(kind));
 const pull=await frame('camp',441.5,21662,12675);
 assert.ok(pull.types.includes(4)&&pull.types.includes(0));
}
module.exports={file:'9165559999.json',at:95,landscape};
