'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const swarm='weaver_the_swarm',shuk='weaver_shukuchi',lapse='weaver_time_lapse',ally=lapse+'_ally',
 sm='modifier_weaver_swarm_debuff',im='modifier_weaver_shukuchi';
const of=(arr,k)=>arr.filter(x=>x.key===k);
const mark=(s,j,k)=>s.badges.get(j)?.find(x=>x.detail==='weaver-'+k);
const point=p=>Array.from(p);
function fixture(){
 const names=[swarm,shuk,lapse,ally,sm,im,'modifier_shukuchi_geminate_attack_mark'],
  n=k=>names.indexOf(k),heroNames=['weaver','pudge','sven','lion'],teams=[2,3,2,3],casts=[];
 const cast=(t,k,target=-1)=>casts.push([t,n(k),0,target,15,500,600+n(k),target<0?0:500+target,
  Math.round(t*.03),2,k===ally?2:0,target<0?0:6,0,12000,13000,0,target<0?0:3,21000,17000,t])-1;
 const bug=cast(800,swarm),fade=cast(1000,shuk),self=cast(4400,lapse),save=cast(6200,ally,2),short=cast(8900,ally,2);
 const link=(start,j,k,serial,end,remaining)=>[start,j,n(k),0,0,serial,500+j,500,n(k===sm?swarm:shuk),end,remaining,602,15];
 const hit=(at,j,flags=512)=>[at,n(shuk),0,j,15,14000,13000,Math.round(at*.03),500+j,80,0,0,flags,-1];
 const frame=(x,mask)=>[[x,13000,100,100,20,100,1,mask,[],[]],[14200,13000,100,100,30,100,1,15,[],[]],
  [14600,13400,100,100,40,100,1,15,[],[]],[15000,13500,100,100,50,100,1,15,[],[]]];
 return {id:'9576543211',duration:11,mapBuild:'dota_v7055',heroNames,teams,events:[],
  frames:[[0,0,frame(12000,15)],[40,1.333,frame(12800,13)],[48,1.6,frame(13200,15)],
   [54,1.8,frame(13700,13)],[105,3.5,frame(13600,15)],[132,4.4,frame(21900,13)],[150,5,frame(21900,15)]],
  battle:{version:1,names,casts,links:[link(1333,0,im,110,3500,3667),link(1450,1,sm,111,3100,0),link(1600,3,sm,112,3900,0),
   link(1800,3,sm,113,3900,0),link(2100,3,'modifier_shukuchi_geminate_attack_mark',114,3300,1200)],
   paths:heroNames.map(()=>[]),life:[[0,1],[0,1],[0,1],[0,1,2400,0]],regions:[],globals:[],shields:[],channels:[],
   flights:Array.from({length:12},(_,i)=>[800,1800,n(swarm),0,-1,2,bug,500,0,150+i,12000,13000,700,200+i,0,0,3000,1200,0,0]),
   moves:[[4400,4400,self,0,12000,13000,21900,13000,13],[6200,6200,save,2,14600,13400,21000,17000,15],
    [8900,8900,short,2,21000,17000,21008,17000,15]],
   hits:[hit(1500,1),hit(1700,1),hit(1740,3),hit(1760,3,128)],diagnostics:{weaverShukuchiNative:1,weaverSwarmNative:1}}};
}
function synthetic(){
 const data=fixture(),{at,index,run}=load(data);
 assert.equal(of(at(.9).flights,swarm).length,12);
 assert.equal(of(at(.9,'rad').flights,swarm).length,12);assert.equal(of(at(.9,'dire').flights,swarm).length,0);
 assert.ok(!mark(at(1.332),0,'shukuchi'),'fade is not invisibility');
 assert.equal(mark(at(1.333),0,'shukuchi').remaining,'3.7');
 assert.ok(mark(at(1.34,'rad'),0,'shukuchi'));assert.ok(!mark(at(1.34,'dire'),0,'shukuchi'));
 assert.equal(index.hero(0,1340,'dire'),null);
 assert.ok(index.hero(0,1680,'dire'),'revealed hero is drawn by the ordinary fog rules');
 assert.ok(mark(at(1.5,'dire'),1,'swarm'),'own visible beetle requires no location for its hidden caster');
 assert.equal(of(at(1.51,'dire').hits,shuk).length,0);
 assert.deepEqual(Array.from(of(at(1.76).hits,shuk),x=>x.target).sort(),[1,3]);
 assert.equal(of(at(1.87).hits,shuk).length,1,'second damage on same hero must not extend feedback');
 assert.equal(at(1.85).badges.get(3).filter(x=>x.detail==='weaver-swarm').length,1);
 assert.ok(!mark(at(2.4),3,'swarm'),'death ends outline independently of removal packet');
 assert.ok(mark(at(3.099),1,'swarm'));assert.ok(!mark(at(3.1),1,'swarm'));
 assert.ok(mark(at(3.499),0,'shukuchi'));assert.ok(!mark(at(3.5),0,'shukuchi'));
 assert.match(run('seekTime=1.4;view="all";statusIcons(0)'),/缩地/);
 assert.equal(at(4.399).moves.length,0);assert.equal(at(4.4).moves.length,1);
 assert.deepEqual(point(at(4.4).moves[0].origin),[12000,13000]);assert.deepEqual(point(at(4.4).moves[0].dest),[21900,13000]);
 assert.equal(at(4.4,'dire').moves.length,0);
 const scene=at(6.2),m=scene.moves[0],cue=of(scene.casts,ally)[0];
 assert.equal(m.actor,2);assert.equal(m.ally,true);assert.deepEqual(point(cue.aim),[14600,13400]);
 assert.deepEqual(point(m.dest),[21000,17000]);assert.ok(at(8.9).moves[0].rewind,'short use retains a landing event');
 const first=JSON.stringify(at(6.2).moves);at(10);assert.equal(JSON.stringify(at(6.2).moves),first);
 index.p.layers.flights=false;assert.equal(at(6.2).moves.length,0);assert.equal(of(at(.9).flights,swarm).length,0);
 index.p.layers.flights=true;index.p.overrides['skill:'+ally]=false;assert.equal(at(6.2).moves.length,0);
 index.p.overrides['state:'+sm]=false;assert.ok(!mark(at(1.8),1,'swarm'));
 delete data.battle.diagnostics;data.battle.moves=[];assert.doesNotThrow(()=>load(data));
}
function audit(dir){
 const ids=fs.readdirSync(dir).filter(n=>/^\d{10}\.json$/.test(n)).sort(),results=[];
 for(const file of ids){
  const d=JSON.parse(fs.readFileSync(path.join(dir,file))), b=d.battle, w=d.heroNames.indexOf('weaver');
  assert.ok(w>=0,file);
  const {at,index,run}=load(d), key=c=>b.names[c[1]], moveKey=r=>key(b.casts[r[2]]);
  const own=d.teams[w]===2?'rad':'dire',enemy=own==='rad'?'dire':'rad';
  const cast=[swarm,shuk,lapse,ally].map(k=>b.casts.filter(c=>c[2]===w&&key(c)===k).length);
  const states=b.links.filter(r=>r[3]===w&&[sm,im].includes(b.names[r[2]])&&r[0]<r[9]);
  const moves=b.moves.filter(r=>[lapse,ally].includes(moveKey(r)));
  const flies=b.flights.filter(r=>r[3]===w&&b.names[r[2]]===swarm&&r[0]<r[1]);
  const hits=b.hits.filter(r=>r[2]===w&&r[3]>=0&&key(r)===shuk&&r[9]>0&&!(r[12]&(32|128)));
  const times=new Set(), sample=(from,end)=>{for(const t of [from-1,from,from+1,end-1,end,end+1])if(t>=0&&t<=d.duration*1000)times.add(t)};
  for(const r of states)sample(r[0],r[9]);
  for(const r of moves)sample(r[0],r[0]+1450);
  for(const r of flies)sample(r[0],r[1]);
  for(const r of hits)sample(r[0],r[0]+360);
  let confirmedHits=0;
  for(const t of times){
   const all=at(t/1000),home=at(t/1000,own),away=at(t/1000,enemy);
   assert.ok(!away.moves.some(m=>m.rewind),d.id+' enemy endpoints '+t);
   assert.equal(of(away.flights,swarm).length,0,d.id+' enemy projectile origin '+t);
   for(const v of [home,away]){
    const view=v===home?own:enemy;
    for(const h of of(v.hits,shuk))assert.ok(index.known(w,t,view)&&index.known(h.target,t,view));
    for(const [j,ms] of v.badges)if(ms.some(m=>m.detail?.startsWith('weaver-')))
     assert.ok(index.known(j,t,view)&&index.alive(j,t),d.id+' hidden badge '+t);
   }
   confirmedHits+=of(all.hits,shuk).filter(h=>h.at===t).length;
  }
  for(const r of moves){
   const s=at(r[0]/1000), found=s.moves.find(m=>m.cast===r[2]&&m.rewind);
   if(!index.alive(r[3],r[0])){assert.ok(!found);continue;}
   assert.ok(found,file+' invisible observed cast '+r[0]);assert.equal(found.actor,r[3]);
   assert.deepEqual(point(found.origin),r.slice(4,6));assert.deepEqual(point(found.dest),r.slice(6,8));
   assert.ok(!at((r[0]-1)/1000).moves.some(m=>m.cast===r[2]&&m.rewind),'future destination');
  }
  if(file==='9166249995.json'){
   assert.ok(!mark(at(3.666),w,'shukuchi'));assert.ok(mark(at(3.667),w,'shukuchi'));assert.ok(!mark(at(7.333),w,'shukuchi'));
   const pudge=d.heroNames.indexOf('pudge'),first=of(at(261.30).flights,swarm);
   assert.equal(new Set(first.map(f=>f.handle)).size,12);
   assert.ok(mark(at(262),w,'shukuchi')&&mark(at(262),pudge,'swarm'));
   assert.ok(!mark(at(263.70),w,'shukuchi')&&mark(at(263.70),pudge,'swarm'));
   assert.ok(!mark(at(265.10),pudge,'swarm'));
  }
  if(file==='9166565166.json'){
   const m=at(2083.167).moves.find(r=>r.key===lapse);
   assert.deepEqual(point(m.origin),[22880,22220]);assert.deepEqual(point(m.dest),[12487,10394]);
  }
  if(file==='9169339888.json'){
   const shared=run('frames[Replay.frameIndex(frames,2166.767)][2]['+w+'][9].filter(a=>a[0].startsWith("weaver_time_lapse")).map(a=>a[2])');
   assert.deepEqual(point(shared),[30,30],'both buttons show the observed same-packet cooldown');
   assert.ok(d.ultChanges[w].some(([tick,state])=>tick===71486&&state==='cooldown'),'ultimate lamp changes without waiting for the self button');
   for(const [t,k] of [[2166.767,'sven'],[2288.8,'viper'],[2465.067,'viper'],[2490.633,'furion']])
    assert.equal(d.heroNames[of(at(t).moves,ally)[0]?.actor],k);
  }
  if(file==='9166909862.json')assert.equal(d.heroNames[of(at(2994.667).moves,ally)[0]?.actor],'storm_spirit');
  results.push({id:d.id,cast,shukuchi:states.filter(r=>b.names[r[2]]===im).length,attachments:states.filter(r=>b.names[r[2]]===sm).length,
   flights:flies.length,hitFeedback:confirmedHits,rewinds:moves.filter(r=>moveKey(r)===lapse).length,
   allyRewinds:moves.filter(r=>moveKey(r)===ally).length,boundaries:times.size});
 }
 console.log(JSON.stringify(results,null,2));
}


module.exports={synthetic};

function runFromCli(){
 synthetic();console.log('Weaver synthetic regression passed');if(process.argv[2])audit(process.argv[2]);
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
