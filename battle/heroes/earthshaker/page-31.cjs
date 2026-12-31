'use strict';
const assert=require('node:assert/strict');
const matches=[
 ['earthshaker','9165149911',[
  [1104.060,'fissure-before',7,[9430,18030]],
  [1104.180,'fissure-form',7,[9430,18030],'fissure'],
  [1108.380,'fissure-shock',7,[9430,18030],'aftershock'],
  [1111.570,'fissure-end',7,[9430,18030]],
 ]],
 ['earthshaker','9166522960',[
  [1482.433,'totem-start',7,[22520,21500]],
  [1482.970,'totem-leap',7,[22520,21500],'enchant_totem'],
  [1483.590,'totem-land',7,[22520,21500]],
  [1502.530,'totem-self',8],
  [1503.170,'totem-spent',8],
  [2193.840,'totem-interrupted',7,[14708,12147]],
 ]],
 ['earthshaker','9165769863',[
  [1818.600,'echo-blink',6],
  [1818.685,'echo-start',6],
  [1818.850,'echo-hits',6,null,'echo_slam'],
  [1818.940,'echo-late',6],
  [1820.330,'echo-end',6],
 ]]
];
function read(scene,count){
 return {
  leap:count('.battleLeap'),totem:count('.mapStateDetail-totem'),quake:count('.mapStateDetail-shaker-stun'),
  echo:document.querySelector('.map').textContent.includes('回音击命中 4 人')
 };
}
function verify(stem,{ui,keys}){
 if(stem==='totem-leap'){assert.equal(ui.leap,1);assert.equal(ui.totem,0)}
 if(stem==='totem-self'||stem==='totem-land'){assert.equal(ui.leap,0);assert.equal(ui.totem,1)}
 if(stem==='totem-spent')assert.equal(ui.totem,0);
 if(stem==='echo-hits'||stem==='echo-late'){assert.equal(ui.quake,1);assert.ok(ui.echo,stem)}
 if(stem==='fissure-form')assert.equal(ui.quake,1);
}
module.exports={rank:210,checkOrder:471,matches,readers:[[8,read]],verify};
