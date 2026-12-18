'use strict';
(()=>{
 const status=text=>$('councilStatus').textContent=text;
 function showBallots(){
  $('rollCall').hidden=$('releaseCouncil').hidden=!councilSession;
  $('councilVotes').replaceChildren();
  if(!councilSession){status('');return}
  const {rows,time}=councilSession;
  status('Council at '+time+' · '+rows.length+' settlers');
  for(const row of rows){
   const entry=document.createElement('details');
   const heading=document.createElement('summary');
   heading.textContent=row.name;
   entry.append(heading);
   row.choices.forEach((choice,j)=>{
    const line=document.createElement('div');
    line.textContent=motions[j].issue+' · '+choice;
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
 $('callCouncil').onclick=()=>{
  const rows=agents.map((a,i)=>({
   name:a.name,
   choices:motions.map((m,j)=>m.sides[councilSide(i,j,profiles[i])])
  }));
  applySession({time:stamp(),rows});
 };
 showBallots();
})();
