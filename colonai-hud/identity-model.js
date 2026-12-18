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
 get cognition(){return this.ocean[0]>=50?'Compares several explanations before settling on one.':'Starts with familiar examples and firsthand experience.';},
 get tendency(){return this.ocean[2]>=50?'Talks through a difficult choice with others.':'Works through a difficult choice privately first.';}};
}

const profiles=[];
// Positive weights favor the first side of the motion. Columns follow OCEAN.
const issuePolicies=[
 {traits:[-.85,.12,.15,.12,.28],favor:['Tradition','Loyalty'],oppose:['Fairness','Independence']},
 {traits:[-.25,-.55,.4,.25,-.18],favor:['Tradition','Loyalty'],oppose:['Mastery','Independence']},
 {traits:[.15,.18,.12,.95,-.25],favor:['Fairness','Stewardship'],oppose:['Independence','Security']},
 {traits:[.05,-.3,.12,.65,-.75],favor:['Fairness','Loyalty'],oppose:['Security','Tradition']},
 {traits:[.75,.5,.05,-.1,-.65],favor:['Mastery','Discovery'],oppose:['Security','Tradition']}
];
function identityScore(profile,j){
 const policy=issuePolicies[j];
 let score=policy.traits.reduce((sum,w,k)=>sum+w*(profile.ocean[k]-50)/50,0);
 for(const [k,value] of profile.values.entries()){
  const weight=k===0?.85:.55;
  if(policy.favor.includes(value))score+=weight;
  if(policy.oppose.includes(value))score-=weight;
 }
 return score;
}
function councilScore(i,j,profile,wealth=agents[i].wealth,a=agents[i]){
 const surplus=clamp((stock[3]-100)/95,-1,1),shortage=clamp((52-stock[2])/45,-1,1);
 const shifts=[(a.morale-65)/65,surplus*.50,(14-wealth)/24,(67-a.morale)/24+(a.knowsFlood?-.23:.1),clamp((wealth-12)/10,-1.2,2)*1.25+shortage*.58+(a.role.name==='Smith'?.24:0)+(a.ambition && a.ambition.done<a.ambition.target ? ({Merchant:[-.45,.5,.2],Fisher:[.3,.55,-.1],Miller:[.55,-.2,.2],Carpenter:[.75,.45,.65],Smith:[.8,.2,.65],Steward:[-.65,-.3,.15],Forester:[.55,-.35,.4],Grower:[.55,-.4,.3],Carrier:[-.25,.3,.15],Scout:[.25,.35,-.15]}[a.role.name][a.ambition.task]) : 0)];
 return identityScore(profile,j)+.35*a.temper[j]+shifts[j]+.17*Math.sin((minute+i*3+j*11)/14);
}
function councilSide(...args){
 return councilScore(...args)>=0?0:1;
}
