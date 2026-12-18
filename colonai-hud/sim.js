'use strict';
const $=id=>document.getElementById(id);
const colors={gold:'#dfbd7a',jade:'#83c9b7',rust:'#cd947c',violet:'#b1a0c0',grid:'#343a2e'};
let seed=8374;
function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const names=['Mara Vale','Orin Pike','Nell Ash','Ivo Reed','Tess Alder','Fen Moss','Sela Wren','Bram Hollis','Una Wick','Dain Vale','Rue Moss','Eli Reed','Nara Ash','Pip Wren','Ari Alder','Otto Pike','Etta Wick','Kit Hollis','Tala Reed','Rune Ash','Mika Wren','Ansel Vale','Lena Moss','Sol Alder'];
const places={fields:[.33,.69],forge:[.50,.31],hall:[.43,.51],store:[.59,.59],bank:[.74,.43],grove:[.19,.40],ridge:[.60,.24]};
const roles=[
 {name:'Carrier',goals:[['Load grain','store'],['Haul the grain','fields'],['Deliver to the hall','hall']]},
 {name:'Scout',goals:[['Inspect the river','bank'],['Walk the ridge','ridge'],['Report to the hall','hall']]},
 {name:'Smith',goals:[['Shape tool heads','forge'],['Collect charcoal','store'],['Deliver tools','fields']]},
 {name:'Grower',goals:[['Gather barley','fields'],['Store the harvest','store'],['Check irrigation','bank']]},
 {name:'Steward',goals:[['Audit the stores','store'],['Distribute rations','hall'],['Inspect the crop','fields']]},
 {name:'Forester',goals:[['Gather timber','grove'],['Stack cut logs','store'],['Supply the forge','forge']]},
{"name":"Fisher","goals":[["Fish the shallows","bank"],["Set sheltered fish traps","bank"],["Land the catch","store"]]},
{"name":"Miller","goals":[["Mill barley","store"],["Grind reserve grain","store"],["Pack flour rations","hall"]]},
{"name":"Carpenter","goals":[["Carve tool handles","forge"],["Make depot hand tools","store"],["Make field implements","fields"]]},
 {name:"Merchant",goals:[["Buy supplies","store"],["Sell surplus","hall"],["Broker a delivery","hall"]]}
];
const craftRecipes={
 "Fish the shallows": {
  "input": -1,
  "cost": 0,
  "out": 0,
  "yield": 3
 },
 "Set sheltered fish traps": {
  "input": -1,
  "cost": 0,
  "out": 0,
  "yield": 2
 },
 "Land the catch": {
  "input": -1,
  "cost": 0,
  "out": 0,
  "yield": 2
 },
 "Mill barley": {
  "input": 3,
  "cost": 2,
  "out": 0,
  "yield": 4
 },
 "Grind reserve grain": {
  "input": 3,
  "cost": 3,
  "out": 0,
  "yield": 6
 },
 "Pack flour rations": {
  "input": 3,
  "cost": 1,
  "out": 0,
  "yield": 2
 },
 "Carve tool handles": {
  "input": 1,
  "cost": 1,
  "out": 2,
  "yield": 1
 },
 "Make depot hand tools": {
  "input": 1,
  "cost": 2,
  "out": 2,
  "yield": 1
 },
 "Make field implements": {
  "input": 1,
  "cost": 2,
  "out": 2,
  "yield": 2
 }
};
const stockNames=['Rations','Timber','Tools','Grain'];
const stock=[242,85,37,93], history=[],record=[],decisions=[],edges=[];
const agents=names.map((name,i)=>({name,role:roles[i%6],caution:Math.round(45+random()*50),report:-1,memory:'The storehouse has room for another delivery.',goal:'Begin shift',place:'hall',x:.43+(random()-.5)*.23,y:.51+(random()-.5)*.22,dx:.43,dy:.51,seq:i%3}));
for(let i=0;i<24;i++){edges.push([i,(i+1)%24,i%3===0]);if(i<18)edges.push([i,(i+6)%24,i%2===0]);if(i%3===0)edges.push([i,(i+11)%24,false]);}
let minute=430, water=.87, risk=false, bulletin=0, selected=0, running=true,speed=1,phase=0,cohesion=72, probs=[70,22,8], priority=-1;
function stamp(m=minute){return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
function addRecord(kind,message){record.unshift({kind,message,time:stamp()});record.length=Math.min(record.length,8);}
function addDecision(i,goal){agents[i].workSource=null;agents[i].lastDecision=minute;decisions.unshift({i,goal,time:stamp()});decisions.length=Math.min(decisions.length,10);}
const relays=[];
function inform(i,from){
 const a=agents[i];if(a.report===bulletin)return;
 if(from>=0){
  const tie=edges.find(([u,v])=>(u===i&&v===from)||(v===i&&u===from));
  relays.unshift({from,to:i,oldBelief:a.knowsFlood,high:risk,time:stamp(),tie:tie?.[2]?'Kin':'Coworker',minute,received:bulletin});
  if(relays.length>24)relays.pop();
 }
 a.report=bulletin;a.knowsFlood=risk;a.memory=(from<0?'Observed at the bank':agents[from].name.split(' ')[0]+' reported')+(risk?' rising water.':' a clear crossing.');
 if(from>=0){cohesion=clamp(cohesion+.22,48,96);addRecord('MOIRAI',agents[from].name.split(' ')[0]+' told '+a.name.split(' ')[0]+(risk?' the river is rising.':' the crossing is clear.'));}
}
const ventures=[];
const buildings=[
 {name:'Bakehouse',role:'Steward',place:'store',good:0,threshold:240,values:['Stewardship','Fairness'],purpose:'keep households fed'},
 {name:'Wood yard',role:'Forester',place:'grove',good:1,threshold:85,values:['Security','Independence'],purpose:'keep neighbors warm'},
 {name:'Grain depot',role:'Grower',place:'fields',good:3,threshold:95,values:['Mastery','Loyalty'],purpose:'secure the winter harvest'}
];
function considerEnterprise(){
 const candidates=[];
 for(const site of buildings){
  if(ventures.some(v=>v.site===site)||stock[1]<6)continue;
  const deficit=(site.threshold-stock[site.good])/site.threshold;
  const obligation=tradePartners.some(c=>!c.importing&&c.good===site.good);
  for(const [i,a] of agents.entries()){
   if(a.enterprise||a.wealth<6)continue;
   const p=profiles[i],aligned=p.values.find(v=>site.values.includes(v));
   const fit=(aligned?.length?0.65:0)+(a.role.name===site.role?.22:0);
   const score=deficit*2+fit+(obligation?.25:0)+p.ocean[0]/250;
   if(score>1)candidates.push({i,site,score,aligned,obligation});
  }
 }
 const best=candidates.sort((a,b)=>b.score-a.score)[0];if(!best)return;
 const {i,site,aligned,obligation}=best,a=agents[i],prior=a.role.name;
 const v={site,owner:i,progress:0,batches:0,earned:0,prior,reason:(obligation?'Outstanding grain export agreement':'Stores at '+stock[site.good]+' '+stockNames[site.good].toLowerCase())+(aligned?' · '+aligned+' motivates the founder to '+site.purpose:'')};
 ventures.push(v);a.enterprise=v;stock[1]-=6;
 transferCoins(i,-6,'Investment · '+site.name);
 a.role=roles.find(r=>r.name===site.role);
 if(prior!==site.role){a.ambition={...a.ambition,task:0,done:0,milestones:0};}
 a.careerReason='Founded the '+site.name.toLowerCase()+' to '+site.purpose+'.';
 recordBallots(ballots.map((votes,j)=>{const next=votes.slice();next[i]=councilSide(i,j,profiles[i]);return next;}));
 assign(i);addRecord('GAIA',a.name+' funded a '+site.name.toLowerCase()+'.');
}
function nextTask(i,belief,a=agents[i],side=ballots[a.focus]?.[i]){
 const seq=a.seq+1,choice=a.role.goals[a.seq%3];let [goal,place]=choice;
 if(a.ambition && a.ambition.done<a.ambition.target && (a.newCareer || seq%3===0)){[goal,place]=a.role.goals[a.ambition.task];}
 if(a.role.name==='Steward' && stock[0]<230){goal='Mill emergency rations';place='store';}
 if(a.role.name==='Forester' && stock[1]<75){goal='Restock the timber yard';place='grove';}
 if(belief && a.caution>=55 && seq%3!==0){
  if(a.role.name==='Carrier'){goal='Reroute via the ridge';place='ridge';}
  if(a.role.name==='Scout'){goal='Relay the flood warning';place='hall';}
  if(a.role.name==='Grower'){goal='Move grain to cover';place='store';}
 }
 if(a.role.name==='Merchant' && seq%3===0 && !a.newCareer){
  const urgent=tradePartners.some(c=>c.shipment && c.shipment.eta>c.shipment.due && c.shipment.broker==null);
  const k=urgent?2:stock[0]<160||stock[2]<35?0:1;
  [goal,place]=a.role.goals[k];
 }
 const v=a.enterprise;
 if(v&&a.role.name===v.site.role && (v.progress<3 || seq%2===0)){
  const productive=v.site.good!==0||stock[3]>=2;
  if(v.progress<3||productive){goal=(v.progress<3?'Build ':'Operate ')+v.site.name;place=v.site.place;}
 }
 if(a.role.name==='Fisher' && belief){goal='Set sheltered fish traps';place='bank';}
 if(a.role.name==='Miller' && stock[0]<80 && stock[3]>=3){goal='Grind reserve grain';place='store';}
 if(a.role.name==='Carpenter' && stock[2]<30 && stock[1]>=2){goal='Make field implements';place='fields';}
 if(ballots.length && (seq+i)%7===0){
  goal=motions[a.focus].acts[side];place='hall';
 }
 return [goal,place];
}
function resolveReport(a,outcome){
 if(!a.pendingReport)return;
 a.pendingReport.outcome=stamp()+' · '+outcome;
 a.pendingReport=null;
}
function assign(i,task){
 const a=agents[i],[goal,place]=task??nextTask(i,a.knowsFlood);
 resolveReport(a,'Reassigned before completion');
 const relay=relays[0];
 if(relay&&relay.minute===minute&&relay.to===i&&relay.after===undefined){
  relay.without=nextTask(i,relay.oldBelief)[0];relay.after=goal;a.pendingReport=relay;
 }
 a.newCareer=false;
 a.seq++;
 setAssignment(i,goal,place);
}
function setAssignment(i,goal,place){
 const a=agents[i];
 a.goal=goal;a.place=place;[a.dx,a.dy]=places[place];
 a.workMinutes=0;
 a.legDistance=Math.hypot(a.dx-a.x,a.dy-a.y);
 addDecision(i,goal);
}
let treasury=180;
const transactions=[];
let lastMarketFlip=null;
let transactionId=0;
let pinnedFirewood=null;
function chooseGoods(hunger,cold,reserve,wealth,prices,available){
 const options=['Buy ration','Buy firewood','Save'].map((label,k)=>{
  if(k===2)return {label,score:30+Math.max(0,reserve-wealth)*3};
  const price=prices[k];
  const need=k===0?hunger:cold;
  const shortfall=Math.max(0,reserve-(wealth-price));
  return {label,price,score:need-price*4-shortfall*5,blocked:available[k]<1?'Sold out':price>wealth?'Too expensive':''};
 });
 const choice=options.reduce((best,o,k)=>!o.blocked&&o.score>options[best].score?k:best,2);
 return {options,choice};
}
function shopAfterWork(i){
 const a=agents[i],p=profiles[i];
 const elapsed=minute-(a.lastShop??430);
 a.lastShop=minute;
 const hunger=Math.min(100,(a.hunger??(22+i*13%50))+8+elapsed*.65);
 const cold=Math.min(100,(a.cold??(18+i*17%50))+5+elapsed*(risk?.65:.4));
 const reserve=Math.round(2+p.ocean[1]/25+p.ocean[4]/25+(p.values.includes('Security')?4:0));
 const available=stock.slice(0,2);
 const prices=[stock[0]<50?2:1,stock[1]<25?4:3];
 const {options,choice}=chooseGoods(hunger,cold,reserve,a.wealth,prices,available);
 const reason={available,prices,hunger,cold,reserve,options,choice,conscientiousness:p.ocean[1],neuroticism:p.ocean[4],security:p.values.includes('Security')};
 a.hunger=hunger;a.cold=cold;
 if(choice<2){
  stock[choice]--;
  if(choice===0)a.hunger=Math.max(0,hunger-55);else a.cold=Math.max(0,cold-60);
 }
 transferCoins(i,choice===2?0:-options[choice].price,['Bought a ration','Bought firewood','Saved coins'][choice],reason);
}
function transferCoins(i,amount,item,reason=null){
 const a=agents[i],old=a.wealth;
 const sides=ballots[4].slice();
 if(!councilSession)sides[i]=councilSide(i,4,profiles[i],old);
 const before=projectCouncil(4,sides),from=sides[i];
 a.wealth+=amount;treasury-=amount;
 const next=ballots.map((row,j)=>{const copy=row.slice();copy[i]=councilSide(i,j,profiles[i]);return copy;});
 recordBallots(next);
 const to=ballots[4][i],after=projectCouncil(4,ballots[4]);
 const entry={id:++transactionId,reason,time:stamp(),name:a.name,amount,item,old,balance:a.wealth,from,to,before,after};
 if(!councilSession && reason && reason.choice===1){
  const alternate=sides.slice();alternate[i]=1-from;
  entry.opposite=projectCouncil(4,alternate);
  entry.buyAt=Infinity;
  for(let balance=0;balance<=old;balance++){
   if(councilSide(i,4,profiles[i],balance)===0){entry.buyAt=balance;break;}
  }
  if(a.name==='Sela Wren' && (!pinnedFirewood || minute<=527))pinnedFirewood=entry;
 }
 transactions.unshift(entry);transactions.length=Math.min(transactions.length,40);
 if(from!==to)lastMarketFlip=entry;
}
function merchantDeal(i,goal){
 const c=goal==='Sell surplus'?tradePartners[1]:stock[2]<35?tradePartners[2]:tradePartners[0];
 if(goal==='Broker a delivery'){
  const partner=tradePartners.filter(p=>p.shipment && p.shipment.broker==null && p.shipment.eta>minute+1).sort((a,b)=>(b.shipment.eta-b.shipment.due)-(a.shipment.eta-a.shipment.due))[0];
  if(!partner)return false;
  const d=partner.shipment;d.broker=i;d.eta=Math.max(minute+1,d.eta-4);
  addRecord('TRADE',agents[i].name+' brokered '+partner.name+' delivery · ETA '+stamp(d.eta)+'.');return true;
 }
 if(duringEvent("War"))return false;
 const sell=goal==='Sell surplus',qty=2,price=c.good===2?6:4;
 c.purse??=80;
 if(sell){
  if(stock[c.good]<c.quantity+qty || c.purse<price)return false;
  stock[c.good]-=qty;c.received=(c.received||0)+qty;c.purse-=price;treasury+=price;
 }else{
  if(c.supply<qty||treasury<price+1)return false;
  stock[c.good]+=qty;c.supply-=qty;treasury-=price;c.purse+=price;
 }
 transferCoins(i,1,'Commission · '+(sell?'Sold ':'Bought ')+qty+' '+stockNames[c.good]+' · '+c.name+' · '+price+' coins');
 return true;
}
function complete(i){
 const a=agents[i];
 const recipe=craftRecipes[a.goal],supplied=!recipe||recipe.input<0||stock[recipe.input]>=recipe.cost;
 if(recipe && supplied){
  if(recipe.input>=0)stock[recipe.input]-=recipe.cost;
  stock[recipe.out]+=duringEvent('Drought') && a.role.name==='Fisher'?1:recipe.yield;
 }
 const merchantWork=a.role.name==='Merchant' && a.role.goals.some(([g])=>g===a.goal);
 const traded=!merchantWork||merchantDeal(i,a.goal);
 const paidWork=traded && supplied && !motions[a.focus].acts.includes(a.goal)
  && !(a.goal==='Shape tool heads'&&stock[1]<2)
  && !(['Distribute rations','Mill emergency rations'].includes(a.goal)&&stock[3]<3);
 if(a.goal==='Gather barley')stock[3]+=duringEvent('Drought')?2:4;
 if(a.goal==='Gather timber'||a.goal==='Restock the timber yard')stock[1]+=3;
 if(a.goal==='Shape tool heads'&&stock[1]>1){stock[2]+=2;stock[1]-=2;addRecord('GAIA',a.name.split(' ')[0]+' forged two tool heads for the fields.');}
 if((a.goal==='Distribute rations'||a.goal==='Mill emergency rations')&&stock[3]>2){stock[0]+=6;stock[3]-=3;}
 if(a.goal==='Move grain to cover'){stock[3]+=1;addRecord('GAIA',a.name.split(' ')[0]+' secured a sack of grain.');}
 if(a.goal==='Reroute via the ridge')addRecord('AION',a.name.split(' ')[0]+' reached the ridge with the cargo dry.');
 if(a.place==='hall' && motions[a.focus].acts.includes(a.goal)){
  a.memory='At council I chose to '+a.goal.toLowerCase()+'.';
  addRecord('MOIRAI',a.name+' · '+a.goal.toLowerCase()+'.');
 }
 if(paidWork && a.ambition && a.goal===a.role.goals[a.ambition.task][0] && a.ambition.done<a.ambition.target){
  a.ambition.done++;
  if(a.ambition.done===a.ambition.target){
   a.ambition.milestones++;a.ambition.done=0;
   addRecord('MYNDSET',a.name+' reached work milestone '+a.ambition.milestones+' toward: '+a.ambition.title+'.');
  }
 }
 const v=a.enterprise;
 if(v && a.goal==='Build '+v.site.name && ++v.progress===3)v.damaged=false;
 if(v && a.goal==='Build '+v.site.name && v.progress===3)addRecord('GAIA',v.site.name+' opened for business.');
 if(v && v.progress===3 && a.goal==='Operate '+v.site.name && (v.site.good!==0||stock[3]>=2) && treasury>=3){
  if(v.site.good===0)stock[3]-=2;
  stock[v.site.good]+=4;v.batches++;v.earned+=3;
  transferCoins(i,3,'Sale to colony · '+v.site.name);
 }
 if(paidWork && !a.goal.startsWith('Operate ')){
  if(!merchantWork && treasury>=2)transferCoins(i,2,'Wage · '+a.goal);
  shopAfterWork(i);
 }
 if(a.pendingReport){
  const result=a.pendingReport.after!==a.goal?'Assignment changed':
   a.goal==='Reroute via the ridge'?'Reached the ridge with dry cargo':
   a.place==='hall'?'Council position recorded':
   !traded?'Trade did not go through':!supplied?'Insufficient supplies':'Work shift ended';
  resolveReport(a,result);
 }
 if(a.place==='bank')inform(i,-1);
 assign(i);
}
// Agreements start when the live session opens, after the founding history.
const tradePartners=[
 {name:'Alderwatch',importing:true,good:0,quantity:6,supply:12,delay:5,period:21,nextDue:533,trust:68},
 {name:'Slateford',importing:false,good:3,quantity:5,delay:9,period:26,nextDue:535,trust:54},
 {name:'Copper Hollow',importing:true,good:2,quantity:4,supply:8,delay:0,period:32,nextDue:534,trust:76}
].map(c=>({...c,history:[],shipment:null}));
function advanceTrade(){
 for(const c of tradePartners){
  if(!c.shipment){
   const due=c.nextDue;
   c.shipment={depart:minute,due,eta:due-2+(risk?c.delay:0)};delayShipment(c);
  }
  const d=c.shipment;
  if(minute<d.eta && minute<d.due+5)continue;
  const available=Math.min(c.quantity,c.importing?c.supply:stock[c.good]);
  const arrived=minute>=d.eta && minute<=d.due+5;
  const delivered=arrived?available:0;
  const outcome=delivered<c.quantity?'Unfulfilled':minute>d.due?'Late':'On time';
  stock[c.good]+=c.importing?delivered:-delivered;
  if(c.importing)c.supply-=delivered;
  const trustBefore=c.trust;
  c.trust=clamp(c.trust+(outcome==='On time'?3:outcome==='Late'?-2:-7),0,100);
  if(d.broker!=null && delivered===c.quantity && treasury>=1)transferCoins(d.broker,1,"Commission · Brokered "+c.name+" delivery");
  d.receipt={due:d.due,minute,delivered,outcome,trustBefore,trustAfter:c.trust,reason:!arrived?(d.delayCause||'Flood')+' delay exceeded grace period':delivered<c.quantity?'Insufficient goods at origin':''};
  c.history.unshift(d.receipt);
  c.history.length=Math.min(c.history.length,4);
  c.nextDue+=c.period;c.shipment=null;
  if(c.importing)c.supply+=risk?3:7;
  addRecord('TRADE',c.name+' · '+outcome+' · '+delivered+'/'+c.quantity+' '+stockNames[c.good].toLowerCase()+'.');
 }
}
const eventTypes=[
 {name:'Flooding',duration:13,good:0,loss:9,delay:5,rule:'High water delays shipments and spoils stored rations.'},
 {name:'Drought',duration:22,good:3,loss:5,delay:0,rule:'Dry fields halve barley harvests. River fishing yields at most one ration per shift.'},
 {name:'War',duration:18,good:2,loss:4,delay:9,rule:'Requisitions consume tools. Border closures delay contracted shipments and suspend merchant spot trades.'},
 {name:'Storm',duration:12,good:1,loss:7,delay:4,rule:'High winds scatter timber, delay shipments and damage one standing enterprise if available.'}
];
let activeEvent=null,eventNumber=0,nextEvent=534;
const eventHistory=[];
function delayShipment(partner){
 const shipment=partner.shipment;
 if(activeEvent && shipment.eventId!==activeEvent.id && activeEvent.type.delay){
  const previousETA=shipment.eta;
  shipment.eta+=activeEvent.type.delay;
  if(activeEvent.type.name==='Flooding'){
   activeEvent.delays.push({partner,shipment,route:(partner.importing?'From ':'To ')+partner.name,
    cargo:partner.quantity+' '+stockNames[partner.good].toLowerCase(),previousETA,updatedETA:shipment.eta});
  }
  shipment.eventId=activeEvent.id;shipment.delayCause=activeEvent.type.name;
 }
}
function startEvent(type){
 if(activeEvent)return;
 const lost=Math.min(stock[type.good],type.loss);stock[type.good]-=lost;
 activeEvent={type,id:++eventNumber,end:minute+type.duration,delays:[]};
 for(const c of tradePartners)if(c.shipment)delayShipment(c);
 let note=stamp()+' · '+type.name+' · '+lost+' '+stockNames[type.good].toLowerCase()+' lost.';
 if(type.name==='Storm'){
  const v=ventures.find(v=>v.progress===3);
  if(v){v.damaged=true;v.progress=2;note+=' '+v.site.name+' damaged; one construction shift needed to reopen.';}
 }
 eventHistory.unshift({note,delays:activeEvent.delays,flood:type.name==='Flooding'});eventHistory.length=Math.min(6,eventHistory.length);
 addRecord('GAIA',note);nextEvent=activeEvent.end+16;
}
function duringEvent(name){return activeEvent?.type.name===name;}
function tick(){
 const completed=[];
 minute++;
 if(activeEvent && minute>=activeEvent.end){addRecord('GAIA',activeEvent.type.name+' ended.');activeEvent=null;}
 if(minute>=nextEvent)startEvent(eventTypes[eventNumber%eventTypes.length]);
 water=1.28+.52*Math.sin((minute-482)/17)+.06*Math.sin(minute/4);
 if(duringEvent("Flooding"))water=Math.max(1.65,water);
 const nowRisk=water>=1.42;
 if(nowRisk!==risk||minute===431){risk=nowRisk;bulletin++;const scout=agents.reduce((best,a,i)=>Math.hypot(a.x-.74,a.y-.43)<Math.hypot(agents[best].x-.74,agents[best].y-.43)?i:best,0);inform(scout,-1);priority=scout;addRecord('GAIA',risk?'The river rose above the ford marker.':'Water receded below the ford marker.');}
 if(minute%2===0){
  const links=edges.filter(([i,j])=>(agents[i].report===bulletin)!==(agents[j].report===bulletin));
  if(links.length){let [i,j]=links[Math.floor(random()*links.length)];if(agents[j].report===bulletin)[i,j]=[j,i];inform(j,i);priority=j;}
 }
 councilTick();
 if(priority>=0){assign(priority);priority=-1;}
 for(const [i,a] of agents.entries()){
  const dx=a.dx-a.x,dy=a.dy-a.y,d=Math.hypot(dx,dy),move=.013+(i%4)*.002;
  a.px=a.x;a.py=a.y;
  if(d<=move){
   a.x=a.dx;a.y=a.dy;
   if(++a.workMinutes>=3){
    const previous=a.goal;
    complete(i);
    completed.push({i,seq:a.seq,previous});
   }
  }else{
   a.x+=dx/d*move;a.y+=dy/d*move;
  }
 }
 if(minute%3===0)stock[0]=Math.max(0,stock[0]-2);
 if(minute%7===0)cohesion=clamp(cohesion-(risk?.7:.3),48,96);
 if(minute>527){advanceTrade();if((minute-528)%15===0)considerEnterprise();}
 forecastRun();
 history.push({stock:stock.slice(),probs:probs.slice(),council:ballots.map((votes,j)=>projectCouncil(j,votes).result),pressure:pressure.slice()});if(history.length>61)history.shift();
 return completed;
}
initCouncil();
for(let i=0;i<24;i++)assign(i);
while(minute<527)tick();

const careerPaths={
 Merchant:['Establish a dependable import house','Build a market for colony producers','Unite neighboring settlements in a trade league'],
Fisher:["Teach the next generation of river fishers","Establish a flood-season fishery","Keep fresh fish on every household table"],
Miller:["Found a school of millers","Build a mill that survives lean harvests","Keep bread affordable for every household"],
Carpenter:["Pass joinery skills to apprentices","Build durable workshops for the settlement","Equip every grower with reliable implements"],
 Carrier:['Build a depot that can provision the next generation','Establish a dependable trade road between colonies','Earn the trust of every settlement as a courier'],
 Scout:['Teach future scouts to read the river','Chart a safe passage beyond the ridge','Build a warning network that reaches every household'],
 Smith:['Found a school for apprentice smiths','Build a forge that can endure lean winters','Make reliable tools accessible to every field crew'],
 Grower:['Pass on a thriving seed collection','Build a grain commons that survives failed harvests','Bring dependable irrigation to every field'],
 Steward:['Establish public accounts the colony can trust','Build a lasting guarantee of food for every household','Teach future stewards to anticipate failed harvests'],
 Forester:['Pass a healthy working forest to the next generation','Secure winter fuel for every household','Build a sustainable partnership between woodland and forge']
};
// Founding work records precede the settlers choosing their continuing vocations.
const vocations=[
 [['Loyalty','Independence'],[0,.4,.9,.3,-.2]],
 [['Discovery','Independence'],[1,.1,.2,-.1,-.8]],
 [['Mastery','Tradition'],[.5,1,-.5,0,-.1]],
 [['Stewardship','Security'],[-.3,.6,-.4,.8,.3]],
 [['Fairness','Loyalty'],[-.2,.8,.6,.7,.4]],
 [['Stewardship','Tradition'],[.3,.2,-1,.2,-.5]],
[["Independence","Security"],[0.45,0.4,-0.65,-0.15,0.45]],
[["Mastery","Security"],[-0.3,1,-0.3,0.35,0.4]],
[["Mastery","Stewardship"],[0.6,0.8,-0.35,0.4,-0.1]],
 [["Independence","Fairness"],[.6,.45,1,-.15,-.25]]
];
const aspirationPatterns=[
 {types:['Sage','Creator','Magician','Ruler'],weights:[.5,1,.2,.1,-.1]},
 {types:['Explorer','Rebel','Hero','Innocent'],weights:[1,.2,-.3,-.4,.4]},
 {types:['Caregiver','Lover','Everyperson','Jester'],weights:[.1,.2,.8,1,.2]}
];
function traitFit(profile,weights){return weights.reduce((sum,w,k)=>sum+w*(profile.ocean[k]-50)/50,0);}
function favorite(scores){return scores.indexOf(Math.max(...scores));}
function chooseVocation(p){
 const a={};
 const job=favorite(vocations.map(([values,weights])=>traitFit(p,weights)+p.values.reduce((n,v,k)=>n+(values.includes(v)?(k===0?1.4:1):0),0)));
 a.role=roles[job];
 const task=favorite(aspirationPatterns.map(({types,weights})=>traitFit(p,weights)+(types.includes(p.archetypes[0])?1.9:0)+(types.includes(p.archetypes[1])?.8:0)));
 const aligned=p.values.filter(v=>vocations[job][0].includes(v));
 a.careerReason='Chose '+a.role.name+' after weighing personality fit across all jobs'+(aligned.length?' and the values '+aligned.join(' and '):'')+'.';
 a.ambitionReason=p.archetypes[0]+' primary, '+p.archetypes[1]+' shadow, and OCEAN scores shaped this preference.';
 a.ambition={title:careerPaths[a.role.name][task],task,target:3+Math.floor(p.ocean[1]/20),done:0,milestones:0};
 a.careerReason+=' OCEAN fit '+traitFit(p,vocations[job][1]).toFixed(2)+'.';
 const pattern=aspirationPatterns[task];
 a.ambitionReason='OCEAN fit '+traitFit(p,pattern.weights).toFixed(2)+', '+p.archetypes[0]+' primary +'+(pattern.types.includes(p.archetypes[0])?'1.9':'0')+', '+p.archetypes[1]+' shadow +'+(pattern.types.includes(p.archetypes[1])?'0.8':'0')+'.';
 return a;
}
for(const [i,a] of agents.entries())Object.assign(a,chooseVocation(profiles[i]),{newCareer:true});
recordBallots(ballots.map((votes,j)=>votes.map((_,i)=>councilSide(i,j,profiles[i]))));

for(const [i] of agents.entries())assign(i);
