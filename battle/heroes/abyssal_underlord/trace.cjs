// 7.42 playback at 13d3fb0. Rows are [ms, all, Radiant, Dire].
'use strict';
const assert=require('node:assert/strict');
const {fields}=require('../../../scripts/battle-tests/trace.cjs');
module.exports={
 '9165679765':[
  ['abyssal_underlord_atrophy_aura','badges',{"at":717333,"views":[[717332,0,0,0],[717333,1,1,1],[720432,1,1,0],[720433,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_abyssal_underlord_atrophy_aura_effect");
   const status=statuses[0].find(s=>s.skill==="abyssal_underlord_atrophy_aura" && s.kind==="modifier_abyssal_underlord_atrophy_aura_effect" && s.from===717.333 && s.auraSerial===21084);
   assert.ok(status);
   const interval={"from":717.333,"end":720.433,"target":0,"expectedEnd":717.833,"kind":"modifier_abyssal_underlord_atrophy_aura_effect","skill":"abyssal_underlord_atrophy_aura","mask":15,"flags":8,"removed":720.433,"auraSerial":21084};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_abyssal_underlord_atrophy_aura_effect","skill":"abyssal_underlord_atrophy_aura","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abyssal_underlord_dark_portal','areas',{"at":713733,"views":[[713732,0,0,0],[713733,1,0,1],[733732,1,0,1],[733733,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="abyssal_underlord_dark_portal" && r.cast===743 && r.owner===13388700);
   const expected={"key":"abyssal_underlord_dark_portal","actor":5,"cast":743,"owner":13388700,"point":[23072,13472],"radius":0,"warning":false,"shape":0,"unit":true,"unitKey":"npc_dota_unit_underlord_portal","axis":null,"phase":0,"normal":20000,"from":713733};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:1}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abyssal_underlord_firestorm','areas',{"at":98400,"views":[[98366,0,0,0],[98367,1,1,1],[98400,1,1,1],[104399,1,1,1],[104400,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="abyssal_underlord_firestorm" && r.cast===59 && r.owner===10963725);
   const expected={"key":"abyssal_underlord_firestorm","actor":5,"cast":59,"owner":10963725,"point":[22772,12108],"radius":425,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0,"normal":7000,"from":98367};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:426}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abyssal_underlord_firestorm','badges',{"at":718800,"views":[[718799,0,0,0],[718800,1,1,0],[720799,1,1,0],[720800,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_abyssal_underlord_firestorm_burn");
   const status=statuses[0].find(s=>s.skill==="abyssal_underlord_firestorm" && s.kind==="modifier_abyssal_underlord_firestorm_burn" && s.from===718.8);
   assert.ok(status);
   const interval={"from":718.8,"end":720.8,"target":0,"expectedEnd":720.8,"kind":"modifier_abyssal_underlord_firestorm_burn","skill":"abyssal_underlord_firestorm","mask":15,"flags":0,"removed":720.8};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_abyssal_underlord_firestorm_burn","skill":"abyssal_underlord_firestorm","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abyssal_underlord_pit_of_malice','areas',{"at":466800,"views":[[466766,0,0,0],[466767,1,1,1],[466800,1,1,1],[478799,1,1,1],[478800,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).areas.filter(r=>r.key==="abyssal_underlord_pit_of_malice" && r.cast===427 && r.owner===9587497);
   const expected={"key":"abyssal_underlord_pit_of_malice","actor":5,"cast":427,"owner":9587497,"point":[22152.781,10656.094],"radius":400,"warning":false,"shape":0,"unit":false,"unitKey":null,"axis":null,"phase":0.033,"normal":12000,"from":466767};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [area]=rows(probe);
   assert.ok(area);
   verify(area);
   assert.throws(()=>verify({...area,radius:401}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abyssal_underlord_pit_of_malice','badges',{"at":725633,"views":[[725632,0,0,0],[725633,1,0,1],[727132,1,0,1],[727133,0,0,0]],"slot":0},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(0)||[]).filter(r=>r.key==="modifier_abyssal_underlord_pit_of_malice_ensare");
   const status=statuses[0].find(s=>s.skill==="abyssal_underlord_pit_of_malice" && s.kind==="modifier_abyssal_underlord_pit_of_malice_ensare" && s.from===725.633);
   assert.ok(status);
   const interval={"from":725.633,"end":727.133,"target":0,"expectedEnd":727.133,"kind":"modifier_abyssal_underlord_pit_of_malice_ensare","skill":"abyssal_underlord_pit_of_malice","mask":15,"flags":2,"removed":727.133};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_abyssal_underlord_pit_of_malice_ensare","skill":"abyssal_underlord_pit_of_malice","rank":3,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abyssal_underlord_portal_warp','channels',{"at":715583,"views":[[713832,0,0,0],[713833,1,0,1],[715583,1,0,1],[717332,1,0,1],[717333,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).channels.filter(r=>r.key==="abyssal_underlord_portal_warp" && r.cast===745);
   const expected={"key":"abyssal_underlord_portal_warp","actor":5,"cast":745,"dest":null,"elapsed":1750,"normal":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [channel]=rows(probe);
   assert.ok(channel);
   verify(channel);
   assert.throws(()=>verify({...channel,elapsed:1751}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abyssal_underlord_raid_boss','badges',{"at":126000,"views":[[125999,0,0,0],[126000,1,1,1],[131999,1,1,1],[132000,0,0,0]],"slot":5},({at,statuses},{at:probe,views})=>{
   const rows=(ms,side='all')=>(at(ms/1000,side).badges.get(5)||[]).filter(r=>r.key==="modifier_underlord_portal_buff");
   const status=statuses[5].find(s=>s.skill==="abyssal_underlord_raid_boss" && s.kind==="modifier_underlord_portal_buff" && s.from===126);
   assert.ok(status);
   const interval={"from":126,"end":132,"target":5,"expectedEnd":132,"kind":"modifier_underlord_portal_buff","skill":"abyssal_underlord_raid_boss","mask":15,"flags":0,"removed":132};
   assert.deepEqual(fields(status,interval),interval);
   const expected={"key":"modifier_underlord_portal_buff","skill":"abyssal_underlord_raid_boss","rank":5,"benefit":null};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [badge]=rows(probe);
   assert.ok(badge);
   verify(badge);
   assert.throws(()=>verify({...badge,skill:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abyssal_underlord_raid_boss','innates',{"at":126000,"views":[[125999,1,0,1],[126000,1,0,1],[131999,1,0,1],[132000,1,0,1]],"slot":5},({innates},{at:probe,views})=>{
   const rows=(ms,side='all')=>innates(5,ms/1000,side).filter(r=>r.key==="abyssal_underlord_raid_boss");
   const expected={"key":"abyssal_underlord_raid_boss"};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [innate]=rows(probe);
   assert.ok(innate);
   verify(innate);
   const first={"serial":3866,"at":126,"count":0};
   assert.deepEqual(fields(innate.records[0],first),first);
   assert.throws(()=>verify({...innate,key:"missing_source"}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abyssal_underlord_dark_portal','casts',{"at":713733,"views":[[713732,0,0,0],[713733,1,0,1],[714492,1,0,1],[714493,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="abyssal_underlord_dark_portal" && r.cast===743 && r.actor===5);
   const expected={"key":"abyssal_underlord_dark_portal","item":false,"actor":5,"point":[23210,13431],"aim":null,"origin":[23210,13431],"at":713733,"cast":743,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[23211,13431]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abyssal_underlord_firestorm','casts',{"at":98367,"views":[[98366,0,0,0],[98367,1,1,1],[99126,1,1,1],[99127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="abyssal_underlord_firestorm" && r.cast===59 && r.actor===5);
   const expected={"key":"abyssal_underlord_firestorm","item":false,"actor":5,"point":[22689,12417],"aim":null,"origin":[22689,12417],"at":98367,"cast":59,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22690,12417]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abyssal_underlord_pit_of_malice','casts',{"at":466767,"views":[[466766,0,0,0],[466767,1,1,1],[467526,1,1,1],[467527,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="abyssal_underlord_pit_of_malice" && r.cast===427 && r.actor===5);
   const expected={"key":"abyssal_underlord_pit_of_malice","item":false,"actor":5,"point":[22171,11209],"aim":null,"origin":[22171,11209],"at":466767,"cast":427,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[22172,11209]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abyssal_underlord_pit_of_malice','hits',{"at":466767,"views":[[466766,0,0,0],[466767,1,1,1],[467126,1,1,1],[467127,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="abyssal_underlord_pit_of_malice" && r.at===466767 && r.actor===5 && r.target===1);
   const expected={"key":"abyssal_underlord_pit_of_malice","actor":5,"at":466767,"target":1,"point":[22193,10414],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[22194,10414]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }],
  ['abyssal_underlord_portal_warp','casts',{"at":713833,"views":[[713832,0,0,0],[713833,1,0,1],[714592,1,0,1],[714593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).casts.filter(r=>r.key==="abyssal_underlord_portal_warp" && r.cast===745 && r.actor===5);
   const expected={"key":"abyssal_underlord_portal_warp","item":false,"actor":5,"point":[23209.253731343284,13431],"aim":null,"origin":[23209,13431],"at":713833,"cast":745,"toggle":0,"trigger":false,"switchWard":false};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [cast]=rows(probe);
   assert.ok(cast);
   verify(cast);
   assert.throws(()=>verify({...cast,origin:[23210,13431]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ],
 '9166399881':[
  ['abyssal_underlord_firestorm','hits',{"at":174233,"views":[[174232,0,0,0],[174233,1,0,1],[174592,1,0,1],[174593,0,0,0]]},({at},{at:probe,views})=>{
   const rows=(ms,side='all')=>at(ms/1000,side).hits.filter(r=>r.key==="abyssal_underlord_firestorm" && r.at===174233 && r.actor===2 && r.target===9);
   const expected={"key":"abyssal_underlord_firestorm","actor":2,"at":174233,"target":9,"point":[11124,20041],"phase":0};
   const verify=row=>assert.deepEqual(fields(row,expected),expected);
   const [hit]=rows(probe);
   assert.ok(hit);
   verify(hit);
   assert.throws(()=>verify({...hit,point:[11125,20041]}),assert.AssertionError);
   for(const [ms,...counts] of [...views,...views.slice().reverse()]){
    assert.deepEqual(['all','rad','dire'].map(side=>rows(ms,side).length),counts,String(ms));
   }
  }]
 ]
};
