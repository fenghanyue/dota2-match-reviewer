'use strict';
const assert=require('node:assert/strict');
const matches=[
 ['dark_seer','9166522313',[
  [27.090,'shell-before',8,[22718,12406]],
  [27.200,'shell-creep',8,[22718,12406],'ion_shell'],
  [37,'shell-two',7,[22250,11050]],
  [47.450,'shell-self',8],
  [82.500,'shell-ally',8,'bounty_hunter'],
  [1469.900,'surge-start',7,'storm_spirit'],
  [1475.330,'surge-hit',6,[15480,16300],'surge'],
  [1475.900,'surge-residue',6,[15480,16300]],
  [1482.600,'surge-end',6,[15480,16300]],
 ]],
 ['dark_seer','9169999913',[[2742,'surge-three',8]]],
 ['dark_seer','9167699873',[
  [1920.790,'vacuum-before',7,[19980,17880]],
  [1920.920,'vacuum-pull',7,[19980,17880],'vacuum'],
  [1921.160,'wall-start',7,[19980,17880]],
  [1921.280,'wall-contact',7,[19980,17880],'wall_of_replica'],
  [1921.410,'wall-settle',7,[19980,17880]],
  [1922.600,'wall-copies',7,[19980,17880]],
  [1923.610,'wall-death',7,[19980,17880]],
  [1926.880,'wall-clear',7,[19980,17880]],
 ]],
 ['dark_seer','9166909862',[
  [2249.410,'punch-start',8,[15900,22250]],
  [2249.720,'punch-copy',8,[15900,22250],'normal_punch'],
  [2250.030,'punch-stun',8,[15900,22250]],
  [2250.110,'punch-end',8,[15900,22250]],
  [2255.680,'punch-expire',8,[15900,22250]],
  [2484.760,'punch-illusion',8,[19800,17700]],
 ]]
];
function read(scene,count){
 return {
  shell:count('.mapStateDetail-shell'),surge:count('.mapStateDetail-surge'),copies:count('.seerCopy'),
  punch:count('.mapStateDetail-punch-stun'),patches:scene.seerUnits.filter(u=>u.radius).length
 };
}
function verify(stem,{ui,keys}){
 if(stem==='surge-three')assert.equal(ui.surge,3);
 if(stem==='surge-residue'){assert.equal(ui.surge,0);assert.ok(ui.patches)}
 if(stem==='wall-contact'||stem==='wall-settle')assert.equal(ui.copies,4);
 if(stem==='wall-death')assert.equal(ui.copies,3);
 if(stem==='punch-stun')assert.equal(ui.punch,1);
 if(stem==='punch-end')assert.equal(ui.punch,0);
 if(stem==='shell-self'||stem==='shell-ally')assert.ok(ui.shell);
}
module.exports={rank:180,checkOrder:476,matches,readers:[[7,read]],verify};
