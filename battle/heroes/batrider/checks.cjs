'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const oil='batrider_sticky_napalm',flame='batrider_flamebreak',fly='batrider_firefly',lasso='batrider_flaming_lasso',
 om='modifier_'+oil,lm='modifier_'+lasso,fm='modifier_'+fly;
const by=(rows,k)=>rows.filter(r=>r.key===k);
const mark=(s,target,k)=>s.badges.get(target)?.find(r=>r.detail==='bat-'+k);
const count=(s,target)=>mark(s,target,'oil')?.count;
const trail=s=>by(s.areas,fly)[0]?.trails;
function fixture(){
 const names=[oil,flame,fly,lasso,om,lm,fm],n=k=>names.indexOf(k);
 const heroNames=['batrider','lion','pudge'],teams=[2,3,3],casts=[];
 const cast=(t,k,j=-1)=>casts.push([t,n(k),0,j,15,500,600+n(k),j<0?0:500+j,t*.03,2,k===lasso?2:0,
  j<0?5:6,0,12000,13000,0,j<0?0:3,12400,13000,t])-1;
 const nap=cast(100,oil),fire=cast(200,fly),shot=cast(400,flame),pull=cast(1500,lasso,1);
 const link=(from,to,j,k,serial,duration,value,mask=15)=>[from,j,n('modifier_'+k),0,0,serial,500+j,500,n(k),to,duration,600+n(k),mask,value];
 const ring=(t,c,r)=>[t,t,c,0,12400,13000,r,0,0,2062,t,[],[],0,t,0];
 const frame=(t,mask)=>[t*30,t,[12000,12400,12700].map((x,i)=>[x,13000,100,100,20,100,1,i===1?mask:15,[],[]])];
 return {id:'9567890123',duration:20,mapBuild:'dota_v7055',heroNames,teams,events:[],
  frames:[frame(0,15),frame(1.8,10),frame(2,15)],
  battle:{version:1,names,casts,globals:[],shields:[],channels:[],
   links:[link(100,500,1,oil,11,7000,3),link(500,800,1,oil,11,7000,4),
    link(800,1100,1,oil,11,7000,7),link(1100,1400,1,oil,11,7000,10),
    link(1400,1600,1,oil,11,7000,10),link(1600,2700,1,oil,11,7000,13),
    link(100,2700,2,oil,12,7000,1),link(200,15200,0,fly,13,15000,250),
    link(1500,2500,1,lasso,14,3250,pull),link(1500,2200,2,lasso,15,3250,pull)],
   regions:[ring(100,nap,375),ring(800,shot,400)],
   flights:[[400,800,n(flame),0,-1,2,shot,500,0,40,12000,13000,1000,0,0,0,400,0,0,0]],
   moves:[[800,1150,shot,1,12400,13000,12600,13000,15]],
   hits:[[500,n(oil),0,1,15,12400,13000,15,501,30,0,0,0,-1]],
   paths:[[0,12000,13000,1000,100,0,-1001,3000,0,900,300,0,-101,0,0,-601,-8000,0],
    [0,12400,13000,800,0,0,350,200,0,1050,100,100],[]],
   life:[[0,1,3000,0,3600,1],[0,1],[0,1]]}};
}
function synthetic(){
 const d=fixture(),{at,index}=load(d);
 for(const [ms,n] of [[99,undefined],[100,3],[499,3],[500,4],[800,7],[1100,10],[1400,10],[1600,13],[2700,undefined]])
  assert.equal(count(at(ms/1000),1),n,'actual stack at '+ms);
 assert.equal(count(at(1.6),2),1);assert.equal(count(at(1.9,'rad'),1),undefined);
 assert.equal(count(at(1.9,'dire'),1),13);assert.equal(at(.55).hits.length,0);
 assert.equal(by(at(.2).areas,oil)[0].radius,375);
 assert.equal(by(at(.5,'rad').flights,flame)[0].head[0],12100);
 assert.equal(by(at(.5,'dire').flights,flame).length,0);
 assert.equal(by(at(.799).areas,flame).length,0);assert.equal(by(at(.8).areas,flame)[0].radius,400);
 assert.equal(at(.8).flights.length,0);assert.equal(at(.8).moves[0].dest[0],12400);
 assert.ok(at(1).moves[0].dest[0]<12600);assert.equal(at(1.15).moves[0].dest[0],12600);
 assert.equal(trail(at(1.999)).length,1);assert.equal(trail(at(2)).length,2,'blink separates fire');
 assert.equal(trail(at(2,'dire')),undefined);assert.ok(trail(at(2,'rad')));
 assert.equal(JSON.stringify(trail(at(3))),JSON.stringify(trail(at(15.199))),'death stops new fire, buyback keeps old trail');
 assert.equal(trail(at(15.2)),undefined);
 const first=at(1.6),chain=by(first.connections,lasso);
 assert.equal(chain.length,2);assert.equal(chain[1].source,1);assert.deepEqual(chain[1].origin,chain[0].dest);
 assert.equal(mark(first,1,'lasso').remaining,'3.1','future interruption must not alter the timer');
 assert.equal(by(at(1.6,'dire').connections,lasso).length,0);
 assert.equal(by(at(1.9,'rad').connections,lasso).length,0,'hidden primary also hides second leash');
 assert.equal(by(at(2.2).connections,lasso).length,1);assert.equal(by(at(2.5).connections,lasso).length,0);
 assert.ok(!mark(at(2.5),1,'lasso'));
 assert.equal(JSON.stringify(at(1.6).connections),JSON.stringify(chain),'rewind');
 const p=index.p;
 p.layers.areas=false;assert.equal(at(.8).areas.length,0);
 p.layers.flights=false;assert.equal(at(1).moves.length,0);assert.equal(at(.6).flights.length,0);
 p.layers.states=false;assert.equal(at(1.6).badges.size,0);assert.equal(at(1.6).connections.length,0);
 p.layers.states=true;p.overrides['skill:'+oil]=false;p.overrides['state:'+lm]=false;
 assert.equal(count(at(1),1),undefined);assert.equal(at(1.6).connections.length,0);
 const noScepter=fixture();noScepter.battle.casts[3][10]=0;
 assert.equal(load(noScepter).at(1.6).connections.length,1);
 const old=fixture();old.battle.links=[];
 old.events=[[3,.1,'modifier_add','batrider','lion',om,0,7,false,oil,15,null],
  [3,.1,'modifier_stack_event','batrider','lion',om,1,7,null,oil,15,null],
  [60,2,'modifier_stack_event','batrider','lion',om,2,7,null,oil,15,null],
  [240,8,'modifier_remove','batrider','lion',om,0,7,null,oil,15,null]];
 const previous=load(old);
 assert.equal(count(previous.at(7.5),1),2);assert.equal(count(previous.at(8),1),undefined);
 assert.equal(previous.at(1.6).connections.length,0);
}
function audit(dir){
 const rows=[];
 for(const file of fs.readdirSync(dir).filter(f=>/^\d{10}\.json$/.test(f)).sort()){
  const d=JSON.parse(fs.readFileSync(path.join(dir,file))),b=d.battle,j=d.heroNames.indexOf('batrider');
  if(j<0)continue;
  const {at,index}=load(d),actor=c=>c[2]===j,key=c=>b.names[c[1]],skill=r=>key(b.casts[r[2]]);
  const spells=[oil,flame,fly,lasso],casts=spells.map(k=>b.casts.filter(c=>key(c)===k&&actor(c)).length);
  const aids=b.links.filter(r=>[om,lm,fm].includes(b.names[r[2]])),native=k=>aids.filter(r=>r[3]===j&&b.names[r[2]]===k);
  const regions=b.regions.filter(r=>[oil,flame].includes(skill(r)));
  const moves=b.moves.filter(r=>skill(r)===flame),shots=b.flights.filter(r=>b.names[r[2]]===flame);
  const times=new Set(),bounds=(start,end)=>{for(const t of [start-1,start,end-1,end])if(t>=0&&t<=d.duration*1000)times.add(t)};
  for(const r of aids)bounds(r[0],b.names[r[2]]===fm?r[0]+r[10]:r[9]);
  for(const r of regions)bounds(r[0],r[0]+275);
  for(const r of [...moves,...shots])bounds(r[0],r[1]);
  for(const r of regions){
   // An instantaneous projectile may end one packet before the combat
   // clock acknowledges the cast. Never show its ground point early.
   const start=Math.max(r[0],b.casts[r[2]][0]);
   if(start>r[0])assert.ok(!at(r[0]/1000).areas.some(a=>a.cast===r[2]&&a.impact));
   const a=at(start/1000).areas.find(a=>a.cast===r[2]&&a.impact);
   assert.ok(a,d.id+' missing impact '+r[0]);assert.equal(a.radius,r[6]);assert.deepEqual(Array.from(a.point),r.slice(4,6));
  }
  for(const r of shots){
   const c=b.casts[r[6]];
   assert.ok(c&&c[2]===r[3]&&c[5]===r[7]);
   assert.ok(regions.some(z=>z[2]===r[6]&&z[0]===r[1]),d.id+' missing Flamebreak impact '+r[1]);
   assert.equal(at(r[0]/1000).flights.some(f=>f.key===flame&&f.handle===r[9]),r[0]<r[1]);
  }
  for(const r of moves){
   const m=at(r[1]/1000).moves.find(m=>m.cast===r[2]&&m.actor===r[3]);
   assert.ok(m&&m.ended);assert.deepEqual(Array.from(m.dest),r.slice(6,8));
  }
  let carried=0;
  for(const r of aids){
   const [t,target,k,source]=r,s=at(t/1000);
   if(b.names[k]===om&&index.alive(target,t)&&(!r[9]||r[9]<0||r[9]>t))
    assert.equal(count(s,target),r[13],d.id+' target '+target+' at '+t);
   if(b.names[k]===lm&&r[9]>t&&index.alive(source,t)&&index.alive(target,t)){
    assert.ok(mark(s,target,'lasso'));assert.ok(s.connections.some(m=>m.cast===r[13]&&m.target===target),d.id+' leash '+t);
   }
   if(b.names[k]===fm){
    assert.ok(by(s.areas,fly).some(z=>z.actor===source&&z.radius===r[13]));
    const log=b.life[source],death=log.find((v,i)=>!(i%2)&&v>t&&!log[i+1]);
    if(death&&death+100<t+r[10]&&death+100<=d.duration*1000){
     assert.ok(by(at((death+100)/1000).areas,fly).some(z=>z.actor===source));carried++;
    }
   }
  }
  for(const t of times)for(const view of ['rad','dire']){
   const s=at(t/1000,view),team=view==='rad'?2:3;
   for(const x of [...by(s.flights,flame),...by(s.areas,oil),...by(s.areas,flame),...by(s.areas,fly),...by(s.connections,lasso)])
    assert.equal(d.teams[x.actor],team,d.id+' hidden caster coordinates at '+t);
   for(const c of by(s.connections,lasso))for(const target of [c.source,c.target]){
    assert.ok(index.known(target,t,view)&&index.known(target,c.from,view));
    assert.ok(index.alive(target,t));
   }
   for(const [target,marks] of s.badges)if(marks.some(m=>m.detail?.startsWith('bat-')))
    assert.ok(index.known(target,t,view)&&index.alive(target,t));
  }
  if(file==='9165679734.json'){
   assert.equal(count(at(0),0),1,'pregame oil survives until the first native refresh');
   assert.equal(count(at(.267),0),2);
   const target=d.events.find(e=>e[1]===1846.7&&e[2]==='damage'&&e[3]==='batrider'&&e[5]===null)[4];
   assert.equal(count(at(1846.732),d.heroNames.indexOf(target)),2);
   assert.equal(count(at(1846.733),d.heroNames.indexOf(target)),3,'attack talent');
   assert.ok(!mark(at(2049.25),0,'lasso'),'early removal');
  }
  if(file==='9166599963.json'){
   const morph=d.heroNames.indexOf('morphling'),titan=d.heroNames.indexOf('elder_titan');
   const copied=t=>by(at(t).areas,fly).some(z=>z.actor===morph);
   assert.ok(aids.some(r=>b.names[r[2]]===om&&r[3]===morph));
   for(const target of [j,titan])assert.equal(count(at(1522.767),target),1,'copied Napalm');
   assert.ok(copied(1532.300),'copied Firefly survives a form switch');
   assert.ok(!copied(1545.900),'copied Firefly has expired');
  }
  const num=key=>regions.filter(r=>skill(r)===key&&actor(b.casts[r[2]])).length;
  rows.push({id:d.id,casts,oil:num(oil),oilUpdates:native(om).length,flame:num(flame),
   flights:shots.filter(r=>r[3]===j&&r[1]>r[0]).length,knockbacks:moves.filter(r=>actor(b.casts[r[2]])).length,
   trails:native(fm).length,afterDeath:carried,lassos:native(lm).length,boundaries:times.size});
  console.log(JSON.stringify(rows.at(-1)));
 }
 assert.ok(rows.length,'supply a directory of newly exported Batrider games');
}

module.exports={synthetic};

function runFromCli(){
 synthetic();console.log('Batrider synthetic regression passed');if(process.argv[2])audit(process.argv[2]);
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
