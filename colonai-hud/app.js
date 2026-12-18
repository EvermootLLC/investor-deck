'use strict';
const labels=['On time','Delayed','Loss'],tones=[colors.jade,colors.gold,colors.rust];
const resourceTones=[colors.gold,colors.jade,colors.violet,colors.rust];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(reduced)running=false;
function showAgent(){
 renderMapCard();$('mapRoster').value=mapFocus?String(selected):'';
 const a=agents[selected];$('agent').value=selected;
 $('identity').className='identity';$('identity').textContent=[a.role.name,a.race,a.culture,'Ideology: '+a.creed,'Faith: '+a.faith,'Morale '+Math.round(a.morale),'Wealth '+a.wealth+' coins'].join(' · ');
 $('intent').textContent=a.goal+'.';$('memory').textContent=a.memory;
 $('traitname').textContent='Cargo and personal caution';$('traitval').textContent=a.caution+' / 100';
}
function paintPlots(){
 plot($('foodline'),[history.map(s=>s.stock[0])],[colors.gold]);
 plot($('forecast'),[0,1,2].map(i=>history.map(s=>(activeMotion<0?s.probs:s.council[activeMotion])[i])),tones,[0,100]);
 motions.forEach((_,j)=>plot($('trend'+j),[history.map(s=>s.pressure[j])],[disputeTones[j]],[0,100],true));
 stock.forEach((_,i)=>plot($('s'+i),[history.map(s=>s.stock[i])],[resourceTones[i]],null,false));
}
let lastRelayMarkup='';
function renderRelays(){
 const count=agents.filter(a=>a.report===bulletin).length;
 $('reportReach').textContent=(risk?'Flood warning':'Ford clear')+' · '+count+'/'+agents.length+' informed';
 const markup=relays.slice(0,3).map((r,index)=>{
  const changed=r.after!==r.without;
  const decision=!r.after?'Awaiting decision':changed?r.without+' → '+r.after:'Same choice · '+r.after;
  return '<button data-report="'+index+'" data-recipient="'+r.to+'"><small>'+r.time+' · '+r.tie+' · '+(r.high?'Flood warning':'Ford clear')+'</small><strong>'+agents[r.from].name+' → '+agents[r.to].name+'</strong><span>'+decision+'</span></button>';
 }).join('')||'Awaiting the first report.';
 if(markup!==lastRelayMarkup){$('relays').innerHTML=markup;lastRelayMarkup=markup;}
}
$('relays').onclick=e=>{
 const button=e.target.closest('[data-recipient]');if(!button)return;
 selectSettler(Number(button.dataset.recipient),[],relays[Number(button.dataset.report)]);$('mapCard').scrollIntoView({block:'center'});
};
$('selaReplay').onclick=()=>{if(pinnedFirewood)inspectTrade(pinnedFirewood);};
function renderMarket(){
 $('selaReplay').hidden=!pinnedFirewood;
 const e=lastMarketFlip;
 $('marketTreasury').textContent=treasury+' treasury coins';
 $('marketFlip').innerHTML=e?'<strong>Latest Tool budget flip · '+e.time+'</strong><p>'+e.name+' · '+e.item+' · '+e.old+' → '+e.balance+' coins</p><p>'+motions[4].sides[e.from]+' → '+motions[4].sides[e.to]+'</p><p>Council (buy : save) · '+e.before.countA+' : '+(agents.length-e.before.countA)+' → '+e.after.countA+' : '+(agents.length-e.after.countA)+'</p>'+councilScenarios[4].labels.map((label,k)=>'<span>'+label+' '+e.before.result[k]+'% → '+e.after.result[k]+'%</span>').join(' '):'Awaiting a wealth-driven vote change.';
 if($('marketLog').dataset.latest!==String(transactions[0]?.id)){
  $('marketLog').dataset.latest=String(transactions[0]?.id);
  $('marketLog').innerHTML=transactions.slice(0,10).map(t=>'<li><button data-trade="'+t.id+'">'+t.time+' · '+t.name+' · '+t.item+' ('+(t.amount>0?'+':'')+t.amount+')'+(t.from!==t.to?' · Vote flipped':'')+'</button></li>').join('');
 }
 $('marketFlip').onclick=e?()=>inspectTrade(e):null;
}
$('marketLog').onclick=event=>{
 const button=event.target.closest('[data-trade]');
 if(button){const t=transactions.find(t=>t.id===Number(button.dataset.trade));if(t)inspectTrade(t);}
};
$('closeTrade').onclick=()=>$('tradeDialog').close();
function inspectTrade(t){
 const r=t.reason,sides=motions[4].sides;
 $('tradeName').textContent=t.name+' · '+t.time;
 $('tradeDetails').innerHTML='<h3>'+t.item+'</h3><p>Balance '+t.old+' → '+t.balance+' coins</p>'+
 (r?'<p>Hunger '+Math.round(r.hunger)+'/100 · Need for warmth '+Math.round(r.cold)+'/100</p><p>Preferred reserve '+r.reserve+' coins, based on conscientiousness '+r.conscientiousness+', neuroticism '+r.neuroticism+(r.security?' and the Security value':'')+'.</p><p>Each purchase weighs the need against its price and any shortfall below the reserve. Saving gains priority when reserves are low.</p><table><tr><th>Choice</th><th>Price</th><th>Priority</th></tr>'+r.options.map((o,k)=>'<tr><td>'+o.label+(k===r.choice?' · chosen':'')+'</td><td>'+(o.price??0)+'</td><td>'+(o.blocked||o.score.toFixed(1))+'</td></tr>').join('')+'</table>':(t.item.startsWith('Commission')?'<p>The merchant earned one coin for this trade.</p>':t.item.startsWith('Investment')?'<p>The founder paid six coins to establish the site.</p>':t.item.startsWith('Sale to colony')?'<p>The colony paid three coins for a batch of four goods.</p>':'<p>The treasury paid 2 coins for completing this assignment.</p>'))+
 '<h3>Tool budget</h3><p>'+sides[t.from]+' → '+sides[t.to]+'</p><p>Council (buy : save) · '+t.before.countA+':'+(agents.length-t.before.countA)+' → '+t.after.countA+':'+(agents.length-t.after.countA)+'</p>'+councilScenarios[4].labels.map((s,k)=>'<p>'+s+' · '+t.before.result[k]+'% → '+t.after.result[k]+'%</p>').join('');
 if(t.opposite){
  const controls=document.createElement('section');
  controls.innerHTML='<h3>Replay purchase</h3>'+['Ration','Firewood'].map((label,k)=>'<label>'+label+' price · <output>'+r.prices[k]+'</output> coins<input aria-label="'+label+' price" type="range" min="0" max="'+(t.old+1)+'" value="'+r.prices[k]+'"></label>').join('')+'<div class="priceResult"></div>';
  $('tradeDetails').prepend(controls);
  const visual=document.createElement('div');
  visual.className='voteReplay';
  visual.innerHTML='<div class="ballotRows"><small>Buy tools</small><small>Save coin</small>'+Array.from({length:24},(_,i)=>'<i data-seat="'+i+'"></i>').join('')+'</div><div class="forecastBars">'+councilScenarios[4].labels.map((v,i)=>'<div>'+v+'<span><em style="width:'+t.before.result[i]+'%"></em><b></b></span><output></output></div>').join('')+'</div>';
  controls.querySelector('.priceResult').before(visual);
  function setVisual(vote,count,result){
   const others=t.before.countA-(t.from===0?1:0);
   visual.querySelectorAll('[data-seat]').forEach((el,i)=>{
    const tracked=i===23,buy=tracked?vote===0:i<others;
    const slot=tracked?(buy?others:23-others):(buy?i:i-others);
    el.classList.toggle('subject',tracked);el.style.left='calc(63px + (100% - 73px) * '+slot/24+')';el.style.top=(buy?8:26)+'px';
   });
   visual.querySelectorAll('.forecastBars b').forEach((bar,k)=>{bar.style.width=result[k]+'%';bar.parentNode.nextElementSibling.textContent=result[k]+'%';});
  }
  setVisual(t.from,t.before.countA,t.before.result);
  const inputs=[...controls.querySelectorAll('input')];
  function replay(){
   const prices=inputs.map(input=>{input.previousElementSibling.value=input.value;return Number(input.value);});
   const pick=chooseGoods(r.hunger,r.cold,r.reserve,t.old,prices,r.available);
   const balance=t.old-(pick.options[pick.choice].price??0),vote=balance>=t.buyAt?0:1;
   const projection=vote===t.from?t.before:t.opposite;
   setVisual(vote,projection.countA,projection.result);
   const row=(label,x,y)=>'<tr><th>'+label+'</th><td>'+x+'</td><td>'+y+'</td></tr>';
   const tally=n=>n+' : '+(agents.length-n);
   controls.querySelector('.priceResult').innerHTML='<table><tr><th></th><th>Recorded</th><th>Replay</th></tr>'+row('Choice',r.options[r.choice].label,pick.options[pick.choice].label)+row('Balance',t.balance,balance)+row('Tool vote',sides[t.to],sides[vote])+row('Buy : save',tally(t.after.countA),tally(projection.countA))+councilScenarios[4].labels.map((label,k)=>row(label,t.after.result[k]+'%',projection.result[k]+'%')).join('')+'</table>';
  }
  controls.oninput=replay;replay();
  if(!reduced){setVisual(t.from,t.before.countA,t.before.result);requestAnimationFrame(()=>requestAnimationFrame(replay));}
 }
 $('tradeDialog').showModal();
 $('tradeDialog').scrollTop=0;
}
function shipmentTrack(c){
 const d=c.shipment;if(!d)return '';
 const start=d.depart??minute,end=Math.max(d.due+7,d.eta+2);
 const pos=m=>Math.max(0,Math.min(100,100*(m-start)/(end-start)));
 return '<div class="routeTrack" aria-hidden="true"><i style="left:'+pos(d.due)+'%;width:'+(pos(d.due+5)-pos(d.due))+'%"></i><b style="left:'+pos(minute)+'%"></b><em style="left:'+pos(d.eta)+'%"></em></div><small>● Now · ◆ ETA · shaded: 5-minute grace</small>';
}
function renderTrade(){
 const time=m=>'D'+(47+Math.floor(m/1440))+' '+stamp(m%1440);
 $('externalTrade').innerHTML=tradePartners.map(c=>{
  const d=c.shipment,dir=c.importing?'Import from':'Export to',h=c.history;
  return '<article id="partner'+tradePartners.indexOf(c)+'"><h3>'+dir+' '+c.name+'</h3><p>'+c.quantity+' '+stockNames[c.good].toLowerCase()+' every '+c.period+' min · Trust '+c.trust+'/100</p><p>Due '+time(c.nextDue)+(d?' · ETA '+time(d.eta):' · Awaiting dispatch')+'</p>'+shipmentTrack(c)+h.map(e=>'<div><b>'+e.outcome+'</b> · '+e.delivered+'/'+c.quantity+' delivered · '+time(e.minute)+' (due '+time(e.due)+')'+(e.reason?' · '+e.reason:'')+'</div>').join('')+'</article>';
 }).join('');
}
$('eventControls').innerHTML=eventTypes.map((e,k)=>'<button class="profileBtn" data-event="'+k+'">'+e.name+'</button>').join('');
$('eventControls').onclick=e=>{const b=e.target.closest('[data-event]');if(b&&!activeEvent){startEvent(eventTypes[Number(b.dataset.event)]);refresh();}};
$('sheetSize').onclick=()=>{const expanded=$('mapCard').classList.toggle('expanded');$('sheetSize').setAttribute('aria-expanded',String(expanded));$('sheetSize').textContent=expanded?'Compact':'Details';};
$('shipmentAlert').onclick=()=>{const i=Number($('shipmentAlert').dataset.partner);$('economyGroup').open=true;$('partner'+i)?.scrollIntoView({block:'center'});};
let selectedDelay=null,lastEventsMarkup='';
const pulsePanel=document.querySelector('.panel.vitals');
const eventPanel=$('colonyEvents'),eventLog=$('eventHistory'),logToggle=$('eventLogToggle');
let logOpen=false;
function fitEventLog(){
 const pulseHeight=pulsePanel.querySelector('.cap').offsetHeight+pulsePanel.querySelector('.inner').scrollHeight;
 const controlsBottom=$('latestEvent').getBoundingClientRect().bottom-eventPanel.getBoundingClientRect().top;
 const overflow=eventLog.childElementCount>0 && controlsBottom+eventLog.scrollHeight+12>pulseHeight;
 if(!overflow)logOpen=false;
 logToggle.hidden=!overflow;
 logToggle.textContent=(logOpen?'Hide':'Show')+' older events ('+eventLog.childElementCount+')';
 logToggle.setAttribute('aria-expanded',String(logOpen));
 eventLog.classList.toggle('logFolded',overflow&&!logOpen);
 eventLog.inert=overflow&&!logOpen;
}
logToggle.onclick=()=>{logOpen=!logOpen;fitEventLog()};
const logObserver=new ResizeObserver(fitEventLog);
for(const el of [pulsePanel.querySelector('.inner'),$('eventControls'),$('eventStatus'),$('latestEvent')])logObserver.observe(el);
function renderEventLinks(){
 const entries=eventHistory.map((event,i)=>{
  const links=event.delays.map((d,j)=>'<button type="button" class="shipmentLink" data-event-index="'+i+'" data-delay-index="'+j+'">'+d.route+' · '+d.cargo+' ›<span>ETA '+stamp(d.previousETA)+' → '+stamp(d.updatedETA)+'</span></button>');
  const rest=links.slice(1).join('');
  const shipments=links.length?links[0]+(i===0&&rest?'<details><summary>More delayed shipments ('+(links.length-1)+')</summary>'+rest+'</details>':rest):'<div>No shipments delayed yet.</div>';
  return '<div>'+event.note+(event.flood?shipments:'')+'</div>';
 });
 const markup=entries.join('');
 if(markup!==lastEventsMarkup){
  $('latestEvent').innerHTML=entries[0]||'';
  eventLog.innerHTML=entries.slice(1).join('');
  lastEventsMarkup=markup;
  fitEventLog();
 }
}
function renderReceipt(){
 const d=selectedDelay,c=d.partner,s=d.shipment,r=s.receipt;
 $('receiptTitle').textContent=c.name;
 $('receiptAgreement').textContent=(c.importing?'Import ':'Export ')+d.cargo+' every '+c.period+' min';
 const delta=r?r.trustAfter-r.trustBefore:0;
 const rows=[
  ['Deadline',stamp(s.due)],['Grace period ends',stamp(s.due+5)],
  ['Flood ETA',stamp(d.previousETA)+' → '+stamp(d.updatedETA)],
  ['Delivery',r?(r.outcome==='Unfulfilled'?'Failed':r.outcome)+' at '+stamp(r.minute):'In transit · ETA '+stamp(s.eta)],
  ['Delivered',r?r.delivered+' / '+c.quantity:'Pending'],
  ['Trust',r?r.trustBefore+' → '+r.trustAfter+' ('+(delta>0?'+':'')+delta+')':c.trust+' / 100 · pending delivery']
 ];
 $('receiptRows').innerHTML=rows.map(([label,value])=>'<dt>'+label+'</dt><dd>'+value+'</dd>').join('');
 $('receiptReason').textContent=r?(r.reason|| (r.outcome==='Late'?'Delivered within the grace period.':'Delivered by the deadline.')):'Trust updates when this shipment resolves.';
}
eventPanel.onclick=e=>{
 const btn=e.target.closest('.shipmentLink');
 if(!btn)return;
 selectedDelay=eventHistory[Number(btn.dataset.eventIndex)].delays[Number(btn.dataset.delayIndex)];
 renderReceipt();$('shipmentReceipt').showModal();
};
$('receiptClose').onclick=()=>$('shipmentReceipt').close();
function refresh(){
 const late=tradePartners.findIndex(c=>c.shipment && c.shipment.eta>c.nextDue);
 $('shipmentAlert').hidden=late<0;
 if(late>=0){const c=tradePartners[late];$('shipmentAlert').dataset.partner=late;$('shipmentAlert').textContent=c.name+' · ETA '+(c.shipment.eta-c.nextDue)+' min past deadline';}
 $('eventStatus').textContent=activeEvent?activeEvent.type.name+' until '+stamp(activeEvent.end)+' · '+activeEvent.type.rule:'Calm · next event at '+stamp(nextEvent);
 for(const b of $('eventControls').children)b.disabled=!!activeEvent;
 renderEventLinks();
 if($('shipmentReceipt').open)renderReceipt();
 $('enterpriseRows').innerHTML=ventures.map(v=>'<article><strong>'+v.site.name+' · '+(v.progress<3?'Construction '+v.progress+'/3':'Open')+'</strong><p>'+agents[v.owner].name+' · '+v.prior+' → '+v.site.role+'</p><p>'+v.reason+'</p><small>Startup: 6 coins and 6 timber · '+v.batches+' batches sold · '+v.earned+' coins earned</small></article>').join('')||'Settlers are assessing local demand.';
 renderTrade();
 renderMarket();
 $('clock').textContent=stamp();$('day').textContent='DAY '+String(47+Math.floor(minute/1440)).padStart(3,'0');
 const walking=agents.filter(a=>Math.hypot(a.dx-a.x,a.dy-a.y)>.045).length;
 $('working').textContent=walking+' en route';$('food').textContent=stock[0];$('cohesion').textContent=Math.round(cohesion)+' / 100';$('coBar').style.width=cohesion+'%';
 $('water').textContent=water.toFixed(2)+' m';$('waBar').style.width=(water/2*100)+'%';$('weather').textContent=risk?'Ford watch · high water':'Ford passable';
 renderRelays();
 updateExtra();renderWorkRoster();
 $('events').innerHTML=record.slice(0,5).map(e=>'<div class="record"><time>'+e.time+'</time><span class="kind '+(e.kind==='POE'?'poe':e.kind==='MOIRAI'?'mind':'')+'">'+e.kind+'</span><span>'+e.message+'</span></div>').join('');
 stock.forEach((val,i)=>$('v'+i).textContent=val);showAgent();if(typeof updateProfile==="function")updateProfile();paintPlots();
}
function controls(){
 document.body.classList.toggle('paused',!running);$('pause').setAttribute('aria-label',running?'Pause simulation':'Resume simulation');$('status').textContent=running?'Simulation live':'Paused';
 $('speed').textContent=speed+'×';$('speed').setAttribute('aria-label','Simulation speed '+speed+'×. Change speed');
}
$('pause').onclick=()=>{running=!running;controls();};
$('speed').onclick=()=>{speed=speed===1?2:speed===2?4:1;controls();};
$('stocks').innerHTML=stockNames.map((name,i)=>'<div class="stock"><span>'+name+'</span><canvas id="s'+i+'" aria-label="'+name+' inventory history"></canvas><b id="v'+i+'"></b></div>').join('');
$('agent').innerHTML=agents.map((a,i)=>'<option value="'+i+'">'+a.name+'</option>').join('');
$('mapRoster').insertAdjacentHTML('beforeend',$('agent').innerHTML);
$('mapRoster').onchange=e=>{if(e.target.value==='')releaseFocus();else selectSettler(Number(e.target.value));};
$('agent').onchange=e=>selectSettler(Number(e.target.value));
$('clearMap').onclick=releaseFocus;
const mapCanvas=$('map');
let pointerOrigin=null;
mapCanvas.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 const rect=mapCanvas.getBoundingClientRect();
 const hits=mapPins.map(p=>({i:p.i,d:Math.hypot(e.clientX-rect.left-p.x,e.clientY-rect.top-p.y)}))
  .filter(p=>p.d<=23).sort((a,b)=>a.d-b.d || Number(b.i===selected)-Number(a.i===selected) || b.i-a.i).map(p=>p.i);
 pointerOrigin={id:e.pointerId,x:e.clientX,y:e.clientY,hits};
});
mapCanvas.addEventListener('pointercancel',()=>pointerOrigin=null);
mapCanvas.addEventListener('pointerup',e=>{
 const down=pointerOrigin;pointerOrigin=null;
 if(!down||down.id!==e.pointerId||!down.hits.length||Math.hypot(e.clientX-down.x,e.clientY-down.y)>12)return;
 selectSettler(down.hits[0],down.hits);
});
let elapsed=0,prev=performance.now(),lastDraw=-1;
let assigning=false,cancelWork=false;
function renderWorkRoster(){
 if(!$('workRoster').open)return;
 $('workRows').replaceChildren(...agents.map(a=>{
  const line=document.createElement('div');
  line.textContent=a.name+' · '+a.role.name+' · '+a.goal+' · '+(a.workSource||'Local policy');
  return line;
 }));
}
$('workRoster').ontoggle=renderWorkRoster;
function workBrief({i,previous}){
 const a=agents[i],role=a.role;
 const normal=previous?[a.goal,a.place]:nextTask(i,a.knowsFlood);
 const tasks=new Map([...role.goals,normal].map(task=>[task[0],task]));
 const work=a.name+', '+role.name+'. Values: '+profiles[i].values.join(', ')+
  '. Ambition: '+a.ambition.title+'. '+(previous?'Finished: '+previous:'Current: '+a.goal)+
  '. '+stock.map((n,k)=>stockNames[k]+' '+n).join(', ')+
  '. '+(a.knowsFlood?'Flood warning. ':'No flood warning. ')+
  'Suggested: '+normal[0]+'. Choices: '+[...tasks.keys()].join(' / ');
 return {i,a,seq:a.seq,role,goal:a.goal,tasks,normal,brief:{actor:a.name,work}};
}
async function planWork(requests,automatic=false){
 if(assigning||!localInference.ready||localInference.busy)return;
 const jobs=requests.map(workBrief);
 const all=jobs.length===agents.length;
 assigning=true;cancelWork=false;
 $('cancelWork').hidden=!all;$('cancelWork').disabled=false;
 const output=$('modelResult');
 const results=[];
 try{
  for(const job of jobs){
   output.textContent='Choosing work · '+(results.length+1)+' of '+jobs.length+' · '+job.a.name;
   const result=await localInference.decide(job.brief,[...job.tasks.keys()],{action:job.normal[0]},
    'Choose your next assignment as this settler. Weigh safety, supplies, personal goals and the suggested task. Return one exact choice.',{});
   if(cancelWork){output.textContent='Cancelled. Current assignments retained.';return}
   results.push(result);
  }
  // Stage the full round before replacing any work. Do not overwrite a new career.
  if(jobs.some(({i,a,seq,role,goal})=>agents[i]!==a||a.seq!==seq||a.role!==role||a.goal!==goal)){
   output.textContent='Work changed during planning. Current assignments retained.';return;
  }
  let modelCount=0;
  jobs.forEach(({i,a,tasks},k)=>{
   const result=results[k],task=tasks.get(result.action);
   if(automatic){
    // complete() already advanced the sequence and recorded a provisional task.
    const index=decisions.findIndex(d=>d.i===i&&d.time===stamp());
    if(index>=0)decisions.splice(index,1);
    setAssignment(i,...task);
   }else assign(i,task);
   a.workSource=result.source;
   if(result.source.startsWith('Local LLM'))modelCount++;
  });
  const summary=jobs.length===1?jobs[0].a.name+' · '+results[0].source+' · '+results[0].action:
   'Assignments · '+modelCount+' Local LLM · '+(jobs.length-modelCount)+' local policy';
  output.textContent=summary;addRecord('MYNDSET',summary);
  refresh();drawMap(elapsed,phase);
  if(!automatic)checkpointEverhome();
 }finally{assigning=false;$('cancelWork').hidden=true}
}
$('planWork').onclick=()=>planWork([{i:selected}]);
$('planAll').onclick=()=>planWork(agents.map((_,i)=>({i})));
$('cancelWork').onclick=()=>{cancelWork=true;$('cancelWork').disabled=true;$('modelResult').textContent='Cancelling after this decision…'};
function frame(now){
 const dt=clamp((now-prev)/1000,0,.12);prev=now;
 if(running&&!assigning&&!localInference.busy&&!localInference.loading&&!$('colonistDialog').classList.contains('editingIdentity')&&!document.hidden){
  elapsed+=dt*speed;phase+=dt*speed/1.15;
  while(phase>=1){
   phase-=1;
   const completed=tick();
   refresh();
   // An event later in the same tick may have superseded a shift change.
   const pending=completed.filter(({i,seq})=>agents[i].seq===seq);
   if(pending.length&&localInference.ready){
    void planWork(pending,true);
    break;
   }
  }
 }
 if(running&&now-lastDraw>33&&!document.hidden){drawMap(elapsed,phase);drawTree(elapsed);lastDraw=now;}
 requestAnimationFrame(frame);
}
try{restoreEverhome()}catch(error){console.warn("Unable to restore Everhome",error)}
if(typeof updateProfile!=='function'){
 for(const id of ['openProfile','mapProfile','openRoster']){
  $(id).disabled=true;
  $(id).title='Colonist profiles unavailable. Reload to retry.';
 }
 $('openProfile').textContent=$('mapProfile').textContent='Profiles unavailable';
}
buildPanels();refresh();renderNearby();drawMap(elapsed,phase);drawTree(elapsed);controls();
const chartObserver=new ResizeObserver(()=>{paintPlots();drawMap(elapsed,phase);drawTree(elapsed);});
chartObserver.observe(document.querySelector('.board'));
chartObserver.observe(mapCanvas);
requestAnimationFrame(frame);

const colonyNameKey='colonai.hud.colonyName';
function displayColonyName(name){
 $('colonyName').textContent=name;
 $('map').setAttribute('aria-label','Animated overhead map of '+name+' and its working colonists');
}
try{displayColonyName(localStorage.getItem(colonyNameKey)?.trim()||'Everhome');}catch{}
$('colonyName').onclick=()=>{
 $('newName').value=$('colonyName').textContent;
 $('newName').setCustomValidity('');
 $('renameColony').showModal();$('newName').focus();$('newName').select();
};
$('cancelName').onclick=()=>$('renameColony').close();
$('newName').oninput=()=>$('newName').setCustomValidity('');
$('renameForm').onsubmit=e=>{
 e.preventDefault();
 const name=$('newName').value.trim();
 if(!name){$('newName').setCustomValidity('Enter a colony name.');$('newName').reportValidity();return;}
 displayColonyName(name);
 try{localStorage.setItem(colonyNameKey,name);}catch{}
 $('renameColony').close();
};
