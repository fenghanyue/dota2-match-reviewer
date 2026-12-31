'use strict';
const assert=require('node:assert/strict');
const snare='broodmother_sticky_snare';
module.exports={
 samples:[
  [41,'9165539324',4688580,4732650,snare],
  [42,'9165539324',4760450,4768100,snare],
  [43,'9169239061',3528120,3544300,snare],
  [44,'9169239061',4672900,4706900,snare]
 ],
 check({key,id,d,index,at,b,start}){
  if(key===snare){
   const lines=(ms,view='all')=>at(ms/1000,view).areas.filter(a=>a.thread&&a.axis);
   for(const [i,c] of b.casts.entries()){
    const team=d.teams[c[2]]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
    const pair=b.regions.filter(r=>r[2]===i);
    assert.equal(pair.length,2);
    const main=pair.find(r=>r[9]&512),second=pair.find(r=>r[9]&256);
    const line=(ms,side)=>lines(ms,side).find(a=>a.cast===i);
    assert.ok(main&&second&&main[3]!==second[3]&&main[15]!==second[15]);
    assert.ok(pair.every(p=>p[19]>=0&&p[19]<1000));
    assert.ok(Math.hypot(main[16]-second[4],main[17]-second[5])<1);
    assert.equal(line(main[14]-1),undefined);
    assert.equal(line(main[14],team)?.warning,true);
    assert.equal(line(main[10]-1)?.warning,true);
    assert.equal(line(main[10])?.warning,false);
    assert.deepEqual([...line(main[10]).axis],main.slice(16,18));
    assert.equal(line(main[1]-1)?.warning,false);
    assert.equal(line(main[1]),undefined);
    for(const t of [main[14],main[10],main[1]-1])
     assert.equal(at(t/1000,enemy).areas.filter(z=>z.key===key).length,0);
    index.p.layers.areas=false;
    assert.equal(line(main[10]),undefined);
    index.p.layers.areas=true;
   }
   if(start===4688580){
    // The auxiliary endpoint retires four seconds before the real trap.
    assert.equal(lines(4703534).length,2);
    assert.equal(lines(4707533).length,2);
    assert.equal(lines(4707534).length,1);
   }
   if(start===4760450){
    const targets=ms=>[...at(ms/1000).badges.values()].filter(xs=>xs.some(s=>s.skill===key)).length;
    assert.equal(targets(4762499),0);
    assert.equal(targets(4762500),1);
    assert.equal(targets(4765067),2);
    index.p.overrides['skill:'+key]=false;
    assert.equal(lines(4765067).length,0);
    assert.equal(targets(4765067),2);
    index.p.overrides['skill:'+key]=true;
    assert.equal(targets(4765500),1);
    assert.equal(lines(4766534).length,0);
    assert.equal(targets(4766534),1);
    assert.equal(targets(4768067),0);
   }
  }else assert.fail('unhandled fixture '+id+' '+key+' '+start);
 }
};
