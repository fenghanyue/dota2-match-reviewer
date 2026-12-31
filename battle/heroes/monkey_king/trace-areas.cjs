// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165199984':[
  ['monkey_king_boundless_strike','areas',{"at":42733,"views":[[42732,0,0,0],[42733,1,1,0],[43007,1,1,0],[43008,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="monkey_king_boundless_strike" && r.cast===20 && r.owner===0);
   const expected={"key":"monkey_king_boundless_strike","actor":2,"cast":20,"owner":0,"point":[16111.364,15875.203],"radius":150,"impact":true,"phase":0,"axis":[16894.191,16647.977],"shape":3};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:151}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['monkey_king_primal_spring','areas',{"at":761733,"views":[[761732,0,0,0],[761733,1,1,0],[762007,1,1,0],[762008,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="monkey_king_primal_spring" && r.cast===613 && r.owner===0);
   const expected={"key":"monkey_king_primal_spring","actor":2,"cast":613,"owner":0,"point":[17663.836,16131.015],"radius":375,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:376}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['monkey_king_wukongs_command','areas',{"at":376800,"views":[[376799,0,0,0],[376800,1,1,0],[380599,1,1,0],[380600,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="monkey_king_wukongs_command" && r.cast===230 && r.owner===4639165);
   const expected={"key":"monkey_king_wukongs_command","actor":2,"cast":230,"owner":4639165,"point":[10401.56,20476.852],"radius":750,"warning":false,"shape":1,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":14000,"from":376800};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:751}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
