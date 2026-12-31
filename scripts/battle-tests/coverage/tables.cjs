'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'../../../docs/battle/7.42');
const read=(file,sep='\t')=>{
 const [header,...lines]=fs.readFileSync(file,'utf8').replace(/\r?\n$/,'').split(/\r?\n/);
 const columns=header.split(sep);
 assert.equal(new Set(columns).size,columns.length,file+' duplicate columns');
 return lines.map((s,i)=>{
  const cells=s.split(sep);
  assert.equal(cells.length,columns.length,file+' line '+(i+2));
  return Object.fromEntries(columns.map((c,j)=>[c,cells[j]]));
 });
};
const report=k=>read(path.join(dir,k+'.tsv'));
const fixture=k=>read(path.join(__dirname,'../../fixtures/battle',k+'.csv'),',');
const by=(rows,k)=>{
 const m=new Map(rows.map(row=>[row[k],row]));
 assert.equal(rows.length,m.size,'duplicate '+k);
 return m;
};
const sum=(rows,k)=>rows.reduce((total,r)=>total+Number(r[k]),0);
const manifest=by(fixture('samples'),'id'),base=by(fixture('baseline-19'),'name');
const matches=report('matches'),ids=by(matches,'比赛'),vision=by(report('vision'),'比赛');
const diagnostics=report('unassigned'),groups=report('groups'),blind=report('blind'),fields=report('fields');
const reference=by(groups,'分组').get('reference'),independent=by(groups,'分组').get('blind');
const confirmation=report('confirmation'),radius=report('radius');
const previous=read(path.join(dir,'../rounds-3-4.tsv'));
const later={blind:by(blind,'内部名'),confirmation:by(confirmation,'内部名')};
const pairedHeroes=by(radius,'内部名');
const inventory=report('inventory'),forms=report('forms'),counts=report('counts');
const heroes=by(inventory.filter(r=>r.类型==='英雄'),'内部名');
const entries=by(inventory.filter(r=>r.类型!=='英雄'),'内部名');
const versions=read(path.join(__dirname,'../../fixtures/battle/patches-7.42.tsv'));
const patchIndex=new Map(versions.map((p,i)=>[p.补丁,i]));
const itemHistory=by(report('item-history'),'内部名'),measurements=by(fields,'内部名');
const cat=require('../../catalog-7.42.json'),meta=require('../../battle-behavior-7.42.json');
const rawInnates=report('innates'),passives=report('innate-status');
const timing=report('timing'),switches=report('treads');
const map=report('map');
const upgrades=by(report('upgrades'),'比赛');
const individual=report('oneoff');
const supplement=k=>read(path.join(dir,'../full-map',k+'.tsv'));
const more=by(fixture('units'),'id'),all=new Map([...manifest,...more]);
const unitRows=by(supplement('units'),'比赛'),games=by(supplement('matches'),'比赛');
const shots=by(supplement('projectiles'),'比赛');
const equipment=by(supplement('items'),'比赛'),objects=supplement('objects'),open=supplement('gaps');
const revised=by(supplement('changes'),'内部名'),observations=supplement('effects');
const leaps=supplement('bounces'),linked=supplement('connections'),off=supplement('rules');
const aims=supplement('aim'),delayed=supplement('delayed'),mixed=supplement('mixed');
const previousAim=k=>aims.filter(r=>manifest.has(r.比赛)&&r.内部名===k);
const atPacket=(id,tick,key)=>open.find(r=>r.比赛===id&&+r.到达帧===tick&&r.内部名===key);
const dualKeys=Object.keys(meta).filter(k=>(BigInt(meta[k][0])&24n)===24n);
const orderCounts=rows=>['施放行','点地候选','单位候选','其他指令','缺指令','原始指令核对',
 '单位指令与日志同名','其中自己'].map(c=>sum(rows,c));

module.exports={
 path,dir,read,report,fixture,by,sum,manifest,
 base,matches,ids,vision,diagnostics,groups,blind,fields,
 reference,independent,confirmation,radius,previous,later,pairedHeroes,inventory,
 forms,counts,heroes,entries,versions,patchIndex,itemHistory,measurements,
 cat,meta,rawInnates,passives,timing,switches,map,upgrades,
 individual,supplement,more,all,unitRows,games,shots,equipment,
 objects,open,revised,observations,leaps,linked,off,aims,
 delayed,mixed,previousAim,atPacket,dualKeys,orderCounts
};
