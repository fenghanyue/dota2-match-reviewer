'use strict';
function assessment(s){
 if(s.paired>0&&s.instances===s.locatedCasts&&s.instances===s.mechanismMatched&&s.instances===s.moved&&s.instances===s.abilityEntity&&
    !s.unknownActor&&s.launchCP&&s.otherUnit===s.otherMoves)
  return [0,'逐次记录施放者本身的位移，含分身和起点粒子交叉检查'];
}
module.exports={assessment,ownCoverage:true};
