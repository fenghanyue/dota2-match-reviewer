'use strict';
require('./build-player.cjs').ensure();
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const dir=__dirname;
const catalog=JSON.parse(fs.readFileSync(path.join(dir,'catalog-7.42.json')));
const manifestBytes=fs.readFileSync(path.join(dir,'skills-coverage-7.42.json'));
const {patch,heroDetailsSha256,officialHeroPageAbilities,visibleWithNameFallback}=JSON.parse(manifestBytes);
const icons=JSON.parse(fs.readFileSync(path.join(dir,'icon-lock-7.42.json')));
assert.equal(patch,catalog.patch);
assert.equal(crypto.createHash('sha256').update(manifestBytes).digest('hex'),catalog.provenance.abilityRoleAuditSha256);
assert.deepEqual(Object.keys(officialHeroPageAbilities),Object.keys(catalog.heroes));
assert.deepEqual(Object.keys(heroDetailsSha256),Object.keys(catalog.heroes));
const labelledFallback=new Set();
const details=new Map();
for(const [hero,abilities] of Object.entries(officialHeroPageAbilities)){
 const [id,sha]=heroDetailsSha256[hero];
 assert.equal(catalog.heroes[hero].id,id);
 assert.match(sha,/^[0-9a-f]{64}$/);
 assert.ok(Object.keys(abilities).length>=4,hero);
 for(const [key,tags] of Object.entries(abilities)){
  const ability=catalog.abilities[key];
  assert.ok(ability?.name,key);
  assert.equal(Boolean(ability.innatePassive),tags.includes('innate-passive'),key);
  details.set(key,tags);
  if (!ability.innatePassive){
   if (ability.icon) assert.ok(icons[ability.icon.replace(/^assets\//,'')],key);
   else labelledFallback.add(key);
  }
 }
}
assert.deepEqual([...labelledFallback].sort(),visibleWithNameFallback);
const src=fs.readFileSync(path.join(dir,'../web/data.js'),'utf8');
const context=vm.createContext({URLSearchParams,location:{search:'?source=import'},fetch:async url=>({
 ok:true,json:async()=>url==='assets/catalog.json'?catalog:{heroNames:['juggernaut'],frames:[[0,0,[]]]}
})});
const Replay=vm.runInContext(src+'\nReplay',context);
const row=(key,level=1,cd=0)=>[key,level,cd];
const names=rows=>Array.from(Replay.cooldownSlots(rows),r=>r[0]);
(async()=>{
 await Replay.get();
 const jug=['juggernaut_blade_fury','juggernaut_healing_ward','juggernaut_blade_dance','juggernaut_bladeform','juggernaut_omni_slash'].map(k=>row(k));
 assert.deepEqual(names(jug),jug.filter(r=>r[0]!=='juggernaut_bladeform').map(r=>r[0]));
 assert.deepEqual(names([
  row('doom_bringer_devour'),row('doom_bringer_empty1'),row('doom_bringer_empty2'),
  row('doom_bringer_lvl_pain'),row('centaur_khan_war_stomp'),row('doom_bringer_doom')
 ]),['doom_bringer_devour','centaur_khan_war_stomp','doom_bringer_doom']);
 const extra=[
  row('rubick_telekinesis'),row('rubick_fade_bolt'),row('rubick_arcane_supremacy'),row('rubick_spell_steal'),row('rubick_empty2'),
  row('earthshaker_fissure',4,7.5),row('shredder_chakram',2,0),row('shredder_return_chakram',2,0),row('rubick_curiosity'),null
 ];
 const visible=Replay.cooldownSlots(extra);
 assert.equal(visible.length,7);
 assert.deepEqual(visible.at(-3),extra[5]); // keep Rubick's stolen Fissure's own cooldown.
 assert.equal(visible.at(-1)[0],'shredder_return_chakram');
 const orb=['invoker_quas','invoker_wex','invoker_exort'];
 assert.deepEqual(names([...orb,'invoker_empty1','invoker_sun_strike','invoker_invoke'].map(k=>row(k))),[...orb,'invoker_sun_strike','invoker_invoke']);
 assert.deepEqual(names([...orb,'invoker_chaos_meteor','invoker_sun_strike','invoker_invoke'].map(k=>row(k))),[...orb,'invoker_chaos_meteor','invoker_sun_strike','invoker_invoke']);
 assert.equal(Replay.asset('spell','juggernaut_bladeform'),null); // do not pass off another skill's picture.
 assert.match(Replay.img('spell','juggernaut_bladeform'),/missing-art.*剑心犹在/);
 assert.deepEqual(names([row('chaos_knight_armageddon',1,2)]),['chaos_knight_armageddon']);
 assert.match(Replay.img('spell','chaos_knight_armageddon'),/missing-art.*天劫前进/);
 assert.deepEqual(names([row('future_visible_spell')]),['future_visible_spell']);
 assert.equal(Replay.cooldownSlots(undefined),undefined);
 console.log('Skill bar metadata, visibility, passive/innate distinction, unbounded ordered slots, and image fallback passed; audited '+Object.keys(officialHeroPageAbilities).length+' official hero profiles.');
})().catch(error=>{console.error(error);process.exitCode=1;});
