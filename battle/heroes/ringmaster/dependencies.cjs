// Excerpts from the original unassigned-projectile reports. These two
// cosmetic pie throws have no registered Ringmaster spell, actor or cast.
'use strict';
const assert = require('node:assert/strict');
const {catalog} = require('../../../scripts/battle-tests/catalog.cjs');
const {resolver} = require('../../../scripts/battle-tests/dependencies.cjs');
const {classify} = require('../../../scripts/battle-tests/participation.cjs');
const sources = catalog(), lookup = resolver(sources);
const key = 'ringmaster_pie_consumable_projectile';
for (const [id, actor, ms] of [['9166249949','spirit_breaker',14133],['9165190982','zuus',414667]]) {
  const b = {names:[], diagnostics:{unassigned:[['trackingNoSpell', key, actor, ms, 1]]}};
  const classifyAs = battle => classify({id, heroNames:[actor], battle}, sources, lookup);
  const {active, diagnostic} = classifyAs(b);
  assert(active.has(actor));
  assert(!active.has('ringmaster'));
  assert.equal(diagnostic.get('ringmaster'), 'unassigned:' + key);
  for (const name of ['ringmaster_weighted_pie','ringmaster_impalement','modifier_ringmaster_the_box_buff']) {
    const genuine = classifyAs({...b, names:[name]});
    assert(genuine.active.has('ringmaster'));
    assert(!genuine.diagnostic.has('ringmaster'));
  }
}
const participation = classify({
  id:'9166522850', heroNames:['zuus','ogre_magi','faceless_void','ringmaster','lion','sniper',
    'techies','sand_king','mirana','slark'], battle:{names:['ringmaster_spotlight']}
}, sources, lookup);
assert(participation.active.has('ringmaster') && participation.active.has('sniper'));
console.log('PASS 9166249949 and 9165190982 diagnostic pies, genuine spells and 9166522850 joint lineup');
