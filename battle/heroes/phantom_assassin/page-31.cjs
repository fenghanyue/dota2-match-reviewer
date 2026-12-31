'use strict';
const assert=require('node:assert/strict');
const matches=[
 ['phantom_assassin','9166249949',[
  [546.866,'blur-before',8,[12200,22900]],
  [546.867,'blur-start',8,[12200,22900],'blur'],
  [547.732,'blur-own',8,[12200,22900],null,'dire'],
  [547.732,'blur-hidden',8,[12200,22900],null,'rad'],
  [547.733,'blur-exposed',8,[12200,22900],null,'rad'],
  [547.733,'blur-active-only',8,[12200,22900]],
  [547.800,'blur-end',8,[12200,22900]],
  [2952.600,'dagger-start',8,[14300,12800]],
  [2952.733,'dagger-air',8,[14300,12800],'stifling_dagger'],
  [2952.800,'dagger-two',8,[14300,12800]],
  [2952.967,'dagger-three',8,[14300,12800]],
  [2953.500,'dagger-end',8,[14300,12800]],
 ]],
 ['phantom_assassin','9169199960',[
  [905.732,'strike-before',8,[15550,15080]],
  [905.8,'strike-enemy',8,[15550,15080],'phantom_strike'],
  [906.333,'strike-gap',8,[15550,15080]],
  [908.300,'strike-ally',8,[15200,15700]],
  [908.833,'strike-end',8,[15200,15700]]
 ]],
 ['phantom_assassin','9165149911',[
  [136.05,'strike-creep',8,[11440,22320]],
  [321.800,'strike-neutral',8,[9950,23940]],
  [321.800,'strike-hidden',8,[9950,23940],null,'rad'],
  [2081.53,'dagger-chase',8,[10900,13050]],
  [2081.633,'dagger-dodge',8,[10900,13050]]
 ]],
 ['phantom_assassin','9169949906',[
  [3136.366,'fan-before',8,[16320,12600]],
  [3136.400,'fan-first',8,[16320,12600]],
  [3136.600,'fan-second',8,[16320,12600]],
  [3136.867,'fan-three',8,[16320,12600],'fan_of_knives'],
  [3137.100,'fan-willow',8,[16320,12600]],
  [3138.900,'fan-tiny',8,[16320,12600]],
  [3140.600,'fan-end',8,[16320,12600]]
 ]]
];
function read(scene,count){
 return {
  blur:count('.battleBlur'),breaks:count('.mapStateDetail-pa-break small'),
  pa:count('.marker[data-pick="'+data.heroNames.indexOf('phantom_assassin')+'"]'),
  jumps:scene.moves.filter(z=>z.key==='phantom_assassin_phantom_strike').map(z=>z.relation)
 };
}
function verify(stem,{ui,keys}){
 if(stem.startsWith('blur-'))assert.equal(ui.blur,Number(['blur-start','blur-own'].includes(stem)),stem);
 if(stem==='blur-hidden'||stem==='strike-hidden'){assert.equal(ui.pa,0);assert.equal(ui.jumps.length,0)}
 if(stem==='blur-exposed')assert.equal(ui.pa,1);
 if(stem.startsWith('strike-')){
  const relation=({'strike-enemy':'enemy','strike-ally':'ally','strike-creep':'enemy','strike-neutral':'neutral'})[stem];
  assert.deepEqual(ui.jumps,relation?[relation]:[],stem);
 }
 if(stem.startsWith('fan-')){
  const n={'fan-before':0,'fan-first':1,'fan-second':2,'fan-three':3,'fan-willow':2,'fan-tiny':1,'fan-end':0};
  assert.equal(ui.breaks,n[stem],stem);
  assert.equal(keys.areas?.filter(k=>k.endsWith('fan_of_knives')).length||0,Number(['fan-first','fan-second','fan-three'].includes(stem)));
 }
 if(stem==='dagger-dodge'){assert.equal(keys.daggerEnds?.length,1);assert.ok(!keys.hits)}
 if(stem==='dagger-air')assert.equal(keys.flights.length,6);
}
module.exports={rank:143,checkOrder:457,matches,readers:[[6,read]],verify};
