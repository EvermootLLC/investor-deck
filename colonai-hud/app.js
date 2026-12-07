'use strict';
const labels=['On time','Delayed','Loss'],tones=[colors.jade,colors.gold,colors.rust];
const resourceTones=[colors.gold,colors.jade,colors.violet,colors.rust];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(reduced)running=false;
function showAgent(){
 const a=agents[selected];$('agent').value=selected;
 $('identity').className='identity';$('identity').textContent=[a.role.name,a.race,a.culture,'Ideology: '+a.creed,'Faith: '+a.faith,'Morale '+Math.round(a.morale),a.equity+' coins'].join(' · ');
 $('intent').textContent=a.goal+'.';$('memory').textContent=a.memory;
 $('traitname').textContent='Cargo and personal caution';$('traitval').textContent=a.caution+' / 100';
}
function paintPlots(){
 plot($('foodline'),[history.map(s=>s.stock[0])],[colors.gold]);
 plot($('forecast'),[0,1,2].map(i=>history.map(s=>(activeMotion<0?s.probs:s.council[activeMotion])[i])),tones,[0,100]);
 motions.forEach((_,j)=>plot($('trend'+j),[history.map(s=>s.pressure[j])],[disputeTones[j]],[0,100],true));
 stock.forEach((_,i)=>plot($('s'+i),[history.map(s=>s.stock[i])],[resourceTones[i]],null,false));
}
function refresh(){
 $('clock').textContent=stamp();$('day').textContent='DAY '+String(47+Math.floor(minute/1440)).padStart(3,'0');
 const walking=agents.filter(a=>Math.hypot(a.dx-a.x,a.dy-a.y)>.045).length;
 $('working').textContent=walking+' en route';$('food').textContent=stock[0];$('cohesion').textContent=Math.round(cohesion)+' / 100';$('coBar').style.width=cohesion+'%';
 $('water').textContent=water.toFixed(2)+' m';$('waBar').style.width=(water/2*100)+'%';$('weather').textContent=risk?'Ford watch · high water':'Ford passable';
 $('informed').textContent=agents.filter(a=>a.report===bulletin).length+' / 24';$('ties').textContent=edges.length;
 updateExtra();
 $('events').innerHTML=record.slice(0,5).map(e=>'<div class="record"><time>'+e.time+'</time><span class="kind '+(e.kind==='POE'?'poe':e.kind==='MOIRAI'?'mind':'')+'">'+e.kind+'</span><span>'+e.message+'</span></div>').join('');
 stock.forEach((val,i)=>$('v'+i).textContent=val);showAgent();paintPlots();
}
function controls(){
 document.body.classList.toggle('paused',!running);$('pause').setAttribute('aria-label',running?'Pause simulation':'Resume simulation');$('status').textContent=running?'Simulation live':'Paused';
 $('speed').textContent=speed+'×';$('speed').setAttribute('aria-label','Simulation speed '+speed+'×. Change speed');
}
$('pause').onclick=()=>{running=!running;controls();};
$('speed').onclick=()=>{speed=speed===1?2:speed===2?4:1;controls();};
$('stocks').innerHTML=stockNames.map((name,i)=>'<div class="stock"><span>'+name+'</span><canvas id="s'+i+'" aria-label="'+name+' inventory history"></canvas><b id="v'+i+'"></b></div>').join('');
$('agent').innerHTML=agents.map((a,i)=>'<option value="'+i+'">'+a.name+'</option>').join('');
$('agent').onchange=e=>{selected=Number(e.target.value);showAgent();drawMap(elapsed,phase);globe(elapsed);};
$('map').addEventListener('click',e=>{const box=e.currentTarget.getBoundingClientRect();let nearest=-1,best=18;agents.forEach((a,i)=>{const x=(a.px*(1-phase)+a.x*phase)*box.width,y=(a.py*(1-phase)+a.y*phase)*box.height,d=Math.hypot(e.clientX-box.left-x,e.clientY-box.top-y);if(d<best){nearest=i;best=d;}});if(nearest>=0){selected=nearest;showAgent();drawMap(elapsed,phase);globe(elapsed);}});
let elapsed=0,prev=performance.now(),lastDraw=-1;
function frame(now){
 const dt=clamp((now-prev)/1000,0,.12);prev=now;
 if(running&&!document.hidden){elapsed+=dt*speed;phase+=dt*speed/1.15;while(phase>=1){phase-=1;tick();refresh();}}
 if(running&&now-lastDraw>33&&!document.hidden){drawMap(elapsed,phase);globe(elapsed);drawTree(elapsed);lastDraw=now;}
 requestAnimationFrame(frame);
}
buildPanels();seal();refresh();controls();
new ResizeObserver(()=>{paintPlots();drawMap(elapsed,phase);globe(elapsed);drawTree(elapsed);}).observe(document.querySelector('.board'));
requestAnimationFrame(frame);
