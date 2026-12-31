// Local editorial master. Never calls the distribution pipeline.
const path=require('path');
const {renderStageToMp4}=require('../render_video');
const [folder,mode]=process.argv.slice(2);
const dir=path.resolve(folder);
const timing=require(path.join(dir,'timing.json'));
if(timing.cuts?.length!==11) throw Error('Build the latte timeline first.');
const cuts=[...timing.cuts,timing.outro_start,timing.duration];
renderStageToMp4(timing,path.join(dir,'mix.wav'),path.join(dir,'film.mp4'),0,{
  plates:path.join(dir,'plates'),
  proofs:mode==='proof'?cuts.slice(1).map((v,i)=>cuts[i]+.77*(v-cuts[i])):null
}).catch(e=>{console.error(e); process.exitCode=1});
