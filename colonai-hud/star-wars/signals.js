// Display sampled arrival paths for the selected hull using the live lane and clearance state.
(()=>{
 const field=$('signalField').getContext('2d'),arrival=$('arrivalPlot').getContext('2d'),load=$('loadPlot').getContext('2d');
 const random=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
 const clouds=systems.map((s,i)=>Array.from({length:36},(_,j)=>{
  const angle=random(i*109+j)*Math.PI*2,r=4+random(i*301+j+9)*22;
  return [s.point[0]+Math.cos(angle)*r,s.point[1]+Math.sin(angle)*r*.65];
 }));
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
  if(!changed&&(state.paused||reducedMotion.matches||now-lastPaint<65)){lastTime=now;return}
  if(!state.paused&&!reducedMotion.matches)phase+=Math.min(80,now-(lastTime||now))*.00016;
  lastTime=lastPaint=now;field.setTransform(2,0,0,2,0,0);field.clearRect(0,0,375,335);
  clouds.forEach((points,i)=>{
   const hot=(k===fleet.length?i===10:i===routes[k].b||i===routes[k].a);
   points.forEach(([x,y],n)=>{
    const pulse=.5+.5*Math.sin(phase*18+n*.7+i);
    field.fillStyle=hot?'rgba(255,196,109,'+(.25+pulse*.6)+')':'rgba(103,197,203,'+(.13+pulse*.3)+')';
    field.fillRect(x,y,hot?1.6:1,hot?1.6:1);
    if(n%3===0){field.strokeStyle=hot?'#9b714c66':'#3c75854a';field.beginPath();field.moveTo(x,y);field.lineTo(...points[(n+7)%points.length]);field.stroke()}
   });
  });
  state.flights.forEach(v=>{
   const path=spans[v.route],len=path.getTotalLength();
   for(let n=0;n<6;n++){
    const p=path.getPointAtLength(len*((phase+n/6+v.id*.13)%1));
    field.fillStyle=v.route===k?'#ffe4ad':'#81c6c7';field.fillRect(p.x-1,p.y-1,2,2);
   }
  });
 }
 paint(performance.now());setInterval(()=>paint(performance.now()),80);
})();
