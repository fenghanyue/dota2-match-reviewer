'use strict';
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const key='wisp_tether';

// 13d3fb0: cast, full segment, and every boost, unit point, mask and
// layer recorded for this exact interval/recipient. Include hero segments
// here as well so that reclassifying an endpoint cannot skip verification.
const witnesses={
 '9167749591':[27,'4c710fdc207bd715404bc704e620dda665a2d649b5124f2d28144748828fc1ad'],
 '9168079887':[57,'be874aa0cf23e5090ff13e51cf2570046f2da2eed059dccc2b799f5c0e22d157'],
 '9168299964':[46,'0eddf9f9c9d0cf1884de7575044c7f49d73f1338a1d25dfd7d76a8e1ca125071'],
 '9168562300':[108,'59fbc82d179732bf262a46773fdc0922d558437c75fb1ba356a26bdf62ea8507'],
 '9168919860':[34,'e3246c3a5d48aee48c2cdf79e27e817a8ee1d30bcb008f9fbcda40ed8786399d'],
 '9169789860':[40,'5e869133cc3e64104065bd005e8aaa6219deb17fba6a0b325ae4afc5b4c05e83'],
 '9169799865':[56,'53071b4183992f721ed55aa84ed8ec2bf9b989ff2634363926b2bec0a720aa46'],
};
function tetherTargets(d){
 const b=d.battle,points=new Map(),proof=[];
 for(const r of b.connections||[]){
  const c=b.casts[r[2]];
  if(b.names[c[1]]!==key)continue;
  const exact=(b.ioTethers||[]).filter(s=>r.slice(0,4).every((v,i)=>v===s[i]));
  assert.ok(exact.length<=1,d.id+' duplicate Io endpoint');
  points.set(r,exact[0]);
  proof.push([c.slice(0,9),r,exact]);
 }
 // Only the archived one-cast sample deliberately removes the Io feed.
 const clipped=d.frames.length===0&&d.events.length===0&&b.casts.length===1&&!b.ioTethers;
 const witness=!clipped&&witnesses[d.id];
 if(witness){
  assert.equal(proof.length,witness[0],d.id+' Io connection count');
  assert.equal(createHash('sha256').update(JSON.stringify(proof)).digest('hex'),witness[1],d.id+' Io endpoint witnesses');
 }
 return points;
}

function checkEndpoint({t,side,team,actor,link,creep,track,index,current,label}){
 const [from,end,cast,handle]=link;
 const origin=index.hero(actor,t,side);
 let dest=null;
 if(creep)dest=[creep.x,creep.y];
 // A live creep takes priority. A separate Io sample survives the end
 // of that lifetime or its layer switch only under its own filter/mask.
 else if(track){
  const layer=track[4],path=track[6];
  if(layer===0||(layer===1&&index.p.layers.lanes)||(layer===2&&index.p.layers.neutrals)){
   for(let i=0;i<path.length&&path[i]<=t;i+=4){
    const mask=side==='rad'?5:10;
    dest=side==='all'||(path[i+3]&mask)===mask?[path[i+1],path[i+2]]:null;
   }
  }
 }
 const rows=current(t,cast,side);
 const visible=from<=t&&t<end&&(side==='all'||side===team)&&origin&&dest;
 assert.equal(rows.length,visible?1:0,label+' '+side+' endpoint '+t);
 if(!visible)return false;
 const [q]=rows;
 assert.equal(q.key,key,label);
 assert.equal(q.cast,cast,label);
 assert.equal(q.actor,actor,label);
 assert.equal(q.handle,handle,label);
 assert.equal(q.target,link[4],label);
 assert.equal(q.from,from,label);
 assert.deepEqual([...q.origin],[...origin],label);
 assert.deepEqual([...q.dest],dest,label);
 const boost=track?.[5]||[];
 assert.equal(q.overcharged,boost.some((v,i)=>i%2===0&&v<=t&&t<boost[i+1])?true:undefined,label+' boost');
 return true;
}

function checkTetherTarget(input){
 const {team,creep,index,link,t,label}=input;
 const probe=creep=>{
  const visible=checkEndpoint({...input,creep,side:'all'});
  checkEndpoint({...input,creep,side:team});
  checkEndpoint({...input,creep,side:team==='rad'?'dire':'rad'});
  return visible;
 };
 const seen=probe(creep);
 if(creep){
  const layer=creep.kind<4?'lanes':'neutrals',saved=index.p.layers[layer];
  index.p.layers[layer]=false;
  try{
   assert.ok(index.unitsAt(t).every(u=>u.handle!==link[3]),label+' hidden creep');
   probe(null);
  }finally{index.p.layers[layer]=saved}
  assert.equal(probe(creep),seen,label+' restored layer');
 }
 return seen;
}
function testTetherTarget(){
 const link=[100,200,4,1001,-1],track=[...link.slice(0,4),0,[120,170],[100,33,44,15,140,77,88,5]];
 const index={hero:()=>[1,2],p:{layers:{lanes:true,neutrals:true}},unitsAt:()=>[]};
 const q={key,cast:4,actor:1,handle:1001,target:-1,from:100,origin:[1,2],dest:[77,88],overcharged:true};
 const input={t:160,team:'rad',side:'rad',actor:1,link,track,index,current:()=>[q],label:'synthetic Io'};
 assert.ok(checkEndpoint(input));
 for(const bad of [[],[q,q],...[['handle',1002],['actor',2],['cast',5],['origin',[1,3]],['dest',[33,44]],
    ['target',2],['from',101],['key','wrong'],['overcharged',undefined]].map(([k,v])=>[{...q,[k]:v}])])
  assert.throws(()=>checkEndpoint({...input,current:()=>bad}),/synthetic Io/);
 for(const bad of [{t:200},{t:99},{side:'dire'},{team:'dire',side:'dire'}])
  assert.throws(()=>checkEndpoint({...input,...bad}),/synthetic Io/);
 index.p.layers.lanes=false;
 track[4]=1;
 assert.throws(()=>checkEndpoint(input),/synthetic Io/);
 assert.equal(checkEndpoint({...input,current:()=>[]}),false);
 track[4]=0;
 assert.ok(checkEndpoint(input));
}
module.exports={tetherTargets,checkTetherTarget,testTetherTarget};
