// Two cells share their accessible empty state. Their owners supply both
// cells' contents, and a player-specific indicator may add its own style.
register('events_inventory', {container: true}, () => {
  function pair(scepter, shard, style, hero, render) {
    if (scepter == null && shard == null)
      return '<span class="agh-pair missing" role="img" aria-label="神杖和魔晶状态未知">?</span>';
    return '<span class="agh-pair' + style + '">' + render(false, scepter, hero) + render(true, shard, hero) + '</span>';
  }
  return {pair};
});
