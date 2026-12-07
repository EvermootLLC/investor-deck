'use strict';
const archetypes=['Innocent','Everyperson','Hero','Caregiver','Explorer','Rebel','Lover','Creator','Jester','Sage','Magician','Ruler'];
const personalityAxes=['Openness','Conscientiousness','Extraversion','Agreeableness','Neuroticism'];
const profileValues=['Fairness','Independence','Tradition','Security','Discovery','Loyalty','Mastery','Stewardship'];
const motives=['Earn the trust of the council','Build a reserve for the household','Become a mentor in the trade','Keep neighbors supplied through winter','Secure a voice for newcomers','Learn the paths beyond the ridge'];
function makeProfile(agent){
 let state=2166136261;
 for(const ch of agent.name)state=Math.imul(state^ch.charCodeAt(0),16777619);
 function draw(n){state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n);}
 function pair(items){const first=draw(items.length);return [items[first],items[(first+1+draw(items.length-1))%items.length]];}
 const ocean=personalityAxes.map(()=>10+draw(81));
 return {ocean,archetypes:pair(archetypes),values:pair(profileValues),motivation:motives[draw(motives.length)],
 cognition:ocean[0]>=50?'Compares several explanations before settling on one.':'Starts with familiar examples and firsthand experience.',
 tendency:ocean[2]>=50?'Talks through a difficult choice with others.':'Works through a difficult choice privately first.'};
}
const profiles=agents.map(makeProfile);
const register=$('colonistDialog');
let profileIndex=null;
function rosterView(){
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
 $('profileContent').innerHTML='<p>'+[a.role.name,a.race,a.culture,a.faith,a.creed].join(' · ')+'</p><h3>Personality</h3>'+p.ocean.map((v,j)=>'<div class="oceanRow"><span>'+personalityAxes[j]+'</span><meter min="0" max="100" value="'+v+'"></meter><b>'+v+'</b></div>').join('')+'<dl>'+field('Primary / shadow archetype',p.archetypes.join(' / '))+field('Values',p.values.join(' · '))+field('Motivation',p.motivation)+field('Cognition',p.cognition)+field('Behavioral tendency',p.tendency)+field('Relationships',kin.join(', '))+'</dl><h3>Live decision record</h3><dl id="profileLive"></dl>';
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
