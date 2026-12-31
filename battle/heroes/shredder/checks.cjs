'use strict';
// No arguments: synthetic edge cases. Pass a directory of freshly exported matches for the DEM checks.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const chain='shredder_timber_chain',whirl='shredder_whirling_death',disc='shredder_chakram',recall='shredder_return_chakram';
const by=(list,key)=>list.filter(x=>x.key===key);
const blades=s=>[...by(s.flights,disc),...by(s.areas,disc)];
function fixture(){
 const heroNames=['shredder','juggernaut'],teams=[2,3],names=[chain,whirl,disc,recall],casts=[];
 const cast=(t,k)=>casts.push([t,k,0,-1,15,501,600+k,0,Math.round(t*.03),2,0,k===1||k===3?8:5,0,12000,13000,0,0,0,0,t])-1;
 const hook=cast(100,0),spin=cast(540,1),first=cast(1000,2);
 for(const t of [1400,1500,1600])cast(t,3);
 const miss=cast(2100,0),second=cast(3000,2);
 const line=(from,to,cast,k,id,miss=0)=>[from,to,k,0,-1,2,cast,501,0,id,12000,13000,
  k===0?2400:900,0,0,0,1200,0,k===0?0:200,k===0?0:200,2,miss];
 const hit=(t,k)=>[t,k,0,1,15,12550,13000,Math.round(t*.03),502,100,0,0,0,-1];
 const frame=(t,mask)=>[t*30,t,[12000,12550].map((x,i)=>[x,13000,100,100,20,100,1,i?mask:15,[],[]])];
 return {id:'9000000000',duration:6,mapBuild:'dota_v7055',heroNames,teams,events:[],
  frames:[frame(0,15),frame(.7,10),frame(.85,15)],
  battle:{version:1,names,casts,globals:[],shields:[],channels:[],links:[],
   paths:[[0,12000,13000,500,0,0,100,180,0,100,200,0],[0,12550,13000]],
   life:[[0,1,3650,0],[0,1]],
   flights:[line(100,500,hook,0,10),line(1000,1400,first,2,11),
    [1400,1800,2,0,0,1,first,501,501,12,12360,13000,900,[-1401,12360,13000,200,-135,80,200,-120,125],0,1,602,120,200],
    line(2100,2500,miss,0,13,1),line(3000,3300,second,2,14)],
   regions:[[1000,1800,first,0,12360,13000,200,0,0,6,1000,[],[],0,1400,0],
    [540,540,spin,501,12069,13001,325,0,15,2062,540,[],[],1,540,0],
    [3300,3650,second,701,12270,13000,200,0,5,7,3300,[],[],0,3300,99]],
   moves:[[500,700,hook,0,12000,13000,12380,13000,15,12975,13010,-77]],
   hits:[hit(540,1),hit(620,0),hit(1100,2),hit(1600,2),hit(3500,2)]}};
}
function synthetic(){
 const {at,index}=load(fixture()),p=index.p;
 assert.equal(at(.099).flights.length,0);
 assert.ok(!index.choices(6,'all').groups.get(0).has(recall));
 assert.equal(at(.3).flights[0].head[0],12480);
 assert.equal(at(.499).moves.length,0,'no future anchor');
 const latched=at(.5).moves[0];
 assert.deepEqual(Array.from(latched.tree),[12975,13010]);
 assert.equal(latched.ended,false);
 assert.equal(at(.539).areas.length,0);
 const mid=at(.65);
 assert.notEqual(mid.moves[0].dest[0],latched.dest[0]);
 assert.deepEqual(Array.from(mid.areas[0].point),[12069,13001]);
 assert.equal(mid.areas[0].radius,325);
 assert.equal(by(at(.619).hits,chain).length,0);
 assert.equal(by(at(.62).hits,chain).length,1);
 assert.equal(by(at(.71,'rad').hits,chain).length,0);
 assert.equal(at(.7).moves[0].ended,true,'interruption');
 assert.equal(at(.65,'dire').moves.length,0);
 assert.equal(at(.65,'rad').moves.length,1);
 assert.equal(at(2.499).moves.length,0);
 assert.equal(at(2.5).moves[0].missed,true);
 for(const t of [1,1.399,1.4,1.5,1.6,1.799]){
  const s=at(t);
  assert.equal(blades(s).length,1);
  assert.equal(by(s.casts,recall).length,0);
  assert.equal(blades(s)[0].retract,t>=1.4);
  assert.equal(blades(s)[0].radius,200);
  assert.equal(blades(at(t,'dire')).length,0);
 }
 assert.equal(at(1.6).flights[0].head[1],13080,'curved return');
 assert.equal(blades(at(1.8)).length,0);
 assert.equal(by(at(1.1).hits,disc).length,1);assert.equal(by(at(1.6).hits,disc).length,1);
 assert.equal(blades(at(3.5)).length,1);assert.equal(by(at(3.5).hits,disc).length,0);
 assert.equal(blades(at(3.65)).length,0,'death closes the thinker without a return');
 assert.deepEqual(at(.65).moves,mid.moves,'seek backward');
 p.skillMode='all';assert.equal(blades(at(1.6)).length,1);
 p.skillMode='none';assert.equal(at(.65).hits.length,0);assert.equal(at(.65).moves.length,0);
 p.overrides['skill:'+whirl]=true;
 assert.equal(at(.65).areas.length,1);assert.equal(at(.65).hits.length,1);
 p.layers.areas=false;assert.equal(at(.65).areas.length,0);
 p.skillMode='all';assert.equal(blades(at(1.6))[0].radius,undefined);
 p.layers.flights=false;assert.equal(at(.65).moves.length,0);assert.equal(blades(at(1.6)).length,0);
 p.skill=false;p.layers.areas=true;assert.equal(at(.65).areas.length,0);
 // A malformed recall must not borrow its sibling launch's permission.
 for(const col of [7,8,16]){
  const wrong=fixture();wrong.battle.flights[2][col]++;
  const replay=load(wrong);
  assert.equal(blades(replay.at(1.6,'rad')).length,0);
  assert.equal(by(replay.at(1.6).hits,disc).length,0);
 }
 const instant=fixture(),fire=instant.battle.flights[1],contact=instant.battle.hits[2];
 fire[0]=fire[1]=1033;contact[0]=1000;contact[7]=30;
 assert.equal(by(load(instant).at(1).hits,disc).length,1);
 contact[7]++;assert.equal(by(load(instant).at(1).hits,disc).length,0);
 const old=fixture();old.battle.moves=[];old.battle.flights=old.battle.flights.filter(r=>r[2]===2&&r[5]===2);
 const legacy=load(old);
 assert.equal(legacy.at(.6).moves.length,0);assert.equal(blades(legacy.at(1.6)).length,0);
 assert.equal(blades(legacy.at(3.5)).length,1);
}
module.exports={synthetic};
function audit(dir,id){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle,slot=d.heroNames.indexOf('shredder');
 const {at,index}=load(d),side=d.teams[slot]===2?'rad':'dire',other=side==='rad'?'dire':'rad';
 const key=i=>b.names[b.casts[i][1]],casts=k=>b.casts.filter(c=>c[2]===slot&&b.names[c[1]]===k);
 const launch=k=>b.flights.filter(r=>b.names[r[2]]===k&&r[3]===slot&&r[5]===2);
 const regions=k=>b.regions.filter(r=>key(r[2])===k&&b.casts[r[2]][2]===slot);
 const saw=launch(disc),hooks=launch(chain),rings=regions(whirl),idle=regions(disc).filter(r=>r[3]);
 const back=b.flights.filter(r=>b.names[r[2]]===disc&&r[3]===slot&&r[5]===1);
 const pulls=b.moves.filter(r=>key(r[2])===chain&&r[3]===slot);
 const misses=hooks.filter(r=>r[21]===1),cuts=pulls.filter(r=>r[11]<0);
 const counts=[hooks.length,pulls.length,misses.length,cuts.length,rings.length,saw.length,back.length];
 // Independent DEM particle counts (including an instantaneous return).
 assert.deepEqual(counts,id==='9166565166'?[113,110,3,1,123,88,87]:[201,196,4,5,137,140,136]);
 assert.equal(hooks.length,casts(chain).length);assert.equal(saw.length,casts(disc).length);
 assert.equal(rings.length,casts(whirl).length);
 for(const rows of [saw,hooks,back])assert.equal(new Set(rows.map(r=>r[6])).size,rows.length);
 for(const r of [...saw,...back,...hooks]){
  const [from,end,,,target,kind,cast,source]=r,c=b.casts[cast];
  assert.equal(source,c[5]);assert.equal(r[2],c[1]);assert.equal(c[2],slot);
  if(kind===1){
   assert.equal(target,slot);assert.equal(r[8],c[5]);assert.equal(r[16],c[6]);assert.ok(r[17]>0);
   assert.ok(saw.some(o=>o[6]===cast&&o[1]<=from));
  }
  if(end<=Math.max(from,c[0]))continue;
  const t=(Math.max(from,c[0])+end)/2000;
  const same=r=>r.cast===cast;
  assert.equal(at(t).flights.filter(same).length,1);
  assert.equal(at(t,side).flights.filter(same).length,1);
  assert.equal(at(t,other).flights.filter(same).length,0);
  if(key(cast)===disc)assert.equal(blades(at(t)).filter(same).length,1);
 }
 assert.equal(idle.length,id==='9166565166'?72:113);
 // Each transition is half-open, including same-tick arrivals and
 // immediate returns. Check before and at every boundary in both files.
 for(const r of saw){
  const cast=r[6],same=x=>x.cast===cast;
  const stay=idle.find(z=>z[2]===cast),ret=back.find(z=>z[6]===cast);
  if(!stay)assert.equal(ret?.[0],r[1]);
  const parts=[r,stay,ret].filter(Boolean);
  for(const t of new Set(parts.flatMap(x=>[x[0]-1,x[0],x[1]-1,x[1]]))){
   if(t<0||t>d.duration*1000)continue;
   const expected=parts.some(x=>x[0]<=t&&t<x[1]&&b.casts[cast][0]<=t);
   const displayed=blades(at(t/1000)).filter(same);
   assert.equal(displayed.length,Number(expected),id+' disc '+cast+' at '+t);
  }
 }
 for(const z of idle){
  const out=saw.find(r=>r[6]===z[2]),ret=back.find(r=>r[6]===z[2]);
  assert.ok(out&&out[1]<=z[0],id+' premature area '+z[0]);
  if(ret)assert.equal(z[1],ret[0]);
  const t=(z[0]+z[1])/2000;
  assert.equal(blades(at(t)).filter(r=>r.cast===z[2]).length,1);
 }
 for(const r of pulls){
  const [from,end,cast]=r;
  assert.ok(hooks.some(f=>f[6]===cast&&f[1]===from));
  const present=(time)=>at(time/1000).moves.find(f=>f.cast===cast);
  assert.ok(!present(from-1));
  if(end>from)assert.deepEqual(Array.from(present(from).tree),r.slice(9,11));
  assert.equal(!!present(end),r[11]<0);
 }
 for(const r of rings){
  const same=z=>z.cast===r[2],a=at(r[0]/1000).areas.find(same);
  assert.ok(a?.impact&&a.radius===r[6]&&a.radius===r[20]);
  assert.deepEqual(Array.from(a.point),r.slice(4,6));
  assert.ok(!at((r[0]-1)/1000).areas.some(same)&&!at((r[0]+275)/1000).areas.some(same));
 }
 const contact=[0,0,0,0];
 for(const h of b.hits){
  const k=b.names[h[1]],t=h[0];
  if(h[2]!==slot||h[3]<0||h[12]&(32|128)||![chain,whirl,disc].includes(k))continue;
  const same=x=>x.key===k&&x.actor===slot&&x.at===t&&x.target===h[3];
  const pass=r=>r[0]<=t&&t<=r[1]||r[5]===2&&r[0]===r[1]&&b.casts[r[6]][8]===h[7]&&t===b.casts[r[6]][0];
  const hit=k===chain?0:k===whirl?1:back.some(pass)?3:saw.some(pass)?2:-1;
  assert.equal(at(t/1000).hits.filter(same).length,hit<0?0:1,id+' hit '+t);
  if(hit>=0){contact[hit]++;assert.ok(!at((t-1)/1000).hits.some(same));}
 }
 if(id==='9166565166'){
  assert.equal(by(at(515.133).hits,disc)[0].target,d.heroNames.indexOf('chaos_knight'));
  assert.equal(by(at(515.867).hits,disc).length,0);
  assert.equal(by(at(2183.067).hits,disc)[0].target,d.heroNames.indexOf('juggernaut'));
  assert.equal(blades(at(2183.067)).length,0,'point-blank hit, no invented travel');
  assert.equal(blades(at(515.4))[0].radius,200);
  assert.equal(blades(at(517.233))[0].retract,true);
  for(const t of [605.533,605.733,605.9,606.199]){
   const s=at(t);assert.equal(blades(s).length,1);assert.equal(blades(s)[0].handle,1073749921);
   assert.equal(by(s.casts,recall).length,0);
  }
  assert.equal(blades(at(606.2)).length,0);
  assert.equal(by(at(631.133).hits,disc)[0].target,d.heroNames.indexOf('spirit_breaker'));
  assert.equal(by(at(1052.533).moves,chain)[0].missed,true);
  for(const [from,end] of [[1696433,1696500],[1777067,1777100]])
   assert.ok(pulls.some(r=>r[0]===from&&r[1]===end),'short pull '+from);
  const head=by(at(1059.5).flights,chain)[0].head;
  assert.ok(Math.abs(head[0]-15535)<2&&Math.abs(head[1]-17760)<2);
  assert.deepEqual(Array.from(by(at(1059.7).moves,chain)[0].tree),[16192,17984]);
  const ring=by(at(1059.733).areas,whirl)[0];
  assert.deepEqual(Array.from(ring.point,Math.round),[15028,17455]);
  assert.deepEqual(by(at(1059.93).areas,whirl)[0].point,ring.point);
  assert.equal(by(at(1059.799).hits,chain).length,0);
  assert.equal(by(at(1059.8).hits,chain)[0].target,d.heroNames.indexOf('juggernaut'));
  assert.equal(by(at(1060.133).moves,chain).length,0);
  assert.equal(by(at(1223.1).moves,chain)[0].ended,true);
  assert.equal(blades(at(1235.533))[0].retract,true);
  assert.equal(blades(at(1236.233)).length,0);
  assert.equal(blades(at(605.733))[0].handle,1073749921,'seek back');
  index.p.skillMode='none';assert.equal(blades(at(605.733)).length,0);
  index.p.overrides['skill:'+disc]=true;assert.equal(blades(at(605.733)).length,1);
  index.p.skillMode='all';assert.equal(blades(at(605.733)).length,1);
  index.p.skill=false;assert.equal(blades(at(605.733)).length,0);
 }else{
  assert.ok(hooks.some(r=>Math.abs(Math.hypot(r[12],r[13])-4900)<1),'chain speed talent');
  assert.equal(blades(at(2154.3))[0].retract,true,'automatic distance recall');
  assert.equal(blades(at(1558.367)).length,1,'arrival immediately followed by recall');
  assert.equal(blades(at(1558.367))[0].retract,true);
  assert.deepEqual(saw.filter(f=>!back.some(r=>r[6]===f[6])).map(r=>r[0]),[664067,1069000,1253667,1459867]);
  assert.equal(by(at(2455.7).moves,chain).length,0,'destroyed chain never latched');
 }
 console.log({id,counts,idle:idle.length,returnLogs:casts(recall).length,contact});
}

function runFromCli(){
 synthetic();
  console.log('Timbersaw synthetic cases passed');
  if(process.argv[2]){
   const ids=['9166565166','9167699957'],selected=process.argv.length>3?process.argv.slice(3):ids;
   for(const id of selected){
    assert.ok(ids.includes(id),'unsupported Timbersaw match '+id);
    audit(process.argv[2],id);
   }
  }
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
