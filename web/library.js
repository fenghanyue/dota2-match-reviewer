(()=> {
 const $=id=>document.getElementById(id);
 const D=globalThis.DotaAndroid, R=Replay;
 const date=new Intl.DateTimeFormat('zh-CN',{dateStyle:'medium',timeStyle:'short'});
 let matches=[], totalBytes=0, error='', deleting=null;
 const bytes=n=>{
  if(!Number.isFinite(n)||n<0)return '大小未知';
  if(n<1024)return n+' B';
  const unit=n>=1073741824?[1073741824,'GB']:n>=1048576?[1048576,'MB']:[1024,'KB'];
  return (n/unit[0]).toFixed(1)+' '+unit[1];
 };
 const formatDate=n=>Number.isFinite(n)&&n>0&&n<=8640000000000000?date.format(n):'时间未知';
 function node(tag,text,cls){
  const n=document.createElement(tag);
  if(text!==null)n.textContent=text;
  if(cls)n.className=cls;
  return n;
 }
 function link(text,href,cls){
  const a=node('a',text,'button'+(cls?' '+cls:''));a.href=href;return a;
 }
 function button(text,run,cls){
  const b=node('button',text,cls);b.onclick=run;return b;
 }
 function refresh(){
  try {
   if(typeof D?.replayLibrary!=='function')throw Error('需要在支持录像管理的安卓版中打开。');
   const result=JSON.parse(D.replayLibrary());
   if(!Array.isArray(result?.matches)||!Number.isFinite(result.totalBytes))throw Error('无法读取录像库，请重新打开。');
   matches=result.matches.filter(m=>R.validMatchId(m?.id)).sort((a,b)=>(b.importedAt??0)-(a.importedAt??0)||b.id.localeCompare(a.id));
   totalBytes=result.totalBytes;
  } catch(e){error=e.message||'录像库读取失败，请重新打开。'}
  render();
 }
 function reparse(id,mode){
  try{
   if(D.startLibraryReparse(id,mode)===false)throw Error();
  }catch{error='无法开始重新解析，请确认这场录像仍在录像库中。';render()}
 }
 function card(m){
  const article=node('article',null,'panel');
  article.append(node('h2','比赛 '+m.id));
  const score=node('div',null,'score');
  const winner=m.winner===2?'天辉胜利':m.winner===3?'夜魇胜利':'胜方未知';
  score.append(node('strong','天辉 '+(m.scores?.[0]??'—')+' : '+(m.scores?.[1]??'—')+' 夜魇'),node('span',winner,m.winner===2?'rad':m.winner===3?'dire':'muted'));
  article.append(score);
  const rosters=node('div',null,'rosters');
  const names=Array.isArray(m.heroNames)?m.heroNames:[];
  const teams=Array.isArray(m.teams)?m.teams:[];
  for(const [side,css,label] of [[2,'rad','天辉阵容'],[3,'dire','夜魇阵容']]){
   const roster=node('div',null,'roster '+css);
   roster.setAttribute('aria-label',label);
   const sideNames=names.filter((_,i)=>(teams[i]??(i<5?2:3))===side);
   roster.innerHTML=sideNames.map(n=>R.img('hero',n)).join('');
   rosters.append(roster);
  }
  article.append(rosters);
  const meta=node('p',null,'meta');
  meta.append(node('span','时长 '+(Number.isFinite(m.duration)?R.fmt(m.duration):'未知')),node('span','导入 '+formatDate(m.importedAt)),node('span',bytes(m.bytes)));
  article.append(meta);
  const actions=node('div',null,'actions');
  const report=R.reportUrl(m.id);
  const player=t=>R.libraryReplayUrl(m.id,t);
  const resume=Number.isFinite(m.resume)&&m.resume>0?m.resume:0;
  actions.append(link('赛后战报',report));
  if(resume)actions.append(link('继续复盘 '+R.fmt(resume),player(resume),'primary'),link('从头复盘',player(0)));
  else actions.append(link('从头复盘',player(0),'primary'));
  if(typeof D.startLibraryReparse==='function'&&D.canImportOriginalReplay?.()){
   actions.append(button('用本地文件重解析',()=>reparse(m.id,'local')));
   if(typeof D.downloadReplay==='function')actions.append(button('重新下载并解析',()=>reparse(m.id,'download')));
  }
  if(typeof D.deleteLibraryReplay==='function')actions.append(button('删除',()=>{
   deleting=m.id;
   $('deletePrompt').textContent='删除比赛 '+m.id+' 在 App 内的录像记录和复盘进度。手机上你原有的录像文件不会删除。';
   $('confirmDelete').showModal();
  },'danger'));
  article.append(actions);return article;
 }
 function render(){
  const q=$('search').value.trim(), found=/^\d*$/.test(q)?matches.filter(m=>m.id.includes(q)):[];
  const detail=error||(!matches.length?'录像库为空。下载或导入一场录像即可开始。':q&&!found.length?'没有符合该比赛 ID 的录像。':(q?'找到 '+found.length+' 场 · ':'')+'共 '+matches.length+' 场 · 占用 '+bytes(totalBytes));
  $('state').textContent=detail;
  $('records').replaceChildren(...found.map(card));
 }
 const on=(id,fn)=>{$(id).hidden=false;$(id).onclick=fn};
 if(typeof D?.downloadReplay==='function')on('download',()=>D.downloadReplay());
 if(D?.canImportOriginalReplay?.())on('importOriginal',()=>D.importOriginalReplay());
 if(D?.canImportReplay?.())on('import',()=>D.importReplay());
 if(typeof D?.exportOriginalReplay==='function')on('export',()=>D.exportOriginalReplay());
 $('actions').hidden=[...$('actions').children].every(b=>b.hidden);
 $('search').addEventListener('input',render);
 $('cancelDelete').onclick=()=>$('confirmDelete').close();
 $('confirmDelete').addEventListener('close',()=>{deleting=null});
 $('executeDelete').onclick=()=>{
  const id=deleting;
  $('confirmDelete').close();
  try{if(!id||D.deleteLibraryReplay(id)!==true)throw Error()}
  catch{error='删除失败，录像记录仍保留。';render();return}
  error='';refresh();
 };
 window.addEventListener('pageshow',e=>{if(e.persisted){error='';refresh()}});
 R.loadCatalog().then(refresh);
})();
