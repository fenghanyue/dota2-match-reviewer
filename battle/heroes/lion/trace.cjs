// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165658871':[
  ['lion_finger_of_death','areas',{"at":669467,"views":[[669466,0,0,0],[669467,1,1,1],[669732,1,1,1],[669733,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="lion_finger_of_death" && r.cast===685 && r.owner===13632902);
   const expected={"key":"lion_finger_of_death","actor":8,"cast":685,"owner":13632902,"point":[21968.5,11059.25],"radius":0,"warning":false,"shape":3,"unit":false,"unitKey":null,"axis":[21143,10222],"phase":0,"normal":250,"from":669467};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lion_finger_of_death','badges',{"at":1306300,"views":[[1306299,0,0,0],[1306300,1,1,1],[1309299,1,1,1],[1309300,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_lion_finger_of_death_delay");
   const status=statuses[0].find(s=>s.skill==="lion_finger_of_death" && s.kind==="modifier_lion_finger_of_death_delay" && s.from===1306.3);
   assert.ok(status);
   const interval={"from":1306.3,"end":1309.3,"target":0,"expectedEnd":1309.3,"kind":"modifier_lion_finger_of_death_delay","skill":"lion_finger_of_death","mask":15,"flags":0,"removed":1309.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_lion_finger_of_death_delay","skill":"lion_finger_of_death","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lion_impale','badges',{"at":53000,"views":[[52999,0,0,0],[53000,1,1,1],[54299,1,1,1],[54300,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_lion_impale");
   const status=statuses[0].find(s=>s.skill==="lion_impale" && s.kind==="modifier_lion_impale" && s.from===53);
   assert.ok(status);
   const interval={"from":53,"end":54.3,"target":0,"expectedEnd":54.3,"kind":"modifier_lion_impale","skill":"lion_impale","mask":15,"flags":0,"removed":54.3};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_lion_impale","skill":"lion_impale","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lion_impale','flights',{"at":35933,"views":[[35799,0,0,0],[35800,1,0,0],[35933,1,0,0],[36066,1,0,0],[36067,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).flights.filter(r=>r.key==="lion_impale" && r.cast===7 && r.handle===76);
   const expected={"key":"lion_impale","actor":8,"target":-1,"attack":false,"head":[10748.9579092,21442.4805414],"tail":[11112.948,21363.785],"cone":[11112.948,21363.785,140,140],"cast":7,"handle":76,"from":35800,"targetHandle":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [flight]=rows(probe);
   assert.ok(flight);
   verify(flight);
   assert.throws(()=>verify({...flight,handle:77}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lion_mana_drain','badges',{"at":251400,"views":[[251399,0,0,0],[251400,1,1,1],[253832,1,1,1],[253833,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_lion_mana_drain");
   const status=statuses[0].find(s=>s.skill==="lion_mana_drain" && s.kind==="modifier_lion_mana_drain" && s.from===251.4);
   assert.ok(status);
   const interval={"from":251.4,"end":253.833,"target":0,"expectedEnd":256.4,"kind":"modifier_lion_mana_drain","skill":"lion_mana_drain","mask":15,"flags":0,"removed":253.833};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_lion_mana_drain","skill":"lion_mana_drain","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lion_mana_drain','channels',{"at":167633,"views":[[166799,0,0,0],[166800,1,1,1],[167633,1,1,1],[168466,1,1,1],[168467,1,1,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="lion_mana_drain" && r.cast===120);
   const expected={"key":"lion_mana_drain","actor":8,"cast":120,"dest":null,"elapsed":833,"normal":5100};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:834}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lion_to_hell_and_back','badges',{"at":82833,"views":[[82832,0,0,0],[82833,1,1,1],[83232,1,0,1],[83233,0,0,0]],"slot":8},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(8)||[]).filter(r=>r.key==="modifier_lion_to_hell_and_back_buff");
   const status=statuses[8].find(s=>s.skill==="lion_to_hell_and_back" && s.kind==="modifier_lion_to_hell_and_back_buff" && s.from===82.833);
   assert.ok(status);
   const interval={"from":82.833,"end":83.233,"target":8,"expectedEnd":97.833,"kind":"modifier_lion_to_hell_and_back_buff","skill":"lion_to_hell_and_back","mask":15,"flags":0,"removed":83.233};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_lion_to_hell_and_back_buff","skill":"lion_to_hell_and_back","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lion_voodoo','badges',{"at":415200,"views":[[415199,0,0,0],[415200,1,1,1],[417199,1,1,1],[417200,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_lion_voodoo");
   const status=statuses[0].find(s=>s.skill==="lion_voodoo" && s.kind==="modifier_lion_voodoo" && s.from===415.2);
   assert.ok(status);
   const interval={"from":415.2,"end":417.2,"target":0,"expectedEnd":417.2,"kind":"modifier_lion_voodoo","skill":"lion_voodoo","mask":15,"flags":4,"removed":417.2};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_lion_voodoo","skill":"lion_voodoo","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lion_finger_of_death','casts',{"at":669467,"views":[[669466,0,0,0],[669467,1,1,1],[670226,1,1,1],[670227,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="lion_finger_of_death" && r.cast===685 && r.actor===8);
   const expected={"key":"lion_finger_of_death","item":false,"actor":8,"point":[21969,11059],"aim":[21143,10222],"origin":[21969,11059],"at":669467,"cast":685,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21970,11059]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lion_finger_of_death','hits',{"at":669733,"views":[[669732,0,0,0],[669733,1,1,1],[670092,1,1,1],[670093,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="lion_finger_of_death" && r.at===669733 && r.actor===8 && r.target===3);
   const expected={"key":"lion_finger_of_death","actor":8,"at":669733,"target":3,"point":[21064,10170],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[21065,10170]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lion_impale','casts',{"at":35767,"views":[[35766,0,0,0],[35767,1,1,1],[36526,1,1,1],[36527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="lion_impale" && r.cast===7 && r.actor===8);
   const expected={"key":"lion_impale","item":false,"actor":8,"point":[11113,21364],"aim":[10331,21532],"origin":[11113,21364],"at":35767,"cast":7,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11114,21364]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lion_impale','hits',{"at":36533,"views":[[36532,0,0,0],[36533,1,1,1],[36892,1,1,1],[36893,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="lion_impale" && r.at===36533 && r.actor===8 && r.target===1);
   const expected={"key":"lion_impale","actor":8,"at":36533,"target":1,"point":[10276,21543],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10277,21543]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lion_mana_drain','casts',{"at":166800,"views":[[166799,0,0,0],[166800,1,1,1],[167559,1,1,1],[167560,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="lion_mana_drain" && r.cast===120 && r.actor===8);
   const expected={"key":"lion_mana_drain","item":false,"actor":8,"point":[10574,21373],"aim":null,"origin":[10574,21373],"at":166800,"cast":120,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10575,21373]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['lion_voodoo','casts',{"at":307400,"views":[[307399,0,0,0],[307400,1,1,1],[308159,1,1,1],[308160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="lion_voodoo" && r.cast===263 && r.actor===8);
   const expected={"key":"lion_voodoo","item":false,"actor":8,"point":[10867,21078],"aim":[10416,20835],"origin":[10867,21078],"at":307400,"cast":263,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10868,21078]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166249949':[
  ['lion_voodoo','areas',{"at":2179533,"views":[[2179532,0,0,0],[2179533,1,0,1],[2179807,1,0,1],[2179808,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="lion_voodoo" && r.cast===2103 && r.owner===0);
   const expected={"key":"lion_voodoo","actor":5,"cast":2103,"owner":0,"point":[17182.55,10134.975],"radius":250,"impact":true,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:251}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
