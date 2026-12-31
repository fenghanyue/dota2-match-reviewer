'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {fixture}=require('../../../scripts/battle-tests/records.cjs'),{load}=require('../../../scripts/battle-tests/player.cjs');
const blur='phantom_assassin_blur',blurred='modifier_phantom_assassin_blurred',
 strike='phantom_assassin_phantom_strike',dagger='phantom_assassin_stifling_dagger',fan='phantom_assassin_fan_of_knives';
const mark=(s,j,key)=>s.badges.get(j)?.find(m=>m.skill===key);
const flight=s=>s.flights.filter(f=>f.key===dagger);
const jump=s=>s.moves.find(m=>m.key===strike);
function synthetic(){
 const d=fixture(['phantom_assassin','axe','lion'],[blur,blurred,strike,dagger,fan,'modifier_'+fan]);
 const b=d.battle;
 b.links=[
  [300,0,1,0,0,1,500,500,0,950,-1000,600,15],
  [400,2,5,0,0,2,502,500,4,520,4000,604,15]
 ];
 b.casts=[[400,2,0,1,15,500,602,501,40,1,0,6,0,12000,13000,35,3,12200,13000,400],
  [2000,2,0,1,15,500,602,501,200,1,0,6,0,12000,13000,198,3,12200,13000,2000]];
 b.moves=[[400,400,0,0,11600,13200,12000,13000,15,3,501]];
 // Simulate a dodge, a lost entity and a target entering fog.
 for(const [id,end,reason] of [[1000,620,2],[1001,800,3],[1002,2400,1]])
  b.flights.push([500,end,3,0,1,1,-1,500,501,id,12000,13000,1200,[-501,12000,13000,100,70,0],15,reason,603]);
 const {at,index,run}=load(d);
 assert.ok(mark(at(.5),0,blur));assert.ok(mark(at(.5),2,fan));
 assert.equal(mark(at(.52),2,fan),undefined);
 assert.equal(index.hero(0,949,'dire'),null);assert.ok(index.hero(0,950,'dire'));
 assert.equal(jump(at(.5,'rad')).relation,'enemy');
 assert.ok(!jump(at(.5,'dire')));assert.ok(!jump(at(2.01)));
 assert.equal(flight(at(.619)).length,3);assert.equal(flight(at(.62)).length,2);
 assert.equal(at(.62).daggerEnds[0].dodged,true);assert.equal(at(.8).daggerEnds[1].dodged,false);
 assert.equal(flight(at(.8)).length,1);assert.equal(flight(at(.55,'dire')).length,0);
 assert.equal(flight(at(1.9,'rad')).length,0);
 assert.equal(flight(at(.55,'rad')).length,3);
 run("BattleIndex.select(battle.p,'skill','none')");
 assert.equal(index.hero(0,501,'dire'),null);assert.ok(!mark(at(.5),0,blur));
 index.p.overrides['skill:'+blur]=true;assert.ok(mark(at(.5),0,blur));assert.ok(!jump(at(.5)));
 run("BattleIndex.select(battle.p,'skill','all')");assert.ok(jump(at(.5)));
 b.links=[];d.events=[[30,.3,'modifier_add','phantom_assassin','phantom_assassin',blurred,0,-1,'',blur],
  [95,.95,'modifier_remove','phantom_assassin','phantom_assassin',blurred,0,.65,'',blur]];
 assert.equal(load(d).index.hero(0,900,'dire'),null);
}
function real(dir){
 const get=id=>load(require(path.resolve(dir,id+'.json')));
 const a=get(9166249949);
 for(const side of ['all','dire']){
  assert.ok(!mark(a.at(546.866,side),6,blur));assert.ok(mark(a.at(546.867,side),6,blur));
  assert.ok(mark(a.at(547.732,side),6,blur));assert.ok(!mark(a.at(547.733,side),6,blur));
 }
 assert.equal(a.index.hero(6,547732,'rad'),null);assert.ok(a.index.hero(6,547733,'rad'));
 const knives=flight(a.at(2952.733));
 assert.equal(new Set(knives.map(f=>f.handle)).size,6);
 assert.deepEqual(Array.from(knives.filter(f=>f.cast===2812),f=>f.target).sort(),[1,3,4]);
 assert.equal(flight(a.at(2952.8)).filter(f=>f.actor===6).length,2);
 assert.equal(flight(a.at(2952.967)).filter(f=>f.actor===6).length,0);
 for(const [t,ids] of [[2952.8,[1,3]],[2952.967,[1,3,4]]])
  assert.deepEqual(Array.from(a.at(t).hits.filter(h=>h.key===dagger&&h.actor===6),h=>h.target).sort(),ids);
 const b=get(9169199960);
 for(const [ms,relation,x,y] of [[905733,'enemy',15089,15374],[908233,'ally',15471,15917]]){
  const m=jump(b.at(ms/1000));
  assert.equal(m.relation,relation);
  assert.deepEqual(Array.from(m.dest),[x,y]);assert.deepEqual(Array.from(b.index.hero(6,ms,'all')),[x,y]);
  assert.ok(!jump(b.at((ms-1)/1000)));assert.ok(!jump(b.at((ms+600)/1000)));
 }
 const c=get(9165149911);
 assert.equal(jump(c.at(136)).relation,'enemy');assert.equal(jump(c.at(321.767)).relation,'neutral');
 assert.ok(!jump(c.at(321.767,'rad')));assert.equal(c.index.hero(5,321767,'rad'),null);
 const chasing=1073757778;
 assert.ok(flight(c.at(2081.632)).some(r=>r.handle===chasing));
 assert.ok(c.at(2081.633).daggerEnds.some(r=>r.handle===chasing&&r.dodged));
 assert.ok(!c.at(2081.633).hits.some(h=>h.key===dagger));
 const f=get(9169949906);
 for(const [start,stop,j] of [[3136400,3137100,0],[3136600,3140600,3],[3136867,3138900,2]]){
  for(const [ms,has] of [[start-1,false],[start,true],[stop-1,true],[stop,false],[start,true]])
   assert.equal(!!mark(f.at(ms/1000),j,fan),has,j+' at '+ms);
 }
 const wave=t=>f.at(t).areas.filter(z=>z.key===fan);
 assert.equal(wave(3136.867).length,1);assert.equal(wave(3136.867)[0].radius,550);
 assert.equal(wave(3136.917).length,0);
 console.log('Phantom Assassin: 4 DEMs passed');
}
module.exports={synthetic};

function runFromCli(){
 synthetic();if(process.argv[2])real(process.argv[2])
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
