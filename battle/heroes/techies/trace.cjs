// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165034472':[
  ['techies_land_mines','areas',{"at":509700,"views":[[509699,0,0,0],[509700,1,1,1],[511732,1,1,1],[511733,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="techies_land_mines" && r.cast===533 && r.owner===12306220);
   const expected={"key":"techies_land_mines","actor":3,"cast":533,"owner":12306220,"point":[11496.719,21587],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_techies_land_mine","axis":null,"phase":0,"normal":-1000,"from":509700};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['techies_land_mines','badges',{"at":514267,"views":[[514266,0,0,0],[514267,1,1,1],[518266,1,1,1],[518267,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_techies_land_mine_burn");
   const status=statuses[5].find(s=>s.skill==="techies_land_mines" && s.kind==="modifier_techies_land_mine_burn" && s.from===514.267);
   assert.ok(status);
   const interval={"from":514.267,"end":518.267,"target":5,"expectedEnd":518.267,"kind":"modifier_techies_land_mine_burn","skill":"techies_land_mines","mask":15,"flags":0,"removed":518.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_techies_land_mine_burn","skill":"techies_land_mines","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['techies_minefield_sign','areas',{"at":2461867,"views":[[2461866,0,0,0],[2461867,1,1,1],[2481866,1,1,1],[2481867,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="techies_minefield_sign" && r.cast===3732 && r.owner===16500490);
   const expected={"key":"techies_minefield_sign","actor":3,"cast":3732,"owner":16500490,"point":[13752.594,18029.031],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":null,"axis":null,"phase":0,"normal":240000,"from":2461867};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['techies_minefield_sign','badges',{"at":2474400,"views":[[2474399,0,0,0],[2474400,1,1,1],[2477066,0,0,0],[2477067,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_techies_minefield_sign_scepter_aura");
   const status=statuses[6].find(s=>s.skill==="techies_minefield_sign" && s.kind==="modifier_techies_minefield_sign_scepter_aura" && s.from===2474.4 && s.auraSerial===147374);
   assert.ok(status);
   const interval={"from":2474.4,"end":2477.067,"target":6,"expectedEnd":2474.9,"kind":"modifier_techies_minefield_sign_scepter_aura","skill":"techies_minefield_sign","mask":15,"flags":8,"removed":2477.067,"auraSerial":147374};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_techies_minefield_sign_scepter_aura","skill":"techies_minefield_sign","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['techies_reactive_tazer','badges',{"at":1645267,"views":[[1645266,0,0,0],[1645267,1,1,0],[1646032,1,1,0],[1646033,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_techies_reactive_tazer");
   const status=statuses[0].find(s=>s.skill==="techies_reactive_tazer" && s.kind==="modifier_techies_reactive_tazer" && s.from===1645.267);
   assert.ok(status);
   const interval={"from":1645.267,"end":1646.033,"target":0,"expectedEnd":1651.267,"kind":"modifier_techies_reactive_tazer","skill":"techies_reactive_tazer","mask":15,"flags":0,"removed":1646.033};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_techies_reactive_tazer","skill":"techies_reactive_tazer","rank":5,"benefit":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['techies_sticky_bomb','areas',{"at":106400,"views":[[106399,0,0,0],[106400,1,1,0],[109466,1,1,0],[109467,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="techies_sticky_bomb" && r.cast===80 && r.owner===14862431);
   const expected={"key":"techies_sticky_bomb","actor":3,"cast":80,"owner":14862431,"point":[21603.156,14555.031],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_techies_remote_mine","axis":null,"phase":0,"normal":-1000,"from":106400};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['techies_sticky_bomb','badges',{"at":147267,"views":[[147266,0,0,0],[147267,1,1,1],[150266,1,1,1],[150267,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_techies_sticky_bomb_slow_secondary");
   const status=statuses[5].find(s=>s.skill==="techies_sticky_bomb" && s.kind==="modifier_techies_sticky_bomb_slow_secondary" && s.from===147.267);
   assert.ok(status);
   const interval={"from":147.267,"end":150.267,"target":5,"expectedEnd":150.267,"kind":"modifier_techies_sticky_bomb_slow_secondary","skill":"techies_sticky_bomb","mask":15,"flags":0,"removed":150.267};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_techies_sticky_bomb_slow_secondary","skill":"techies_sticky_bomb","rank":5,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['techies_suicide','badges',{"at":396900,"views":[[396899,0,0,0],[396900,1,1,1],[397899,1,1,1],[397900,0,0,0]],"slot":6},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(6)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[6].find(s=>s.skill==="techies_suicide" && s.kind==="modifier_stunned" && s.from===396.9);
   assert.ok(status);
   const interval={"from":396.9,"end":397.9,"target":6,"expectedEnd":397.9,"kind":"modifier_stunned","skill":"techies_suicide","mask":15,"flags":0,"removed":397.9};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"techies_suicide","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['techies_land_mines','casts',{"at":509700,"views":[[509699,0,0,0],[509700,1,1,1],[510459,1,1,1],[510460,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="techies_land_mines" && r.cast===533 && r.actor===3);
   const expected={"key":"techies_land_mines","item":false,"actor":3,"point":[11634,21167],"aim":null,"origin":[11634,21167],"at":509700,"cast":533,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[11635,21167]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['techies_land_mines','hits',{"at":511700,"views":[[511699,0,0,0],[511700,1,1,1],[512059,1,1,1],[512060,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="techies_land_mines" && r.at===511700 && r.actor===3 && r.target===8);
   const expected={"key":"techies_land_mines","actor":3,"at":511700,"target":8,"point":[11480,21593],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11481,21593]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['techies_minefield_sign','casts',{"at":2461867,"views":[[2461866,0,0,0],[2461867,1,1,1],[2462626,1,1,1],[2462627,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="techies_minefield_sign" && r.cast===3732 && r.actor===3);
   const expected={"key":"techies_minefield_sign","item":false,"actor":3,"point":[13895,18181],"aim":null,"origin":[13895,18181],"at":2461867,"cast":3732,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[13896,18181]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['techies_minefield_sign','hits',{"at":2472500,"views":[[2472499,0,0,0],[2472500,1,1,1],[2472859,1,1,1],[2472860,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="techies_minefield_sign" && r.at===2472500 && r.actor===3 && r.target===8);
   const expected={"key":"techies_minefield_sign","actor":3,"at":2472500,"target":8,"point":[13885,18031],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[13886,18031]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['techies_sticky_bomb','casts',{"at":106400,"views":[[106399,0,0,0],[106400,1,1,0],[107159,1,1,0],[107160,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="techies_sticky_bomb" && r.cast===80 && r.actor===3);
   const expected={"key":"techies_sticky_bomb","item":false,"actor":3,"point":[21603,14555],"aim":null,"origin":[21603,14555],"at":106400,"cast":80,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[21604,14555]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['techies_sticky_bomb','hits',{"at":109433,"views":[[109432,0,0,0],[109433,1,1,1],[109792,1,1,0],[109793,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="techies_sticky_bomb" && r.at===109433 && r.actor===3 && r.target===9);
   const expected={"key":"techies_sticky_bomb","actor":3,"at":109433,"target":9,"point":[19917,14311],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[19918,14311]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
