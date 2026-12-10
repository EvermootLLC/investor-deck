const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const init=require('../vendor/sql-wasm.js');
(async()=>{
 const {loadWorld,rows}=await import('../project.mjs'),{cartography}=await import('../cartography.mjs');
 const SQL=await init({locateFile:n=>path.join(__dirname,'../vendor',n)});
 const db=new SQL.Database(fs.readFileSync(path.join(__dirname,'../westeros.sqlite')));
 assert.deepEqual(rows(db,'PRAGMA foreign_key_check'),[]);assert.equal(rows(db,'PRAGMA integrity_check')[0].integrity_check,'ok');
 const world=loadWorld(db),project=(h,o='')=>world.project('succession',h,o);
 const value=(v,id,p)=>{const f=v.facts.filter(f=>f.subject===id&&f.predicate===p);assert.ok(f.length<=1,id+p);return f[0]?.object??f[0]?.value};
 const ned='person.eddard_stark',robb='person.robb_stark',jon='person.jon_snow',dany='person.daenerys_targaryen',sansa='person.sansa_stark',head='title.lord_of_winterfell',ward='office.warden_of_the_north',lot='resource.winterfell_grain';
 for(let h=0;h<=16;h++){
  const v=project(h),expected=h<2?ned:robb;
  for(const f of v.facts){assert.ok(world.entities.has(f.subject));if(f.object)assert.ok(world.entities.has(f.object))}
  for(const e of v.events){if(e.cause)assert.ok(v.events.find(x=>x.id===e.cause&&x.hour<=e.hour))}
  assert.equal(value(v,ned,'life_status'),h<2?'living':'deceased');
  assert.equal(value(v,'house.stark','led_by'),expected);assert.equal(value(v,head,'held_by'),expected);
  assert.equal(value(v,ward,'held_by'),h<2?ned:undefined);assert.equal(value(v,'office.hand_of_the_king','held_by'),'person.jon_arryn');
  assert.equal(value(v,'institution.winterfell_household','administrative_authority'),expected);
  assert.equal(value(v,lot,'legal_owner'),'institution.winterfell_household');assert.equal(value(v,lot,'physical_custodian'),'role.winterfell_steward');assert.equal(value(v,lot,'quantity_sacks'),h<10?'40':'38');
  assert.equal(value(v,'place.winterfell','under_control_of'),'institution.winterfell_garrison');
  assert.equal(value(v,'person.bran_stark','succession_rank'),h<2?'2':'1');
  assert.equal(cartography(world,v).labels['place.winterfell'],h<2?'Eddard':'Robb');
  assert.equal(project(h,sansa).evidence.at(-1).claim,h<2?'living':'deceased');
  assert.equal(project(h,robb).evidence.at(-1).claim,h<7?'living':'deceased');
  assert.equal(project(h,jon).evidence.at(-1).claim,h<14?'living':'deceased');
  assert.equal(project(h,dany).evidence.length,0);
  for(const o of [robb,sansa,jon,dany]){
   const p=project(h,o);assert.deepEqual(p.facts,[]);assert.deepEqual(p.events,[]);assert.deepEqual(p.changes,[]);
   assert.ok(p.evidence.every(m=>m.observer===o&&m.learnedHour<=h));assert.deepEqual(cartography(world,p).labels,{});
   assert.ok(p.reports.every(r=>r.sender===o||r.recipient===o&&r.status==='Delivered'));
  }
 }
 assert.equal(project(3).reports[0].status,'In transit');assert.equal(project(6).reports[0].status,'Delivered');
 assert.equal(project(8).reports.find(r=>r.id==='report.north_raven').status,'In transit');
 const final=JSON.stringify(project(16));project(0);project(3,jon);assert.equal(JSON.stringify(project(16)),final);
 const baseline=world.project('opening',0);assert.equal(value(baseline,head,'held_by'),ned);assert.equal(value(baseline,ned,'resides_at'),'place.winterfell');
 assert.equal(JSON.stringify(loadWorld(db).project('succession',16)),final);
 console.log('PASS · every hour 0–16, 4 perspectives, 2 configurations, referential integrity, causal order, succession, custody, control, report delivery, map authority, historical replay and deterministic reconstruction.');
})().catch(e=>{console.error(e);process.exitCode=1});
