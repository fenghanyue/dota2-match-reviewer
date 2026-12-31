'use strict';
const assert=require('node:assert/strict');
const {schedule}=require('./timeline.cjs');
function observe({d,b},rules,all,t,stats){
 for(const item of [...all.casts,...all.toggles,...all.channels,...all.areas,...all.moves,...all.connections]){
  if(item.cast===null&&all.toggles.includes(item)){
   assert.ok(b.links.some(l=>l[0]===0&&l[1]===item.actor&&b.names[l[8]]===item.key),d.id+' opening source');
   continue;
  }
  if(rules.observed(item,t))continue;
  const c=b.casts[item.cast];
  assert.ok(c&&(c[0]<=t||rules.forKey(item.key)?.beforeCast?.(item,c,t)),d.id+' early observer cue at '+t);
  if(item.aim)assert.ok((c[19]??c[0])<=t,d.id+' early observer target');
 }
 for(const a of all.actions)assert.ok(schedule(a.key).acceptsAction(a,t),d.id+' action time');
 rules.observer(all,t);
 const expected=JSON.stringify(all.globals);
 for(const e of all.globals){
  assert.ok(e.at<=t,d.id+' early public cue');
  assert.equal(all.globals.filter(g=>g.eventId===e.eventId).length,1,d.id+' repeated event');
 }
 stats.globals+=all.globals.length;
 return expected;
}
function sources({d,b,index,known,visible},rules,view,stats){
 const {all,s,t,team}=view;
 for(const item of [...s.casts,...s.toggles,...s.channels,...s.areas,...s.moves,...s.connections]){
  const owner=rules.forKey(item.key);
  if(owner?.standalone?.(item,view)){stats.cues++;continue}
  if(item.cast===null&&s.toggles.includes(item)){
   assert.equal(d.teams[item.actor],team,d.id+' enemy opening switch');
   continue;
  }
  if(rules.observed(item,t,team)){stats.cues++;continue}
  const c=b.casts[item.cast];
  assert.ok(c&&(c[0]<=t||owner?.beforeCast?.(item,c,t,team)),d.id+' early cue at '+t);
  const source=owner?.origin?.(item,c,view)||
   (c[2]===-1&&rules.forOwner(d.heroNames[c[24]])?.unitOrigin?.(item,c,view))||
   rules.flagged('origin',item)?.projection(item,c,view);
  if(source?.checked){stats.cues++;continue}
  if(!source)assert.ok(known(c[2],c[0],team)&&known(c[2],t,team),d.id+' hidden caster at '+t);
  if(d.teams[source?.owner??c[2]]!==team)assert.ok(visible(c[4],team),d.id+' unknown cast mask');
  owner?.cue?.(item,view);
  if(item.aim){
   const click=c[19]??c[0];
   if(!owner?.aim?.(item,c,click,view))
    assert.ok(click<=t&&known(c[3],click,team)&&known(c[3],t,team),d.id+' target at '+t);
  }
  stats.cues++;
 }
 for(const c of s.toggles)assert.ok(index.alive(c.actor,t)&&
  all.toggles.some(q=>q.cast===c.cast&&q.actor===c.actor&&q.key===c.key),d.id+' hidden switch at '+t);
 for(const c of [...all.casts,...all.toggles])if(!known(c.actor,t,team))stats.hidden++;
}
module.exports={observe,sources};
