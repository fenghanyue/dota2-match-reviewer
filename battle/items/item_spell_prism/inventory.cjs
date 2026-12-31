// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_spell_prism"));
  assert.equal(labels.itemChoice("item_spell_prism"), true);
  assert.equal(labels.equipmentPriority("spell_prism"), 2);
  assert.equal(labels.purchaseNote("spell_prism"), "");
  assert.equal(catalog.item("item_spell_prism"), "法术棱镜");
  assert.equal(catalog.asset("item", "spell_prism"), "assets/catalog/item-spell_prism.webp");
  assert.equal(legacy.item("spell_prism"), "spell prism");
  assert.equal(legacy.asset("item", "item_spell_prism"), "assets/item-spell_prism.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
