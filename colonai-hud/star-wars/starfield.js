// Project a seeded, tilted stellar disk once. All coordinates share the map's viewBox.
(()=>{
 const canvas=$('stellarDisk'),points=[];
 let seed=21731;
 function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 function point(x,y,r,color,alpha){points.push(x,y,r,...color,alpha)}
 const cold=[.62,.76,.91],gold=[1,.73,.44],ivory=[1,.94,.8];
 const [cx,cy]=systems[0].point;
 // Broad overlapping dust patches give the individual stars a luminous backdrop.
 for(let i=0;i<850;i++){
  const r=224*random(),a=i%3*2*Math.PI/3+r*.019+(random()-.5)*.65;
  const u=r*Math.cos(a),v=r*.48*Math.sin(a);
  point(cx+u*.9-v*.435,cy+u*.435+v*.9,10+random()*22,r<45?gold:cold,.015+random()*.024);
 }
 // Layered luminous galactic nucleus and diffuse arm knots.
 for(let i=0;i<260;i++){const a=random()*Math.PI*2,r=38*random()**2;point(cx+Math.cos(a)*r,cy+Math.sin(a)*r*.56,3+random()*13,gold,.012+random()*.025)}
 for(let i=0;i<35;i++)point(cx+(random()-.5)*7,cy+(random()-.5)*5,6+random()*21,gold,.065);
 for(let i=0;i<2500;i++)point(random()*375,random()*335,.45+random()*.85,cold,.12+random()*.48);
 for(let i=0;i<(matchMedia('(max-width:680px)').matches?15000:28000);i++){
  const radius=242*Math.pow(random(),.76),arm=i%4;
  const angle=arm*Math.PI/2+radius*.017+(random()+random()-1)*(.38+radius*.0018);
  const u=radius*Math.cos(angle),v=radius*Math.sin(angle)*.55;
  const x=cx+u*.9-v*.435,y=cy+u*.435+v*.9;
  point(x,y,.55+random()**4*2.1,radius<55?gold:random()<.57?ivory:cold,.16+random()*.63);
 }
 for(const [i,system] of systems.entries()){
  const [x,y]=system.point,color=i===0?gold:i===10?[.73,.96,.65]:cold;
  point(x,y,i===0?37:13,color,.08);
  for(let n=0;n<(i===0?550:100);n++){
   const a=random()*2*Math.PI,r=random()**1.7*(i===0?23:14);
   point(x+r*Math.cos(a),y+r*.66*Math.sin(a),.7+random(),color,.2+random()*.6);
  }
 }
 function raster(target){
  const ctx=target.getContext('2d');ctx.scale(target.width/375,target.height/335);
  for(let i=0;i<points.length;i+=7){
   const [x,y,r,R,G,B,a]=points.slice(i,i+7);
   ctx.fillStyle='rgba('+[R,G,B].map(v=>Math.round(v*255)).join(',')+','+a+')';
   if(r<4)ctx.fillRect(x,y,r*.65,r*.65);
   else{
    const gradient=ctx.createRadialGradient(x,y,0,x,y,r/2);
    gradient.addColorStop(0,ctx.fillStyle);gradient.addColorStop(1,'transparent');
    ctx.fillStyle=gradient;ctx.fillRect(x-r/2,y-r/2,r,r);
   }
  }
 }
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
 if(!gl){raster(canvas);return}
 function shader(type,source){
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);return s;
 }
 const program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec3 pos;attribute vec4 tint;uniform float time;varying vec4 c;void main(){float phase=pos.x*.071+pos.y*.113;float twinkle=.78+.22*sin(time*1.2+phase);gl_Position=vec4(pos.x/187.5-1.,1.-pos.y/167.5,0.,1.);gl_PointSize=pos.z*2.4;c=vec4(tint.rgb,tint.a*mix(twinkle,1.,step(4.,pos.z)));}'));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=c.a*pow(max(0.,1.-d*d),2.);gl_FragColor=vec4(c.rgb*a,a);}'));
 gl.linkProgram(program);
 function fallback(){const layer=canvas.cloneNode();canvas.replaceWith(layer);raster(layer)}
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){fallback();return}
 canvas.addEventListener('webglcontextlost',fallback,{once:true});
 gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);
 for(const [name,count,offset] of [['pos',3,0],['tint',4,12]]){
  const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,count,gl.FLOAT,false,28,offset);
 }
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.clearColor(0,0,0,0);
 const time=gl.getUniformLocation(program,'time');let last=-100,stopped=false,elapsed=0,previous=0;
 canvas.addEventListener('webglcontextlost',()=>{stopped=true},{once:true});
 function draw(now){if(stopped)return;requestAnimationFrame(draw);if(document.hidden){previous=0;return}if(now-last<40)return;
 if(!state.paused&&!reducedMotion.matches)elapsed+=Math.min(80,now-(previous||now))*.001;
 previous=now;last=now;gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(time,elapsed);gl.drawArrays(gl.POINTS,0,points.length/7);}
 requestAnimationFrame(draw);
})();
