'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const VOID='night_stalker_void',FEAR='night_stalker_crippling_fear',DARK='night_stalker_darkness';
const keys={aura:'modifier_'+FEAR+'_aura',silence:'modifier_'+FEAR,dark:'modifier_'+DARK};
const dir=process.argv[2];
const ids=process.argv.length>3?process.argv.slice(3):['9165679734','9166399977','9169591966'];
const near=(a,b,tolerance=105)=>Math.abs(a-b)<=tolerance;

function audit(id){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'),'utf8')),b=d.battle;
 const me=d.heroNames.indexOf('night_stalker');
 assert.ok(me>=0,id+' actual Night Stalker');
 assert.equal(b.diagnostics.nightStalkerEvidence,1);
 const cast=k=>b.casts.filter(c=>c[2]===me&&b.names[c[1]]===k);
 const rows=k=>b.regions.filter(r=>b.casts[r[2]]?.[2]===me&&b.names[b.casts[r[2]][1]]===k);
 const hits=(k,t)=>b.hits.filter(h=>h[2]===me&&b.names[h[1]]===k&&near(h[0],t,60));
 const states=(k,ability)=>b.links.filter(l=>l[3]===me&&b.names[l[2]]===k&&b.names[l[8]]===ability);
 const aura=states(keys.aura,FEAR),silence=states(keys.silence,FEAR),dark=states(keys.dark,DARK),stuns=states('modifier_stunned',VOID);
 const fear=rows(FEAR),voids=rows(VOID),vs=cast(VOID).filter(c=>c[10]&4);
 assert.ok(aura.length&&fear.length&&dark.length);
 assert.deepEqual(new Set(fear.map(r=>r[15])).size,fear.length,'one follower per aura serial');
 for(const r of fear){
   assert.ok(r[9]&8);assert.ok(r[6]>=350&&r[6]<=1600&&r[1]>r[0]);
   const own=aura.find(s=>s[5]===r[15]);
   assert.ok(own&&own[0]===r[0]&&own[9]===r[1]&&own[6]===r[3],'lifetime taken from actual aura, never from victim silence');
   assert.equal(r[11].length%4,0);
   for(let j=4;j<r[11].length;j+=4) assert.ok(r[11][j]>r[11][j-4],'monotonic position samples');
 }
 assert.equal(new Set(voids.map(r=>r[2])).size,voids.length,'at most one Shard area per cast');
 for(const r of voids){
   const c=b.casts[r[2]];
   assert.ok(c[10]&4,'Shard present on this exact cast');
   assert.equal(r[3],c[7],'main target, never a collateral hit');
   assert.ok(r[4]>0&&r[5]>0&&near(r[0],c[0]));
   assert.equal(r[0],r[1]);
   assert.equal(r[6],400);
   assert.ok(r[9]&2048);
 }
 for(const l of [...aura,...silence,...dark,...stuns]){
   assert.ok(l[6]>0&&l[7]>0&&l[11]>0&&l[9]>l[0]&&l[12]>=0&&l[12]<=15);
 }
 if(id==='9165679734'){
   const normal=cast(VOID).find(c=>near(c[0],56300));
   assert.ok(normal&&!(normal[10]&4)&&hits(VOID,56300).some(r=>d.heroNames[r[3]]==='lion'));
   assert.ok(!voids.some(r=>r[2]===b.casts.indexOf(normal)));
   const f=fear.find(r=>near(r[0],231567));
   assert.ok(f&&near(f[1],234567)&&f[6]===350);
   assert.ok(f[11].length&&silence.some(l=>near(l[0],231567)&&near(l[9],235067)),
      'caster circle has moved; target can stay silenced after the aura vanishes');
   assert.ok(dark.some(l=>near(l[0],688633)&&near(l[9],718633)));
   const night=fear.find(r=>near(r[0],1555800));
   const visits=silence.filter(l=>d.heroNames[l[1]]==='void_spirit'&&l[0]>=night[0]&&l[0]<night[1]);
   assert.ok(visits.some(a=>visits.some(b=>a[9]<b[0]&&b[0]-a[9]<500)),
       'Void Spirit leaves the aura, loses silence, then independently re-enters');
   assert.ok(cast('night_stalker_midnight_feast').some(c=>near(c[0],332533)));
 }
 if(id==='9166399977'){
   for(const [ms,primary,other] of [[1309467,'rubick','marci'],[1504400,'sand_king','void_spirit']]){
     const r=voids.find(r=>near(r[0],ms));
     assert.ok(r,'observed Shard Void @ '+ms);
     const c=b.casts[r[2]],h=hits(VOID,ms);
     assert.ok([primary,other].includes(d.heroNames[c[3]]));
     if(primary==='rubick') assert.equal(d.heroNames[c[3]],primary,'killed Rubick remains true primary');
     assert.ok([primary,other].every(hero=>h.some(hit=>d.heroNames[hit[3]]===hero)));
     const main=h.find(v=>v[8]===r[3]);
     assert.ok(main&&Math.hypot(main[5]-r[4],main[6]-r[5])<=70,'particle binds actual centre, not caster');
   }
   const truncated=dark.find(l=>near(l[0],1490967));
   assert.ok(truncated&&near(truncated[9],1516067),'death terminates Dark Ascension before cap');
   const marci=d.heroNames.indexOf('marci');
   assert.ok(silence.some(r=>r[1]===marci&&near(r[0],2150600)&&near(r[9],2156000)),
     'immune target still has an underlying Fear modifier');
   assert.ok(b.links.some(r=>r[1]===marci&&b.names[r[2]]==='modifier_black_king_bar_immune'&&r[0]<=2150600&&r[9]>=2156000));
   assert.ok(b.casts.some(c=>c[2]===marci&&b.names[c[1]]==='marci_grapple'&&near(c[0],2152600)),
     'actual replay proves Marci can cast through Fear during debuff immunity');
 }
 console.log(JSON.stringify({id,casts:{void:cast(VOID).length,shard:vs.length,fear:cast(FEAR).length,dark:cast(DARK).length},verified:{void: voids.length,stuns:stuns.length,fear:fear.length,silence:silence.length,dark:dark.length,fearRadii:[...new Set(fear.map(r=>r[6]))]}}));
}
assert.ok(dir,'pass the directory containing fresh raw DEM exports');
ids.forEach(audit);
