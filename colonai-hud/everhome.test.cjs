const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=process.argv[2]||pathToFileURL(__dirname+'/index.html').href;
(async()=>{
 const browser=await chromium.launch({channel:'msedge'});
 const errors=[];
 try{
 // Exercise live startup independently of the paused walkthrough.
 for(const missing of [false,true]){
  const page=await browser.newPage({reducedMotion:'no-preference'});
  page.on('pageerror',e=>errors.push(e.message));
  if(missing)await page.route('**/colonists.js*',route=>route.abort());
  await page.goto(url);
  await page.waitForFunction(()=>document.querySelector('#clock').textContent>'08:47',null,{timeout:6000});
  assert.equal(await page.innerText('#status'),'Simulation live');
  assert.equal(await page.isDisabled('#openProfile'),missing);
  console.log(missing?'Profile outage fallback passed':'Live startup passed');
  await page.close();
 }
 for(const width of [1264,820,390,360]){
  const p=await browser.newPage({viewport:{width,height:width===1264?712:844},reducedMotion:'reduce'});
  p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)});
  p.setDefaultTimeout(3500);
  const el=s=>p.locator(s),click=s=>el(s).click(),txt=s=>el(s).innerText();
  try{
   await p.goto(url);
   assert.equal(await txt('#status'),'Paused');
   assert.equal(await el('.lane').count(),4);
   assert.equal(await el('#events .record').count(),5);
   for(const id of ['map','branches','forecast','foodline','trend0']){
    assert(await el('#'+id).evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x>0)),id);
   }
   const layout=async()=>{
    const issues=await p.evaluate(()=>{
     const list=[...document.querySelectorAll('.board > *')].filter(e=>e.offsetWidth);
     const result=[];
     if(document.documentElement.scrollWidth>innerWidth)result.push('overflow');
     list.forEach((e,i)=>{
      const a=e.getBoundingClientRect();
      for(const f of list.slice(i+1)){
       const b=f.getBoundingClientRect();
       if(a.x<b.right&&b.x<a.right&&a.y<b.bottom&&b.y<a.bottom)result.push([e.className,f.className]);
      }
     });return result;
    });
    assert.deepEqual(issues,[]);
   };
   await layout();
   await p.screenshot({path:'everhome-'+width+'.jpg',fullPage:true});
   const pin=await p.evaluate(()=>({x:mapPins[0].x,y:mapPins[0].y}));
   await el('#map').click({position:pin});
   assert.match(await txt('#mapName'),/Mara Vale/);
   await click('#clearMap');
   await click('[data-report="0"]');
   console.log(width,await txt('#reportDetail'));
   assert.match(await txt('#reportDetail'),/Sol Alder → Nara Ash.*\n.*Reroute via the ridge/);
   assert.match(await txt('#mapName'),/Nara Ash/);
   if(width<621)await click('#sheetSize');
   await el('#mapProfile').press('Enter');
   assert.equal(await txt('#profileTitle'),'Nara Ash');
   assert.match(await txt('#profileLive'),/Council positions/);
   await p.keyboard.press('Escape');
   assert(await el('#mapProfile').evaluate(e=>e===document.activeElement));
   await p.reload();
   assert.match(await txt('#reportDetail'),/Nara Ash/);
   await click('#clearMap');
   await click('#openProfile');await click('#editIdentity');await click('#wealthTab');await click('#cancelIdentity');
   await click('#profileBack');assert.equal(await el('[data-person]').count(),24);
   await click('[data-person="1"]');assert.equal(await txt('#profileTitle'),'Orin Pike');await click('#profileClose');
   await click('#clearMap');
   for(let i=0;i<24;i++){
    await el('#agent').selectOption(String(i));
    await el('#openProfile').press('Enter');
    assert.equal(await txt('#profileTitle'),await txt('#agent option:checked'));
    assert(!/undefined|NaN/.test(await txt('#profileLive')));
    await p.keyboard.press('Escape');
    await click('#clearMap');
   }
   await click('#openRoster');await click('#profileClose');
   await el('#mapRoster').selectOption('3');assert.match(await txt('#mapName'),/Ivo Reed/);await click('#clearMap');
   await click('[data-lane="0"]');assert.match(await txt('#mapName'),/Mara Vale/);await click('#clearMap');
   for(let j=0;j<5;j++){
    const detail='#detail'+j;
    await click('[data-motion="'+j+'"]');
    await layout();
    for(const k of ['race','culture','faith','wealth']){
     const target='[data-census="'+k+'"]';
     await click(target);assert.equal(await el(target).getAttribute('aria-pressed'),'true');
     assert((await txt('#populationGroups h3')).toLowerCase().startsWith(k==='wealth'?'personal holdings':k));
     await click(detail+' [data-field="'+k+'"]');
    }
    await el(detail+' .switchVote').selectOption('1');
    await p.reload();
    assert.equal(await el(detail+' .switchVote').inputValue(),'1');
    assert(await el(detail+' .supportRows button').count());
    assert(await el(detail+' [data-field="wealth"][aria-pressed="true"]').count());
    assert.equal(await el('#events .record').count(),5);
    if(!j)await p.screenshot({path:'council-'+width+'.jpg',fullPage:true});
   }
   await click('[data-motion="4"]');await click('#economyGroup summary');await layout();
   await click('[data-event="0"]');assert.match(await txt('#eventStatus'),/Flooding/);
   await click('#speed');await click('#speed');await click('#pause');
   await p.waitForFunction(()=>document.querySelector('#clock').textContent>'08:53');
   await click('#pause');
   await p.reload();assert.equal(await txt('#status'),'Paused');
   assert.match(await txt('#eventStatus'),/Flooding/);
   assert.equal(await txt('#speed'),'4×');
   console.log(width,'passed',await txt('#clock'));
  }catch(e){console.error(width,e.message);errors.push(e.message);await p.screenshot({path:'failed-'+width+'.jpg',fullPage:true})}
  await p.close();
 }
 assert.equal(errors.length,0);
 }finally{await browser.close()}
})();
