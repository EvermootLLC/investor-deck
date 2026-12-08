// Each corridor has one contracted hull. The dispatcher allows one active flight per corridor.
const fleet = [
 ['Millennium Falcon','Light freighter','YT-1300','Han Solo','Modified Corellian freighter flown with Chewbacca.','M-15 -7Q-26 8-14 18Q0 30 14 18L20 7 17-5 11-4 7-23 2-11-2-11-7-23-10-7Z'],
 ['Ghost','Armed freighter','VCX-100','Hera Syndulla','Mobile home and command ship of the Spectres.','M0-25 19 4 14 18 8 13 0 20-8 13-14 18-19 4Z'],
 ['Blue Kiln','Bulk hauler','Foundry K-8','Iria Pell','Rebuilt from a ceramic ore barge at Coronet.','M-8-22H8V-14H16V14H8V22H-8V14H-16V-14H-8Z'],
 ['Quiet Dividend','Courier','Ledger-class packet','Vey Olan','Bought by its crew after twelve years of bonded service.','M0-25 7-3 18 15 2 12 0 19-2 12-18 15-7-3Z'],
 ['Copper Moth','Packet ship','Vela twin-boom','Nilo Marr','Its folding radiators once cooled a survey station.','M0-18 5-5 21-16 16 14 5 10 0 19-5 10-16 14-21-16-5-5Z'],
 ['Latchkey','Port tender','Dovetail tug','Sen Ralo','Its captain still keeps the key to its first berth.','M-10-19H7L13-8V4H20V13H5V20H-10V9H-16V-6H-10Z'],
 ['Ember Choir','Relief carrier','Cinder heavy lift','Tessa Vor','Converted from a furnace tender to a relief ship.','M0-23 11-11 16-13 18 16 9 13 0 20-9 13-18 16-16-13-11-11Z'],
 ['Silver Finch','Fast transport','Needlewing II','Oro Tal','A retired survey runner fitted with sealed cargo cells.','M0-25 5-4 21 12 4 8 0 22-4 8-21 12-5-4Z'],
 ['Last Lantern','Charter freighter','Lantern-class lighter','Kes Varo','Former Sullustan rescue tender. Its dorsal beacon still guides arrivals into Cloud City.','M-6-22H6L9-9 17-3 17 12 8 10 6 20H-6L-8 10-17 12-17-3-9-9Z'],
 ['Sandglass','Desert lighter','Brassfin skiff','Uma Rin','Flies condenser components to isolated moisture farms.','M-12-21 0-12 12-21 10-3 18 11 6 17 0 13-6 17-18 11-10-3Z']
];
const charter=8;

function recordCharter(f){
 if(state.coverJob?.arrived&&state.coverJob.delivered)delete state.coverJob;
 state.charter={id:f.id,depart:f.depart,due:f.due,qty:f.qty,stock:state.stock[10],remaining:state.stock[7],deadline:f.due,status:'In transit'};

}
function convoyView(){
 const job=state.coverJob;
 const c=state.charter||job?.snapshot;
 $('receipt').hidden=!job;
 if(job){
  renderPair(job);
  $('booking').textContent='Eris booked Cloudward Kite · '+job.qty+' crates · '+job.cost+' credits paid · treasury '+state.bespinCredits+' cr. '+(job.delivered?'Cover delivered W'+job.delivered: 'Cover ETA W'+job.coverDue)+'.';
  const labels=['slot met','one watch late','later arrival'];
  const actual=Math.min(2,Math.max(0,job.arrived-c.deadline));
  $('verdict').textContent=job.arrived?'Last Lantern docked W'+job.arrived+' · '+labels[actual]+' ('+job.odds[actual]+'%). '+(job.odds[actual]===Math.max(...job.odds)?'Matched':'Differed from')+' POE’s leading forecast.':'Last Lantern · revised ETA W'+(state.flights.find(f=>f.id===c.id)?.due??job.eta)+' · awaiting berth.';
  $('caseStep').textContent=job.arrived&&job.delivered?'Follow current charter':'Advance one watch';
 }
 $('shipmentWhatIf').hidden=!c;
 if(!c){$('charterStatus').textContent='Awaiting dispatch';$('reasons').textContent='Sullust is holding its port reserve.';return}
 $('charterStatus').textContent=c.status+' · departed W'+c.depart;
 $('reasons').textContent=c.decision?.reason||'The Cloud City lifting crew is waiting for the Sullust shipment.';
 $('terms').textContent='Receiving slot W'+c.deadline+' · '+c.qty+' crates · ETA W'+c.due;
 $('comparison').innerHTML=timingComparison(c);

}
const localHull=['Cloudward Kite','Atmospheric lighter','Zephyr CT-4','Ril Anso','A former pressure-survey craft now linking the Tibanna platforms to Cloud City.','M0-23 6-5 22 3 15 11 5 8 0 20-5 8-15 11-22 3-6-5Z'];
function buyerChoice(eta,c,watch,balance){
 const odds=berthForecast(eta,c.deadline),cost=90+45*c.qty;
 if(odds[0]>=50)return {book:false,why:'the charter has a '+odds[0]+'% chance of meeting the slot'};
 if(balance<cost)return {book:false,why:'local cover exceeds the available '+balance+' credits'};
 if(watch+1>c.deadline||watch+1>=eta)return {book:false,why:'local cover cannot rescue the receiving slot'};
 return {book:true,why:'the slot chance fell to '+odds[0]+'% and local cover can reach Bespin by W'+(watch+1)};
}
function timingComparison(c){
 const decision=c.decision,eta=decision?.originalETA??c.deadline;
 const watch=decision?.watch??state.watch,balance=decision?.budget??state.bespinCredits??12000;
 const row=(label,fn)=>'<tr><th>'+label+'</th>'+[eta,eta+1].map(v=>'<td>'+fn(v)+'</td>').join('')+'</tr>';
 return '<thead><tr><th>Timing</th><th>Proceed</th><th>Check beacon</th></tr></thead><tbody>'+row('ETA',v=>'W'+v)+row('Meet slot',v=>berthForecast(v,c.deadline)[0]+'%')+row('Eris',v=>buyerChoice(v,c,watch,balance).book?'Book Kite':'Wait')+'</tbody>';
}
function decideCharter(){
 const c=state.charter;
 if(!c||c.decision||c.depart>=state.watch||state.coverJob?.snapshot.id===c.id)return;
 const f=state.flights.find(v=>v.id===c.id);
 if(!f||f.held||f.due<state.watch||f.due-state.watch>2)return;
 const assessment=captainAssessment(charter,f.qty,goods[charter],false,f,false);
 const hold=assessment.winner===0,originalETA=f.due,budget=state.bespinCredits??12000;
 if(hold){f.beaconWatch=state.watch;c.due=++f.due;broadcast('BEACON CHECK',f)}
 const choice=buyerChoice(f.due,c,state.watch,budget),cost=90+45*f.qty;
 const kes='Kes '+(hold?'held for a beacon check':'kept the scheduled approach')+' because '+(hold?'his caution favored verifying the fix':'his duty to the receiving crew favored arriving on time')+' ('+assessment.scores[assessment.winner]+'% vs '+assessment.scores[1-assessment.winner]+'%).';
 const reason=kes+' Eris '+(choice.book?'booked Kite for '+cost+' cr':'waited for Lantern')+' because '+choice.why+'.';
 c.decision={watch:state.watch,originalETA,budget,hold,reason};
 log(7,assessment.action,assessment.identity+'. '+assessment.condition);
 log(10,choice.book?'Book Cloudward Kite':'Wait for Last Lantern',reason);
 if(choice.book){
  state.bespinCredits=budget-cost;
  state.coverJob={snapshot:{...c,due:originalETA},eta:f.due,odds:berthForecast(f.due,c.deadline),qty:f.qty,cost,launchPhase:0,coverDue:state.watch+1};
 }
}
function advanceCase(){
 const j=state.coverJob;
 if(j?.arrived&&j.delivered){delete state.coverJob;save();render()}else advance();
}
function resolveCover(){
 const j=state.coverJob;
 if(!j||j.delivered||state.watch<j.coverDue)return;
 j.delivered=state.watch;state.stock[10]+=j.qty;
 log(10,'Receive local cover','Cloudward Kite unloaded '+j.qty+' crates under the prepaid charter.');
}
function inspectShip(){
 const k=Number($('registryHull').value),local=k===fleet.length,h=local?localHull:fleet[k],r=routes[k],j=state.coverJob;
 const f=state.flights.find(f=>f.route===k);
 const paired=j&&pairedReadouts(j).find(s=>s.index===k);
 $('registryWhatIf').hidden=k!==charter||!state.charter;
 if(k===charter&&state.charter)$('registryComparison').innerHTML=timingComparison(state.charter);
 const rows=[
 ['Command',h[3]],['Class / model',h[1]+' · '+h[2]],['Assignment',local?'Tibanna platforms → Cloud City':systems[r.a].name+' → '+systems[r.b].name],
 ['Manifest',paired?paired.qty+' supply crates':local?(j?j.qty+' supply crates':'Available for charter'):f?f.qty+' '+goods[k]:'No active consignment'],
 ['Flight record',paired?paired.status+' · ETA W'+paired.eta:local?(j?(j.delivered?'Delivered W'+j.delivered:'Due W'+j.coverDue)+' · '+j.cost+' credits':'On call'):f?'Flight '+f.id+' · departed W'+f.depart+' · ETA W'+f.due:'Standing by'],
 ['Navigation',local?'Atmospheric approach through the platform beacon chain.':r.nav],['Clearance',local?'Cloud City freight control':r.authority],['Service history',h[4]]
 ];
 $('registryBody').innerHTML='<svg viewBox="-30 -30 60 60" aria-hidden="true"><path d="'+h[5]+'"/></svg><dl>'+rows.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+'</dl>';
}

 function berthForecast(due,deadline){
  const odds=[0,0,0];
  for(const [offset,weight] of [[-1,12],[0,62],[1,20],[2,6]]){
   const late=due+offset-deadline; odds[late<=0?0:late===1?1:2]+=weight;
  }
  return odds;
 }
function openContact(index){
 $('registryHull').value=index;inspectShip();$('registry').showModal();
}
function pairedReadouts(j){
 const live=state.flights.find(f=>f.id===j.snapshot.id);
 return [
  {index:charter,name:fleet[charter][0],qty:j.snapshot.qty,eta:live?.due??j.finalETA??j.eta,status:j.arrived?'Delivered W'+j.arrived:live?.held?'Approach hold':'In transit'},
  {index:fleet.length,name:localHull[0],qty:j.qty,eta:j.coverDue,status:j.delivered?'Delivered W'+j.delivered:'In transit'}
 ];
}
function renderPair(job){
 $('pairCards').replaceChildren(...pairedReadouts(job).map(ship=>{
  const b=document.createElement('button');b.onclick=()=>openContact(ship.index);
  for(const text of [ship.name,ship.qty+' supply crates','ETA W'+ship.eta,ship.status]){
   const line=document.createElement('span');line.textContent=text;b.append(line);
  }
  return b;
 }));
}
// Keep hit targets mounted while the underlying contacts move between watches.
const contactMarkers=[];
function coverProgress(job){
 if(job.delivered)return 1;
 const launch=job.launchPhase||0;
 return Math.max(0,Math.min(.99,(state.watch+subWatch-(job.coverDue-1)-launch)/(1-launch)));
}
function renderMapOrder(){
 const job=state.coverJob,k=state.mapHull??charter;
 const current=state.flights.find(f=>f.id===state.charter?.id);
 $('mapOrderName').textContent=job?(job.delivered?'Cloudward Kite delivered':'Eris booked Cloudward Kite'):k===fleet.length?'Cloudward Kite':fleet[k][0];
 $('mapOrderDetail').textContent=job?'Lantern W'+(job.finalETA??job.eta)+' · '+job.qty+' crates · '+job.cost+' cr · '+(job.delivered?'Bespin W'+job.delivered:'Cover ETA W'+job.coverDue):k===charter?(current?'Sullust to Bespin · ETA W'+current.due:'Awaiting Sullust dispatch'):k===fleet.length?'On call at the Tibanna platform':systems[routes[k].a].name+' to '+systems[routes[k].b].name;
 if(state.charter?.decision){
  const d=state.charter.decision;
  $('mapOrderName').textContent=job?(job.delivered?'Cloudward Kite delivered':'Cloudward Kite in flight'):state.charter.status==='Docked'?'Last Lantern docked':d.hold&&d.watch===state.watch?'Last Lantern · navigation hold':'Last Lantern · proceeding';
  $('mapOrderDetail').textContent=d.reason;
 }
}
function positionContacts(){
 const job=state.coverJob, last=job?.snapshot||state.charter;
 const f=state.flights.find(f=>f.id===last?.id);
 const path=spans[charter],port=systems[routes[charter].b].point;
 const lantern=last?path.getPointAtLength(path.getTotalLength()*(f?flightProgress(f):1)):null;
 const route=$('localLane'),progress=job?coverProgress(job):0;
 const kite=route.getPointAtLength(route.getTotalLength()*progress);
 route.classList.toggle('coverActive',!!job&&!job.delivered);
 const points=[lantern,kite];
 points.forEach((pt,i)=>{
  let marker=contactMarkers[i];
  if(!marker){
   const hull=i?localHull:fleet[charter],index=i?fleet.length:charter;
   const g=svg('g',{class:'mapContact',role:'button',tabindex:0,'aria-label':'Inspect '+hull[0]});
   const wire=svg('path',{fill:'none','stroke-width':1,'stroke-dasharray':'2 3'});
   const icon=svg('path',{d:hull[5]});
   const tag=svg('rect',{x:0,y:-13,width:104,height:26,rx:4});
   const name=svg('text',{x:8,y:4});name.textContent=hull[0];
   const label=svg('g',{transform:'translate('+ (i?122:5)+' 316)'});label.append(tag,name);
   const hit=svg('circle',{r:20,fill:'transparent'});
   g.append(wire,icon,hit,label);g.onclick=()=>selectMapShip(index);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectMapShip(index)}};
   $('charterContacts').append(g);marker=contactMarkers[i]={g,wire,icon,hit};
  }
  marker.g.setAttribute('aria-pressed',String((state.mapHull??charter)===(i?fleet.length:charter)));
  marker.g.style.display=pt?'':'none';if(!pt)return;
  const x=pt.x+(job?.delivered&&job?.arrived?(i?5:-5):0),y=pt.y;
  marker.hit.setAttribute('cx',x);marker.hit.setAttribute('cy',y);
  marker.wire.setAttribute('d','M'+x+' '+y+' L'+(i?165:53)+' 302');
  marker.icon.setAttribute('transform','translate('+x+' '+y+') scale(.32)');
  marker.g.classList.toggle('booked',!!job);
 });
}
// Scenario-authored MYNDSET inputs. Both tactics fit the current flight clearance.
const captainTraits=[
 ['Explorer','Autonomy',33,76],['Guardian','Crew safety',76,86],['Builder','Precision',78,62],
 ['Seeker','Opportunity',38,70],['Creator','Adaptability',48,74],['Caregiver','Reliability',74,84],
 ['Guardian','Service',82,91],['Explorer','Initiative',40,78],['Guardian','Crew safety',86,81],
 ['Provider','Reliability',65,76],['Caregiver','Service',62,88]
];
function captainAssessment(k,qty,item,docked,flight,localOrder,traits){
 const [archetype,value,baseCaution,baseDuty]=captainTraits[k];
 const [caution,duty]=traits??(k===charter?state.kesTraits:null)??[baseCaution,baseDuty];
 const ion=!!flight&&interference()===k,held=flight?.held;
 const fragile=/medical|coaxium/.test(item);
 let actions,condition;
 if(docked){actions=['Verify seals before handoff','Release on the manifest'];condition='Berth secured; receiver ready for handoff.'}
 else if(held){actions=['Repeat approach checks while holding','Monitor clearance in the holding lane'];condition='Berth occupied; approach clearance pending.'}
 else if(flight||localOrder){actions=localOrder?['Verify the platform beacon','Prioritize the prepaid delivery']:['Cross-check navigation fixes','Prioritize the scheduled arrival'];condition=localOrder?'Local platform approach; cover order prepaid.':ion?'Ion interference on the assigned lane.':'Assigned corridor clear.'}
 else{actions=['Run preflight diagnostics','Monitor the dispatch channel'];condition='No active consignment; awaiting orders.'}
 const routeRisk=(ion?18:0)+(held?10:0);
 const cargoRisk=fragile&&qty?10:0;
 const inputs=[
  {label:'MYNDSET',detail:'Caution '+caution+' / Duty '+duty,delta:[(caution-50)*.32,(duty-60)*.24]},
  {label:'MANIFEST',detail:qty?qty+' · '+item:'Hold empty',delta:[cargoRisk*.25,-cargoRisk*.65-(qty>=3?3:0)]},
  {label:'ROUTE',detail:docked?'Berth secured':held?'Approach hold':localOrder?'Cover authorized':ion?'Ion interference':flight?'Corridor clear':'Standby',delta:[routeRisk*.25,-routeRisk*.65+(localOrder?7:0)]}
 ];
 const score=(base,branch)=>Math.min(97,Math.max(8,Math.round(inputs.reduce((n,v)=>n+v.delta[branch],base))));
 if(k===charter&&flight&&!held&&!docked&&state.stock[10]<=reserve(10)+2){inputs[1].delta[1]+=12;inputs[1].detail+=' · Bespin reserves low'}
 const p=score(66,0),q=score(69,1);
 const first=p>=q;
 return {inputs,actions,scores:[p,q],winner:first?0:1,identity:archetype+' · '+value+' · Caution '+caution+' · Duty '+duty,condition,
 action:actions[first?0:1],other:actions[first?1:0],p:first?p:q,q:first?q:p};
}
