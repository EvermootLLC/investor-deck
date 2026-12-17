import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';

const kes={actor:'Kes',caution:80,duty:70,cargo:3,warningAge:1,warningTrust:76,watchesLeft:2};
const eris={actor:'Eris',watch:3,deadline:4,eta:5,balance:12000,cost:225,onTime:74,message:'hold'};
const model='@cf/meta/llama-3.2-11b-vision-instruct';
async function run(data,answers,allowed=true){
 const req=new Request('https://example.org/decision',{method:'POST',headers:{Origin:'https://evermootllc.github.io'},body:JSON.stringify(data)});
 const calls=[];
 const res=await worker.fetch(req,{
  LIMIT:{limit:async()=>({success:allowed})},
  AI:{run:async(id,input)=>{
   calls.push({id,input});
   const answer=answers.shift();
   if(answer instanceof Error)throw answer;
   return {response:answer};
  }}
 });
 for(const {id,input} of calls){
  assert.equal(id,model);
  assert.match(input.messages[0].content,new RegExp(data.actor));
 }
 return {body:await res.json(),status:res.status,calls};
}
for(const [data,answer,action] of [
 [kes,'Request confirmation | Verify the conflicting reports.','request confirmation'],
 [kes,'Action: HOLD\nReason: Drift is possible.','hold'],
 [kes,'{"action":"proceed","reason":"Cloud City reports clear."}','proceed'],
 [eris,{action:'book cover',reason:'The late cargo puts the slot at risk.'},'book cover'],
 [eris,'WAIT | Save credits.','wait']
]){
 test(data.actor+' selects '+action,async()=>{
  const result=await run(data,[answer]);
  assert.equal(result.status,200);
  assert.equal(result.body.action,action);
  assert.equal(result.body.model,model);
  assert.equal(result.calls.length,1);
 });
}
test('malformed answer requests one fresh model decision',async()=>{
 const result=await run(kes,['not a decision','hold | Check drift.']);
 assert.equal(result.body.action,'hold');
 assert.equal(result.calls.length,2);
});
test('no invented model decision when inference fails validation',async()=>{
 for(const answer of ['hold','wait | Wrong actor','hold | '+ 'x'.repeat(241),'proceed | ok\nhold | no',null]){
  const r=await run(kes,[answer,answer]);
  assert.equal(r.status,502);assert.equal(r.calls.length,2);assert(!r.body.model);
 }
});
test('no cover booking without credits or time',async()=>{
 for(const fields of [{balance:0},{eta:4},{deadline:3}]){
  const r=await run({...eris,...fields},['book cover | Late shipment','wait | No usable cover.']);
  assert.equal(r.body.action,'wait');assert.equal(r.calls.length,2);
 }
});
test('reject invalid inputs and rate limited requests before inference',async()=>{
 for(const r of [await run({...eris,message:'invalid'},[]),await run(kes,[],false)]){
  assert([400,429].includes(r.status));assert.equal(r.calls.length,0);
 }
});
test('terms failure is explicit and never retried',async()=>{
 const r=await run(kes,[new Error('accept license')]);
 assert.equal(r.status,503);assert.equal(r.calls.length,1);
});
