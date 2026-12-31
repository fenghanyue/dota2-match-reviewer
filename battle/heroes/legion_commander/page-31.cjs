'use strict';
const assert=require('node:assert/strict');
const matches=[
 ['legion_commander','9165034472',[
  [668.799,'duel-before',8],
  [668.800,'duel-start',8,null,'duel'],
  [669.200,'duel-odds',8,null,'overwhelming_odds'],
  [669.200,'duel-dire',8,null,null,'dire'],
  [669.200,'duel-radiant',8,null,null,'rad'],
  [671.566,'duel-last',8],
  [671.567,'duel-won',8],
  [673.800,'duel-clear',8]
 ]],
 ['legion_commander','9166522899',[
  [1020.800,'duel-sniper',8,'sniper'],
  [1024.200,'duel-sniper-won',8,'sniper']
 ]],
 ['legion_commander','9168299959',[
  [1667.050,'duel-necro',8],
  [1669.200,'press-victory',8,null,'press_the_attack'],
  [1671.300,'press-timer',8],
  [1674.133,'press-ended',8],
  [1846.850,'press-group',6],
  [1849.150,'press-group-timers',6],
  [2340.420,'press-auto-pair',8],
  [2406.850,'odds-shard',8]
 ]],
 ['legion_commander','9167091610',[
  [1662.400,'duel-cast-only',8]
 ]]
];
function read(scene,count){
 return {
  legion:scene.legion?.map(c=>[c.kind,c.radius??c.bonus??data.heroNames[c.target]]),
  duel:count('.legionDuel'),win:count('.legionWin'),press:count('.legionPress')
 };
}
function verify(stem,{ui,keys}){
 if(ui.legion&&/^(duel-|press-|odds-)/.test(stem)){
  const cues=kind=>ui.legion.filter(c=>c[0]===kind).map(c=>c[1]);
  assert.equal(ui.duel,cues('duel').length,stem);
  assert.equal(ui.press,cues('press').length,stem);
  assert.equal(ui.win,cues('winner').length,stem);
  if(['duel-start','duel-odds','duel-last','duel-sniper','duel-necro'].includes(stem))assert.equal(ui.duel,1,stem);
  if(['duel-before','duel-won','duel-sniper-won','duel-clear','duel-cast-only','press-victory'].includes(stem))assert.equal(ui.duel,0,stem);
  if(stem==='duel-odds')assert.deepEqual(cues('odds'),[600]);
  if(stem==='odds-shard')assert.deepEqual(cues('odds'),[700]);
  if(stem.endsWith('-won'))assert.deepEqual(cues('winner'),[10]);
  if(stem==='press-victory')assert.deepEqual(cues('winner'),[30]);
  if(stem==='press-group'||stem==='press-victory')assert.deepEqual(cues('pressArea'),[500]);
  if(stem.startsWith('press-group'))assert.equal(ui.press,3,stem);
  if(stem==='press-timer'||stem==='press-victory')assert.equal(ui.press,1,stem);
  if(stem==='press-auto-pair'){assert.equal(ui.press,2);assert.deepEqual(cues('pressArea'),[500]);assert.deepEqual(cues('winner'),[30]);}
  if(stem==='press-ended')assert.equal(ui.press,0,stem);
 }
}
module.exports={rank:14,checkOrder:440,matches,readers:[[3,read]],verify};
