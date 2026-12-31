// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_tiara_of_selemene"));
  assert.equal(labels.itemChoice("item_tiara_of_selemene"), true);
  assert.equal(labels.equipmentPriority("tiara_of_selemene"), 2);
  assert.equal(labels.purchaseNote("tiara_of_selemene"), "");
  assert.equal(catalog.item("item_tiara_of_selemene"), "赛莉蒙妮之冠");
  assert.equal(catalog.asset("item", "tiara_of_selemene"), "assets/catalog/item-tiara_of_selemene.webp");
  assert.equal(legacy.item("tiara_of_selemene"), "tiara of selemene");
  assert.equal(legacy.asset("item", "item_tiara_of_selemene"), "assets/item-tiara_of_selemene.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
