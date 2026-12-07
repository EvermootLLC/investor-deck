'use strict';
function surface(canvas){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return null;
 const ratio=Math.min(2,window.devicePixelRatio||1);
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}
 const ctx=canvas.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);return {ctx,w,h};
}
function stroke(ctx,points,color,width=1){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
function dot(ctx,x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
function seal(){
 const ctx=$('seal').getContext('2d');ctx.clearRect(0,0,90,90);ctx.strokeStyle='#bd9b62';ctx.lineWidth=1.7;
 function limb(x,y,a,l,d){const xx=x+Math.cos(a)*l,yy=y+Math.sin(a)*l;stroke(ctx,[[x,y],[xx,yy]],'#d6bc83',d*.65);if(d>1){limb(xx,yy,a-.50,l*.71,d-1);limb(xx,yy,a+.52,l*.71,d-1);}}
 limb(45,61,-Math.PI/2,17,5);for(const sign of [-1,1]){limb(45,57,-Math.PI/2+sign*.80,16,4);limb(45,59,Math.PI/2+sign*.78,8,3);}
 ctx.beginPath();ctx.arc(45,43,36,.52,Math.PI*2+.40);ctx.strokeStyle='#a48b59';ctx.lineWidth=1.3;ctx.stroke();
}
let land=null,landW=0,landH=0;
function river(y){return .79+.054*Math.sin(y*6.6+.3)-.11*Math.exp(-((y-.57)**2)/.035);}
function terrain(canvas,w,h){
 const c=canvas.getContext('2d');c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
 const pt=(x,y)=>[x*w,y*h],path=(pts,col,l)=>stroke(c,pts.map(p=>pt(...p)),col,l);
 c.fillStyle='#1b2118';c.fillRect(0,0,w,h);
 let n=93;const rand=()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296;};
 const f=(x,y)=>Math.sin(9*x+2*y)+.65*Math.cos(12*y+3*x)+.5*Math.sin(17*x-9*y)+.2*Math.cos(19*y+4*x);
 const step=6;const gx=Math.ceil(w/step),gy=Math.ceil(h/step);
 const values=Array.from({length:gy+1},(_,j)=>Array.from({length:gx+1},(_,i)=>f(i*step/w,j*step/h)));
 for(let level=-2;level<2.1;level+=.19){c.beginPath();for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){
   const a=values[j][i],b=values[j][i+1],d=values[j+1][i],e=values[j+1][i+1];
   const coords=[];if((a>level)!==(b>level))coords.push([i+(level-a)/(b-a),j]);if((b>level)!==(e>level))coords.push([i+1,j+(level-b)/(e-b)]);if((d>level)!==(e>level))coords.push([i+(level-d)/(e-d),j+1]);if((a>level)!==(d>level))coords.push([i,j+(level-a)/(d-a)]);
   for(let k=1;k<coords.length;k+=2){c.moveTo(coords[k-1][0]*step,coords[k-1][1]*step);c.lineTo(coords[k][0]*step,coords[k][1]*step);}
  }c.strokeStyle='#41493685';c.lineWidth=.75;c.stroke();}
 for(let i=0;i<1450;i++){c.fillStyle=i%2?'#aebe8730':'#11170e60';c.fillRect(rand()*w,rand()*h,1,1);}
 const rpts=Array.from({length:81},(_,i)=>[river(i/80),i/80]);
 path(rpts,'#728674',w*.053);path(rpts,'#283e36',w*.047);for(const offset of [-.014,-.006,.008,.017])path(rpts.map(([x,y])=>[x+offset+.002*Math.sin(y*35),y]),'#537368',.65);
 const roads=[[[.06,.52],[.19,.40],[.30,.45],[.43,.51],[.59,.59],[.71,.49],[.81,.44],[.93,.33]],[[.35,.90],[.33,.69],[.40,.59],[.43,.51],[.5,.31],[.60,.24],[.69,.09]],[[.33,.69],[.48,.71],[.59,.59]]];
 for(const road of roads){path(road,'#33372a',6);path(road,'#887553',3);path(road,'#b6a67c',.65);}
 // Terraced barley strips and furrows.
 for(let j=0;j<3;j++){let x=(.12+j*.058)*w,y=.67*h;c.save();c.translate(x,y);c.rotate(.15);c.fillStyle='#49452a';c.fillRect(0,0,w*.047,h*.14);c.strokeStyle='#8d8152';c.strokeRect(0,0,w*.047,h*.14);for(let k=1;k<6;k++)stroke(c,[[k*w*.007,2],[k*w*.007,h*.14-1]],'#ab915c',.7);c.restore();}
 // Engraved roofs, ridge lines, windows and shadows.
 for(const [x,y,scale,angle] of [[.42,.44,1.45,-.12],[.48,.46,.8,-.15],[.49,.28,1.12,.15],[.54,.33,.68,.12],[.57,.55,1.2,.22],[.62,.54,.62,.22],[.39,.56,.85,-.2],[.33,.48,.67,-.2],[.35,.41,.71,-.2],[.56,.20,.67,.18],[.25,.58,.78,.14]]){
  c.save();c.translate(x*w,y*h);c.rotate(angle);const rw=Math.max(8,w*.038)*scale,rh=h*.041*scale;
  c.fillStyle='#090d09aa';c.fillRect(2,4,rw,rh);c.fillStyle='#777059';c.fillRect(0,0,rw,rh);c.fillStyle='#484634';c.fillRect(0,rh*.52,rw,rh*.48);c.strokeStyle='#afa07b';c.lineWidth=.8;c.strokeRect(0,0,rw,rh);
  stroke(c,[[0,rh/2],[rw,rh/2]],'#ccbb8a',1);for(let i=3;i<rw;i+=3)stroke(c,[[i,1],[i,rh/2-1]],'#a6987466',.6);c.restore();
 }
 for(let i=0;i<235;i++){const x=rand(),y=rand();if((x>.23&&x<.77&&y>.17&&y<.86)||Math.abs(x-river(y))<.033)continue;
 const xx=x*w,yy=y*h,s=2+rand()*2;c.fillStyle='#384431';c.beginPath();c.moveTo(xx,yy-s*2);c.lineTo(xx+s,yy+s);c.lineTo(xx-s,yy+s);c.closePath();c.fill();stroke(c,[[xx-s,yy+s],[xx,yy-s*2]],'#657052',.75);}
 for(const [label,x,y] of [['BARLEY FIELDS',.12,.89],['NORTH FORGE',.39,.18],['COUNCIL HALL',.33,.38],['STOREHOUSE',.53,.68],['ASH RIVER',.80,.76]]){
  c.font=(w<500?'8':'10')+'px monospace';c.lineWidth=3;c.strokeStyle='#182015';c.strokeText(label,x*w,y*h);c.fillStyle='#d4c9a4';c.fillText(label,x*w,y*h);}
}
function drawMap(t,blend){
 const canvas=$('map'),s=surface(canvas);if(!s)return;const {ctx:c,w,h}=s;
 if(!land||landW!==canvas.width||landH!==canvas.height){land=document.createElement('canvas');land.width=landW=canvas.width;land.height=landH=canvas.height;terrain(land,w,h);}
 c.drawImage(land,0,0,w,h);
 for(const [i,a] of agents.entries()){
  const x=((a.px??a.x)*(1-blend)+a.x*blend)*w,y=((a.py??a.y)*(1-blend)+a.y*blend)*h;
  if(i===selected){c.setLineDash([3,4]);stroke(c,[[x,y],[a.dx*w,a.dy*h]],'#b1e6d394',1);c.setLineDash([]);c.beginPath();c.arc(x,y,6.5+1.2*Math.sin(t*2),0,7);c.strokeStyle=colors.jade;c.lineWidth=1.3;c.stroke();}
  dot(c,x,y,3.3,'#182019');dot(c,x,y,i===selected?2.7:1.9,i===selected?'#baffeb':colors.gold);
 }
}
const spheres=agents.map((a,i)=>{const y=1-2*(i+.5)/agents.length,ang=i*2.399963;return [Math.sqrt(1-y*y)*Math.cos(ang),y,Math.sqrt(1-y*y)*Math.sin(ang)];});
function globe(t){
 const s=surface($('network'));if(!s)return;const {ctx:c,w,h}=s;const r=Math.min(h*.42,w*.37),cx=w*.5,cy=h*.46;
 const ang=t*.11,rot=([x,y,z])=>{const a=x*Math.cos(ang)+z*Math.sin(ang),b=-x*Math.sin(ang)+z*Math.cos(ang);return [cx+a*r,cy+(y*.97-b*.24)*r,b*.97+y*.24];};
 for(let j=1;j<9;j++){const lat=j*Math.PI/9;const pts=[];for(let i=0;i<=60;i++){const lon=i*Math.PI/30;pts.push(rot([Math.sin(lat)*Math.cos(lon),Math.cos(lat),Math.sin(lat)*Math.sin(lon)]));}stroke(c,pts,'#69735147',.6);}
 for(let j=0;j<14;j++){const lon=j*Math.PI/7;const pts=[];for(let i=0;i<=36;i++){const lat=i*Math.PI/36;pts.push(rot([Math.sin(lat)*Math.cos(lon),Math.cos(lat),Math.sin(lat)*Math.sin(lon)]));}stroke(c,pts,'#92967453',.65);}
 c.save();c.strokeStyle='#baaa672e';c.setLineDash([2,5]);c.beginPath();c.ellipse(cx,cy,r*1.19,r*.98,-.26,0,Math.PI*2);c.stroke();c.restore();
 const nodes=spheres.map(rot);
 for(const [i,j,kin] of edges){const a=nodes[i],b=nodes[j];stroke(c,[a,b],kin?'#d0ae646e':'#77b9a55b',.8);}
 for(let k=0;k<5;k++){const [i,j]=edges[(Math.floor(t/3)+k*9)%edges.length],q=(t/3+k*.19)%1;dot(c,nodes[i][0]*(1-q)+nodes[j][0]*q,nodes[i][1]*(1-q)+nodes[j][1]*q,1.9,'#fff3b4');}
 nodes.forEach(([x,y,z],i)=>{const color=agents[i].report===bulletin?colors.jade:colors.gold;dot(c,x,y,4+z,color+'22');dot(c,x,y,i===selected?3.8:2+z*.6,color);});
 if(w>290){c.font='10px monospace';c.fillStyle='#979c84';c.fillText('NODES',12,21);c.fillText('LINKS',12,58);c.font='16px monospace';c.fillStyle=colors.gold;c.fillText(String(agents.length),12,38);c.fillText(String(edges.length),12,75);}
}
function plot(canvas,series,palette,domain,grid=true){
 const s=surface(canvas);if(!s)return;const {ctx:c,w,h}=s,all=series.flat(),lo=domain?domain[0]:Math.min(...all)-1,hi=domain?domain[1]:Math.max(...all)+1;
 if(grid){for(let i=1;i<5;i++)stroke(c,[[0,h*i/5],[w,h*i/5]],'#42483877',.6);for(let i=0;i<8;i++)stroke(c,[[w*i/7,2],[w*i/7,h-2]],'#42483855',.6);}
 series.forEach((line,j)=>{const points=line.map((v,i)=>[2+(w-5)*i/(line.length-1),3+(hi-v)/(hi-lo)*(h-7)]);if(j===0){const grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,palette[j]+'40');grad.addColorStop(1,palette[j]+'02');c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineTo(w-3,h);c.lineTo(2,h);c.closePath();c.fillStyle=grad;c.fill();}stroke(c,points,palette[j],grid?1.6:1.1);dot(c,...points.at(-1),1.8,palette[j]);});
}
