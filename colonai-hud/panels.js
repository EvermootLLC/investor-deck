'use strict';
const disputeTones=['#d5b26c','#b8c9a3','#c5a6c0','#92bfca','#e0a06f'];
const followed=[0,2,3,4];
function buildPanels(){
 const switcher=$('censusSwitch');
 switcher.innerHTML=censusFields.map(([label,key])=>'<button data-census="'+key+'" aria-pressed="'+(key===censusField)+'">'+label+'</button>').join('');
 switcher.onclick=e=>{
  const button=e.target.closest('[data-census]');if(!button)return;
  censusField=button.dataset.census;
  for(const child of switcher.children)child.setAttribute('aria-pressed',String(child===button));
  renderCensus();
 };
 $('motions').innerHTML=motions.map((m,j)=>'<div class="motion"><button class="motionButton" data-motion="'+j+'" aria-expanded="false" aria-controls="detail'+j+'"><span class="motionTitle"><strong>'+m.name+'</strong><small>'+m.issue+'</small></span><canvas id="trend'+j+'" aria-label="Division over the last hour"></canvas><span class="vote" id="vote'+j+'"></span></button><div hidden class="detail" id="detail'+j+'"></div></div>').join('');
 if(activeMotion>=0)buildInspector(activeMotion);
 $('decisions').innerHTML=followed.map((i,l)=>'<button class="lane" data-lane="'+l+'"><span><strong></strong><time></time></span><small></small><i><em></em></i></button>').join('');
 $('motions').addEventListener('click',e=>{const btn=e.target.closest('[data-motion]');if(!btn)return;const j=Number(btn.dataset.motion);selectMotion(j);});
 $('decisions').addEventListener('click',e=>{const button=e.target.closest('[data-lane]');if(!button)return;selectSettler(followed[Number(button.dataset.lane)]);});
}
function renderLanes(){
 document.querySelectorAll('.lane').forEach((el,l)=>{
  const i=followed[l],a=agents[i];el.classList.toggle('tracked',selected===i);el.querySelector('strong').textContent=a.name;el.querySelector('time').textContent=stamp(a.lastDecision);el.querySelector('small').textContent=a.goal;
  const fraction=1-Math.min(1,Math.hypot(a.dx-a.x,a.dy-a.y)/(a.legDistance||.3));el.querySelector('em').style.width=Math.round(100*fraction)+'%';
 });
}
function renderCouncil(){
 motions.forEach((m,j)=>{
  const votes=ballots[j],left=votes.filter(v=>v===0).length,detail=$('detail'+j);
  $('vote'+j).innerHTML=left+'<i>:</i>'+(24-left);
  const open=activeMotion===j;detail.hidden=!open;detail.previousElementSibling.setAttribute('aria-expanded',String(open));
  if(open)renderInspector(j);
 });
}
let supportField='race', supportGroup='', switchedVote=-1;
function selectMotion(j){
 mapFocus=false;$('mapRoster').value='';nearbySettlers=[];renderMapCard();
 activeMotion=activeMotion===j?-1:j;
 supportField='race';supportGroup='';switchedVote=-1;
 if(activeMotion>=0)buildInspector(j);
 renderCouncil();renderProjection();paintPlots();drawTree(elapsed);
}
function buildInspector(j){
 const detail=$('detail'+j),m=motions[j];
 detail.innerHTML='<div class="stanceKeys"><b>A · '+m.sides[0]+'</b><b>B · '+m.sides[1]+'</b></div>'+
 '<div class="groupSwitch" role="group" aria-label="Group support by">'+censusFields.map(([label,key])=>'<button data-field="'+key+'">'+label+'</button>').join('')+'</div>'+
 '<div class="supportHeading"><span>Within group</span><span>A votes / %</span><span>B votes / %</span></div><div class="supportRows"></div>'+
 '<div class="namesHeading"><strong>Settler positions</strong><button class="allGroups" hidden>Show all settlers</button></div><div class="disagree"></div><div class="lists"></div>'+
 '<div class="impactHeading"><strong>POE · Next council</strong><label>Test one vote <select class="switchVote"><option value="-1">Live ballots</option>'+agents.map((a,i)=>'<option value="'+i+'">'+a.name+'</option>').join('')+'</select></label></div>'+
 '<p class="voteContext"></p><div class="impactRows"></div><p class="mechanism"></p>';
 detail.querySelectorAll('[data-field]').forEach(btn=>btn.onclick=()=>{
  supportField=btn.dataset.field;supportGroup='';renderInspector(j);
 });
 detail.querySelector('.supportRows').onclick=e=>{
  const b=e.target.closest('[data-group]');if(!b)return;
  supportGroup=supportGroup===b.dataset.group?'':b.dataset.group;renderInspector(j);
 };
 detail.querySelector('.allGroups').onclick=()=>{supportGroup='';renderInspector(j);};
 detail.querySelector('.switchVote').value=String(switchedVote);
 detail.querySelector('.switchVote').onchange=e=>{
  switchedVote=Number(e.target.value);renderInspector(j);renderProjection();drawTree(elapsed);
 };
}
function contentionBallots(j){
 const votes=ballots[j].slice();
 if(switchedVote>=0)votes[switchedVote]=1-votes[switchedVote];
 return votes;
}
function renderInspector(j){
 const detail=$('detail'+j),m=motions[j],votes=ballots[j],groups=new Map();
 agents.forEach((a,i)=>{
  const name=censusGroup(a,supportField);
  if(!groups.has(name))groups.set(name,[0,0]);
  groups.get(name)[votes[i]]++;
 });
 detail.querySelectorAll('[data-field]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.field===supportField)));
 const rows=detail.querySelector('.supportRows');
 for(const button of [...rows.children]){
  if(!groups.has(button.dataset.group))button.remove();
 }
 const entries=[...groups].sort((a,b)=>(b[1][0]+b[1][1])-(a[1][0]+a[1][1]) || a[0].localeCompare(b[0]));
 for(const [name,counts] of entries){
  let btn=[...rows.children].find(b=>b.dataset.group===name);
  if(!btn){btn=document.createElement('button');btn.dataset.group=name;rows.append(btn);}
  const total=counts[0]+counts[1],pct=Math.round(100*counts[0]/total);
  btn.innerHTML='<strong>'+name+'</strong><span>'+counts[0]+' / '+pct+'%</span><span>'+counts[1]+' / '+(100-pct)+'%</span>';
  btn.style.setProperty('--split',pct+'%');btn.setAttribute('aria-pressed',String(supportGroup===name));
 }
 const member=(i)=>!supportGroup || censusGroup(agents[i],supportField)===supportGroup;
 const bySide=[0,1].map(side=>agents.filter((_,i)=>member(i)&&votes[i]===side));
 detail.querySelector('.namesHeading strong').textContent=supportGroup||'All settlers';
 detail.querySelector('.allGroups').hidden=!supportGroup;
 detail.querySelector('.lists').innerHTML=bySide.map((camp,k)=>'<div><strong>'+('AB'[k])+' · '+camp.length+'</strong><span>'+(camp.map(a=>a.name).join(', ')||'No supporters')+'</span></div>').join('');
 const pair=edges.find(([a,b])=>member(a)&&member(b)&&votes[a]!==votes[b]);
 detail.querySelector('.disagree').textContent=pair?agents[pair[0]].name+' and '+agents[pair[1]].name+' vote on opposite sides despite their '+(pair[2]?'kinship':'work tie')+'.':bySide.every(c=>c.length)?'Both sides have supporters in this group.':'This group is unanimous.';
 const live=projectCouncil(j,votes),prev=previousDivision[j],preview=switchedVote>=0;
 const prediction=preview?projectCouncil(j,contentionBallots(j)):live;
 const reference=preview?live:prev?.projection;
 const msg=preview?'Preview: '+agents[switchedVote].name+' switches from '+m.sides[votes[switchedVote]]+' to '+m.sides[1-votes[switchedVote]]+'. Changes below compare with the live vote.':
  prev?'At '+prev.time+', '+prev.changed.map(i=>agents[i].name).join(', ')+' changed sides. Changes below compare with the vote before that shift.':'Waiting for the first vote change.';
 detail.querySelector('.voteContext').textContent=msg;
 detail.querySelector('.impactRows').innerHTML=councilScenarios[j].effects.map((effect,i)=>{
  const delta=reference?prediction.result[i]-reference.result[i]:null;
  return '<div><span>'+effect+'</span><b>'+prediction.result[i]+'%</b><small>'+(delta===null?'':(delta>0?'+':'')+delta+' pp')+'</small></div>';
 }).join('');
 detail.querySelector('.mechanism').textContent='Colony-wide vote '+prediction.countA+' to '+(votes.length-prediction.countA)+'. '+prediction.opposed+' of '+edges.length+' social ties cross sides. A closer vote and more disagreement raise the chance of deferral ('+prediction.paths[2]+'%).';
}
function drawTree(t){
 const s=surface($('branches'));if(!s)return;const {ctx:c,w,h}=s;
 const trace=mapFocus?selectedDecision():null;
 if(trace?.goals){drawWorkTree(c,w,h,trace,t);return;}
 const highlight=trace?.side??trace?.route;
 const narrow=w<285, tone=['#d8b36f','#8bc8b8','#cc9276'],ys=[.20,.50,.80].map(y=>h*y);
 const root=[8,h/2],colA=Math.round(w*.18),end=w-(narrow?62:88),mid=colA+(narrow?41:66);
 function curve(x1,y1,x2,y2,p,color,hot,offset){
  const m=(x2+x1)/2;
  if(trace)color=hot?'#f8d07e':'#686b60';
  c.beginPath();c.moveTo(x1,y1);c.bezierCurveTo(m,y1,m,y2,x2,y2);
  c.strokeStyle=color+(hot?'ea':p>20?'96':'4d');c.lineWidth=trace?(hot?2.7:.65):.55+p*.027+(hot?.6:0);c.stroke();
  if((trace?hot:p>6)){const u=(t*(.28+p*.003)+offset)%1,v=1-u;dot(c,x1*v**3+3*m*v*v*u+3*m*v*u*u+x2*u**3,y1*(v**3+3*v*v*u)+y2*(3*v*u*u+u**3),hot?2.2:1.4,color);}
 }
 const j=trace?.motion??activeMotion, council=j>=0;
 const pathNames=council?['Pass A','Pass B','Defer']:routes;
 const endNames=council?councilScenarios[j].labels:outcomes;
 const projection=council?projectCouncil(j,contentionBallots(j)):null;
 const shares=council?projection.paths:routeShares;
 const conditional=council?councilScenarios[j].odds:odds;
 const predictions=trace?conditional[highlight]:council?projection.result:probs;
 const hot=!council&&lastRun&&minute-lastRun.minute<3;
 c.fillStyle='#778070';c.font=(narrow?'9':'11')+'px monospace';
 pathNames.forEach((route,i)=>{
  curve(...root,colA,ys[i],shares[i],tone[i],trace?i===highlight:hot&&lastRun.route===i,i*.21);
  conditional[i].forEach((p,j)=>{if(p>0)curve(mid,ys[i],end,ys[j],p,tone[j],trace?i===highlight:hot&&lastRun.route===i&&lastRun.outcome===j,i*.17+j*.23);});
 });
 pathNames.forEach((route,i)=>{dot(c,colA,ys[i],2.3,tone[i]);c.fillStyle='#ede2cb';c.font=(narrow?'10':'12')+'px monospace';c.fillText(route,colA+4,ys[i]+3);c.font='9px monospace';c.fillStyle='#a9a293';c.fillText(shares[i]+'%',colA+4,ys[i]+13);});
 endNames.forEach((o,j)=>{dot(c,end,ys[j],2.6,tone[j]);c.fillStyle=tone[j];c.font=(narrow?'10':'12')+'px monospace';c.fillText(o,end+5,ys[j]+2);c.fillStyle='#e8e3d6';c.font='bold '+(narrow?'10':'12')+'px monospace';c.fillText(predictions[j]+'%',end+5,ys[j]+14);});
 dot(c,...root,3,'#e1c189');
}
const censusFields = [['Race', 'race'], ['Culture', 'culture'], ['Faith', 'faith'], ['Wealth', 'wealth']];
function censusGroup(a,key){
 if(key==='wealth')return a.wealth<8?'0–7 coins':a.wealth<16?'8–15 coins':'16+ coins';
 return a[key] || 'Unrecorded';
}
let censusField='race';
let previousCensus = '';

function renderCensus(){
 const groups = censusFields.filter(([,key])=>key===censusField).map(([title, field])=>{
  const counts = new Map();
  for(const settler of agents){
   const name = censusGroup(settler,field);
   counts.set(name, (counts.get(name) || 0) + 1);
  }
  const ranked = [...counts].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0]));
  return [title, ranked];
 });
 const snapshot = JSON.stringify([groups,censusField==='wealth'?agents.reduce((sum,a)=>sum+a.wealth,0):0]);
 if(snapshot === previousCensus)return;
 previousCensus = snapshot;
 $('censusTotal').textContent = agents.length+' settlers · count / share';
 const fragment = document.createDocumentFragment();
 for(const [title, ranked] of groups){
  const section = document.createElement('section');
  section.className = 'censusGroup';
  const heading = document.createElement('h3');
  heading.textContent = title==='Wealth'?'Personal holdings · '+agents.reduce((sum,a)=>sum+a.wealth,0)+' coins':title;
  const list = document.createElement('dl');
  for(const [name, count] of ranked){
   const share = 100 * count / agents.length;
   const item = document.createElement('div');
   const term = document.createElement('dt');
   const value = document.createElement('dd');
   const percent = document.createElement('strong');
   term.textContent = name;
   value.append(count+' / ');
   percent.textContent = Number(share.toFixed(1))+'%';
   value.append(percent);
   item.style.setProperty('--share', share+'%');
   item.append(term,value);
   list.append(item);
  }
  section.append(heading,list);
  fragment.append(section);
 }
 $('populationGroups').replaceChildren(fragment);
}

function updateExtra(){
 renderCensus();
 $('avgMood').textContent=Math.round(agents.reduce((s,a)=>s+a.morale,0)/24);
 $('tickStock').textContent=stock[0];
 renderProjection();
 renderCouncil();renderLanes();
}
function renderProjection(){
 const trace=mapFocus?selectedDecision():null;
 const foot=document.querySelector('.projectionFoot');
 foot.hidden=Boolean(trace);
 if(trace){
  const a=agents[selected];
  $('treeSubject').textContent=a.name;
  $('runId').textContent=trace.goals?'On arrival':'Selected path';
  const help=trace.goals?'Gold shows the chosen task and its effect if completed at current stock levels.':
   trace.motion!==undefined?'Gold shows the side this settler advocates. Percentages assume that side passes.':'Gold shows the ridge route. Percentages assume the cargo travels by ridge.';
  $('resolution').textContent=help;
  const downstream=trace.motion!==undefined?councilScenarios[trace.motion].effects.map((effect,i)=>effect+' '+councilScenarios[trace.motion].odds[trace.side][i]+'%').join(', '):trace.summary;
  $('branches').setAttribute('aria-label',a.name+' · '+a.goal+'. '+downstream);
  return;
 }
 const j=activeMotion;
 if(j>=0){
  const forecast=projectCouncil(j,contentionBallots(j));
  $('treeSubject').textContent=motions[j].issue;
  $('runId').textContent=switchedVote>=0?'Preview':'Live vote';
  $('resolution').textContent='A · '+motions[j].sides[0]+' | B · '+motions[j].sides[1];
  $('branches').setAttribute('aria-label',councilScenarios[j].effects.map((effect,i)=>effect+' '+forecast.result[i]+'%').join(', '));
  document.querySelector('.projectionFoot span').textContent='Live vote history';
  return;
 }
 $('treeSubject').textContent='Grain dispatch';
 document.querySelector('.projectionFoot span').textContent='Outcome history';
 $('runId').textContent='#'+String(runNumber+1).padStart(3,'0');
 if(lastRun)$('resolution').innerHTML='<time>'+lastRun.time+'</time> '+routes[lastRun.route]+' · '+outcomes[lastRun.outcome]+' <small>RESOLVED</small>';
 $('branches').setAttribute('aria-label','Grain dispatch routes. '+routes.map((r,i)=>r+' '+routeShares[i]+' percent').join(', ')+'. Outcomes. '+outcomes.map((o,i)=>o+' '+probs[i]+' percent').join(', '));

}
