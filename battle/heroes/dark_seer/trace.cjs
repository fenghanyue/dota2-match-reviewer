// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9166522313':[
  ['dark_seer_ion_shell','badges',{"at":983300,"views":[[983299,0,0,0],[983300,1,0,1],[1009299,1,0,1],[1009300,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_dark_seer_ion_shell");
   const status=statuses[5].find(s=>s.skill==="dark_seer_ion_shell" && s.kind==="modifier_dark_seer_ion_shell" && s.from===983.3);
   assert.ok(status);
   const interval={"from":983.3,"end":1009.3,"target":5,"expectedEnd":1009.3,"kind":"modifier_dark_seer_ion_shell","skill":"dark_seer_ion_shell","mask":14,"flags":0,"removed":1009.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dark_seer_ion_shell","skill":"dark_seer_ion_shell","rank":4,"benefit":true,"detail":"shell"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_seer_surge','badges',{"at":1475300,"views":[[1475299,0,0,0],[1475300,1,0,1],[1483599,0,0,0],[1483600,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_dark_seer_surge_trail");
   const status=statuses[0].find(s=>s.skill==="dark_seer_surge" && s.kind==="modifier_dark_seer_surge_trail" && s.from===1475.3 && s.auraSerial===46063);
   assert.ok(status);
   const interval={"from":1475.3,"end":1483.6,"target":0,"expectedEnd":1476.3,"kind":"modifier_dark_seer_surge_trail","skill":"dark_seer_surge","mask":15,"flags":8,"removed":1483.6,"auraSerial":46063};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dark_seer_surge_trail","skill":"dark_seer_surge","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_seer_vacuum','areas',{"at":744000,"views":[[743999,0,0,0],[744000,1,0,1],[744274,1,0,1],[744275,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="dark_seer_vacuum" && r.cast===908 && r.owner===0);
   const expected={"key":"dark_seer_vacuum","actor":8,"cast":908,"owner":0,"point":[21112.48,9231.953],"radius":325,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:326}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_seer_vacuum','badges',{"at":744000,"views":[[743999,0,0,0],[744000,1,1,1],[744299,1,1,1],[744300,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_dark_seer_vacuum");
   const status=statuses[0].find(s=>s.skill==="dark_seer_vacuum" && s.kind==="modifier_dark_seer_vacuum" && s.from===744);
   assert.ok(status);
   const interval={"from":744,"end":744.3,"target":0,"expectedEnd":744.3,"kind":"modifier_dark_seer_vacuum","skill":"dark_seer_vacuum","mask":15,"flags":16,"removed":744.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dark_seer_vacuum","skill":"dark_seer_vacuum","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_seer_vacuum','moves',{"at":744000,"views":[[743999,0,0,0],[744000,1,1,1],[744299,1,1,1],[744300,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="dark_seer_vacuum" && r.cast===908 && r.actor===0);
   const expected={"key":"dark_seer_vacuum","actor":0,"cast":908,"origin":[21381,9366],"dest":[21123,9242],"point":[21355,9363]};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[21382,9366]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_seer_wall_of_replica','areas',{"at":951733,"views":[[951732,0,0,0],[951733,1,0,1],[981732,1,0,1],[981733,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="dark_seer_wall_of_replica" && r.cast===1273 && r.owner===8390938);
   const expected={"key":"dark_seer_wall_of_replica","actor":8,"cast":1273,"owner":8390938,"point":[20309.348,9614.363],"radius":0,"warning":false,"shape":2,"unit":false,"unitKey":null,"axis":[19697,10761],"phase":0,"normal":30000,"from":951733};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_seer_wall_of_replica','badges',{"at":951733,"views":[[951732,0,0,0],[951733,1,1,1],[952732,1,1,1],[952733,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_dark_seer_wall_slow");
   const status=statuses[0].find(s=>s.skill==="dark_seer_wall_of_replica" && s.kind==="modifier_dark_seer_wall_slow" && s.from===951.733);
   assert.ok(status);
   const interval={"from":951.733,"end":952.733,"target":0,"expectedEnd":952.733,"kind":"modifier_dark_seer_wall_slow","skill":"dark_seer_wall_of_replica","mask":15,"flags":0,"removed":954.467};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_dark_seer_wall_slow","skill":"dark_seer_wall_of_replica","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_seer_surge','hits',{"at":1475300,"views":[[1475299,0,0,0],[1475300,1,0,1],[1475659,1,0,1],[1475660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="dark_seer_surge" && r.at===1475300 && r.actor===8 && r.target===0);
   const expected={"key":"dark_seer_surge","actor":8,"at":1475300,"target":0,"point":[15300,17093],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[15301,17093]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_seer_vacuum','casts',{"at":744000,"views":[[743999,0,0,0],[744000,1,1,1],[744759,1,1,1],[744760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="dark_seer_vacuum" && r.cast===908 && r.actor===8);
   const expected={"key":"dark_seer_vacuum","item":false,"actor":8,"point":[21253,9373],"aim":null,"origin":[21253,9373],"at":744000,"cast":908,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21254,9373]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_seer_vacuum','hits',{"at":744300,"views":[[744299,0,0,0],[744300,1,1,1],[744659,1,1,1],[744660,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="dark_seer_vacuum" && r.at===744300 && r.actor===8 && r.target===0);
   const expected={"key":"dark_seer_vacuum","actor":8,"at":744300,"target":0,"point":[21123,9242],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21124,9242]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_seer_wall_of_replica','casts',{"at":951700,"views":[[951699,0,0,0],[951700,1,1,1],[952459,1,1,1],[952460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="dark_seer_wall_of_replica" && r.cast===1273 && r.actor===8);
   const expected={"key":"dark_seer_wall_of_replica","item":false,"actor":8,"point":[20518.5,10552.5],"aim":null,"origin":[20513,10545],"at":951700,"cast":1273,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20514,10545]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['dark_seer_wall_of_replica','hits',{"at":951733,"views":[[951732,0,0,0],[951733,1,1,1],[952092,1,1,1],[952093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="dark_seer_wall_of_replica" && r.at===951733 && r.actor===8 && r.target===0);
   const expected={"key":"dark_seer_wall_of_replica","actor":8,"at":951733,"target":0,"point":[20036,10127],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[20037,10127]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
