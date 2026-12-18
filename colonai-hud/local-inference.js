const localInference=(()=>{
 const assets=new URL('./star-wars/vendor/wllama/',document.currentScript.src);
 const el=id=>document.getElementById(id);
 let engine=null,loading=false,busy=false;
 function controls(){
  for(const id of ['restart','mindStep','step','caseStep','planWork','planAll','callCouncil','askFleet']){
   const button=el(id);
   if(!button)continue;
   button.disabled=loading||busy;
   if(['planWork','planAll','callCouncil','askFleet'].includes(id))button.hidden=!engine;
  }
  document.body.classList.toggle('modelLoading',loading);
 }
 async function stop(){
  const previous=engine;engine=null;controls();
  document.dispatchEvent(new Event('localPolicy'));
  await previous?.exit().catch(()=>{});
 }
 const url='https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf';
 async function load(){
  if(loading||engine||busy)return;
  loading=true;controls();
  const status=document.createElement('output');
  status.className='localStartup';
  status.textContent='Starting local decisions…';
  document.body.append(status);
  let runtime,timer;
  try{
   const {Wllama}=await import(new URL('index.min.js',assets));
   runtime=new Wllama({default:new URL('wllama.wasm',assets).href});
   const config={n_threads:1,n_gpu_layers:0,n_ctx:1024,n_batch:128};
   const model=(await runtime.modelManager.getModels()).find(m=>m.url===url);
   if(model){
    await runtime.loadModel(model,config);
   }else{
    const download=new AbortController();
    const resetTimeout=()=>{
     clearTimeout(timer);
     timer=setTimeout(()=>download.abort(),60000);
    };
    resetTimeout();
    status.textContent='Preparing local decisions · 491 MB download';
    await runtime.loadModelFromUrl(url,{...config,useCache:true,signal:download.signal,progressCallback:({loaded,total})=>{
     resetTimeout();
     const message=loaded===total?'Starting local decisions…':'Preparing local decisions · '+Math.floor(loaded/1e6)+' / 491 MB';
     if(status.textContent!==message)status.textContent=message;
    }});
   }
   engine=runtime;
  }catch(error){
   console.warn('Local model unavailable',error);
   if(runtime)runtime.exit().catch(()=>{});
  }finally{clearTimeout(timer);status.remove();loading=false;controls()}
  if(engine)document.dispatchEvent(new Event('localModelReady'));
 }
 void load();
 async function decide(brief,actions,local,context,evidence){
  const factors=Object.keys(evidence);
  const fallback=issue=>({...local,source:'Simulation',issue});
  if(!engine)return fallback();
  if(busy)return fallback('Model busy');
  busy=true;controls();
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
    return actions.includes(action)?{action,source:'Local LLM'}:fallback('Invalid choice');
   }
   const {action,factor}=JSON.parse(result.choices[0].message.content);
   if(!actions.includes(action)||!factors.includes(factor))return fallback('Invalid local answer');
   return {action,reason:action+' · '+evidence[factor],source:'Local LLM'};
  }catch(error){
   console.error('Local inference failed',error);
   if(error.message==='timeout')void stop();
   return fallback('Local inference failed');
  }finally{clearTimeout(timer);busy=false;controls();}
 }
 return {get source(){return engine?'Local LLM':'Simulation'},get ready(){return !!engine},get busy(){return busy},get loading(){return loading},decide};
})();
