// Executed once per trial, between fixed seeks and the continuous playback run.
// Keep this function self-contained so both versions use the same page check.
'use strict';
module.exports = {
  metric: 'bounces',
  measure({data, all, t, chosen}) {
    const from = Math.round(t * 1000);
    const count = all ? data.battle.flights.filter(f =>
      data.battle.names[f[2]] === 'luna_moon_glaive' && f[0] >= from && f[0] < from + 6000).length : 0;
    if (count && !chosen('skill', 'luna_moon_glaive')) throw Error('Bounces disabled');
    return count;
  }
};
