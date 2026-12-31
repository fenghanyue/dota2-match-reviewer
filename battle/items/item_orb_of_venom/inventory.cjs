// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_orb_of_venom"));
  assert.equal(labels.itemChoice("item_orb_of_venom"), true);
  assert.equal(labels.equipmentPriority("orb_of_venom"), 2);
  assert.equal(labels.purchaseNote("orb_of_venom"), "");
  assert.equal(catalog.item("item_orb_of_venom"), "淬毒之珠");
  assert.equal(catalog.asset("item", "orb_of_venom"), "assets/catalog/item-orb_of_venom.webp");
  assert.equal(legacy.item("orb_of_venom"), "orb of venom");
  assert.equal(legacy.asset("item", "item_orb_of_venom"), "assets/item-orb_of_venom.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
