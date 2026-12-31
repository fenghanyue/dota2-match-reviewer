'use strict';
module.exports=function real(
 {ids,read,assert,skills,spear,active,pin,shield,impale,knock,rebuke,arena,load,burn,cues,shots,one,rings,wall,scenes},
 dir,old){
 const total={};
 for(const id of ids){
  const d=read(dir,id),b=d.battle,actor=d.heroNames.indexOf('mars'),key=i=>b.names[b.casts[i]?.[1]];
  assert.equal(b.diagnostics.marsEvidence,1);
  const castIds=new Set(b.casts.flatMap((c,i)=>c[2]===actor&&skills.includes(key(i))?[i]:[]));
  const regions=k=>b.regions.filter(r=>castIds.has(r[2])&&key(r[2])===k);
  const flights=b.flights.filter(r=>castIds.has(r[6])&&key(r[6])===spear);
  const links=b.links.filter(r=>r[3]===actor),ctrl=mod=>links.filter(r=>b.names[r[2]]===mod);
  const raises=ctrl(active),pins=ctrl(pin),moved=b.moves.filter(m=>castIds.has(m[2]));
  const counts={};
  const uses=k=>Array.from(castIds).filter(i=>key(i)===k);
  const hits=k=>b.hits.filter(h=>h[2]===actor&&b.names[h[1]]===k);
  const phases=(b.phases||[]).filter(r=>r[2]===actor&&b.names[r[3]]===shield);
  Object.assign(counts,{spears:uses(spear).length,shards:uses(spear).filter(i=>b.casts[i][10]&4).length,
   flights:flights.length,wide:flights.filter(f=>f[18]>125).length,contacts:hits(spear).filter(h=>h[13]>=0).length,
   unbound:hits(spear).filter(h=>h[13]===-1).length,impales:ctrl(impale).length,sidePush:ctrl(knock).filter(r=>key(r[13])===spear).length,
   pins:pins.length,pinnedShots:new Set(pins.map(l=>l[13])).size,impacts:regions(spear).length,
   rebukes:uses(rebuke).length,fans:regions(rebuke).length,largerFans:regions(rebuke).filter(z=>z[6]>475+25*b.casts[z[2]][9]).length,
   pushes:moved.filter(m=>key(m[2])===rebuke).length,toggles:uses(shield).length,raises:raises.length,phases:phases.length,
   arenas:uses(arena).length,scepter:uses(arena).filter(i=>b.casts[i][10]&2).length,
   largerRings:regions(arena).filter(z=>z[6]>550).length,walls:hits(arena).filter(h=>h[13]>=0).length,
   wallPoints:regions(arena).reduce((n,r)=>n+r[12].length/4,0),wallPush:moved.filter(m=>key(m[2])===arena).length});
  console.log(id,JSON.stringify(counts));
  for(const [k,n] of Object.entries(counts))total[k]=(total[k]||0)+n;
  for(const [k,rows] of [[spear,flights],[rebuke,regions(rebuke)],[arena,regions(arena)]]){
   assert.equal(rows.length,uses(k).length);
   assert.equal(new Set(rows.map(r=>r[k===spear?6:2])).size,uses(k).length);
  }
  const model=load(d),{at,index}=model,scene=(t,side)=>at(t/1000,side);
  const own=d.teams[actor]===2?'rad':'dire',other=own==='rad'?'dire':'rad';
  const changes=d.events.filter(e=>e[3]==='mars'&&(e[5]===pin||e[5]===burn));
  const ms=e=>Math.round(e[1]*1000);
  for(const k of [spear,rebuke,arena])for(const h of hits(k)){
   if(!castIds.has(h[13])||h[9]<=0||h[3]<0)continue;
   const contact=cues(scene(h[0]),'contact',k).filter(m=>m.cast===h[13]&&m.target===h[3]&&m.phase===0);
   assert.equal(contact.length,1,id+' '+k+' contact '+h[0]+' '+h[3]);
   assert.deepEqual(Array.from(contact[0].point),h.slice(5,7));
   if(!index.alive(h[3],h[0])){
    assert(!scene(h[0]).mars.some(m=>m.target===h[3]&&m.kind!=='contact'));
    assert(!cues(scene(h[0]+230),'contact',k).some(m=>m.cast===h[13]&&m.target===h[3]));
   }
  }
  for(const r of pins){
   const changesToHero=changes.filter(e=>e[4]===d.heroNames[r[1]]&&e[5]===pin);
   assert(changesToHero.some(e=>e[2]==='modifier_add'&&ms(e)===r[0]));
   const removed=changesToHero.find(e=>e[2]==='modifier_remove'&&ms(e)>=r[0]);
   assert(removed&&ms(removed)<=r[9]);
   assert(!cues(scene(ms(removed)),'pin').some(m=>m.cast===r[13]&&m.target===r[1]));
  }
  // A burst landing during a previous burn needs independent evidence.
  // Keep every ambiguous hit in the log without inventing a new missile.
  const burns=[];
  for(const e of changes)if(e[5]===burn){
   if(e[2]==='modifier_add')burns.push({hero:e[4],start:ms(e),end:Infinity});
   if(e[2]==='modifier_remove'){
    const prior=burns.findLast(r=>r.hero===e[4]&&!Number.isFinite(r.end));
    if(prior)prior.end=ms(e);
   }
  }
  for(const h of hits(spear))if(h[13]<0){
   assert(burns.some(r=>r.hero===d.heroNames[h[3]]&&r.start<=h[0]&&h[0]<=r.end));
  }
  for(const f of flights){
   const c=b.casts[f[6]];
   assert.equal(f[7],c[5]);assert.equal(f[0],c[0]);assert.equal(f[5],2);
   assert(Math.abs(Math.hypot(f[12],f[13])-1400)<1);
   assert.equal(f[16],800+100*c[9]);assert([125,185].includes(f[18])&&f[18]===f[19]);
   assert(ctrl(impale).filter(l=>l[13]===f[6]).length<=(c[10]&4?2:1));
   const landed=pins.filter(l=>l[13]===f[6]),tip=regions(spear).find(z=>z[2]===f[6]);
   if(landed.length){
    assert.equal(f[1],Math.min(...landed.map(l=>l[0])));
    assert(tip&&tip[0]===f[1]&&tip[3]===f[9]);
   }else if(tip){
    // A particle from an illusion must not pin its owner.
    assert(!scene(tip[0]).mars.some(m=>m.cast===f[6]&&['pin','impact'].includes(m.kind)));
   }
   const t=Math.floor((f[0]+f[1])/2);
   if(f[0]===f[1])continue;
   assert.equal(shots(scene(t)).length,1);assert.equal(shots(scene(t,own)).length,1);
   assert.equal(shots(scene(t,other)).length,0);
   assert(!shots(scene(f[1])).some(s=>s.cast===f[6]));
  }
  for(const z of regions(rebuke)){
   assert.equal(z[13],4);
   assert(Math.abs(Math.hypot(z[16]-z[4],z[17]-z[5])-z[6])<1);
   assert([0,60].includes(z[6]-475-25*b.casts[z[2]][9]));
   const m=one(scene(z[0]),'fan');
   assert(m&&m.radius===z[6]&&m.axis[0]===z[16]&&m.axis[1]===z[17]);
   assert(!scene(z[0]).casts.some(c=>c.key===rebuke&&c.actor===actor));
  }
  for(const z of regions(arena)){
   assert(z[10]>z[0]&&z[10]<z[1]);assert([550,610].includes(z[6]));
   const ring=t=>rings(scene(t)).find(m=>m.cast===z[2]);
   assert(ring(z[10]-1)?.warning);assert.equal(ring(z[10])?.warning,false);
   assert.equal(ring(z[10]).radius,z[6]);
   assert(!ring(z[1]));
   for(let i=0;i<z[12].length;i+=4){
    const [time,x,y,slot]=z[12].slice(i,i+4);
    const s=scene(time),r=rings(s).find(m=>m.cast===z[2]);
    assert(r&&r.radius===z[6]&&r.point[0]===z[4]&&r.point[1]===z[5]);
    const flash=cues(s,'contact',arena).filter(m=>m.target===slot&&m.cast===z[2]&&m.phase===0);
    assert.equal(flash.length,1,id+' wall '+time+' '+slot);
    assert.deepEqual(Array.from(flash[0].wall),[x,y]);
    assert(Math.abs(Math.hypot(x-z[4],y-z[5])-z[6])<2);
    assert(hits(arena).some(h=>h[0]===time&&h[3]===slot&&h[13]===z[2])||
     ctrl(wall).some(l=>l[0]===time&&l[1]===slot&&l[13]===z[2]));
   }
  }
  for(const q of phases){
   assert(raises.some(r=>r[5]===q[11]&&r[6]===q[4]&&r[0]<=q[0]&&r[9]>=q[1]));
   assert.equal(cues(scene(q[0]),'shield').length,1);
   assert.equal(one(scene(q[0]),'shield').yaw,q[12]/180000*Math.PI);
  }
  for(const r of raises){
   const log=d.events.filter(e=>e[3]==='mars'&&e[4]==='mars'&&e[5]===active);
   assert(log.some(e=>e[2]==='modifier_add'&&ms(e)===r[0]));
   assert(log.some(e=>e[2]==='modifier_remove'&&ms(e)===r[9]));
   assert(one(scene(r[9]-1),'shield'));
   assert(!one(scene(r[9]),'shield'));
   assert(!scene(r[0]).toggles.some(m=>m.actor===actor&&m.key===shield));
  }
  for(const r of [...pins,...ctrl(impale),...ctrl(knock),...ctrl(wall)]){
   const c=b.casts[r[13]];
   assert(c&&c[5]===r[7]&&c[6]===r[11]&&c[1]===r[8]&&r[9]>=r[0]);
   for(const side of ['rad','dire']){
    for(const t of [r[0],r[9]]){
     if(!index.hero(r[1],t,side))for(const m of scene(t,side).mars.filter(m=>m.target===r[1])){
      // A lethal contact may leave a short static flash at a known
      // impact point. No portrait, movement, passenger or pin persists.
      assert.equal(m.kind,'contact');
      const mask=side==='rad'?5:10;
      assert(!index.alive(r[1],t)&&hits(m.key).some(h=>h[13]===m.cast&&h[3]===r[1]&&
       (h[4]&mask)===mask&&h[0]<=t&&t<h[0]+230&&!index.alive(r[1],h[0])));
     }
    }
   }
  }
  for(const m of moved){
   const r=links.find(r=>r[5]===m[11]&&r[13]===m[2]&&r[6]===m[9]&&r[1]===m[3]);
   assert(r&&r[0]===m[0]&&r[9]>=m[1]);
   if(b.names[r[2]]===impale){
    const stop=pins.find(p=>p[1]===m[3]&&p[13]===m[2]);
    assert(m[1]<=flights.find(f=>f[6]===m[2])[1]);
    if(stop)assert(m[1]<=stop[0]);
   }
  }
  scenes(d,model);
  if(old){
   const cached=read(old,id);
   const damage=d=>d.battle.hits.filter(h=>h[2]===actor&&d.battle.names[h[1]]===spear).map(h=>[h[0],...h.slice(2,13)]);
   assert.deepEqual(damage(d),damage(cached));
   if (+id === 9165559999) require('./legacy-spears.cjs').check(d, cached);
   const previous=load(cached).at;
   assert.equal(shots(previous((flights[0][0]+flights[0][1])/2000)).length,1);
   assert(!one(previous(raises[0]?.[0]/1000||1),'shield'));
  }
 }
 console.log('Mars',JSON.stringify(total));
 assert.deepEqual(total,{
  spears:343,shards:148,flights:343,wide:10,contacts:222,unbound:1513,
  impales:193,sidePush:23,pins:108,pinnedShots:104,impacts:109,
  rebukes:417,fans:417,largerFans:9,pushes:165,toggles:160,raises:44,phases:44,
  arenas:77,scepter:3,largerRings:3,walls:238,wallPoints:254,wallPush:151
 });
};
