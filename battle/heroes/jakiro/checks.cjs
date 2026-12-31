// node scripts/test-battle-jakiro.cjs [compact export directory] [optional match IDs...]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const breath='jakiro_dual_breath',ice='jakiro_ice_path',pyre='jakiro_macropyre',
 frozen='modifier_jakiro_ice_path_stun',burn='modifier_jakiro_macropyre_burn',slow='modifier_jakiro_macropyre_ice_edge_slow';
const fields=(s,k)=>s.areas.filter(q=>q.key===k),badge=(s,j,k)=>s.badges.get(j)?.find(m=>m.key===k);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1,a+' vs '+b);
function synthetic(){
 const heroNames=['jakiro','lion','axe'],names=[breath,ice,pyre],teams=[2,3,3];
 const frame=(at,mask)=>[at*30,at,heroNames.map((_,i)=>[16000+i*500,16000,100,100,50,50,1,i===1?mask:15,[],[]])];
 const cast=(at,k,j=-1,flags=0)=>[at,k,0,j,15,11,20+k,j===1?12:0,at*.03,4,flags,j===1?6:5,0,16000,16000,0,j===1?3:0,16500,16000,at];
 const axis=(from,normal,id,width,x,y,flags=0,offset=0)=>[from,from+normal,id,0,16000,16000+offset,width,normal,0,522|flags,
  from+(id===1?200:0),[],[],id===0?4:3,from,0,x,y+offset,from];
 const status=(t,kind,modifier,skill,normal,j=1,extra=0)=>[t*30,t,'modifier_'+kind,'jakiro',heroNames[j],modifier,1,normal,false,skill,15,0,extra];
 const d={id:1,mapBuild:'dota_v7055',duration:24,teams,heroNames,
  frames:[frame(0,15),frame(1.25,14),frame(2,15),frame(3.5,14),frame(4,15)],
  events:[
   status(3.2,'add',frozen,ice,2.4),status(3.4,'add',frozen,ice,1.2,2),
   status(4.1,'remove',frozen,ice,2.4,1,1),status(4.6,'remove',frozen,ice,1.2,2),
   status(5,'add',frozen,ice,.5),status(5.5,'remove',frozen,ice,.5),
   status(6,'add',burn,pyre,1),status(6.1,'add',slow,pyre,.4),status(7,'remove',slow,pyre,.4),status(8,'remove',burn,pyre,1)
  ],
  battle:{version:1,names,life:[[0,1],[0,1,1100,0,2000,1],[0,1]],paths:[[],[],[]],
   casts:[cast(1000,0,1),cast(3000,1),cast(5500,2,-1,2),cast(6000,2)],
   regions:[axis(1000,1000,0,150,17700,16000),axis(1200,1000,0,150,17700,16000,256),
    axis(3000,5100,1,150,17100,16000,64),axis(5500,15000,2,250,17554,16000),
    axis(5500,15000,2,50,17650,16000,256,220),axis(5500,15000,2,50,17650,16000,256,-220),
    axis(6000,10000,3,250,16000,17554)],moves:[],hits:[],channels:[],flights:[],globals:[],links:[]}};
 const {index,run,at}=load(d),api=run('BattleIndex'),p=index.p;
 assert.equal(fields(at(.999),breath).length,0);
 assert.equal(fields(at(1.199),breath).length,1);
 const [frost,fire]=fields(at(1.5),breath);
 assert.ok(fire.secondary&&!frost.secondary);
 assert.equal(frost.front[0],16850);assert.equal(fire.front[0],16510);
 assert.equal(frost.frontRadius,212.5);
 assert.equal(fields(at(1.5,'rad'),breath).length,2,'launched before victim death');
 assert.equal(fields(at(1.5,'dire'),breath).length,0);
 assert.equal(fields(at(2),breath).length,1);assert.equal(fields(at(2.2),breath).length,0);
 assert.ok(fields(at(3.199),ice)[0].warning&&!fields(at(3.2),ice)[0].warning);
 assert.equal(badge(at(3.3),1,frozen).remaining,'2.3','future dispel must not shorten a timer');
 assert.ok(!badge(at(3.5,'rad'),1,frozen));
 assert.ok(badge(at(3.5,'rad'),2,frozen));
 assert.ok(!badge(at(4.1),1,frozen)&&badge(at(4.1),2,frozen));
 assert.equal(badge(at(5.1),1,frozen).remaining,'0.4');
 const snapshot=()=>JSON.stringify([fields(at(6.25),pyre),fields(at(3.7),ice),badge(at(3.7),1,frozen)]);
 const before=snapshot();
 assert.equal(fields(at(6.25),pyre).length,4);
 assert.equal(fields(at(6.25),pyre).at(-1).front[1],16777);
 assert.ok(badge(at(6.9),1,slow)&&!badge(at(7),1,slow));
 assert.ok(badge(at(7.9),1,burn)&&!badge(at(8),1,burn));
 assert.equal(fields(at(8.1),ice).length,0);
 assert.equal(fields(at(16),pyre).length,3);
 assert.equal(fields(at(20.5),pyre).length,0);
 at(2,'dire');at(6,'rad');assert.equal(snapshot(),before);
 api.select(p,'skill','all');assert.equal(snapshot(),before);
 api.select(p,'skill','none');assert.equal(fields(at(1.5),breath).length,0);assert.ok(!badge(at(3.7),1,frozen));
 p.overrides['skill:'+ice]=true;
 assert.ok(badge(at(3.7),1,frozen));assert.equal(fields(at(6.25),pyre).length,0);
 p.layers.areas=false;assert.equal(fields(at(3.7),ice).length,0);assert.ok(badge(at(3.7),1,frozen));
 p.layers.states=false;assert.ok(!badge(at(3.7),1,frozen));
 const immune=structuredClone(d);
 immune.events.push([126,4.2,'modifier_add','axe','axe','modifier_black_king_bar_immune',1,6,true,'item_black_king_bar',15]);
 assert.ok(!badge(load(immune).at(4.3),2,frozen));
 const legacy=structuredClone(d);
 legacy.battle.regions=[];const old=load(legacy);
 assert.equal(fields(old.at(1.3),breath).length,0);assert.ok(old.at(1.3).casts.some(c=>c.key===breath));
 d.battle.regions[0].length=16;
 assert.equal(fields(load(d).at(1.1),breath).length,0,'missing endpoint');
 console.log('PASS Jakiro synthetic, visibility, immunity, dispel, death, repeated casts, legacy and controls');
}
function real(dir,id){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle,{at,slot,index}=load(d);
 const n={unit:0,ground:0,enhanced:0,paths:0,pyres:0,walls:0,stuns:0,slow:0,burn:0};
 const refs=new Map();
 for(const r of b.regions){
  if(!refs.has(r[2]))refs.set(r[2],[]);
  refs.get(r[2]).push(r);
 }
 for(const [i,c] of b.casts.entries()){
  const k=b.names[c[1]];
  if(![breath,ice,pyre].includes(k))continue;
  const zones=refs.get(i)||[],a=zones.find(r=>!(r[9]&256)),tag=id+' '+k+' '+c[0];
  assert.ok(a,tag+' axis');assert.equal(a[0],c[0]);
  const length=Math.hypot(a[16]-a[4],a[17]-a[5]);
  const team=d.teams[c[2]]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
  const find=(ms,side)=>fields(at(ms/1000,side),k).filter(q=>q.cast===i);
  const mid=a[0]+Math.floor(a[7]*.5);
  assert.ok(find(mid,'all').length,tag);assert.ok(find(mid,team).length,tag);assert.equal(find(mid,enemy).length,0,tag);
  if(k===breath){
   assert.ok(c[11]===5||c[11]===6,tag);n[c[11]===5?'ground':'unit']++;
   const f=zones.find(r=>r[9]&256);
   assert.equal(zones.length,2,tag);assert.ok(f,tag+' secondary');
   assert.equal(f[0]-a[0],200);assert.equal(a[7],f[7]);
   assert.deepEqual(f.slice(4,7),a.slice(4,7));assert.deepEqual(f.slice(16,18),a.slice(16,18));
   assert.ok(a[6]>=150&&a[7]>0&&length>=849&&length<4000);
   // CP0–CP3 include one starting radius in addition to 1050 u/s.
   assert.ok(Math.abs(length-a[6]-a[7]*1.05)<2,tag);
   if(length>=1699)n.enhanced++;
   const [iceFront,fireFront]=find(mid,'all').sort((q,r)=>q.from-r.from);
   assert.ok(iceFront.frontRadius>fireFront.frontRadius,tag);
   assert.equal(find(f[1],'all').length,0,tag);
  }else if(k===ice){
   n.paths++;
   assert.equal(zones.length,1);assert.equal(a[10]-a[0],200);assert.ok(a[6]>=150,tag+' width');
   assert.ok(find(a[0]+199,'all')[0].warning&&!find(a[10],'all')[0].warning,tag);
   assert.equal(find(a[1],'all').length,0);
  }else{
   n.pyres++;n.walls+=zones.length-1;
   assert.equal(a[7],c[10]&2?15000:10000,tag);assert.equal(zones.length,c[10]&2?3:1,tag);
   assert.ok(a[6]>=250,tag);
   if(c[10]&2){
    const sides=zones.filter(z=>z[9]&256);
    for(const rail of sides){assert.equal(rail[6],50);assert.equal(rail[1],a[1])}
    const delta=(sides[0][4]-sides[1][4])*(a[17]-a[5])-(sides[0][5]-sides[1][5])*(a[16]-a[4]);
    close(Math.abs(delta)/length,2*(a[6]-30));
   }
  }
 }
 const effects=d.events.filter(e=>e[2]==='modifier_add');
 for(const e of effects){
  if(e[5]===frozen)n.stuns++;
  if(e[5]===slow)n.slow++;
  if(e[5]===burn)n.burn++;
 }
 if(id==='9170099995'){
  for(const [hero,start,end] of [['furion',1328.133,1329.900],['weaver',1328.133,1329.900],
     ['bloodseeker',1329.033,1330.800],['earthshaker',1329.633,1331.400]]){
   const j=slot(hero);
   assert.ok(!badge(at(start-.001),j,frozen)&&badge(at(start),j,frozen));
   assert.ok(badge(at(end-.001),j,frozen)&&!badge(at(end),j,frozen));
  }
  assert.ok(fields(at(1329.8),pyre).length&&fields(at(1329.8),ice).length);
 }
 if(id==='9165769863'){
  for(const [start,order,t1,t2] of [[123.633,6,123.867,124.067],[458.433,5,458.667,458.9]]){
   const c=b.casts.find(c=>c[0]===start*1000&&b.names[c[1]]===breath&&c[11]===order);
   assert.ok(c);
   // 19922, order 1102 in the DEM. Aim at this point, travel beyond it.
   const aim=order===5?[16384-5637.626,16384+3995.5027]:c.slice(17,19);
   for(const [t,kind] of [[t1,'slow'],[t2,'burn']]){
    assert.ok(effects.some(e=>e[1]===t&&e[4]==='lion'&&e[5]==='modifier_'+breath+'_'+kind));
    const z=fields(at(t),breath).find(q=>q.secondary===(kind==='burn'));
    const [x,y]=aim.map((v,i)=>v-z.point[i]),[dx,dy]=z.axis.map((v,i)=>v-z.point[i]);
    close(Math.hypot(dx,dy),850);close(Math.hypot(x,y),order===5?544:531);
    assert.ok((x*dx+y*dy)/Math.hypot(x,y)/Math.hypot(dx,dy)>.999);
    const h=index.hero(slot('lion'),Math.round(t*1000),'all');
    const dist=Math.hypot(h[0]-z.front[0],h[1]-z.front[1]);
    assert.ok(dist<=z.frontRadius+850/z.normal*34+1,'target outside moving radius by more than one tick');
   }
   const s=at(t2);assert.equal(fields(s,breath).length,2);
   assert.ok(!s.hits.some(h=>h.key===breath)&&!badge(s,slot('lion'),'modifier_'+breath+'_slow'));
  }
  for(const [hero,t,kind] of [['monkey_king',2322.133,burn],['lion',2322.133,burn],['life_stealer',2323.133,burn],['lion',2323.433,slow]])
   assert.ok(!badge(at(t-.001),slot(hero),kind)&&badge(at(t),slot(hero),kind));
  const s=at(2323.433);
  assert.equal(fields(s,pyre).length,3);assert.ok(badge(s,slot('lion'),slow));
  for(const target of ['monkey_king','lion','life_stealer'])assert.ok(badge(s,slot(target),burn));
  assert.ok(!badge(at(2324.5),slot('lion'),slow));
  const rage=at(2325.1),life=slot('life_stealer');
  assert.ok(!badge(rage,life,frozen)&&badge(rage,life,burn)&&badge(rage,life,slow));
 }
 console.log('PASS',id,JSON.stringify(n));return n;
}
module.exports={synthetic};

function runFromCli(){
 synthetic();
  const [dir,...requested]=process.argv.slice(2);
  if(dir){
   const ids=requested.length?requested:fs.readFileSync(path.join(__dirname,'../../../docs/battle/full-map/aim.tsv'),'utf8')
    .split('\n').filter(s=>s.split('\t')[2]===breath).map(s=>s.split('\t')[0]);
   const total={};
   for(const id of ids)for(const [k,v] of Object.entries(real(dir,id)))total[k]=(total[k]||0)+v;
   if(!requested.length)assert.deepEqual([ids.length,total.unit,total.ground,total.paths,total.pyres,total.walls],[10,405,169,340,102,72]);
   console.log('PASS',ids.length,'DEM exports',total);
  }
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
