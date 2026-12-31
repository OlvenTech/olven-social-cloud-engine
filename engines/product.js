// The same transaction moves between customer-facing records and the service trace.
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>1-(1-clamp(x))**3;
const paper='#fff9eb', ink='#101421', mint='#72f4d1', purple='#b8a5ff', red='#fb643d';

export function productFilm(c,timing,logo,subtitles,outro) {
  const text=(value,x,y,size,color,width,align='center',font='800 "Plus Jakarta Sans"')=>{
    c.textAlign=align;c.textBaseline='middle';
    c.font=font.replace(' ', ' '+size+'px ');c.fillStyle=color;
    c.fillText(value,x,y,width);
  };
  const mono=(v,x,y,size,col,w,a)=>text(v,x,y,size,col,w,a,'500 "IBM Plex Mono"');
  const box=(x,y,w,h,r,color)=>{
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  };
  const dot=(x,y,r,color)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  };
  const line=(x,y,u,v,width,color)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  };
  function receipt([,,name,a,b,d,e],hit,good) {
    c.save();c.shadowColor='#01021688';c.shadowBlur=42;c.shadowOffsetY=28;
    c.fillStyle=paper;c.beginPath();c.moveTo(-379,-320);
    for(let j=0;j<40;j++) c.lineTo(-380+19*j,-320+14*(j%2));
    c.lineTo(380,-320);c.lineTo(380,320);
    for(let j=0;j<40;j++) c.lineTo(380-19*j,320-14*(j%2));
    c.closePath();c.fill();c.restore();
    text(name,-319,-207,56,ink,525,'left');
    // A printed contactless glyph.
    for(let j=0;j<4;j++){
      c.beginPath();c.arc(235,-206,19+j*18,-.63,.63);c.strokeStyle=ink;c.lineWidth=8;c.stroke();
    }
    c.setLineDash([10,10]);line(-317,-131,317,-131,3,'#a3a195');c.setLineDash([]);
    for(const [i,k,v] of [[0,a,b],[1,d,e]]){
      c.save();const entry=i?ease((hit+.12)/.34):1;
      c.globalAlpha=entry;c.translate(0,(1-entry)*48+i*122-50);
      if(i) box(-346,-54,692,108,17,good?mint:'#ffccbc');
      text(k,-314,0,45,ink,326,'left');mono(v,314,2,50,ink,278,'right');c.restore();
    }
    let x=-306;
    for(let n=0;x<301;n++){
      const w=3+Math.abs(Math.sin(n*154))*8;
      box(x,179,w,62,0,ink);x+=w+3+(n%5);
    }
  }
  function trace([,,name,from,to,result,status],p,hit,t,accent) {
    mono(name.toUpperCase(),0,-295,37,paper,760);
    const travel=clamp(p*2.45);
    for(const side of [-1,1]){
      c.save();c.translate(side*275,-85);
      for(let i=0;i<3;i++){
        c.save();c.translate(0,52-i*45+Math.sin(2*t+i)*6);c.scale(1,.55);c.rotate(Math.PI/4);
        box(-85,-85,170,170,23,[purple,'#6356c2',side===1&&travel===1?mint:paper][i]);c.restore();
      }
      text(side===-1?from:to,0,163,43,paper,310);c.restore();
    }
    line(-148,-104,148,-104,5,'#ffffff40');line(-148,-104,296*travel-148,-104,6,mint);
    dot(296*travel-148,-104,14,mint);
    const back=clamp((hit+.28)*2);
    const lost=/lost|timeout|offline|fail|error/i.test(result+' '+status);
    const end=148-(lost?148:296)*back;
    line(148,-38,end,-38,6,accent);
    if(lost&&back===1){
      for(const s of [-1,1])line(-17,-38+s*17,17,-38-s*17,8,red);
    }else dot(end,-38,11,accent);
    c.save();c.globalAlpha=ease(hit*4);
    box(-349,172,698,131,32,'#101320');
    text(result,-308,237,43,paper,323,'left');mono(status,308,237,40,accent,260,'right');c.restore();
  }
  function records([kind,,name,a,b,d,e],hit,p,accent) {
    box(-398,-302,796,604,47,'#111521');
    for(let j=0;j<3;j++)dot(-336+j*33,-242,10,[red,'#ffce6d',mint][j]);
    mono(name.toUpperCase(),346,-240,31,paper,524,'right');
    line(-396,-187,396,-187,2,'#ffffff35');
    for(const [i,k,v] of [[0,a,b],[1,d,e]]){
      c.save();const appear=i?ease((hit+.19)*3):ease(.32+p*4);
      c.translate((1-appear)*100,i*218-67);c.globalAlpha=appear;
      text(k,-330,-10,46,paper,320,'left');
      const tone=i?accent:purple;
      if(kind==='split'){
        box(-330,54,660,18,9,'#303444');
        box(-330,54,660*parseInt(v,10)/100*appear,18,9,tone);
      }else{
        box(47,-62,298,104,20,tone+'21');
        if(i===0)line(-340,106,340,106,2,'#ffffff26');
      }
      mono(v,kind==='split'?323:197,-9,51,tone,254,kind==='split'?'right':'center');
      c.restore();
    }
  }
  return frame=>{
    const t=frame/30;
    if(t>=timing.outro_start){outro(c,t-timing.outro_start,timing.outro_dur);return;}
    const s=timing.shots.find(o=>t<o.end)??timing.shots.at(-1);
    const i=s.index, data=timing.product_frames[i], [kind,heading]=data;
    const p=clamp((t-s.start)/(s.end-s.start)), hit=t-s.hit;
    const accent=i<4?red:mint;
    const gradient=c.createRadialGradient(480+156*Math.sin(t*.42),885,48,540,844,1130);
    gradient.addColorStop(0,i>=4?'#146e69':kind==='trace'?'#343261':'#603665');
    gradient.addColorStop(.72,'#121424');gradient.addColorStop(1,'#080a12');
    c.fillStyle=gradient;c.fillRect(0,0,1080,1920);
    c.save();c.globalAlpha=.12;
    for(let j=0;j<9;j++){
      c.beginPath();c.ellipse(520,880,492+j*46,305+j*46,-.44+t*.045,0,2*Math.PI);
      c.strokeStyle=paper;c.lineWidth=1.5;c.stroke();
    }
    c.restore();
    c.save();c.globalCompositeOperation='screen';c.drawImage(logo,75,113,logo.width*49/logo.height,49);c.restore();
    mono(timing.service.toUpperCase(),966,140,29,mint,566,'right');
    const title=heading.split(' ');
    const middle=Math.ceil(title.length/2);
    const lines=heading.length<=11?[heading]:[title.slice(0,middle).join(' '),title.slice(middle).join(' ')];
    lines.forEach((l,j)=>text(l,511,372+(j-(lines.length-1)/2)*128+24*(1-ease(p*8)),
      130,j?mint:paper,885,'center','400 Anton'));
    c.save();c.translate(510,921+13*Math.sin(t*1.72));
    const zoom=.96+.06*p+.047*Math.exp(-Math.abs(hit)*5);
    c.scale(zoom,zoom);c.rotate((kind==='receipt'?.065:.018)*Math.sin(t*.78));
    if(kind==='receipt')receipt(data,hit,i>=4);
    else if(kind==='trace')trace(data,p,hit,t,accent);
    else records(data,hit,p,accent);
    c.restore();
    subtitles(c,timing.word_cues,t);
    for(let j=0;j<6;j++){
      box(103+j*142,1600,128,6,3,'#ffffff30');
      if(j<=i)box(103+j*142,1600,128*(i===j?p:1),6,3,mint);
    }
    const exit=clamp(1-(s.end-t)/.16);
    if(exit)box(0,0,1080*exit**2,1920,0,i===5?'#fff':'#101320');
  };
}
