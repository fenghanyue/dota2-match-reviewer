// Verify Io's native recipient evidence and the existing tether scene across real replays.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const tether='wisp_tether',overcharge='wisp_overcharge';
const dir=process.argv[2],base=process.argv[3];
assert.ok(dir,'pass the directory containing the six Io exports');
const ids=['9168079887','9168299964','9168919860','9169789860','9169799865','9167749591'];
for(const id of ids){
 const d=JSON.parse(fs.readFileSync(path.join(dir,id+'.json'))),b=d.battle;
 const {at,index,slot,run}=load(d),actor=slot('wisp'),hasKey=c=>b.names[c?.[1]]===tether;
 const side=d.teams[actor]===2?'rad':'dire',enemy=side==='rad'?'dire':'rad';
 const rows=(b.connections??[]).filter(r=>hasKey(b.casts[r[2]])&&b.casts[r[2]][2]===actor);
 const exact=(t,v=side)=>at(t/1000,v).connections.filter(r=>r.key===tether&&r.actor===actor);
 const split=(r,t,v)=>exact(t,v).find(s=>s.cast===r[2]&&s.handle===r[3]);
 let boosts=0,positions=0;
 for(const r of rows){
  assert.ok(!split(r,r[1]),id+' no line at actual end');
  assert.ok(!split(r,r[0]-1),id+' no line before actual start');
  if(r[4]>=0){
   const mid=Math.floor((r[0]+r[1])/2),cue=split(r,mid,'all');
   if(cue)assert.deepEqual([...cue.dest],[...index.hero(r[4],mid,'all')],id+' exact live hero endpoint');
  }
 }
 for(const r of b.ioTethers??[]){
  assert.ok(rows.some(s=>s.slice(0,4).every((v,i)=>v===r[i])),id+' specific link interval');
  for(let i=0;i<r[5].length;i+=2){
   const from=r[5][i],end=r[5][i+1],sample=split(r,from,'all');
   if(sample)assert.equal(sample.overcharged,true,id+' recipient has actual boost');
   const after=split(r,end,'all');
   if(after&&r[5][i+2]!==end)assert.notEqual(after.overcharged,true,id+' ended boost');
   assert.ok(!split(r,from,enemy),id+' no opponent tether evidence');
   boosts++;
  }
  for(let i=0;i<r[6].length;i+=4){
   const t=r[6][i],cue=split(r,t,'all');
   if(cue&&cue.target<0)assert.ok(cue.dest.every(n=>n>0&&n<32768),id+' valid full handle location');
   positions++;
  }
 }
 if(id==='9168079887'){
  const plain=exact(34000,'all'), lit=exact(115000,'all'),fresh=exact(631400,'all');
  assert.ok(plain.length&&plain.every(c=>!c.overcharged),'opening ordinary tether');
  assert.ok(lit.some(c=>c.overcharged),'known overcharge recipient');
  assert.ok(fresh.some(c=>c.overcharged)&&!exact(631800,'all').length,'manual detach clears the boosted link');
  index.p.overrides['skill:'+overcharge]=false;
  assert.ok(exact(115000,'all').length&&exact(115000,'all').every(x=>!x.overcharged),'independent overcharge filter');
  delete index.p.overrides['skill:'+overcharge];
  index.p.overrides['skill:'+tether]=false;assert.ok(!exact(115000,'all').length);
  delete index.p.overrides['skill:'+tether];
  assert.deepEqual(exact(115000,'all'),lit,'rewind restores identical cue');
  const statuses=run('statuses').flat();
  assert.ok(statuses.some(s=>s.target===actor&&s.skill===overcharge),'self status retained in details');
 }
 if(id==='9167749591'){
  const cues=exact(1314000,'all');
  assert.ok(cues.some(c=>c.handle===6261393&&c.target===-1),'exact nonhero lane creep tether');
  assert.ok(!exact(1319500,'all').some(c=>c.handle===6261393),'creep link disappears');
 }
 if(base){
  const legacy=load(JSON.parse(fs.readFileSync(path.join(base,id+'.json'))));
  assert.ok(legacy.at(Math.floor((rows[0][0]+rows[0][1])/2)/1000).connections.every(x=>!x.overcharged),'old JSON plain styles');
 }
 console.log(id,{connections:rows.length,boosts,positions});
}
