'use strict';
const crypto=require('node:crypto'),fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const sorted=m=>[...m.keys()].sort();
const unique=a=>[...new Set(a)].sort();
const list=a=>unique(a).join('|');
const empty=()=>Object.create(null);
const totals=rows=>{
 const s=empty();
 for(const row of rows)for(const [k,n] of Object.entries(row))s[k]=(s[k]||0)+n;
 return s;
};
const inc=(r,k,n=1)=>{r[k]=(r[k]||0)+n};
const table=(head,rows)=>[head,...rows].map(r=>r.map((v,i)=>{
 const value=String(v??'').replace(/[\t\r\n]+/g,' ').trim();
 return !value&&i===r.length-1?'—':value;
}).join('\t')).join('\n')+'\n';
const when=(id,time)=>{
 const ms=Math.round(Math.abs(time)*1000);
 return id+'@'+(time<0?'-':'')+Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');
};
module.exports={read,digest,sorted,unique,list,empty,totals,inc,table,when};
