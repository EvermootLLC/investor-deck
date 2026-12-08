// The route texture stores arc-length samples from the simulation's own navigation paths.
import * as T from './vendor/three.module.min.js';
export function corridors(){
 const paths=[...spans,$('localLane')],width=256,bytes=new Uint8Array(width*paths.length*4);
 const curves=paths.map((p,k)=>{
  const len=p.getTotalLength(),vertices=[];
  for(let i=0;i<width;i++){
   const s=p.getPointAtLength(len*i/(width-1)),x=Math.round(s.x*128),y=Math.round(s.y*128),o=(k*width+i)*4;
   bytes.set([x>>8,x&255,y>>8,y&255],o);vertices.push(new T.Vector3(s.x-187.5,167.5-s.y,0));
  }
  return vertices;
 });
 function at(k,t,out){
  const n=Math.max(0,Math.min(254.999,t*255)),i=Math.floor(n);
  return out.copy(curves[k][i]).lerp(curves[k][i+1],n-i);
 }
 const tex=new T.DataTexture(bytes,width,paths.length);tex.needsUpdate=true;
 const group=new T.Group(),streams=[];
 curves.forEach((pts,k)=>{
  const rail=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0x79cfea,transparent:true,opacity:.19}));
  group.add(rail);
  const geo=new T.BufferGeometry(),count=360,seed=new Float32Array(count*3);
  for(let i=0;i<count;i++)seed.set([i*.618034%1,Math.sin(i*64.2)*.5+.5,i*.414214%1],i*3);
  geo.setAttribute('position',new T.BufferAttribute(seed,3));
  const mat=new T.ShaderMaterial({uniforms:{route:{value:(k+.5)/paths.length},coords:{value:tex},phase:{value:0},tint:{value:new T.Color()},density:{value:.5},px:{value:1},hazard:{value:0}},
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
   uniform sampler2D coords; uniform float route,phase,px,density,hazard;varying float brightness;
   vec2 samplePath(float t){vec4 b=texture2D(coords,vec2((floor(t*255.)+.5)/256.,route))*255.;return vec2(dot(b.rg,vec2(256.,1.))/128.-187.5,167.5-dot(b.ba,vec2(256.,1.))/128.);}
   void main(){float t=fract(position.x+phase*(.8+.4*position.z));vec2 p=samplePath(t),dir=normalize(samplePath(min(t+.008,1.))-samplePath(max(t-.008,0.))+.00001);
   p+=vec2(-dir.y,dir.x)*(position.y-.5)*(1.+3.*sin(3.14159*t));p-=dir*position.z*1.2;
   brightness=(.2+.8*pow(position.y,2.))*smoothstep(0.,.055,t)*(1.-smoothstep(.945,1.,t))*(1.-hazard*.48*step(.42,fract(t*5.+phase*3.)));
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.,1.);gl_PointSize=px*(.7+position.z*1.1);}`,
   fragmentShader:'uniform vec3 tint;varying float brightness;void main(){gl_FragColor=vec4(tint,brightness*(1.-smoothstep(.10,.50,length(gl_PointCoord-.5))));}'});
  const flow=new T.Points(geo,mat);flow.frustumCulled=false;group.add(flow);streams.push({flow,rail});
 });
 function update(clock,pixel,quality){
  const selected=state.inspector==='system'?-1:(state.mapHull??charter),ion=interference();
  streams.forEach(({flow,rail},k)=>{
   const local=k===routes.length,job=state.coverJob,f=state.flights.find(v=>v.route===k);
   const active=local?job&&!job.delivered:f,held=!!(f?.held||f?.beaconWatch===state.watch),hazard=held||k===ion;
   const color=hazard?0xffa452:local&&active?0x7dffad:k===selected?0xffcf79:0x89d9ee;
   flow.visible=!!active;rail.visible=!local||!!active||k===selected;
   rail.material.color.setHex(color);rail.material.opacity=k===selected?.94:active?.35:.14;
   const u=flow.material.uniforms;u.phase.value=clock*(held?.012:.074);u.px.value=pixel;u.hazard.value=Number(hazard);u.tint.value.setHex(color);
   flow.geometry.setDrawRange(0,Math.floor((135+Math.min(5,(f||job)?.qty||1)*45)*quality));
  });
 }
 return {group,update,at};
}
