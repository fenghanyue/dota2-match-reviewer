// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165658871':[
  ['antimage_blink','moves',{"at":77800,"views":[[77799,0,0,0],[77800,1,0,1]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).moves.filter(r=>r.key==="antimage_blink" && r.cast===33 && r.actor===9);
   const expected={"key":"antimage_blink","phase":0,"cast":33,"origin":[10673,20276],"dest":[10863,20467],"actor":9,"ended":true,"ally":true};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [move]=rows(probe);
   assert.ok(move);
   verify(move);
   assert.throws(()=>verify({...move,origin:[10674,20276]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['antimage_mana_void','areas',{"at":566067,"views":[[566066,0,0,0],[566067,1,1,1],[566341,1,1,1],[566342,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="antimage_mana_void" && r.cast===563 && r.owner===11814167);
   const expected={"key":"antimage_mana_void","actor":9,"cast":563,"owner":11814167,"point":[10469.994,23058.867],"radius":400,"impact":true,"phase":0,"from":566067};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:401}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['antimage_mana_void','badges',{"at":566067,"views":[[566066,0,0,0],[566067,1,1,1],[566366,1,1,1],[566367,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_stunned");
   const status=statuses[0].find(s=>s.skill==="antimage_mana_void" && s.kind==="modifier_stunned" && s.from===566.067);
   assert.ok(status);
   const interval={"from":566.067,"end":566.367,"target":0,"expectedEnd":566.367,"kind":"modifier_stunned","skill":"antimage_mana_void","mask":15,"flags":0,"removed":566.367};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_stunned","skill":"antimage_mana_void","rank":1,"benefit":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['antimage_persectur','badges',{"at":93867,"views":[[93866,0,0,0],[93867,1,1,1],[94632,1,1,1],[94633,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_antimage_persectur_slow");
   const status=statuses[0].find(s=>s.skill==="antimage_persectur" && s.kind==="modifier_antimage_persectur_slow" && s.from===93.867);
   assert.ok(status);
   const interval={"from":93.867,"end":94.633,"target":0,"expectedEnd":94.617,"kind":"modifier_antimage_persectur_slow","skill":"antimage_persectur","mask":15,"flags":0,"removed":94.633};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_antimage_persectur_slow","skill":"antimage_persectur","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['antimage_mana_void','casts',{"at":566067,"views":[[566066,0,0,0],[566067,1,1,1],[566826,1,1,1],[566827,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="antimage_mana_void" && r.cast===563 && r.actor===9);
   const expected={"key":"antimage_mana_void","item":false,"actor":9,"point":[10069,23020],"aim":[10470,23059],"origin":[10069,23020],"at":566067,"cast":563,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[10070,23020]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['antimage_mana_void','hits',{"at":566067,"views":[[566066,0,0,0],[566067,1,1,1],[566426,1,1,1],[566427,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="antimage_mana_void" && r.at===566067 && r.actor===9 && r.target===0);
   const expected={"key":"antimage_mana_void","actor":9,"target":0,"at":566067,"point":[10470,23059],"amount":264,"countered":false,"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[10471,23059]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
