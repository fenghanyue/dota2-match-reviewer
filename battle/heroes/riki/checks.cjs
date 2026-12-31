// node scripts/test-battle-riki.cjs [7.42 exports] [optional Scepter exports]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const smoke='riki_smoke_screen',blink='riki_blink_strike',tricks='riki_tricks_of_the_trade',cloak='riki_backstab';
const kind=(list,key)=>list.filter(m=>m.key===key);
const rings=s=>kind(s.areas,tricks),bars=s=>kind(s.channels,tricks),jumps=s=>kind(s.moves,blink);
const faded=(s,j)=>!!s.badges.get(j)?.some(m=>m.detail==='riki-fade');
const muted=(s,j)=>!!s.badges.get(j)?.some(m=>m.skill===smoke);
function fixture(){
 const frame=mask=>[[12000,13000,100,100,0,0,1,15,[],[]],[12900,13000,100,100,0,0,1,mask,[],[]]];
 const cast=(t,n)=>[t,n,0,1,15,500,600+n,501,Math.round(t*.03),4,2,6,0,12000,13000,30,3,12900,13000,t];
 return {id:'9500000000',duration:9,mapBuild:'dota_v7055',heroNames:['riki','sven'],teams:[2,2],
  frames:[[0,0,frame(15)],[90,3,frame(5)],[150,5,frame(15)]],
  events:[[3,.1,'modifier_add','riki','riki','modifier_invisible',0,-1,null,'item_shadow_amulet',15,null,0]],
  battle:{version:1,names:[blink,tricks],casts:[cast(1000,0),cast(1200,0),cast(1400,1),cast(5000,0)],
   moves:[[1000,1000,0,0,12000,13000,12100,13000,15,2,501,2],[1200,1200,1,0,12100,13000,12800,13000,15,2,501,2]],
   channels:[[1400,3600,2,3000,601,0,0]],regions:[[1400,4000,2,501,12900,13000,425,3000,15,47,1400,[],[],0,1400,1]],
   life:[[0,1],[0,1]],paths:[[],[]],links:[],hits:[],flights:[],globals:[],shields:[]}};
}
function synthetic(){
 const {index,at}=load(fixture());
 assert.ok(!faded(at(.5),0),'other invisibility source');
 assert.equal(jumps(at(1.2)).length,1);assert.equal(jumps(at(1.2))[0].dest[0],12800);
 assert.equal(jumps(at(1.4)).length,0);assert.equal(index.hero(0,1400,'all'),null);
 assert.deepEqual(rings(at(2))[0].point,index.hero(1,2000,'all'));
 assert.equal(bars(at(2))[0].normal,3000);
 assert.equal(bars(at(3,'dire')).length,0);assert.equal(rings(at(3,'dire')).length,0);
 assert.ok(index.hero(0,3600,'all'));assert.equal(rings(at(3.6)).length,0);
 assert.equal(jumps(at(5)).length,0);
 index.p.overrides['skill:'+tricks]=false;
 assert.ok(!bars(at(2)).length&&!rings(at(2)).length);
 const death=fixture();death.battle.life[1].push(2200,0);
 death.battle.channels[0][1]=death.battle.regions[0][1]=2200;
 const model=load(death);
 assert.equal(bars(model.at(2.199)).length,1);
 assert.ok(!bars(model.at(2.2)).length&&!rings(model.at(2.2)).length&&model.index.hero(0,2200,'all'));
 const legacy=fixture();legacy.battle.regions=[];
 assert.equal(rings(load(legacy).at(2)).length,0);
}
const ids=['9165249190','9167099869','9165841397','9165424925','9166522945','9166599927','9166799984',
 '9166909968','9167530986','9167699894','9168466880','9169799833','9169999913'];
function audit(dir,matches){
 const totals={casts:0,targets:[0,0,0],moves:0,kinds:[0,0,0,0,0,0],tricks:0,channels:0,zones:0,hosts:0,smoke:0,checks:0};
 for(const id of matches){
  const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle,j=d.heroNames.indexOf('riki');
  const {index,at,slot}=load(d),mine=(i,key)=>b.casts[i][2]===j&&b.names[b.casts[i][1]]===key;
  const moments=new Set(),mark=(...ts)=>ts.forEach(t=>{moments.add(t);if(t>0)moments.add(t-1)});
  for(const [i,c] of b.casts.entries()){
   if(mine(i,blink)){
    totals.casts++;totals.targets[c[3]<0?2:d.teams[c[3]]===d.teams[j]?1:0]++;mark(c[0]);
   }
   if(mine(i,tricks))totals.tricks++;
   if(mine(i,smoke))totals.smoke++;
  }
  for(const m of b.moves)if(mine(m[2],blink)){
   totals.moves++;totals.kinds[m[11]-1]++;
   assert.ok(m[10]>0&&m[11]>=1&&m[11]<=6&&m[0]===m[1]&&(m[4]!==m[6]||m[5]!==m[7]));
   mark(m[0],m[0]+420);
  }
  for(const z of b.regions){
   if(mine(z[2],tricks)){
    totals.zones++;assert.ok(z[6]>0);if(z[9]&32)totals.hosts++;
    const q=b.channels.find(r=>r[2]===z[2]);
    if(q)assert.ok(z[1]<=q[1],id+' lingering zone '+z[0]);
    else mark(z[0],z[14],z[1]);
   }
   if(mine(z[2],smoke)){mark(z[0],z[1]);assert.ok(z[7]>0)}
  }
  for(const q of b.channels)if(mine(q[2],tricks)){
   totals.channels++;mark(q[0],q[1]);
   assert.equal(b.regions.filter(z=>z[2]===q[2]).length,1,id+' zone count '+q[0]);
   const t=Math.max(q[0],b.casts[q[2]][0]);
   if(t<q[1]&&index.alive(j,t)){
    assert.equal(index.hero(j,t,'all'),null);assert.ok(bars(at(t/1000)).some(c=>c.cast===q[2]));
   }
   assert.ok(!bars(at(q[1]/1000)).some(c=>c.cast===q[2]));
  }
  for(const e of d.events)if(e[9]===cloak&&e[5]==='modifier_invisible'||e[5]==='modifier_'+smoke)mark(Math.round(e[1]*1000));
  for(const t of moments)for(const side of ['all','rad','dire']){
   const s=at(t/1000,side);totals.checks++;
   assert.ok(jumps(s).length<=1);
   if(!index.hero(j,t,side))assert.ok(!faded(s,j)&&!jumps(s).length);
   for(const c of bars(s))if(c.host>=0)assert.deepEqual(c.point,index.hero(c.host,t,side));
   for(const a of rings(s))if(b.channels.some(q=>q[2]===a.cast))assert.ok(bars(s).some(c=>c.cast===a.cast));
  }
  if(id==='9165249190'){
   for(const t of [106.867,195.233,346.2]){
    const s=at(t);assert.equal(jumps(s).length,1);
    const m=jumps(s)[0];assert.notDeepEqual(Array.from(m.dest),b.casts[m.cast].slice(17,19));
    assert.ok(!kind(s.casts,blink).length&&!kind(s.hits,blink).length);
   }
   for(const t of [454.367,454.766,454.767,460.366,471.4])assert.ok(faded(at(t),j),'fade '+t);
   assert.ok(!faded(at(460.367),j)&&!faded(at(454.767,'dire'),j));
   assert.ok(faded(at(575.1,'dire'),j)&&!faded(at(575.3,'dire'),j));
   for(const [a,e,h] of [[855.8,857.167,'axe'],[858.767,860,'shadow_shaman']]){
    assert.ok(muted(at(a),slot(h))&&!muted(at(e),slot(h)));
   }
   assert.equal(kind(at(856).areas,smoke)[0].remaining,3933);
   assert.equal(kind(at(1254).areas,smoke).length,1);
  }
  if(id==='9167099869'){
   for(const t of [1054100,1054733,1055367]){
    const s=at(t/1000);
    assert.equal(s.hits.filter(h=>h.at===t&&h.target===slot('grimstroke')&&h.actor===j).length,1);
   }
   assert.ok(rings(at(1055.433)).length&&kind(at(1055.433).areas,smoke).length);
   assert.ok(!rings(at(1055.467)).length&&!bars(at(1055.467)).length&&index.hero(j,1055467,'all'));
   assert.equal(jumps(at(1799.533)).length,0);
  }
  if(id==='9165841397'){
   assert.equal(rings(at(1254.5)).length,1);assert.equal(rings(at(1256.5)).length,0);
   assert.ok(!jumps(at(1254.5)).length);
  }
  if(id==='9167699894'){
   assert.equal(rings(at(1718.55)).length,1);assert.equal(bars(at(1718.55)).length,0);
   assert.equal(rings(at(1718.6)).length,0);
  }
  if(id==='9165424925')assert.equal(jumps(at(2487.7)).length,0);
  if(id==='9166019027'){
   const s=at(3442.5);
   assert.equal(bars(s)[0].host,slot('legion_commander'));assert.equal(bars(s)[0].normal,3000);
   assert.equal(rings(s)[0].radius,510);assert.equal(rings(at(3444.534)).length,0);
   assert.ok(b.regions.some(z=>mine(z[2],smoke)&&z[6]===540));
  }
  if(id==='9169097400'){
   assert.equal(bars(at(3034.2))[0].host,slot('skywrath_mage'));
   assert.equal(bars(at(3034.834)).length,0);
  }
  console.log(id,'ok');
 }
 console.log(totals);return totals;
}
module.exports={synthetic,audit};

function runFromCli(){
 synthetic();
  if(process.argv[2]){
   const t=audit(process.argv[2],ids);
   assert.deepEqual([t.casts,...t.targets,t.moves,...t.kinds],[722,469,37,216,720,469,37,143,59,3,9]);
   assert.deepEqual([t.tricks,t.channels,t.zones,t.smoke],[603,601,602,357]);
   if(process.argv[3])assert.ok(audit(process.argv[3],['9169097400','9166019027']).hosts>0);
  }
  console.log('Riki OK');
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
