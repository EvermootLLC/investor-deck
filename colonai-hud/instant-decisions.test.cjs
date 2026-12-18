const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const base=process.argv[2]||'http://localhost:8196/';
(async()=>{
 const browser=await chromium.launch({channel:'msedge'});
 try{
  await Promise.all([360,1280].map(async width=>{
   const page=await browser.newPage({viewport:{width,height:840},reducedMotion:width===360?'reduce':'no-preference'});
   const errors=[];
   page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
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
   const start=await page.evaluate(()=>({minute,seq:agents.map(a=>a.seq)}));
   await page.waitForFunction(s=>minute>s.minute&&agents.every((a,i)=>a.seq>s.seq[i]),start,{timeout:150000,polling:500});
   assert(await page.evaluate(()=>running&&agents.length===24&&agents.every(a=>a.goal)&&
    ballots.length===5&&ballots.every(row=>row.length===24&&row.every(side=>side===0||side===1))));
   console.log(width,'Everhome 24 automatic reassignments and 120 votes');
   await page.goto(base+'star-wars/');
   const orders=await page.evaluate(()=>state.orders);
   assert.equal(new Set(orders.map(o=>o.captain)).size,11);
   await page.waitForFunction(()=>state.watch>=3,null,{timeout:25000});
   assert(await page.evaluate(()=>state.orders.every(o=>o.watch===state.watch&&o.action)&&
    $('fleetOrders').children.length===11&&['kes','eris'].every(k=>state.charter.decision[k].source==='Simulation')));
   console.log(width,'11 captains, Kes and Eris');
   await page.goto(base+'westeros/');
   await page.evaluate(()=>{window.votersSeen=new Set()});
   await page.waitForFunction(()=>{
    for(const event of state.events)for(const vote of event.votes||[])votersSeen.add(vote.person);
    return benches.flat().every(([person])=>votersSeen.has(person));
   },null,{timeout:110000,polling:500});
   console.log(width,'Westeros voters',await page.evaluate(()=>votersSeen.size));
   assert.deepEqual(errors,[]);
   await page.close();
  }));
 }finally{await browser.close()}
})();
