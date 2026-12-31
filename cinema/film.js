const T=await(await fetch('timing.json')).json()
const imgs=await Promise.all(['face','face','macro','story','logo_black_on_white','logo_white_on_black','turn','compare','blink','offer'].map(async f=>{const im=new Image();im.src=f+'.png';await im.decode();return im}))
await document.fonts.load('800 70px jak')
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
c.imageSmoothingQuality='high'
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-(1-clamp(x))**3
const shots=T.approved ? (await import('./shots.js')).default(T) : T.timeline
const inserts=new Map()
await Promise.all((T.extras||[]).map(async i=>{
 const im=new Image();im.src='insert'+i+'.png';await im.decode();inserts.set(i,im)
}))
const motion = new Map()
const preparing=location.search==='?prepare'
window.clips=shots.flatMap(([a,n,seq],k)=>Array.isArray(seq)?[[k,seq.length,Math.ceil(shots[k+1][0]*20)-Math.ceil(a*20)]]:[])
if(!preparing)await Promise.all(window.clips.flatMap(([k,len,count])=>Array.from({length:count},async(_,i)=>{
 const im=new Image();im.src='clips/'+k+'-'+i+'.png';await im.decode();motion.set(k+'-'+i,im)
})))
const plate=document.createElement('canvas');plate.width=360;plate.height=640
function picture(t,requested){
 const k=shots.findIndex(([s])=>s>t)-1
 const [a,n,seq,from,to]=shots[k],p=(t-a)/(shots[k+1][0]-a)
 // Locked reaction frames. Reserve a slow, centered move for wide reveals.
 const poses=Array.isArray(seq)
 const frame=requested??(Math.round(t*20)-Math.ceil(a*20))
 const f=poses?seq[Math.min(seq.length-1,Math.max(0,frame))]:seq
 const move=!poses && shots[k+1][0]-a>=1.4
 const travel=move ? Math.sign(to-from)*.032 : 0
 const scale=Math.max(1.02,1+((from+to)/2-1)*.57)+travel*(p*p*(3-2*p)-.5)
 const design=T.library && n===2 ? T.library.shots[f] : null
 const cell=T.approved&&n===7?241.4:271.5
 const w=(cell-8)/scale,h=w*16/9
 const x=(f%4+.5)*cell-w/2
 const y=(Math.floor(f/4)+.5)*1448/3-h/2+(469-h)*(n===0?-.37:0)
 if(preparing){
   plate.getContext('2d').drawImage(imgs[n],x,y,w,h,0,0,360,640)
   return plate.toDataURL().split(',')[1]
 }
 if(poses)c.drawImage(motion.get(k+'-'+frame),0,0,1080,1920)
 else if(T.library && n===0){
   const side=imgs[0].width/5
   c.drawImage(imgs[0],(f%5+.5)*side-67,Math.floor(f/5)*side+6,134,238,0,0,1080,1920)
 }else if(design && inserts.has(f)){
   const w=540/scale,h=960/scale
   c.drawImage(inserts.get(f),(540-w)/2,(960-h)/2,w,h,0,0,1080,1920)
 }else if(design){
   const item=Math.floor(design.id/100)%10
   const lens=Math.floor(design.id/10)%10
   const width=260/(1.04+.035*lens+.028*smooth(p))
   const height=width*16/9
   const offset=(260-width)*.24*Math.sin(design.id*1.43)
   c.save()
   c.filter='brightness('+(92+design.id%10*1.4)+'%)'
   c.drawImage(imgs[2],(item%4+.5)*271.5-width/2+offset,
     (Math.floor(item/4)+.5)*1448/3-height/2,width,height,0,0,1080,1920)
   c.restore()
   if(item===1 || item===2){
     const example=T.examples[Math.floor(f/4)]
     const phone=item===1
     c.save()
     c.scale(1080/width,1920/height)
     c.translate(width/2-offset+(phone?5:-1),height/2+(phone?-40:53))
     c.rotate(phone?-.24:-.22)
     c.fillStyle=phone?'#fff7e8':'#231913'
     c.textAlign='center';c.textBaseline='middle'
     for(const [i,line] of [example[2],example[3]+' '+example[4],example[5]+' '+example[6]].entries()){
       c.font='800 '+(i===0?13:10)+'px jak'
       c.fillText(line,0,(i-1)*20,phone?111:94)
     }
     c.restore()
   }
 }else c.drawImage(imgs[n],x,y,w,h,0,0,1080,1920)
 if(T.approved&&n===2&&f===6){
  c.save();c.translate((141-x%271.5)*1080/w,(168-y% (1448/3))*1920/h)
  c.rotate(2.4+Math.floor((t-a)*2)*Math.PI/30);c.fillStyle='#8f3219';c.fillRect(-2,-88*1080/w,4,105*1080/w);c.restore()
 }
 const g=c.createLinearGradient(0,0,0,1920)
 g.addColorStop(0,'#0e060550');g.addColorStop(.2,'#0e060500');g.addColorStop(.58,'#0e060500');g.addColorStop(1,'#0e060599')
 c.fillStyle=g;c.fillRect(0,0,1080,1920)
 c.save();c.globalCompositeOperation='screen';c.drawImage(imgs[5],60,98,210,52);c.restore()
 const cue=T.word_cues.find((q,i)=>t>=q.start-.033&&t<Math.min(q.end+.15,(T.word_cues[i+1]?.start??100)-.033))
 if(!cue)return
 c.save();c.textAlign='left';c.textBaseline='middle';c.font='800 70px jak'
 const widths=cue.words.map(w=>c.measureText(w.word).width),width=widths.reduce((a,b)=>a+b)+19*(widths.length-1)
 c.translate(510,1478);let z=Math.min(1,835/width);c.scale(z,z)
 c.fillStyle='#0c0908e6';c.beginPath();c.roundRect(-width/2-31,-62,width+62,124,29);c.fill()
 let left=-width/2
 cue.words.forEach((w,i)=>{c.fillStyle=t>=w.start-.033&&t<(cue.words[i+1]?.start??100)-.033?'#ffd186':'#fffcf6';c.fillText(w.word,left,-3);left+=widths[i]+19})
 c.restore()
}
const W=1080,H=1920,IMG_LOGO_B=imgs[4],smooth=x=>clamp(x)**2*(3-2*clamp(x)),easeOutCubic=ease
function renderOutro(c,ot){
  c.save();
  c.fillStyle='#fff';c.fillRect(0,0,W,H);
  c.translate(W/2,916);
  const bloom=easeOutCubic(ot/1.48);
  c.lineCap='round';
  for(let i=0;i<2;i++){
    const start=i*Math.PI+bloom*2.6;
    c.globalAlpha=.85*(1-smooth((ot-.55)/1.2));
    c.strokeStyle=i?'#c49250':'#6c291d';c.lineWidth=10-8*bloom;
    c.beginPath();c.arc(0,0,18+465*bloom,start,start+.04+2.94*smooth(ot/.62));c.stroke();
  }
  const rise=easeOutCubic((ot-.23)/.73);
  c.globalAlpha=rise;
  const w=638+50*rise,h=w*IMG_LOGO_B.height/IMG_LOGO_B.width;
  c.drawImage(IMG_LOGO_B,-w/2,-h/2-32+34*(1-rise),w,h);
  c.globalAlpha=smooth((ot-.68)/.53);c.textAlign='center';
  c.fillStyle='#6c291d';c.font='700 40px jak';
  c.fillText('olventech.com',0,126);
  c.restore();
}
window.keyframe=(k,i)=>picture(shots[k][0]+.001,i)
window.paint=i=>{const t=i/20;if(i>=T.frames-60)renderOutro(c,(i-T.frames+60)/20);else picture(t);return canvas.toDataURL('image/jpeg',.95).split(',')[1]}
