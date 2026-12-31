// Match set and native cast evidence for the published 7.42 audit.
'use strict';
const assert = require('node:assert/strict');
const samples = [
  '9166189874', '9167099938', '9168709901', '9169799865',
  '9169999913',
];
const skills = [
  'alchemist_acid_spray',
  'alchemist_unstable_concoction',
  'alchemist_unstable_concoction_throw',
  'alchemist_chemical_rage',
  'alchemist_berserk_potion',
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
  const hits = b.hits.filter(r => r[2] === slot && r[3] === slot && r[9] > 0 &&
    ['alchemist_unstable_concoction', 'alchemist_unstable_concoction_throw'].includes(names[r[1]]));
  counts.alchemist_unstable_concoction_throw.selfHits += hits.length;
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
  assert.equal(counts.alchemist_acid_spray.cast, 332, 'alchemist_acid_spray native casts');
  assert.equal(counts.alchemist_unstable_concoction.cast, 141, 'alchemist_unstable_concoction native casts');
  assert.equal(counts.alchemist_unstable_concoction_throw.cast, 106, 'alchemist_unstable_concoction_throw native casts');
  assert.equal(counts.alchemist_chemical_rage.cast, 122, 'alchemist_chemical_rage native casts');
  assert.equal(counts.alchemist_berserk_potion.cast, 16, 'alchemist_berserk_potion native casts');
  assert.equal(counts.alchemist_unstable_concoction_throw.selfHits, 31);
}

function selfTest() {
  const counts = start();
  const casts = [[0,0,0], [0,1,0], [0,2,0], [0,3,0], [0,0,1], [0,0,0]];
  casts[1][10] = 1;
  casts[3][10] = 256;
  casts[5][10] = 32;
  observe({names:skills, casts, flights:[], regions:[], hits:[
    [0,1,0,0,0,0,0,0,0,2], [0,2,0,0,0,0,0,0,0,1],
    [0,1,0,0,0,0,0,0,0,0], [0,2,0,1,0,0,0,0,0,7]
  ]}, 0, counts);
  assert.equal(counts.alchemist_unstable_concoction_throw.selfHits, 2);
  assert.equal(counts.alchemist_unstable_concoction_throw.cast, 1);
  assert.equal(counts.alchemist_unstable_concoction.cast, 0);
  assert.throws(() => check(counts), assert.AssertionError);
}

module.exports = {rank:0, samples, start, observe, check, selfTest};
