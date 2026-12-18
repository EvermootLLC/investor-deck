'use strict';
(()=>{
 const prompt='Cast your individual vote on the first option. Approve it or reject it in favor of the second. Examples: unfavorable, support 15% => reject. Favorable, support 76% => approve. Answer approve or reject.';
 const status=text=>$('councilStatus').textContent=text;
 let voting=false,cancel=false;
 function prepareBallot(a,i){
  const p=profiles[i];
  return motions.map((m,j)=>{
   const score=councilScore(i,j,p);
   // Express the existing signed preferences as a bounded rating, not a vote.
   const pct=Math.round(100/(1+Math.exp(-2*score)));
   const lean=pct>50?'favorable':pct<50?'unfavorable':'neutral';
   const motion=a.name+', '+a.role.name+'. Values: '+p.values.join(', ')+'. Motion: '+m.sides[0]+' vs '+m.sides[1]+'. Assessment of first option: '+lean+', support '+pct+'%.';
   return {brief:{actor:a.name,motion},fallback:score>=0?'approve':'reject'};
  });
 }
 function showBallots(){
  $('rollCall').hidden=$('releaseCouncil').hidden=!councilSession;
  $('councilVotes').replaceChildren();
  if(!councilSession){status('Council · Live policy votes');return}
  const {rows,time}=councilSession;
  const sources=rows.flatMap(row=>row.sources);
  const count=sources.filter(source=>source.startsWith('Local LLM')).length;
  status('Council at '+time+' · '+count+' local LLM votes · '+(sources.length-count)+' local policy');
  for(const row of rows){
   const entry=document.createElement('details');
   const heading=document.createElement('summary');
   heading.textContent=row.name;
   entry.append(heading);
   row.choices.forEach((choice,j)=>{
    const line=document.createElement('div');
    line.textContent=motions[j].issue+' · '+choice+' · '+row.sources[j];
    entry.append(line);
   });
   $('councilVotes').append(entry);
  }
 }
 function applySession(session){
  // Commit the entire roll call together. Routine ticks must not replace it.
  councilSession=null;
  const votes=motions.map((m,j)=>agents.map((a,i)=>session?m.sides.indexOf(session.rows[i].choices[j]):councilSide(i,j,profiles[i])));
  recordBallots(votes);
  councilSession=session;
  for(const [i,a] of agents.entries()){
   const acts=motions[a.focus].acts;
   if(acts.includes(a.goal)&&a.goal!==acts[ballots[a.focus][i]]){
    resolveReport(a,'Council position revised');
    a.goal=acts[ballots[a.focus][i]];
    addDecision(i,a.goal);
   }
  }
  const latest=history.at(-1);
  latest.council=ballots.map((row,j)=>projectCouncil(j,row).result);
  latest.pressure=pressure.slice();
  switchedVote=-1;
  if(activeMotion>=0)buildInspector(activeMotion);
  showBallots();refresh();drawTree(elapsed);checkpointEverhome();
 }
 $('releaseCouncil').onclick=()=>applySession(null);
 document.addEventListener('localPolicy',()=>{if(!voting&&councilSession)applySession(null)});
 $('cancelCouncil').onclick=()=>{
  cancel=true;$('cancelCouncil').disabled=true;status('Cancelling after this vote…');
 };
 $('callCouncil').onclick=async()=>{
  if(voting||localInference.busy||!localInference.ready)return;
  voting=true;cancel=false;
  $('cancelCouncil').hidden=false;$('cancelCouncil').disabled=false;
  $('releaseCouncil').disabled=true;
  const rows=[],agenda=agents.map(prepareBallot);
  try{
   for(const [i,a] of agents.entries()){
    const row={name:a.name,sources:[],choices:[]};
    for(const [j,m] of motions.entries()){
     status('Settler '+(i+1)+' of '+agents.length+' · '+a.name+' · '+m.issue+' ('+(j+1)+' of '+motions.length+')');
     const {brief,fallback}=agenda[i][j];
     const result=await localInference.decide(brief,['approve','reject'],{action:fallback},prompt,{});
     if(cancel||!localInference.ready)return;
     row.choices.push(m.sides[result.action==='approve'?0:1]);
     row.sources.push(result.source);
    }
    rows.push(row);
   }
   applySession({time:stamp(),rows});
  }finally{
   voting=false;$('cancelCouncil').hidden=true;$('releaseCouncil').disabled=false;
   if(rows.length!==agents.length){
    showBallots();status((cancel?'Council cancelled. ':'Council interrupted. ')+$('councilStatus').textContent);
   }
  }
 };
 showBallots();
})();
