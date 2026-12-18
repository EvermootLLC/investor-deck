const localInference=(()=>{
 const el=id=>document.getElementById(id);
 const status=message=>el('modelStatus').textContent=message;
 const url='https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf';
 const preference='evermoot.bespin.qwen.v1';
 let engine=null,loading=false,name='',busy=false,download=null;
 function controls(){
  for(const id of ['loadModel','chooseModel'])el(id).hidden=!!engine||loading;
  el('stopModel').hidden=!engine&&!download;
  el('stopModel').textContent=download?'Cancel download':'Use local policy';
  el('restart').disabled=busy||loading;
  el('stopModel').disabled=busy;
  for(const id of ['mindStep','step','caseStep'])el(id).disabled=loading||busy;
 }
 function remember(on){
  try{if(on)localStorage.setItem(preference,'yes');else localStorage.removeItem(preference)}catch{}
 }
 async function stop(){
  if(download){download.abort();remember(false);return}
  const previous=engine;engine=null;remember(false);
  status('Local policy');controls();
  await previous?.exit().catch(()=>{});
 }
 async function load(file){
  if(loading||engine||busy)return;
  loading=true;controls();status('Starting local model…');
  let runtime;
  try{
   const {Wllama}=await import('./vendor/wllama/index.min.js');
   runtime=new Wllama({default:new URL('./vendor/wllama/wllama.wasm',document.baseURI).href});
   const config={n_threads:1,n_gpu_layers:0,n_ctx:1024,n_batch:128};
   if(file){
    if(file.size>2000000000)throw Error('Choose a model below 2 GB');
    await runtime.loadModel([file],config);
   }else{
    download=new AbortController();controls();
    await runtime.loadModelFromUrl(url,{...config,useCache:true,signal:download.signal,progressCallback:({loaded,total})=>{
     status(loaded===total?'Starting Qwen…':'Downloading Qwen · '+Math.floor(loaded/1e6)+' / 491 MB');
    }});
   }
   name=file?'GGUF':'Qwen 2.5 0.5B';
   engine=runtime;remember(!file);
   status('Local LLM · '+name);
  }catch(error){
   if(!download?.signal.aborted)console.error('Local model load failed',error);
   remember(false);status(download?.signal.aborted?'Local policy':'Load failed · Local policy');
   if(runtime)runtime.exit().catch(()=>{});
  }finally{download=null;loading=false;controls()}
 }
 el('loadModel').onclick=()=>load();
 el('chooseModel').onclick=()=>el('modelFile').click();
 el('modelFile').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)load(file)};
 el('stopModel').onclick=stop;
 try{if(localStorage.getItem(preference)==='yes')load()}catch{}
 async function decide(brief,actions,local){
  const fallback=issue=>({...local,source:'Local policy',issue});
  if(!engine)return fallback();
  if(busy)return fallback('Model busy');
  busy=true;controls();status(brief.actor+' is deciding…');
  // The model selects a permitted action and a relevant factor. Render its
  // evidence directly from the briefing so amounts and deadlines stay exact.
  const kes=brief.actor==='Kes';
  const evidence=kes?{
   warning:'The pilot reports beacon drift with trust '+brief.warningTrust+'/100.',
   timing:'There are '+brief.watchesLeft+' watches left before arrival.',
   clearance:'Cloud City reports a clear approach.'
  }:{
   schedule:'Arrival is expected at watch '+brief.eta+' for a watch '+brief.deadline+' deadline.',
   cost:'Local cover costs '+brief.cost+' of the remaining '+brief.balance+' credits.',
   forecast:'The charter has a '+brief.onTime+'% chance of meeting the slot.'
  };
  const factors=Object.keys(evidence);
  const context=kes
   ?'You pilot a cargo ship. Control reports clear but a pilot reports beacon drift. Weigh caution, duty, warning trust and time left.'
   :'You manage the receiving dock. Cover arrives next watch. Balance the deadline against the cost. onTime is a percentage.';
  let timer;
  try{
   const result=await Promise.race([engine.createChatCompletion({
    messages:[{role:'system',content:context+' Choose one action from '+JSON.stringify(actions)+' and the most important factor from '+JSON.stringify(factors)+'. Reply with JSON only.'},{role:'user',content:JSON.stringify(brief)}],
    temperature:0,max_tokens:36,response_format:{type:'json_schema',json_schema:{name:'decision',strict:true,schema:{
     type:'object',properties:{action:{type:'string',enum:actions},factor:{type:'string',enum:factors}},required:['action','factor'],additionalProperties:false
    }}}
   }),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),60000)})]);
   const {action,factor}=JSON.parse(result.choices[0].message.content);
   if(!actions.includes(action)||!factors.includes(factor))return fallback('Invalid local answer');
   return {action,reason:action+' · '+evidence[factor],source:'Local LLM · '+name};
  }catch(error){
   console.error('Local inference failed',error);
   if(error.message==='timeout')void stop();
   return fallback('Local inference failed');
  }finally{clearTimeout(timer);busy=false;controls();if(engine)status('Local LLM · '+name)}
 }
 return {get loading(){return loading},decide};
})();
const inferChoice=localInference.decide;
function charterTask(watch){
 const c=state.charter,f=state.flights.find(v=>v.id===c?.id);
 if(!c||!f||state.coverJob?.snapshot.id===c.id)return;
 const d=c.decision,balance=state.bespinCredits??12000;
 if(d?.kes&&!d.eris&&watch>=d.receive){
  const confirmation=d.kes.action==='request confirmation'?(d.kes.brief.warningTrust>=85||interference()===charter?'drift':'clear'):null;
  const eta=f.due+(confirmation==='drift'?1:0),odds=berthForecast(eta,c.deadline),cost=90+45*f.qty;
  const choice=buyerChoice(eta,c,watch,balance);
  const actions=['wait'];
  if(balance>=cost&&watch+1<=c.deadline&&watch+1<eta)actions.push('book cover');
  const brief={actor:'Eris',watch,eta,deadline:c.deadline,balance,cost,onTime:odds[0],message:d.kes.action};
  return {brief,actions,confirmation,local:{action:choice.book?'book cover':'wait',reason:choice.why}};
 }
 if(d||f.held||watch<=c.depart||f.due<watch||f.due-watch>2)return;
 const [caution,duty]=state.kesTraits??captainTraits[charter].slice(2);
 const warningAge=c.id%3,warningTrust=[89,76,42][warningAge],watchesLeft=f.due-watch;
 const brief={actor:'Kes',caution,duty,cargo:f.qty,warningAge,warningTrust,watchesLeft};
 const assess=captainAssessment(charter,f.qty,goods[charter],false,f,false);
 const action=assess.winner===1?'proceed':warningAge===1&&watchesLeft>0?'request confirmation':warningTrust>=70?'hold':'proceed';
 const reason=action==='hold'?'The recent pilot warning warrants a beacon check.':action==='proceed'?'The clearance and receiving deadline favor continuing.':'Control and the pilot disagree; there is time to ask for a second fix.';
 return {brief,actions:['proceed','hold','request confirmation'],local:{action,reason}};
}
function applyJudgment(task,result){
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
