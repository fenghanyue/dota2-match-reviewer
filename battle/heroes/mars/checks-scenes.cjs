'use strict';
module.exports=function scenes(
 {modes,doubles,assert,targets,cues,shots,snap,spear,one,pin,arena,rebuke,burn,rings},
 d,model){
 const {at,slot,index}=model;
 for(const mode of ['default','all']){
  modes(model,mode);
  for(const [t,...names] of doubles[d.id]||[]){
   const expected=names.map(slot).sort(),both=at(t/1000),before=at((t-1)/1000);
   assert.deepEqual(targets(both,'pin'),expected);
   assert.equal(cues(both,'impact').length,1);
   assert.equal(shots(both).length,0);
   assert.equal(shots(before).length,1);
   assert.deepEqual(targets(before,'carry'),expected);
   const replay=snap(both);at(t/1000+2);at(t/1000-.4);
   assert.equal(snap(at(t/1000)),replay);
   index.p.overrides['skill:'+spear]=false;
   assert(!one(at(t/1000),'pin'));assert(!shots(at((t-1)/1000)).length);
   delete index.p.overrides['skill:'+spear];
  }
  if(+d.id===9166189874){
   // This same target was Shackled to a tree before the spear arrived.
   // Check the independent anchor in the replay without labelling terrain.
   const victim=slot('enchantress'),landed=at(464.867);
   assert.deepEqual(targets(at(464.755),'carry'),[victim]);
   assert.deepEqual(targets(landed,'pin'),[victim]);
   const tree=d.battle.windTargets.find(r=>r[3]===0&&r[5]===victim&&r[0]<=464867&&464867<r[1]);
   const stun=d.battle.links.find(r=>r[0]===464867&&r[1]===victim&&d.battle.names[r[2]]===pin);
   assert(tree&&stun&&tree[4]===stun[6]);
   const [x,y]=one(landed,'impact').point,point=tree[10];
   assert(Math.abs(Math.hypot(point[4]-x,point[5]-y)-49.9)<.1);
   assert(!one(at(465.767),'pin'));
   const sk=slot('sand_king'),alch=slot('alchemist');
   assert.deepEqual(targets(at(3106),'carry'),[sk]);
   assert.deepEqual(targets(at(3106.067),'carry'),[sk,alch].sort());
   assert.deepEqual(targets(at(3106.4),'contact',arena),[sk,alch].sort());
   assert.deepEqual(targets(at(3106.6),'pin'),[alch]);
   assert(!one(at(3106.7),'contact',spear));
   assert(!one(at(3107.067),'pin'));assert(one(at(3107.067),'fan'));
   assert(targets(at(3107.067),'contact',rebuke).includes(alch));
  }
  if(+d.id===9165559999){
   const axe=slot('axe'),lich=slot('lich'),three=['morphling','lich','venomancer'].map(slot).sort();
   assert.deepEqual(targets(at(228.7),'contact',spear),[slot('morphling')]);
   assert.deepEqual(targets(at(854.367),'push',rebuke),three);
   assert.deepEqual(targets(at(854.667),'push',rebuke),three);
   assert(cues(at(854.667),'push').every(m=>m.ended));
   assert.equal(one(at(854.367),'fan').radius,550);
   assert.equal(shots(at(1241.967)).length,1);
   assert.deepEqual(targets(at(1242.3),'pin'),[axe]);
   assert.deepEqual(targets(at(1242.333),'contact',arena),[axe]);
   assert(!one(at(1242.333),'push',arena));
   assert(!one(at(1242.933),'pin'));assert(one(at(1242.933),'fan'));
   assert(targets(at(1242.933),'contact',rebuke).includes(axe));
   assert.deepEqual(targets(at(1895.533),'carry'),[lich]);
   for(const t of [1896.634,1898.634]){
    const s=at(t);
    assert(!s.mars.some(m=>m.key===spear)&&!shots(s).length);
    assert(!s.hits.some(m=>m.key===spear)&&!s.badges.get(lich)?.some(m=>m.key===burn));
   }
   assert(targets(at(1898.634),'push',arena).includes(lich));
   assert(targets(at(1898.634),'contact',arena).includes(lich));
   assert.equal(cues(at(2145.2),'shield').length,1);assert(!one(at(2149.833),'shield'));
   assert.deepEqual(targets(at(2303.561),'carry'),[axe]);
   const nearTower=at(2303.701),[x,y]=one(nearTower,'impact').point;
   assert.deepEqual(targets(nearTower,'pin'),[axe]);
   assert(Math.abs(Math.hypot(17216-x,17232-y)-127.55)<.1);
   // A second spear can genuinely hit a hero still on the first trail.
   assert.deepEqual(targets(at(2315.167),'contact',spear),[lich]);
   assert.deepEqual(targets(at(2315.167),'carry'),[lich]);
   assert(!one(at(2315.467),'contact',spear));
   assert.equal(rings(at(2466.467))[0].remaining,6600);
   assert.equal(rings(at(2473.066))[0].remaining,1);assert.equal(rings(at(2473.067)).length,0);
  }
  if(+d.id===9166189909){
   // A one-packet offset in the destruction clock used to leave either
   // an extra frame of dragging or a gap before the stun.
   for(const [ms,kind,...names] of [[45733,'release','void_spirit'],[505733,'pin','hoodwink'],
    [573567,'pin','void_spirit'],[2019500,'release','abaddon','void_spirit']]){
    const before=at((ms-1)/1000),after=at(ms/1000),victims=names.map(slot).sort();
    assert.equal(shots(before).length,1);
    assert.deepEqual(targets(before,'carry'),victims);
    assert.deepEqual(targets(before,'drag'),victims);
    assert(!shots(after).length&&!one(after,'carry')&&!one(after,'drag'));
    assert.deepEqual(targets(after,kind),victims);
    assert.equal(cues(after,'impact').length,kind==='pin'?1:0);
   }
   assert(!one(at(505.767),'pin')); // kill precedes entity removal
   assert.equal(rings(at(2849.5))[0].remaining,4467); // replay ends during the Arena
  }
  if(+d.id===9168349947){
   const breaker=slot('spirit_breaker'),lastPush=cues(at(712.066),'push',arena).find(m=>m.target===breaker);
   assert(lastPush&&!lastPush.ended);
   assert.deepEqual(Array.from(lastPush.dest),[21512,10181]);
   assert(index.alive(breaker,712066)&&!index.alive(breaker,712067));
   // The wall push stops immediately. A different cast dealt the lethal
   // hit, so its spear contact remains at the measured point for 230 ms.
   for(const t of [712.067,712.296]){
    const only=Array.from(at(t).mars).filter(m=>m.target===breaker);
    assert.equal(only.length,1);
    assert.equal(only[0].key,spear);
    assert.equal(only[0].kind,'contact');
    assert.notEqual(only[0].cast,lastPush.cast);
    assert.deepEqual(Array.from(only[0].point),[21493,10211]);
   }
   assert(!at(712.297).mars.some(m=>m.target===breaker));
   assert.equal(cues(at(738.1),'shield').length,1);
   assert.equal(cues(at(738.166),'shield').length,1);
   assert(!one(at(738.167),'shield'));
   const enigma=slot('enigma'),during=at(712.2);
   assert.deepEqual(targets(at(712.132),'carry'),[enigma]);
   assert.equal(shots(during).length,1);
   assert(!one(during,'carry')&&!one(during,'pin'));
   assert.deepEqual(targets(during,'release'),[enigma]);
   assert.deepEqual(targets(during,'push',rebuke),[enigma]);
   assert.deepEqual(Array.from(one(during,'push',rebuke).origin),[21490,10306]);
   assert.deepEqual(one(during,'push',rebuke).origin,one(during,'release').dest);
   assert.deepEqual(targets(during,'push',spear),[slot('juggernaut')]);
   assert(!one(at(712.367),'release'));
   assert.deepEqual(targets(at(712.367),'pin'),[enigma]);
  }
  if(+d.id===9166799960){
   const s=at(2314.042);
   assert.deepEqual(targets(s,'carry'),['marci','undying'].map(slot).sort());
   assert.deepEqual(targets(s,'push',spear),[slot('lycan')]);
   assert.equal(shots(s).length,1);
   const short=one(at(2314.173),'push',spear);
   assert(short.ended&&short.target===slot('lycan'));
   assert.deepEqual(Array.from(short.dest),[20318,19496]);
   assert(!one(at(2314.415),'push',spear));
  }
  if(+d.id===9168079887){
   const j=slot('mars'),a=index.hero(j,1121200,'all'),b=index.hero(j,1121300,'all');
   const facing=one(at(1121.266),'shield').yaw;
   assert(Math.abs(facing*180/Math.PI-271.406)<.001);
   assert((b[0]-a[0])*Math.cos(facing)+(b[1]-a[1])*Math.sin(facing)<0);
  }
 }
};
