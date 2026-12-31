'use strict';
const assert=require('node:assert/strict');
const hole='enigma_black_hole';
module.exports={
 samples:[
  [0,'9166999993',1030600,1031300,hole],
  [1,'9169518298',620350,624750,hole],
  [2,'9169518298',1169000,1173200,hole],
  [36,'9167099938',1969400,1970000,hole]
 ],
 check({key,id,d,index,at,b,start,card}){
  if(key===hole&&id==='9166999993'){
   const [c]=b.channels;
   assert.equal(c[1]-c[0],133);
   assert.equal(index.playbackTime(1030.69,1030.85,'all'),1030.7);
   assert.equal(card(1030.76)?.count,2);
   assert.equal(card(1030.833),undefined);
   assert.ok(at(1030.833).channels.some(c=>c.interrupted));
  }else if(key===hole&&id==='9167099938'){
   const [c]=b.casts;
   const pull=d.events.filter(e=>e[5]==='modifier_enigma_black_hole_pull');
   assert.deepEqual(pull.map(e=>[e[0],e[2]]),[[65570,'modifier_remove'],[65570,'modifier_add']]);
   assert.ok(d.events.some(e=>e[0]===c[8]&&e[4]==='enigma'&&e[5]==='modifier_tidehunter_ravage'));
   assert.equal(at(1969.433).casts.filter(s=>s.key===hole).length,1);
   const target=d.heroNames.indexOf('tidehunter');
   assert.ok(target>=0);
   for(const t of [1969.433,1969.6,1969.932]){
    const scene=at(t);
    assert.equal(scene.casts.find(c=>c.key===hole)?.interrupted,true);
    assert.ok(!scene.badges.get(target)?.some(s=>s.skill===hole));
    assert.equal(scene.areas.length+scene.cards.length+scene.channels.length,0);
   }
  }else if(key===hole&&start<1000000){
   for(const [t,n] of [[620.499,0],[620.5,2],[621,3],[624.399,3],[624.4,2],[624.5,0]])
    assert.equal(card(t)?.count||0,n,'pull '+t);
   assert.equal(at(624.5).badges.size,2);
   assert.equal(at(624.533).badges.size,0);
  }else if(key===hole){
   const [c]=b.channels;
   assert.equal(c[10],242);assert.equal(c[11],123);
   assert.equal(c[1]-c[0],4000);
   // The pull can outlast all three live badges.
   assert.equal(card(1172.9)?.count,1);assert.equal(card(1173),undefined);
   assert.ok(at(1173).areas.some(a=>a.key===hole));
   assert.ok(!at(1173.033).areas.some(a=>a.key===hole));
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 },
 carryModifiers:['modifier_enigma_black_hole_pull'],
 include(e,key){return key===hole&&e[5]==='modifier_tidehunter_ravage'}
};
