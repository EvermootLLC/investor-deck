'use strict';
function surface(canvas){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return null;
 const ratio=Math.min(2,window.devicePixelRatio||1);
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}
 const ctx=canvas.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);return {ctx,w,h};
}
function stroke(ctx,points,color,width=1){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
function dot(ctx,x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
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
 const event=activeEvent?.type.name;
 if(event==='Flooding'||event==='Drought'){
  const points=Array.from({length:49},(_,i)=>[river(i/48)*w,i*h/48]);
  stroke(c,points,event==='Flooding'?'#59988c66':'#93805e',w*(event==='Flooding'?.085:.05));
  stroke(c,points,'#365e56',w*(event==='Flooding'?.052:.018));
 }
 if(event==='Storm'){
  const drift=reduced?0:t*38;
  for(let j=0;j<28;j++){const x=(j*47+drift)%w,y=(j*29+drift*2)%h;stroke(c,[[x,y],[x-3,y+7]],'#bac8b955');}
 }
 if(event==='War'){stroke(c,[[w*.86,h*.32],[w*.90,h*.41]],'#cf8469',4);}
 for(const v of ventures){
  const [px,py]=places[v.site.place],x=(px+.045)*w,y=(py+.065)*h;
  const rw=Math.max(13,w*.046),rh=Math.max(9,h*.05);
  c.fillStyle='#29271c';c.fillRect(x,y,rw,rh);c.strokeStyle='#ccab6a';c.strokeRect(x,y,rw,rh);
  if(v.progress>=1)stroke(c,[[x,y],[x+rw/2,y-rh*.4],[x+rw,y]],'#b59a68',2);
  if(v.progress>=2)stroke(c,[[x,y+rh],[x+rw,y]],'#b59a68',2);
  if(v.progress===3||v.damaged){c.fillStyle=v.damaged?'#876d55':'#aa956c';c.fillRect(x,y,rw*(v.damaged?.6:1),rh*.7);}
  if(v.damaged)stroke(c,[[x+rw*.6,y],[x+rw*.8,y+rh]],'#db8e70',2);
  c.font='bold 10px monospace';c.fillStyle='#f2d598';c.fillText(v.site.name,x,y+rh+10);
 }
 drawSettlers(c,w,h,t,blend);
}
function plot(canvas,series,palette,domain,grid=true){
 const s=surface(canvas);if(!s)return;const {ctx:c,w,h}=s,all=series.flat(),lo=domain?domain[0]:Math.min(...all)-1,hi=domain?domain[1]:Math.max(...all)+1;
 if(grid){for(let i=1;i<5;i++)stroke(c,[[0,h*i/5],[w,h*i/5]],'#42483877',.6);for(let i=0;i<8;i++)stroke(c,[[w*i/7,2],[w*i/7,h-2]],'#42483855',.6);}
 series.forEach((line,j)=>{const points=line.map((v,i)=>[2+(w-5)*i/(line.length-1),3+(hi-v)/(hi-lo)*(h-7)]);if(j===0){const grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,palette[j]+'40');grad.addColorStop(1,palette[j]+'02');c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineTo(w-3,h);c.lineTo(2,h);c.closePath();c.fillStyle=grad;c.fill();}stroke(c,points,palette[j],grid?1.6:1.1);dot(c,...points.at(-1),1.8,palette[j]);});
}
