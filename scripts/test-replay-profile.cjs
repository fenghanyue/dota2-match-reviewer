'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../web/replay-profile.js'),'utf8');
let now=10,reads=0;
const context={location:{search:''},URLSearchParams,
 performance:{now(){reads++;return now}},
 BattleCatalog:{heroes:{hero_a:[]}},BattleOwnership:{spell_a:'hero_a',spell_b:'hero_b',item_c:'item_c'}};
const p=vm.runInNewContext(source+'\nReplayProfile',context);
assert.equal(p.enabled,false);
p.leave(p.enter('initial'));p.leave(p.owner('hero_a','setup'));assert.equal(reads,0);
p.start();const outer=p.enter('player.frame',0);
now+=2;const h=p.owner('hero_a','index',5);
now+=3;const i=p.owner('item_c','view',2);now+=4;p.leave(i);
now+=3;p.leave(h);now+=1;p.leave(outer);
now+=10;const h2=p.owner('hero_a','index');now+=7;p.leave(h2);
const stats=p.stop();
assert.equal(stats.elapsedMs,30);
assert.equal(stats.profiledMs,20);
assert.deepEqual(Array.from(stats.modules,s=>[s.name,s.calls,s.events,s.totalMs,s.selfMs,s.share]),[
 ['player.frame',1,0,13,3,.15],['hero.hero_a.index',2,6,17,13,.65],['item.item_c.view',1,2,4,4,.2]
]);
assert.deepEqual([...stats.active],['hero_a','item_c']);assert.deepEqual([...stats.inactive],['hero_b']);
stats.modules[0].selfMs=0;assert.equal(p.snapshot().modules[0].selfMs,3);
p.start();assert.equal(p.snapshot().modules.length,0);
const t=p.enter('top');assert.throws(()=>p.stop());assert.throws(()=>p.leave({}));p.leave(t);
assert.equal(vm.runInNewContext(source+'\nReplayProfile.enabled',{...context,location:{search:'?profile=1'}}),true);
const standalone=vm.runInNewContext(source+'\nReplayProfile',{performance:context.performance});
standalone.register(['hero_c','unit_d','events_a','item_b'],['hero_c']);
standalone.start();
for(const id of ['hero_c','unit_d','item_b'])standalone.leave(standalone.owner(id,'hud'));
const panel=standalone.stop();
assert.deepEqual(Array.from(panel.modules,m=>m.name),['hero.hero_c.hud','unit.unit_d.hud','item.item_b.hud']);
assert.deepEqual(Array.from(panel.inactive),['events_a']);
console.log('Playback profiler: off, restart, nested self and total time, calls, events and registry OK');
