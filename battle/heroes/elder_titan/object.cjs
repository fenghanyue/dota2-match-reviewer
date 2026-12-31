'use strict';
const assert=require('node:assert/strict');
const key='elder_titan_ancestral_spirit';
const body=/^npc_dota_elder_titan_ancestral_spirit$/;
function cast({d,b,facts,rows},i,c){
 const k=key;
 const row=rows[k]??={uses:0,heroHops:0,self:0,shown:0,starts:0,ends:0,deaths:0,clipped:0,other:0,
  creepTargets:0,copied:0,gaps:[]};
 row.uses++;
 const gap=reason=>row.gaps.push([c[8],c[0],reason]);
 const source=f=>f.source===c[5]&&f.ability===c[6];
 if(d.heroNames[c[2]]!=='elder_titan')row.copied++;
 const units=b.regions.filter(z=>z[2]===i&&(z[9]&16));
 for(const z of units)assert.ok(body.test(b.names[z[25]]),d.id+' '+k+' '+c[8]+' unexpected '+b.names[z[25]]);
 if(units.length!==1){gap('主体数量 '+units.length);return}
 const [z]=units;
 row.shown++;
 const starts=facts.filter(f=>f.tick===c[8]&&f.key===b.names[z[25]]&&f.parent===z[3]&&
  (f.type==='active'&&source(f)&&f.serial===z[15]));
 if(starts.length!==1){gap('出场帧或归属');return}
 const start=starts[0];
 if(Math.abs(z[0]-start.ms)>70||Math.hypot(z[4]-start.x,z[5]-start.y)>1){gap('出场时刻或位置');return}
 row.starts++;
 if(z[9]&4096){row.clipped++;return}
 const end=facts.find(f=>f.tick>=start.tick&&f.parent===z[3]&&
  (f.type==='remove'||f.type==='hidden'&&source(f)));
 if(!end||Math.abs(z[1]-end.ms)>70){gap('收回、移除或结束时刻');return}
 row.ends++;
}
module.exports={key,cast};
