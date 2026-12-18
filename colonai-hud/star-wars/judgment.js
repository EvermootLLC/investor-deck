function charterTask(watch){
 const c=state.charter,f=state.flights.find(v=>v.id===c?.id);
 if(!c||!f||state.coverJob?.snapshot.id===c.id)return;
 const d=c.decision,balance=state.bespinCredits??12000;
 if(d?.kes&&!d.eris&&watch>=d.receive){
  const confirmation=d.kes.action==='request confirmation'?(d.kes.brief.warningTrust>=85||interference()===charter?'drift':'clear'):null;
  const eta=f.due+(confirmation==='drift'?1:0),odds=berthForecast(eta,c.deadline),cost=90+45*f.qty;
  const choice=buyerChoice(eta,c,watch,balance);
  const brief={actor:'Eris',watch,eta,deadline:c.deadline,balance,cost,onTime:odds[0],message:d.kes.action};
  return {brief,confirmation,decision:{action:choice.book?'book cover':'wait',reason:choice.why}};
 }
 if(d||f.held||watch<=c.depart||f.due<watch||f.due-watch>2)return;
 const [caution,duty]=state.kesTraits??captainTraits[charter].slice(2);
 const warningAge=c.id%3,warningTrust=[89,76,42][warningAge],watchesLeft=f.due-watch;
 const brief={actor:'Kes',caution,duty,cargo:f.qty,warningAge,warningTrust,watchesLeft};
 const assess=captainAssessment(charter,f.qty,goods[charter],false,f,false);
 const action=assess.winner===1?'proceed':warningAge===1&&watchesLeft>0?'request confirmation':warningTrust>=70?'hold':'proceed';
 const reason=action==='hold'?'The recent pilot warning warrants a beacon check.':action==='proceed'?'The clearance and receiving deadline favor continuing.':'Control and the pilot disagree; there is time to ask for a second fix.';
 return {brief,decision:{action,reason}};
}
function applyJudgment(task){
 const result={...task.decision,source:'Simulation'};
 const c=state.charter,f=state.flights.find(v=>v.id===c.id),watch=state.watch;
 const b=task.brief,entry={...result,watch,brief:b};
 if(b.actor==='Kes'){
  const hold=result.action==='hold',eta=f.due;
  if(hold){f.beaconWatch=watch;c.due=++f.due;broadcast('BEACON CHECK',f)}
  const reason='Kes: '+result.reason;
  c.decision={kes:entry,watch,hold,originalETA:eta,budget:state.bespinCredits??12000,receive:watch+1,reason:reason+' · Transmission en route to Bespin.'};
  log(7,result.action,reason);
  return;
 }
 const d=c.decision;
 if(d.kes.action==='request confirmation'){
  // Bespin replies to Kes's request when the port receives his message.
  const drift=task.confirmation==='drift';
  d.confirmation=drift?'Bespin confirms beacon drift. Kes holds to realign.':'Bespin returns a verified fix. Kes continues on schedule.';
  if(drift){f.beaconWatch=watch;c.due=++f.due;broadcast('BEACON CHECK',f)}
  log(7,'Receive second fix',d.confirmation);
 }
 d.eris=entry;
 d.reason=(d.confirmation||'Kes: '+d.kes.reason)+' Eris: '+result.reason;
 log(10,result.action,result.reason);
 if(result.action==='book cover'){
  state.bespinCredits=b.balance-b.cost;
  state.coverJob={snapshot:{...c,due:d.originalETA},eta:f.due,odds:berthForecast(f.due,c.deadline),qty:f.qty,cost:b.cost,launchPhase:0,coverDue:watch+1};
 }
}
