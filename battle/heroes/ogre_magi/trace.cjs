// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679765':[
  ['ogre_magi_bloodlust','badges',{"at":700300,"views":[[700299,0,0,0],[700300,1,0,1],[730299,1,0,1],[730300,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_ogre_magi_bloodlust");
   const status=statuses[5].find(s=>s.skill==="ogre_magi_bloodlust" && s.kind==="modifier_ogre_magi_bloodlust" && s.from===700.3);
   assert.ok(status);
   const interval={"from":700.3,"end":730.3,"target":5,"expectedEnd":730.3,"kind":"modifier_ogre_magi_bloodlust","skill":"ogre_magi_bloodlust","mask":10,"flags":0,"removed":730.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ogre_magi_bloodlust","skill":"ogre_magi_bloodlust","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ogre_magi_fireblast','badges',{"at":321833,"views":[[321832,0,0,0],[321833,1,1,1],[323032,1,1,1],[323033,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="ogre_magi_fireblast" && s.kind==="modifier_stunned" && s.from===321.833);
   assert.ok(status);
   const interval={"from":321.833,"end":323.033,"target":0,"expectedEnd":323.033,"kind":"modifier_stunned","skill":"ogre_magi_fireblast","mask":15,"flags":0,"removed":323.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"ogre_magi_fireblast","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ogre_magi_ignite','badges',{"at":38467,"views":[[38466,0,0,0],[38467,1,1,1],[45466,1,1,1],[45467,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_ogre_magi_ignite");
   const status=statuses[0].find(s=>s.skill==="ogre_magi_ignite" && s.kind==="modifier_ogre_magi_ignite" && s.from===38.467);
   assert.ok(status);
   const interval={"from":38.467,"end":45.467,"target":0,"expectedEnd":45.467,"kind":"modifier_ogre_magi_ignite","skill":"ogre_magi_ignite","mask":15,"flags":0,"removed":45.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ogre_magi_ignite","skill":"ogre_magi_ignite","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ogre_magi_ignite','flights',{"at":37667,"views":[[37266,0,0,0],[37267,1,0,0],[37667,1,0,0],[38066,1,0,0],[38067,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="ogre_magi_ignite" && r.cast===19 && r.handle===1073741893);
   const expected={"key":"ogre_magi_ignite","actor":9,"target":-1,"attack":false,"head":[10349.067669172933,20231.42105263158],"tail":[10485.53,20113.46],"cast":19,"handle":1073741893,"from":37267,"targetHandle":15223211};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073741894}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ogre_magi_smash','badges',{"at":1495900,"views":[[1495899,0,0,0],[1495900,1,1,1],[1520899,1,0,1],[1520900,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_ogre_magi_smash_buff");
   const status=statuses[5].find(s=>s.skill==="ogre_magi_smash" && s.kind==="modifier_ogre_magi_smash_buff" && s.from===1495.9);
   assert.ok(status);
   const interval={"from":1495.9,"end":1520.9,"target":5,"expectedEnd":1520.9,"kind":"modifier_ogre_magi_smash_buff","skill":"ogre_magi_smash","mask":15,"flags":0,"removed":1520.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ogre_magi_smash_buff","skill":"ogre_magi_smash","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ogre_magi_smash','flights',{"at":1376900,"views":[[1376866,0,0,0],[1376867,1,0,0],[1376900,1,0,0],[1376932,1,0,0],[1376933,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="ogre_magi_smash" && r.cast===-1 && r.handle===1073750811);
   const expected={"key":"ogre_magi_smash","actor":9,"target":4,"attack":false,"head":[17036,16738],"tail":[17011,16700],"cast":-1,"handle":1073750811,"from":1376867,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:1073750812}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ogre_magi_fireblast','casts',{"at":293233,"views":[[293232,0,0,0],[293233,1,1,1],[293992,1,1,1],[293993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ogre_magi_fireblast" && r.cast===260 && r.actor===9);
   const expected={"key":"ogre_magi_fireblast","item":false,"actor":9,"point":[9766,20160],"aim":[10051,19703],"origin":[9766,20160],"at":293233,"cast":260,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[9767,20160]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ogre_magi_fireblast','hits',{"at":293233,"views":[[293232,0,0,0],[293233,1,1,1],[293592,1,1,1],[293593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="ogre_magi_fireblast" && r.at===293233 && r.actor===9 && r.target===2);
   const expected={"key":"ogre_magi_fireblast","actor":9,"at":293233,"target":2,"point":[10051,19703],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10052,19703]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ogre_magi_ignite','casts',{"at":37233,"views":[[37232,0,0,0],[37233,1,1,1],[37992,1,1,1],[37993,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ogre_magi_ignite" && r.cast===19 && r.actor===9);
   const expected={"key":"ogre_magi_ignite","item":false,"actor":9,"point":[10671.567164179105,19988.462686567163],"aim":[10084,20464],"origin":[10667,19991],"at":37233,"cast":19,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10668,19991]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ogre_magi_ignite','hits',{"at":38467,"views":[[38466,0,0,0],[38467,1,1,1],[38826,1,1,1],[38827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="ogre_magi_ignite" && r.at===38467 && r.actor===9 && r.target===0);
   const expected={"key":"ogre_magi_ignite","actor":9,"at":38467,"target":0,"point":[9837,20690],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9838,20690]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ogre_magi_smash','casts',{"at":1371267,"views":[[1371266,0,0,0],[1371267,1,1,1],[1372026,1,1,1],[1372027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="ogre_magi_smash" && r.cast===1790 && r.actor===9);
   const expected={"key":"ogre_magi_smash","item":false,"actor":9,"point":[16789,16725],"aim":null,"origin":[16789,16725],"at":1371267,"cast":1790,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[16790,16725]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['ogre_magi_smash','hits',{"at":1376867,"views":[[1376866,0,0,0],[1376867,1,1,1],[1377226,1,1,1],[1377227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="ogre_magi_smash" && r.at===1376867 && r.actor===9 && r.target===4);
   const expected={"key":"ogre_magi_smash","actor":9,"at":1376867,"target":4,"point":[17046,16754],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[17047,16754]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166522850':[
  ['ogre_magi_unrefined_fireblast','badges',{"at":1733367,"views":[[1733366,0,0,0],[1733367,1,1,1],[1734599,1,1,1],[1734600,0,0,0]],"slot":1},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(1)||[]).filter(r=>r.key==="modifier_ogre_magi_fireblast_multicast");
   const status=statuses[1].find(s=>s.skill==="ogre_magi_unrefined_fireblast" && s.kind==="modifier_ogre_magi_fireblast_multicast" && s.from===1733.367);
   assert.ok(status);
   const interval={"from":1733.367,"end":1734.6,"target":1,"expectedEnd":null,"kind":"modifier_ogre_magi_fireblast_multicast","skill":"ogre_magi_unrefined_fireblast","mask":15,"flags":0,"removed":1734.6};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_ogre_magi_fireblast_multicast","skill":"ogre_magi_unrefined_fireblast","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
