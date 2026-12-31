// node scripts/test-battle-troll.cjs /path/to/fresh-exports
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {load}=require('../../../scripts/battle-tests/player.cjs');
const dir=process.argv[2];assert.ok(dir,'provide raw replay exports');
const ids=fs.readFileSync(path.join(__dirname,'../../../docs/battle/stances.tsv'),'utf8').split('\n')
 .filter(line=>line.includes('\ttroll_warlord_switch_stance\t')).map(line=>line.split('\t')[0]);
const axes='troll_warlord_whirling_axes_melee',trance='troll_warlord_battle_trance',
 rage='troll_warlord_berserkers_rage',root='modifier_'+rage+'_ensnare',buff='modifier_'+trance;
const rows=[];
for(const id of ids){
 const file=path.join(dir,id+'.json');
 if(!fs.existsSync(file)){
  assert.ok(process.argv.includes('--allow-partial'),'missing fresh export '+id);
  continue;
 }
 const data=JSON.parse(fs.readFileSync(file)),{index,at,slot,run}=load(data),b=data.battle;
 const troll=slot('troll_warlord'),team=data.teams[troll]===2?'rad':'dire',enemy=team==='rad'?'dire':'rad';
 const castKey=r=>b.names[b.casts[r[2]][1]];
 const zone=b.regions.filter(r=>castKey(r)===axes&&b.casts[r[2]][2]===troll&&r[15]>0);
 const legs=b.connections.filter(r=>castKey(r)===trance&&b.casts[r[2]][2]===troll);
 const links=b.links.filter(r=>r[3]===troll&&r[9]>r[0]&&[root,buff].includes(b.names[r[2]]));
 const scene=(t,side='all')=>at(t/1000,side);
 const state=(t,target,mod,side='all')=>scene(t,side).trollStates.get(target+':'+mod);
 let shown=0;
 for(const z of zone){
  const [a,end,id]=z,now=Math.round((a+end)/2),painted=scene(now).areas.find(x=>x.cast===id);
  assert.ok(!scene(a-1).areas.some(x=>x.cast===id),'axes are not shown before server state');
  assert.ok(!scene(end).areas.some(x=>x.cast===id),'axes end before a related blind may expire');
  assert.ok(painted&&painted.radius>=450,'range cue must use configured maximum radius');
  assert.equal(JSON.stringify(painted.point),JSON.stringify(index.hero(troll,now,'all')));
  index.p.layers.areas=false;
  assert.ok(!scene(now).areas.some(x=>x.cast===id));
  index.p.layers.areas=true;
  assert.ok(scene(now).areas.some(x=>x.cast===id),'rewind restores moving range');
 }
 for(const r of legs){
  const [a,end,,handle,target]=r,now=Math.round((a+end-1)/2);
  assert.ok(b.links.some(x=>x[3]===troll&&b.names[x[2]]===buff&&x[5]===r[5]&&x[0]<=a
   &&(x[9]>=end||(x[9]===-1&&r[9]===1&&end===Math.round(data.duration*1000)+1))),
   'lock interval must stay within its Trance, including an unclosed terminal state');
  assert.ok(!scene(now,enemy).connections.some(x=>x.key===trance),'never reveal opponent targeting');
  const c=scene(now).connections.find(x=>x.key===trance);
  if(c){assert.equal(c.handle,handle);shown++;}
  if(target>=0&&!index.hero(target,now,team))
   assert.ok(!scene(now,team).connections.some(x=>x.key===trance));
 }
 for(const r of links){
  const kind=b.names[r[2]],tm=Math.floor((r[0]+r[9])/2),target=r[1];
  if(!index.alive(target,tm))continue;
  assert.ok(state(tm,target,kind));
  index.p.layers.states=false;
  assert.ok(!state(tm,target,kind));
  index.p.layers.states=true;
 }
 if(id==='9168899845'){
  const bristle=slot('bristleback'),pudge=slot('pudge'),medusa=slot('medusa');
  const target=t=>scene(t).connections.find(x=>x.key===trance)?.target;
  assert.ok(!state(121500,bristle,root),'maim is not a root');
  assert.ok(state(138100,bristle,root),'root has exact ActiveModifiers evidence');
  assert.equal(state(138100,bristle,root).normal,800);
  assert.ok(!state(138800,bristle,root));
  assert.ok(scene(166000).areas.some(x=>x.key===axes));
  assert.ok(!scene(169000).areas.some(x=>x.key===axes));
  assert.match(run('seekTime=169;view="all";statusIcons('+bristle+')'),/致盲|旋风飞斧/);
  assert.equal(target(948000),pudge);
  assert.notEqual(target(951000),pudge);
  assert.equal(target(1431700),bristle);
  assert.equal(target(1432000),medusa);
  assert.equal(target(1432400),medusa);
  assert.ok(state(1431700,troll,buff).remaining>state(1432000,troll,buff).remaining);
  assert.equal(state(1431700,troll,buff).from,state(1432000,troll,buff).from);
  assert.ok(!state(1435200,troll,buff));
  assert.equal(target(1435200),undefined);
 }
 rows.push({id,axesCast:b.casts.filter(c=>b.names[c[1]]===axes&&c[2]===troll).length,axes:zone.length,
  roots:links.filter(r=>b.names[r[2]]===root).length,trances:links.filter(r=>b.names[r[2]]===buff).length,
  targetLegs:legs.length,shown});
}
assert.ok(rows.some(x=>x.id==='9168899845'),'missing requested real match');
console.table(rows);
