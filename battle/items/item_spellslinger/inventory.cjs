// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_spellslinger"));
  assert.equal(labels.itemChoice("item_spellslinger"), true);
  assert.equal(labels.equipmentPriority("spellslinger"), 2);
  assert.equal(labels.purchaseNote("spellslinger"), "");
  assert.equal(catalog.item("item_spellslinger"), "咏咒之坠");
  assert.equal(catalog.asset("item", "spellslinger"), "assets/catalog/item-spellslinger.webp");
  assert.equal(legacy.item("spellslinger"), "spellslinger");
  assert.equal(legacy.asset("item", "item_spellslinger"), "assets/item-spellslinger.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
