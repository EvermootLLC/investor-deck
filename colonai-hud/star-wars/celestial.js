// All bodies are illustrative surfaces. Atlas coordinates are navigation coordinates.
import * as T from './vendor/three.module.min.js';

const vertex = `
varying vec3 surface;
varying vec3 facing;
void main(){
 surface=position;
 facing=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const noise = `
float hash(vec3 p){p=fract(p*.31831+vec3(.11,.37,.73));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise3(vec3 p){
 vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){return noise3(p)*.54+noise3(p*2.09)*.27+noise3(p*4.33)*.13+noise3(p*8.72)*.06;}
`;
const fragment = `
varying vec3 surface;varying vec3 facing;
uniform float kind;uniform float clock;uniform vec3 darkTone;uniform vec3 lightTone;
`+noise+`
void main(){
 vec3 n=normalize(surface),v=normalize(facing),p=n*3.8+kind*4.;
 float field=fbm(p),fine=noise3(p*15.);
 float ridges=1.-abs(fract(field*6.)*2.-1.);
 vec3 color=mix(darkTone,lightTone,smoothstep(.28,.74,field));
 float emissive=0.;
 if(kind==10.){float bands=sin(n.y*45.+field*8.+sin(n.x*7.)*.4);color=mix(darkTone,lightTone,.48+.34*bands+.15*fine);}
 else if(kind==7.){emissive=pow(ridges,19.)*smoothstep(.4,.65,field);color*=.7;}
 else if(kind==2.){color*=.72+.45*step(.48,noise3(floor(p*7.)*.19));color+=lightTone*pow(ridges,10.)*.5;}
 else if(kind==1.||kind==9.){color=mix(vec3(.035,.17,.26),color,smoothstep(.46,.49,field));}
 else if(kind==6.){color*=.58+.65*ridges;}
 else if(kind==3.||kind==11.){color*=.76+.26*ridges+.12*fine;}
 float sunlight=dot(v,normalize(vec3(-.78,.52,.62)));
 float light=max(.08,sunlight);
 if(kind==11.)light+=.19*max(0.,dot(v,normalize(vec3(.72,.16,.41))));
 vec3 clouds=mix(color,vec3(.85,.87,.88),smoothstep(.58,.74,fbm(p*1.7+vec3(clock*.012,0,0)))*.67);
 if(kind!=1.&&kind!=9.&&kind!=5.)clouds=color;
 vec3 lit=clouds*(light*1.3+.08);
 if(kind==0.||kind==4.||kind==5.||kind==6.){
 vec2 uv=vec2(atan(n.z,n.x),asin(n.y)) * vec2(37.,59.);
 float streets=pow(max(abs(cos(uv.x+sin(uv.y*.16)*2.)),abs(cos(uv.y))),16.);
 lit+=vec3(1.,.55,.17)*streets*pow(fine,3.)*(1.-smoothstep(-.4,.65,sunlight))*(kind==0.?1.15:.45);
 }
 lit+=vec3(1.,.22,.015)*emissive;
 float rim=pow(1.-max(v.z,0.),3.4);
 lit+=mix(lightTone,vec3(.27,.62,.91),.4)*rim*(.27+.9*max(0.,sunlight));
 gl_FragColor=vec4(lit,1.);
}`;
const colors=[
 [0x181e2d,0x8799b6],[0x263a40,0x7eab82],[0x164e61,0x9ee8df],[0x69342b,0xd1a369],
 [0x343322,0xaaa479],[0x3f3831,0xc5b795],[0x283537,0x999e87],[0x29242b,0x75635b],
 [0x454229,0xb1a173],[0x584732,0xe2c197],[0x954730,0xffe1b0],[0x8b5034,0xebc890]
];
export function planet(i,detail=true){
 const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{
 kind:{value:i},clock:{value:0},darkTone:{value:new T.Color(colors[i][0])},lightTone:{value:new T.Color(colors[i][1])}}});
 return new T.Mesh(new T.SphereGeometry(1,detail?56:16,detail?32:10),material);
}
export function halo(color,opacity=.9){
 const material=new T.SpriteMaterial({map:haloTexture(),color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 return new T.Sprite(material);
}
let glow;
function haloTexture(){
 if(glow)return glow;
 const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
 [[0,1],[.06,.95],[.15,.56],[.35,.15],[.68,.035],[1,0]].forEach(([r,a])=>g.addColorStop(r,'rgba(255,255,255,'+a+')'));ctx.fillStyle=g;ctx.fillRect(0,0,96,96);glow=new T.CanvasTexture(c);return glow;
}
export function stellarSurface(){
 return new T.Mesh(new T.SphereGeometry(1,24,14),new T.ShaderMaterial({uniforms:{clock:{value:0}},vertexShader:vertex,
 fragmentShader:'varying vec3 surface;varying vec3 facing;uniform float clock;'+noise+
 'void main(){float granule=fbm(normalize(surface)*14.+clock*.07);gl_FragColor=vec4(vec3(1.,.43,.12)+vec3(.3,.61,.63)*granule+pow(max(normalize(facing).z,0.),.5)*.36,1.);}' }));
}
export function galaxyDust(){
 // Keep the chart center dark, with broad, low-contrast spiral arms at its edges.
 const c=document.createElement('canvas');c.width=c.height=768;
 const g=c.getContext('2d');g.fillStyle='#07121e';g.fillRect(0,0,768,768);
 const core=g.createRadialGradient(365,357,0,365,357,155);
 core.addColorStop(0,'rgba(165,117,84,.18)');core.addColorStop(.3,'rgba(99,100,115,.12)');core.addColorStop(1,'rgba(16,37,53,0)');
 g.fillStyle=core;g.fillRect(0,0,768,768);
 g.translate(390,364);g.rotate(-.34);g.scale(1.2,.77);g.filter='blur(2.4px)';
 for(let arm=0;arm<3;arm++){
  for(let band=0;band<55;band++){
   g.beginPath();g.strokeStyle=arm===1?'rgba(82,108,159,.031)':'rgba(63,143,154,.025)';
   g.lineWidth=1.4+3*Math.pow(Math.sin(band*8.2),2);
   for(let n=0;n<240;n++){
    const r=28+n*1.7+band*.96;
    const angle=n*.014+arm*2.094+Math.sin(n*.041+band*.06)*.06;
    const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
    if(n)g.lineTo(x,y);else g.moveTo(x,y);
   }
   g.stroke();
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const dust=new T.Mesh(new T.PlaneGeometry(780,780),new T.MeshBasicMaterial({map,depthWrite:false}));
 dust.position.z=-56;return dust;
}
export function starCloud(count){
 let seed=771913;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const pos=[],color=[],size=[],phase=[];
 for(let i=0;i<count;i++){
  pos.push((rand()-.5)*620,(rand()-.5)*460,-8-rand()*36);
  const v=.18+rand()*.34;color.push(v*.81,v*.92,v);
  size.push(.55+Math.pow(rand(),5)*1.65);phase.push(rand()*6.283);
 }
 const geo=new T.BufferGeometry();for(const [name,array,n] of [['position',pos,3],['tint',color,3],['size',size,1],['phase',phase,1]])geo.setAttribute(name,new T.Float32BufferAttribute(array,n));
 const mat=new T.ShaderMaterial({uniforms:{clock:{value:0},pixels:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute vec3 tint;attribute float size,phase;uniform float clock,pixels;varying vec3 light;
 void main(){vec4 mv=modelViewMatrix*vec4(position,1.);light=tint*(.72+.18*sin(clock*.5+phase)+size*.14);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*pixels*390./-mv.z,1.,8.*pixels);}`,
 fragmentShader:'varying vec3 light;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-3.*r*r)*(1.-smoothstep(.72,1.,r));gl_FragColor=vec4(light,a);}'});
 return new T.Points(geo,mat);
}
