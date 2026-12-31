'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
function checkTreads(d,{index,run,at},file){
 const stats=new Map(),packets=new Map(),raw=new Map(),b=d.battle;
 const key=(tick,name)=>tick+'/'+name.replace(/^npc_dota_hero_/,'');
 let uses=0;
 for(const line of fs.readFileSync(file,'utf8').trim().split('\n')){
  if(!line)continue;
  const [field,tick,unit,item,...values]=line.split(' ');
  if(field==='use'){
   const k=key(tick,unit);
   raw.set(k,(raw.get(k)||0)+1);
   uses++;continue;
  }
  assert.equal(field,'stat');
  const id=[tick,unit,item].join('/');
  assert.ok(!stats.has(id),d.id+' duplicate '+id);
  stats.set(id,values.map(Number));
 }
 const api=run('BattleIndex'),saved=JSON.stringify(index.p);
 api.select(index.p,'item','all');
 let events=0,rapid=0,multiple=0,observed=0,matched=0,rotations=0,netZero=0,shifted=0;
 const gaps=[];
 for(const [i,c] of b.casts.entries()){
  if(b.names[c[1]]!=='item_power_treads')continue;
  const k=key(c[8],c[2]>=0?d.heroNames[c[2]]:b.names[c[23]]);
  raw.set(k,(raw.get(k)||0)-1);
  const id=[c[8],c[5],c[6]].join('/');
  if(!packets.has(id))packets.set(id,[]);
  packets.get(id).push(i);events++;
 }
 for(const [id,list] of packets){
  const n=list.length,last=list.at(-1),c=b.casts[last];
  if(n>1){multiple++;rapid+=n}
  const labels=at(c[0]/1000).casts.filter(v=>list.includes(v.cast)&&!v.superseded);
  assert.equal(labels.length,1,d.id+' Power Treads '+id);
  assert.equal(labels[0].stat,c[20]);
  for(const i of list.slice(0,-1)){
   const ms=b.casts[i][0];
   if(ms<c[0])assert.ok(at(ms/1000).casts.every(v=>v.cast!==i||v.stat===-1));
  }
  if(!stats.has(id)){gaps.push([id,'物品归属']);continue}
  const [before,after,h1,m1,l1,h2,m2,l2,str,agi,int]=stats.get(id);
  if(before<0||after<0||h1<=0||h2<=0||m1<0||m2<0){gaps.push([id,'缺前后值']);continue}
  assert.ok(list.every(i=>b.casts[i][20]===after),d.id+' stat '+id);
  observed++;
  const rotation=(before+n)%3===after;
  if(rotation)rotations++;
  const hp=h2-h1,mp=Math.round(m2-m1);
  const expectedHp=200*((after===0)-(before===0)),expectedMp=120*((after===1)-(before===1));
  if(l1===l2&&rotation&&hp===expectedHp&&mp===expectedMp){
   matched++;if(before===after)netZero++;
  }else if(l1===l2&&rotation&&d.heroNames[c[2]]==='morphling'&&str!==0&&Math.abs(str+agi)<.001&&
    int===0&&hp===expectedHp+Math.round(20*str)&&mp===expectedMp){
   // The packet also changes the hero's base strength and agility by
   // equal and opposite amounts. Keep these out of the clean comparison.
   shifted++;
  }else gaps.push([id,l1!==l2?'等级变化':!rotation?'轮换':'血蓝上限',before,after,n,hp,mp]);
 }
 Object.assign(index.p,JSON.parse(saved));
 const unpaired=[...raw].filter(([,n])=>n);
 return {uses,events,packets:packets.size,multiple,rapid,observed,rotations,matched,netZero,shifted,gaps,unpaired};
}
module.exports={checks:{checkTreads},report:'boots',verify:checkTreads,input:true};
