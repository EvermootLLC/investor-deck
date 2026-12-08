// Illustrative market and intelligence feeds. Every instrument samples a shared realm clock.
(()=>{
 const feeds=[
  ['Crown receipts','#d8b976','dragons'],['Grain exchange','#8bc8a7','cp / sack'],['Road tolls','#d59077','stags'],
  ['Levy readiness','#b8abcb','%'],['Harbor traffic','#93bdc4','hulls'],['Rumor pressure','#d59e74','/ 100']
 ];
 const dispatches=['Grain factors raise their bids at the ferry','A toll keeper seals the evening ledger','Two riders bring conflicting accounts of the ford','A septon requests safe passage for pilgrims','A sworn captain recalls the outer watch','Harbor clerks count a second grain convoy'];
 const cells=feeds.map(([label,color],i)=>{
  const el=document.createElement('article');el.style.setProperty('--t',color);
  el.innerHTML='<small>'+label+'</small><strong></strong><canvas width="260" height="60" aria-hidden="true"></canvas>';
  $(i<3?'crownDesk':'realmMeters').append(el);
  return {ctx:el.lastChild.getContext('2d'),value:el.querySelector('strong'),color};
 });
 function wave(x,n){return .48+.18*Math.sin(x*.043+n)+.15*Math.cos(x*.107-n)+.075*Math.sin(x*.71+n*.4)+.065*Math.cos(x*.33)}
 const ink=$('whispers'),web=ink.getContext('2d');let tick=0,last=0,key='';
 function instruments(t){
  cells.forEach(({ctx:g,value,color},i)=>{
   const phase=t+state.selected*31+state.day*2+i*16,v=wave(phase,i);
   const raw=[2200+v*900,8+v*7,24+v*35,40+v*47,4+v*12,15+v*78][i];
   value.textContent=(i===1?raw.toFixed(1):Math.round(raw).toLocaleString('en-US'))+' '+feeds[i][2];
   g.clearRect(0,0,260,60);g.strokeStyle='#50605355';g.lineWidth=1;g.beginPath();
   for(let y=10;y<60;y+=16){g.moveTo(0,y);g.lineTo(260,y)}for(let x=8;x<260;x+=30){g.moveTo(x,0);g.lineTo(x,60)}g.stroke();
   for(let j=0;j<48;j++){const x=j*5.5,y=55-wave(phase-47+j,i)*48;
    if(i===3||i===4){g.fillStyle=j>40?color:color+'77';g.fillRect(x,y,3,55-y)}
    else if(i===2){g.strokeStyle=color;g.beginPath();g.moveTo(x,y-6);g.lineTo(x,y+6);g.stroke();g.fillStyle=j%3?color:'#897b66';g.fillRect(x-2,y-2,4,4)}
    else{if(!j)g.beginPath();j?g.lineTo(x,y):g.moveTo(x,y);if(j===47){g.strokeStyle=color;g.lineWidth=2;g.stroke();g.lineTo(x,60);g.lineTo(0,60);g.fillStyle=color+'22';g.fill()}}
   }
  });
  const index=(Math.floor(t/12)+state.day+state.selected)%dispatches.length;
  document.querySelector('#wireLine span').textContent=houses[state.selected].seat+' · '+dispatches[index];
 }
 function network(t){
  const w=ink.clientWidth,h=ink.clientHeight;if(!w||!h)return;
  if(ink.width!==w*2||ink.height!==h*2){ink.width=w*2;ink.height=h*2}
  web.setTransform(2,0,0,2,0,0);web.clearRect(0,0,w,h);
  // Confine the networks to the water margins, leaving the central atlas and hit targets clear.
  const radius=Math.min((w-h*.5)*.23,62);if(radius<12)return;
  for(let side=0;side<2;side++){
   const x=side?w-radius-9:radius+9,y=h*(side?.40:.63),tone=side?'#cd9078':'#b7cbab';
   web.save();web.translate(x,y);web.strokeStyle=tone+'55';web.lineWidth=.65;
   for(let a=0;a<5;a++){web.beginPath();web.ellipse(0,0,radius,radius*(.16+a*.18),a*.43+t*.013,0,Math.PI*2);web.stroke()}
   const pts=Array.from({length:22},(_,j)=>{const a=j*2.4+t*.045,r=radius*(.2+(j*7%19)/24);return [Math.cos(a)*r,Math.sin(a)*r]});
   pts.forEach(([px,py],j)=>{const q=pts[(j+5)%pts.length];web.strokeStyle=tone+'32';web.beginPath();web.moveTo(px,py);web.lineTo(...q);web.stroke();web.fillStyle=j%4===0?'#ffe3a2':tone;web.fillRect(px-1,py-1,j%4?2:3,j%4?2:3)});
   web.font='9px monospace';web.textAlign='center';web.fillStyle=tone;web.fillText(side?'OATHS':'RAVENS',0,radius+13);web.restore();
  }
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function draw(now){
  const context=state.selected+'/'+state.day+'/'+ink.clientWidth+'/'+ink.clientHeight;
  if(!document.hidden&&(context!==key||(!state.paused&&!reduced.matches&&now-last>=180))){
   if(!state.paused&&!reduced.matches)tick+=Math.min(250,now-last)*.003;
   last=now;key=context;instruments(tick);network(tick);
  }
  requestAnimationFrame(draw);
 }
 requestAnimationFrame(draw);
})();
