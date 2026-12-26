const ReportPlayers = (function(){
'use strict';
const {img,neutralIcons,fmt,esc,item,spell,key,emptyArt}=Replay;
const {I,teamIcon,seg,btn,kv,show}=Review;
const list=a=>Array.isArray(a)?a:[];
const valid=Number.isFinite;
const itemKey=x=>Replay.safe(Array.isArray(x)?x[0]:x).replace(/^item_/,'');
const supplies=['ward_observer','ward_sentry','smoke_of_deceit','dust'];
const labels=['装备','经济','战斗','辅助','加点','天赋'];
const panels=['概况','出装','加点','交手'];
const metrics=[[],[['net','净资产'],['gpm','GPM'],['xpm','XPM'],['lh','正补']],
  [['damage','英雄伤害'],['towerDamage','塔伤'],['healing','治疗']],
  [['supportGold','辅助支出'],['obs','插假眼'],['sen','插真眼'],['deward','排眼']],[],[]];
const attribute='special_bonus_attributes';
const isTalent=k=>k.startsWith('special_bonus_')&&k!==attribute;
const clock=t=>t<0?'赛前':fmt(t);
function build(data,meta,duration){
  const final=data.frames.slice().reverse().find(f=>data.heroNames.every((_,i)=>f?.[2]?.[i]))?.[2]??data.frames.at(-1)?.[2];
  const rate=value=>valid(value)&&value>=0&&duration>0 ? Math.floor(value*60/duration) : null;
  return data.heroNames.map((hero,i)=>{
    const team=data.teams?.[i]??(i<5?2:3);
    const f=list(final?.[i]), s=list(data.summary?.[i]);
    const m=list(meta.players).find(p=>p?.team===team&&key(p.hero)===key(hero))??{};
    const gear=list(m.items?.length?m.items:s[12]??f[8]).slice(0,9).map(itemKey);
    const [obs,sen,deward,supportGold,smokes]=list(data.support?.[i]);
    const purchases=Array.isArray(data.purchases)?data.purchases.filter(e=>
      Array.isArray(e)&&e[2]===i&&typeof e[3]==='string'&&valid(e[1])&&e[1]<=duration
    ).map(e=>[e[1],itemKey(e[3])]).filter(e=>e[1]):null;
    const nick=data.playerNames?.[i];
    const nickname=typeof nick==='string'?nick.slice(0,128).trim():'';
    return {hero,nickname,side:team===3?1:0,level:m.level??s[0]??f[6],
      k:m.k??s[1]??f[12],d:m.d??s[2]??f[13],a:m.a??s[3]??f[14],net:m.net??s[4]??f[10],
      lh:m.lh??s[5]??f[15],dn:m.dn??s[6]??f[16],damage:m.damage??s[9],
      towerDamage:m.towerDamage??s[10],healing:m.healing??s[11],
      gpm:m.gpm??rate(s[7]),xpm:m.xpm??rate(s[8]),derived:(!valid(m.gpm)&&valid(rate(s[7])))||(!valid(m.xpm)&&valid(rate(s[8]))),
      items:gear,neutral:s[13]??f[19],obs,sen,deward,supportGold,smokes,purchases,
      counts:supplies.map(k=>purchases?.filter(e=>e[1]===k).length)};
  });
}
function create({data,players,scores,mine,person,heroName,face,kda,money,num,side,sides}){
  const history=new Map();
  let profile=null;
  const hits=p=>num(p.lh)+' / '+num(p.dn);
  const orbs=new Map([['quas','冰'],['wex','雷'],['exort','火']]);
  function aghanim(i,shard,expanded){
    const p=players[i],invoker=key(p.hero)==='invoker';
    const kind=shard?'shard':'scepter',name=shard?'魔晶':'神杖';
    const icon=shard?'aghanims_shard':'ultimate_scepter';
    const buffs=data.permanentBuffs?.[i];
    const consumed=list(buffs).some(e=>Array.isArray(e)&&e[0]===(shard?'aghanims_shard':'ultimate_scepter_2')&&e[1]===1);
    let state=list(data.aghanimUpgrades?.[i])[shard?1:0];
    // Old exports can establish consumption or an ordinary main-slot
    // Scepter. Invoker must activate his upgrade separately.
    if(state==null){
      if(consumed)state='active';
      else if(!shard&&p.items.slice(0,6).includes(icon))state=invoker?null:'active';
      else if(Array.isArray(buffs)&&(shard||p.items.length>=6))state='none';
    }
    const element=invoker&&orbs.get(state);
    const status=(element||state==='active')?'on':state==='none'?'off':'unknown';
    const mark=element||(status==='unknown'||(invoker&&status==='on')?'?':'');
    let label=name+(status==='unknown'?'状态未知':status==='off'?'未生效':'已生效');
    if(!shard&&consumed&&status==='on')label='已吸收神杖';
    if(invoker&&status==='on')label+=element?' · '+element+'系':' · 分系未记录';
    const lamp=`<span class="aghLight ${status}" data-kind="${kind}">${img('item',icon,'',label)}`+
      (mark?`<b aria-hidden="true" class="${element?state:'uncertain'}">${mark}</b>`:'')+'</span>';
    return expanded?`<span class="aghDetail ${status}">${lamp}${label}</span>`:lamp;
  }
  const gear=(i,interactive=false)=>{
    const {items,neutral}=players[i];
    if(!interactive){
      const group=(offset,count)=>Array.from({length:count},(_,n)=>offset+n<items.length?
        img('item',items[offset+n]):emptyArt('item','',true)).join('');
      return `<span class="gearMain" role="group" aria-label="主栏">${group(0,6)}</span>
        <span class="gearBag" role="group" aria-label="背包">${group(6,3)}</span>
        ${neutralIcons(neutral)||'<span class="neutral-inline"></span>'}
        <span class="gearAgh">${aghanim(i,false,false)}${aghanim(i,true,false)}</span>`;
    }
    const slots=(a,offset)=>a.map((k,j)=>k
      ?`<button data-a="item:${i}:${offset+j}" aria-label="${esc(item(k))}">${img('item',k)}</button>`:img('item',k)).join('');
    const main=slots(items.slice(0,6),0)||emptyArt('item','',true);
    const pack=items.length>6?`<div class="packline"><small>背包</small>${slots(items.slice(6),6)}</div>`:'';
    return main+pack+neutralIcons(neutral,true);
  };
  function permanent(i,expanded=false){
    const entries=data.permanentBuffs?.[i];
    if(!Array.isArray(entries))return '';
    const chips=[];
    for(const pair of entries){
      if(!Array.isArray(pair))continue;
      const [k,v]=pair;
      if(!Number.isInteger(v)||v<=0)continue;
      let icon,label;
      if(k==='moon_shard'){icon=img('item',k);label='已消耗银月之晶'}
      else if(k==='duel_damage'){
        icon=img('spell','legion_commander_duel');label='决斗攻击力 +'+v;
      }else if(k==='int_stolen'){
        icon=Replay.asset('spell','silencer_brain_drain')?img('spell','silencer_brain_drain'):img('hero',players[i].hero);
        label='窃取智力 +'+v;
      }else if(k==='flesh_heap'){
        icon=img('spell','pudge_innate_graft_flesh');label='腐肉堆积 '+v+' 层';
        // The 7.42 feed gives 2 strength per stack and a ×1.5 talent.
        if(key(players[i].hero)==='pudge'&&['dota_v7053','dota_v7054'].includes(data.mapBuild)&&
           list(data.skillUpgrades).some(e=>e?.[2]===i)){
          const bonus=upgrades(i).some(([,id])=>id==='special_bonus_unique_pudge_1');
          label+=' · 力量 +'+v*(bonus?3:2);
        }
      }else continue;
      chips.push('<span class="permanent">'+icon+label+'</span>');
    }
    return chips.length?'<div class="permanentList">'+(expanded?'<small>永久增益</small>':'')+chips.join('')+'</div>':'';
  }
  function totals(n,field){
    const a=players.filter(p=>p.side===n).map(p=>p[field]);
    return a.length&&a.every(valid)?a.reduce((s,v)=>s+v,0):null;
  }
  function tables(board=-1,metric=0,sort=false){
    const overview=board<0, equip=board===0;
    const [field,label]=metrics[board]?.[metric]??['net','净资产'];
    const limit=Math.max(1,...players.map(p=>valid(p[field])?p[field]:0));
    function player(i){
      const p=players[i],values=kda(p)+`<span class="num goldtext">${money(p.net)}</span>`;
      if(overview)return `<button class="player ${i===mine?'myRow':''}" data-a="player:${i}">${person(i,false,false,true)}<span class="num muted">${num(p.level)}</span>${values}</button>`;
      if(equip)return `<button class="boardline" data-a="player:${i}">
        <div class="between">${person(i,true,false,true)}<span class="group">${values}</span></div>
        <div class="gear">${gear(i)}</div>${permanent(i)}</button>`;
      const bar=valid(p[field])?`<div class="statBar"><i style="width:${Math.max(0,p[field]/limit*100)}%"></i></div>`:'';
      const cells=board===1?metrics[board].filter(([k])=>k!==field).map(([k,label])=>
        k==='lh'?['正反补',hits(p)]:[label,num(p[k])])
        :metrics[board].filter(([k])=>k!==field).map(([k,label])=>[label,num(p[k])]);
      return `<button class="boardline statRow" data-a="player:${i}">
        <div class="between">${person(i)}<strong class="num">${num(p[field])}</strong></div>
        ${bar}<div class="between muted sub stats">${cells.map(([k,v])=>`<span>${k} <strong class="num">${v}</strong></span>`).join('')}</div>
        ${board===3?`<div class="supply">${supplies.map((k,j)=>`<span>${img('item',k)} ${num(p.counts[j])}</span>`).join('')}<small>开雾 ${num(p.smokes)}</small></div>`:''}</button>`;
    }
    return sides.map((title,n)=>{
      const indices=players.map((_,i)=>i).filter(i=>players[i].side===n);
      if(sort&&!overview&&!equip)indices.sort((a,b)=>(players[b][field]??-1)-(players[a][field]??-1));
      const head=overview||equip?`<span>${overview?'等级':''}</span><span>K/D/A</span><span>净资产</span>`:
        `<span class="statLabel">${label}${['gpm','xpm'].includes(field)?'':' · 合计 '+num(totals(n,field))}</span>`;
      return `<div class="teamTable side${n}"><div class="thead"><b class="group">${teamIcon(n)}${esc(data.teamTags?.[n]||title)}</b>${head}</div>
        ${indices.map(player).join('')}</div>`;
    }).join('');
  }
  function board(state){
    const {board,metric,sort}=state;
    const nav=seg(labels,board,'board');
    if(board===4)return nav+skillBoard();
    if(board===5)return nav+talentBoard();
    let tips='';
    if(board===0&&(!Array.isArray(data.permanentBuffs)||!Array.isArray(data.playerNames)))
      tips='旧录像缺少昵称或永久增益，可在录像库选择「…」重新解析。';
    else if(board===0&&!Array.isArray(data.aghanimUpgrades)&&players.some(p=>key(p.hero)==='invoker'))
      tips='旧录像缺少祈求者的神杖、魔晶分系，可在录像库选择「…」重新解析。';
    if(board===1&&players.some(p=>p.derived))tips='GPM / XPM 由录像累计金币和经验按比赛时长估算。';
    if(board===3)tips=Array.isArray(data.purchases)?'图标为假眼、真眼、雾、粉的购买次数，开雾按实际使用统计。':'旧录像缺少购买记录，重新解析原始录像可补齐。';
    return nav+(board>0?`<div class="statChoices">
      ${metrics[board].map(([,label],j)=>`<button data-a="metric:${j}" aria-pressed="${j===metric}">${label}</button>`).join('')}
      <button aria-pressed="${sort}" data-a="sortStats" aria-label="队内按数值降序">${I('swap')}${sort?'降序':'默认'}</button></div>`:'')+
      (tips?`<p class="chartnote">${tips}</p>`:'')+tables(board,metric,sort);
  }
  function summary(i){
    const p=players[i],total=scores[p.side];
    const rate=valid(total)&&total>0&&valid(p.k)&&valid(p.a)?Math.round(100*(p.k+p.a)/total)+'%':'—';
    const stats=[['正补 / 反补',hits(p)],[p.derived?'GPM / XPM · 录像估算':'GPM / XPM',num(p.gpm)+' / '+num(p.xpm)],
      ['英雄伤害',num(p.damage)],['建筑伤害',num(p.towerDamage)],['英雄治疗',num(p.healing)],['参战率',rate]];
    return `<div class="itemlist">${gear(i,true)}</div>
      <div class="aghDetails">${aghanim(i,false,true)}${aghanim(i,true,true)}</div>${permanent(i,true)}
      <div class="profileStats">${stats.map(([k,v])=>kv(k,v)).join('')}</div>
      <div class="detailsline">${btn('击杀 '+num(p.k)+' 次','kill:'+i,'cross')+btn('阵亡 '+num(p.d)+' 次','death:'+i,'history','primary')}</div>
      <div class="detailsline">${btn('个人走势','personal:'+i,'curve')+btn('伤害明细','damage:'+i,'board')}</div>`;
  }
  function matchups(i){
    const all=Review.filterEvents(data,{focus:i,filter:'all'}).filter(e=>e[2]==='death'&&!e.aegis);
    const recorded=(a,b)=>all.filter(e=>e.credit===a&&e.target===b).length;
    const matrix=data.killsByOpponent;
    const complete=Array.isArray(matrix)&&matrix.length===players.length&&matrix.every((row,k)=>
      Array.isArray(row)&&row.length===players.length&&row.every((n,j)=>Number.isInteger(n)&&n>=0&&
      (players[k].side!==players[j].side||n===0))&&row.reduce((v,n)=>v+n,0)===players[k].k);
    const count=(a,b)=>complete?matrix[a][b]:recorded(a,b);
    const row=(hero,w,l,action)=>`<button class="versus" ${action&&w+l?`data-a="${action}"`:'disabled'}>${hero}<b class="rad">${w}</b><b class="dire">${l}</b>${action&&w+l?I('next'):''}</button>`;
    const unknown=complete&&valid(players[i].d)?Math.max(0,players[i].d-matrix.reduce((s,r)=>s+r[i],0)):
      all.filter(e=>e.target===i&&e.credit<0).length;
    return `<div class="versus muted"><span>对手</span><span>击杀</span><span>被杀</span></div>`+
      players.map((p,j)=>p.side===players[i].side?'':row(person(j),count(i,j),count(j,i),recorded(i,j)+recorded(j,i)?`duel:${i}:${j}`:null)).join('')+
      (unknown?row('其他单位或未归属',0,unknown,null):'')+
      `<p class="footnote">点对手回看双方击杀。${complete?'次数取自赛后结算，仅可回看能确认归属的事件。':'按能确认归属的事件统计。'}破盾单独记录。</p>`;
  }
  function upgrades(i){
    if(history.has(i))return history.get(i);
    const out=[];
    if(skillsRecorded){
      for(const e of data.skillUpgrades){
        if(e?.[2]===i&&valid(e[1])&&typeof e[3]==='string'&&e[3]&&Number.isInteger(e[4])&&e[4]>0)
          out.push([e[1],e[3],e[4]]);
      }
    }else{
      // Only count observed increases of the same continuously present skill.
      // An invoked, stolen or newly exposed ability is not a level-up.
      let previous=new Map();
      const peak=new Map();
      for(const [,t,rows] of data.frames){
        const current=new Map();
        for(const a of Replay.cooldownSlots(list(rows?.[i]?.[9]))){
          if(!Array.isArray(a)||!Number.isInteger(a[1])||typeof a[0]!=='string'||!a[0]||a[0].startsWith('special_bonus_'))continue;
          const [k,v]=a;
          if(previous.has(k)&&previous.get(k)===v-1&&v>(peak.get(k)??0)&&valid(t))out.push([t,k,v]);
          current.set(k,v);
          peak.set(k,Math.max(v,peak.get(k)??0));
        }
        previous=current;
      }
    }
    out.sort((a,b)=>a[0]-b[0]);
    history.set(i,out);
    return out;
  }
  function point(i,t,icon,title,note,more=''){
    const label=`<time>${clock(t)}</time>${icon}<span class="fill">${esc(title)}</span><small>${esc(note)}</small>`;
    const desc=more?`<details><summary class="group">${label}${I('down')}</summary>${more}</details>`:`<div class="group">${label}</div>`;
    return `<div class="buildStep">${desc}${btn('看这波','at:'+i+':'+Math.max(0,t),'','eqJump')}</div>`;
  }
  // One level can have a normal upgrade and a talent. Order the actions
  // independently, and match talent branches by key, never by pick index.
  const skillsRecorded=Array.isArray(data.skillUpgrades)&&data.skillUpgrades.length>0;
  const catalog=typeof TalentData==='undefined'?null:TalentData;
  const trees=new Map();
  function talentInfo(i){
    if(trees.has(i))return trees.get(i);
    const picks=upgrades(i).filter(([,k])=>isTalent(k));
    const tree=['dota_v7053','dota_v7054'].includes(data.mapBuild)?catalog?.tree(key(players[i].hero))||[]:[];
    const branches=new Map();
    for(const [level,left,right] of tree){
      const pair=[left,right];
      pair.forEach((choice,j)=>{
        if(!choice?.key)return;
        const index=picks.findIndex(([,k])=>k===choice.key);
        const other=picks.findIndex(([,k])=>k===pair[1-j]?.key);
        branches.set(choice.key,{...choice,level,other:pair[1-j],side:j?'右':'左',t:picks[index]?.[0],later:other>=0&&other<index});
      });
    }
    const extra=picks.filter(([,k])=>!branches.has(k));
    const result={tree,branches,extra,picks};
    trees.set(i,result);
    return result;
  }
  function talentName(k,branch){
    if(branch?.name)return branch.name;
    const text=spell(k).replace(/[+-]?\{[^}]*\}[%秒s]?/g,'').trim();
    return (text||'天赋')+'（数值未知）';
  }
  function otherOption(i,b){
    if(!b?.other)return '';
    const other=talentInfo(i).branches.get(b.other.key);
    if(!other)return '';
    const status=valid(other.t)?(other.later?'后补 ':'已选 ')+clock(other.t):'未选';
    return `<p class="otherTalent">${other.side}侧 · ${esc(other.name)} <small>${status}</small></p>`;
  }
  function skill(i,[t,k,v]){
    const b=talentInfo(i).branches.get(k);
    const talent=isTalent(k),attr=k===attribute;
    const title=talent?talentName(k,b):attr?'属性提升':spell(k);
    const note=talent?(b?.later?'后补':'天赋'):v+' 级';
    const icon=talent?`<span class="talent">${b?b.level+b.side:'天赋'}</span>`:
      attr?'<span class="talent attr">＋</span>':img('spell',k);
    return {t,k,v,b,title,note,icon,talent,attr};
  }
  function skillList(i){
    const hint=skillsRecorded?'按学习时间排列，点天赋查看另一侧。':
      '旧录像只显示可确认的升级。重新解析原始录像可补齐天赋和属性点。';
    return `<p class="footnote">${hint}</p>`+(upgrades(i).map(event=>{
      const s=skill(i,event);
      return point(i,s.t,s.icon,s.title,s.note,otherOption(i,s.b));
    }).join('')||'<p class="empty">没有可确认的升级记录</p>');
  }
  function showSkills(i,rows){
    if(!rows?.length)return;
    const body=rows.map(({t,title,icon,note,b})=>{
      const label=b?`${b.level} 级天赋 · ${b.side}侧${b.later?' · 后补':' · 已选'}`:note;
      return `<section class="eqDetail learnDetail">
        <div class="group">${icon}<div><small>${label}</small><b>${esc(title)}</b></div></div>
        ${otherOption(i,b)}
        <div class="between eqWhen"><span>学习时间 <time>${clock(t)}</time></span>
        ${btn('看这波','watchSkill:'+i+':'+Math.max(0,t),'play','eqJump')}</div>
      </section>`;
    }).join('');
    show(heroName(i)+' · '+(rows.length===1&&rows[0].talent?'天赋选择':'加点记录'),body);
  }
  // Use two lanes before stacking. Equal timestamps retain separate records,
  // including multiple attribute points and a talent learned in the same tick.
  let route;
  const clusters=[];
  function skillPoints(i,scale,pad){
    const groups=clusters[i]=[];
    for(const event of upgrades(i)){
      const s=skill(i,event),x=Math.round(Math.max(0,s.t)*scale);
      const last=groups.at(-1);
      if(groups.length>1&&x-groups.at(-2).x<30){
        last.items.push(s);
        if(s.talent&&!last.cover.talent){last.cover=s;last.x=x}
      }else{
        const close=last&&x-last.x<30;
        if(close&&!last.lane)last.lane=1;
        groups.push({x,items:[s],cover:s,lane:close?3-last.lane:0});
      }
    }
    return groups.map(({x,items,cover:s,lane},j)=>{
      const many=items.length>1;
      const hint=items.map(v=>clock(v.t)+' '+v.title+' '+v.note).join('，');
      const art=s.talent?s.icon:`<span class="routeIcon">${s.icon}<b>${s.v}</b></span>`;
      return `<button class="routePoint lane${lane}${many?' stacked':''}" style="left:${pad+x}px"
        data-a="skillGroup:${i}:${j}" aria-label="${heroName(i)} ${esc(hint)}">${art}</button>`;
    }).join('');
  }
  function skillBoard(){
    const note=skillsRecorded?'点图标查看加点详情，黄加号为属性点。':'旧录像仅显示可确认的技能升级。重新解析原始录像可补齐天赋和属性。';
    const heading=`<p class="routeHint">${note}</p>`;
    if(!players.some((_,i)=>upgrades(i).length))return heading+'<p class="empty">没有可确认的加点记录</p>';
    route??=EquipmentTimeline.clock({players,duration:data.duration,face,heroName,skills:true,points:skillPoints});
    return heading+'<div class="equipment skillRoute">'+route.html()+'</div>';
  }
  function learn(i,index){
    const event=upgrades(i)[index];
    if(event)showSkills(i,[skill(i,event)]);
  }
  function skillGroup(i,index){
    const group=clusters[i]?.[index];
    if(group)showSkills(i,[group.cover,...group.items.filter(s=>s!==group.cover)]);
  }
  function bindSkills(root,position){route?.bind(root,position)}
  const skillPosition=()=>route?.position();
  function talentCard(p,i){
    const {tree,branches,extra,picks}=talentInfo(i);
    function option(choice){
      const b=branches.get(choice?.key);
      if(!b)return '<span class="talentOption">资料缺失</span>';
      const label=esc(talentName(b.key,b));
      if(!valid(b.t))return `<span class="talentOption">${label}</span>`;
      const index=upgrades(i).findIndex(([,k])=>k===b.key);
      return `<button class="talentOption talentPick${b.later?' later':''}" data-a="learn:${i}:${index}">
        ${label}<time>${b.later?'后补 ':'已选 '}${clock(b.t)}</time></button>`;
    }
    const rows=tree.slice().reverse().map(([tier,left,right])=>
      `<div class="talentTier">${option(left)}<b class="num">${tier}</b>${option(right)}</div>`).join('');
    return `<section id="talents-${i}" class="talentTree panel side${p.side}">
      <button class="treeHead between" data-a="profile:${i}:2">${person(i,true)}<small class="group">${picks.length} 次选择 ${I('next')}</small></button>
      ${rows}
      ${extra.length?'<p class="chartnote">以下天赋未确认左右分支</p>'+extra.map(event=>
        `<button class="treeExtra between" data-a="learn:${i}:${upgrades(i).indexOf(event)}">${esc(talentName(event[1]))}<time>${clock(event[0])}</time></button>`).join(''):''}
      ${!picks.length?'<p class="chartnote">未记录天赋选择</p>':''}</section>`;
  }
  function talentBoard(){
    if(!skillsRecorded)return '<p class="empty">此录像缺少天赋记录，请重新解析原始录像。</p>';
    const source=players.some((_,i)=>talentInfo(i).tree.length)?`天赋资料 ${esc(catalog.patch)}`:'此版本暂无天赋树资料';
    const picker=players.map((p,i)=>`<button class="side${p.side}" data-a="tree:${i}" aria-label="定位${heroName(i)}天赋">${face(i)}</button>`).join('');
    return `<p class="routeHint">${source} · 点头像定位，点已选天赋查看效果。</p><div class="treePicker">${picker}</div>`+players.map(talentCard).join('');
  }
  function jumpTree(i){
    const card=document.getElementById('talents-'+i);
    if(!card)return;
    const body=card.closest('.reportBody'),picker=body.querySelector('.treePicker');
    body.scrollTop+=card.getBoundingClientRect().top-body.getBoundingClientRect().top-picker.offsetHeight;
  }
  function timeline(i,buy){
    const purchases=players[i].purchases;
    if(buy){
      if(!purchases)return '<p class="footnote">此录像没有购买记录。请重新解析原始录像，或查看首次进主栏的时间。</p>';
      return '<p class="footnote">记录包含合成和配方。赛前记录从开局回看。</p>'+
        (purchases.map(([t,k])=>point(i,t,img('item',k),item(k),k.startsWith('recipe_')?'配方':k==='ward_dispenser'?'合并':'')).join('')||'<p class="empty">未记录购买</p>');
    }
    const first=list(data.frames[0]?.[2]?.[i]?.[8]).slice(0,6).map(itemKey).filter(Boolean);
    const gear=Review.filterEvents(data,{filter:'gear',focus:i});
    return `<p class="footnote">按装备首次进入主栏的时间排列。</p>`+
      (first.length?`<div class="starting"><small>开局</small>${first.map(k=>img('item',k)).join('')}</div>`:'')+
      (gear.map(e=>point(i,e[1],img('item',e[5]),item(e[5]),'')).join('')||'<p class="empty">没有后续装备记录</p>');
  }
  function openPlayer(i,tab=0,buy=0){
    const p=players[i];if(!p)return;
    profile={hero:i,tab,buy};
    const content=tab===0?summary(i):tab===1?seg(['首次进主栏','购买记录'],buy,'historyMode:'+i)+timeline(i,buy):
      tab===2?skillList(i):matchups(i);
    show(heroName(i)+(mine===i?'（我）':'')+' · '+esc(data.teamTags?.[p.side]||sides[p.side]),
      `<div class="sheetplayer">${face(i)}<div>${p.nickname?'<bdi class="fullNick">'+esc(p.nickname)+'</bdi>':''}${kda(p)}<small>等级 ${num(p.level)}　净资产 ${num(p.net)}</small></div></div>
      <div class="profileMenu">${seg(panels,tab,'profile:'+i)}</div>${content}`);
  }
  return {tables,totals,openPlayer,board,jumpTree,learn,skillGroup,bindSkills,skillPosition,snapshot:()=>profile};
}
return {create,build,metrics};
})();
