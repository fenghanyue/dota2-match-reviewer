'use strict';
module.exports=[
 {
  order: 0,
  ids: ['9165539324','9169239061'],
  check({id,b,regions,field,count,unique}){
   const k='broodmother_sticky_snare',n=id==='9165539324'?3:4,ends=regions(k);
   count(k,n);
   field(k,'两端分别与状态矢量相差小于 1',unique(ends.filter(r=>(r[9]&131072)&&r[19]>=0&&r[19]<1000).map(r=>r[3])),2*n);
   field(k,'主端预警和实测生效时刻',ends.filter(r=>(r[9]&512)&&(r[9]&64)&&
    Math.abs(r[10]-r[22]-2000)<100&&r[10]<r[1]).length,n);
   const roots=b.links.filter(l=>b.names[l[8]]===k&&b.names[l[2]]==='modifier_broodmother_sticky_snare_root');
   field(k,'各受控英雄独立添加和移除',roots.filter(l=>l[1]>=0&&l[9]>l[0]).length,4,roots[0]?.[0]);
  }
 }
];
