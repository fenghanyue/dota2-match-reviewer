'use strict';
// Read the verified corpus exports, in priority order (candidate before baseline).
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const groups={
 alchemist:'9166189874 9167099938 9168709901 9169799865 9169999913',
 spirit_breaker:'9165249190 9165424925 9165539324 9165679289 9165841397 9166249949 9166522882 9166565166 9166599844 9166599965 9166609865 9167091610 9167530986 9167659854 9168341861 9168349947 9169039960 9169499971 9169499983',
 dragon_knight:'9165034472 9168599941'
};
const dirs=process.argv.slice(2);
assert.ok(dirs.length,'Supply one or more export directories');
const base=['alchemist_acid_spray','alchemist_unstable_concoction','alchemist_unstable_concoction_throw','alchemist_chemical_rage','alchemist_berserk_potion',
 'spirit_breaker_charge_of_darkness','spirit_breaker_greater_bash','spirit_breaker_nether_strike','spirit_breaker_planar_pocket',
 'dragon_knight_breathe_fire','dragon_knight_dragon_tail','dragon_knight_elder_dragon_form','dragon_knight_fireball'];
const counts=Object.fromEntries(base.map(k=>[k,{cast:0,trigger:0,phase:0,flight:0,region:0,segments:0,selfHits:0}]));
for(const [hero,list] of Object.entries(groups))for(const id of list.split(' ')){
 const file=dirs.map(dir=>path.join(dir,id+'.json')).find(p=>fs.existsSync(p));
 assert.ok(file,'Missing verified export '+id);
 const d=JSON.parse(fs.readFileSync(file)),b=d.battle,n=b.names,j=d.heroNames.indexOf(hero);
 assert.equal(String(d.id),id);assert.ok(j>=0&&b.version===1);
 const c=i=>b.casts[i],key=i=>n[c(i)?.[1]],eligible=i=>c(i)?.[2]===j&&!(c(i)[10]&(1|32));
 const hits=b.hits.filter(r=>r[2]===j&&r[3]===j&&r[9]>0&&[base[1],base[2]].includes(n[r[1]]));
 counts[base[2]].selfHits+=hits.length;
 for(let i=0;i<b.casts.length;i++)if(eligible(i)&&counts[key(i)])
  counts[key(i)][c(i)[10]&256?'trigger':'cast']++;
 for(const r of b.phases||[])if(r[2]===j&&counts[n[r[3]]])counts[n[r[3]]].phase++;
 for(const r of b.flights)if(eligible(r[6])&&counts[key(r[6])])counts[key(r[6])].flight++;
 for(const r of b.regions)if(eligible(r[2])&&counts[key(r[2])])counts[key(r[2])].region++;
 for(const r of b.connections||[])if(eligible(r[2])&&counts[key(r[2])])counts[key(r[2])].segments++;
}
for(const [k,count] of [[base[0],332],[base[1],141],[base[2],106],[base[3],122],[base[4],16],[base[5],1183],[base[7],267],[base[8],9],[base[9],119],[base[10],54],[base[11],32],[base[12],68]])
 assert.equal(counts[k].cast,count,k+' native casts');
assert.equal(counts[base[2]].selfHits,31);
assert.equal(counts[base[5]].segments,1329);
assert.equal(counts[base[8]].trigger,3);
assert.equal(counts[base[9]].flight,119);
assert.equal(counts[base[10]].flight,34);
console.log(JSON.stringify({matches:26,counts},null,2));
