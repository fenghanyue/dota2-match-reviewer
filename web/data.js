const pathSource=new URLSearchParams(location.search).get('source')==='import'?'import':'data';
const Replay=(()=>{
 let pending,catalogPending,catalog;
 const kinds={hero:'heroes',item:'items',spell:'abilities'};
 const aliasKind={hero:'hero',item:'item',spell:'ability'};
 const owns=(obj,k)=>obj&&Object.prototype.hasOwnProperty.call(obj,k);
 function loadCatalog(){
  return catalogPending??=fetch('assets/catalog.json',{cache:'no-cache'}).then(r=>{
   if(!r.ok)throw Error('catalog');
   return r.json();
  }).then(value=>{
   if(value&&typeof value==='object'&&value.heroes&&value.items&&value.abilities)catalog=value;
  }).catch(()=>{ /* Older bundles and offline browsing can use packaged legacy paths. */ });
 }
 function get(){return pending??=Promise.all([loadCatalog(),fetch('/'+pathSource+'/replay.json').then(r=>{if(!r.ok)throw Error('录像数据读取失败（'+r.status+'）');return r.json()})]).then(([,replay])=>{
  if(!Array.isArray(replay.frames)||!replay.frames.length||!Array.isArray(replay.heroNames))throw Error('录像数据为空或格式不匹配');
  return replay;
 })}
 const alias={windranger:'windrunner',zeus:'zuus',windrunner:'windrunner',dragonknight:'dragon_knight',crystalmaiden:'crystal_maiden',nyxassassin:'nyx_assassin',legioncommander:'legion_commander',witchdoctor:'witch_doctor',queenofpain:'queenofpain'};
 const safe=x=>String(x??'').toLowerCase().replace(/^npc_dota_hero_/,'').replace(/^cdota_unit_hero_/,'').replace(/[^a-z0-9_]/g,'');
 const token=(m,x)=>{let k=safe(x);return m==='item'?k.replace(/^item_/,''):k};
 function canonical(m,x){
  const k=token(m,x);
  if(!k)return '';
  let map=catalog?.aliases?.[aliasKind[m]];
  let known=owns(map,k)?map[k]:undefined;
  if(typeof known==='string'&&/^[a-z0-9_]{1,96}$/.test(known))return known;
  return m==='hero'&&owns(alias,k)?alias[k]:k;
 }
 const key=x=>canonical('hero',x);
 const meta=(m,k)=>owns(catalog?.[kinds[m]],k)?catalog[kinds[m]][k]:null;
 const hNames={windrunner:'风行者',zuus:'宙斯',dragon_knight:'龙骑士',techies:'炸弹人',enchantress:'魅惑魔女',spectre:'幽鬼',sniper:'狙击手',slardar:'斯拉达',crystal_maiden:'水晶室女',nyx_assassin:'司夜刺客',legion_commander:'军团指挥官',invoker:'祈求者',juggernaut:'剑圣',rubick:'拉比克',nevermore:'影魔',magnataur:'马格纳斯',abaddon:'亚巴顿',drow_ranger:'卓尔游侠',ringmaster:'百戏大王',shadow_demon:'暗影恶魔',lich:'巫妖',lion:'莱恩',skywrath_mage:'天怒法师',sven:'斯温',axe:'斧王',tiny:'小小',viper:'冥界亚龙',tusk:'巨牙海民',earthshaker:'撼地者',storm_spirit:'风暴之灵',queenofpain:'痛苦女王',pudge:'帕吉',shadow_shaman:'暗影萨满',ember_spirit:'灰烬之灵',faceless_void:'虚空假面',phantom_assassin:'幻影刺客'};
 const itemNames={wraith_band:'怨灵系带',magic_wand:'魔棒',boots:'速度之靴',tango:'树之祭祀',blink:'闪烁匕首',black_king_bar:'黑皇杖',power_treads:'动力鞋',bottle:'魔瓶',circlet:'头环',branches:'铁树枝干',slippers:'敏捷便鞋',quelling_blade:'补刀斧',ward_observer:'侦察守卫'};
 const spellNames={windrunner_shackleshot:'束缚击',windrunner_powershot:'强力击',windrunner_windrun:'风行',windrunner_focusfire:'集中火力',legion_commander_overwhelming_odds:'压倒性优势',legion_commander_press_the_attack:'强攻',legion_commander_duel:'决斗',zuus_lightning_bolt:'雷击',zuus_arc_lightning:'弧形闪电'};
 const effect={modifier_legion_commander_intimidate_slow:['减速','legion_commander_overwhelming_odds'],modifier_windrunner_windrun:['风行','windrunner_windrun'],modifier_stunned:['眩晕',null],modifier_silence:['沉默',null],modifier_item_black_king_bar_immune:['减益免疫','item_black_king_bar'],modifier_item_dustofappearance:['显影','item_dust'],modifier_windrunner_shackle_shot:['束缚','windrunner_shackleshot'],modifier_legion_commander_duel:['决斗','legion_commander_duel']};
 const defaultNames={hero:hNames,item:itemNames,spell:spellNames};
 function label(m,x){
  const k=canonical(m,x);
  const n=meta(m,k)?.name;
  return (typeof n==='string'&&n.trim()?n.trim():null)??(owns(defaultNames[m],k)?defaultNames[m][k]:null)
   ??(k?k.replaceAll('_',' '):m==='hero'?'未知英雄':m==='item'?'装备未知':'技能未知');
 }
 const name=x=>label('hero',x),item=x=>label('item',x),spell=x=>label('spell',x);
 const fmt=t=>{if(!Number.isFinite(t))return '—';let n=Math.abs(Math.floor(t));return(t<0?'−':'')+String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')};
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 function asset(m,x){
  if(!owns(kinds,m))return null;
  const k=canonical(m,x);
  if(!k||!(/^[a-z0-9_]{1,96}$/.test(k)))return null;
  if(!catalog)return 'assets/'+m+'-'+k+'.png';
  const path=meta(m,k)?.icon;
  return typeof path==='string'&&/^assets\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:png|webp|jpe?g|svg)$/.test(path)?path:null;
 }
 function emptyArt(m,cls='',unknown=false){
  const alt=unknown?'状态未知':m==='item'?'空装备栏':'空技能栏';
  return '<span class="replay-art '+(unknown?'unknown-art':'empty-art')+(cls?' '+esc(cls):'')+'" role="img" aria-label="'+alt+'" title="'+alt+'">'+(unknown?'<span class="art-caption" aria-hidden="true">?</span>':'')+'</span>';
 }
 function img(m,x,cls='',alt=''){
  if(!token(m,x))return emptyArt(m,cls,m==='hero');
  const n=alt||label(m,x), path=asset(m,x);
  const short=Array.from(n).slice(0,/^[\x00-\x7f]+$/.test(n)?9:5).join('');
  const caption='<span class="art-caption" aria-hidden="true">'+esc(short)+'</span>';
  return '<span class="replay-art'+(path?'':' missing-art')+(cls?' '+esc(cls):'')+'" role="img" aria-label="'+esc(n)+'" title="'+esc(n)+'">'
    +(path?'<img src="'+esc(path)+'" alt="" onerror="this.parentElement.classList.add(&quot;missing-art&quot;)">':'')+caption+'</span>';
 }
 // Old schema-1 exports have no neutral fields. Omit the row instead of implying the slots were empty.
 function neutralIcons(values, interactive=false, cooldowns=[]){
  if(!Array.isArray(values))return '';
  const contents=['中立装备','附魔'].map((kind,j)=>{
   const key=values[j]; if(typeof key!=='string'||!token('item',key))return '';
   const cd=cooldowns[j], show=interactive&&Number.isFinite(cd)&&cd>0;
   const desc=kind+'：'+item(key)+(show?' · 冷却 '+cd.toFixed(1)+' 秒':'');
   return interactive
    ?'<button type="button" class="slot" data-label="'+esc(desc)+'" aria-label="'+esc(desc)+'">'+img('item',key,'',desc)+(show?'<em>'+cd.toFixed(1)+'</em>':'')+'</button>'
    :img('item',key,'',desc);
  }).join('');
  if(!contents)return '';
  return interactive
   ?'<div class="neutral-gear"><div class="lbl">中立装备与附魔</div><div class="slots">'+contents+'</div></div>'
   :'<span class="neutral-inline" aria-label="中立装备与附魔">'+contents+'</span>';
 }
 // Keep the live slot order. These named entries are engine placeholders, even
 // though Valve assigns them artwork; the real invoked/stolen/devoured spell
 // uses its own key as soon as it occupies the slot.
 const abilityPlaceholders=new Set(['invoker_empty1','invoker_empty2','rubick_empty1','rubick_empty2',
  'doom_bringer_empty1','doom_bringer_empty2','ringmaster_empty_souvenir']);
 function cooldownSlots(rows){
  if(!Array.isArray(rows))return rows;
  return rows.filter(row=>{
   const k=canonical('spell',Array.isArray(row)?row[0]:row);
   return k && !abilityPlaceholders.has(k) && !k.startsWith('special_bonus') &&
    !k.startsWith('generic_hidden') && !k.startsWith('ability_') && k!=='attribute_bonus' &&
    !meta('spell',k)?.innatePassive;
  });
 }
 // This projection matches the padded 2400x2259 7.42 artwork. Keep the
 // established schematic coordinates if the replay build has no known map.
 const dota742=Object.freeze({image:'assets/map.jpg',label:'7.42 底图',
  project:(x,y)=>[((2400-2259)/2+(x-7487)/18322*2259)/24,(1-(y-7693)/18322)*100]});
 function replayMap(replay,bundled){
  const build=replay?.mapBuild;
  if(build==='dota_v7053'||build==='dota_v7054'||(bundled&&build==null))return dota742;
  return null;
 }
 const schematicPosition=dota742.project;
 const frameIndex=(arr,s)=>{let l=0,r=arr.length;while(l<r){let m=(l+r)>>1;if(arr[m][1]<=s)l=m+1;else r=m}return Math.max(0,l-1)};
 const visible=(row,side)=>{if(!row)return null;if(side==='all')return true;let b=side==='rad'?1:2;if(!Number.isFinite(row[7])||(row[7]&(b<<2))===0)return null;return !!(row[7]&b)};
 const url=t=>'replay.html?t='+encodeURIComponent(t)+(pathSource==='import'?'&source=import':'');
 return {get,key,safe,name,item,spell,fmt,esc,asset,img,emptyArt,neutralIcons,cooldownSlots,replayMap,schematicPosition,frameIndex,visible,url,effect,source:pathSource};
})();
