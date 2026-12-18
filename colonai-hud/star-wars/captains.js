'use strict';
const commandRoster=[...fleet,localHull];

// Use one manifest for the flight deck, decision graph and registry.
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
 return {k,local,h,flight,docked,qty,eta,item,briefing};
}
function decideOrder(k){
 const context=captainContext(k);
 const b=context.briefing;
 return {captain:context.h[3],action:b.action,watch:state.watch,source:'Simulation',reason:b.condition+' '+b.action+' has '+b.p+'% estimated task success.'};
}
function updateOrders(){
 state.orders=commandRoster.map((_,k)=>decideOrder(k));
}
function currentOrder(k){
 return state.orders[k];
}
function renderOrders(){
 $('fleetStatus').textContent=state.orders.length+' captains · Orders for watch '+state.watch;
 $('fleetOrders').replaceChildren(...commandRoster.map((h,k)=>{
  const order=currentOrder(k),button=document.createElement('button'),note=document.createElement('span');
  button.textContent=h[3]+' · '+h[0];
  note.textContent='W'+order.watch+' · '+order.action;
  button.append(note);button.onclick=()=>{selectMapShip(k);$('captain').scrollIntoView({block:'center'})};
  return button;
 }));
}
