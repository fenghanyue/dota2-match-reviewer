// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['item_red_ledger','badges',{"at":678666,"views":[[569032,0,0,0],[569033,0,0,0],[569034,0,0,0],[678666,1,1,1],[678667,0,0,0],[678668,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_item_red_ledger_bounty");
   // Three refreshes share the same tick. Only the last application survives.
   const simultaneous = Array.from(statuses[1]).filter(s => s.skill === 'item_red_ledger' &&
     s.kind === 'modifier_item_red_ledger_bounty' && s.from === 569.033);
   const interval={"from":569.033,"end":678.667,"target":1,"expectedEnd":null,"kind":"modifier_item_red_ledger_bounty","skill":"item_red_ledger","mask":15,"flags":0,"removed":678.667};
   const verifyIntervals = rows => {
    assert.deepEqual(rows.map(s => [s.actor, s.end, Object.hasOwn(s, 'removed')]), [
     ['furion', 569.033, false], ['furion', 569.033, false], ['furion', 678.667, true]
    ]);
    const discarded = {...interval, end:569.033};
    delete discarded.removed;
    assert.deepEqual(fields(rows[0], discarded), discarded);
    assert.deepEqual(fields(rows[1], discarded), discarded);
    assert.deepEqual(fields(rows[2], interval), interval);
   };
   verifyIntervals(simultaneous);
   const [first, second, last] = simultaneous;
   assert.throws(() => verifyIntervals([first, last]), assert.AssertionError);
   assert.throws(() => verifyIntervals([first, {...second, end:last.end}, last]), assert.AssertionError);
   const missing = {...last};
   delete missing.removed;
   assert.throws(() => verifyIntervals([first, second, missing]), assert.AssertionError);
   const expected={"key":"modifier_item_red_ledger_bounty","skill":"item_red_ledger","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['item_red_ledger','casts',{"at":1033500,"views":[[1033499,0,0,0],[1033500,1,1,0],[1034949,1,1,0],[1034950,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="item_red_ledger" && r.cast===908 && r.actor===1);
   const expected={"key":"item_red_ledger","item":true,"actor":1,"point":[13275.661654135338,16124.255639097744],"aim":null,"origin":[13288,16124],"at":1033500,"cast":908,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13289,16124]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
