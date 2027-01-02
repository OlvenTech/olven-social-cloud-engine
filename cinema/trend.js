// Draw only the two states of the current spoken example. All labels are canvas text.
export async function studio(c,T,logo){
 const clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x))
 const spring=x=>x<0?0:Math.sin(18*x)*Math.exp(-6*x)
 const accent=['#6937d7','#14667c','#4d48c7','#892e69'][T.variant%4]
 const mint='#86ffda'
 const background=c.createLinearGradient(0,0,1080,1920)
 background.addColorStop(0,'#1c0b21');background.addColorStop(1,'#090711')
 const light=c.createRadialGradient(0,0,0,0,0,765)
 light.addColorStop(0,accent+'af');light.addColorStop(1,accent+'00')
 function rect(x,y,w,h,r,color){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
 }
 function text(str,x,y,size,width,color='#21182d',weight=540,align='center'){
  c.font=weight+' '+size+'px inter'
  if(c.measureText(str).width>width)c.font=weight+' '+size*width/c.measureText(str).width+'px inter'
  c.textBaseline='middle';c.textAlign=align;c.fillStyle=color;c.fillText(str,x,y)
 }
 function brand(x,y,w){
  c.save();c.globalCompositeOperation='screen';c.drawImage(logo,x,y,w,w*logo.height/logo.width);c.restore()
 }
 function check(x,y,p){
  c.save();c.translate(x,y);c.scale(1+.2*spring(p-.36),1+.2*spring(p-.36))
  c.strokeStyle=mint;c.lineWidth=6;c.lineCap='round'
  c.beginPath();c.arc(0,0,43,-1.57,-1.57+6.28*smooth(p/.39));c.stroke()
  c.beginPath();c.moveTo(-18,0);c.lineTo(-4,14);c.lineTo(-4+24*smooth((p-.23)/.23),14-30*smooth((p-.23)/.23));c.stroke()
  c.globalAlpha*=1-smooth(p/.83);c.lineWidth=3
  c.beginPath();c.arc(0,0,45+90*smooth(p/.83),0,7);c.stroke();c.restore()
 }
 return t=>{
  c.save()
  c.fillStyle=background;c.fillRect(0,0,1080,1920)
  c.save();c.translate(520+70*Math.sin(t*.65),870);c.fillStyle=light;c.fillRect(-800,-800,1600,1600);c.restore()
  if(t>=T.outro_start){
   const u=t-T.outro_start
   c.globalAlpha=smooth(u/.45);brand(246,770+45*(1-c.globalAlpha),588)
   c.globalAlpha=smooth((u-.28)/.45)
   text('Build what’s next.',540,1050,60,900,'white')
   text('Stay in control.',540,1127,60,900,mint)
   c.globalAlpha=smooth((u-.68)/.49);text('olventech.com',540,1320,39,600,'#dccdec')
   c.restore();return
  }
  brand(76,112,217);text('CONCEPT DEMO',990,140,29,340,'#d7c3ed',500,'right')
  const k=T.timeline.findLastIndex(a=>a[0]<=t)
  const [start,,i,j]=T.timeline[k],beat=T.beats[i]
  const u=t-start,elapsed=t-beat.start,exit=smooth((T.timeline[2*i+2][0]-t)/.29)
  const [kind,title,app,...rows]=T.product_frames[i]
  for(let h=0;h<6;h++)rect(90+151*h,247,136,6,3,h<=i?mint:'#ffffff33')
  const a=smooth(elapsed/.44)
  c.globalAlpha=(i===0?1:a)*exit
  text(title,530,424+30*(1-a),88,885,'#fff9ff')
  c.save();c.translate(526+(1-a)*68,931+112*(1-a)-64*(1-exit))
  c.rotate((i%2?1:-1)*(.064*(1-a)+.018*Math.cos(elapsed*.67)))
  const z=.94+.06*a+.018*spring(u)
  c.scale(z,z);c.shadowColor='#090613bb';c.shadowBlur=70;c.shadowOffsetY=40
  const dark=kind==='trace'||i===3
  const surface=dark?'#23192e':'#fcfaff'
  rect(-401,-349,802,698,52,surface);c.shadowColor='transparent'
  if(kind==='receipt'){
   for(let n=0;n<26;n++)rect(-332+n*26,198,14,3,1,'#cec3df')
  }
  if(dark){
   const shine=c.createLinearGradient(-390+u*470,0,-100+u*470,40)
   shine.addColorStop(0,'#ffffff00');shine.addColorStop(.5,'#ffffff18');shine.addColorStop(1,'#ffffff00')
   rect(-401,-349,802,698,52,shine)
  }
  text(app,-340,-241,57,680,dark?'white':'#261836',650,'left')
  rect(-340,-167,680,2,1,'#ded6ed')
  for(let h=0;h<2;h++){
   const v=h===j?smooth(u/.32):0
   const y=-55+h*171
   const label=rows[h*2],value=rows[h*2+1]
   const color=i===5&&h===1?'#096650':accent
   if(i===1||i===4||kind==='split'){
    const x=h===0?-181:181
    c.save();c.translate(x,30+20*(1-v))
    rect(-170,-163,340,315,32,h===j?color:'#eeeaf5')
    if(h<=j){
     text(label,0,-60,36,292,h===j?'#ebe5ff':'#594c69')
     text(value,0,30,58,298,h===j?'white':'#261836',660)
     if(kind==='split')rect(-140,101,280*parseInt(value)/100,10,5,h===j?mint:accent)
    }else text('•••',0,0,34,150,'#aa9bbc')
    c.restore();continue
   }
   rect(-354,y-69,708,138,28,h===j?color:'#eeeaf5')
   if(h>j){
    for(let n=0;n<3;n++)rect(-23+n*23,y-6-6*Math.sin(5*t-n),12,12,6,'#a498b9')
    continue
   }
   text(label,-324,y,41,318,h===j?'white':'#594c69',490,'left')
   c.save();c.translate(317,y);const pop=1+.14*spring(u-.06)*v;c.scale(pop,pop)
   text(value,0,0,52,290,h===j?'white':'#38284b',670,'right');c.restore()

  }
  const p=smooth(u/.55)
  rect(-324,258,648,10,5,'#e3dcee');rect(-324,258,324*(j+p),10,5,accent)
  const x=-324+324*(j+p)
  c.strokeStyle=accent;c.lineWidth=5;c.beginPath();c.arc(x,263,17+6*spring(u-.47),0,7);c.fillStyle='white';c.fill();c.stroke()
  c.globalAlpha*=1-smooth(u/.9);c.beginPath();c.arc(x,263,20+62*p,0,7);c.lineWidth=2;c.stroke()
  c.restore()
  if(i===5&&j===1)check(530,1390,u)
  c.globalAlpha=1
  const cue=T.word_cues.find(q=>t>=q.start&&t<q.end+.07)
  if(cue)text(cue.words.map(w=>w.word).join(' '),510,1550,58,840,'#fff9ff',560)
  c.restore()
 }
}
