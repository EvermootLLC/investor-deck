// Ambient journeys use simulation time, independent of the inspected house or Ravenry lens.
(()=>{
 const symbols={
  Galley:['#98dfd5','M-16 4H16L10 11H-9Z M0 2V-15L11 1Z M-3-12V1H-12Z'],
  Caravan:['#e8c07c','M-14-7H7V4H-14Z M8-3L16 4H8Z M-10 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0M5 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0'],
  Raven:['#c8b6eb','M-17-10Q-7-9 0-1Q6-14 18-10L6 1 4 5-1 4-9 11-5 2Z'],
  Envoy:['#e1a49a','M-12-8H12V8H-12Z M-12-8L0 1 12-8']
 };
 const routes=[
  ['Galley','White Harbor','Braavos','relief stores','M443 536 Q610 625 716 585 T921 652',2.3,.15],
  ['Galley','Pentos','King’s Landing','a wine cargo','M909 920 Q785 977 750 1080 T590 1123 Q542 1120 497 1093',2.8,.68],
  ['Galley','Myr','Tyrosh','dyed cloth','M916 1110 Q789 1172 809 1270 T854 1388',2,.42],
  ['Caravan','Highgarden','King’s Landing','harvest grain','M246 1298 Q305 1210 378 1201 T497 1093',3.2,.26],
  ['Caravan','Riverrun','Casterly Rock','a wool train','M299 935 Q221 949 207 1002 T140 1062',2.5,.81],
  ['Raven','Winterfell','The Eyrie','a sealed warning','M341 390 Q632 483 505 798',1.35,.38],
  ['Raven','Sunspear','Storm’s End','a harbor report','M668 1490 Q713 1340 611 1236',1.15,.73],
  ['Envoy','The Eyrie','Riverrun','letters of introduction','M505 798 Q421 799 386 871 T299 935',2.6,.54]
 ];
 for(const [label,[color,d]] of Object.entries(symbols)){
  const node=document.createElement('span');node.innerHTML='<svg viewBox="-18 -18 36 36" aria-hidden="true"><path fill="'+color+'" d="'+d+'"/></svg>'+label;$('trafficKey').append(node);
 }
 const layer=$('worldTraffic'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const fleet=routes.map(([kind,from,to,cargo,d,duration,offset])=>{
  const [color,icon]=symbols[kind];
  const line=svg('path',{d,stroke:color,fill:'none','stroke-opacity':.66,'stroke-width':3,'stroke-dasharray':kind==='Raven'?'2 13':kind==='Galley'?'10 7':'5 7'});
  const unit=svg('g',{});unit.append(svg('circle',{r:19,fill:'#132022',stroke:color,'stroke-width':1.8}),svg('path',{d:icon,fill:color,stroke:'#202326','stroke-width':1.6}));
  layer.append(line,unit);return {kind,from,to,cargo,duration,offset,line,unit,length:line.getTotalLength(),trip:null};
 });
 const notice=$('journeyNotice');notice.textContent='White Harbor galley · relief stores bound for Braavos';
 let last=-1;
 function draw(){
  const now=state.day-1+(reduced.matches?0:fraction);
  if(now!==last){last=now;
   for(const f of fleet){
    const phase=now/f.duration+f.offset,trip=Math.floor(phase),back=trip%2===1;
    const p=f.line.getPointAtLength((back?1-phase%1:phase%1)*f.length);
    f.unit.setAttribute('transform','translate('+p.x+' '+p.y+') scale(1.16)');
    if(f.trip!==null&&trip!==f.trip)notice.textContent=f.kind+' reached '+(back?f.to:f.from)+' · '+f.cargo;
    f.trip=trip;
   }
  }
 }
 draw();setInterval(()=>{if(!document.hidden)draw()},100);
})();
