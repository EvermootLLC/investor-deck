const MODEL='@cf/meta/llama-3.2-11b-vision-instruct';
const origin='https://evermootllc.github.io';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const reply=(body,status=200)=>Response.json(body,{status,headers});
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
  const prompt='Decide as '+data.actor+'. '+context+' Choose exactly one of '+JSON.stringify(actions)+'. Return only JSON with two string fields: action and reason. In reason, explain your choice in one short factual sentence. Briefing: '+JSON.stringify(briefing);
  let output;
  try{
   output=await env.AI.run(MODEL,{prompt,max_tokens:160,temperature:.55});
  }catch(error){
   const message=String(error);
   if(/license|licence|acceptable use|agree to|accept.*terms/i.test(message))return reply({issue:'Model terms require acceptance'},503);
   console.error('Bespin inference failed',message.slice(0,400));
   return reply({issue:'Inference unavailable'},503);
  }
  const answer=output?.response;
  if(typeof answer==='string'&&/agree to|accept.*license|accept.*terms/i.test(answer))return reply({issue:'Model terms require acceptance'},503);
  let result;
  try{
   result=typeof answer==='string'?JSON.parse(answer.slice(answer.indexOf('{'),answer.lastIndexOf('}')+1)):answer;
  }catch{return reply({issue:'Invalid model response'},502)}
  if(!actions.includes(result?.action)||typeof result.reason!=='string'||!result.reason.trim()||result.reason.length>240)return reply({issue:'Invalid model response'},502);
  return reply({action:result.action,reason:result.reason.trim(),model:MODEL});
 }
};
