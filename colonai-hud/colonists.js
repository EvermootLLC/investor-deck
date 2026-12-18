const register=$('colonistDialog');
let profileIndex=null;
function rosterView(){
 endIdentityEdit();
 profileIndex=null;
 $('profileTitle').textContent='Colonists · '+agents.length;
 $('profileBack').hidden=true;
 $('profileContent').innerHTML='<div class="rosterGrid">'+agents.map((a,i)=>'<button data-person="'+i+'"><strong>'+a.name+'</strong><small>'+a.role.name+' · '+a.race+' · '+a.wealth+' coins</small><small>'+a.ambition.title+'</small></button>').join('')+'</div>';
}
function field(label,value){return '<div><dt>'+label+'</dt><dd>'+value+'</dd></div>';}
function showProfile(i){
 if(!mapFocus||selected!==i)selectSettler(i);
 profileIndex=i;
 const a=agents[i],p=profiles[i];
 $('profileTitle').textContent=a.name;
 $('profileBack').hidden=false;
 const kin=edges.filter(([u,v])=>u===i||v===i).map(([u,v,k])=>agents[u===i?v:u].name+' ('+(k?'kin':'coworker')+')');
 $('profileContent').innerHTML='<p>'+[a.role.name,a.race,a.culture,a.faith,a.creed].join(' · ')+'</p><h3>Personality</h3>'+p.ocean.map((v,j)=>'<div class="oceanRow"><span>'+personalityAxes[j]+'</span><meter min="0" max="100" value="'+v+'"></meter><b>'+v+'</b></div>').join('')+'<button class="profileBtn" id="editIdentity">Edit profile</button><section id="identityEditor" hidden></section><dl>'+field('Primary / shadow archetype',p.archetypes.join(' / '))+field('Values',p.values.join(' · '))+field('Motivation',p.motivation)+field('Cognition',p.cognition)+field('Behavioral tendency',p.tendency)+field('Relationships',kin.join(', '))+'</dl><h3>Live decision record</h3><dl id="profileLive"></dl>';
 $('editIdentity').onclick=startIdentityEdit;
 updateProfile();
}
function updateProfile(){
 if(profileIndex===null||!register.open)return;
 const i=profileIndex,a=agents[i],forecast=selectedDecision();
 const nextClear=nextTask(i,false)[0],nextFlood=nextTask(i,true)[0];
 $('profileLive').innerHTML=field('Job',a.role.name)+field('Career choice',a.careerReason)+field('Long-term ambition',a.ambition.title)+field('Ambition background',a.ambitionReason)+field('Work milestones reached',a.ambition.milestones)+field('Current milestone',a.role.goals[a.ambition.task][0]+' · '+a.ambition.done+' / '+a.ambition.target+' completed')+field('Wealth',a.wealth+' coins')+field('Emotional state',Math.round(a.morale)+'/100 morale · '+(a.morale<50?'Strained':a.morale<72?'Steady':'High spirits'))+field('Current decision',a.goal)+field('Latest memory',a.memory)+field('POE',forecast.summary)+field('Decision policy · next assignment','Personal caution '+a.caution+'/100. With a clear-ford report: '+nextClear+'. With a flood warning: '+nextFlood+'.')+field('Council positions',motions.map((m,j)=>m.issue+': '+m.sides[ballots[j][i]]+(councilSession?' · '+(councilSession.rows[i].sources[j].startsWith('Local LLM')?'Local LLM':'Local policy'):'')).join('<br>'));
}
function openRegister(detail){
 register.showModal();
 if(detail)showProfile(selected);else rosterView();
 register.scrollTop=0;
}
$('openRoster').onclick=()=>openRegister(false);
$('openProfile').onclick=$('mapProfile').onclick=()=>openRegister(true);
$('profileClose').onclick=()=>register.close();
$('profileBack').onclick=()=>{const previous=profileIndex;rosterView();register.querySelector('[data-person="'+previous+'"]').focus();};
$('profileContent').onclick=e=>{const b=e.target.closest('[data-person]');if(b){showProfile(Number(b.dataset.person));register.scrollTop=0;$('profileBack').focus();}};

let identityDraft=null;
register.addEventListener('close',endIdentityEdit);
function endIdentityEdit(){identityDraft=null;register.classList.remove("editingIdentity");}
function startIdentityEdit(){
 const profile=profiles[profileIndex];
 identityDraft={archetypes:profile.archetypes.slice(),wealth:agents[profileIndex].wealth,ocean:profile.ocean.slice(),values:profile.values.slice()};
 const original=agents[profileIndex],draftAgent={...original};
 const editor=$('identityEditor');
 editor.hidden=false;
 $('editIdentity').hidden=true;
 register.classList.add('editingIdentity');
 register.scrollTop=0;
 editor.innerHTML=`<label class="issuePicker">Dispute <select id="inspectIssue">${motions.map((m,j)=>'<option value="'+j+'">'+m.issue+'</option>').join('')}</select></label>
 <div class="profileSwitch"><button id="traitTab" aria-pressed="true">Traits</button><button id="valueTab" aria-pressed="false">Values</button><button id="wealthTab" aria-pressed="false">Wealth</button><button id="careerTab" aria-pressed="false">Career</button><small>Held at ${stamp()}</small></div>
 <div class="editScroll"><div id="careerControls" hidden><label class="editValue">Job <select id="jobChoice"></select></label><label class="editValue">Ambition <select id="ambitionChoice"></select></label></div><div id="traitControls"><label class="editValue">Primary archetype <select id="primaryArch"></select></label><label class="editValue">Shadow archetype <select id="shadowArch"></select></label>${personalityAxes.map((axis,k)=>'<label class="editAxis">'+axis+'<output>'+identityDraft.ocean[k]+'</output><input aria-label="'+axis+'" type="range" data-axis="'+k+'" min="0" max="100" value="'+identityDraft.ocean[k]+'"></label>').join('')}</div>
 <div id="valueControls" hidden>${identityDraft.values.map((value,k)=>'<label class="editValue">'+(k?'Secondary':'Primary')+' value <select data-value="'+k+'">'+profileValues.map(v=>'<option '+(v===value?'selected':'')+'>'+v+'</option>').join('')+'</select></label>').join('')}<p id="valueHint"></p></div><div id="wealthControls" hidden><label class="editAxis">Coins<output>${identityDraft.wealth}</output><input id="coinBalance" aria-label="Coin balance" type="range" min="0" max="${Math.max(100,identityDraft.wealth)}" step="1" value="${identityDraft.wealth}"></label><p>A smaller reserve favors saving coin. More spare coin favors buying tools.</p></div></div>
 <label><input id="compareCareer" type="checkbox" checked> Compare career choices</label><div id="identityPreview" aria-live="polite"></div><div class="editActions"><button id="applyIdentity">Apply changes</button><button id="cancelIdentity">Cancel</button></div>`;
 for(const name of ['trait','value','wealth','career']){
  $(name+'Tab').onclick=()=>{
   for(const tab of ['trait','value','wealth','career']){
    $(tab+'Controls').hidden=tab!==name;
    $(tab+'Tab').setAttribute('aria-pressed',String(tab===name));
   }
   $('compareCareer').checked=name==='trait'||name==='value';
   if(name==='wealth'||name==='career')$('inspectIssue').value=4;
   preview();
  };
 }
 function loadGoals(){
  $('ambitionChoice').innerHTML=careerPaths[draftAgent.role.name].map((name,k)=>'<option value="'+k+'">'+name+'</option>').join('');
 }
 $('jobChoice').innerHTML=roles.map(role=>'<option>'+role.name+'</option>').join('');
 $('jobChoice').value=original.role.name;loadGoals();$('ambitionChoice').value=original.ambition.task;
 $('inspectIssue').value=agents[profileIndex].focus;
 let automatic=false;
 const baseline=chooseVocation(profile),selectors=[$('primaryArch'),$('shadowArch')];
 selectors.forEach((el,k)=>{el.innerHTML=archetypes.map(n=>'<option>'+n+'</option>').join('');el.value=profile.archetypes[k];});
 function preview(){
  const j=Number($('inspectIssue').value),i=profileIndex;
  const rows=motions.map((m,k)=>{
   const before=ballots[k],after=before.slice();after[i]=councilSide(i,k,identityDraft,identityDraft.wealth,draftAgent);
   return {before,after,old:projectCouncil(k,before),next:projectCouncil(k,after)};
  });
  const row=rows[j],model=councilScenarios[j];
  const flips=motions.filter((_,k)=>rows[k].before[i]!==rows[k].after[i]).map(m=>m.issue);
  const sides=motions[j].sides;
  const split=count=>count+' : '+(agents.length-count);
  $('valueHint').textContent=issuePolicies[j].favor.join(' and ')+' favor '+sides[0]+'. '+issuePolicies[j].oppose.join(' and ')+' favor '+sides[1]+'.';
  const line=(label,before,after)=>'<tr><th scope="row">'+label+'</th><td>'+before+'</td><td>'+after+'</td></tr>';
  $('identityPreview').innerHTML='<table><caption>'+motions[j].issue+' · Council &amp; POE</caption><thead><tr><th>Measure</th><th>Before</th><th>Preview</th></tr></thead><tbody>'+
   ($('wealthControls').hidden?'':line('Coins',agents[i].wealth,identityDraft.wealth))+
   ($('careerControls').hidden?'':line('Next assignment',nextTask(i,original.knowsFlood)[0],nextTask(i,original.knowsFlood,draftAgent,rows[original.focus].after[i])[0]))+
   line('Settler vote',sides[row.before[i]],sides[row.after[i]])+
   line(sides.join(' / '),split(row.old.countA),split(row.next.countA))+
   model.labels.map((label,k)=>line(label,row.old.result[k]+'%',row.next.result[k]+'%')).join('')+
   '</tbody></table>';
  if($('compareCareer').checked){
   const chosen=chooseVocation(identityDraft);
   const assignment=(plan,identity)=>{
    const changed=plan.role!==original.role||plan.ambition.task!==original.ambition.task;
    const actor={...original,...plan,ambition:changed?plan.ambition:original.ambition,newCareer:changed};
    return nextTask(i,original.knowsFlood,actor,councilSide(i,original.focus,identity,identity.wealth??original.wealth,actor))[0];
   };
   $('identityPreview').innerHTML='<table><caption>Settler’s choice</caption><tr><th></th><th>Before</th><th>Preview</th></tr>'+line('Job',baseline.role.name,chosen.role.name)+line('Ambition',baseline.ambition.title,chosen.ambition.title)+line('Next assignment',assignment(baseline,profile),assignment(chosen,identityDraft))+'</table><details><summary>Why these choices?</summary><p>Before · '+baseline.careerReason+' '+baseline.ambitionReason+'</p><p>Preview · '+chosen.careerReason+' '+chosen.ambitionReason+'</p></details>';
  }
  if(councilSession)$('valueHint').textContent+=' This preview uses local policy. Call council again for new votes.';
  $('identityPreview').title='Votes changed: '+(flips.join(', ')||'None')+'. Profile preference: '+identityScore(profiles[i],j).toFixed(2)+' to '+identityScore(identityDraft,j).toFixed(2);

 }
 editor.oninput=e=>{
  const el=e.target;
  if(el.id==='jobChoice'||el.id==='ambitionChoice'){
   automatic=false;
   if(el.id==='jobChoice'){draftAgent.role=roles.find(role=>role.name===el.value);loadGoals();if(draftAgent.role===original.role)$('ambitionChoice').value=original.ambition.task;}
   const task=Number($('ambitionChoice').value);
   draftAgent.newCareer=draftAgent.role!==original.role||task!==original.ambition.task;
   draftAgent.ambition=draftAgent.newCareer?{...original.ambition,title:careerPaths[draftAgent.role.name][task],task,done:0,milestones:0}:original.ambition;
  }
  if(selectors.includes(el)){
   const k=selectors.indexOf(el);
   if(identityDraft.archetypes[1-k]===el.value){identityDraft.archetypes[1-k]=identityDraft.archetypes[k];selectors[1-k].value=identityDraft.archetypes[k];}
   identityDraft.archetypes[k]=el.value;
  }
  if(el.id==='coinBalance'){identityDraft.wealth=Number(el.value);el.previousElementSibling.value=el.value;}
  if(el.hasAttribute('data-axis')){identityDraft.ocean[Number(el.dataset.axis)]=Number(el.value);el.previousElementSibling.value=el.value;}
  if(el.hasAttribute('data-value')){const k=Number(el.dataset.value),old=identityDraft.values[k];
   if(identityDraft.values[1-k]===el.value){identityDraft.values[1-k]=old;editor.querySelector('[data-value="'+(1-k)+'"]').value=old;}
   identityDraft.values[k]=el.value;
  }
  if(selectors.includes(el)||el.hasAttribute('data-axis')||el.hasAttribute('data-value')){
   automatic=true;
   const plan=chooseVocation(identityDraft);Object.assign(draftAgent,plan);
   draftAgent.newCareer=plan.role!==original.role||plan.ambition.task!==original.ambition.task;
   if(!draftAgent.newCareer)draftAgent.ambition=original.ambition;
   $('jobChoice').value=plan.role.name;loadGoals();$('ambitionChoice').value=plan.ambition.task;
  }
  preview();
 };
 function finish(){endIdentityEdit();showProfile(profileIndex);$('editIdentity').focus();}
 $('cancelIdentity').onclick=finish;
 $('applyIdentity').onclick=()=>{
  const i=profileIndex,p=profiles[i];
  const oldWealth=agents[i].wealth;
  if(draftAgent.newCareer){if(original.role!==draftAgent.role)original.careerReason='Assigned in the Career editor: '+draftAgent.role.name+'.';original.ambitionReason='Selected in the Career editor.';original.role=draftAgent.role;original.ambition=draftAgent.ambition;original.newCareer=true;}
  if(automatic){original.careerReason=draftAgent.careerReason;original.ambitionReason=draftAgent.ambitionReason;}
  p.archetypes=identityDraft.archetypes.slice();
  agents[i].wealth=identityDraft.wealth;
  p.ocean=identityDraft.ocean.slice();p.values=identityDraft.values.slice();
  recordBallots(ballots.map((votes,j)=>{const next=votes.slice();next[i]=councilSide(i,j,p);return next;}));
  const a=agents[i],m=motions[a.focus];
  if(draftAgent.newCareer)assign(i);
  else if(m.acts.includes(a.goal)){const goal=m.acts[ballots[a.focus][i]];if(goal!==a.goal){resolveReport(a,'Council position revised');a.goal=goal;addDecision(i,goal);}}
  addRecord('MYNDSET',oldWealth===a.wealth?a.name+' revised their decision profile.':a.name+' · wealth '+oldWealth+' → '+a.wealth+' coins.');
  finish();refresh();
 };
 preview();
 editor.querySelector('input').focus();
}
