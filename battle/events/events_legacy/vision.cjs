'use strict';
module.exports.boundaries={
 cast:(start,key)=>start+(key.startsWith('item_')?1450:760),
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
