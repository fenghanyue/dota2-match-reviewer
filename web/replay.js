// Keep the recording inputs as classic-script bindings. In particular,
// the local frames array must never replace the browser’s window.frames.
let data,frames=[],events=[];
const {asset,cooldownSlots,neutralIcons,key,name,item,spell,effect,img,emptyArt,fmt,esc,visible,frameIndex,source}=Replay;
const replayPage=ReplayController.createPlayer({
 get data(){return data},get frames(){return frames},get events(){return events},
 attach(record){data=record;frames=record?.frames??[];events=record?.events??[]}
},globalThis);
(async()=>{await replayPage.start()})();
