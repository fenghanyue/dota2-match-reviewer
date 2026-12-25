const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const {img,neutralIcons,fmt,esc,key,name,item,emptyArt,url,source}=Replay;
const tabs=['总览','计分板','图表'],modes=['团队净资产','团队经验','个人净资产','个人等级'];
let data,meta,players,side={},mode=0,tab=0,expanded=-1,selected=0,point=0,events=[];
const whole=n=>Number.isFinite(n)?n.toLocaleString('zh-CN'):'—';
const money=n=>Number.isFinite(n)?(n/1000).toFixed(1)+'k':'—';
const valid=v=>v===0||Number.isFinite(v);
const title=(a,b='')=>'<div class="title"><h2>'+a+'</h2><small>'+b+'</small></div>';
const pair=p=>'<span class="pair">'+img('hero',p.hero)+esc(name(p.hero))+'</span>';
const stat=(h,a)=>Array.isArray(h)?h[a]:null;
function replayItems(a){return Array.isArray(a)?a.map(v=>Array.isArray(v)?v[0]:v):[]}
function blend(d,m){
 const final=[...d.frames].reverse().find(f=>f[2]?.filter(Boolean).length===d.heroNames.length)??d.frames.at(-1);
 return d.heroNames.map((k,i)=>{
 let f=final?.[2]?.[i], sum=d.summary?.[i], t=d.teams?.[i]??(i<5?2:3), row=m?.players?.find(p=>key(p.hero)===key(k)&&p.team===t)??{};
 return {...row,hero:k,team:t,neutral:sum?.[13]??stat(f,19),level:row.level??sum?.[0]??stat(f,6),items:row.items?.length?row.items:replayItems(sum?.[12]??stat(f,8)),net:row.net??sum?.[4]??stat(f,10),k:row.k??sum?.[1],d:row.d??sum?.[2],a:row.a??sum?.[3],lh:row.lh??sum?.[5],dn:row.dn??sum?.[6],damage:row.damage??sum?.[9],towerDamage:row.towerDamage??sum?.[10],healing:row.healing??sum?.[11]};
 });
}
function listEvents(d){
 let list=(d.events??[]).filter(e=>['death','tower_death'].includes(e[2])&&e[1]>=0&&e[1]<=d.duration&&(!['death'].includes(e[2])||d.heroNames.some(k=>key(k)===key(e[4]))));
 return list;
}
const description=e=>e[2]==='death'?esc(name(e[3]))+' 击杀 '+esc(name(e[4])):'防御塔被摧毁';
function eventRows(es){
 if(!es.length)return '<p class="panel muted">这场录像没有可显示的事件。</p>';
 return es.map(e=>'<button class="ev" data-jump="'+Math.max(0,e[1]-(e[2]==='death'?10:0))+'"><time class="gold">'+fmt(Math.round(e[1]))+'</time>'+img('hero',e[3],'face')+'<b>'+description(e)+'</b><span class="go">›</span></button>').join('');
}
function netPoints(m){
 const d=data, from=m<2?0:1;
 if(source!=='import'&&Array.isArray(meta?.curves?.[m])&&meta.curves[m].length){
  if(m<2)return meta.curves[m];
 }
 const duration=d.duration||d.frames.at(-1)[1];
 const rows=d.frames.filter(f=>f[1]>=0&&f[1]<=duration);
 const field=m===0||m===2?10:m===1?11:6;
 function v(f){if(m>=2)return stat(f[2]?.[selected],field);
  let rv=0,dv=0;
  for(let j=0;j<players.length;j++){let a=stat(f[2]?.[j],field);if(!valid(a))return null;if(players[j].team===2)rv+=a;else dv+=a}
  return rv-dv;
 }
 return rows.filter((f,j)=>j%Math.max(1,Math.floor(rows.length/175))===0||j===rows.length-1).map(f=>[f[1],v(f)]).filter(x=>valid(x[1]));
}
function chart(m,small){
 const samples=netPoints(m);
 if(samples.length<2 || (m!==3&&samples.every(z=>z[1]===0)))return {markup:'<p class="muted">这场录像没有可用的'+modes[m]+'曲线。</p>',samples:[]};
 const maxT=data.duration||samples.at(-1)[0], h=small?76:212, w=366,l=small?0:37,r=small?364:353,top=12,bottom=h-20;
 let ys=samples.map(z=>z[1]), extent=Math.max(1,...ys.map(Math.abs)), unit=m===3?5:Math.max(1000,Math.ceil(extent/4000)*1000);
 const hi=m<2?Math.ceil(Math.max(extent,1)/unit)*unit:Math.ceil(extent/unit)*unit,lo=m<2?-hi:0;
 const x=t=>l+(r-l)*t/maxT,y=n=>top+(bottom-top)*(hi-n)/(hi-lo);
 const coords=samples.map(z=>[x(z[0]),y(z[1])]);
 const sample=samples.reduce((a,b)=>Math.abs(a[0]-point)<=Math.abs(b[0]-point)?a:b);
 const px=x(sample[0]),py=y(sample[1]);
 const c=m<2?'#e9a194':'#a3dda7';
 const axes=m<2?[hi,hi/2,0,-hi/2,lo]:[hi,hi/2,0];
 const lines=axes.map(v=>'<path d="M'+l+' '+y(v)+'H'+r+'" stroke="#43515a" stroke-dasharray="3 4"/>'+(small?'':'<text x="1" y="'+(y(v)+3)+'" fill="#afbbc0" font-size="8">'+(m===3?Math.round(v):v===0?'0':(v<0?'−':'+')+(Math.abs(v)/1000).toFixed(Math.abs(v)%1000?1:0)+'k')+'</text>')).join('');
 return {sample,samples,markup:'<svg class="chart" id="'+(small?'mini':'chart')+'" role="img" aria-label="'+modes[m]+'曲线" viewBox="0 0 '+w+' '+h+'">'+lines+
 '<polygon fill="'+c+'28" points="'+coords[0][0]+','+y(0)+' '+coords.map(z=>z.join(',')).join(' ')+' '+coords.at(-1)[0]+','+y(0)+'"/><polyline points="'+coords.map(z=>z.join(',')).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="2"/>'+
 (small?'':'<path d="M'+px+' '+top+'V'+bottom+'" stroke="#f1ce83" stroke-dasharray="4 3"/><circle cx="'+px+'" cy="'+py+'" r="4" fill="#f1ce83"/>')+
 [0,maxT/3,2*maxT/3,maxT].map((t,j)=>'<text x="'+x(t)+'" y="'+(h-3)+'" text-anchor="'+(j===0?'start':j===3?'end':'middle')+'" fill="#a9b5bc" font-size="9">'+fmt(t)+'</text>').join('')+'</svg>'};
}
function overview(){
 const g=chart(0,true), last=g.samples.at(-1)?.[1];
 const entries=[2,3].map(t=>'<div class="team"><div class="teamtitle"><b class="'+(t===2?'green':'red')+'">'+(t===2?'天辉':'夜魇')+'</b><span class="muted">等级　　K/D/A　　净资产</span></div>'+players.map((p,i)=>p.team!==t?'':'<button class="line" data-open="'+i+'">'+pair(p)+'<span class="num">'+whole(p.level)+'</span><span class="num">'+[p.k,p.d,p.a].map(whole).join('/')+'</span><span class="num">'+money(p.net)+'</span></button>').join('')+'</div>').join('');
 return title('经济走势','天辉净资产 − 夜魇净资产')+'<div class="panel"><div class="summary"><span class="muted">团队净资产差</span><b class="'+(last<0?'red':'green')+'">'+(valid(last)?(last<0?'夜魇':'天辉')+' +'+money(Math.abs(last)):'—')+'</b></div>'+g.markup+'</div>'+title('双方阵容','点英雄查看计分板')+'<div class="cards">'+entries+'</div>'+title('关键事件','击杀跳到前 10 秒')+eventRows(events.slice(0,4));
}
function board(){
 return title('选手数据与结算装备','点一行查看详细统计')+'<div class="cards">'+[2,3].map(t=>'<div class="team"><div class="teamtitle"><b class="'+(t===2?'green':'red')+'">'+(t===2?'天辉':'夜魇')+'</b><span class="boardHead">K/D/A　　净资产</span></div>'+players.map((p,i)=>{
 if(p.team!==t)return ''; const open=i===expanded;
 return '<button class="boardRow'+(open?' openrow':'')+'" data-open="'+i+'" aria-expanded="'+open+'"><div class="upper"><div class="pair">'+img('hero',p.hero)+esc(name(p.hero))+' <small class="muted">Lv.'+whole(p.level)+'</small></div><span class="num">'+[p.k,p.d,p.a].map(whole).join('/')+'</span><span class="num">'+money(p.net)+'</span></div><div class="lower"><span class="items">'+(p.items.length?p.items.slice(0,6).map(k=>img('item',k)).join(''):emptyArt('item','',true))+neutralIcons(p.neutral)+'</span><span class="info">正反补 '+whole(p.lh)+'/'+whole(p.dn)+'　'+(open?'▴':'⌄')+'</span></div></button>'+
 (open?'<div class="details">'+[['每分钟金币',p.gpm],['每分钟经验',p.xpm],['英雄伤害',p.damage],['建筑伤害',p.towerDamage],['英雄治疗',p.healing]].map(([k,v])=>'<div class="detail"><span>'+k+'</span><b class="num">'+whole(v)+'</b></div>').join('')+'</div>':'');
 }).join('')+'</div>').join('')+'</div>';
}
function graphs(){
 const g=chart(mode,false),s=g.sample,v=s?.[1];
 const label=mode<2?(v===0?'双方持平':(v>0?'天辉':'夜魇')+'领先 '+whole(Math.abs(v))+(mode===1?' 经验':' 净资产')):esc(name(players[selected].hero))+' · '+whole(v)+(mode===3?' 级':' 净资产');
 return '<div class="graph"><nav class="modes">'+modes.map((n,j)=>'<button data-mode="'+j+'" class="'+(mode===j?'active':'')+'">'+n+'</button>').join('')+'</nav>'+
 (mode>=2?'<div class="choose">'+players.map((p,j)=>'<button class="'+(j===selected?'active':'')+'" aria-label="'+esc(name(p.hero))+'" data-h="'+j+'">'+img('hero',p.hero)+'</button>').join('')+'</div>':'')+
 '<div class="panel"><div class="summary"><b>'+modes[mode]+(mode<2?'差':'')+'</b><small class="muted">'+(mode<2?'天辉 − 夜魇':'选择英雄查看走势')+'</small></div>'+g.markup+
 (s?'<div class="callout flex"><div><small>选中 '+fmt(s[0])+'</small><b class="'+(mode<2&&v<0?'red':'green')+'">'+label+'</b></div><button data-jump="'+s[0]+'">看这个时间 ›</button></div>':'')+'</div>'+title('比赛事件','点一条事件定位')+eventRows(events.slice(0,7))+'</div>';
}
function render(){
 $$('[data-tab]').forEach(b=>b.classList.toggle('active',+b.dataset.tab===tab));
 $('#body').innerHTML=tab===0?overview():tab===1?board():graphs();
 $$('[data-open]').forEach(b=>b.onclick=()=>{let i=+b.dataset.open;expanded=tab===1&&i===expanded?-1:i;tab=1;render()});
 $$('[data-mode]').forEach(b=>b.onclick=()=>{mode=+b.dataset.mode;render()});
 $$('[data-h]').forEach(b=>b.onclick=()=>{selected=+b.dataset.h;render()});
 $$('[data-jump]').forEach(b=>b.onclick=()=>location.href=url(+b.dataset.jump));
 if($('#mini'))$('#mini').onclick=()=>{tab=2;render()};
 if($('#chart'))$('#chart').onclick=e=>{let r=e.currentTarget.getBoundingClientRect(); point=Math.max(0,Math.min(data.duration,((e.clientX-r.left)*366/r.width-37)/316*data.duration));render()};
}
(async()=>{
 try{
 const D=globalThis.DotaAndroid;
 if(typeof D?.replayLibrary==='function'){ $('#library').hidden=false;$('#library').onclick=()=>location.href='library.html' }
 data=await Replay.get();
 $('#openReplay').disabled=false;
 meta=source==='import'?{}:await fetch('/data/summary.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
 players=blend(data,meta);events=listEvents(data);point=Math.min(data.duration,events[0]?.[1]??0);
 const score=meta.scores??data.scores??[null,null], winner=meta.winner??data.winner;
 $('#rs').textContent=whole(score[0]);$('#ds').textContent=whole(score[1]);$('#duration').textContent=fmt(data.duration);
 $('#result').textContent=winner===2?'天辉胜利':winner===3?'夜魇胜利':'回放可用';
 $('#result').className=winner===2?'green':winner===3?'red':'muted';
 $('#sample').textContent=(source==='import'?'已导入':'内置录像')+' · '+data.id;
 $('#openReplay').onclick=()=>location.href=url(Math.max(0,(events[0]?.[1]??10)-10));
 $$('[data-tab]').forEach(b=>b.onclick=()=>{tab=+b.dataset.tab;render()});render();
 if(D?.downloadReplay){ $('#download').hidden=false;$('#download').onclick=()=>D.downloadReplay() }
 if(D?.canImportOriginalReplay?.()){ $('#importOriginal').hidden=false;$('#importOriginal').onclick=()=>D.importOriginalReplay() }
 if(D&&D.canImportReplay?.()){ $('#import').hidden=false;$('#import').onclick=()=>D.importReplay() }
 if(D&&D.exportOriginalReplay){ $('#export').hidden=source==='import';$('#export').onclick=()=>D.exportOriginalReplay() }
 if(source!=='import'&&!D?.replayLibrary&&D?.hasImportedReplay?.()){ $('#importedLink').hidden=false;$('#importedLink').onclick=()=>location.href='index.html?source=import' }
 if(source==='import'){ $('#sampleLink').hidden=false;$('#sampleLink').onclick=()=>location.href='index.html' }
 }catch(e){ $('#body').textContent=e.message;$('#openReplay').disabled=true }
})();
