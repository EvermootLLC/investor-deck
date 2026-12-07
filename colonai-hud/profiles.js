const register=$('colonistDialog');
let profileIndex=null;
function rosterView(){
 endIdentityEdit();
 profileIndex=null;
 $('profileTitle').textContent='Colonists · '+agents.length;
 $('profileBack').hidden=true;
 $('profileContent').innerHTML='<div class="rosterGrid">'+agents.map((a,i)=>'<button data-person="'+i+'"><strong>'+a.name+'</strong><small>'+a.role.name+' · '+a.race+'</small></button>').join('')+'</div>';
}
function field(label,value){return '<div><dt>'+label+'</dt><dd>'+value+'</dd></div>';}
function showProfile(i){
 selectSettler(i);
 profileIndex=i;
 const a=agents[i],p=profiles[i];
 $('profileTitle').textContent=a.name;
 $('profileBack').hidden=false;
 const kin=edges.filter(([u,v])=>u===i||v===i).map(([u,v,k])=>agents[u===i?v:u].name+' ('+(k?'kin':'coworker')+')');
 $('profileContent').innerHTML='<p>'+[a.role.name,a.race,a.culture,a.faith,a.creed].join(' · ')+'</p><h3>Personality</h3>'+p.ocean.map((v,j)=>'<div class="oceanRow"><span>'+personalityAxes[j]+'</span><meter min="0" max="100" value="'+v+'"></meter><b>'+v+'</b></div>').join('')+'<button class="profileBtn" id="editIdentity">Edit traits and values</button><section id="identityEditor" hidden></section><dl>'+field('Primary / shadow archetype',p.archetypes.join(' / '))+field('Values',p.values.join(' · '))+field('Motivation',p.motivation)+field('Cognition',p.cognition)+field('Behavioral tendency',p.tendency)+field('Relationships',kin.join(', '))+'</dl><h3>Live decision record</h3><dl id="profileLive"></dl>';
 $('editIdentity').onclick=startIdentityEdit;
 updateProfile();
}
function updateProfile(){
 if(profileIndex===null||!register.open)return;
 const i=profileIndex,a=agents[i],forecast=selectedDecision();
 const nextClear=nextTask(i,false)[0],nextFlood=nextTask(i,true)[0];
 $('profileLive').innerHTML=field('Emotional state',Math.round(a.morale)+'/100 morale · '+(a.morale<50?'Strained':a.morale<72?'Steady':'High spirits'))+field('Current decision',a.goal)+field('Latest memory',a.memory)+field('POE',forecast.summary)+field('Decision policy · next assignment','Personal caution '+a.caution+'/100. With a clear-ford report: '+nextClear+'. With a flood warning: '+nextFlood+'.')+field('Council positions',motions.map((m,j)=>m.issue+': '+m.sides[ballots[j][i]]).join('<br>'));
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
function endIdentityEdit(){identityDraft=null;}
function startIdentityEdit(){
 const profile=profiles[profileIndex];
 identityDraft={ocean:profile.ocean.slice(),values:profile.values.slice()};
 const editor=$('identityEditor');
 editor.hidden=false;
 $('editIdentity').hidden=true;
 editor.innerHTML='<h3>Test a profile change</h3><p>Simulation held at '+stamp()+'. Changes apply to this session.</p>'+
 personalityAxes.map((axis,k)=>'<label class="editAxis">'+axis+' <output>'+identityDraft.ocean[k]+'</output><input type="range" data-axis="'+k+'" min="0" max="100" value="'+identityDraft.ocean[k]+'"></label>').join('')+
 identityDraft.values.map((value,k)=>'<label class="editValue">'+(k?'Secondary':'Primary')+' value <select data-value="'+k+'">'+profileValues.map(v=>'<option '+(v===value?'selected':'')+'>'+v+'</option>').join('')+'</select></label>').join('')+
 '<label class="editValue">Inspect dispute <select id="inspectIssue">'+motions.map((m,j)=>'<option value="'+j+'">'+m.issue+'</option>').join('')+'</select></label><div id="identityPreview"></div><button id="applyIdentity">Apply changes</button> <button id="cancelIdentity">Cancel</button>';
 $('inspectIssue').value=agents[profileIndex].focus;
 function preview(){
  const j=Number($('inspectIssue').value),i=profileIndex;
  const rows=motions.map((m,k)=>{
   const before=ballots[k],after=before.slice();after[i]=councilSide(i,k,identityDraft);
   return {before,after,old:projectCouncil(k,before),next:projectCouncil(k,after)};
  });
  const row=rows[j],model=councilScenarios[j];
  const flips=motions.filter((_,k)=>rows[k].before[i]!==rows[k].after[i]).map(m=>m.issue);
  $('identityPreview').innerHTML='<p><b>Votes changed</b> · '+(flips.join(', ')||'None')+'</p><dl>'+field('Settler vote',motions[j].sides[row.before[i]]+' → '+motions[j].sides[row.after[i]])+field('Profile preference',identityScore(profiles[i],j).toFixed(2)+' → '+identityScore(identityDraft,j).toFixed(2)+' · positive favors '+motions[j].sides[0]+'.')+field('Values in this dispute',issuePolicies[j].favor.join(' and ')+' favor '+motions[j].sides[0]+'. '+issuePolicies[j].oppose.join(' and ')+' favor '+motions[j].sides[1]+'.')+field('Votes for '+motions[j].sides[0],row.old.countA+' → '+row.next.countA)+field('POE outcome probabilities',model.labels.map((label,k)=>label+' · '+row.old.result[k]+'% → '+row.next.result[k]+'%').join('<br>'))+'</dl>';
 }
 editor.oninput=e=>{
  const el=e.target;
  if(el.hasAttribute('data-axis')){identityDraft.ocean[Number(el.dataset.axis)]=Number(el.value);el.previousElementSibling.value=el.value;}
  if(el.hasAttribute('data-value')){const k=Number(el.dataset.value),old=identityDraft.values[k];
   if(identityDraft.values[1-k]===el.value){identityDraft.values[1-k]=old;editor.querySelector('[data-value="'+(1-k)+'"]').value=old;}
   identityDraft.values[k]=el.value;
  }
  preview();
 };
 function finish(){endIdentityEdit();showProfile(profileIndex);$('editIdentity').focus();}
 $('cancelIdentity').onclick=finish;
 $('applyIdentity').onclick=()=>{
  const i=profileIndex,p=profiles[i];
  p.ocean=identityDraft.ocean.slice();p.values=identityDraft.values.slice();
  recordBallots(ballots.map((votes,j)=>{const next=votes.slice();next[i]=councilSide(i,j,p);return next;}));
  const a=agents[i],m=motions[a.focus];
  if(m.acts.includes(a.goal)){const goal=m.acts[ballots[a.focus][i]];if(goal!==a.goal){a.goal=goal;addDecision(i,goal);}}
  addRecord('MYNDSET',a.name+' revised their decision profile.');
  finish();refresh();
 };
 preview();
 editor.querySelector('input').focus();
}
