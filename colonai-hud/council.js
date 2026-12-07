'use strict';
const races=['Human','Elf','Orc','Dwarf','Goblin'];
const cultures=['Reedbank','High Fell','Ashwick','Westmere'];
const faiths=['River Rite','Ember Vow','Grove Faith','Unaffiliated'];
function assignFoundingPopulation(settlers){
 let seed=8376;
 function draw(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 }
 function pick(values){return values[Math.floor(draw()*values.length)];}
 const households=new Map();
 for(const settler of settlers){
  const surname=settler.name.split(' ').pop();
  if(!households.has(surname)){
   households.set(surname,{race:pick(races),culture:pick(cultures),faith:pick(faiths)});
  }
  const home=households.get(surname);
  settler.race=draw()<.18?pick(races):home.race;
  settler.culture=draw()<.28?pick(cultures):home.culture;
  settler.faith=draw()<.38?pick(faiths):home.faith;
 }
}
const creeds=['Common Hearth','Free Charter','Old Covenant'];
const motions=[
 {name:'Race',issue:'Council seats',sides:['Ancestry seats','Open ballot'],acts:['Petition for reserved seats','Petition for an open ballot']},
 {name:'Culture',issue:'Mill hours',sides:['Festival closure','Keep mill open'],acts:['Reserve the festival hour','Request a working mill shift']},
 {name:'Ideology',issue:'Grain tithe',sides:['Shared tithe','Private stores'],acts:['Pledge grain to the commons','Defend household reserves']},
 {name:'Morale',issue:'Night watch',sides:['Relieve watch','Extend watch'],acts:['Ask for a relief shift','Volunteer for extra watch']},
 {name:'Economic',issue:'Tool budget',sides:['Buy tools','Save coin'],acts:['Place a tools requisition','Request a spending hold']}
];
let ballots=[], pressure=[0,0,0,0,0], lastRun=null,runNumber=0,routeShares=[], odds=[],activeMotion=-1;
const routes=['Ford','Ridge','Depot'], outcomes=['On time','Delayed','Loss'];
const weighted=weights=>{let k=random()*weights.reduce((a,b)=>a+b,0);for(let i=0;i<weights.length-1;i++){k-=weights[i];if(k<0)return i;}return weights.length-1;};
// Branches represent adopting A, adopting B, or deferring at the next council.
const councilScenarios=[
 {labels:['Seat quotas','Open ballot','Vacancies'],effects:['Seats reserved by ancestry','Seats filled by open ballot','Seats remain vacant'],odds:[[86,3,11],[2,92,6],[8,12,80]]},
 {labels:['Festival','Flour run','Backlog'],effects:['Festival hour observed','Flour order filled','Milling backlog grows'],odds:[[78,4,18],[5,87,8],[12,20,68]]},
 {labels:['Commons','Households','Shortfall'],effects:['Commons receives the grain','Households retain reserves','Allocation misses deadline'],odds:[[84,7,9],[4,90,6],[12,20,68]]},
 {labels:['Relief','Overtime','Watch gap'],effects:['Relief crew takes watch','Current watch works overtime','Watch post goes uncovered'],odds:[[87,5,8],[6,81,13],[18,24,58]]},
 {labels:['New tools','Savings','Idle shop'],effects:['Workshop receives tools','Treasury retains funds','Workshop misses its order'],odds:[[88,3,9],[4,83,13],[12,20,68]]}
];
const previousDivision=motions.map(()=>null);
function projectCouncil(j,votes){
 const countA=votes.filter(side=>side===0).length;
 const shareA=countA/votes.length;
 const opposed=edges.filter(([i,k])=>votes[i]!==votes[k]).length;
 const balance=1-Math.abs(2*shareA-1);
 const defer=Math.round(4+24*balance+16*opposed/edges.length);
 const adoptA=Math.round((100-defer)*shareA);
 const paths=[adoptA,100-defer-adoptA,defer];
 const model=councilScenarios[j];
 const raw=model.labels.map((_,k)=>paths.reduce((sum,w,i)=>sum+w*model.odds[i][k]/100,0));
 const result=raw.map(Math.floor);
 const order=raw.map((n,i)=>({i,f:n-result[i]})).sort((a,b)=>b.f-a.f);
 const remainder=100-result.reduce((sum,n)=>sum+n,0);
 for(let n=0;n<remainder;n++)result[order[n].i]++;
 return {countA,opposed,paths,result};
}
function initCouncil(){
 assignFoundingPopulation(agents);
 for(const [i,a] of agents.entries()){
  a.creed=creeds[(i+Math.floor(i/5))%3];
  a.temper=Array.from({length:5},()=>random()*2-1);a.morale=49+Math.round(random()*37);a.equity=3+Math.round(random()*18);a.focus=i%5;a.lastDecision=minute;
 }
 councilTick();
}
function councilTick(){
 const votes=motions.map(()=>[]);
 for(const [i,a] of agents.entries()){
  if(minute%3===i%3){const nearHall=a.place==='hall',strain=a.knowsFlood?1:0;
   a.morale=clamp(a.morale+(nearHall?1.2:0)+(stock[0]>210?.35:-.75)-strain*.45+(random()-.5)*2.8,23,96);}
  const surplus=clamp((stock[3]-100)/95,-1,1),shortage=clamp((52-stock[2])/45,-1,1);
  const shifts=[(a.morale-65)/65, surplus*.50,(14-a.equity)/24,(67-a.morale)/24+(a.knowsFlood?-.23:.1),shortage*.58+(a.role.name==='Smith'?.24:0)];
  motions.forEach((m,j)=>votes[j][i]=a.temper[j]+shifts[j]+.17*Math.sin((minute+i*3+j*11)/14)>=0?0:1);
 }
 votes.forEach((vote,j)=>{
  if(!ballots[j])return;
  const changed=agents.flatMap((_,i)=>vote[i]!==ballots[j][i]?[i]:[]);
  if(changed.length)previousDivision[j]={time:stamp(),changed,projection:projectCouncil(j,ballots[j])};
 });
 ballots=votes;pressure=votes.map(v=>{const left=v.filter(k=>k===0).length;return Math.round(100*(1-Math.abs(2*left-24)/24));});
}
function forecastRun(){
 const informed=agents.filter(a=>a.knowsFlood).length/24;
 const ford=Math.round(65-47*informed),depot=Math.round(8+informed*17+(stock[0]<200?-4:0));routeShares=[ford,100-ford-depot,depot];
 const damage=clamp(Math.round(4+Math.max(0,water-.85)*29),3,40);
 const fast=clamp(Math.round(92-(water-.7)*55),24,96);
 odds=[[fast,100-fast-damage,damage],[76,23,1],[10,90,0]];
 const mix=[0,1,2].map(j=>routeShares.reduce((sum,p,i)=>sum+p*odds[i][j]/100,0));
 const one=Math.round(mix[0]),two=Math.round(mix[1]);probs=[one,two,100-one-two];
 if(minute%9===0){const route=weighted(routeShares),outcome=weighted(odds[route]);runNumber++;
  lastRun={id:runNumber,route,outcome,time:stamp(),minute};
  if(outcome===0)stock[0]+=3;if(outcome===2)stock[3]=Math.max(0,stock[3]-2);
  addRecord('POE',routes[route]+' dispatch '+runNumber+' · '+outcomes[outcome].toLowerCase()+'.');
 }
}
function categoryValues(j){
 const read=[a=>a.race,a=>a.culture,a=>a.creed,a=>a.morale<50?'Strained':a.morale<72?'Steady':'High spirits',a=>a.role.name][j];
 const counts={};for(const a of agents){const key=read(a);counts[key]=(counts[key]||0)+1;}return Object.entries(counts).sort((a,b)=>b[1]-a[1]);
}
