// Cartographic symbols use one flat ink palette per world; the dossier owns the globe.
import * as T from './vendor/three.module.min.js';
const inks=['#e6ca88','#86dcc4','#83e8e8','#e0a178','#a7bb9f','#e4bd88','#a9c0bd','#fc9165','#c0a789','#85d1cb','#f3c78f','#eec181'];
export function atlasDisc(i){
 const ink=inks[i],c=document.createElement('canvas');c.width=c.height=128;
 const g=c.getContext('2d');g.translate(64,64);g.strokeStyle=ink;g.fillStyle='#101d2a';
 g.beginPath();g.arc(0,0,52,0,2*Math.PI);g.fill();g.lineWidth=3;g.stroke();g.save();g.clip();
 g.rotate((i%4-2)*.18);
 g.fillStyle=ink;g.globalAlpha=.79;
 for(let row=-6;row<=6;row++){
  const y=row*10;g.beginPath();
  for(let x=-56;x<=56;x+=2){
   const wave=i===10?Math.sin(x*.042+row)*2.5:Math.sin(x*.055+i+row*.45)*(4+i%4)+Math.sin(x*.1+row)*2;
   if(x===-56)g.moveTo(x,y+wave);else g.lineTo(x,y+wave);
  }
  g.lineWidth=i===10?4+2*Math.cos(row):2+i%3;g.stroke();
 }
 if(i===0||i===4||i===5){g.lineWidth=2;for(let x=-36;x<52;x+=16){g.beginPath();g.moveTo(x,-52);g.lineTo(x+27,52);g.stroke()}}
 g.restore();g.lineWidth=2;g.beginPath();g.arc(0,0,59,-1.48,-.62);g.stroke();
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 return new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
}

// Distant traffic is an illustrative layer. Only registered hulls get selection targets.
export function civilianTraffic(lanes){
 const count=routes.length*5, vertices=new Float32Array(count*9*3),colors=new Float32Array(vertices.length);
 const geo=new T.BufferGeometry(),positions=new T.BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',positions);
 for(let j=0;j<count;j++){
  const hue=new T.Color(j%3===0?0xddd0f1:0xacbfe1);
  [1,.88,.74,1,.62,.04,.62,.04,.58].forEach((v,n)=>{const o=(j*9+n)*3;colors.set([hue.r*v,hue.g*v,hue.b*v],o)});
 }
 geo.setAttribute('color',new T.BufferAttribute(colors,3));
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.88,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}));
 mesh.frustumCulled=false;mesh.position.z=.8;
 const p=new T.Vector3(),q=new T.Vector3();
 const shape=[[2.5,0],[-1.25,1.25],[-1.25,-1.25],[-.9,0],[-1.2,.67],[0,0],[-1.2,-.67],[0,0],[-.9,0]];
 function update(t){
  for(let j=0;j<count;j++){
   const k=Math.floor(j/5),reverse=j%2===0,phase=(j*.618034+t*(.035+(j%7)*.005))%1;
   const along=reverse?1-phase:phase;
   lanes.at(k,along,p);lanes.at(k,Math.min(.999,along+.005),q);
   q.sub(p).normalize();if(reverse)q.negate();
   const side=(5+(j%3)*2)*Math.sin(Math.PI*phase),x=p.x-q.y*side,y=p.y+q.x*side;
   const size=Math.min(1,phase*16,(1-phase)*16),tail=5+(j%5)*1.8;
   shape[5][0]=shape[7][0]=-tail;
   shape.forEach(([f,s],n)=>{const o=(j*9+n)*3;vertices[o]=x+(q.x*f-q.y*s)*size;vertices[o+1]=y+(q.y*f+q.x*s)*size});
  }
  positions.needsUpdate=true;
 }
 return {mesh,update};
}
