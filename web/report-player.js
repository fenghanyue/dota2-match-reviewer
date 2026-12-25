const ReportPlayers = (function(){
'use strict';
const {img,neutralIcons,fmt,esc,item,spell,key,emptyArt}=Replay;
const {I,teamIcon,seg,btn,kv,show}=Review;
const list=a=>Array.isArray(a)?a:[];
const valid=Number.isFinite;
const itemKey=x=>Replay.safe(Array.isArray(x)?x[0]:x).replace(/^item_/,'');
const supplies=['ward_observer','ward_sentry','smoke_of_deceit','dust'];
const labels=['装备','经济','战斗','辅助'];
const panels=['概况','出装','加点','交手'];
const metrics=[[],[['net','净资产'],['gpm','GPM'],['xpm','XPM'],['lh','正补']],
  [['damage','英雄伤害'],['towerDamage','塔伤'],['healing','治疗']],
  [['supportGold','辅助支出'],['obs','插假眼'],['sen','插真眼'],['deward','排眼']]];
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
    return {hero,side:team===3?1:0,level:m.level??s[0]??f[6],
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
  const gear=(i,interactive=false)=>{
    const {items,neutral}=players[i];
    const slots=(a,offset)=>a.map((k,j)=>interactive&&k
      ?`<button data-a="item:${i}:${offset+j}" aria-label="${esc(item(k))}">${img('item',k)}</button>`:img('item',k)).join('');
    const main=slots(items.slice(0,6),0)||emptyArt('item','',true);
    const pack=interactive&&items.length>6?`<div class="packline"><small>背包</small>${slots(items.slice(6),6)}</div>`:'';
    return main+pack+neutralIcons(neutral,interactive);
  };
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
      if(overview)return `<button class="player ${i===mine?'myRow':''}" data-a="player:${i}">${person(i)}<span class="num muted">${num(p.level)}</span>${values}</button>`;
      if(equip)return `<button class="boardline" data-a="player:${i}">
        <div class="between">${person(i,true)}<span class="group">${values}</span></div>
        <div class="gear">${gear(i)}<small>正反补 <span class="num">${hits(p)}</span></small>${I('next')}</div></button>`;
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
    let tips='';
    if(board===1&&players.some(p=>p.derived))tips='GPM / XPM 由录像累计金币和经验按比赛时长估算。';
    if(board===3)tips=Array.isArray(data.purchases)?'图标为假眼、真眼、雾、粉的购买次数，开雾按实际使用统计。':'旧录像缺少购买记录，重新解析原始录像可补齐。';
    return seg(labels,board,'board')+(board>0?`<div class="statChoices">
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
    if(Array.isArray(data.skillUpgrades)){
      for(const e of data.skillUpgrades){
        if(e?.[2]===i&&valid(e[1])&&typeof e[3]==='string'&&e[4]>0)out.push([e[1],e[3],e[4]]);
      }
    }else{
      // Only count observed increases of the same continuously present skill.
      // An invoked, stolen or newly exposed ability is not a level-up.
      let previous=new Map();
      const peak=new Map();
      for(const [,t,rows] of data.frames){
        const current=new Map();
        for(const a of Replay.cooldownSlots(list(rows?.[i]?.[9]))){
          if(!Array.isArray(a)||!valid(a[1])||!a[0])continue;
          const [k,v]=a;
          if(previous.has(k)&&previous.get(k)===v-1&&v>(peak.get(k)??0)&&valid(t))out.push([t,k,v]);
          current.set(k,v);
          peak.set(k,Math.max(v,peak.get(k)??0));
        }
        previous=current;
      }
    }
    history.set(i,out);
    return out;
  }
  function point(i,t,icon,title,note){
    const time=t<0?'赛前':fmt(t);
    return `<button class="buildStep" data-a="at:${i}:${Math.max(0,t)}"><time>${time}</time>${icon}<span class="fill">${esc(title)}</span><small>${esc(note)}</small>${I('play')}</button>`;
  }
  function skillList(i){
    const events=upgrades(i);
    const hint=Array.isArray(data.skillUpgrades)?'按录像记录的升级时间排列，赛前记录从开局回看。':'旧录像只显示相邻快照中可确认的升级，不含天赋。重新解析可补齐。';
    return `<p class="footnote">${hint}</p>`+(events.map(([t,k,v])=>{
      const talent=k.startsWith('special_bonus_'),attr=k==='special_bonus_attributes';
      const name=attr?'属性提升':spell(k).replace(/[+-]?\{[^}]*\}[%秒s]?/g,'').trim();
      return point(i,t,talent?`<span class="talent">${attr?'＋':'天赋'}</span>`:img('spell',k),name||'天赋',talent&&!attr?'天赋':v+' 级');
    }).join('')||'<p class="empty">没有可确认的升级记录</p>');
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
    return `<p class="footnote">每种装备首次进入主栏的录像时刻，点一行直接回看。</p>`+
      (first.length?`<div class="starting"><small>开局</small>${first.map(k=>img('item',k)).join('')}</div>`:'')+
      (gear.map(e=>point(i,e[1],img('item',e[5]),item(e[5]),'')).join('')||'<p class="empty">没有后续装备记录</p>');
  }
  function openPlayer(i,tab=0,buy=0){
    const p=players[i];if(!p)return;
    profile={hero:i,tab,buy};
    const content=tab===0?summary(i):tab===1?seg(['首次进主栏','购买记录'],buy,'historyMode:'+i)+timeline(i,buy):
      tab===2?skillList(i):matchups(i);
    show(heroName(i)+(mine===i?'（我）':'')+' · '+esc(data.teamTags?.[p.side]||sides[p.side]),
      `<div class="sheetplayer">${face(i)}<div>${kda(p)}<small>等级 ${num(p.level)}　净资产 ${num(p.net)}</small></div></div>
      <div class="profileMenu">${seg(panels,tab,'profile:'+i)}</div>${content}`);
  }
  return {tables,totals,openPlayer,board,snapshot:()=>profile};
}
return {create,build,metrics};
})();
