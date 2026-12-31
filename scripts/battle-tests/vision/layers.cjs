'use strict';
const assert=require('node:assert/strict');
function layers({d,known},rules,view){
 const {s,all,t,team,side}=view;
 rules.scene(view);
 for(const m of s.skillTimers?.values()||[]){
  assert.ok(known(m.target,t,team),d.id+' hidden timer at '+t);
  rules.forKey(m.key)?.timer?.(m,view);
 }
 for(const f of s.flights){
  const owner=rules.forKey(f.key);
  if(owner?.nativeFlight?.(f,view))continue;
  if(rules.flagged('flight',f)?.reflected(f,view))continue;
  assert.ok(owner?.flight?.(f,view),d.id+' observer trajectory in '+side);
 }
 for(const c of s.channels)rules.forKey(c.key)?.channel?.(c,view);
 for(const h of s.hits){
  if(rules.forKey(h.key)?.hit?.(h,view))continue;
  if(rules.flagged('hit',h)?.specialHit(h,view))continue;
  rules.flagged('burst',h)?.burst(h,view);
  assert.ok(h.at<=t&&known(h.actor,h.at,team)&&known(h.actor,t,team)&&
   known(h.target,h.at,team)&&known(h.target,t,team),d.id+' hidden hit at '+t);
 }
 for(const c of s.cards)assert.ok(c.count<=s.badges.size,d.id+' inferred group size');
 for(const z of s.areas){
  if(rules.forKey(z.key)?.area?.(z,view))continue;
  assert.ok(!z.replica,d.id+' clone in team view');
  assert.ok(all.areas.some(a=>a.cast===z.cast&&a.owner===z.owner&&a.from===z.from&&a.radius===z.radius&&
    a.point[0]===z.point[0]&&a.point[1]===z.point[1]),d.id+' unknown area at '+t);
 }
 for(const m of s.moves){
  if(!rules.forKey(m.key)?.move?.(m,view))assert.ok(d.teams[m.actor]===team,d.id+' hidden movement path');
 }
 for(const m of s.connections){
  if(!rules.forKey(m.key)?.connection?.(m,view))assert.equal(d.teams[m.actor],team,d.id+' other team connection at '+t);
  if(m.target>=0)assert.ok(known(m.target,m.from,team)&&known(m.target,t,team),d.id+' hidden endpoint at '+t);
  rules.flagged('connection',m)?.connectionFlag(m,view);
  assert.ok(all.connections.some(v=>v.cast===m.cast&&v.handle===m.handle&&v.from===m.from),
   d.id+' absent global connection at '+t);
 }
 for(const [handle,rune] of s.runes)assert.deepEqual(rune,all.runes.get(handle),d.id+' unexpected rune position');
}
module.exports={layers};
