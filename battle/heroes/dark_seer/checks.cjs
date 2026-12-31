'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {fixture}=require('../../../scripts/battle-tests/records.cjs'),{load}=require('../../../scripts/battle-tests/player.cjs');
const shell='dark_seer_ion_shell',surge='dark_seer_surge',wall='dark_seer_wall_of_replica',
 punch='dark_seer_normal_punch',vacuum='dark_seer_vacuum';
const units=(s,k)=>s.seerUnits.filter(z=>z.key===k);
const mark=(s,j,key)=>s.badges.get(j)?.find(m=>m.skill===key);
function synthetic(){
 const d=fixture(['dark_seer','axe','lion'],[shell,surge,wall,punch,vacuum,'modifier_'+surge]);
 const b=d.battle;
 b.seerUnits=[
  [100,950,1,0,1,901,501,711,21,801,[100,12000,13000,15]],
  [300,1800,1,0,1,902,501,711,22,802,[300,12300,13300,15,650,12310,13310,14]],
  [1100,1800,1,0,1,903,501,711,23,801,[1100,13000,13400,15]],
  [340,6340,2,0,1,904,501,712,24,501,[340,12100,13200,15]],
  [300,7300,4,0,0,905,500,713,25,150,[300,11800,13000,15]],
  [500,7500,4,0,0,906,500,713,25,150,[500,21000,20000,15]],
  [100,800,0,0,-1,907,907,714,26,0,[100,11600,13000,15,500,11610,13000,14]],
 ];
 b.links=[[220,0,5,0,0,25,500,500,1,580,6000,713,15]];
 const {at,run,index}=load(d);
 assert.equal(units(at(.9),wall).length,2);
 assert.equal(units(at(.95),wall).length,1);
 assert.equal(units(at(1.1),wall).length,2);
 assert.equal(units(at(1.1,'dire'),wall).length,0);
 assert.equal(units(at(1.8),wall).length,0);
 assert.equal(units(at(1.8),punch).length,1);
 assert.equal(units(at(6.34),punch).length,0);
 assert.ok(mark(at(.579),0,surge));assert.ok(!mark(at(.58),0,surge));
 assert.equal(units(at(.5,'rad'),shell).length,0);
 assert.equal(units(at(.6),surge).length,2);
 assert.equal(units(at(7.3),surge).length,1);
 assert.equal(units(at(7.5),surge).length,0);
 assert.equal(units(at(.6,'dire'),surge).length,0);
 run("BattleIndex.select(battle.p,'skill','none')");
 assert.equal(at(.6).seerUnits.length,0);
 index.p.overrides['skill:'+punch]=true;assert.equal(at(.6).seerUnits.length,1);
 run("BattleIndex.select(battle.p,'skill','all')");assert.equal(at(.6).seerUnits.length,6);
 b.seerUnits[0][10][3]=16;assert.throws(()=>load(d),/seerUnits/);
 delete b.seerUnits;assert.equal(load(d).at(.4).seerUnits.length,0);
}
function real(dir){
 const get=id=>load(require(path.resolve(dir,id+'.json'))).at;
 const a=get(9166522313);
 assert.equal(units(a(27.1),shell)[0].handle,3834664);
 assert.notDeepEqual(units(a(27.1),shell)[0].point,units(a(28),shell)[0].point);
 assert.equal(new Set(units(a(37),shell).map(z=>z.handle)).size,2);
 assert.ok(mark(a(47.3),8,shell));assert.ok(mark(a(82.433),9,shell));
 assert.ok(mark(a(1475.3),7,surge));assert.ok(!mark(a(1475.867),7,surge));
 assert.ok(units(a(1475.9),surge).some(z=>z.radius===210));
 assert.ok(a(1475.3).hits.some(h=>h.key===surge&&h.target===0));
 const b=get(9169999913);
 for(const j of [1,2,3])assert.ok(mark(b(2741.9),j,surge));
 const c=get(9167699873);
 assert.equal(c(1920.8).areas.find(z=>z.key===vacuum).radius,610);
 assert.equal(c(1921.3).moves.filter(z=>z.key===vacuum).length,4);
 assert.equal(c(1921.4).moves.filter(z=>z.key===vacuum).length,0);
 assert.equal(units(c(1921.167),wall).length,0);
 const copies=units(c(1921.2),wall);
 assert.equal(new Set(copies.map(z=>z.handle)).size,4);
 assert.equal(new Set(copies.map(z=>z.original)).size,4);
 assert.ok(copies.every(z=>z.wall===6555723));
 assert.equal(units(c(1921.2,'rad'),wall).length,0);
 assert.equal(units(c(1921.2,'dire'),wall).length,4);
 assert.equal(units(c(1923.6),wall).length,3);
 assert.equal(units(c(1926.867),wall).length,0);
 const e=get(9166909862);
 const pushing=t=>units(e(t),punch).some(z=>z.origin);
 assert.ok(pushing(2249.4));assert.ok(!pushing(2249.967));
 assert.ok(mark(e(2249.967),8,punch));assert.ok(!mark(e(2250.1),8,punch));
 for(const [t,n] of [[2249.666,0],[2249.667,1],[2255.667,0],[2249.7,1]])
  assert.equal(units(e(t),punch).filter(z=>z.copy).length,n);
 assert.ok(units(e(2484.76),punch).some(z=>z.stun));
 assert.ok(!mark(e(2484.76),8,punch));
 console.log('Dark Seer: 4 DEMs passed');
}
module.exports={synthetic};

function runFromCli(){
 synthetic();if(process.argv[2])real(process.argv[2])
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
