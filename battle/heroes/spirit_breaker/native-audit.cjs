// Match set and native cast evidence for the published 7.42 audit.
'use strict';
const assert = require('node:assert/strict');
const samples = [
  '9165249190', '9165424925', '9165539324', '9165679289',
  '9165841397', '9166249949', '9166522882', '9166565166',
  '9166599844', '9166599965', '9166609865', '9167091610',
  '9167530986', '9167659854', '9168341861', '9168349947',
  '9169039960', '9169499971', '9169499983',
];
const skills = [
  'spirit_breaker_charge_of_darkness',
  'spirit_breaker_greater_bash',
  'spirit_breaker_nether_strike',
  'spirit_breaker_planar_pocket',
];

function start() {
  return Object.fromEntries(skills.map(key => [key, {
    cast:0, trigger:0, phase:0, flight:0, region:0, segments:0, selfHits:0
  }]));
}

function observe(b, slot, counts) {
  const names = b.names;
  const key = index => names[b.casts[index]?.[1]];
  const eligible = index => b.casts[index]?.[2] === slot && !(b.casts[index][10] & (1 | 32));
  for (const [i, cast] of b.casts.entries()) {
    if (eligible(i) && counts[key(i)]) counts[key(i)][cast[10] & 256 ? 'trigger' : 'cast']++;
  }
  for (const row of b.phases || []) {
    if (row[2] === slot && counts[names[row[3]]]) counts[names[row[3]]].phase++;
  }
  for (const row of b.flights) {
    if (eligible(row[6]) && counts[key(row[6])]) counts[key(row[6])].flight++;
  }
  for (const row of b.regions) {
    if (eligible(row[2]) && counts[key(row[2])]) counts[key(row[2])].region++;
  }
  for (const row of b.connections || []) {
    if (eligible(row[2]) && counts[key(row[2])]) counts[key(row[2])].segments++;
  }
}

function check(counts) {
  assert.equal(counts.spirit_breaker_charge_of_darkness.cast, 1183, 'spirit_breaker_charge_of_darkness native casts');
  assert.equal(counts.spirit_breaker_nether_strike.cast, 267, 'spirit_breaker_nether_strike native casts');
  assert.equal(counts.spirit_breaker_planar_pocket.cast, 9, 'spirit_breaker_planar_pocket native casts');
  assert.equal(counts.spirit_breaker_charge_of_darkness.segments, 1329);
  assert.equal(counts.spirit_breaker_planar_pocket.trigger, 3);
}

function selfTest() {
  const counts = start();
  const casts = [[0,0,0], [0,1,0], [0,2,0], [0,3,0], [0,0,1], [0,0,0]];
  casts[1][10] = 1;
  casts[3][10] = 256;
  casts[5][10] = 32;
  observe({names:skills, casts, flights:[], regions:[], connections:[
    [0,0,0], [0,0,0], [0,0,1], [0,0,4], [0,0,5]
  ]}, 0, counts);
  assert.equal(counts.spirit_breaker_charge_of_darkness.segments, 2);
  assert.equal(counts.spirit_breaker_planar_pocket.trigger, 1);
  assert.equal(counts.spirit_breaker_planar_pocket.cast, 0);
  assert.throws(() => check(counts), assert.AssertionError);
}

module.exports = {rank:1, samples, start, observe, check, selfTest};
