const MODEL='@cf/meta/llama-3.2-11b-vision-instruct';
const origin='https://evermootllc.github.io';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const reply=(body,status=200)=>Response.json(body,{status,headers});
// Only an explicit model choice can carry model provenance.
function parseDecision(answer,actions){
 let candidate=answer;
 if(typeof answer==='string'){
  const text=answer.trim().replace(/^```(?:json|text)?\s*|\s*```$/gi,'').trim();
  if(text.startsWith('{')){
   try{candidate=JSON.parse(text)}catch{return null}
  }else{
   const match=text.match(/^(?:action:\s*)?([a-z ]+?)\s*(?:\||\r?\n|:| [-–—] )\s*(?:reason:\s*)?([^\r\n|]+)$/i);
   if(!match)return null;
   candidate={action:match[1],reason:match[2]};
  }
 }
 if(typeof candidate?.action!=='string'||typeof candidate.reason!=='string')return null;
 const action=candidate.action.trim().toLowerCase(),reason=candidate.reason.trim();
 if(!actions.includes(action)||!reason||reason.length>240)return null;
 return {action,reason,model:MODEL};
}
export default {
 async fetch(req,env){
  if(new URL(req.url).pathname!='/decision'||req.headers.get('Origin')!==origin)return reply({},403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return reply({},405);
  if(!Number.isInteger(Number(req.headers.get('Content-Length')))||Number(req.headers.get('Content-Length'))>2048)return reply({},413);
  const raw=await req.text();
  if(raw.length>2048)return reply({},413);
  let data;try{data=JSON.parse(raw)}catch{return reply({},400)}
  if(!data||!['Kes','Eris'].includes(data.actor))return reply({},400);
  const kes=data.actor==='Kes';
  const fields=kes?['caution','duty','cargo','warningAge','warningTrust','watchesLeft']:['eta','deadline','watch','balance','cost','onTime','message'];
  const briefing={};
  for(const key of fields){
   const value=data[key];
   if(key==='message'){
    if(!['hold','proceed','request confirmation'].includes(value))return reply({},400);
   }else if(!Number.isSafeInteger(value)||value<0||value>10000000)return reply({},400);
   briefing[key]=value;
  }
  const actions=kes?['proceed','hold','request confirmation']:['wait'];
  if(!kes&&briefing.balance>=briefing.cost&&briefing.watch+1<=briefing.deadline&&briefing.watch+1<briefing.eta)actions.push('book cover');
  if(!(await env.LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'unknown'})).success)return reply({},429);
  const context=kes?'Cloud City reports clear. A platform pilot reports beacon drift. Warning age is in watches and trust is out of 100. Balance caution, duty, and time to obtain a second fix.':'You just received Kes’s message. OnTime is the percent chance the charter meets the slot. Local cover arrives next watch. Protect the lifting crew while conserving credits.';
  const system='Decide as '+data.actor+'. '+context+
   ' Allowed actions: '+actions.join(', ')+'. Use one exact action label. Give one factual reason under 120 characters. No preamble or markdown.';
  // A second format gives the same model one repair attempt within the client deadline.
  const formats=[
   'Reply in one line: action | reason. Replace action with the exact allowed label and reason with your explanation.',
   'Return only a JSON object with two string fields named "action" and "reason".'
  ];
  const start=Date.now();
  for(const format of formats){
   if(Date.now()-start>6500)break;
   let output;
   try{
    output=await env.AI.run(MODEL,{
     messages:[{role:'system',content:system},{role:'user',content:JSON.stringify(briefing)+'\n'+format}],
     max_tokens:100,temperature:0
    });
   }catch(error){
    if(/license|licence|acceptable use|agree to|accept.*terms/i.test(String(error)))return reply({issue:'Model terms require acceptance'},503);
    console.error('Bespin inference failed',data.actor);
    return reply({issue:'Inference unavailable'},503);
   }
   const answer=output?.response;
   if(typeof answer==='string'&&/agree to|accept.*license|accept.*terms/i.test(answer))return reply({issue:'Model terms require acceptance'},503);
   const decision=parseDecision(answer,actions);
   if(decision)return reply(decision);
  }
  return reply({issue:'Invalid model response'},502);
 }
};
