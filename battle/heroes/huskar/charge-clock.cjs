'use strict';
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const key='huskar_life_break',kind='modifier_huskar_life_break_charge';

// Independent witnesses from 13d3fb0. Each digest covers all ordered cast
// identities, complete connection records, log clocks/actors and the observed
// charge removal times. A new export cannot silently fall back to entity time.
const witnesses={
 '9166249949':[36,'1c7cd630128a168be32b0d57c272de60ac48405e0bd2304ecac16a4d3847d695'],
 '9167119976':[11,'fc4c55336ed3e1d00c916f9c745d9539990943e2cabd68afd04754387487b7a2'],
 '9168299909':[45,'193b509552d0be82bb27d685aafb6f9150392db32db690429e125970dddd973c'],
 '9168299964':[18,'eb7dc99680bc95c8fff62ee28a0c6c39cae44ff25ddca622a665a294c179f180'],
 '9168772455':[39,'23e4b32ecda8839b0b2e2aae524b7e89b045b2295114d8eb64b0d474409ed8c6'],
 '9168899930':[34,'720bc613e86c7a4265cface6ebfa75266bdc913ca561ce44d55eeffa4310c48d'],
 '9169051896':[33,'31da508e975984b440ecddf087644c6d87567fec5097abbb4b332ef2935b5283'],
};
function removal(log,c,r,label){
 // Two launches in 9168299909 have add/remove/add at one tick. Complete
 // both pairs in order before checking which interval covers this launch.
 const matches=[];
 for(let j=0;j<log.length;j++){
  const [tick,start,type]=log[j];
  if(tick!==c[8]||type!=='modifier_add'||Math.abs(start-r[0])>70)continue;
  const next=log[j+1];
  if(next&&next[2]==='modifier_remove'&&next[0]>=tick&&next[1]>=start&&Math.abs(next[1]-r[1])<=70)
   matches.push(next[1]);
 }
 assert.ok(matches.length<=1,label+' ambiguous charge');
 return matches[0];
}
function chargeClocks(d){
 const b=d.battle,rows=(b.connections||[]).filter(r=>b.names[b.casts[r[2]][1]]===key);
 const result=new Map(),proof=[];
 // The archived, single-segment fixture deliberately strips combat logs.
 const clipped=d.frames.length===0&&d.events.length===0&&b.casts.length===1;
 const witness=!clipped&&witnesses[d.id];
 if(witness)assert.equal(rows.length,witness[0],d.id+' charge count');
 if(!rows.length)return result;
 const events=d.events.filter(e=>e[5]===kind&&e[9]===key)
  .map(e=>[e[0],Math.round(1000*e[1]),e[2],e[3],e[4]]);
 for(const r of rows){
  const c=b.casts[r[2]],actor=d.heroNames[c[2]];
  const log=events.filter(e=>e[3]===actor&&e[4]===actor&&e[1]>=r[0]-70&&e[1]<=r[1]+70);
  const label=d.id+' life break '+c[8];
  const end=removal(log,c,r,label);
  if(witness)assert.ok(Number.isInteger(end),label+' missing charge');
  proof.push([c.slice(0,9),r,log,end]);
  result.set(r,end??r[1]);
 }
 if(witness)assert.equal(createHash('sha256').update(JSON.stringify(proof)).digest('hex'),witness[1],d.id+' charge clocks');
 return result;
}

function testChargeClocks(fixture,check,states,shots){
 const d=structuredClone(fixture),r=d.battle.connections[0];
 // Full timing on the original target, with the entity still present for
 // 33 ms after the combat log has already ended the visible charge.
 d.id='9000000000';
 const event=(tick,time,type)=>[tick,time/1000,type,'huskar','huskar',kind,0,5,null,key,15,null];
 d.events=[event(44966,1297700,'modifier_add'),event(44978,1298100,'modifier_remove')];
 const read=()=>chargeClocks(d).get(r);
 assert.equal(read(),1298100);
 check(d,states.join('\n'),shots.join('\n'));
 const [start,end]=d.events;
 for(const [event,index,value] of [[start,0,44965],[end,3,'rubick'],[start,4,'rubick'],[end,5,'modifier_wrong'],
  [end,9,'unrelated'],[end,1,1298.062],[end,2,'modifier_add']]){
  const saved=event[index];
  event[index]=value;
  assert.equal(read(),r[1]);
  event[index]=saved;
 }
 d.events=[start,end,start,end];
 assert.throws(read,/ambiguous charge/);
 d.events=[start,end];
 d.id='9166249949';
 assert.throws(read,/charge count/);
}
module.exports={chargeClocks,testChargeClocks};
