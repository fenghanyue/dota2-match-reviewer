'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const last='silencer_last_word',ult='silencer_global_silence',curse='silencer_curse_of_the_silent',glaives='silencer_glaives_of_wisdom';
const kinds=['modifier_'+last,'modifier_'+last+'_disarm','modifier_'+ult,'modifier_'+curse];
const marks=(s,mode)=>[...s.silencerStates.values()].filter(m=>mode==null||m.mode===mode);
const of=(rows,key)=>rows.filter(r=>r.key===key);
const plain=x=>JSON.parse(JSON.stringify(x));
function synthetic(){
 const names=[last,ult,curse,glaives],heroNames=['silencer','meepo','axe'],teams=[2,3,3];
 const cast=(t,k,j=-1,flags=0)=>[t,names.indexOf(k),0,j,13,10,51,j<0?0:11,t/10|0,1,flags,j<0?8:6,0,12000,13000,0,j<0?0:3,13500,13000,t];
 const state=(from,end,kind,j,h,duration,track=[])=>[from,end,kind,j,0,h,100+h,duration,15,13,track.length?1:0,track.flat()];
 const frames=(mask)=>[[12000,13000,100,100,20,100,1,13,[],[]],[13500,13000,100,100,30,100,1,mask,[],[]],
  [14000,13000,100,100,30,100,1,15,[],[]]];
 const d={id:9576543211,duration:10,mapBuild:'dota_v7055',heroNames,teams,events:[],
  frames:[[0,0,frames(15)],[33,1.1,frames(14)],[90,3,frames(15)]],
  battle:{version:1,names,casts:[cast(700,glaives,-1,8),cast(900,last,1),cast(1800,ult,-1,2),cast(8700,curse)],
   paths:heroNames.map(()=>[]),life:[[0,1],[0,1],[0,1,3400,0]],regions:[],flights:[],moves:[],channels:[],links:[],globals:[],hits:[],
   silencerStates:[state(900,2210,0,1,11,4033),state(1600,1820,0,1,12,4033,[[1600,14200,13000,15],[1720,14300,13100,14]]),
    state(1820,2900,1,1,12,2600,[[1820,14300,13100,14]]),state(2210,2700,1,1,11,3200),
    state(2320,3400,1,2,13,3000),state(1800,3000,2,1,11,5250),state(3000,3600,2,1,11,5250),
    state(1800,3400,2,2,13,4800),state(1800,4100,3,2,13,6000),state(2400,3700,3,2,13,6000)]
  }};
 const {at,index,run}=load(d);
 assert.equal(of(at(.75).casts,glaives).length,0);
 index.p.overrides['skill:'+glaives]=true;
 assert.equal(of(at(.75).casts,glaives).length,1);
 assert.ok(of(at(.92).casts,last)[0].aim);
 assert.equal(marks(at(.9),0)[0].remaining,4033);
 assert.equal(marks(at(2.21),0).length,0);
 assert.equal(marks(at(2.21),1).length,2);
 assert.equal(marks(at(2.45),2).length,2);
 assert.equal(marks(at(1.65,'rad'),0).some(m=>m.copy),true);
 assert.ok(!marks(at(1.74,'rad'),0).some(m=>m.copy),'copy must not use main-hero vision');
 assert.ok(!marks(at(2.45,'rad')).some(m=>m.target===1),'hidden target and copy');
 assert.ok(marks(at(2.45,'dire'),1).some(m=>m.copy),'victim team knows own control');
 assert.equal(marks(at(2.7),1).filter(m=>!m.copy&&m.target===1).length,0,'early removal');
 assert.equal(marks(at(3.21),2).find(m=>m.target===1).remaining,5040,'actual refresh resets visible countdown');
 assert.equal(marks(at(3.4)).some(m=>m.target===2),false,'death terminates separate intervals');
 assert.equal(of(at(1.81).hits,curse).length,1);
 assert.equal(of(at(2.45).hits,curse).length,0,'refresh not tied to Q or upgraded R is silent');
 assert.equal(of(at(1.799).spellAlerts,ult).length,0);
 const pub=plain(of(at(1.8).spellAlerts,ult));assert.deepEqual(pub,[{key:ult,at:1800}]);
 for(const side of ['rad','dire'])assert.deepEqual(plain(of(at(1.8,side).spellAlerts,ult)),pub);
 assert.match(run('seekTime=2.5;statusIcons(1)'),/遗言沉默/);
 assert.doesNotMatch(run('statusIcons(1)'),/遗言缴械/);
 const snapshot=JSON.stringify(marks(at(2.35)));at(7.1);assert.equal(JSON.stringify(marks(at(2.35))),snapshot);
 index.p.overrides['state:'+kinds[1]]=false;assert.equal(marks(at(2.35),1).length,0);
 assert.equal(marks(at(2.35),2).length,2);
 index.p.overrides['skill:'+ult]=false;
 assert.equal(marks(at(2.35),2).length,0);assert.equal(of(at(2.35).spellAlerts,ult).length,0);
 d.battle.silencerStates[1][11][7]=16;assert.throws(()=>load(d),/silencerStates/);
 delete d.battle.silencerStates;
 d.events=[[90,.9,'modifier_add','silencer','axe',kinds[0],1,4,false,last,15,null],
 [105,1.05,'modifier_remove','silencer','axe',kinds[0],1,4,false,last,15,null],
 [105,1.05,'modifier_add','silencer','axe',kinds[1],1,2,false,last,15,null,4]];
 const old=load(d);
 assert.equal(marks(old.at(.95),0).length,1);assert.equal(marks(old.at(1.06),1).length,1);
}
function audit(dir){
 const result=[];
 for(const id of ['9165149911','9169499955','9168599941']){
  const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),{at,index,run}=load(d),b=d.battle;
  const actor=d.heroNames.indexOf('silencer'),team=d.teams[actor],own=team===2?'rad':'dire',other=team===2?'dire':'rad';
  const spell=c=>b.names[c[1]],castCount=[curse,last,ult].map(k=>b.casts.filter(c=>c[2]===actor&&spell(c)===k).length);
  const rows=b.silencerStates,counts=[0,0,0,0],areas=b.regions.filter(r=>spell(b.casts[r[2]])===last);
  const intervals=new Set(),times=new Set();
  const add=t=>{if(0<=t&&t<=d.duration*1000)times.add(t)};
  for(const r of rows){
   counts[r[2]]++;assert.equal(r[4],actor);
   assert.ok(!intervals.has(r[6]+':'+r[0]));intervals.add(r[6]+':'+r[0]);
   [r[0]-1,r[0],r[0]+1,r[0]+329,r[0]+330,r[1]-1,r[1]].forEach(add);
   for(let j=0;j<r[11].length;j+=4){add(r[11][j]-1);add(r[11][j]);}
  }
  for(const c of b.casts.filter(c=>c[2]===actor&&[last,ult,curse].includes(spell(c))))[c[0]-1,c[0],c[0]+100,c[0]+1450].forEach(add);
  let pulses=0,refreshes=0,overlaps=0;
  const bySerial=new Set();
  for(const r of [...rows].sort((a,b)=>a[0]-b[0])){
   const k=r[2]+':'+r[5]+':'+r[6];
   if(bySerial.has(k))refreshes++;
   bySerial.add(k);
  }
  for(const t of times){
   const all=at(t/1000);
   pulses+=of(all.hits,curse).filter(x=>x.at===t).length;
   if(marks(all,1).some(m=>marks(all,2).some(n=>n.target===m.target&&n.handle===m.handle)))overlaps++;
   for(const side of ['all',own,other]){
    const scene=side==='all'?all:at(t/1000,side);
    if(side===other)assert.equal(of(scene.areas,last).length,0);
    for(const a of scene.spellAlerts)assert.deepEqual(Object.keys(a).sort(),['at','key']);
    for(const m of marks(scene)){
     const r=rows.find(r=>r[0]===m.from&&r[0]<=t&&t<r[1]&&r[2]===m.mode&&r[5]===m.handle);
     assert.ok(r,id+' real state at '+t);
     assert.equal(m.remaining,Math.max(0,r[7]-(t-r[0])));
     if(!m.copy){
      assert.ok(index.known(m.target,t,side)&&index.alive(m.target,t));
      if(side===own)assert.ok(index.known(m.target,r[0],side));
     }else if(side===own){
      const a=r[11];let q=-1;for(let k=0;k<a.length&&a[k]<=t;k+=4)q=k;
      const bits=team===2?5:10;
      assert.ok(q>=0&&(r[8]&bits)===bits&&(a[q+3]&bits)===bits);
      assert.deepEqual(plain(m.point),a.slice(q+1,q+3));
     }
    }
   }
  }
  if(id==='9165149911'){
   const pa=d.heroNames.indexOf('phantom_assassin');
   const target=(t,phase)=>marks(at(t),phase).some(m=>m.target===pa);
   assert.ok(target(426.9,0)&&target(430.766,0)&&!target(430.767,0)&&target(430.767,1)&&!target(433.767,1));
   assert.ok(target(1958,0)&&!target(1959.234,0)&&target(1959.234,1)&&!target(1965.234,1));
   assert.equal(marks(at(1865.8),2).length,5);
   assert.equal(marks(at(1866.2),2).length,4);
   assert.equal(marks(at(1867.5),2).length,3);
   assert.ok(overlaps>0);
   assert.ok(of(at(155.46).areas,curse).some(r=>r.radius===350));
  }else if(id==='9169499955'){
   const scene=at(2824.060),meepos=marks(scene,0).filter(m=>d.heroNames[m.target]==='meepo');
   assert.equal(meepos.length,5);assert.equal(meepos.filter(m=>m.copy).length,4);
   assert.equal(new Set(meepos.map(m=>m.handle)).size,5);
   assert.equal(of(scene.areas,last)[0]?.radius,250);
   const hit=of(at(2824.12).hits,last).find(h=>h.at===2824067),wing=marks(at(2824.12),1).find(m=>m.copy);
   assert.ok(hit&&wing&&hit.target===-1&&hit.handle===wing.handle,'real first hit is a clone, not Meepo main');
  }else{
   const s=at(2716.8);assert.equal(marks(s,2).length,5);assert.equal(of(s.hits,curse).length,5);
   assert.equal(of(s.areas,curse).length,0);
  }
  result.push({id,castCount,counts,areas:areas.length,copyIntervals:rows.filter(r=>r[10]).length,
   pulses,refreshes,overlaps,times:times.size,ldHits:b.hits.filter(r=>spell(r)===last&&r[2]===actor&&r[9]>0).length});
 }
 console.log(JSON.stringify(result,null,2));
 return result;
}
module.exports={synthetic,audit};

function runFromCli(){
 synthetic();if(process.argv[2])audit(process.argv[2]);else console.log('Silencer state, fog, filtering and legacy fixtures passed.');
}
module.exports.runFromCli=runFromCli;
if(require.main===module)runFromCli();
