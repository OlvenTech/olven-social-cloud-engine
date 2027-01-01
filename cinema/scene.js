// Render all type and pen strokes in output pixels, never inside an upscaled photo.
export async function studio(c,T){
 const photos=new Map()
 await Promise.all(T.plates.map(async name=>{
   const im=new Image();im.src=name+'.png';await im.decode();photos.set(name,im)
 }))
 const clamp=v=>Math.max(0,Math.min(1,v))
 const ease=v=>1-(1-clamp(v))**3
 function type(str,x,y,size,color,width=710,font='jak',weight=800){
   c.font=weight+' '+size+'px '+font
   c.textBaseline='middle';c.fillStyle=color
   c.save();c.translate(x,y)
   const scale=Math.min(1,width/Math.max(c.measureText(str).width,1))
   c.scale(scale,scale);c.fillText(str,0,0);c.restore()
 }
 function rect(x,y,w,h,r,fill){
   c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
 }
 function circle(x,y,w,h,p,color){
   c.beginPath();c.lineWidth=8;c.lineCap='round';c.strokeStyle=color
   c.ellipse(x,y,w,h,-.055,-2,-2+6.48*clamp(p));c.stroke()
 }
 return (name,i,phase,p,elapsed)=>{
   let [kind,title,app,a,b,d,e]=T.examples[i]
   const quote=name==='quote',invoice=name==='invoice'
   const paper=quote||invoice||name==='paper'||name==='compare'||name==='currency'
   const image=photos.get(name)||photos.get(paper?'paper':'desk')
   const amount=phase===undefined?1:phase
   c.save()
   c.translate(540,960)
   const z=1+.031*p*p*(3-2*p)+(phase===1?.045:0)
   c.scale(z,z);c.translate(-540,-960)
   c.drawImage(image,0,0,1080,1920)
   if(!paper&&photos.has(name)&&name!=='desk'){c.restore();return}
   const ink='#291b15',red='#a52b19',green='#006042'
   if(paper){
     if(name==='currency')[title,app,a,b,d,e]=['Verify both','Invoice review','Line items','Quantity','Currency','USD']
     c.globalCompositeOperation='multiply'
     type('N° 0'+(i+1),190,477,32,ink)
     c.textAlign='right'
     type(invoice?'ACCOUNTS PAYABLE':app.toUpperCase(),876,477,31,ink,480)
     c.textAlign='left'
     rect(190,531,686,4,0,ink)
     if(quote||invoice||name==='compare'){
       const last=name==='compare'
       type(last?'Revision 02':quote?'Quote':'Invoice',187,661,113,ink,700,'serif')
       type(last?'$500  →  $5,000':invoice?e:b,181,913,last?104:172,ink,695)
       const accent=quote?green:red
       type(last?'Changed after approval':invoice?'Payment requested':'Approved',196,1150,54,accent)
       rect(190,1042,686,3,0,ink)
       if(!quote){
         c.font='800 '+(last?104:172)+'px jak'
         const str=last?'$500  →  $5,000':e
         const width=c.measureText(str).width, unit=c.measureText('0').width
         const x=181+(width-unit/2)*Math.min(1,695/width)
         circle(x,910,last?40:63,last?65:102,(elapsed-.4)*1.8,red)
       }
       else rect(190,1212,254*ease(elapsed*2),7,3,green)
     }else{
       type(title,185,655,88,ink,693,'serif')
       for(const [j,label,value] of [[0,a,b],[1,d,e]]){
         const y=826+232*j
         type(label,194,y,39,ink)
         type(value,190,y+98,81,ink,630)
         rect(190,y+168,680,2,0,ink)
         if(j===amount)rect(190,y+165,675*ease(elapsed*1.1),7,2,red)
       }
     }
   }else{
     const dark=(i%2===1||kind==='trace')
     const fg=dark?'#fff8e8':'#192726',muted=dark?'#d1bc9c':'#635546'
     const alert=name==='hold'||name==='review'
     const accent=alert?(dark?'#ffab8c':red):dark?'#ffbd74':'#006044'
     if(name==='check')[title,app,a,b,d,e]=['Approved','Approval history','Reviewer','Buyer','Quote','$500']
     if(name==='hold')[title,app,a,b,d,e]=['Payment on hold','Accounting','Approved','$500','Requested','$5,000']
     if(name==='review')[title,app,a,b,d,e]=['Mismatch','Accounting','Snapshot','$500','Invoice','$5,000']
     c.translate(540,900);c.rotate(i%2?.044:-.046);c.translate(-540,-900)
     c.shadowColor='#110900de';c.shadowBlur=48;c.shadowOffsetY=33
     rect(108,267,864,1274,90,'#afa397')
     c.shadowColor='transparent'
     rect(111,270,858,1268,88,'#141313')
     rect(129,289,822,1230,73,dark?'#10232a':'#fbf7ef')
     rect(454,314,172,42,25,'#0c0c0d')
     type(app.toUpperCase(),196,464,36,muted,668)
     type(title,190,596,80,fg,677)
     rect(195,700,683,2,0,muted)
     for(const [j,label,value] of [[0,a,b],[1,d,e]]){
       const y=791+260*j
       type(label,197,y,39,muted)
       c.save()
       const enter=ease((elapsed-.12*j)*2.6)
       c.translate(0,(1-enter)*24);c.globalAlpha=.45+.55*enter
       type(value,191,y+112,97,amount===j?accent:fg,650)
       c.restore()
       if(kind==='split')rect(196,y+193,660*parseFloat(value)/100*enter,10,5,accent)
     }
     if(name==='check'){
       c.strokeStyle=green;c.lineWidth=19;c.lineCap='round'
       const v=clamp(elapsed*2)
       c.beginPath();c.moveTo(696,584);c.lineTo(696+43*clamp(v*3),584+45*clamp(v*3))
       if(v>1/3)c.lineTo(739+104*(v*1.5-.5),629-116*(v*1.5-.5))
       c.stroke()
     }
     if(kind==='trace'){
       rect(195,976,680,3,0,muted)
       circle(205+652*ease(elapsed/1.6),976,9,9,1,accent)
     }
     const light=c.createLinearGradient(135,320,910,1380)
     light.addColorStop(0,'#ffffff16');light.addColorStop(.37,'#ffffff08');light.addColorStop(.38,'#ffffff00')
     rect(129,289,822,1230,73,light)
   }
   c.restore()
 }
}
