// A frame-addressable edit. All distances in portrait master pixels.
const mint='#b5d7c5', red='#f29769', paper='#fff6e8', black='#241c19';
const mono='400 @px "IBM Plex Mono"', bold='850 @px "Plus Jakarta Sans"', title='@px Anton';
const unit=x=>Math.max(0,Math.min(1,x));
const ease=x=>1-(1-unit(x))**4;
const TAU=Math.PI*2;
export async function checkout(c,timing,logo,outro){
  const reels={};
  for(const [name,n] of Object.entries({card:30,server:24,chip:24,latte:24})){
    reels[name]=await Promise.all(Array.from({length:n},async(_,i)=>{
      const img=new Image();
      img.src='/plates/'+name+'_'+String(i+1).padStart(4,'0')+'.png';
      await img.decode();
      return img;
    }));
  }
  function group(x,y,a,draw){
    c.save();c.translate(x,y);c.rotate(a);draw();c.restore();
  }
  function text(s,x,y,h,col,font=title,w=880,align='center'){
    c.font=font.replace('@',h);c.fillStyle=col;c.textBaseline='middle';c.textAlign=align;
    c.fillText(s,x,y,w);
  }
  function box(x,y,w,h,color,r=0){
    c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fillStyle=color;c.fill();
  }
  function ring(x,y,r,col,line=2,s=0,len=TAU){
    c.strokeStyle=col;c.lineWidth=line;c.beginPath();c.arc(x,y,r,s,s+len);c.stroke();
  }
  function plate(name,x,y,size,p,a=0){
    const reel=reels[name], f=unit(p)*(reel.length-1);
    group(x,y,a,()=>{
      if(name==='latte'){
        const shadow=c.createRadialGradient(0,53,10,0,53,size*.42);
        shadow.addColorStop(0,'#3e2418a8');shadow.addColorStop(1,'#44180000');
        box(0,50,size,size,shadow);
      }
      const draw=i=>c.drawImage(reel[i],-size/2,-size/2,size,size);
      draw(Math.floor(f));
      if(f%1){c.globalAlpha=f%1;draw(Math.ceil(f));}
    });
  }
  function label(s,x,y,col=mint,w=410){
    box(x,y,w,73,col,37);text(s,x,y,36,black,mono,w-34);
  }
  function orbit(t,y,r,color){
    for(let i=0;i<1;i++){
      const radius=r+i*54+18*Math.sin(3*t+i);
      ring(520,y,radius,color+'27');
      ring(520,y,radius,color,3,t*(i%2?1:-1)+2*i,.35);
    }
  }
  function receipt(x,y,angle,id,duplicate){
    group(x,y,angle,()=>{
      box(0,0,693,670,paper);
      for(let j=-10;j<=10;j++)for(const s of [-1,1])
        group(j*33,335*s,Math.PI/4,()=>box(0,0,23,23,paper));
      text('OLVEN  /  DEMO CAFÉ',0,-235,40,black,mono);
      text('CAFE LATTE',0,-117,77,black);
      for(let j=-12;j<=12;j++)box(23*j,-35,13,3,black);
      text('$6.00',0,75,161,black);
      for(let j=-44;j<45;j++)box(j*6.1,197,1+(j*j%5),61,black);
      text('RECEIPT  #'+id,0,273,34,black,mono);
      group(150,120,-.18,()=>label(duplicate?'CHARGED AGAIN':'PAID',0,0,duplicate?red:mint,duplicate?340:210));
    });
  }
  function caption(t){
    const cue=timing.word_cues.find((q,i)=>t>=q.start&&t<Math.min(q.end+.16,timing.word_cues[i+1]?.start??99));
    if(!cue)return;
    c.font=bold.replace('@',72);
    const widths=cue.words.map(w=>c.measureText(w.word).width);
    const width=widths.reduce((a,b)=>a+b)+18*(widths.length-1);
    group(507,1492,0,()=>{
      const sc=Math.min(1,830/width);c.scale(sc,sc);
      box(0,0,width+74,128,'#030b13f5',28);
      let x=-width/2;
      cue.words.forEach((w,i)=>{
        text(w.word,x,-3,72,t>=w.start&&t<w.end?mint:'#fff',bold,900,'left');
        x+=widths[i]+18;
      });
    });
  }
  const clock=[0,1.63,4.27,6.04,9.35,13.48,17.77,19.9,22.29,24.67,29.37,32.52];
  const cuts=[...timing.cuts,timing.outro_start];
  return frame=>{
    const t=frame/30;
    if(t>=timing.outro_start)return outro(c,t-timing.outro_start,timing.outro_dur);
    const act=cuts.findIndex(s=>s>t)-1;
    const progress=(t-cuts[act])/(cuts[act+1]-cuts[act]);
    const u=progress*(clock[act+1]-clock[act]);
    const hit=1-ease(u/.55);
    const accent=[1,3,5].includes(act)?red:mint;
    const light=act===0||act===6||act===10;
    const ink=light?black:paper;
    const bg=c.createRadialGradient(370+170*Math.sin(t*2),870,30,540,850,1100);
    bg.addColorStop(0,light?paper:accent===mint?'#3e413c':'#5d3b2e');
    bg.addColorStop(1,light?'#debf9f':'#161414');
    box(540,960,1080,1920,bg);
    if(act===0){
      text('A $6 LATTE',514,391,180,black);
      plate('latte',498,896,1300+hit*165,progress);
    }else if(act===1){

      const second=ease((u-1.25)/.38);
      text('WHY $12?',516,391+hit*52,151,red);
      plate('card',535,844-84*second,940,u/2.65,-.06);
      for(let i=0;i<2;i++){
        const x=i?520+1100*(1-second):520-1100*(1-ease((u-.34)/.43));
        group(x,954+i*205,i?.04:-.04,()=>{
          box(0,0,816,180,i?red:paper,32);
          text('LATTE',-348,-26,46,black,bold,240,'left');
          text('•••• 8042',-348,36,32,black,mono,240,'left');
          text('−$6.00',145,0,106,black);
        });
      }
    }else if(act===2){
      text('PAYMENT',515,365,156,paper);
      orbit(t,902,399,mint);
      plate('server',515,894,1100+420*hit,u/1.77);
      if(u>.64)group(520,1175,-.13,()=>{
        const s=ease((u-.64)/.19);c.scale(s,s);box(0,0,695,178,mint,12);text('APPROVED',0,0,133,black);
      });
    }else if(act===3){
      const p=unit(u/1.69),broken=u>=1.69;
      text(broken?'REPLY LOST':'REPLY SENT',517,357,161,broken?red:paper);
      plate('server',514,629,500,1-u/3.31);
      plate('card',514,1230,603,u/3.31);
      for(let i=-1;i<=1;i++)for(let j=0;j<17;j++)
        box(514+i*61,799+j*17,4,8,paper+'77');
      if(!broken){
        group(514,762+p*213,0,()=>{
          box(0,0,188,113,paper,13);
          for(const s of [-1,1])group(42*s,-18,-s*.58,()=>box(0,0,109,6,black));
        });
      }else{
        const d=u-1.69;
        for(let i=0;i<68;i++)group(514+Math.cos(i*9)*d*(200+i*10),952+Math.sin(i*9)*d*300+230*d*d,i+d*3,()=>box(0,0,5+i%19,9,i%2?red:paper));
        box(514,955,217,130,black,30);
        for(const s of [-1,1])group(514,955,s*.785,()=>box(0,0,103,17,red));
      }
    }else if(act===4){
      const p=unit(u/2.24);
      group(516,854+hit*200,-.09+.04*u,()=>{
        box(0,0,610,1080,'#91abae',95);box(0,0,598,1068,'#030912',91);
        box(0,-478,175,43,'#16282b',24);
        text(p<1?'WAITING':'RETRY',0,-320,101,paper);
        for(let j=0;j<60;j++)group(0,0,TAU*j/60,()=>box(0,-224,5,j%5?13:29,j<60*p?mint:'#254149'));
        ring(0,0,187,mint,9,-Math.PI/2,TAU*p);
        text(p<1?(u).toFixed(1)+'s':'×2',0,0,138,p<1?paper:red);
        label(p<1?'PROCESSING':'SENT AGAIN',0,367,p<1?paper:red);
      });
    }else if(act===5){
      const p=ease((u-1.64)/.62);
      text('NEW ORDER?',518,380,162,red);
      receipt(516-142*p,868-14*p+hit*320,-.08-.11*p,'401',false);
      receipt(1660-1080*p,993,.23-.14*p,'402',true);
    }else if(act===6){
      text('THE TRICK',520,407,173,black);
      plate('chip',520,900,994+hit*740,u/2.13);
      label('BEFORE PAYMENT',520,1300,paper,492);
    }else if(act===7){
      text('ONE TICKET',518,380,143,paper);
      text('PER ORDER',518,577,153,mint);
      plate('chip',521,1056,919+hit*120,1-u/2.39);
    }else if(act===8){
      text('SAME TICKET',514,382,175,mint);
      plate('server',511,1090,864,u/2.38);
      for(const s of [-1,1]){
        const p=unit((u-(s+1)*.43)/1.25);
        const x=516+s*(215-86*p);
        for(let j=0;j<21;j++)box(516+s*(215-86*j/21),665+j*11,6,6,mint);
        label('7F2',x,644+277*p,mint,224);
        text(s<0?'PAY':'RETRY',516+s*215,550,45,paper,mono);
      }
    }else if(act===9){
      const p=ease((u-.62)/.77);
      orbit(t,868,450,mint);
      text(u<3.13?'SAME RECEIPT':'CHARGED ONCE',513,370,144,mint);
      plate('server',520,868,1120-630*p,u/4.7);
      receipt(518,1930-p*1050,-.19+p*.13+.033*Math.sin(u*2),'401',false);
      label('7F2',510,1254,mint,240);
    }else{
      const next=ease((u-.67)/.63);
      text('SECOND LATTE?',515,367,140,black);
      plate('latte',505-150*next,839-177*next,1100-179*next,1-progress,-.29);
      label('7F2',315,902,mint,195);
      plate('latte',1340-665*next,1040,938,progress,.42);
      label('7F3',1340-616*next,1285,red,195);
    }
    c.save();c.globalCompositeOperation=light?'multiply':'screen';
    if(!light)c.drawImage(logo,75,133,logo.width*42/logo.height,42);
    c.restore();
    if(light)text('OLVEN TECH',76,158,38,black,bold,320,'left');
    text('CHECKOUT  /  01',935,156,28,ink,mono,355,'right');
    box(504,1614,855,4,ink+'38');
    const w=855*t/timing.outro_start;
    box(76+w/2,1614,w,4,light?black:accent);
    caption(t);
  };
}
