'use strict';
module.exports=function audit(
 {ids,fs,path,assert,load,beam,orbit,eclipse,glaive,zones,night,hits,stun,point,acceptance},
 dir,matches=ids){
 const totals={active:0,orbits:0,eclipses:0,flights:0,orbitZones:0,ordinary:0,ground:0,self:0,ally:0,
  unit:0,instant:0,orbitHits:0,beamHits:0,eclipseHits:0,stuns:0,unpaired:0,short:0,checks:0};
 for(const id of matches){
  const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle,j=d.heroNames.indexOf('luna');
  assert.equal(b.diagnostics.lunaEvidence,1);
  const model=load(d),{at,index}=model,types=new Map(),moments=new Set();
  const mark=(...ts)=>{for(const t of ts)if(t>0){moments.add(t-1);moments.add(t)}};
  for(const [i,c] of b.casts.entries()){
   if(c[2]!==j||c[10]&(1|32))continue;
   const key=b.names[c[1]];
   if(key===beam)totals.active++;else if(key===orbit)totals.orbits++;else if(key===eclipse)totals.eclipses++;else continue;
   types.set(i,key);mark(c[0]);
  }
  for(const f of b.flights)if(b.names[f[2]]===glaive)totals.flights++;
  const intervals=new Map();
  for(const z of b.regions){
   const key=types.get(z[2]),c=b.casts[z[2]];
   if(!key)continue;
   const info=id+' '+key+' '+z[0];
   assert.ok(!intervals.has(z[2]),info+' duplicate');
   intervals.set(z[2],z);
   assert.ok(z[0]===c[0]&&z[1]>z[0]&&z[15]>0&&(z[9]&7)===7,info);
   mark(z[0],z[1],Math.floor((z[0]+z[1])/2));
   if(key===orbit){
    totals.orbitZones++;
    assert.equal(z[6],200);assert.equal(z[3],c[5]);
    assert.equal(z[7],4000+1000*c[9],info);
    assert.ok(z[12].length>=4&&z[12].length%4===0,info);
    let previous=0;
    for(let i=0;i<z[12].length;i+=4){
     const t=z[12][i],outer=z[12][i+3];
     assert.ok(t>=z[0]&&t<z[1]&&outer>previous&&outer<=452,info+' '+outer);
     previous=outer;
    }
    if(previous<452)totals.short++;
   }else{
    assert.equal(key,eclipse);assert.equal(z[6],675);
    if(!(c[10]&2)){totals.ordinary++;assert.ok(z[9]&32);assert.equal(z[3],c[5]);}
    else if(!(z[9]&32))totals.ground++;
    else if(z[3]===c[5])totals.self++;
    else if(c[3]>=0)totals.ally++;
    else totals.unit++;
   }
   assert.equal(zones(at(z[1]/1000)).some(m=>m.cast===z[2]),false,info+' not removed');
  }
  for(const h of b.hits){
   if(h[2]!==j||h[3]<0||!(h[9]>0)||h[12]&(32|128))continue;
   if(b.names[h[1]]===orbit)totals.orbitHits++;
   if(b.names[h[1]]!==beam)continue;
   const ambiguous=h[13]===-1&&h[12]&(1<<27);
   const k=ambiguous?eclipse:types.get(h[13]);
   if(!k){totals.unpaired++;continue}
   if(k===beam){
    assert.equal(b.casts[h[13]][0],h[0]);totals.beamHits++;
   }else{
    assert.equal(k,eclipse);totals.eclipseHits++;
    const z=intervals.get(h[13]);
    if(ambiguous)assert.ok([...intervals.values()].filter(r=>types.get(r[2])===eclipse&&r[0]<=h[0]&&h[0]<r[1]).length>1);
    else if(z)assert.ok(z[0]<=h[0]&&h[0]<z[1],id+' late impact '+h[0]);
    else{
     const events=d.events.filter(e=>e[0]===h[7]&&e[5]===night&&e[3]==='luna');
     assert.ok(events.some(e=>e[2]==='modifier_add')&&events.some(e=>e[2]==='modifier_remove'));
     assert.equal(b.casts[h[13]][0],h[0]);totals.instant++;
    }
   }
   const flashes=hits(at(h[0]/1000),k).filter(m=>m.at===h[0]&&m.target===h[3]&&m.cast===h[13]);
   const expected=ambiguous?b.hits.filter(r=>r[0]===h[0]&&r[1]===h[1]&&r[2]===j&&r[3]===h[3]&&
    r[13]===-1&&r[12]&(1<<27)).map(r=>r[9]):[h[9]];
   assert.deepEqual(Array.from(flashes,m=>m.amount).sort(),expected.sort(),id+' '+k+' '+h[0]+' '+d.heroNames[h[3]]);
   mark(h[0],h[0]+260);
  }
  for(const l of b.links)if(l[3]===j&&b.names[l[8]]===beam&&b.names[l[2]]===stun){
   assert.ok(l[5]>0&&l[9]>=l[0]&&l[10]>0&&l[12]!==undefined,id+' '+l);
   totals.stuns++;mark(l[0],l[9]);
  }
  for(const t of moments)for(const side of ['all','rad','dire']){
   const s=at(t/1000,side),team=side==='rad'?2:3;
   totals.checks++;
   assert.ok(!s.hits.some(h=>h.actor===j&&[beam,eclipse,orbit].includes(h.key)&&!h.luna));
   assert.ok(!s.areas.some(z=>z.actor===j&&[orbit,eclipse].includes(z.key)&&!z.luna));
   assert.ok(!s.hits.some(h=>h.actor===j&&h.key===orbit));
   for(const z of zones(s)){
    const row=intervals.get(z.cast);
    assert.ok(row&&row[0]<=t&&t<row[1]);
    if(z.target!=null&&z.target>=0){
     assert.deepEqual(point(z),Array.from(index.hero(z.target,t,side)));
    }else assert.ok(side==='all'||d.teams[j]===team,id+' hidden center '+t);
    assert.equal(z.remaining,Math.max(0,row[0]+row[7]-t));
   }
   for(const h of hits(s)){
    assert.ok(h.at<=t&&t<h.at+260&&h.target>=0);
    if(side!=='all'&&index.alive(h.target,t))assert.ok(index.hero(h.target,t,side),id+' hidden beam '+t);
   }
  }
  acceptance(id,model,d.events);
  console.log(id,'ok');
 }
 console.log(totals);return totals;
};
