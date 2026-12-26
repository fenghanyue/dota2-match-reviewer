(()=>{
 'use strict';
 const $=id=>document.getElementById(id),D=globalThis.DotaAndroid,R=Replay;
 const {esc,fmt}=R,{I,ico,btn,row,show,closeSheet,toast,logo,teamIcon}=Review;
 const sides=['天辉','夜魇'],sorts=['最近导入','最近复盘','比赛时长'],clipSorts=['最近收藏','最早收藏'],filters=['全部','我的比赛','赛事录像'];
 const aliases={juggernaut:'剑圣 jugg',invoker:'卡尔',sniper:'火枪',crystal_maiden:'冰女',faceless_void:'虚空 fv',
  nevermore:'影魔 sf',phantom_assassin:'幻刺 pa',shadow_fiend:'影魔',furion:'先知',pudge:'屠夫',drow_ranger:'小黑',
  skeleton_king:'骷髅王',earthshaker:'牛头 撼地牛',magnataur:'猛犸',shadow_shaman:'小歪',abaddon:'巴顿',life_stealer:'小狗'};
 let matches=[],bookmarks=[],total=0,query='',tab=0,sort=0,clipSort=0,filter=0,initialScroll=0,error='';
 function remember(){
  try{sessionStorage.setItem('review.library',JSON.stringify({query,tab,sort,clipSort,filter,y:$('lib').scrollTop}))}catch{}
 }
 function restore(){
  try{
   const s=JSON.parse(sessionStorage.getItem('review.library'));
   if(!s)return;
   query=String(s.query||'');tab=s.tab===1?1:0;sort=sorts[s.sort]?s.sort:0;
   clipSort=s.clipSort===1?1:0;filter=filters[s.filter]?s.filter:0;initialScroll=Number(s.y)||0;
  }catch{}
 }
 const bytes=n=>n>=1073741824?(n/1073741824).toFixed(1)+' GB':n>0?(n/1048576).toFixed(1)+' MB':'0 MB';
 const date=n=>Number.isFinite(n)&&n>0?new Date(n).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'}):'';
 const hero=(m,i)=>esc(R.name(m.heroNames[i]));
 const side=(m,i)=>(m.teams?.[i]??(i<5?2:3))-2;
 const team=(m,j)=>esc(m.teamTags?.[j]||sides[j]);
 const tone=i=>i?'dire':'rad';
 const result=m=>[2,3].includes(m.winner)?sides[m.winner-2]+'胜利':'胜方未知';
 const win=m=>[2,3].includes(m.winner)?(side(m,m.mine)===m.winner-2?
  '<b class="rad verdict">胜利</b>':'<b class="dire verdict">失利</b>'):'';
 const score=m=>`<span class="score"><b class="rad">${esc(m.scores?.[0]??'—')}</b><i>:</i><b class="dire">${esc(m.scores?.[1]??'—')}</b></span>`;
 const face=(m,i,cls='face')=>R.img('hero',m.heroNames[i],cls);
 function describe(m){
  const card={...m};
  card.mine=Review.me(card);
  card.tagged=!!card.teamTags?.some(Boolean);
  card.league=Number.isInteger(card.leagueId)&&card.leagueId>0;
  card.category=card.mine>=0?'我的比赛':card.league?(card.tagged?'职业比赛':'赛事录像'):'观战录像';
  card.search=[card.id,card.category,card.leagueId,...(card.teamTags||[]),...card.heroNames.flatMap(h=>{
   const k=R.key(h);return [k,k.replaceAll('_',''),R.name(h),aliases[k]];
  })].join(' ').toLowerCase();
  card.last=Review.progress(card);
  return card;
 }
 function refresh(){
  error='';total=0;matches=[];
  try{
   if(D?.replayLibrary){
    const lib=JSON.parse(D.replayLibrary());
    if(lib.error||!Array.isArray(lib.matches))throw Error('library');
    total=lib.totalBytes;
    matches=lib.matches.filter(m=>R.validMatchId(m.id)&&Array.isArray(m.heroNames)).map(describe);
    if(lib.matches.length&&!matches.length)error='录像信息不完整，请重新读取。';
   }
  }catch{error='读取录像库失败，请重试。'}
  if(!matches.length&&!error){
   query='';tab=0;filter=0;initialScroll=0;
   $('search').value='';$('lib').scrollTop=0;
  }
  bookmarks=matches.flatMap(m=>Review.clips(m).map(c=>({m,c}))).sort((a,b)=>b.c.updatedAt-a.c.updatedAt);
  $('banner').innerHTML=banner();
  render();
 }
 function matchActions(m){
  const label=m.last?.t>0?'继续 '+fmt(m.last.t):'看录像';
  return `<div class="matchActions">${btn(label,'resume:'+m.id,'play')}${btn('看战报','report:'+m.id,'report')}</div>`;
 }
 function banner(){
  const prev=matches.filter(m=>m.last).sort((a,b)=>b.last.updatedAt-a.last.updatedAt)[0];
  const m=prev||matches[0];
  if(!m)return '';
  const i=m.mine,p=m.last;
  let body;
  if(i>=0){
   const kda=m.kda?.[i];
   body=`<div class="group personal">${face(m,i,'portrait')}<div class="fill">
    <div class="group"><h2>${hero(m,i)}</h2>${win(m)}</div>
    ${kda?'<strong class="num">'+kda.map(esc).join(' / ')+'</strong> <small>K / D / A</small>':'<small>比赛 #'+m.id+'</small>'}
   </div></div>`;
  }else{
   const label=j=>`<div class="opponent"><b>${team(m,j)}</b><span class="group ${tone(j)}">${teamIcon(j)}${(m.tagged?sides[j]:'')+(m.winner===j+2?'胜利':'')}</span></div>`;
   body=`<div class="duel">${label(0)}${score(m)}${label(1)}</div>`;
  }
  const title=p?'上次复盘':'最近导入';
  const frac=p&&m.duration>0?Math.min(1,p.t/m.duration):0;
  return `<section class="resume ${i<0?'teamBanner':''}">
   <div class="between"><span class="group badge">${I(p?'history':'screen')}${title}<b>${m.category}</b></span>
    <button class="matchId num" data-a="open:${m.id}">#${m.id} · ${fmt(m.duration)} ${I('next')}</button></div>
   <button class="heroBody" data-a="open:${m.id}" aria-label="打开比赛 ${m.id}">${body}</button>
   ${matchActions(m)}
   <div class="bar"><span style="width:${100*frac}%"></span></div>
  </section>`;
 }
 function roster(m,j){
  return `<span class="roster side${j}">${m.heroNames.map((h,i)=>side(m,i)===j?face(m,i,'pick'+(i===m.mine?' mine':'')):'').join('')}</span>`;
 }
 function record(m){
  const id=m.id,i=m.mine;
  const label=j=>`<span class="teamTag group ${m.winner===j+2?tone(j):''}">${teamIcon(j)}<b>${team(m,j)}</b></span>`;
  const duel=i<0&&m.tagged;
  const left=duel?label(0):i>=0?`<span class="group side${side(m,i)}">${teamIcon(side(m,i))}<b>${hero(m,i)}</b>${win(m)}</span>`:
    `<b class="group ${m.winner===2?'rad':m.winner===3?'dire':'muted'}">${m.winner?teamIcon(m.winner-2):''}${result(m)}</b>`;
  const right=duel?label(1):`<span class="group clock">${I('clock')}${fmt(m.duration)}</span>`;
  const meta=duel?(m.league?'赛事 · ':'')+fmt(m.duration):date(m.importedAt);
  return `<article class="panel record">
   <button class="mainlink" data-a="open:${id}" aria-label="打开比赛 ${m.id}">
    <span class="line">${left}${score(m)}${right}</span>
    <span class="rosters">${roster(m,0)}<small>VS</small>${roster(m,1)}</span>
    <span class="between muted recordMeta"><span class="num">#${m.id}</span><small>${meta}</small></span>
   </button>${ico('more','menu:'+id,'比赛操作')}
   ${matchActions(m)}</article>`;
 }
 function clip({m,c},i){
  return `<article class="panel group clip">
   <button class="group fill" data-a="clip:${i}">${c.detail?face(m,c.h,'thumb'):'<span class="thumb boardThumb">'+I('board')+'</span>'}
    <span class="fill"><b>${esc(c.title)}</b><small>${Review.viewLabel(c.v)} · ${c.detail?hero(m,c.h):'全局局势'}</small><small>#${m.id}</small></span>
    <span class="group gold num">${I('play')}${fmt(c.t)}</span></button>
   ${ico('more','clipmenu:'+i,'片段操作')}</article>`;
 }
 function importOptions(){
  const canParse=D?.canImportOriginalReplay?.();
  const download=D?.downloadReplay&&{icon:'download',label:canParse?'通过比赛 ID 下载':'下载并保存原始录像',
   detail:canParse?'输入比赛 ID 或官方录像链接':'仅保存文件，需在电脑上解析',action:'download'};
  const local=canParse&&{icon:'folder',label:'导入原始录像',detail:'选择 .dem、.dem.bz2 或 .zst 文件',action:'local'};
  const json=D?.canImportReplay?.()&&{icon:'doc',label:'导入复盘数据',detail:'选择已解析的 JSON 文件',action:'json'};
  return (canParse?[download,local,json]:[json,download]).filter(Boolean);
 }
 const importRow=({icon,label,detail,action})=>row(icon,label,detail,action);
 function guide(){
  const [primary,...others]=importOptions();
  if(!primary)return '<p class="empty">请在安卓版中添加你的第一场录像。</p>';
  const canParse=!!D?.canImportOriginalReplay?.();
  const hint=canParse?'添加后打开录像，点顶部「战报」查看赛后数据。':
   '请先在电脑上解析录像，再导入 JSON 文件。';
  return `<section class="welcome panel" aria-labelledby="welcomeTitle">
   <h2 id="welcomeTitle">添加你的第一场录像</h2>
   <p>${hint}</p>
   ${btn(primary.label,primary.action,primary.icon,'primary wide')}
   ${primary.action==='download'?`<div class="idHint">${I('info')}<div><b>在哪里找比赛 ID？</b>
    <p>打开 Dota 2 客户端，在个人资料的近期战绩中选择一场比赛，进入详情查看。</p></div></div>`:''}
  </section>`+(others.length?`<section class="imports">
   <h3>${canParse?'从本机导入':'其他选项'}</h3>
   <div class="panel">${others.map(importRow).join('')}</div></section>`:'');
 }
 function render(){
  const empty=!matches.length,q=query.trim().toLowerCase().replace(/^#/,'');
  $('controls').hidden=$('addEntry').hidden=$('storage').hidden=empty;
  $('banner').hidden=empty||!!(q||filter||tab);
  if(empty){
   $('records').innerHTML=error?'<p class="empty" role="alert">'+error+btn('重新读取','retry','history','wide')+'</p>':guide();
   return;
  }
  const allowed=m=>filter===1?m.mine>=0:filter===2?m.league:true;
  const rows=matches.filter(m=>allowed(m)&&m.search.includes(q)).sort((a,b)=>
   (sort===1?(b.last?.updatedAt||0)-(a.last?.updatedAt||0):sort===2?b.duration-a.duration:0)||
   (b.importedAt||0)-(a.importedAt||0));
  const saved=bookmarks.map((item,i)=>({...item,i})).filter(({m,c})=>allowed(m)&&(m.search.includes(q)||c.title.toLowerCase().includes(q)));
  if(clipSort)saved.reverse();
  $('clear').hidden=!query;
  const searchLabel=tab?'搜索片段、比赛 ID、英雄或战队':'搜索比赛 ID、英雄或战队';
  $('search').placeholder=searchLabel;
  $('search').setAttribute?.('aria-label',searchLabel);
  $('tabs').innerHTML=[['比赛录像',rows.length],['收藏片段',saved.length]].map(([label,count],i)=>
   `<button data-a="tab:${i}" aria-pressed="${tab===i}">${label}<small>${count}</small></button>`).join('')+
   `<button class="group sort" data-a="sort" aria-label="排序方式，当前${tab?clipSorts[clipSort]:sorts[sort]}">${I('swap')}${tab?clipSorts[clipSort]:sorts[sort]}</button>`;
  $('categories').innerHTML=filters.map((label,i)=>
   `<button data-a="filter:${i}" aria-pressed="${filter===i}">${label}</button>`).join('');
  let html=tab?saved.map(o=>clip(o,o.i)).join(''):rows.map(record).join('');
  if(!html){
   const body=filter===1&&!q&&!tab&&!matches.some(m=>m.mine>=0)
    ?'还没有识别到你的比赛。可设置 Steam ID，或在比赛菜单中选择「我玩的英雄」。'+btn('设置 Steam ID','settings','settings','wide')
    :q||filter?'没有找到匹配的'+(tab?'片段':'录像')+btn('清除筛选','reset','','wide'):
    '复盘时点收藏图标，保存当前时刻和观看视角。';
   html='<p class="empty">'+body+'</p>';
  }
  $('records').innerHTML=html;
  $('storage').textContent='本地录像 '+matches.length+' 场 · 占用 '+bytes(total);
 }
 function settings(){
  show('设置',`<label for="steam">我的 Steam ID</label>
   <p class="footnote">输入 17 位 Steam ID 或 Dota 2 好友 ID，多个账号用逗号分隔。账号只保存在本机，用来标出你玩的英雄。</p>
   <input class="field" autocomplete="off" autocapitalize="off" spellcheck="false" id="steam" maxlength="256" placeholder="Steam ID 或好友 ID" value="${esc(Review.accounts().join(', '))}">
   <p class="footnote" id="hint">旧录像缺少账号信息时，点比赛右上角的「…」手动指定英雄或重新解析。清空并保存可移除账号。</p>
   ${btn('保存','save','check','primary wide')}`);
 }
 function add(){
  show('添加录像',importOptions().map(importRow).join('')||'<p class="footnote">请在安卓版中导入比赛。</p>');
 }
 function menu(m){
  const k=m.id;
  let html=`<p class="footnote">${m.category} · ${result(m)} · ${fmt(m.duration)} · ${bytes(m.bytes)}</p>`;
  html+=row('report','赛后战报','总览、计分板、图表、明细与事件','report:'+k);
  if(m.last)html+=row('history','继续复盘',fmt(m.last.t)+' · '+(m.last.detail?hero(m,m.last.h):'全局局势'),'resume:'+k);
  html+=row('start','从头复盘','00:00','start:'+k);
  html+=row('target','我玩的英雄',m.mine>=0?hero(m,m.mine):'手动标记这场比赛','identify:'+k);
  if(D?.canImportOriginalReplay?.()&&D.startLibraryReparse){
   html+=row('folder','用本地文件重新解析','保留进度和收藏','reparse:'+k+':local');
   if(D.downloadReplay)html+=row('download','重新下载并解析','','reparse:'+k+':download');
  }
  if(D?.deleteLibraryReplay)html+=row('trash','删除录像','','delete:'+k,'dire');
  show('比赛 #'+m.id,html);
 }
 function identify(m){
  const choices=[0,1].map(j=>`<p class="${tone(j)}">${team(m,j)}</p><div class="picks">${m.heroNames.map((h,i)=>side(m,i)===j?
   `<button data-a="mark:${m.id}:${i}" aria-pressed="${m.mine===i}">${face(m,i)}<span>${hero(m,i)}</span></button>`:'').join('')}</div>`).join('');
  show('我玩的英雄',choices+btn('清除手动标记，按账号识别','mark:'+m.id+':-1','','wide'));
 }
 function options(){
  show('排序方式',Review.seg(tab?clipSorts:sorts,tab?clipSort:sort,'order'));
 }
 function play(m,p){remember();Review.play(m,{...p,from:'library'})}
 function action(a){
  const [cmd,k,arg]=a.split(':'),m=matches.find(d=>d.id===k);
  switch(cmd){
   case 'settings':return settings();
   case 'save':
    try{Review.setAccounts($('steam').value.split(/[,，\s、]+/))}
    catch(e){$('hint').textContent=e.message;$('hint').classList.add('dire');return}
    closeSheet();refresh();toast('已保存');return;
   case 'add':return add();
   case 'retry':return refresh();
   case 'local':case 'json':case 'download':
    closeSheet();remember();
    return D[{local:'importOriginalReplay',json:'importReplay',download:'downloadReplay'}[cmd]]();
   case 'sort':return options();
   case 'filter':filter=Number(k);break;
   case 'order':if(tab)clipSort=Number(k);else sort=Number(k);break;
   case 'tab':tab=Number(k);break;
   case 'reset':filter=0; // continue with clearing the search
   case 'clear':query='';$('search').value='';break;
   case 'menu':return menu(m);
   case 'identify':return identify(m);
   case 'mark':Review.mark(m,Number(arg));closeSheet();refresh();return;
   case 'open':return action((Review.lastMode(m)==='report'?'report:':'resume:')+k);
   case 'report':remember();location.href=R.reportUrl(m.id);return;
   case 'start':return play(m,{t:0});
   case 'resume':return play(m,m.last||{t:0});
   case 'clip':return play(bookmarks[k].m,bookmarks[k].c);
   case 'clipmenu':return show('收藏片段',row('play','回看 '+fmt(bookmarks[k].c.t),Review.viewLabel(bookmarks[k].c.v)+' · '+esc(bookmarks[k].c.title),'clip:'+k)+
    row('report','赛后战报','比赛 #'+bookmarks[k].m.id,'report:'+bookmarks[k].m.id)+row('trash','取消收藏','','remove:'+k,'dire'));
   case 'remove':Review.toggleClip(bookmarks[k].m,bookmarks[k].c);closeSheet();refresh();toast('已取消收藏');return;
   case 'reparse':
    closeSheet();remember();if(!D.startLibraryReparse(k,arg))toast('无法重新解析，请刷新录像库');return;
   case 'delete':return show('删除比赛 #'+m.id,'<p class="footnote">同时删除这场比赛的复盘进度和收藏片段。手机里的原始录像会保留。</p>'+
    '<div class="grid2">'+btn('取消','close')+btn('确认删除','confirm:'+k,'trash','dire')+'</div>');
   case 'confirm':
    if(!D.deleteLibraryReplay(k)){toast('删除失败，录像仍保留');return}
    Review.forget(m);closeSheet();refresh();toast('已删除');return;
   default:return;
  }
  closeSheet();render();topOfList();
 }
 function topOfList(){
  const banner=$('banner');
  $('lib').scrollTop=Math.min($('lib').scrollTop,banner.offsetTop+banner.offsetHeight);
 }
 async function init(){
  restore();
  $('page').innerHTML=`<div id="lib" class="scroll library"><header class="titleRow">
   <h1 class="group">${logo}录像库</h1><div class="group">${btn('设置','settings','settings','settings')}<span id="addEntry" hidden>${btn('添加录像','add','plus','primary add')}</span></div></header>
   <div id="banner"></div><div id="controls" hidden><div class="find">${I('search')}
   <input id="search" placeholder="搜索比赛 ID、英雄或战队" aria-label="搜索比赛 ID、英雄或战队" type="text" enterkeyhint="search">
   ${ico('close','clear','清空搜索').replace('<button','<button id="clear" hidden')}</div><div id="tabs"></div>
   <div id="categories" role="group" aria-label="比赛类型"></div></div>
   <div id="records"><p class="empty" role="status">正在读取录像…</p></div><p id="storage" hidden></p></div>`;
  $('search').value=query;
  $('search').addEventListener('input',e=>{query=e.target.value;render();topOfList()});
  $('search').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
  document.addEventListener('click',e=>{
   const a=e.target.closest('[data-a]')?.dataset.a;
   if(a)try{action(a)}catch(err){toast(err.message||'操作失败，请重试')}
  });
  Review.onBack(()=>{if(query||filter){action('reset');return true}if(tab){action('tab:0');return true}return false});
  window.addEventListener('pagehide',remember);
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
  await R.loadCatalog();
  refresh();$('lib').scrollTop=initialScroll;
 }
 init().catch(()=>{$('records').textContent='录像库读取失败，请重新打开。'});
})();
