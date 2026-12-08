// Lightweight survey models in ship-local coordinates: bow +Y, dorsal +Z.
import * as T from './vendor/three.module.min.js';
import {halo} from './celestial.js';
const paint=[0xb6b8ae,0xacaba3,0x888d82,0x9da8a2,0xb38c63,0x849598,0xaaa9a1,0x899da5,0xbab7a5,0xb49976,0x86a6a4];
const stripe=[0x8a3830,0xb89846,0xc28546,0x546e93,0x43646c,0xb88048,0x955953,0x6c818f,0xd49846,0x7e4738,0x317b89];

export function spacecraft(k){
 const vertices=[],normals=[],colors=[];
 const part=(geometry,x,y,z,material,rotate=0)=>{
  geometry.rotateZ(rotate);geometry.translate(x,y,z);
  const g=geometry.index?geometry.toNonIndexed():geometry,p=g.attributes.position,n=g.attributes.normal,c=new T.Color(material);
  for(let i=0;i<p.count;i++){vertices.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(c.r,c.g,c.b);}
  g.dispose();if(g!==geometry)geometry.dispose();
 };
 const box=(x,y,z,w,l,d,color)=>part(new T.BoxGeometry(w,l,d),x,y,z,color);
 const slab=(points,thick,z,color)=>{
  const shape=new T.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
  part(new T.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:1}),0,0,z,color);
 };
 const drum=(x,y,z,r,h,color)=>{
  const g=new T.CylinderGeometry(r*.9,r,h,24);g.rotateX(Math.PI/2);part(g,x,y,z,color);
 };
 const base=paint[k],trim=stripe[k],steel=0x363e45,lights=0x8fd9e3;
 const wing=(side,reach,sweep)=>slab([[side*.18,.9],[side*reach,sweep],[side*(reach-.12),sweep-.36],[side*.15,-.92]],.12,-.04,base);
 if(k===0){
  drum(0,-.24,0,1.01,.25,base);drum(0,-.24,.17,.5,.15,steel);
  for(const s of [-1,1]){slab([[s*.18,.25],[s*.23,1.38],[s*.55,1.23],[s*.78,.17]],.19,-.05,base);box(s*.39,.65,.16,.11,.83,.035,trim);}
  box(.84,.35,.12,.24,.88,.21,base);box(.84,.78,.21,.2,.25,.14,lights);
  for(let i=0;i<7;i++){let a=i*.43;drum(Math.cos(a)*.64,-.28-Math.sin(a)*.6,.16,.105,.05,steel);}
 }else if([2,5,6,8].includes(k)){
  const width=k===6?.82:k===2?.74:.54;
  slab([[-.24,1.38],[.24,1.38],[width,.65],[width,-.92],[.26,-1.23],[-.26,-1.23],[-width,-.92],[-width,.65]],.31,-.12,base);
  for(const s of [-1,1]){
   box(s*(width+.08),-.22,0,.22,1.54,.23,steel);
   for(let i=0;i<(k===2?4:3);i++){box(s*width,-.72+i*.36,.17,.34,.29,.22,i%2?trim:base);box(s*width,-.71+i*.36,.294,.31,.045,.024,steel);}
  }
  box(0,.72,.23,.48,.52,.22,base);box(0,.88,.36,.41,.14,.05,lights);
  box(0,-.14,.23,.21,1.1,.09,trim);
  if(k===8){drum(0,-.45,.34,.16,.09,steel);drum(0,-.45,.41,.08,.06,0xffcf6e);}
 }else{
  const span=[0,1.08,0,.78,1.3,0,0,1.05,0,.85,1.15][k];
  wing(-1,span,k===4?.45:-.55);wing(1,span,k===4?.45:-.55);
  slab([[-.09,1.45],[.09,1.45],[.36,.32],[.38,-.91],[0,-1.21],[-.38,-.91],[-.36,.32]],.24,-.04,base);
  box(0,.27,.23,.29,.61,.14,steel);box(0,.39,.32,.24,.26,.045,lights);
  for(const s of [-1,1]){box(s*.46,-.43,.10,.19,.76,.16,trim);box(s*.52,-.79,.03,.26,.29,.23,steel);}
 }
 // Hull panels, recessed engine apertures and illuminated exhausts.
 for(let i=0;i<4;i++)box(0,-.84+i*.13,.26,.32,.041,.036,steel);
 const exhaust=new T.Group();
 for(const side of [-1,1]){
  box(side*.31,-.94,.04,.32,.32,.24,steel);box(side*.31,-1.12,.04,.23,.055,.14,lights);
  const plume=halo(0x76dfff);plume.position.set(side*.31,-1.25,.03);plume.scale.set(.46,.84,1);exhaust.add(plume);
 }
 const geo=new T.BufferGeometry();
 for(const [n,a] of [['position',vertices],['normal',normals],['color',colors]])geo.setAttribute(n,new T.Float32BufferAttribute(a,3));
 const group=new T.Group();group.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.27})),exhaust);
 group.userData.exhaust=exhaust;return group;
}
