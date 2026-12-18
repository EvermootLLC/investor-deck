'use strict';
const everhomeSaveKey='evermoot.everhome.simulation.v1';
let leavingEverhome=false;
function saveEverhome(){
 // Track shared objects once: receipts, partners and enterprises are live references.
 const seen=new Map(),nodes=[];
 function encode(value){
  if(value===Infinity)return {infinite:true};
  if(!value||typeof value!=='object')return value;
  if(seen.has(value))return {ref:seen.get(value)};
  const id=nodes.length;
  seen.set(value,id);
  const node=Array.isArray(value)?[]:{};
  nodes.push(node);
  for(const [k,v] of Object.entries(value))node[k]=encode(v);
  return {ref:id};
 }
 const data={seed,minute,water,risk,bulletin,selected,running,speed,phase,cohesion,probs,priority,
  profiles,agents,stock,history,record,decisions,relays,ventures,treasury,transactions,lastMarketFlip,
  transactionId,pinnedFirewood,tradePartners,activeEvent,eventNumber,nextEvent,eventHistory,
  councilSession,ballots,pressure,lastRun,runNumber,routeShares,odds,previousDivision,activeMotion,censusField,
  selectedReport,mapFocus,nearbySettlers,elapsed,supportField,supportGroup,switchedVote};
 encode(data);
 localStorage.setItem(everhomeSaveKey,JSON.stringify(nodes));
}
function restoreEverhome(){
 const raw=localStorage.getItem(everhomeSaveKey);
 if(!raw)return;
 const nodes=JSON.parse(raw);
 for(const node of nodes){
  for(const [k,v] of Object.entries(node)){
   if(v&&typeof v==='object')node[k]=v.infinite?Infinity:nodes[v.ref];
  }
 }
 const data=nodes[0];
 const collections={profiles,agents,stock,history,record,decisions,relays,ventures,transactions,
  tradePartners,eventHistory,previousDivision};
 for(const key of Object.keys(collections)){
  if(!Array.isArray(data[key]))throw new Error('Invalid Everhome save');
 }
 for(const [key,list] of Object.entries(collections))list.splice(0,list.length,...data[key]);
 for(const v of ventures)v.site=buildings.find(b=>b.name===v.site.name);
 ({seed,minute,water,risk,bulletin,selected,running,speed,phase,cohesion,probs,priority,treasury,
  lastMarketFlip,transactionId,pinnedFirewood,activeEvent,eventNumber,nextEvent,councilSession=null,ballots,pressure,
  lastRun,runNumber,routeShares,odds,activeMotion,censusField,selectedReport=null,mapFocus,nearbySettlers,elapsed,
  supportField,supportGroup,switchedVote}=data);
}
function checkpointEverhome(){
 if(!leavingEverhome){try{saveEverhome()}catch(error){console.warn('Everhome save unavailable',error)}}
}
window.addEventListener('pagehide',checkpointEverhome);
document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpointEverhome()});
