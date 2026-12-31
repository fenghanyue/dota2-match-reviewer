'use strict';
module.exports=function audit(
 {ids,fs,path,load,hero,assert,wave,rp,horn,skewer,dash,gather,instantSerials,pull,impact,waves,marks,examples,air,stun},
 dir,matches=ids){
 const total={waves:0,ground:0,unit:0,flights:0,returns:0,wide:0,skewers:0,shards:0,tosses:0,
  upgraded:0,rp:0,rings:0,extended:0,multi:0,empty:0,counts:[0,0,0,0,0,0],speeds:{},
  widths:{},radii:{},repeatPulls:0,overlapTrails:0,links:{},zero:{},moves:{},checks:0};
 const add=(bag,key)=>bag[key]=(bag[key]||0)+1;
 for(const id of matches){
  const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle;
  const model=load(d),{at,slot,index}=model,actor=slot(hero);
  assert.ok(actor>=0);
  const events=new Set(),sample=(...times)=>times.forEach(t=>{if(t>0)events.add(t-1);events.add(t)});
  const own=(i,k)=>b.casts[i]?.[2]===actor&&!(b.casts[i][10]&33)&&b.names[b.casts[i][1]]===k;
  const linked=new Map(),controlled=new Map(),wavePulls=new Map(),returning=new Set();
  for(const l of b.links){
   const key=b.names[l[8]],kind=b.names[l[2]];
   if(l[3]!==actor||![wave,rp,horn,skewer].includes(key))continue;
   const c=b.casts[l[13]];
   assert.ok(own(l[13],key)&&l[7]===c[5]&&l[11]===c[6]&&l[0]>=c[0],id+' '+l);
   assert.ok(l[5]>0&&l[6]>0&&l[1]>=0);
   assert.ok(kind===dash?l[1]===actor:d.teams[l[1]]!==d.teams[actor]);
   assert.ok(!linked.has(l[5]));linked.set(l[5],l);
   add(total.links,kind);sample(l[0]);if(l[9]>=0)sample(l[9]);
   if(l[0]===l[9])add(total.zero,kind);
   if(kind===gather){
    if(!controlled.has(l[13]))controlled.set(l[13],new Set());
    controlled.get(l[13]).add(l[1]);
   }
  }
  for(const serial of instantSerials[id]||[]){
   const l=linked.get(serial);
   assert.ok(l&&[pull,impact].includes(b.names[l[2]])&&l[9]===l[0],id+' same-frame release '+serial);
   assert.ok(!b.moves.some(m=>m[11]===serial));
  }
  for(const m of b.moves)if(own(m[2],rp)&&m[11]===0){
   assert.equal(m[0],m[1]);assert.notEqual(d.teams[actor],d.teams[m[3]]);
   if(!controlled.has(m[2]))controlled.set(m[2],new Set());
   controlled.get(m[2]).add(m[3]);
  }
  for(const [i,c] of b.casts.entries()){
   if(own(i,wave)){
    total.waves++;if(c[11]===6)total.unit++;else if(c[11]===5)total.ground++;
    const rows=b.flights.filter(f=>f[6]===i&&f[2]===c[1]).sort((a,b)=>a[0]-b[0]);
    assert.ok(rows.length===1||rows.length===2,id+' '+i);
    if(rows.length===2){
     returning.add(i);
     total.returns++;
     const [out,back]=rows,speed=Math.hypot(out[12],out[13]);
     assert.notEqual(out[9],back[9]);
     assert.equal(out[1],back[0]);
     assert.ok(Math.hypot(out[10]+out[12]*out[16]/speed-back[10],
      out[11]+out[13]*out[16]/speed-back[11])<.01);
     // At 71:37 Magnus blinks past the turnaround. The second leg
     // points to his new position, 54 degrees from the outbound vector.
     const dot=out[12]*back[12]+out[13]*back[13];
     if(id==='9169282064'&&back[0]===4297667){
      const blink=b.moves.find(m=>m[3]===actor&&m[0]===4297134&&b.names[b.casts[m[2]][1]]==='item_arcane_blink');
      assert.deepEqual(blink.slice(4,8),[21014,21202,22347,21218]);
      const [x,y]=index.hero(actor,back[0],'all');
      assert.deepEqual([x,y],blink.slice(6,8));
      const dx=x-back[10],dy=y-back[11],v=Math.hypot(back[12],back[13]);
      assert.ok((dx*back[12]+dy*back[13])/(Math.hypot(dx,dy)*v)>.99999);
      assert.equal(Math.round(Math.acos(dot/(speed*v))*180/Math.PI),54);
     }else assert.ok(dot<0);
    }
    for(const [n,f] of rows.entries()){
     assert.ok(f[18]===f[19]&&[200,240,260].includes(f[18]),id+' '+f);
     add(total.widths,f[18]);
     total.flights++;if(f[18]>200)total.wide++;
     add(total.speeds,Math.round(Math.hypot(f[12],f[13])));
     const t=Math.floor((f[0]+f[1])/2),s=at(t/1000),mark=waves(s).find(x=>x.cast===i&&x.handle===f[9]);
     assert.ok(mark&&mark.cone&&mark.cone[3]===f[18]&&mark.returning===!!n,id+' '+t);
     const dx=mark.head[0]-f[10],dy=mark.head[1]-f[11];
     assert.ok(Math.abs(dx*f[13]-dy*f[12])<.01&&dx*f[12]+dy*f[13]>0);
     assert.ok(!s.casts.some(m=>m.cast===i));
     sample(f[0],f[1]);
    }
   }
   if(own(i,skewer)){total.skewers++;if(c[10]&4)total.shards++;sample(c[0])}
   if(own(i,horn)){total.tosses++;if(c[10]&2)total.upgraded++;sample(c[0])}
   if(own(i,rp)){
    total.rp++;sample(c[0],c[0]+600);
    const zones=b.regions.filter(z=>z[2]===i);
    assert.equal(zones.length,1,id+' '+i);
    const z=zones[0],n=controlled.get(i)?.size||0;
    total.rings++;total.counts[n]++;if(z[6]>430)total.extended++;if(n>=2)total.multi++;if(!n)total.empty++;
    assert.ok((z[9]&2063)===2063&&[430,470,490].includes(z[6]),id+' '+z);
    add(total.radii,z[6]);
    const ring=marks(at(c[0]/1000),'ring').find(m=>m.cast===i);
    assert.equal(ring.radius,z[6]);assert.equal(ring.count,n,id+' '+c[0]);
    assert.deepEqual(Array.from(ring.point).map(Math.round),c.slice(13,15));
   }
  }
  for(const m of b.moves){
   if(![wave,rp,horn,skewer].some(k=>own(m[2],k)))continue;
   if(own(m[2],rp)&&m[11]===0){add(total.moves,gather);continue}
   const l=linked.get(m[11]);
   assert.ok(l&&m[2]===l[13]&&m[3]===l[1]&&m[9]===l[6]&&m[0]===l[0],id+' '+m+' '+l);
   const kind=b.names[l[2]];
   assert.ok(kind===gather?m[1]===m[0]:m[1]>m[0]&&m[1]<=l[9],id+' '+m+' '+l);
   if(kind===pull){
    const token=m[2]+'/'+m[3];
    if(!wavePulls.has(token))wavePulls.set(token,[]);
    wavePulls.get(token).push(m);
   }
   add(total.moves,kind);sample(m[0],m[1]);
  }
  // A returning wave can tug the same hero twice. The first trail may
  // still be fading as the second tug starts. Only one badge can be live.
  for(const rows of wavePulls.values())if(rows.length>1){
   const [a,b]=rows.sort((x,y)=>x[0]-y[0]);
   assert.ok(rows.length===2&&returning.has(a[2])&&a[11]!==b[11]&&a[1]<=b[0]);
   total.repeatPulls++;
   if(a[1]+360>b[0]){
    const pair=marks(at(b[0]/1000),'pull').filter(v=>v.cast===b[2]&&v.target===b[3]);
    assert.deepEqual(pair.map(v=>[v.from,v.ended]).sort((x,y)=>x[0]-y[0]),[[a[0],true],[b[0],false]]);
    assert.deepEqual(Array.from(pair.find(v=>v.ended).dest),a.slice(6,8));
    total.overlapTrails++;
   }
  }
  examples(id,d,model);
  for(const t of events)for(const side of ['all','rad','dire']){
   const s=at(t/1000,side),seen=new Set(),activePulls=new Set();
   assert.ok(!s.moves.some(m=>[wave,rp,horn,skewer].some(k=>own(m.cast,k))));
   assert.ok(!s.areas.some(m=>own(m.cast,rp)));
   if(side!=='all'&&d.teams[actor]!== (side==='rad'?2:3))assert.equal(waves(s).length,0);
   for(const m of s.magnus){
    assert.ok(own(m.cast,m.key));
    if(m.kind==='ring'){
     assert.ok(m.count<=(controlled.get(m.cast)?.size||0));
     assert.equal(m.partial,side!=='all');
     continue;
    }
    const token=[m.kind,m.cast,m.target,m.kind==='pull'?m.from:''].join('/');
    assert.ok(!seen.has(token),id+' '+t+' '+token);seen.add(token);
    if(m.kind==='pull'){
     const key=m.cast+'/'+m.target;
     const move=wavePulls.get(key)?.find(v=>v[0]===m.from);
     if(move)assert.equal(m.ended,t>=move[1]);
     if(!m.ended){assert.ok(!activePulls.has(key));activePulls.add(key)}
    }
    const pos=index.hero(m.target,t,side);
    assert.ok(pos,id+' '+t+' '+side+' '+token);
    if(m.trail&&!m.ended)assert.deepEqual(Array.from(m.dest),Array.from(pos));
   }
   total.checks++;
  }
 }
 if(matches===ids)assert.deepEqual([total.waves,total.unit,total.ground,total.flights,total.returns,
  total.skewers,total.shards,total.tosses,total.upgraded,total.rp,total.rings],
  [676,371,305,683,7,306,37,20,20,99,99]);
 if(matches===ids){
  assert.deepEqual(total.speeds,{1400:7,1440:657,1448:14,1500:5});
  assert.deepEqual(total.widths,{200:664,240:19});
  assert.deepEqual(total.radii,{430:94,470:5});
  assert.deepEqual([total.wide,total.extended],[19,5]);
  assert.deepEqual([total.multi,total.empty],[34,3]);
  assert.deepEqual(total.counts,[3,62,25,7,2,0]);
  assert.deepEqual([pull,dash,impact,air,stun,gather].map(k=>total.links[k]),[392,304,218,16,16,140]);
 }
 return total;
};
