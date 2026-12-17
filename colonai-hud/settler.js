'use strict';
let mapFocus=false;
let nearbySettlers=[];
let mapPins=[];
const taskEffects={
 'Load grain':['Load','At storehouse','Reach the storehouse to take the next assignment.'],
 'Haul the grain':['Haul','At fields','Reach the barley fields to continue the grain run.'],
 'Deliver to the hall':['Deliver','At hall','Reach the council hall for the handoff.'],
 'Reroute via the ridge':['Reroute','Dry cargo','Reach the ridge with the cargo dry.'],
 'Inspect the river':['Inspect','River report','Observe the current river state at the bank.'],
 'Walk the ridge':['Patrol','Ridge reached','Reach the ridge patrol point.'],
 'Report to the hall':['Report','At hall','Return to the hall for the next assignment.'],
 'Relay the flood warning':['Relay','At hall','Reach the hall carrying the flood warning.'],
 'Shape tool heads':['Forge','Tools +2','Consume 2 timber and add 2 tools to stores.'],
 'Collect charcoal':['Collect','At stores','Reach the stores for the next forge assignment.'],
 'Deliver tools':['Deliver','At fields','Reach the fields for the tool handoff.'],
 'Gather barley':['Harvest','Grain +4','Add 4 grain to the store ledger.'],
 'Store the harvest':['Store','At stores','Reach the storehouse with the harvest.'],
 'Check irrigation':['Inspect','River report','Observe the current river state at irrigation.'],
 'Move grain to cover':['Shelter','Grain +1','Secure one sack and add 1 grain to stores.'],
 'Audit the stores':['Audit','At stores','Reach the depot to inspect its stores.'],
 'Distribute rations':['Ration','Rations +6','Use 3 grain to produce 6 rations.'],
 'Inspect the crop':['Inspect','At fields','Reach the fields for the crop inspection.'],
 'Mill emergency rations':['Mill','Rations +6','Use 3 grain to produce 6 emergency rations.'],
 'Gather timber':['Gather','Timber +3','Add 3 timber to stores.'],
 'Stack cut logs':['Stack','At stores','Reach the timber stack at the storehouse.'],
 'Supply the forge':['Supply','At forge','Reach the forge for the supply handoff.'],
 'Restock the timber yard':['Restock','Timber +3','Add 3 timber to stores.']
};
const specialSlot={'Reroute via the ridge':1,'Relay the flood warning':2,'Move grain to cover':1,'Mill emergency rations':1,'Restock the timber yard':0};
function workEffect(goal){
 if(duringEvent('Drought') && goal==='Gather barley')return ['Harvest','Grain +2','Drought limits this harvest to two grain.'];
 if(duringEvent('Drought') && roles.find(r=>r.name==='Fisher').goals.some(([g])=>g===goal))return ['Fish','Rations +1','Drought limits this shift to one ration.'];
 if(duringEvent('War') && ['Sell surplus','Buy supplies'].includes(goal))return ['Wait','Border closed','Spot trades are suspended until the border reopens.'];
 if(goal==='Buy supplies')return ['Buy','Import','Buy two units from a trading partner if goods and treasury funds are available.'];
 if(goal==='Sell surplus')return ['Sell','Export','Sell two surplus grain while reserving the next contracted shipment.'];
 if(goal==='Broker a delivery')return ['Broker','Earlier ETA','Bring a pending shipment forward by up to four minutes.'];
 const recipe=craftRecipes[goal];
 if(recipe){
  if(recipe.input>=0 && stock[recipe.input]<recipe.cost)return ['Wait','Shortage','Insufficient '+stockNames[recipe.input].toLowerCase()+' for this assignment.'];
  return ['Work',stockNames[recipe.out]+' +'+recipe.yield,(recipe.cost?'Use '+recipe.cost+' '+stockNames[recipe.input].toLowerCase()+' to add ':'Add ')+recipe.yield+' '+stockNames[recipe.out].toLowerCase()+' to colony stores.'];
 }
 if(goal.startsWith('Build '))return ['Build','Construction','Finish one of three construction shifts.'];
 if(goal.startsWith('Operate '))return ['Produce','Wholesale','Sell four units to colony stores if inputs and treasury funds are available.'];
 if(goal==='Shape tool heads' && stock[1]<2)return ['Forge','No timber','Insufficient timber to forge tools.'];
 if((goal==='Distribute rations'||goal==='Mill emergency rations') && stock[3]<3)return [taskEffects[goal][0],'No grain','Insufficient grain to produce rations.'];
 return taskEffects[goal];
}
function selectedDecision(){
 const a=agents[selected],motion=motions[a.focus],side=motion.acts.indexOf(a.goal);
 if(side!==-1)return {motion:a.focus,side,summary:'If '+motion.sides[side]+' passes: '+councilScenarios[a.focus].effects[side]+' ('+councilScenarios[a.focus].odds[side][side]+'%).'};
 if(a.goal==='Reroute via the ridge')return {route:1,summary:'Ridge route → on time '+odds[1][0]+'%, delayed '+odds[1][1]+'%, loss '+odds[1][2]+'%.'};
 const goals=a.role.goals.map(([goal])=>goal);
 if(!goals.includes(a.goal))goals[specialSlot[a.goal]??0]=a.goal;
 const row=goals.indexOf(a.goal);
 return {goals,row,summary:workEffect(a.goal)[2]};
}
let selectedReport=null;
function selectSettler(i,near=[],report=null){
 selectedReport=report;
 selected=i;mapFocus=true;activeMotion=-1;switchedVote=-1;nearbySettlers=near;
 renderNearby();showAgent();renderCouncil();renderLanes();renderProjection();paintPlots();
 drawMap(elapsed,phase);drawTree(elapsed);
}
function renderNearby(){
 const wrap=$('nearby');wrap.replaceChildren();wrap.hidden=nearbySettlers.length<2;
 if(wrap.hidden)return;
 const label=document.createElement('small');label.textContent='Nearby';wrap.append(label);
 nearbySettlers.forEach(i=>{
  const b=document.createElement('button');b.textContent=agents[i].name;b.setAttribute('aria-pressed',String(i===selected));
  b.onclick=()=>selectSettler(i,nearbySettlers);wrap.append(b);
 });
}
function renderMapCard(){
 $('mapCard').hidden=!mapFocus;if(!mapFocus)return;
 const a=agents[selected];
 $('mapName').textContent=a.name+' · '+a.role.name;
 for(const key of ['race','culture','faith'])$('map-'+key).textContent=a[key];
 $('map-wealth').textContent=a.wealth+' coins';
 const r=selectedReport,detail=$('reportDetail');
 detail.hidden=!r;
 if(r){
  const choice=!r.after?'Awaiting decision':r.without===r.after?'Unchanged · '+r.after:r.without+' → '+r.after;
  detail.textContent=[
   r.time+' · '+agents[r.from].name+' → '+a.name+' · '+(r.high?'Flood warning':'Ford clear'),
   'Without report → with report: '+choice,
   r.outcome||(a.pendingReport===r?'In progress':'No completion recorded')
  ].join('\n');
 }
 $('mapDecision').textContent=a.goal;
 $('mapImpact').textContent=selectedDecision().summary;
}
function releaseFocus(){
 mapFocus=false;$('mapRoster').value='';nearbySettlers=[];renderNearby();renderMapCard();
 renderProjection();paintPlots();drawTree(elapsed);drawMap(elapsed,phase);
}
function drawWorkTree(c,w,h,decision,t){
 const x1=7,x2=Math.round(w*.16),x3=x2+(w<280?46:76),x4=Math.round(w*.59);
 const ys=[.18,.49,.80].map(n=>h*n);
 decision.goals.forEach((goal,i)=>{
  const [verb,outcome]=workEffect(goal),on=i===decision.row,y=ys[i],color=on?'#f6cc78':'#797c71';
  c.strokeStyle=on?color:'#494b40';c.lineWidth=on?2.8:1;c.setLineDash(on?[]:[2,3]);
  c.beginPath();c.moveTo(x1,h/2);c.bezierCurveTo(x2*.65,h/2,x2*.55,y,x2,y);c.stroke();
  c.beginPath();c.moveTo(x3,y);c.lineTo(x4,y);c.stroke();c.setLineDash([]);
  dot(c,x2,y,on?3:1.8,color);dot(c,x4,y,on?3:1.8,color);
  if(on)dot(c,x3+(x4-x3)*(t*.55%1),y,2.5,'#fff3c8');
  c.fillStyle=color;c.font=(on?'bold ':'')+(w<280?'10':'12')+'px monospace';c.fillText(verb,x2+5,y+3);c.fillText(outcome,x4+6,y+3);
 });
 dot(c,x1,h/2,3,'#e1c189');
}
// Draw and pick each settler at the same interpolated simulation position.
// Nearby selection handles overlapping markers without moving them apart.
function settlePins(w,h,blend){
 return agents.map((a,i)=>({
  i,
  x:((a.px??a.x)*(1-blend)+a.x*blend)*w,
  y:((a.py??a.y)*(1-blend)+a.y*blend)*h
 }));
}
function drawSettlers(c,w,h,t,blend){
 mapPins=settlePins(w,h,blend);
 const focus=mapPins[selected],a=agents[selected];
 c.setLineDash([3,4]);stroke(c,[[focus.x,focus.y],[a.dx*w,a.dy*h]],'#b4dec9a0',1.2);c.setLineDash([]);
 const ordered=mapPins.filter(p=>p.i!==selected).concat(focus);
 for(const p of ordered){
  const on=p.i===selected;
  c.save();c.translate(p.x,p.y);
  if(on){c.beginPath();c.arc(0,0,10+.6*Math.sin(t*2),0,2*Math.PI);c.strokeStyle='#a8eed4';c.lineWidth=2;c.stroke();}
  c.fillStyle=on?'#92dfc4':'#d4aa61';c.strokeStyle='#14140f';c.lineWidth=2;
  c.beginPath();c.moveTo(-5,6);c.quadraticCurveTo(-5,-3,0,-3);c.quadraticCurveTo(5,-3,5,6);c.closePath();c.fill();c.stroke();
  dot(c,0,-4,4.2,'#17160f');dot(c,0,-4,2.8,on?'#defbed':'#ffdfa2');
  c.restore();
 }
 if(mapFocus){
  c.font='bold 11px monospace';
  const width=c.measureText(a.name).width+10;
  const x=clamp(focus.x-width/2,2,w-width-2);
  const y=focus.y>28?focus.y-28:focus.y+12;
  c.fillStyle='#111812ed';c.fillRect(x,y,width,15);
  c.fillStyle='#baf1d8';c.fillText(a.name,x+5,y+11);
 }
}
