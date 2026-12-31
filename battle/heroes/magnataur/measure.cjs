'use strict';
function begin(){
 // Expanded moves carry the exact target handle in column 9.
 return {moveHandle:r=>r.length===12};
}
module.exports={begin};
