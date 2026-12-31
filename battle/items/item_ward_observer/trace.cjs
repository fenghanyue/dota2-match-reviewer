// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['item_ward_observer','areas',{"at":44200,"views":[[44199,0,0,0],[44200,1,0,1],[404199,1,0,1],[404200,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="item_ward_observer" && r.cast===23 && r.owner===4753218);
   const expected={"key":"item_ward_observer","actor":9,"cast":23,"owner":4753218,"point":[22555.562,10127.219],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_observer_wards","axis":null,"phase":0,"normal":0,"from":44200};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_ward_observer','casts',{"at":44200,"views":[[44199,0,0,0],[44200,1,1,1],[45649,1,1,1],[45650,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_ward_observer" && r.cast===23 && r.actor===9);
   const expected={"key":"item_ward_observer","item":true,"actor":9,"point":[22716,10531],"aim":null,"origin":[22716,10531],"at":44200,"cast":23,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22717,10531]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
