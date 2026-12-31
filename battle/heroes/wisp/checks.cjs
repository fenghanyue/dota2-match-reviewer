// Optional real exports: node scripts/test-battle-io-relocate-view.cjs DIR
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const key='wisp_relocate';
const make=()=>{
 const [f]=JSON.parse(fs.readFileSync(path.join(__dirname,'../../../scripts/fixtures/battle/stances.json')));
 const j=f.heroNames.indexOf('troll_warlord'),ally=f.teams.findIndex((t,i)=>t===f.teams[j]&&i!==j),b=f.battle;
 f.heroNames[j]='wisp';
 f.duration=180;
 b.names=[key];b.links=[];f.events=[];
 b.casts=[[1000,0,j,-1,15,100,200,0,30,3,0,5,f.teams[j],16000,16000,0],
          [35000,0,j,-1,15,100,200,0,1070,3,0,5,f.teams[j],16400,16400,0]];
 b.life=f.heroNames.map(()=>[0,1]);
 const r=(start,end,cast,phase,passenger,ox,oy,dx,dy,normal)=>[start,end,cast,phase,j,passenger,ox,oy,dx,dy,15,15,normal,0,
  ...(passenger===-1?[0,0,0,0]:[dx-64,dy,dx+64,dy+64])];
 b.relocates=[
  r(1000,4000,0,0,-1,16000,16000,21420,21805,3000),
  r(4000,4001,0,1,-1,16402,16666,21425,21820,0),
  r(4000,16000,0,2,-1,16402,16666,21425,21820,12000),
  r(16000,16001,0,3,ally,21311,21991,16402,16666,0),
  r(35000,37500,1,0,-1,16400,16400,0,0,3500)
 ];
 return {f,j,ally};
};
{
 const {f,j,ally}=make(),{at,index}=load(f);
 const side=f.teams[j]===2?'rad':'dire',foe=side==='rad'?'dire':'rad';
 const get=(t,d=side)=>at(t/1000,d),records=(t,d=side)=>get(t,d).relocates;
 const bar=(t,d=side)=>get(t,d).channels.find(c=>c.key===key);
 assert.equal(bar(999),undefined);
 assert.deepEqual(Array.from(bar(2300).dest),[21420,21805]);
 assert.equal(bar(2300).remaining,1700);
 assert.equal(bar(2300,foe),undefined);
 assert.equal(bar(4000),undefined);
 assert.deepEqual(records(4001).map(x=>x.phase).join(','),'1,2');
 assert.equal(records(4001).find(x=>x.phase===1).passenger,null);
 const point=t=>records(t).find(x=>x.phase===2)?.origin;
 assert.deepEqual(Array.from(point(4700)),[16402,16666]);
 assert.equal(JSON.stringify(point(4700)),JSON.stringify(point(14000)));
 assert.equal(records(14000)[0].remaining,2000);
 assert.equal(records(16000).length,1);assert.equal(records(16000)[0].phase,3);
 assert.equal(records(16000)[0].passenger,ally);
 assert.equal(records(17040).length,0);
 assert.ok(bar(36000));assert.equal(bar(36000).dest,null);
 assert.equal(bar(37500),undefined);assert.equal(records(39000).length,0);
 assert.equal(get(4001,foe).relocates.length,0);
 assert.equal(get(16001,foe).relocates.length,0);
 index.p.overrides['skill:'+key]=false;assert.equal(bar(2300),undefined);assert.equal(records(16001).length,0);
 index.p.overrides['skill:'+key]=true;index.p.layers.areas=false;
 assert.equal(bar(2300).dest,null);assert.equal(records(4200)[0].phase,1);
 assert.equal(records(14000).length,0);
 assert.equal(bar(2300,'all').remaining,1700);
 const dead=make();dead.f.battle.life[j]=[0,1,8000,0];
 assert.equal(load(dead.f).at(8.001).relocates.length,0,'actual death removes return cue');
 const legacy=make();delete legacy.f.battle.relocates;
 assert.equal(load(legacy.f).at(6).relocates.length,0);
 console.log('PASS Relocate: channel, fixed return, two independent legs, interruption, fog, filters, death, legacy');
}
const dir=process.argv[2];
if(dir)for(const id of ['9168079887','9168919860']){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),m=load(d),rows=d.battle.relocates,j=m.slot('wisp'),
  own=d.teams[j]===2?'rad':'dire',foe=own==='rad'?'dire':'rad';
 assert(rows.length>0,id);
 const legs=(kind,t)=>rows.filter(r=>r[3]===kind&&Math.abs(r[0]-t)<=100);
 const checkLeg=(kind,t,passenger)=>{
  const r=legs(kind,t).find(r=>r[4]===j);assert(r,id+' missing leg at '+t);
  assert.equal(r[5],passenger==null?-1:m.slot(passenger),id+' wrong passenger '+t);
  const all=m.at((r[0]+1)/1000),local=m.at((r[0]+1)/1000,own),enemy=m.at((r[0]+1)/1000,foe);
  assert(all.relocates.some(x=>x.phase===kind&&x.at===r[0]));
  assert(local.relocates.some(x=>x.phase===kind&&x.at===r[0]));
  assert.equal(enemy.relocates.length,0);
 };
 if(id==='9168079887'){
  checkLeg(1,632433,null);checkLeg(3,644433,null);
  checkLeg(3,800400,null);checkLeg(1,955700,null);checkLeg(3,967700,null);
  checkLeg(1,1298900,null);
  const after=m.at(1302.5);assert(!after.relocates.some(x=>x.phase===2));
  assert(!m.at(1540.97).channels.some(x=>x.key===key),'Zeus interruption');
  checkLeg(1,2080867,'chen');checkLeg(3,2092867,'chen');
 }else{
  checkLeg(1,2357633,null);checkLeg(3,2369633,'kunkka');
 }
 console.log('PASS real Relocate anchors',id,rows.length,'phases');
}
