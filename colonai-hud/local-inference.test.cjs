const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8196/';
(async()=>{
const browser=await chromium.launchPersistentContext('',{channel:'msedge',viewport:{width:1280,height:820},reducedMotion:'reduce'});
try{
 const p=await browser.newPage();
 const errors=[];
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});
 p.on('request',r=>{if(r.method()==='POST'||r.url().includes('workers.dev'))errors.push(r.url().split('?')[0])});
 const txt=s=>p.innerText('#'+s),click=s=>p.click('#'+s),pick=(s,v)=>p.selectOption('#'+s,v);
 async function ready(){
  await p.waitForFunction(()=>!localInference.loading&&!localInference.busy);
  if(!await p.evaluate(()=>localInference.ready)){
   if(!process.env.OBSERVATORY_GGUF)throw Error('Set OBSERVATORY_GGUF to a trusted local GGUF file for model tests.');
   const input=await p.evaluateHandle(()=>document.createElement('input'));
   await input.evaluate(e=>e.type='file');
   await input.asElement().setInputFiles(process.env.OBSERVATORY_GGUF);
   await input.evaluate(e=>{
    const dataTransfer=new DataTransfer();
    dataTransfer.items.add(e.files[0]);
    document.dispatchEvent(new DragEvent('drop',{dataTransfer}));
   });
   await p.waitForFunction(()=>localInference.ready,null,{timeout:120000});
  }
 }
 await p.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin===new URL(base).origin)return route.continue();
  errors.push(url.hostname);
  return route.abort();
 });
 await p.goto(base);if((await txt('status'))!=='Paused')await click('pause');
 await ready();
 await p.evaluate(()=>{
  const decide=localInference.decide;
  window.homeCalls=[];
  localInference.decide=async(...args)=>{
   const result=await decide(...args);
   if(args[0].motion){
    homeCalls.push({name:args[0].actor,source:result.source,side:result.action==='approve'?0:1});
    if(homeCalls.length%20===0)console.log('Ballot progress',homeCalls.length);
   }
   return result;
  };
 });
 p.on('console',m=>{if(m.text().startsWith('Ballot'))console.log(m.text())});
 await click('callCouncil');
 await p.waitForFunction(()=>document.querySelector('#cancelCouncil').hidden,null,{timeout:1500000});
 const result=await p.evaluate(()=>({
  calls:homeCalls,rows:councilSession?.rows,ballots,
  recorded:councilSession?.rows.flatMap((row,i)=>row.choices.map((choice,j)=>({
   name:row.name,source:row.sources[j],side:motions[j].sides.indexOf(choice)
  }))),
  tallies:motions.map((m,j)=>document.getElementById('vote'+j).textContent)
 }));
 assert.equal(result.calls.length,120);
 assert.equal(new Set(result.calls.map(r=>r.name)).size,24);
 assert(result.calls.every(r=>r.source.startsWith('Local LLM')));
 assert.deepEqual(result.recorded,result.calls);
 for(const [j,row] of result.ballots.entries()){
  assert.deepEqual(row,result.calls.filter((_,k)=>k%5===j).map(r=>r.side));
  const n=row.filter(x=>x===0).length;
  assert.equal(result.tallies[j],n+':'+(24-n));
 }
 console.log('Everhome tallies',result.ballots.map(row=>row.filter(x=>x===0).length));
 assert(result.ballots.every(row=>new Set(row).size===2));
 await p.reload();await ready();
 assert.deepEqual(await p.evaluate(()=>councilSession.rows),result.rows);
 // Compare every real work response with the assignment that entered the simulation.
 await p.evaluate(()=>{
  const decide=localInference.decide;
  window.workCalls=[];
  localInference.decide=async(...args)=>{
   const result=await decide(...args);
   if(args[0].work)workCalls.push({name:args[0].actor,source:result.source,goal:result.action});
   return result;
  };
 });
 await click('planAll');
 await p.waitForFunction(()=>!assigning,null,{timeout:1500000});
 const round=await p.evaluate(()=>({calls:workCalls,applied:agents.map(a=>({name:a.name,source:a.workSource,goal:a.goal}))}));
 console.log('Work assignments',round.calls.length,round.calls.map(c=>c.goal).join(', '));
 assert.equal(new Set(round.calls.map(r=>r.name)).size,24);
 assert(round.calls.every(r=>r.source.startsWith('Local LLM')));
 assert.deepEqual(round.applied,round.calls);
 await click('workRoster');assert.equal(await p.locator('#workRows div').count(),24);
 await p.reload();await ready();
 assert.deepEqual(await p.evaluate(()=>agents.map(a=>({name:a.name,source:a.workSource,goal:a.goal}))),round.calls);
 for(const i of [0,3]){
 await pick('agent',String(i));await click('planWork');await ready();
 const out=await txt('modelResult');console.log(out);assert(out.includes(await p.evaluate(()=>agents[selected].goal)));
 }
 await click('speed');await click('speed');await click('pause');
 await p.waitForFunction(()=>assigning,null,{timeout:45000});await click('pause');await p.waitForFunction(()=>!assigning,null,{timeout:240000});await ready();console.log('auto',await txt('modelResult'));assert(await p.evaluate(()=>agents.some(a=>a.workSource==='Local LLM')));
 assert.deepEqual(await p.evaluate(()=>ballots),result.ballots);
 await pick('worldSelect','westeros');await p.waitForURL('**/westeros/');await click('pause');await ready();
 // Observe each real model response and compare it to the saved roll call.
 await p.evaluate(()=>{
  const decide=localInference.decide;
  // The visible event history rolls over after 20 entries.
  window.calls=[];
  window.rollCalls=[];
  const append=record;
  record=(text,realms,votes)=>{
   append(text,realms,votes);
   if(votes)rollCalls.push(votes);
  };
  localInference.decide=async(...args)=>{
   const result=await decide(...args);
   calls.push({person:args[0].actor,action:result.action,source:result.source});
   return result;
  };
 });
 async function finished(){
  await p.waitForFunction(()=>!resolving,null,{timeout:420000});
  console.log(await txt('clock'),await txt('modelResult'));
 }
 await pick('pick','3');await pick('partner','0');await pick('kind','2');await click('send');await finished();
 await pick('pick','0');await pick('partner','2');await pick('kind','0');await click('decree');await click('send');await finished();
 for(let i=0;i<5;i++){await click('step');await finished()}
 const {calls,ballots}=await p.evaluate(()=>({calls,ballots:rollCalls}));
 console.log(ballots.length,'court ballots,',calls.length,'model calls');
 assert(ballots.length>=2);
 for(const votes of ballots){
  assert(votes.length>=2&&new Set(votes.map(v=>v.person)).size===votes.length);
  assert(votes.every(v=>v.source.startsWith('Local LLM')&&v.reason));
 }
 assert.deepEqual(ballots.flat().map(v=>({person:v.person,action:v.approve?'approve':'reject',source:v.source})),calls);
 assert.deepEqual([...new Set(calls.map(c=>c.action))].sort(),['approve','reject']);
 const saved=await p.evaluate(()=>state.events.filter(e=>e.votes).reverse().map(e=>e.votes));
 assert(saved.length>0);
 assert.deepEqual(saved,ballots.slice(-saved.length));
 await p.reload();await ready();
 assert.deepEqual(await p.evaluate(()=>state.events.filter(e=>e.votes).reverse().map(e=>e.votes)),saved);
 await pick('worldSelect','star-wars');await p.waitForURL('**/star-wars/');await click('pause');
 const fleetReady=async()=>{
  await ready();
  await p.waitForFunction(()=>localInference.ready&&!pendingWatch&&!localInference.busy,null,{timeout:500000});
  const orders=await p.evaluate(()=>commandRoster.map((h,k)=>[h[3],currentOrder(k).action,currentOrder(k).source]));
  assert.equal(new Set(orders.map(o=>o[0])).size,11);
  assert(orders.every(o=>o[2].startsWith('Local LLM')));
  console.log(await txt('clock'),await txt('fleetStatus'));
  return orders;
 };
 await fleetReady();
 // Observe the actual responses on a fresh round and follow each selected duty.
 await p.evaluate(()=>{
  window.captainCalls=[];
  const decide=localInference.decide;
  localInference.decide=async(...args)=>{
   const result=await decide(...args);
   const {actor,command}=args[0];
   if(command){
    const k=commandRoster.findIndex(h=>h[3]===actor);
    const chosen=captainContext(k).briefing.actions[result.action==='approve'?0:1];
    captainCalls.push([actor,chosen,result.source]);
   }
   return result;
  };
 });
 await click('askFleet');
 const initialOrders=await fleetReady();
 assert.deepEqual(await p.evaluate(()=>captainCalls),initialOrders);
 console.log('Verified individual orders',initialOrders.map(r=>r.slice(0,2)));
 await click('fleetRecord summary');
 assert.equal(await p.locator('#fleetOrders button').count(),11);
 for(const [k,[captain,action]] of initialOrders.entries()){
  await pick('deckPicker',String(k));
  assert.equal(await txt('deckDecision'),action);
  assert((await txt('captain')).includes(captain));
  await click('deckRegistry');assert((await txt('registryBody')).includes(action));await click('closeRegistry');
 }
 for(let i=0;i<2;i++){await click('step');await fleetReady();console.log(await txt('decisionSources'))}
 assert(await p.evaluate(()=>['kes','eris'].every(k=>state.charter.decision[k].source==='Local LLM')));
 const finalOrders=await p.evaluate(()=>state.orders);
 assert(finalOrders.some(o=>o.watch===3));
 await p.reload();assert.deepEqual(await p.evaluate(()=>state.orders),finalOrders);await fleetReady();
 assert.deepEqual(await p.evaluate(()=>state.orders),finalOrders);
 await pick('world','../');await p.waitForURL(base);await ready();assert.deepEqual(await p.evaluate(()=>ballots),result.ballots);console.log('returned',await txt('status'));assert.deepEqual(errors,[]);
}finally{await browser.close()}
})();
