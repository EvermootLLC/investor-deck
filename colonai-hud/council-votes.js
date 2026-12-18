'use strict';
// Read the simulation's live ballots. Keep expanded settlers open across ticks.
function renderBallots(){
 $('councilStatus').textContent='Live votes · '+agents.length+' settlers · '+stamp();
 if(!$('rollCall').open)return;
 const list=$('councilVotes');
 agents.forEach((agent,i)=>{
  let entry=list.children[i];
  if(!entry){
   entry=document.createElement('details');
   entry.append(document.createElement('summary'),...motions.map(()=>document.createElement('div')));
   list.append(entry);
  }
  const lines=[agent.name,...motions.map((m,j)=>m.issue+' · '+m.sides[ballots[j][i]])];
  lines.forEach((text,k)=>{
   if(entry.children[k].textContent!==text)entry.children[k].textContent=text;
  });
 });
}
$('rollCall').ontoggle=renderBallots;
