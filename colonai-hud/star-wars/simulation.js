'use strict';
const $=id=>document.getElementById(id);
const {systems,routes}=atlas;
const key='evermoot.star-wars.galaxy.v1';
const values=['Duty','Opportunity','Caution'];
const goods=['provisions','repair parts','medical crates','machine parts','provisions','repair parts','medical crates','raw coaxium','supply crates','water'];
const reserve=i=>[4,2,6][i%3];
const duration=r=>2+Math.ceil(Math.hypot(systems[r.a].point[0]-systems[r.b].point[0],systems[r.a].point[1]-systems[r.b].point[1])/60);
function initial(){
 return {version:1,watch:0,paused:false,selected:1,stock:systems.map((_,i)=>8+i%4),flights:[],logs:systems.map(()=>[]),sequence:0};
}
function read(){
 try{const s=JSON.parse(localStorage.getItem(key));if(s?.version===1&&s.logs.length===systems.length&&systems[s.selected])return s}catch{}
 return initial();
}
let state=read();
function save(){try{localStorage.setItem(key,JSON.stringify(state));return true}catch{return false}}
function log(i,choice,why){
 const events=state.logs[i];events.unshift({watch:state.watch,choice,why});events.length=Math.min(4,events.length);
}
const callsign=f=>fleet[f.route][0];
function broadcast(type,f){
 state.messages??=[];
 state.messages.unshift({type,id:f.id,route:f.route,qty:f.qty,watch:state.watch,due:f.due});
 state.messages.length=Math.min(20,state.messages.length);
}
function interference(){
 const cycle=Math.floor(state.watch/7);
 return state.watch%7<3?(cycle*3+1)%routes.length:-1;
}
let tracked=null;
$('followPort').onclick=()=>{const k=state.mapHull??charter;selectSystem(k===fleet.length?10:routes[k].b);$('system').scrollIntoView({block:'center'})};
function renderInstruments(){
 $('contactCount').textContent=state.flights.length+' transponders';
 const held=state.flights.filter(f=>f.held).length;
 $('clearanceCount').textContent=held+' holding';
 const ix=interference();
 $('advisory').classList.toggle('caution',ix>=0);
 $('advisory').textContent=ix<0?'NAV STATUS  /  All corridors nominal':'ION FRONT  /  '+routes[ix].name+' · new departures +1 watch';
 $('markers').replaceChildren();
 if(ix>=0){
  const path=spans[ix],mid=path.getPointAtLength(path.getTotalLength()*.5);
  $('markers').append(svg('path',{d:'m0 -5 5 9h-10z',transform:'translate('+mid.x+' '+mid.y+')',fill:'#f5a35d',stroke:'#52331d'}));
 }
 $('comms').replaceChildren(...(state.messages||[]).slice(0,4).map(m=>{
  const row=document.createElement('button'),tag=document.createElement('b'),message=document.createElement('span'),watch=document.createElement('time'),r=routes[m.route];
  row.className='commsRow';tag.textContent=m.type;message.textContent=callsign(m)+' · '+systems[r.a].name+' → '+systems[r.b].name;watch.textContent='W'+m.watch;
  row.append(tag,message,watch);row.onclick=()=>{state.selected=r.b;selectMapShip(m.route)};return row;
 }));
 if(!$('comms').childElementCount)$('comms').textContent='Listening for the next dispatch…';
 updateScope();document.body.classList.toggle('halted',state.paused||document.hidden);
}
function updateScope(){
 const k=state.mapHull??charter,j=state.coverJob;
 const delivered=k===fleet.length?j?.delivered:k===charter&&j?j.arrived:!tracked&&state.messages?.some(m=>m.route===k&&m.type==='DOCKED');
 const fraction=delivered?1:k===fleet.length?(j?coverProgress(j):0):tracked?flightProgress(tracked):0;
 const pct=Math.floor(fraction*100);
 $('sweepProgress').setAttribute('stroke-dasharray',pct+' '+(100-pct));
 $('stage').textContent=delivered?'Docked':k===fleet.length&&j?'Local approach · '+pct+'%':!tracked?'Standby':tracked.held?'Approach hold':'Transit · '+pct+'%';

}

function dispatch(i){
 const outgoing=routes.map((r,k)=>({r,k})).filter(({r,k})=>r.a===i&&!state.flights.some(f=>f.route===k));
 if(!outgoing.length){log(i,'Reserve freight capacity','No outbound span is available. Keep the remaining crates for local demand.');return}
 outgoing.sort((u,v)=>state.stock[u.r.b]-state.stock[v.r.b]);
 const {r,k}=outgoing[0],qty=Math.min(3,state.stock[i]-reserve(i));
 if(qty<=0){log(i,'Retain local stock','The '+reserve(i)+'-crate reserve takes priority over the next outbound consignment.');return}
 state.stock[i]-=qty;
 const delayed=k===interference();
 const flight={id:++state.sequence,route:k,qty,depart:state.watch,due:state.watch+duration(r)+(delayed?1:0),held:false};
 if(k===charter)recordCharter(flight);
 state.flights.push(flight);broadcast(delayed?'ION DELAY':'DEPART',flight);
 log(i,'Dispatch '+qty+' '+goods[k]+' to '+systems[r.b].name,'Of the available outbound spans, this destination has the lowest stores ('+state.stock[r.b]+' crates). The shipment leaves '+state.stock[i]+' in reserve.');
}
let pendingWatch=null;
function setPendingWatch(world){
 pendingWatch=world;
 for(const id of ['step','caseStep','mindStep'])$(id).disabled=!!world;
 $('step').textContent=world?'Deciding…':'Advance';
 $('mindStep').textContent=world?'Deciding…':'Advance one watch';
 $('clock').setAttribute('aria-busy',String(!!world));
}
async function advance(){
 const world=state;
 if(pendingWatch===world||(world.watch>0&&localInference.loading))return;
 const task=charterTask(state.watch+1);
 let decision;
 if(task){
  setPendingWatch(world);
  try{decision=await inferChoice(task.brief,task.actions,task.local)}
  finally{if(pendingWatch===world)setPendingWatch(null)}
  if(world!==state)return;
 }

 watchBegan=performance.now();subWatch=0;
 state.watch++;resolveCover();if(task)applyJudgment(task,decision);
 const handled=new Set();
 for(const f of [...state.flights]){
  if(f.due>state.watch)continue;
  const r=routes[f.route],i=r.b;
  if(!f.held&&(handled.has(i)||(state.watch+i)%5===0)){
   f.held=true;f.due++;if(f.id===state.charter?.id){state.charter.due=f.due;state.charter.status='Approach hold'}broadcast('HOLD',f);log(i,'Hold freight at the approach fix','The berth is occupied. '+systems[r.a].name+' freight receives a revised clearance for watch '+f.due+'.');handled.add(i);continue;
  }
  if(f.id===state.charter?.id)state.charter.status='Docked';
  if(f.id===state.coverJob?.snapshot.id){state.coverJob.arrived=state.watch;state.coverJob.finalETA=f.due;}
  broadcast('DOCKED',f);state.stock[i]+=f.qty;state.flights.splice(state.flights.indexOf(f),1);handled.add(i);
  log(i,'Clear '+f.qty+' '+goods[f.route]+' for unloading','The approach window is open. The port has taken custody of the shipment from '+systems[r.a].name+'.');
 }
 systems.forEach((_,i)=>{
  if((state.watch+i)%3===0)state.stock[i]=Math.max(0,state.stock[i]-2);
  if((state.watch+i)%4===0)state.stock[i]+=3;
  if(!handled.has(i)&&(state.watch+i)%3===1)dispatch(i);
 });
 sampleWatch();save();render();
}
const svg=(tag,attrs)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el};
const frameLength=6500;
let watchBegan=performance.now(),subWatch=0;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function sampleWatch(){
 state.telemetry??=[];
 state.telemetry.push({watch:state.watch,flights:state.flights.length,cargo:state.flights.reduce((n,f)=>n+f.qty,0),stocks:state.stock.slice()});
 if(state.telemetry.length>32)state.telemetry.shift();
}
function plotTraces(){
 const samples=state.telemetry;
 $('sampleRange').textContent='W'+samples[0].watch+' – W'+state.watch;
 const metrics=[['Freighters','#81e8ec',v=>v.flights],['Cargo afloat','#e8c685',v=>v.cargo],['Local stock','#adaddd',v=>v.stocks[state.selected]]];
 $('traces').replaceChildren(...metrics.map(([label,color,get])=>{
  const vals=samples.map(get),peak=Math.max(1,...vals);
  const pts=vals.map((v,n)=>[2+116*n/Math.max(1,vals.length-1),33-29*v/peak]);
  const last=pts.at(-1),fig=document.createElement('figure'),caption=document.createElement('figcaption'),value=document.createElement('b');
  fig.className='trace';caption.textContent=label;value.textContent=vals.at(-1);value.style.color=color;
  const chart=svg('svg',{viewBox:'0 0 120 36',preserveAspectRatio:'none',role:'img','aria-label':label+' over '+vals.length+' watches, latest '+vals.at(-1)});
  chart.append(svg('path',{d:'M0 8H120 M0 20H120 M0 33H120',stroke:'#29404b','stroke-width':.6}));
  const points=pts.map(p=>p.join(',')).join(' ');
  chart.append(svg('polygon',{points:'2,35 '+points+' '+last[0]+',35',fill:color,opacity:.09}),svg('polyline',{points,fill:'none',stroke:color,'stroke-width':1.6}),svg('circle',{cx:last[0],cy:last[1],r:2,fill:color}));
  fig.append(caption,value,chart);return fig;
 }));
}
function flightProgress(f){
 if(f.held)return .96;
 if(f.beaconWatch!=null){
  const elapsed=state.watch+subWatch-f.depart;
  const stopped=Math.min(1,Math.max(0,state.watch+subWatch-f.beaconWatch));
  return Math.max(0,Math.min(.96,(elapsed-stopped)/(f.due-f.depart-1)));
 }
 return Math.min(.96,Math.max(0,(state.watch-f.depart+subWatch)/(f.due-f.depart)));
}
const mapMarkers=new Map();
const desktopLayout=matchMedia('(min-width:681px)');
function arrangeInspector(){
 const ship=state.inspector!=='system',deck=document.querySelector('.flightDeck');
 const anchor=desktopLayout.matches&&ship?document.querySelector('.orbSurvey').closest('section'):document.querySelector('.charterCard');
 if(deck.nextElementSibling!==anchor||deck.parentNode!==anchor.parentNode)anchor.before(deck);
 document.body.dataset.inspector=ship?'ship':'system';
}
desktopLayout.addEventListener('change',arrangeInspector);
$('systemPicker').replaceChildren(new Option('12 systems',''),...systems.map((s,i)=>new Option(s.name,i)));
$('systemPicker').options[0].disabled=true;
$('systemPicker').onchange=e=>selectSystem(Number(e.target.value));
function selectSystem(i){
 state.inspector='system';state.selected=i;save();render();
}
function selectMapShip(k){
 if(k!==state.mapHull)traitDraft=null;
 state.inspector='ship';
 state.mapHull=k;
 const flight=state.flights.find(f=>f.route===k);
 if(flight)state.tracked=flight.id;
 save();render();
}
function drawShips(){
 if(document.documentElement.classList.contains("glMap"))return;
 for(const [id,node] of mapMarkers){
  if(!state.flights.some(f=>f.id===id)){node.remove();mapMarkers.delete(id)}
 }
 for(const f of state.flights){
  if(f.route===charter)continue;
  let marker=mapMarkers.get(f.id);
  if(!marker){
   const hull=fleet[f.route];
   marker=svg('g',{class:'flightMarker',role:'button',tabindex:0,'aria-label':'Inspect '+hull[0]});
   marker.append(svg('circle',{r:16,fill:'transparent'}),svg('circle',{class:'shipRing',r:7}),svg('path',{d:hull[5],transform:'scale(.25)'}));
   marker.onclick=()=>selectMapShip(f.route);
   marker.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectMapShip(f.route)}};
   $('ships').append(marker);mapMarkers.set(f.id,marker);
  }
  const path=spans[f.route],pt=path.getPointAtLength(flightProgress(f)*path.getTotalLength());
  // Keep the extra ship hit area clear of nearby ports and their labels.
  const nearPort=systems.some(({point:[x,y]})=>Math.hypot(pt.x-x,pt.y-y)<36);
  marker.firstElementChild.setAttribute('r',nearPort?8:16);
  marker.setAttribute('transform','translate('+pt.x+' '+pt.y+')');
  marker.setAttribute('aria-pressed',String(f.route===state.mapHull));
 }
 positionContacts();
}
let traitDraft=null;
function renderFlightDeck(){
 const k=state.mapHull??charter,local=k===fleet.length,h=local?localHull:fleet[k],j=state.coverJob;
 const f=state.flights.find(f=>f.route===k);
 const pair=j&&pairedReadouts(j).find(s=>s.index===k);
 const report=state.messages?.find(m=>m.route===k&&m.type==='DOCKED');
 const docked=pair?pair.status.startsWith('Delivered'):!f&&!!report;
 const qty=pair?.qty??f?.qty??(docked?report.qty:0);
 const eta=pair?.eta??f?.due??report?.watch;
 const destination=local?'Cloud City':systems[routes[k].b].name;
 tracked=k===charter&&j?state.flights.find(v=>v.id===j.snapshot.id):f;
 const item=local?'supply crates':goods[k];
 const cargo=qty?qty+' '+item:'Empty hold';
 const briefing=captainAssessment(k,qty,item,docked,tracked,local&&j&&!j.delivered);
 $('shipHull').replaceChildren(svg('path',{d:h[5]}));
 $('captain').textContent='Capt. '+h[3]+' ›';
 const assess=traits=>captainAssessment(k,qty,item,docked,tracked,local&&j&&!j.delivered,traits);
 $('kesEditor').hidden=k!==charter;
 const preview=k===charter?renderTraitEditor(briefing,assess):briefing;
 renderMindGraph(preview,k);
 $('identity').textContent=briefing.identity;
 $('evidence').textContent=cargo+' · '+briefing.condition;
 const decision=state.charter?.decision,kes=k===charter?decision?.kes:null;
 const buyer=local&&j?j.snapshot.decision?.eris:null;
 const entry=kes||buyer,systemFocus=state.inspector==='system';
 $('mapOrderName').textContent=systemFocus?systems[state.selected].name:h[0];
 $('mapOrderDetail').textContent=systemFocus?planetaryGuide[systems[state.selected].name].terrain:
  (local?'Tibanna platforms':systems[routes[k].a].name)+' → '+destination+(eta!=null?' · ETA W'+eta:'');
 $('mapChoice').textContent=systemFocus?state.stock[state.selected]+' crates on hand':
  kes?'Kes Varo · '+kes.action:buyer?'Eris Vale · '+buyer.action:h[3]+' · '+briefing.action;
 $('decisionWhy').hidden=systemFocus;
 $('openSystem').hidden=!systemFocus;
 $('arrivalChance').hidden=systemFocus;
 $('branchActions').textContent='Precaution · '+preview.actions[0]+' / Schedule · '+preview.actions[1];
 $('choiceReason').textContent=entry?entry.reason+' · '+entry.source:
  briefing.condition+' '+briefing.inputs.map(v=>v.detail).join(' · ')+'. '+briefing.action+' has '+briefing.p+'% estimated task success, versus '+briefing.q+'% for '+briefing.other.toLowerCase()+'.';
 $('transmission').textContent=k===charter&&kes?(decision.eris?'W'+decision.eris.watch+' · Eris chose to '+decision.eris.action+'. '+decision.eris.reason:'Kes sent his decision. Bespin receives it at watch '+decision.receive+'.'):'';
 const choices=new Set([k,...state.flights.map(f=>f.route),charter,fleet.length]);
 $('deckPicker').replaceChildren(...Array.from(choices,n=>new Option((fleet[n]||localHull)[0],n)));$('deckPicker').value=k;
 $('deckFields').textContent=destination+' · '+cargo+' · '+(eta==null?'Unscheduled':'ETA W'+eta);
 $('deckDecision').textContent=briefing.action;
 spans.forEach((p,i)=>p.classList.toggle('focusLane',i===k));
 $('localLane').classList.toggle('focusLane',local);
}
function renderTraitEditor(live,assess){
 const applied=state.kesTraits??captainTraits[charter].slice(2);
 const traits=traitDraft??applied,preview=assess(traits);
 $('editCaution').value=$('cautionValue').textContent=traits[0];
 $('editDuty').value=$('dutyValue').textContent=traits[1];
 const rows=live.actions.map((action,i)=>{
  const row=document.createElement('tr');
  for(const [n,v] of [action,live.scores[i]+'%',preview.scores[i]+'%'].entries()){
   const cell=document.createElement(n?'td':'th');cell.textContent=v;
   if((n===1&&i===live.winner)||(n===2&&i===preview.winner))cell.className='favored';
   row.append(cell);
  }
  return row;
 });
 $('editOdds').replaceChildren(...rows);
 let threshold=100;
 while(threshold>=0&&assess([threshold,traits[1]]).winner===0)threshold--;
 const trigger=threshold<0?'Precaution leads at every Caution setting.':threshold===100?'Schedule leads at every Caution setting.':'Schedule leads at Caution '+threshold+' or lower.';
 $('crossover').textContent=(traitDraft?'Preview · ':'Current · ')+preview.action+'. '+trigger;
 const edited=traits.some((v,i)=>v!==applied[i]);
 $('previewOdds').hidden=!edited;$('applyTraits').disabled=!edited;
 const tick=$('thresholdTick');tick.hidden=threshold<0||threshold===100;
 tick.textContent=threshold;tick.style.left='calc('+threshold+'% + '+(8-.16*threshold)+'px)';
 return preview;
}
let previousMind=null;
function renderMindGraph(model,k){
 const plot=$('mindGraph'),signature=JSON.stringify([k,model.inputs,model.actions,model.scores]);
 if(previousMind?.signature!==signature){
  const before=previousMind?.k===k?previousMind:null;
  plot.replaceChildren();
  const label=(x,y,value,style)=>{const t=svg('text',{x,y,class:style});t.textContent=value;plot.append(t)};
  model.inputs.forEach((input,i)=>{
   const y=24+i*46;
   input.delta.forEach((weight,b)=>{
    const end=b?106:39,d='M126 '+y+' C164 '+y+' 174 '+end+' 208 '+end;
    const color=weight<0?'#de997d':weight>0?'#78d9c5':'#47606c';
    plot.append(svg('path',{d,fill:'none',stroke:color,opacity:b===model.winner?1:.42,'stroke-width':1+Math.min(4,Math.abs(weight)/4)}));
    if(weight&&b===model.winner)plot.append(svg('path',{d,class:'mindPulse',fill:'none',stroke:'#f2e2ab','stroke-width':1.4,'stroke-dasharray':'3 88'}));
   });
   label(5,y-2,input.label,'mindKey');label(5,y+12,input.detail,'mindValue');
  });
  model.scores.forEach((odds,b)=>{
   const y=b?106:39,change=before&&model.actions[b]===before.actions[b]?odds-before.scores[b]:0;
   plot.append(svg('circle',{cx:209,cy:y,r:b===model.winner?5:3,fill:b===model.winner?'#ffcf82':'#8fb4bd'}));
   label(221,y-9,b?'Schedule':'Precaution','mindValue');
   label(221,y+12,odds+'%','mindOdds');
   if(change)label(276,y+12,(change>0?'+':'')+change+' pp','mindKey');
  });
  previousMind={k,signature,actions:model.actions,scores:model.scores};
 }
 $('mindWatch').textContent='Watch '+state.watch+' · '+(state.paused?'Paused':'Live');
 plot.setAttribute('aria-label',model.inputs.map(v=>v.label+' '+v.detail).join(', ')+'. '+model.actions.map((v,i)=>v+' '+model.scores[i]+' percent').join('; '));
}
function animationFrame(now){
 if(!state.paused&&!document.hidden&&!reducedMotion.matches){
  subWatch=Math.min(.98,(now-watchBegan)/frameLength);drawShips();updateScope();
 }
}
const spans=routes.map(r=>{
 const [x1,y1]=systems[r.a].point,[x2,y2]=systems[r.b].point;
 const dx=x2-x1,dy=y2-y1;
 const path='M'+x1+' '+y1+' Q'+((x1+x2)/2-dy*.15)+' '+((y1+y2)/2+dx*.15)+' '+x2+' '+y2;
 const l=svg('path',{d:path,fill:'none','stroke-width':1.4,'stroke-dasharray':r.kind==='Optional charter'?'3 4':'none'});
 $('lanes').append(l);return l;
});
const nodes=systems.map((s,i)=>{
 const [x,y]=s.point,g=svg('g',{class:'node',role:'button',tabindex:0,'aria-label':'Inspect '+s.name});
 const marker=svg('circle',{cx:x,cy:y,r:4,stroke:'#afd6d7'}),label=svg('text',{x:x+(x>270?-8:8),y:y-7,'text-anchor':x>270?'end':'start'});
 label.textContent=s.name;const width=34+s.name.length*6;
 g.append(svg('path',{class:'reticle',d:'M-10 -4v-6h6 M4 -10h6v6 M10 4v6H4 M-4 10h-6V4',transform:'translate('+x+' '+y+')',fill:'none',stroke:'#ecc680'}),svg('rect',{x:x>270?x+17-width:x-17,y:y-21,width,height:42,fill:'transparent'}),marker,label);
 const pick=()=>selectSystem(i);
 g.onclick=pick;g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}};
 $('nodes').append(g);return {g,marker};
});
function line(parent,text,strong=false){const p=document.createElement('p');if(strong){const b=document.createElement('strong');b.textContent=text;p.append(b)}else p.textContent=text;parent.append(p)}
let renderedDossier='';
function renderDossier(){
 const i=state.selected,system=systems[i],d=planetaryGuide[system.name],page=state.dossierPage||'People';
 const stamp=[i,page,...(['Economy','History'].includes(page)?[state.watch]:[])].join('/');
 if(renderedDossier===stamp)return;
 renderedDossier=stamp;
 for(const btn of $('dossierTabs').children)btn.setAttribute('aria-pressed',btn.dataset.page===page);
 const body=$('dossier');body.replaceChildren();
 function field(title,value){
  const row=document.createElement('div'),dt=document.createElement('h3'),dd=document.createElement('p');
  row.className='dossierField';dt.textContent=title;dd.textContent=value;row.append(dt,dd);body.append(row);
 }
 function source(label,url){
  const a=document.createElement('a');a.href=url;a.textContent=label;a.className='sourceLink';body.append(a);
 }
 if(page==='People'){
  field(d.body+' environment',d.terrain);
  field('Cultures',d.culture);
  const population=Object.entries(d.census).sort((a,b)=>b[1]-a[1]);
  const total=population.reduce((n,[,count])=>n+count,0);
  const heading=document.createElement('h3');heading.textContent='Port census · '+total.toLocaleString('en-US')+' residents';body.append(heading);
  const shares=population.map(([,count])=>count*1000/total);
  const tenths=shares.map(Math.floor);
  const ranked=shares.map((v,i)=>({i,f:v-tenths[i]})).sort((a,b)=>b.f-a.f);
  const remainder=1000-tenths.reduce((a,b)=>a+b,0);
  for(const {i} of ranked.slice(0,remainder))tenths[i]++;
  for(const [i,[name,count]] of population.entries()){
   const sp=speciesGuide[name],item=document.createElement('article'),pic=document.createElement('img'),link=document.createElement('button'),text=document.createElement('div');
   item.className='speciesCard';link.className='portraitButton';link.dataset.species=name;link.setAttribute('aria-haspopup','dialog');link.setAttribute('aria-label','Inspect '+name+' portrait');
   pic.src=sp.image;pic.alt=name+' representative';pic.width=68;pic.height=52;link.append(pic);
   const share=(tenths[i]/10).toFixed(1)+'%';
   line(text,name+' · '+share,true);
   const track=document.createElement('div'),fill=document.createElement('i');
   track.className='censusTrack';track.setAttribute('aria-hidden','true');fill.style.width=share;
   track.append(fill);text.append(track);line(text,count.toLocaleString('en-US')+' residents');
   line(text,sp.speech);item.append(link,text);body.append(item);
  }
 }else if(page==='Economy'){
  field('Local economy',d.economy);field('Resource profile',d.resources);
  for(const [title,inbound] of [['Imports',true],['Exports',false]]){
   const laneRows=[];
   routes.forEach((r,k)=>{
    if((inbound?r.b:r.a)!==i)return;
    const f=state.flights.find(f=>f.route===k);
    laneRows.push(goods[k]+' '+(inbound?'from ':'to ')+systems[inbound?r.a:r.b].name+' · '+(f?f.qty+' crates, ETA W'+f.due:'lane idle'));
   });
   field(title,laneRows.join('\n')||'No '+(inbound?'inbound':'outbound')+' route.');
  }
 }else if(page==='Security'){
  field('Government type',d.government);field('Affiliations present',system.factions.map(f=>f[0]+' · '+f[1]).join('\n'));
  for(const [faction] of system.factions){
   const seal={'Galactic Empire':'empire','Rebel Alliance':'alliance'}[faction];
   if(seal){const img=new Image();img.src='textures/'+seal+'.webp';img.alt=faction;img.className='affiliationSeal';body.lastElementChild.append(img)}
  }
  field('Reported port crime rate',d.crime+' incidents per 100 docking calls');
  field('Banned goods',d.banned);field('Military strength',d.patrol+' patrol craft · '+d.wings+' fighter wings');
 }else{
  field('Planetary history',d.history);
  if(system.name!=='Brentaal')source('Databank','https://www.starwars.com/databank/'+system.name.toLowerCase());
  field('Local watch record',state.logs[i].map(e=>'W'+e.watch+' · '+e.choice).join('\n'));
 }
}
$('dossierTabs').onclick=e=>{
 const btn=e.target.closest('[data-page]');if(!btn)return;
 state.dossierPage=btn.dataset.page;save();renderDossier();
};

function render(){
 if(state.inspector!=='system')state.selected=routes[state.mapHull??charter]?.b??10;
 arrangeInspector();
 const i=state.selected,s=systems[i];
 $('clock').textContent='WATCH '+String(state.watch).padStart(3,'0');$('pause').textContent=state.paused?'Resume':'Pause';
 $('systemPicker').value=state.inspector==='system'?String(i):'';
 $('system').textContent=s.name;$('systemID').textContent=s.id.toUpperCase();
 $('port').textContent=s.port||'Orbital freight interchange';
 $('stocks').textContent=state.stock[i]+' crates on hand · '+reserve(i)+' preferred reserve';
 renderDossier();
 nodes.forEach(({g,marker},n)=>{g.setAttribute('aria-pressed',n===i);marker.setAttribute('fill',n===i?'#ffcf75':'#568c99');marker.setAttribute('r',n===i?10:8)});
 spans.forEach((l,k)=>{
  const r=routes[k],selected=r.a===i||r.b===i,busy=state.flights.some(f=>f.route===k);
  l.setAttribute('stroke',selected?'#e6bf74':busy?'#64bccb':'#365b6b');l.classList.toggle('laneGlow',selected||busy);
 });
 renderFlightDeck();convoyView();renderInstruments();if($('registry').open)inspectShip();drawShips();plotTraces();
 const net=$('linksNet');net.replaceChildren();
 const hub=document.createElement('div');hub.className='netHub';hub.textContent=s.name;
 const peers=document.createElement('div');peers.className='netPeers';net.append(hub,peers);
 $('routeMatrix').replaceChildren();
 routes.forEach((r,k)=>{
  if(r.a!==i&&r.b!==i)return;
  const f=state.flights.find(f=>f.route===k),row=document.createElement('div'),dest=document.createElement('span'),rail=document.createElement('span'),bar=document.createElement('i'),eta=document.createElement('span');
  const next=r.a===i?r.b:r.a,peer=document.createElement('button');
  peer.className='netPeer'+(f?' activeLane':'');peer.textContent=systems[next].name;
  peer.setAttribute('aria-label','Inspect connected system '+systems[next].name);peer.onclick=()=>{selectSystem(next);$('system').scrollIntoView({block:'nearest'})};
  peers.append(peer);
  row.className='track';dest.textContent=r.a===i?'To '+systems[r.b].name:'From '+systems[r.a].name;
  rail.className='rail';bar.style.width=(f?100*flightProgress(f):0)+'%';rail.append(bar);eta.className='trackETA';
  eta.textContent=f?(f.held?'HOLD':'ETA')+' W'+f.due:'CLEAR';
  row.append(dest,rail,eta);$('routeMatrix').append(row);
 });
 const pane=$('decisions');pane.replaceChildren();
 line(pane,s.actor+' · port dispatcher',true);line(pane,s.factions[0][0]+' liaison · '+values[i%3]+' · reserve target '+reserve(i));
 for(const e of state.logs[i].slice(0,2)){line(pane,'W'+e.watch+' · '+e.choice,true);line(pane,e.why)}
 const open=new Set([...$('routes').querySelectorAll('details[open]')].map(d=>d.dataset.id));$('routes').replaceChildren();
 routes.forEach((r,k)=>{
  if(r.a!==i&&r.b!==i)return;
  const f=state.flights.find(f=>f.route===k),d=document.createElement('details'),summary=document.createElement('summary');
  d.dataset.id=r.id;d.open=open.has(r.id);
  summary.textContent=r.name+' · '+(r.a===i?'to '+systems[r.b].name:'from '+systems[r.a].name);
  d.append(summary);line(d,r.kind+' · '+r.use);line(d,'Navigation: '+r.nav);line(d,'Passage: '+r.authority);
  line(d,f?f.qty+' '+goods[k]+' · '+(f.held?'Holding':'In transit')+' · ETA watch '+f.due:'No active consignment');$('routes').append(d);
 });
}
function seedActivity(){
 dispatch(7);
 systems.forEach((s,i)=>log(i,'Review local obligations','Opening stock is '+state.stock[i]+' crates. '+s.actor+' reserves '+reserve(i)+' before releasing freight.'));
 advance();
}
$('world').onchange=()=>{
 if(!save()){alert('Unable to save Star Wars in this browser. Your session is still open.');$('world').value='./';return}
 location.assign($('world').value);
};
$('deckPicker').onchange=e=>selectMapShip(Number(e.target.value));
$('deckRegistry').onclick=()=>openContact(state.mapHull??charter);
$('caseStep').onclick=advanceCase;
for(const id of ['editCaution','editDuty'])$(id).oninput=()=>{traitDraft=[+$('editCaution').value,+$('editDuty').value];renderFlightDeck()};
$('applyTraits').onclick=()=>{if(!traitDraft||state.mapHull!==charter&&state.mapHull!=null)return;state.kesTraits=traitDraft;traitDraft=null;save();render()};

$('mindStep').onclick=advance;
$('registryHull').replaceChildren(...[...fleet,localHull].map((h,k)=>new Option(h[0],k)));
$('registryHull').onchange=inspectShip;
$('captain').onclick=()=>{const brief=$('captainBrief');brief.hidden=!brief.hidden;$('captain').setAttribute('aria-expanded',String(!brief.hidden));if(!brief.hidden)brief.scrollIntoView({block:'nearest'})};
$('openSystem').onclick=()=>$('system').scrollIntoView({block:'start'});
$('closeRegistry').onclick=()=>$('registry').close();
$('step').onclick=advance;
$('pause').onclick=()=>{state.paused=!state.paused;watchBegan=performance.now()-subWatch*frameLength;save();render()};
$('restart').onclick=()=>{if(confirm('Restart Star Wars? This resets its systems, cargo and decision history.')){setPendingWatch(null);traitDraft=null;state=initial();seedActivity()}};
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
if(state.watch===0)seedActivity();else{if(!state.charter){const old=state.flights.find(f=>f.route===charter);if(old)recordCharter(old);else dispatch(7);save();}if(!state.telemetry?.length)sampleWatch();render();}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)watchBegan=performance.now()-subWatch*frameLength});
setInterval(()=>{if(state.paused||document.hidden||localInference.loading)return;const now=performance.now();if(now-watchBegan>=frameLength)advance();else animationFrame(now)},100);
