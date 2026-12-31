'use strict';
module.exports.boundaries={
 cast:start=>start+1450,
 hit:start=>start+360,
 action:start=>start+760,
 acceptsAction:(a,t)=>a.at<=t&&t<a.at+760
};
module.exports.publicEvents=['aegis'];
