'use strict';
require('./build-player.cjs').ensure();
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ctx=vm.createContext({location:{search:''},URLSearchParams});
for(const name of ['data','common','equipment','report-player']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../web',name+'.js'),'utf8'),ctx);
}
const {EquipmentTimeline:E,ReportPlayers:B}=vm.runInContext('({EquipmentTimeline,ReportPlayers})',ctx);
const frame=(t,items)=>[30*t,t,[[0,0,0,0,0,0,1,15,items]]];
const d={id:'9165030000',duration:200,heroNames:['axe'],teams:[2],events:[],
  frames:[frame(0,['branches',['gauntlets']]),frame(20,[['item_boots']]),
    frame(30,[null,null,null,null,null,null,['blink']]),frame(90,[['blink']])],
  purchases:[[1,-5,0,'gauntlets'],[2,10,0,'item_boots'],[3,11,0,'ward_observer'],
    [4,12,0,'recipe_wand'],[5,18,0,'boots'],[6,25,0,'blink'],[7,210,0,'never']]};
const rows=data=>E.collect(data,B.build(data,{},data.duration));
const [test]=rows(d);
assert.equal(test.length,7);
assert.equal(test[0].t,-5);
assert.equal(test[0].main,0);
assert.equal(test[1].kind,'开局主栏');
assert.equal(test[2].main,20);
assert.equal(test[5].main,null); // second pair of boots cannot inherit first delivery
assert.equal(test[6].main,90); // backpack time is not arrival in slots 1–6
for(const purchases of [undefined,[]]){
  const [old]=rows({...d,purchases});
  assert.equal(old.length,4);
  assert.equal(old.at(-1).kind,'首次进主栏');
  assert.equal(old.at(-1).t,90);
}
function groups(row){
  for(const scale of [0.05,0.3,1,2,10]){
    for(const all of [true,false]){
      const merged=E.arrange(row,scale,all);
      const items=merged.flatMap(g=>g.items);
      if(all)assert.ok(items.length===row.length&&row.every((r,i)=>items[i]===r));
      else assert.ok(!items.some(r=>r.k==='ward_observer'||r.k.startsWith('recipe_')));
      for(const [i,g] of merged.entries()){
        assert.ok(g.items.includes(g.cover));
        assert.equal(g.x,Math.round(Math.max(0,g.cover.t)*scale));
        if(i)assert.ok(g.x>=merged[i-1].x+35);
      }
    }
  }
}
groups(test);
assert.equal(E.arrange(test,0.05,true)[0].cover.k,'boots');
assert.equal(E.arrange(test,1,false).flatMap(g=>g.items).length,5);
const file=process.argv[2]||path.join(__dirname,'../data/replay.json');
if(fs.existsSync(file)){
  const data=JSON.parse(fs.readFileSync(file));
  const roster=rows(data);
  for(const row of roster)groups(row);
  if(String(data.id)==='9165034472'&&data.purchases?.length){
    assert.equal(roster.length,10);
    assert.equal(roster.flat().filter(e=>e.kind==='购买 / 合成').length,495);
    const blink=roster[4].find(r=>r.k==='blink');
    assert.equal(blink.t,797.233);
    assert.equal(blink.main,860.133);
    assert.equal(roster[2].find(r=>r.k==='bfury').t,731.3);
    assert.equal(roster[5].find(r=>r.k==='bfury').t,678.267);
    console.log('PASS 10 heroes, 495 shop entries, Blink delivery and both Battle Fury timings');
  }
}
console.log('PASS opening inventory, backpack, duplicate deliveries, filters, group alignment and legacy exports');
