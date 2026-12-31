'use strict';
const assert=require('node:assert/strict');
const keys=["ogre_magi_bloodlust","ogre_magi_fireblast","ogre_magi_ignite"];
function order(d,c,key,orders){
 const label=d.id+' '+key+' '+c[8];
 const i=orders.findLastIndex(row=>row[0]<=c[8]);
 assert.ok(i>=0&&c[8]-c[15]<=120&&c[2]>=0&&!key.startsWith('item_'),label);
 const [tick,actor,ability,type,target,count,queue,point,seq]=orders[i];
 assert.deepEqual([tick,actor,ability,type,count,queue],[c[15],c[5],c[6],c[11],1,0],label);
 assert.ok(type===5&&point===1||type===6&&target>0&&target===c[7]&&c[16]===3,label);
 return [key,tick,c[8],c[0],c[8]-tick,actor,ability,seq,type,type===6?target:''];
}
module.exports={keys,order};
