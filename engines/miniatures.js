// Reusable tabletop models. World units are shared so a match cut keeps scale.
import * as T from 'three';
import {RoundedBoxGeometry} from '/rounded.js';

const night = 0x102138, rubber = 0x19222c, steel = 0x9fb1be, ivory = 0xfff4db;
const glass = 0x193f54, gold = 0xffae26, coral = 0xff4523, blue = 0x1264be;
const TAU = 2*Math.PI;
const materials = new Map(), geometry = new Map();

function mesh(parent, shape, color, x,y,z) {
  if (!materials.has(color)) materials.set(color, new T.MeshPhongMaterial({
    color, shininess:color===rubber?8:50, specular:color===glass?0xbad6eb:0x303642,
  }));
  const obj = new T.Mesh(shape, materials.get(color));
  obj.position.set(x,y,z);
  obj.castShadow = obj.receiveShadow = true;
  parent.add(obj);
  return obj;
}
function geo(key, factory) {
  if(!geometry.has(key)) geometry.set(key,factory());
  return geometry.get(key);
}
function box(p,c,x,y,z,w,h,d,r=0) {
  const shape = geo([w,h,d,r].join(),()=>r ? new RoundedBoxGeometry(w,h,d,2,r) : new T.BoxGeometry(w,h,d));
  return mesh(p,shape,c,x,y,z);
}
function cylinder(p,c,x,y,z,r,h,axis='y') {
  const m=mesh(p,geo('c'+r+','+h,()=>new T.CylinderGeometry(r,r,h,40)),c,x,y,z);
  if(axis==='z') m.rotation.x=Math.PI/2;
  if(axis==='x') m.rotation.z=Math.PI/2;
  return m;
}
function ball(p,c,x,y,z,r) {
  return mesh(p,geo('b'+r,()=>new T.SphereGeometry(r,32,20)),c,x,y,z);
}
function group(p,x=0,y=0,z=0) {
  const g=new T.Group(); g.position.set(x,y,z); p.add(g); return g;
}
function rod(p,c,a,b,r=.035) {
  const v=b.clone().sub(a);
  const m=cylinder(p,c,...a.clone().lerp(b,.5).toArray(),r,v.length());
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
}
const sides=[-1,1];

function transit(root,rail,paint,shot) {
  const vehicle=group(root,0,.11,0), floor=group(root);
  const cargo=group(vehicle), wheels=[];
  box(floor,0x394553,0,0,0,8,.22,2.9,.08);
  for(const s of sides){
    box(floor,rail?steel:ivory,0,.13,s*(rail?.68:1.31),7.94,rail?.15:.012,.075);
    if(rail && s===1) for(let j=0;j<16;j++)box(floor,rubber,j*.49-3.67,.115,0,.15,.05,2.1);
    if(!rail) for(let j=0;j<8;j++)box(floor,gold,j-.35-3,.116,s*1.06,.47,.02,.052);
  }
  box(vehicle,night,0,.57,0,5,.31,1.51,.08);
  for(const x of (rail?[-2,-1.24,1.24,2]:[-1.93,.95,1.84]))for(const s of sides) {
    const wheel=group(vehicle,x,.42,s*.76);
    wheels.push(wheel);
    cylinder(wheel,rubber,0,0,0,.405,.29,'z');
    cylinder(wheel,steel,0,0,s*.15,.255,.025,'z');
    cylinder(wheel,night,0,0,s*.17,.13,.04,'z');
    for(let k=0;k<6;k++)cylinder(wheel,rubber,.18*Math.sin(k*TAU/6),.18*Math.cos(k*TAU/6),s*.18,.028,.018,'z');
  }
  box(cargo,ivory,.85,1.65,0,3.36,1.84,1.68,.11);
  for(const s of sides){
    if(rail){
      box(cargo,blue,.86,1.14,s*.844,3.31,.24,.034);
      for(let j=0;j<5;j++)box(cargo,glass,-.42+.64*j,1.86,s*.84,.52,.66,.05,.025);
    }else{
      for(let j=0;j<18;j++)box(cargo,0xe6ddc7,-.67+j*.178,1.66,s*.841,.066,1.59,.042,.016);
      box(cargo,paint,.86,1.61,s*.88,3.32,.32,.032);
    }
  }
  const cab=group(vehicle,-1.78,0,0);
  if(rail){
    box(cab,ivory,.05,1.6,0,1.98,1.93,1.7,.27);
    box(cab,glass,-.11,1.89,0,1.78,.88,1.74,.26);
    box(cab,blue,-.02,1.14,0,2.02,.24,1.74,.08);
    box(cab,night,-1.02,.65,0,.32,.22,.45,.06);
    for(const side of sides)box(cab,gold,-.956,1.34,.58*side,.09,.18,.32,.045);
    // Roof collector and matching overhead contact wire.
    box(cargo,steel,.85,2.6,0,1.87,.14,.88,.04);
    for(const side of sides){
      const joint=new T.Vector3(.94,3.11,.25*side);
      rod(cargo,night,new T.Vector3(.34,2.66,.25*side),joint);
      rod(cargo,night,joint,new T.Vector3(.34,3.46,.25*side));
    }
    box(cargo,rubber,.34,3.47,0,.1,.06,1.12);
    box(floor,night,0,3.67,0,8,.032,.032);
  }else{
  box(cab,paint,0,1.39,0,1.65,1.52,1.77,.18);
  box(cab,glass,-.09,1.71,0,1.54,.75,1.8,.17);
  box(cab,paint,0,2.16,0,1.62,.29,1.84,.14);
  box(cab,steel,-.91,.67,0,.22,.21,1.86,.06);
  for(let i=0;i<5;i++)box(cab,night,-.84,.89+i*.08,0,.055,.047,.94);
  for(const s of sides){
    box(cab,ivory,-.835,.98,s*.665,.09,.19,.27,.04);
    box(cab,paint,-.55,1.73,s*.902,.085,.83,.048);
    box(cab,night,-.64,1.58,s*.99,.12,.32,.15,.04);
    box(cab,gold,-.52,2.35,s*.55,.25,.1,.22,.04);
  }
  }
  const walker = group(root,-1.62,.13,-1.28);
  walker.visible=shot.crossing;
  if(shot.crossing){
    // Behind the cab from the first camera. The reverse angle reveals the same figure.
    for(const side of sides){
      cylinder(walker,night,.095*side,.25,0,.079,.48);
      box(walker,ivory,.095*side,.057,.034,.16,.10,.22,.04);
      cylinder(walker,gold,.205*side,.602,0,.062,.34).rotation.z=side*.25;
    }
    box(walker,gold,0,.632,0,.36,.436,.25,.085);
    box(walker,ivory,0,.615,0,.367,.078,.26,.03);
    ball(walker,0x87492c,0,1,0,.174);
    ball(walker,gold,0,1.09,0,.19).scale.y=.7;
    cylinder(walker,gold,0,1.066,0,.218,.032);
    for(let i=0;i<4;i++){
      const mark=mesh(root,geo("hazard"+i,()=>new T.TorusGeometry(.35+i*.104,.022,6,50)),gold,0,.03,0);
      mark.rotation.x=Math.PI/2;walker.add(mark);
    }
  }
  return ({p,open,travel})=>{
    vehicle.position.x=shot.crossing && shot.index>0?-.45:1-1.45*travel;
    cargo.position.y=rail?0:open*1.07;
    if(rail)vehicle.position.y=.18+open*.64;
    for(const wheel of wheels)wheel.rotation.z=shot.crossing&&shot.index>0?3.58:travel*3.58;
    cab.rotation.z=.045*Math.exp(-((p-.51)**2)*260);
  };
}

function optic(root,phone,paint) {
  const body=group(root);
  box(body,phone?paint:night,0,0,0,phone?2.4:4.5,phone?4.6:2.77,phone?.31:1.3,.24);
  if(phone){
    box(body,rubber,0,0,.17,2.34,4.52,.1,.17);
    box(body,glass,0,0,.24,2.18,4.28,.06,.12);
    box(body,night,0,1.96,.29,.68,.14,.05,.025);
    for(let i=0;i<3;i++)box(body,i===1?paint:ivory,i===1?.21:-.2,1.15-i*.71,.31,1.48,.5,.075,.04);
    box(body,ivory,0,-1.93,.31,.66,.058,.02);
    return ({open,p})=>{body.rotation.y=.43*Math.sin(p*5);body.position.y=.1*Math.sin(p*7);body.scale.z=1+open*3;};
  }
  box(body,paint,-1.68,0,.35,1.14,2.84,1.22,.23);
  box(body,night,.12,1.49,0,1.51,.6,1.2,.17);
  cylinder(body,steel,-1.42,1.5,0,.44,.27);
  cylinder(body,coral,-1.42,1.67,0,.26,.09);
  const parts=[];
  for(const [i,c] of [steel,night,paint,rubber,steel,night,glass].entries()){
    const ring=group(body,.23,0,.65+i*.19);
    parts.push(ring);
    cylinder(ring,c,0,0,0,[1.28,1.21,1.22,1.21,1.16,1.1,.95][i],.21,'z');
    if(i===3)for(let n=0;n<48;n++){
      const a=n*TAU/48;
      box(ring,night,1.21*Math.sin(a),1.21*Math.cos(a),0,.079,.07,.2).rotation.z=-a;
    }
    if(i===6){
      ball(ring,0x052237,0,0,.11,.84).scale.z=.34;
      ball(ring,0x429ab0,-.21,.38,.34,.15).scale.z=.23;
      ball(ring,ivory,-.38,.24,.341,.052);
    }
  }
  return ({open,p})=>{
    parts.forEach((o,i)=>{o.position.z=.65+i*(.19+open*.37);o.rotation.z=p*1.6;});
    body.position.z=-.64-open*1.14;
  };
}

function machine(root,drone,paint) {
  if(drone){
    box(root,ivory,0,0,0,1.6,.84,2.12,.32);
    box(root,night,0,-.36,.97,.92,.76,.7,.16);
    cylinder(root,glass,0,-.34,1.37,.29,.23,'z');
    const rotors=[];
    for(const s of sides) for(const z of sides){
      const end=new T.Vector3(s*1.92,.24,z*1.55);
      rod(root,night,new T.Vector3(),end,.14);
      const spin=group(root,...end.toArray());
      cylinder(spin,paint,0,0,0,.31,.51);
      box(spin,rubber,0,.31,0,2.14,.065,.25,.032);
      for(const side of sides)box(spin,paint,side*.92,.35,0,.24,.025,.25);
      rotors.push(spin);
    }
    return ({time,open})=>{root.position.y=.18*Math.sin(time*3);rotors.forEach((o,i)=>{o.rotation.y=time*(i%2?19:-19);o.position.y=.24+open;});};
  }
  const head=group(root,0,.86,0);
  box(head,ivory,0,0,0,3,2.12,1.99,.56);
  box(head,night,0,0,.68,2.65,1.59,.89,.44);
  box(root,paint,0,-1.08,0,2.06,1.58,1.62,.44);
  cylinder(root,steel,0,-.28,0,.61,.66);
  const eyes=[],arms=[];
  for(const s of sides){
    const eye=ball(head,0x63ffff,s*.59,.06,1.12,.17);eyes.push(eye);
    cylinder(head,paint,s*1.52,0,0,.56,.22,'x');
    const arm=group(root,s*1.29,-.58,0); arms.push(arm);
    box(arm,ivory,0,-.54,0,.51,1.42,.71,.25);
    ball(arm,night,0,-1.28,0,.29);
    box(root,night,s*.61,-2.04,.1,.84,.52,1.44,.22);
  }
  return ({time,p,open})=>{
    head.rotation.y=.55*Math.sin(time*2);head.rotation.z=.11*Math.cos(time*3);head.position.y=.86+open*.88;
    eyes.forEach(o=>o.scale.y=1.58-1.5*Math.exp(-((p-.64)**2)*850));
    arms.forEach((o,i)=>o.rotation.x=Math.cos(time*4+i*Math.PI)*.63);
  };
}

function silicon(root,paint) {
  const layers=[];
  for(const [i,c] of [night,0x02675b,steel,glass,paint].entries()){
    const layer=group(root);layers.push(layer);
    const size=[4,3.86,3.38,3.22,2.65][i];
    box(layer,c,0,0,0,size,.26,size,.08);
    if(!i)for(const s of sides)for(let n=0;n<15;n++){
      box(layer,gold,2.08*s,-.04,n*.24-1.68,.36,.14,.13);
      box(layer,gold,n*.24-1.68,-.04,2.08*s,.13,.14,.36);
    }
    if(i===4)for(let n=0;n<25;n++)
      box(layer,n%3?night:glass,(n%5-2)*.48,.16,(Math.floor(n/5)-2)*.48,.43,.094,.43,.03);
  }
  return ({open,p})=>{root.rotation.y=p*.6;layers.forEach((o,i)=>o.position.y=(i-2)*(.28+.58*open));};
}

function systems(root,prop,paint) {
  if(prop==='wave'){
    const bars=Array.from({length:35},(_,i)=>box(root,i%5?paint:ivory,(i-17)*.17,0,0,.127,1,.4,.045));
    return ({time,open})=>bars.forEach((o,i)=>{
      o.scale.y=.24+3.74*Math.abs(Math.sin(.28*i-time*3)*Math.cos(i*.117+time));
      o.position.z=Math.sin(i*.34-time)*open;
    });
  }
  if(prop==='orbit'){
    ball(root,blue,0,0,0,1.76);
    for(let j=0;j<7;j++){
      const a=(j-3)*.38;
      mesh(root,geo('lat'+j,()=>new T.TorusGeometry(1.76*Math.cos(a),.018,6,80)),ivory,0,1.76*Math.sin(a),0).rotation.x=Math.PI/2;
      mesh(root,geo('lat3',()=>new T.TorusGeometry(1.76,.018,6,80)),ivory,0,0,0).rotation.y=j*Math.PI/7;
    }
    const tilt=group(root);tilt.rotation.z=.52;
    const sat=group(tilt);
    box(sat,gold,0,0,0,.65,.66,.59,.08);
    for(const s of sides)box(sat,night,.78*s,0,0,.78,.12,.69);
    return ({time,open})=>{root.rotation.y=time*.23;sat.position.set((2.42+open*.42)*Math.cos(time*1.6),0,2.42*Math.sin(time*1.6));};
  }
  const nodes=[],pulses=[];
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    const pos=new T.Vector3(2.37*Math.sin(a),1.67*Math.cos(a),1.25*Math.sin(3*a));
    nodes.push(pos);rod(root,steel,new T.Vector3(),pos,.026);
    ball(root,i%2?ivory:paint,...pos.toArray(),.24);
    pulses.push(ball(root,gold,0,0,0,.096));
  }
  ball(root,paint,0,0,0,.76);
  return ({time,open})=>{root.rotation.y=time*.3;pulses.forEach((o,i)=>o.position.copy(nodes[i]).multiplyScalar((time*.85+i*.13+open)%1));};
}

export function miniature(shot,paint) {
  const root=new T.Group(), prop=shot.subject;
  let update;
  if(prop==='road'||prop==='rail') update=transit(root,prop==='rail',paint,shot);
  else if(prop==='drone'||prop==='robot') update=machine(root,prop==='drone',paint);
  else if(prop==='lens'||prop==='phone') update=optic(root,prop==='phone',paint);
  else if(prop==='chip') update=silicon(root,paint);
  else update=systems(root,prop,paint);
  return {root,update};
}
