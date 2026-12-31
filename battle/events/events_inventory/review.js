register(
  'events_inventory',
  {
    kinds: ['gear'],
    inventory: true,
    filters: [{id: 'gear', order: 9, label: '装备', hint: '装备首次进入主栏', explicitJump: true, private: true}]
  },
  ({I, milestone, slot, finite}) => {
    // Keep the opening inventory out of the event feed. A first observation in
    // slots 0–5 can be a transfer or a completed recipe, not a shop purchase.
    function inventoryEvents(d, out) {
      const seen = d.heroNames.map(() => new Set()),
        isArray = Array.isArray;
      for (const frame of d.frames || []) {
        const [tick, t, rows] = frame;
        if (!finite(tick) || !finite(t) || t < 0 || t > d.duration) continue;
        for (let h = 0; h < seen.length; h++) {
          const slots = rows?.[h]?.[8];
          if (!isArray(slots)) continue;
          for (let j = 0; j < 6 && j < slots.length; j++) {
            const raw = isArray(slots[j]) ? slots[j][0] : slots[j];
            if (!raw || typeof raw !== 'string' || seen[h].has(raw)) continue;
            const key = raw.replace(/^item_/, '');
            if (!/^[a-z0-9_]+$/.test(key) || seen[h].has(key)) continue;
            seen[h].add(key);
            if (t > 0 && frame !== d.frames[0]) out.push(milestone(d, tick, t, 'gear', h, key));
          }
        }
      }
    }
    function matches(e, filter, focus) {
      return e[2] === filter && (focus < 0 || e.target === focus);
    }
    const view = {replayTitle: '重看出装', private: true, explicitJump: true, hiddenByDefault: true, filterLink: true};
    function report(e, {heroName, who}) {
      const {esc, img, item} = Replay;
      const label = heroName(e.target) + '首次装备' + esc(item(e[5]));
      const content =
        who(e.target, e[4]) + img('item', e[5], 'eventGear') + '<span class="evText">' + esc(item(e[5])) + '</span>';
      return {label, content};
    }
    return {inventoryEvents, matches, report, view: () => view};
  }
);
