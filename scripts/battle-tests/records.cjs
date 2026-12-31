'use strict';

function fixture(heroNames,names){
 const teams=heroNames.map((_,i)=>i?3:2);
 const frame=(t,mask)=>[t/10,t/1000,teams.map((_,i)=>[12000+200*i,13000,300,300,30,100,6,i===1?mask:15,[],[]])];
 return {id:'9533333333',duration:18,mapBuild:'dota_v7055',events:[],heroNames,teams,frames:[frame(0,15),frame(1200,14),frame(1800,15)],
  battle:{version:1,names,casts:[],moves:[],links:[],regions:[],hits:[],flights:[],life:teams.map(()=>[0,1]),
   paths:teams.map(()=>[]),channels:[],globals:[],actions:[],shields:[]}};
}

function cutPath(rows,start,end){
 const path=[];
 let t=0,x=0,y=0;
 for(let i=0;i<rows.length;i+=3){
  const dt=rows[i];
  t+=dt<0?-dt-1:dt;x+=rows[i+1];y+=rows[i+2];
  if(t<=start||!path.length)path.splice(0,path.length,-t-1,x,y);
  else path.push(dt,rows[i+1],rows[i+2]);
  if(t>end)break;
 }
 return path;
}

module.exports={fixture,cutPath};
