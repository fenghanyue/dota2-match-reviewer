'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const dk='dragon_knight',pre=dk+'_',fire=pre+'breathe_fire',tail=pre+'dragon_tail',
 form=pre+'elder_dragon_form',ground=pre+'fireball',burn='modifier_'+ground+'_burn',dragon='modifier_'+pre+'dragon_form';
const select=(s,field,key)=>[...s[field].values()].filter(r=>r.key===key);
const has=(s,field,key)=>select(s,field,key).length>0;
function fixture(){
 const heroNames=[dk,'silencer','axe','lina'],teams=[2,3,2,3],
  names=[fire,tail,form,ground,'modifier_stunned',dragon,burn],casts=[],links=[],regions=[],flights=[],hits=[];
 const c=(t,k,j,flags=0,level=1)=>{
  casts.push([t,names.indexOf(k),0,j,15,501,625+names.indexOf(k),j>=0?501+j:0,t,level,flags,j>=0?6:5,0,12500,13000,0,j>=0?3:0,0,0,t]);return casts.length-1;
 };
 const m=(t,end,j,kind,key,dur)=>links.push([t,j,names.indexOf(kind),0,0,links.length+1,501+j,501,names.indexOf(key),end,dur,625+names.indexOf(key),15]);
 const area=(t,end,id,parent,r,flags,dur=0)=>regions.push([t,end,id,parent,13100,13000,r,dur,15,flags,t,[],[],0,t,1,0,0,t]);
 const f=c(1000,fire,1);
 flights.push([1000,2000,0,0,-1,2,f,501,0,80,12500,13000,1215,0,0,0,1215,0,150,250]);
 hits.push([1200,0,0,1,15,12743,13000,1200,502,87,0,0,0,-1]);
 hits.push([1500,0,0,3,15,13107,13000,1500,504,87,0,0,0,-1]);
 const a=c(3000,tail,1);area(3000,3000,a,502,90,2061);
 m(3000,3800,1,'modifier_stunned',tail,800);
 const r=c(4500,tail,1);
 flights.push([4500,4900,1,0,1,1,r,501,502,82,12500,13000,1600,[0,12500,13000,400,13140,13000],15,1,626]);
 area(4900,4900,r,502,130,2061);
 m(4900,6200,1,'modifier_stunned',tail,1800);
 const d=c(7000,form,-1,2,4);
 m(7000,9000,0,dragon,form,60000);
 const zone=c(10000,ground,-1,4);
 area(10033,16033,zone,10000,375,15,6000);
 m(15200,17200,1,burn,ground,2000);
 const frame=(mask=15)=>heroNames.map((_,j)=>[12500+200*j,13000,100,100,100,100,1,j===0?mask:15,[],[]]);
 return {id:'9234567890',duration:20,mapBuild:'dota_v7055',heroNames,teams,events:[],
  frames:[[0,0,frame()],[41,1.4,frame(5)],[53,1.8,frame()],[238,7.9,frame(5)],[241,8.03,frame()]],battle:{version:1,names,casts,links,hits,regions,flights,
  moves:[],channels:[],globals:[],paths:heroNames.map(()=>[]),life:heroNames.map(()=>[0,1])}};
}
const {at,index,run}=load(fixture());
assert.equal(select(at(1.1),'flights',fire)[0]?.cone[3],160);
assert.equal(select(at(1.3),'flights',fire)[0]?.cone[3],180);
assert.ok(!has(at(1.4,'dire'),'flights',fire));
assert.ok(has(at(1.4,'rad'),'flights',fire));
assert.equal(select(at(1.25),'hits',fire)[0]?.target,1);
assert.equal(select(at(1.72),'hits',fire)[0]?.target,3);
assert.ok(has(at(3),'areas',tail));assert.ok(!has(at(3),'flights',tail));
assert.ok(has(at(4.7),'flights',tail));assert.ok(!has(at(4.7),'areas',tail));
assert.ok(has(at(4.9),'areas',tail));assert.ok(!has(at(4.9),'flights',tail));
assert.ok(at(6.19).badges.get(1)?.some(x=>x.detail==='dragon-tail'));
assert.ok(!at(6.2).badges.get(1)?.some(x=>x.detail==='dragon-tail'));
assert.equal(select(at(7),'skillTimers',form)[0]?.level,4,'do not increment effective level 4');
assert.ok(!has(at(7.95,'dire'),'skillTimers',form));
assert.ok(!has(at(9),'skillTimers',form));
assert.ok(!has(at(10.02),'areas',ground));
assert.equal(select(at(10.1),'areas',ground)[0]?.radius,375);
assert.ok(!has(at(10.1,'dire'),'areas',ground));
assert.ok(has(at(16.032),'areas',ground));assert.ok(!has(at(16.033),'areas',ground));
run('BattleIndex.select(battle.p,"skill","none")');
for(const t of [1.1,3,4.7,7,10.1])assert.ok(!['flights','areas','skillTimers'].some(g=>[...at(t)[g].values()].some(r=>[fire,tail,form,ground].includes(r.key))));
if(process.argv[2]){
 const open=id=>{const d=JSON.parse(fs.readFileSync(path.join(process.argv[2],id+'.json'),'utf8'));return {d,...load(d)}};
 const a=open('9165034472'),b=open('9168599941');
 assert.ok(has(a.at(147.17),'flights',fire));assert.ok(has(a.at(1436.2),'flights',fire));
 assert.ok(has(a.at(6.65),'areas',tail));assert.ok(has(a.at(514.05),'flights',tail));
 assert.ok(has(a.at(514.3),'areas',tail));assert.ok(!has(a.at(1181.1),'areas',tail));
 for(const [sec,lvl] of [[508.6,1],[1180,2],[1684,3],[2267,4]])
  assert.equal(select(a.at(sec),'skillTimers',form)[0]?.level,lvl);
 assert.ok(!has(a.at(2661.94),'skillTimers',form));
 assert.ok(has(b.at(1172),'areas',ground));assert.ok(!has(b.at(1176.2),'areas',ground));
 console.log('Dragon Knight: two real recordings; fixed aim, both Tail modes, four forms, blocked strike, Death and Fireball lifetime');
}
console.log('Dragon Knight synthetic geometry, immunity boundary, fog, filters and lifetime passed');
