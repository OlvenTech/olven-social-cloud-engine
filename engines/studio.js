import {productFilm} from "./product.js";
import * as T from 'three';
import {miniature} from './miniatures.js';

const W=1080,H=1920,clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const easeOutCubic=t=>1-(1-clamp(t))**3, easeOutExpo=t=>1-2**(-10*clamp(t));
const lerp=(a,b,p)=>a+(b-a)*p;
const IMG_LOGO_B=new Image(), IMG_LOGO_W=new Image();
IMG_LOGO_B.src='/img/logo_black.png'; IMG_LOGO_W.src='/img/logo_white.png';
const palettes=[
  ['#ff622a','#ffde9d','#ff6939','#201831',0xff4215],
  ['#8fdddf','#ecf7df','#51cacc','#092839',0xff5421],
  ['#23184e','#7357cd','#171331','#fff1d7',0xffbd21],
  ['#ffc427','#ffec8a','#ffab0a','#231b29',0x046cbb],
  ['#053f43','#0c8682','#032d37','#edffd2',0xff9822],
  ['#ffbeb9','#ffebd2','#ff918c','#311a32',0x1b69d7],
];

function lighting(scene) {
  scene.add(new T.HemisphereLight(0xfff9ef,0x9baac4,1.45));
  const key=new T.DirectionalLight(0xffedd5,2.16);
  key.position.set(-5,9,4);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:26});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(768,768);key.shadow.normalBias=.025;
  scene.add(key);
  const rim=new T.DirectionalLight(0xb5e9ff,2.6);
  rim.position.set(4,5,-5);scene.add(rim);
  const floor=new T.Mesh(new T.PlaneGeometry(48,48),new T.ShadowMaterial({opacity:.25,color:0x110b29}));
  floor.receiveShadow=true;floor.rotation.x=-Math.PI/2;scene.add(floor);
  return floor;
}

function headline(c,label,ink,local,hit) {
  const tokens=label.toUpperCase().split(/\s+/);
  c.font='100px Anton';
  const width=s=>c.measureText(s).width;
  let lines=[tokens.join(' ')], score=Infinity;
  if(tokens.length>1 && width(lines[0])>580)for(let j=1;j<tokens.length;j++){
    const pair=[tokens.slice(0,j).join(' '),tokens.slice(j).join(' ')];
    const loss=Math.abs(width(pair[0])-width(pair[1]));
    if(loss<score){lines=pair;score=loss;}
  }
  const size=Math.min(lines.length===1?164:129,87500/Math.max(...lines.map(width),1));
  c.save();c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
  c.font=size+'px Anton';
  lines.forEach((line,i)=>{
    const y=340+(i-(lines.length-1)/2)*size*1.12;
    const enter=1-easeOutCubic((local-i*.04+.07)/.36);
    c.fillText(line,515-48*enter,y+68*enter,886);
  });
  c.restore();
}

function subtitles(c,cues,t) {
  const cue=cues.find(q=>t>=q.start && t<q.end);
  if(!cue)return;
  c.save();
  c.font='800 64px "Plus Jakarta Sans"';
  const words=cue.words, widths=words.map(w=>c.measureText(w.word).width);
  const width=widths.reduce((a,b)=>a+b,0)+20*(words.length-1);
  c.translate(512,1450+10*(1-easeOutCubic((t-cue.start)*12)));
  const zoom=Math.min(1,842/width);c.scale(zoom,zoom);
  c.fillStyle='rgba(8,13,24,.94)';c.beginPath();c.roundRect(-width/2-32,-61,width+64,122,29);c.fill();
  c.textAlign='left';c.textBaseline='middle';
  let x=-width/2;
  words.forEach((w,i)=>{
    c.fillStyle=t>=w.start && t<(words[i+1]?.start??cue.end)?'#ffdf57':'#fffaf0';
    c.fillText(w.word,x,-2); x+=widths[i]+20;
  });
  c.restore();
}

export async function createStudio(canvas,gl,timing,seed) {
  await Promise.all([IMG_LOGO_B.decode(),IMG_LOGO_W.decode(),...['100px Anton','800 64px "Plus Jakarta Sans"','30px "IBM Plex Mono"'].map(f=>document.fonts.load(f))]);
  const c=canvas.getContext('2d',{alpha:false});
  if(timing.product_frames)return productFilm(c,timing,IMG_LOGO_W,subtitles,renderOutro);
  const renderer=new T.WebGLRenderer({canvas:gl,alpha:true,antialias:false,preserveDrawingBuffer:true});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.BasicShadowMap;
  const camera=new T.PerspectiveCamera(32,gl.width/gl.height,.1,80);
  const scene=new T.Scene(),floor=lighting(scene);
  const takes=timing.shots.map(shot=>{
    const palette=palettes[(seed+shot.index)%palettes.length];
    const model=miniature(shot,shot.crossing?0xff4215:palette[4]);
    scene.add(model.root);
    return {...model,shot,palette};
  });
  // Keep WebGL offscreen. Composite the resolved frame immediately before drawing text.
  const cache=document.createElement('canvas');cache.width=gl.width;cache.height=gl.height;
  const buffer=cache.getContext('2d');
  c.imageSmoothingQuality='high';
  return frame=>{
    const t=frame/30;
    if(t>=timing.outro_start){renderOutro(c,t-timing.outro_start,timing.outro_dur);return;}
    const take=takes.find(o=>t<o.shot.end) || takes.at(-1);
    const {shot:s,palette,update}=take;
    for(const o of takes)o.root.visible=o===take;
    const local=Math.max(0,t-s.start), p=clamp(local/(s.end-s.start));
    const hit=t-s.hit, close=hit>=0, moving=s.action!=='stop';
    const travel=moving?p:easeOutCubic(local/(s.hit-s.start));
    const open=s.action==='separate'?smooth((hit+.18)/.72):
      s.action==='connect'?1-smooth((hit+.4)/.5):0;
    update({time:local,p,travel,open});
    const transit=['road','rail'].includes(s.subject);
    const target=s.subject==="rail"?1.67:transit?1.18:0;
    floor.position.y=transit?-.114:-2.5;
    const view={
      orbit:[transit?-.72:.55,s.subject==='chip'?.79:.33],
      overhead:[-.29,1.24],side:[-.26,.19],reverse:[-2.62,.41],
    }[s.angle];
    let yaw=view[0]+(p-.5)*.66+(close?(transit?-.33:-.71):0);
    let elevation=view[1]+.09*Math.sin(p*Math.PI)+(close?.09:0);
    // Keep the optical axis of the face and display visible, even with a reverse angle.
    if(['phone','robot','lens'].includes(s.subject)){
      yaw=Math.atan2(Math.sin(yaw),Math.abs(Math.cos(yaw)))*.7;
      elevation=Math.min(elevation,.48);
    }
    const base=transit?16.8:s.subject==='drone'?17:14.35;
    let distance=base*(close?.81+.16*smooth(hit/2):1.07-.12*easeOutCubic(local/1.4));
    let lookX=transit&&close?-.92:0;
    if(s.crossing && s.angle==='reverse' && close){
      lookX=-1.65;
      distance=10.6+.6*p;
    }
    if(s.crossing && s.angle==='overhead'){
      yaw=-.15-2.92*smooth(p); elevation=1.23+.29*Math.sin(p*Math.PI);
      distance=16.1;
    }
    camera.position.set(lookX+distance*Math.sin(yaw)*Math.cos(elevation),
      target+distance*Math.sin(elevation),distance*Math.cos(yaw)*Math.cos(elevation));
    camera.lookAt(lookX,target,0);
    renderer.render(scene,camera);
    buffer.clearRect(0,0,gl.width,gl.height);buffer.drawImage(gl,0,0);
    const bg=c.createRadialGradient(380,810,110,500,880,1190);
    bg.addColorStop(0,palette[1]);bg.addColorStop(1,palette[2]);
    c.fillStyle=bg;c.fillRect(0,0,W,H);
    c.save();
    // The large ellipse is a backdrop, separate from the moving model.
    c.globalAlpha=.23;c.fillStyle=palette[0];c.beginPath();
    c.arc(540,945,483+38*p,0,Math.PI*2);c.fill();c.restore();
    c.drawImage(cache,0,230,W,1440);
    const veil=c.createLinearGradient(0,0,0,666);
    veil.addColorStop(0,palette[2]);veil.addColorStop(.50,palette[2]+'cc');veil.addColorStop(1,palette[2]+'00');
    c.fillStyle=veil;c.fillRect(0,0,W,666);
    const ink=palette[3], logo=ink.startsWith('#f')||ink.startsWith('#e')?IMG_LOGO_W:IMG_LOGO_B;
    c.save();c.globalCompositeOperation=logo===IMG_LOGO_B?'multiply':'screen';
    c.drawImage(logo,74,110,logo.width*39/logo.height,39);c.restore();
    c.font='bold 32px "IBM Plex Mono"';c.fillStyle=ink;c.textAlign='right';
    c.fillText('0'+(s.index+1)+' / 06',963,143);
    headline(c,s.label,ink,local,hit);
    if(s.action==='scan' && Math.abs(hit)<.55){
      c.save();c.globalAlpha=.7*Math.cos(hit*Math.PI/1.1);
      const y=950+hit*754;
      const beam=c.createLinearGradient(0,y-86,0,y);
      beam.addColorStop(0,'#ffffff00');beam.addColorStop(1,'#ffffff77');
      c.fillStyle=beam;c.fillRect(78,y-86,924,86);c.fillStyle='white';c.fillRect(78,y,924,4);c.restore();
    }
    subtitles(c,timing.word_cues,t);
    // A curved swash masks the edit instead of dissolving two incompatible perspectives.
    const remaining=s.end-t;
    if(remaining<.16){
      const y=H+220-(H+460)*smooth(1-remaining/.16);
      c.fillStyle=takes[s.index+1]?.palette[2]??'#ffffff';
      c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(W*.58,y-360,W,y+120);c.lineTo(W,H);c.lineTo(0,H);c.fill();
    }
  };
}
function renderOutro(c, ot, odur) {
  const fade = easeOutCubic(clamp(ot / 0.22));
  c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = fade * 0.20; c.strokeStyle = '#0D9488'; c.lineWidth = 3.2;
  c.beginPath(); c.arc(W / 2, H / 2 - 42, lerp(180, 320, easeOutExpo(clamp(ot / 0.85))), -0.6, Math.PI * 1.45); c.stroke();
  c.restore();

  c.save(); c.globalAlpha = fade;
  if (IMG_LOGO_B.naturalWidth > 0) {
    const lh = 104, lw = lh * (IMG_LOGO_B.naturalWidth / IMG_LOGO_B.naturalHeight);
    const sc = lerp(0.92, 1.0, easeOutExpo(clamp(ot / 0.45)));
    c.translate(W / 2, H / 2 - 70); c.scale(sc, sc);
    c.drawImage(IMG_LOGO_B, -lw / 2, -lh / 2, lw, lh);
  }
  c.restore();

  const tp = easeOutCubic(clamp((ot - 0.22) / 0.40));
  c.save(); c.globalAlpha = tp;
  c.fillStyle = '#0B0D12'; c.font = '700 44px "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText("Engineered for what's next.", W / 2, H / 2 + 125);
  c.fillStyle = '#0D9488'; c.font = '700 30px "IBM Plex Mono", monospace';
  c.fillText('olventech.com', W / 2, H / 2 + 195);
  c.restore();
}
