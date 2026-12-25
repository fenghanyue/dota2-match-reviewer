const pathSource=new URLSearchParams(location.search).get('source')==='import'?'import':'data';
const Replay=(()=>{
 let pending;
 function get(){return pending??=fetch('/'+pathSource+'/replay.json').then(r=>{if(!r.ok)throw Error('录像数据读取失败（'+r.status+'）');return r.json()}).then(replay=>{
  if(!Array.isArray(replay.frames)||!replay.frames.length||!Array.isArray(replay.heroNames))throw Error('录像数据为空或格式不匹配');
  return replay;
 })}
 const alias={windranger:'windrunner',zeus:'zuus',windrunner:'windrunner',dragonknight:'dragon_knight',crystalmaiden:'crystal_maiden',nyxassassin:'nyx_assassin',legioncommander:'legion_commander',witchdoctor:'witch_doctor',queenofpain:'queenofpain'};
 const safe=x=>String(x??'').toLowerCase().replace(/^npc_dota_hero_/,'').replace(/^cdota_unit_hero_/,'').replace(/[^a-z0-9_]/g,'');
 const key=x=>{let k=safe(x);return alias[k]??k};
 const hNames={windrunner:'风行者',zuus:'宙斯',dragon_knight:'龙骑士',techies:'炸弹人',enchantress:'魅惑魔女',spectre:'幽鬼',sniper:'狙击手',slardar:'斯拉达',crystal_maiden:'水晶室女',nyx_assassin:'司夜刺客',legion_commander:'军团指挥官',invoker:'祈求者',juggernaut:'剑圣',rubick:'拉比克',nevermore:'影魔',magnataur:'马格纳斯',abaddon:'亚巴顿',drow_ranger:'卓尔游侠',ringmaster:'百戏大王',shadow_demon:'暗影恶魔',lich:'巫妖',lion:'莱恩',skywrath_mage:'天怒法师',sven:'斯温',axe:'斧王',tiny:'小小',viper:'冥界亚龙',tusk:'巨牙海民',earthshaker:'撼地者',storm_spirit:'风暴之灵',queenofpain:'痛苦女王',pudge:'帕吉',shadow_shaman:'暗影萨满',ember_spirit:'灰烬之灵',faceless_void:'虚空假面',phantom_assassin:'幻影刺客'};
 const itemNames={wraith_band:'怨灵系带',magic_wand:'魔棒',boots:'速度之靴',tango:'树之祭祀',blink:'闪烁匕首',black_king_bar:'黑皇杖',power_treads:'动力鞋',bottle:'魔瓶',circlet:'头环',branches:'铁树枝干',slippers:'敏捷便鞋',quelling_blade:'补刀斧',ward_observer:'侦察守卫'};
 const spellNames={windrunner_shackleshot:'束缚击',windrunner_powershot:'强力击',windrunner_windrun:'风行',windrunner_focusfire:'集中火力',legion_commander_overwhelming_odds:'压倒性优势',legion_commander_press_the_attack:'强攻',legion_commander_duel:'决斗',zuus_lightning_bolt:'雷击',zuus_arc_lightning:'弧形闪电'};
 const effect={modifier_legion_commander_intimidate_slow:['减速','legion_commander_overwhelming_odds'],modifier_windrunner_windrun:['风行','windrunner_windrun'],modifier_stunned:['眩晕',null],modifier_silence:['沉默',null],modifier_item_black_king_bar_immune:['减益免疫','item_black_king_bar'],modifier_item_dustofappearance:['显影','item_dust'],modifier_windrunner_shackle_shot:['束缚','windrunner_shackleshot'],modifier_legion_commander_duel:['决斗','legion_commander_duel']};
 const name=x=>{const k=key(x);return hNames[k]??(k?k.replaceAll('_',' '):'未知')};
 const item=x=>itemNames[safe(x).replace(/^item_/,'')]??safe(x).replace(/^item_/,'').replaceAll('_',' ');
 const spell=x=>spellNames[safe(x)]??safe(x).replaceAll('_',' ');
 const fmt=t=>{if(!Number.isFinite(t))return '—';let n=Math.abs(Math.floor(t));return(t<0?'−':'')+String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')};
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const icons={hero:'',item:'',spell:''};
 function asset(m,k){let n=m==='hero'?key(k):safe(k);if(m==='item')n=n.replace(/^item_/,'');return n?'assets/'+m+'-'+n+'.png':'assets/empty.svg'}
 const img=(m,k,cls='',alt='')=>'<img '+(cls?'class="'+esc(cls)+'" ':'')+'src="'+asset(m,k)+'" alt="'+esc(alt)+'" onerror="this.onerror=null;this.src=\'assets/empty.svg\'">';
 const frameIndex=(arr,s)=>{let l=0,r=arr.length;while(l<r){let m=(l+r)>>1;if(arr[m][1]<=s)l=m+1;else r=m}return Math.max(0,l-1)};
 const visible=(row,side)=>{if(!row)return null;if(side==='all')return true;let b=side==='rad'?1:2;if(!Number.isFinite(row[7])||(row[7]&(b<<2))===0)return null;return !!(row[7]&b)};
 const url=t=>'replay.html?t='+encodeURIComponent(t)+(pathSource==='import'?'&source=import':'');
 return {get,key,safe,name,item,spell,fmt,esc,asset,img,frameIndex,visible,url,effect,source:pathSource};
})();
