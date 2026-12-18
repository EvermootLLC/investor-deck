const localInference=(()=>{
 const assets=new URL('./star-wars/vendor/wllama/',document.currentScript.src);
 const el=id=>document.getElementById(id);
 const status=message=>el('modelStatus').textContent=message;
 const url='https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf';
 const preference='evermoot.bespin.qwen.v1';
 let engine=null,loading=false,name='',busy=false,download=null;
 function controls(){
  for(const id of ['loadModel','chooseModel'])el(id).hidden=!!engine||loading;
  el('stopModel').hidden=!engine&&!download;
  el('stopModel').textContent=download?'Cancel download':'Use local policy';

  el('stopModel').disabled=busy;
  for(const id of ['restart','mindStep','step','caseStep','planWork','planAll'])if(el(id))el(id).disabled=loading||busy;
  for(const id of ['planWork','planAll'])if(el(id))el(id).hidden=!engine;
  if(el('callCouncil')){
   el('callCouncil').hidden=!engine;
   el('callCouncil').disabled=busy;
  }
  if(el('askFleet')){
   el('askFleet').hidden=!engine;
   el('askFleet').disabled=loading||busy;
  }
  document.body.classList.toggle('modelLoading',loading);
 }
 function remember(on){
  try{if(on)localStorage.setItem(preference,'yes');else localStorage.removeItem(preference)}catch{}
 }
 async function stop(){
  if(download){download.abort();remember(false);return}
  const previous=engine;engine=null;remember(false);
  status('Local policy');controls();document.dispatchEvent(new Event('localPolicy'));
  await previous?.exit().catch(()=>{});
 }
 async function load(file){
  if(loading||engine||busy)return;
  loading=true;controls();status('Starting local model…');
  let runtime;
  try{
   const {Wllama}=await import(new URL('index.min.js',assets));
   runtime=new Wllama({default:new URL('wllama.wasm',assets).href});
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
  if(engine)document.dispatchEvent(new Event("localModelReady"));
 }
 el('loadModel').onclick=()=>load();
 el('chooseModel').onclick=()=>el('modelFile').click();
 el('modelFile').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)load(file)};
 el('stopModel').onclick=stop;
 try{if(localStorage.getItem(preference)==='yes')load()}catch{}
 async function decide(brief,actions,local,context,evidence){
  const factors=Object.keys(evidence);
  const fallback=issue=>({...local,source:'Local policy',issue});
  if(!engine)return fallback();
  if(busy)return fallback('Model busy');
  busy=true;controls();status(brief.actor+' is deciding…');
  let timer;
  try{
   // Work, orders and votes only require one constrained answer. The allowed work
   // labels come from the simulation's task list.
   const short=brief.motion||brief.work||brief.command;
   const params=short?{
    grammar:'root ::= '+actions.map(a=>JSON.stringify(a)).join(' | '),max_tokens:brief.motion?5:18,cache_prompt:true,temperature:0,
    messages:[{role:'system',content:context},{role:'user',content:short}]
   }:{
    messages:[{role:'system',content:context+' Choose one action from '+JSON.stringify(actions)+' and the most important factor from '+JSON.stringify(factors)+'. Reply with JSON only.'},{role:'user',content:JSON.stringify(brief)}],
    temperature:0,max_tokens:36,response_format:{type:'json_schema',json_schema:{name:'decision',strict:true,schema:{
     type:'object',properties:{action:{type:'string',enum:actions},factor:{type:'string',enum:factors}},required:['action','factor'],additionalProperties:false
    }}}
   };
   const result=await Promise.race([engine.createChatCompletion(params),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),60000)})]);
   if(short){
    const action=result.choices[0].message.content.trim();
    return actions.includes(action)?{action,source:'Local LLM · '+name}:fallback('Invalid choice');
   }
   const {action,factor}=JSON.parse(result.choices[0].message.content);
   if(!actions.includes(action)||!factors.includes(factor))return fallback('Invalid local answer');
   return {action,reason:action+' · '+evidence[factor],source:'Local LLM · '+name};
  }catch(error){
   console.error('Local inference failed',error);
   if(error.message==='timeout')void stop();
   return fallback('Local inference failed');
  }finally{clearTimeout(timer);busy=false;controls();if(engine)status('Local LLM · '+name)}
 }
 return {get source(){return engine?'Local LLM · '+name:'Local policy'},get ready(){return !!engine},get busy(){return busy},get loading(){return loading},decide};
})();
