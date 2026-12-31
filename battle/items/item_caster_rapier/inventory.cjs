// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_caster_rapier"));
  assert.equal(labels.itemChoice("item_caster_rapier"), true);
  assert.equal(labels.equipmentPriority("caster_rapier"), 2);
  assert.equal(labels.purchaseNote("caster_rapier"), "");
  assert.equal(catalog.item("item_caster_rapier"), "caster rapier");
  assert.equal(catalog.asset("item", "caster_rapier"), null);
  assert.equal(legacy.item("caster_rapier"), "caster rapier");
  assert.equal(legacy.asset("item", "item_caster_rapier"), "assets/item-caster_rapier.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, item: () => ''}};
}

module.exports = {verify, invalid};
