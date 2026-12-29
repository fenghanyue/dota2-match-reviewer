'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./test-battle.cjs');
const fissure='earthshaker_fissure',totem='earthshaker_enchant_totem',shock='earthshaker_aftershock',echo='earthshaker_echo_slam';
const area=(s,k)=>s.areas.find(a=>a.key===k),badge=(s,j,d)=>s.badges.get(j)?.find(m=>m.detail===d);
const stun=(s,j)=>badge(s,j,'shaker-stun');
function fixture(heroNames,names){
 const teams=heroNames.map((_,i)=>i?3:2);
 const frame=(t,mask)=>[t/10,t/1000,teams.map((_,i)=>[12000+200*i,13000,300,300,30,100,6,i===1?mask:15,[],[]])];
 return {id:'9533333333',duration:18,mapBuild:'dota_v7055',events:[],heroNames,teams,frames:[frame(0,15),frame(1200,14),frame(1800,15)],
  battle:{version:1,names,casts:[],moves:[],links:[],regions:[],hits:[],flights:[],life:teams.map(()=>[0,1]),
   paths:teams.map(()=>[]),channels:[],globals:[],actions:[],shields:[]}};
}
function synthetic(){
 const d=fixture(['earthshaker','axe','lion'],[fissure,shock,echo,totem,'modifier_stunned','modifier_'+fissure+'_stun']);
 const b=d.battle;
 b.casts.push([1000,2,0,-1,15,500,600,0,100,1,0,8,0,12000,13000,100,0,0,0,1000]);
 b.regions.push([1000,1000,0,500,12000,13000,700,0,15,2057,1000,[],[],1,1000,0]);
 for(const [at,j,flags] of [[1000,1,512],[1050,1,512],[1090,2,128],[1100,2,512]])
  b.hits.push([at,2,0,j,15,12100,13000,at/10,500+j,90,0,0,flags,-1]);
 for(const [serial,kind,stop,normal] of [[1,4,1650,650],[2,4,2300,1300],[3,5,1500,1600]])
  b.links.push([1000,1,kind,0,0,serial,501,500,kind===4?1:0,stop,normal,601,15]);
 const {at,index,run}=load(d);
 assert.equal(area(at(1.09),echo).count,1);
 assert.equal(area(at(1.1),echo).count,2);
 assert.equal(area(at(1.2,'rad'),echo).count,1);
 assert.equal(stun(at(1.2,'rad'),1),undefined);
 assert.equal(stun(at(1.1),1).remaining,'1.5');
 assert.equal(stun(at(1.65),1).remaining,'0.7');
 assert.ok(!stun(at(2.3),1));
 assert.equal(at(1.1).badges.get(1).length,1);
 run("BattleIndex.select(battle.p,'skill','none')");
 assert.equal(at(1.1).badges.size,0);
 index.p.overrides['skill:'+shock]=true;
 assert.equal(stun(at(1.1),1).remaining,'1.2');
 run("BattleIndex.select(battle.p,'skill','all')");
 assert.equal(area(at(1.1),echo).count,2);
 delete d.battle;assert.equal(load(d).index.enhanced,false);
}
function real(dir){
 const get=id=>load(require(path.resolve(dir,id+'.json')));
 const a=get(9165149911),hit=a.at(1104.067),ridge=area(hit,fissure);
 assert.ok(ridge&&Math.hypot(ridge.axis[0]-ridge.point[0],ridge.axis[1]-ridge.point[1])>1400);
 assert.equal(stun(hit,5).remaining,'1.4');
 assert.ok(!area(a.at(1108.2),fissure).glow);
 assert.ok(area(a.at(1108.31),fissure).glow);
 assert.ok(!stun(a.at(1108.31),5));
 assert.ok(!area(a.at(1111.567),fissure));
 const b=get(9166522960);
 assert.ok(b.at(1482.9).moves.some(m=>m.key===totem));
 assert.ok(!badge(b.at(1483.499),7,'totem'));
 assert.ok(badge(b.at(1483.5),7,'totem'));
 assert.equal(area(b.at(1483.5),shock).radius,350);
 assert.ok(!b.at(1502.433).moves.some(m=>m.key===totem));
 assert.ok(badge(b.at(1502.433),7,'totem'));
 assert.ok(!badge(b.at(1503.167),7,'totem'));
 assert.ok(!b.at(2193.84).moves.some(m=>m.key===totem),'motion controller ended without displacement');
 const c=get(9165769863);
 for(const t of [1818.667,1818.867,1818.933,1818.667]){
  const s=c.at(t);
  assert.equal(area(s,echo).count,4);assert.equal(area(s,echo).radius,700);
  assert.equal(area(s,shock).radius,350);
  assert.deepEqual([...s.badges.keys()].filter(j=>stun(s,j)),[9]);
 }
 assert.ok(c.at(1818.8).flights.some(f=>f.key===echo));
 console.log('Earthshaker: 3 DEMs passed');
}
module.exports={synthetic,fixture};
if(require.main===module){synthetic();if(process.argv[2])real(process.argv[2])}
