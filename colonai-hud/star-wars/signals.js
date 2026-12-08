// Display sampled arrival paths for the selected hull using the live lane and clearance state.
(()=>{
 const field=$('signalField').getContext('2d'),arrival=$('arrivalPlot').getContext('2d'),load=$('loadPlot').getContext('2d');
 const random=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
 // Cache the same curves used for ship positions and touch selection.
 const paths=[...spans,$('localLane')].map(path=>{
  const length=path.getTotalLength();
  return Array.from({length:181},(_,n)=>path.getPointAtLength(length*n/180));
 });
 function sample(points,t){
  const i=Math.max(0,Math.min(179.999,t*180)),a=points[Math.floor(i)],b=points[Math.floor(i)+1];
  return [a.x+(b.x-a.x)*(i%1),a.y+(b.y-a.y)*(i%1)];
 }
 function selectedGlow(color){return color==='#ffe7ab'?5:2}
 function stream(index,count,color,clock){
  const points=paths[index];
  field.strokeStyle=color;field.fillStyle=color;
  for(let n=0;n<count;n++){
   const t=(clock*(.7+random(n+23)*.6)+random(n+index*71))%1;
   const [x,y]=sample(points,t),[px,py]=sample(points,Math.max(0,t-.055));
   const drift=Math.sin(t*Math.PI)*2.4*(random(n+59)-.5);
   field.globalAlpha=.18+.65*Math.sin(t*Math.PI);field.lineWidth=.35+random(n+10)*.85;field.shadowColor=color;field.shadowBlur=selectedGlow(color);
   field.beginPath();field.moveTo(px,py+drift);field.lineTo(x,y+drift);field.stroke();
   field.fillRect(x-.45,y+drift-.45,1.1,1.1);
  }
  field.globalAlpha=1;field.shadowBlur=0;
 }
 let lastKey='',phase=0,lastTime=0,lastPaint=-100,branches=[];
 function chartGrid(ctx){
  ctx.clearRect(0,0,280,64);ctx.strokeStyle='#27434e';ctx.lineWidth=.7;ctx.beginPath();
  for(let x=0;x<280;x+=28){ctx.moveTo(x,0);ctx.lineTo(x,64)}
  for(let y=12;y<64;y+=16){ctx.moveTo(0,y);ctx.lineTo(280,y)}ctx.stroke();
 }
 function refresh(k,f){
  const local=k===fleet.length,j=state.coverJob,port=local?10:routes[k].b;
  const active=local?j&&!j.delivered:f&&!(k===charter&&j?.arrived);
  const hold=!!f?.held,ion=!local&&interference()===k;
  const traffic=state.flights.filter(v=>routes[v.route].b===port).length;
  const target=k===charter&&j?j.snapshot.deadline:k===charter&&state.charter?state.charter.deadline:local?j?.coverDue:f?.due;
  const eta=local?j?.coverDue:f?.due;
  branches=[];let onTime=0;
  for(let i=0;active&&i<128;i++){
   const u=random(i+state.watch*41+k*811),slip=hold?0:u<.1?-1:u<.84-(ion?.22:0)-.045*traffic?0:u<.96?1:2;
   const charterSample=(i+.5)/128;
   const offset=k===charter?(charterSample<.12?-1:charterSample<.74?0:charterSample<.94?1:2):slip;
   const late=eta+offset-target;onTime+=late<=0;branches.push({late,u,wiggle:random(i+518)});
  }
  $('arrivalChance').textContent=active?Math.round(onTime/128*100)+'% by W'+target:'No pending arrival';
  chartGrid(arrival);
  for(const b of branches){
   const y=Math.max(4,Math.min(60,28+b.late*10+(b.u-.5)*12));
   arrival.strokeStyle=b.late>0?'rgba(242,151,95,.24)':'rgba(112,225,202,.23)';arrival.beginPath();arrival.moveTo(0,32);arrival.bezierCurveTo(79,8+b.wiggle*46,152,y,278,y);arrival.stroke();
  }
  $('cargoLoad').textContent=state.flights.reduce((n,v)=>n+v.qty,0)+' crates in flight';
  chartGrid(load);routes.forEach((r,i)=>{
   const flight=state.flights.find(v=>v.route===i);
   for(let n=0;n<5;n++){load.fillStyle=n<(flight?.qty||0)?i===k?'#f9ce83':'#69c8bd':'#203540';load.fillRect(3+i*28,53-n*10,20,6)}
  });
 }
 function paint(now){
  if(document.hidden){lastTime=0;return}
  const k=state.mapHull??charter,f=state.flights.find(v=>v.route===k),key=[state.watch,k,state.coverJob?.eta,state.coverJob?.arrived,state.paused].join('/');
  const changed=lastKey!==key;
  if(changed){refresh(k,f);lastKey=key}
  if(!changed&&(state.paused||reducedMotion.matches||now-lastPaint<32)){return}
  if(!state.paused&&!reducedMotion.matches)phase+=Math.min(80,now-(lastTime||now))*.00016;
  lastTime=lastPaint=now;field.setTransform(2,0,0,2,0,0);field.clearRect(0,0,375,335);
  state.flights.forEach(flight=>{
   const selected=flight.route===k;
   stream(flight.route,selected?65:30,selected?'#ffe7ab':'#98ddde',phase+flight.id*.13);
  });
  const job=state.coverJob;
  if(job&&!job.delivered){
   const t=coverProgress(job),points=paths[spans.length];
   stream(spans.length,55,'#b5ffbd',phase*1.4);
   const [x,y]=sample(points,t);
   const glow=field.createRadialGradient(x,y,0,x,y,12);
   glow.addColorStop(0,'#d4ffb9');glow.addColorStop(.25,'#9cff9677');glow.addColorStop(1,'#92ff9600');
   field.fillStyle=glow;field.fillRect(x-12,y-12,24,24);
   if(t<.5){field.strokeStyle='rgba(177,255,190,'+(1-2*t)+')';field.beginPath();field.arc(points[0].x,points[0].y,3+30*t,0,Math.PI*2);field.stroke()}
  }
 }
 function animate(now){paint(now);requestAnimationFrame(animate)}
 requestAnimationFrame(animate);
})();
