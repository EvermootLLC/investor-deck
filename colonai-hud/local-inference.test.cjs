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
 await p.waitForFunction(()=>/Local LLM|failed/.test(document.querySelector('#modelStatus').innerText),null,{timeout:250000});
 assert.match(await txt('modelStatus'),/Local LLM/); console.log(p.url(),await txt('modelStatus'));
 }
 await p.goto(base);if((await txt('status'))!=='Paused')await click('pause');
 await click('loadModel');await ready();
 // All later worlds must run with cached weights and the site's own assets.
 await p.route('https://**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin===new URL(base).origin)return route.continue();
  console.log('Blocked external request',url.hostname);
  return route.abort();
 });
 for(const i of [0,3]){
 await pick('agent',String(i));await click('planWork');await ready();
 const out=await txt('modelResult');console.log(out);assert(out.includes('Local LLM')&&out.includes(await p.evaluate(()=>agents[selected].goal)));
 }
 await click('speed');await click('speed');await click('pause');
 await p.waitForFunction(()=>localInference.busy,null,{timeout:45000});await click('pause');await ready();console.log('auto',await txt('modelResult'));assert.match(await txt('modelResult'),/Local LLM/);
 await pick('worldSelect','westeros');await p.waitForURL('**/westeros/');await click('pause');await ready();
 // Replay fixed draws without changing the live simulation or its random source.
 const checks=await p.evaluate(()=>{
  const bench=positions(2,3,2);
  const vote=(list,priority,roll)=>castVotes(list,priority,()=>roll).map(v=>v.approve);
  const rolls=[.01,.99,.01];
  return [
   vote(bench,'values',.5),vote(positions(0,2,0),'relations',.5),
   castVotes(bench,null,()=>rolls.shift()).map(v=>v.approve),
   vote(bench,null,.34),vote(bench,'commitments',.34),
   castVotes(bench,null,()=>0).map(v=>v.chance)
  ];
 });
 assert.deepEqual(checks,[[false,false,false],[true,true,true],[true,false,true],[false,true,false],[false,false,false],[34,36,6]]);
 await pick('pick','0');await pick('partner','2');await pick('kind','0');await click('decree');await click('send');await ready();console.log(await txt('modelResult'),await txt('message'));assert.match(await txt('modelResult'),/Local LLM/);
 for(let i=0;i<5;i++){await click('step');await p.waitForFunction(()=>!resolving,null,{timeout:150000});console.log(await txt('clock'),await txt('modelResult'))}
 const votes=await p.evaluate(()=>state.events.filter(e=>e.text.includes('votes on')).map(e=>e.text));console.log(votes.length,"court ballots");assert(votes.length>=2&&votes.every(v=>v.includes('Local LLM')&&v.includes('weighted')));
 await pick('worldSelect','star-wars');await p.waitForURL('**/star-wars/');await click('pause');await ready();
 for(let i=0;i<2;i++){await click('step');await ready();console.log(await txt('decisionSources'))}
 assert.match(await txt('decisionSources'),/Kes · Local LLM \/ Eris · Local LLM/);
 await pick('world','../');await p.waitForURL(base);await ready();console.log('returned',await txt('status'));assert.deepEqual(errors,[]);
}finally{await browser.close()}
})();
