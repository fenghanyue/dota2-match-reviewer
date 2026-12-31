'use strict';
function begin(){
 // Arena contacts are wall interactions. The shared column counts waves.
 return {waves:key=>key!=='mars_arena_of_blood',moveHandle:r=>r.length===12};
}
module.exports={begin};
