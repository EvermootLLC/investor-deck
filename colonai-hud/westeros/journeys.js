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
 routes.push(
  ['Galley','Braavos','Pentos','a hold of salt','M921 652 Q816 726 849 814 T909 920',2.1,.4],
  ['Galley','Sunspear','Tyrosh','Dornish wine','M668 1490 Q760 1540 798 1453 T854 1388',2.4,.6],
  ['Galley','Pyke','Oldtown','barrels of smoked fish','M141 892 Q-32 959 12 1240 T160 1438',3.5,.2],
  ['Galley','White Harbor','Pentos','northern timber','M443 536 Q654 650 782 707 T909 920',3.1,.1],
  ['Caravan','Winterfell','Riverrun','wool and hides','M341 390 Q256 564 326 698 T299 935',4.2,.3],
  ['Caravan','Highgarden','Oldtown','sacks of flour','M246 1298 Q194 1330 192 1368 T160 1438',2.2,.4],
  ['Caravan','Storm’s End','King’s Landing','a barley train','M611 1236 Q545 1240 516 1160 T497 1093',2.4,.5],
  ['Caravan','Riverrun','The Eyrie','river salt','M299 935 Q353 866 415 858 T505 798',2.8,.4],
  ['Envoy','Winterfell','White Harbor','a levy summons','M341 390 Q408 421 411 478 T443 536',1.9,.7],
  ['Envoy','Casterly Rock','Highgarden','sealed marriage terms','M140 1062 Q212 1159 220 1213 T246 1298',2.6,.1],
  ['Envoy','King’s Landing','Sunspear','a truce proposal','M497 1093 Q462 1245 529 1351 T668 1490',3.7,.3],
  ['Envoy','Riverrun','King’s Landing','a toll petition','M299 935 Q389 944 422 1009 T497 1093',2.1,.8],
  ['Envoy','Pentos','Myr','a merchant charter','M909 920 Q987 1006 949 1050 T916 1110',2.3,.5],
  ['Raven','Pyke','Winterfell','a coastwatch report','M141 892 Q151 604 341 390',1.5,.2],
  ['Raven','King’s Landing','Braavos','a bank letter','M497 1093 Q808 993 921 652',1.4,.6]
 );
 const perRoute={Caravan:5,Envoy:4,Raven:3};
 const seaCounts=[2,2,1,1,1,1,2];
 let seaIndex=0;
 const counts=routes.map(([kind])=>kind==='Galley'?seaCounts[seaIndex++]:perRoute[kind]);
 for(const [label,[color,d]] of Object.entries(symbols)){
  const node=document.createElement('span');node.innerHTML='<svg viewBox="-18 -18 36 36" aria-hidden="true"><path fill="'+color+'" d="'+d+'"/></svg>'+label+' '+(routes.reduce((total,r,i)=>total+(r[0]===label?counts[i]:0),0));$('trafficKey').append(node);
 }
 const layer=$('worldTraffic'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const fleet=routes.flatMap(([kind,from,to,cargo,d,duration,offset],i)=>{
  const [color,icon]=symbols[kind];
  const line=svg('path',{d,stroke:color,fill:'none','stroke-opacity':.25,'stroke-width':3,'stroke-dasharray':kind==='Raven'?'2 13':kind==='Galley'?'10 7':'5 7'});
  layer.prepend(line);
  const length=line.getTotalLength(),segments=Math.ceil(length/5);
  const samples=Array.from({length:segments+1},(_,i)=>line.getPointAtLength(i*length/segments));
  return Array.from({length:counts[i]},(_,n)=>{
  const unit=svg('g',{'data-kind':kind});
  const effect=svg('g',{'pointer-events':'none'});
  const trail=svg('g',{'pointer-events':'none'});
  layer.append(trail);
  const sea=kind==='Galley';
  if(sea){
   trail.append(svg('path',{fill:'none',stroke:'#c1e6df','stroke-width':2,opacity:.65}));
   for(const side of [-1,1]){
    const oars=svg('path',{d:[-12,-6,0,6,12].map(x=>'M'+x+' '+side*6+'l-6 '+side*10).join(' '),stroke:'#c0a67d','stroke-width':1.8,fill:'none'});
    effect.append(oars);
   }
  }else if(kind!=='Raven'){
   for(let j=0;j<4;j++)trail.append(svg('circle',{fill:'#d3b894',opacity:0}));
  }
  const art=miniature(kind,sea?65:kind==='Raven'?46:55);
  unit.append(effect,art);
  layer.append(unit);
  return {kind,from,to,cargo,duration:duration*(1+n*.045),effect,art,trail,history:[],stamp:-1,offset:offset+n/counts[i]+(n%2),samples,segments,unit,trip:null};
  });
 });
 const notice=$('journeyNotice');notice.textContent='White Harbor galley · relief stores bound for Braavos';
 let last=-1;
 function draw(){
  requestAnimationFrame(draw);
  if(document.hidden)return;
  const now=state.day-1+(reduced.matches?0:fraction);
  if(now!==last){last=now;
   for(const f of fleet){
    const phase=now/f.duration+f.offset,trip=Math.floor(phase),back=trip%2===1;
    const leg=phase-trip;
    const travel=leg*leg*(3-2*leg);
    const position=(back?1-travel:travel)*f.segments;
    const i=Math.min(f.segments-1,Math.floor(position)),blend=position-i;
    const a=f.samples[i],b=f.samples[i+1];
    const p={x:a.x+(b.x-a.x)*blend,y:a.y+(b.y-a.y)*blend};
    const turn=Math.min(1,leg/.065);
    const heading=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+(back?180:0)-(trip>0?180*(1-turn*turn*(3-2*turn)):0);
    const beat=Math.sin(phase*110);
    f.unit.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+heading+')');
    if(f.kind==='Galley'){
     f.effect.setAttribute('transform','skewX('+(12*beat)+')');
    }
    const flap=Math.max(0,Math.sin(phase*15));
    const stride=f.kind==='Envoy'?Math.abs(beat)*1.4:0;
    f.art.setAttribute('transform',f.kind==='Raven'?'scale(1 '+(1-.28*flap*(1+beat)/2)+')':'translate(0 '+stride+')');
    if(f.kind!=='Raven' && (now-f.stamp>=.018 || now<f.stamp)){
     if(now-f.stamp>.2 || now<f.stamp)f.history.length=0;
     f.stamp=now;
     const angle=heading*Math.PI/180;
     f.history.unshift({x:p.x-17*Math.cos(angle),y:p.y-17*Math.sin(angle),nx:-Math.sin(angle),ny:Math.cos(angle)});
     f.history.length=Math.min(f.history.length,12);
     if(f.kind==='Galley'){
      const wake=[-1,1].map(side=>f.history.map((v,k)=>(k?'L':'M')+(v.x+v.nx*side*(3+k*.85))+' '+(v.y+v.ny*side*(3+k*.85))).join(' ')).join(' ');
      f.trail.firstChild.setAttribute('d',wake);
      f.trail.setAttribute('opacity',Math.min(1,4*leg*(1-leg)*1.3));
     }else{
      Array.from(f.trail.children).forEach((puff,k)=>{
       const v=f.history[k*3];if(!v)return;
       puff.setAttribute('cx',v.x+k);puff.setAttribute('cy',v.y-k);
       puff.setAttribute('r',2+k);puff.setAttribute('opacity',(.48-k*.10)*4*leg*(1-leg));
      });
     }
    }
    if(f.trip!==null&&trip!==f.trip)notice.textContent=f.kind+' reached '+(back?f.to:f.from)+' · '+f.cargo;
    f.trip=trip;
   }
  }
 }
 requestAnimationFrame(draw);
})();
