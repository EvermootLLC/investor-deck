// Display sampled arrival paths for the selected hull using the live lane and clearance state.
(()=>{
 const arrival=$('arrivalPlot').getContext('2d',{willReadFrequently:true}),load=$('loadPlot').getContext('2d');
 const random=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
 let lastKey='',branches=[];
 function chartGrid(ctx){
  ctx.clearRect(0,0,280,64);ctx.strokeStyle='#27434e';ctx.lineWidth=.7;ctx.beginPath();
  for(let x=0;x<280;x+=28){ctx.moveTo(x,0);ctx.lineTo(x,64)}
  for(let y=12;y<64;y+=16){ctx.moveTo(0,y);ctx.lineTo(280,y)}ctx.stroke();
 }
 let cachedPlot;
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
  $('arrivalChance').textContent=active?'Arrive by Watch '+target+' · '+(k===charter?berthForecast(eta,target)[0]:Math.round(onTime/128*100))+'%':'No pending arrival';
  chartGrid(arrival);
  for(const b of branches){
   const y=Math.max(4,Math.min(60,28+b.late*10+(b.u-.5)*12));
   arrival.strokeStyle=b.late>0?'rgba(242,151,95,.24)':'rgba(112,225,202,.23)';arrival.beginPath();arrival.moveTo(0,32);arrival.bezierCurveTo(79,8+b.wiggle*46,152,y,278,y);arrival.stroke();
  }
  cachedPlot=arrival.getImageData(0,0,280,64);
  $('cargoLoad').textContent=state.flights.reduce((n,v)=>n+v.qty,0)+' crates in flight';
  chartGrid(load);routes.forEach((r,i)=>{
   const flight=state.flights.find(v=>v.route===i);
   for(let n=0;n<5;n++){load.fillStyle=n<(flight?.qty||0)?i===k?'#f9ce83':'#69c8bd':'#203540';load.fillRect(3+i*28,53-n*10,20,6)}
  });
 }
 function paint(now){
  if(document.hidden)return;
  const k=state.mapHull??charter,f=state.flights.find(v=>v.route===k),key=[state.watch,k,state.coverJob?.eta,state.coverJob?.arrived,state.paused].join('/');
  const changed=lastKey!==key;
  if(changed){refresh(k,f);lastKey=key}
  if(!cachedPlot||state.paused||reducedMotion.matches||!branches.length||$('arrivalPlot').getBoundingClientRect().bottom<0)return;
  arrival.putImageData(cachedPlot,0,0);
  for(let i=0;i<branches.length;i+=5){
   const b=branches[i],t=(now*.00022+b.u)%1,a=1-t;
   const end=Math.max(4,Math.min(60,28+b.late*10+(b.u-.5)*12));
   const x=3*a*a*t*79+3*a*t*t*152+t*t*t*278;
   const y=a*a*a*32+3*a*a*t*(8+b.wiggle*46)+(3*a*t*t+t*t*t)*end;
   arrival.fillStyle=b.late>0?'#e9a681':'#a2f0d8';arrival.fillRect(x,y,2,1.3);
  }
 }
 setInterval(()=>paint(performance.now()),100);
 paint(0);
})();
