'use strict';
// Static functions from the test checkout only. Install before navigation so
// all DOM measurements observe the same frame in one page.evaluate call.
async function install(page,observers){
 const functions=observers.map(f=>f.toString()).join(',\n');
 await page.addInitScript({content:'window.battlePageObservers=Object.freeze(['+functions+']);'});
}
module.exports={install};
