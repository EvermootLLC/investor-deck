'use strict';
const commandRoster=[...fleet,localHull];
let consulting=false,cancelOrders=false;

// Use one manifest for the prompt, flight deck, decision graph and registry.
function captainContext(k){
 const local=k===fleet.length,h=commandRoster[k],j=state.coverJob;
 const flight=state.flights.find(f=>f.route===k);
 const pair=j&&pairedReadouts(j).find(s=>s.index===k);
 const report=state.messages?.find(m=>m.route===k&&m.type==='DOCKED');
 const docked=pair?pair.status.startsWith('Delivered'):!flight&&!!report;
 const qty=pair?.qty??flight?.qty??(docked?report.qty:0);
 const eta=pair?.eta??flight?.due??report?.watch;
 const item=local?'supply crates':goods[k];
 const briefing=captainAssessment(k,qty,item,docked,flight,local&&j&&!j.delivered);
 const job=local?j?.snapshot.id:flight?.id??report?.id;
 const signature=JSON.stringify([job,eta,briefing.identity,briefing.condition,briefing.inputs]);
 return {k,local,h,flight,docked,qty,eta,item,briefing,signature};
}
function currentOrder(k,context=captainContext(k)){
 const saved=state.orders?.[k],b=context.briefing;
 if(localInference.ready&&saved?.signature===context.signature&&b.actions.includes(saved.action))return saved;
 return {action:b.action,watch:state.watch,source:'Local policy',reason:b.condition+' '+b.action+' has '+b.p+'% estimated task success.'};
}
async function captainOrder(context){
 const {h,briefing:b,signature}=context;
 const [safe,fast]=b.scores;
 // Convert the existing estimate gap to a bounded preference, not a draw.
 const support=Math.round(100/(1+Math.exp((fast-safe)/4)));
 const assessment=safe>fast?'favorable':safe<fast?'unfavorable':'neutral';
 const command=h[3]+', '+h[0]+'. Values: '+b.identity+'. Motion: '+b.actions[0]+' vs '+b.actions[1]+
  '. Assessment of first option: '+assessment+', support '+support+'%.';
 const result=await localInference.decide({actor:h[3],command},['approve','reject'],{action:b.winner?'reject':'approve'},
  'Cast your individual vote on the first option. Approve it or reject it in favor of the second. Examples: unfavorable, support 15% => reject. Favorable, support 76% => approve. Answer approve or reject.',{});
 const branch=result.action==='approve'?0:1;
 return {...result,action:b.actions[branch],signature,watch:state.watch,captain:h[3],branch,
  reason:b.condition+' '+b.inputs[1].detail+' · '+b.scores[branch]+'% estimated success for this duty.'};
}
function renderOrders(){
 const orders=commandRoster.map((_,k)=>currentOrder(k));
 if(!consulting){
  const count=orders.filter(o=>o.source.startsWith('Local LLM')).length;
  $('fleetStatus').textContent=count+' local LLM orders · '+(orders.length-count)+' local policy';
 }

 $('fleetOrders').replaceChildren(...commandRoster.map((h,k)=>{
  const order=orders[k],button=document.createElement('button'),note=document.createElement('span');
  button.textContent=h[3]+' · '+h[0];
  note.textContent='W'+order.watch+' · '+order.action+' · '+order.source;
  button.append(note);button.onclick=()=>{selectMapShip(k);$('captain').scrollIntoView({block:'center'})};
  return button;
 }));
}
async function consultFleet(force=false){
 if(!localInference.ready||pendingWatch||localInference.busy)return;
 const world=state;
 const jobs=commandRoster.map((_,k)=>captainContext(k)).filter(c=>{
  const previous=world.orders?.[c.k];
  return force||previous?.signature!==c.signature||previous?.issue||previous.source!==localInference.source;
 });
 if(!jobs.length){render();return}
 const next=(world.orders||[]).slice();
 consulting=true;cancelOrders=false;setPendingWatch(world);
 $('cancelFleet').hidden=false;$('cancelFleet').disabled=false;
 try{
  for(const [i,job] of jobs.entries()){
   $('fleetStatus').textContent='Captain '+(i+1)+' of '+jobs.length+' · '+job.h[3]+' · '+job.h[0];
   next[job.k]=await captainOrder(job);
   if(cancelOrders||state!==world||!localInference.ready)return;
  }
  world.orders=next;
  save();
 }finally{
  consulting=false;$('cancelFleet').hidden=true;
  if(pendingWatch===world)setPendingWatch(null);
  watchBegan=performance.now()-subWatch*frameLength;
  render();
 }
}
function connectFleet(){
 $('askFleet').onclick=()=>consultFleet(true);
 $('cancelFleet').onclick=()=>{
  cancelOrders=true;$('cancelFleet').disabled=true;
  $('fleetStatus').textContent='Cancelling after this captain…';
 };
 document.addEventListener('localModelReady',()=>consultFleet(localInference.source.endsWith('GGUF')));
 document.addEventListener('localPolicy',()=>{delete state.orders;save();render()});
 if(localInference.ready)void consultFleet(localInference.source.endsWith('GGUF'));
}
