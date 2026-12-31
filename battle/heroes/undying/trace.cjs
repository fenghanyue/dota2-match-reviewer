// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165539324':[
  ['undying_decay','casts',{"at":68667,"views":[[68666,0,0,0],[68667,1,1,1],[69426,1,1,1],[69427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="undying_decay" && r.cast===22 && r.actor===9);
   const expected={"key":"undying_decay","item":false,"actor":9,"point":[22505,11385],"aim":null,"origin":[22505,11385],"at":68667,"cast":22,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22506,11385]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['undying_decay','hits',{"at":68667,"views":[[68666,0,0,0],[68667,1,1,1],[69026,1,1,1],[69027,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="undying_decay" && r.at===68667 && r.actor===9 && r.target===4);
   const expected={"key":"undying_decay","actor":9,"at":68667,"target":4,"point":[22714,10810],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22715,10810]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['undying_flesh_golem','casts',{"at":520333,"views":[[520332,0,0,0],[520333,1,1,1],[521092,1,1,1],[521093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="undying_flesh_golem" && r.cast===306 && r.actor===9);
   const expected={"key":"undying_flesh_golem","item":false,"actor":9,"point":[23086,9333],"aim":null,"origin":[23086,9333],"at":520333,"cast":306,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[23087,9333]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['undying_soul_rip','casts',{"at":911000,"views":[[910999,0,0,0],[911000,1,1,1],[911759,1,1,1],[911760,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="undying_soul_rip" && r.cast===779 && r.actor===9);
   const expected={"key":"undying_soul_rip","item":false,"actor":9,"point":[10575,20808],"aim":null,"origin":[10575,20808],"at":911000,"cast":779,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10576,20808]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['undying_soul_rip','hits',{"at":911000,"views":[[910999,0,0,0],[911000,1,1,1],[911359,1,1,1],[911360,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="undying_soul_rip" && r.at===911000 && r.actor===9 && r.target===9);
   const expected={"key":"undying_soul_rip","actor":9,"at":911000,"target":9,"handle":15008114,"point":[10575,20808],"phase":0,"heal":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10576,20808]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['undying_tombstone','casts',{"at":199767,"views":[[199766,0,0,0],[199767,1,1,1],[200526,1,1,1],[200527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="undying_tombstone" && r.cast===74 && r.actor===9);
   const expected={"key":"undying_tombstone","item":false,"actor":9,"point":[22209.432835820895,12111.462686567163],"aim":null,"origin":[22214,12114],"at":199767,"cast":74,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22215,12114]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['undying_tombstone','hits',{"at":833,"views":[[832,0,0,0],[833,1,0,0],[1192,1,0,0],[1193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="undying_tombstone" && r.at===833 && r.actor===-1 && r.target===4);
   const expected={"key":"undying_tombstone","actor":-1,"at":833,"target":4,"point":[16965,15305],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[16966,15305]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166799960':[
  ['undying_bite','areas',{"at":2015367,"views":[[2015366,0,0,0],[2015367,1,1,1],[2035366,1,1,0],[2035367,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="undying_bite" && r.cast===2118 && r.owner===3394690);
   const expected={"key":"undying_bite","actor":2,"cast":2118,"owner":3394690,"point":[18004.375,10177.25],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_unit_undying_zombie","axis":null,"phase":0,"normal":20000,"from":2015367};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['undying_bite','badges',{"at":2406200,"views":[[2406199,0,0,0],[2406200,1,1,1],[2409499,1,1,1],[2409500,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_undying_bite_zombie");
   const status=statuses[5].find(s=>s.skill==="undying_bite" && s.kind==="modifier_undying_bite_zombie" && s.from===2406.2);
   assert.ok(status);
   const interval={"from":2406.2,"end":2409.5,"target":5,"expectedEnd":2409.5000001999997,"kind":"modifier_undying_bite_zombie","skill":"undying_bite","mask":15,"flags":4,"removed":2409.5};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_undying_bite_zombie","skill":"undying_bite","rank":2,"benefit":false,"detail":"undying-bite"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['undying_bite','casts',{"at":1538433,"views":[[1538432,0,0,0],[1538433,1,1,1],[1539192,1,1,1],[1539193,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="undying_bite" && r.cast===1573 && r.actor===2);
   const expected={"key":"undying_bite","item":false,"actor":2,"point":[20185,18910],"aim":null,"origin":[20185,18910],"at":1538433,"cast":1573,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[20186,18910]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9169723650':[
  ['undying_decay','areas',{"at":34200,"views":[[34199,0,0,0],[34200,1,1,0],[34474,1,1,0],[34475,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="undying_decay" && r.cast===7 && r.owner===0);
   const expected={"key":"undying_decay","actor":3,"cast":7,"owner":0,"point":[10357.808,21555.262],"radius":325,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:326}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['undying_flesh_golem','badges',{"at":692700,"views":[[692699,0,0,0],[692700,1,1,1],[732699,1,1,0],[732700,0,0,0]],"slot":3},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(3)||[]).filter(r=>r.key==="modifier_undying_flesh_golem");
   const status=statuses[3].find(s=>s.skill==="undying_flesh_golem" && s.kind==="modifier_undying_flesh_golem" && s.from===692.7);
   assert.ok(status);
   const interval={"from":692.7,"end":732.7,"target":3,"expectedEnd":732.7,"kind":"modifier_undying_flesh_golem","skill":"undying_flesh_golem","mask":15,"flags":0,"removed":732.7};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_undying_flesh_golem","skill":"undying_flesh_golem","rank":4,"benefit":true,"detail":"undying-golem"};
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
