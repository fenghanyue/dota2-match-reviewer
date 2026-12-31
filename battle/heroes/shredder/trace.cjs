// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166565166':[
  ['shredder_chakram','areas',{"at":515400,"views":[[515399,0,0,0],[515400,1,0,1],[517232,1,0,1],[517233,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="shredder_chakram" && r.cast===540 && r.owner===6489708);
   const expected={"key":"shredder_chakram","actor":6,"cast":540,"owner":6489708,"point":[10070.625,19656.188],"radius":200,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":-1000,"from":515400};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:201}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shredder_chakram','flights',{"at":514833,"views":[[514266,0,0,0],[514267,1,0,1],[514833,1,0,1],[515399,1,0,1],[515400,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="shredder_chakram" && r.cast===540 && r.handle===6335);
   const expected={"key":"shredder_chakram","actor":6,"target":-1,"attack":false,"head":[10356.018638399999,20057.7238894],"tail":[10481.1588624,20233.7804734],"cast":540,"handle":6335,"from":514267,"targetHandle":0,"retract":false,"radius":200};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:6336}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shredder_flamethrower','badges',{"at":2235700,"views":[[2235699,0,0,0],[2235700,1,1,1],[2237699,1,1,0],[2237700,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_shredder_flamethrower_damage");
   const status=statuses[0].find(s=>s.skill==="shredder_flamethrower" && s.kind==="modifier_shredder_flamethrower_damage" && s.from===2235.7);
   assert.ok(status);
   const interval={"from":2235.7,"end":2237.7,"target":0,"expectedEnd":2237.7,"kind":"modifier_shredder_flamethrower_damage","skill":"shredder_flamethrower","mask":15,"flags":0,"removed":2239.567};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_shredder_flamethrower_damage","skill":"shredder_flamethrower","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shredder_timber_chain','flights',{"at":103383,"views":[[103266,0,0,0],[103267,1,0,1],[103383,1,0,1],[103499,1,0,1],[103500,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="shredder_timber_chain" && r.cast===56 && r.handle===367);
   const expected={"key":"shredder_timber_chain","actor":6,"target":-1,"attack":false,"head":[11343.718601999999,20369.397144320003],"tail":[11088.648,20377.523],"cast":56,"handle":367,"from":103267,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:368}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shredder_timber_chain','moves',{"at":103500,"views":[[103499,0,0,0],[103500,1,0,1],[103732,1,0,1],[103733,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="shredder_timber_chain" && r.cast===56 && r.actor===6);
   const expected={"key":"shredder_timber_chain","actor":6,"cast":56,"origin":[11144,20385],"dest":[11144,20385],"ended":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[11145,20385]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shredder_whirling_death','areas',{"at":50433,"views":[[50432,0,0,0],[50433,1,1,1],[50707,1,1,1],[50708,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="shredder_whirling_death" && r.cast===15 && r.owner===7112179);
   const expected={"key":"shredder_whirling_death","actor":6,"cast":15,"owner":7112179,"point":[10131.533,21301.43],"radius":325,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:326}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shredder_chakram','hits',{"at":515133,"views":[[515132,0,0,0],[515133,1,1,1],[515492,1,1,1],[515493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="shredder_chakram" && r.at===515133 && r.actor===6 && r.target===1);
   const expected={"key":"shredder_chakram","actor":6,"at":515133,"target":1,"point":[10163,19590],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10164,19590]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shredder_timber_chain','hits',{"at":164600,"views":[[164599,0,0,0],[164600,1,1,1],[164959,1,1,1],[164960,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="shredder_timber_chain" && r.at===164600 && r.actor===6 && r.target===0);
   const expected={"key":"shredder_timber_chain","actor":6,"at":164600,"target":0,"point":[9777,20690],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[9778,20690]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['shredder_whirling_death','hits',{"at":50433,"views":[[50432,0,0,0],[50433,1,1,1],[50792,1,1,1],[50793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="shredder_whirling_death" && r.at===50433 && r.actor===6 && r.target===1);
   const expected={"key":"shredder_whirling_death","actor":6,"at":50433,"target":1,"point":[10195,21183],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10196,21183]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
