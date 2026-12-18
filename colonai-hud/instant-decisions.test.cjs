const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const base=process.argv[2]||'http://localhost:8196/';
(async()=>{
 const browser=await chromium.launch({channel:'msedge'});
 try{
  for(const width of [360,1280]){
   const page=await browser.newPage({viewport:{width,height:840}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('dialog',d=>d.accept());
   await page.route('**/*',route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.origin!==new URL(base).origin||req.method()!=='GET'||/local-inference|wllama|\.gguf/i.test(u.pathname)){
     errors.push(u.pathname);return route.abort();
    }
    if(process.argv[2])return route.continue();
    const file=path.resolve(__dirname,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(__dirname+path.sep)||!fs.existsSync(file))return route.abort();
    return route.fulfill({path:file});
   });
   await page.goto(base);
   assert.deepEqual(await page.evaluate(()=>{
    const seq=agents.map(a=>a.seq);
    $('planAll').click();
    $('callCouncil').click();
    return [running,agents.filter((a,i)=>a.seq>seq[i]).length,councilSession.rows.flatMap(r=>r.choices).length];
   }),[true,24,120]);
   await page.click('#releaseCouncil');
   const start=await page.evaluate(()=>minute);
   await page.waitForFunction(t=>minute>t,start,{timeout:5000});
   await page.goto(base+'westeros/');
   assert(await page.evaluate(()=>{
    $('send').click();
    const day=state.day;
    $('step').click();
    return !state.paused&&!!state.lastBallot&&state.day===day+1&&!$('step').disabled;
   }));
   const day=await page.evaluate(()=>state.day);
   await page.waitForFunction(t=>state.day>t,day,{timeout:20000});
   await page.goto(base+'star-wars/');
   assert.deepEqual(await page.evaluate(()=>{
    $('askFleet').click();
    $('step').click();$('step').click();
    const d=state.charter.decision;
    return [state.paused,state.watch,$('fleetOrders').children.length,d.kes.source,d.eris.source];
   }),[false,3,11,'Simulation','Simulation']);
   await page.waitForFunction(()=>state.watch>3,null,{timeout:12000});
   await page.click('#restart');
   assert.equal(await page.evaluate(()=>state.watch),1);
   assert.deepEqual(errors,[]);
   console.log(width,'All three worlds passed synchronous decisions, clock advancement and network checks');
   await page.close();
  }
 }finally{await browser.close()}
})();
