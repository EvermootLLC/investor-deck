// Illustrative day-indexed atlas activity. The northern manifest uses the workbook relief order.
(()=>{
 const data=[
  ['Trade','#e3b877'],['Banditry','#df8268'],['Culture','#c0b183'],['Faith','#abbcd4'],['Beliefs','#baa5c8'],['Loyalties','#c79284']
 ];
 const harbor={mx:443,my:536,seat:'White Harbor'};
 const corridors=[[houses[0],harbor,12,'relief grain'],[houses[5],houses[8],18,'harvest grain'],[houses[2],houses[1],6,'salt fish'],[houses[4],houses[2],8,'iron ingots'],[houses[7],houses[6],10,'red wine']];
 let inspecting=false;
 let lens=data[state.lens]?state.lens:0,key='',paths=[],time=0,previous=performance.now(),lastFrame=-100;
 const layer=$('roadActivity'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const textNode=(s,x,y)=>{const el=svg('text',{x,y,class:'trafficText'});el.textContent=s;return el};
 data.forEach(([title],i)=>{const b=document.createElement('button');b.textContent=title;b.onclick=()=>{state.lens=lens=i;inspecting=false;refresh();save()};$('lens').append(b)});
 function refresh(){
  const day=state.day,realm=houses[state.selected],color=data[lens][1];
  lastFrame=-100;key=[day,lens,state.selected].join('/');$('wagonContact').replaceChildren();layer.replaceChildren();paths=[];
  Array.from($('lens').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===lens));
  showCarrier();
  const local=corridors.filter(c=>c[0]===realm||c[1]===realm);
  const route=local.length?local[(day-1)%local.length]:corridors[(day-1)%corridors.length];
  const contacts=houses.filter(h=>h!==realm);
  const target=contacts[Math.floor((day-1)/3)%contacts.length];
  const network=lens<2?corridors:[[realm,target],[realm,contacts[(contacts.indexOf(target)+2)%contacts.length]]];
  const intensity=38+(day*7+state.selected*13+lens*9)%53;
  network.forEach(([a,b],i)=>{
   const active=lens>=2||a===route[0]&&b===route[1];
   if(i===0&&lens<2)return;
   const d='M'+a.mx+' '+a.my+' Q'+((a.mx+b.mx)/2+36)+' '+((a.my+b.my)/2-42)+' '+b.mx+' '+b.my;
   const path=svg('path',{d,class:'roadThread',stroke:active?color:'#99865e','stroke-width':active?5:2,opacity:active?.95:.65});layer.append(path);
   const length=path.getTotalLength();
   for(let j=0;j<(active?3:1);j++){
    const bird=j===1||lens>=4;
    const shape=miniature(bird?'Raven':'Caravan',48);
    layer.append(shape);
    paths.push({shape,path,length,offset:i*.13+j*.31,bird});
   }
   if(active){
    const ring=svg('circle',{cx:b.mx,cy:b.my,r:23,fill:'none',stroke:color,'stroke-width':3});layer.append(ring);paths.push({ring});
    if(lens===1){const mid=path.getPointAtLength(length*.53);layer.append(textNode('Ambush',mid.x+8,mid.y));}
   }
  });
  const title=[route[0].seat+' → '+route[1].seat,'Raiders on the '+route[1].seat+' road',realm.cultures[0]?.[0]||realm.realm,realm.faiths[0]?.[0]||'Regional rites','A report reaches '+target.seat,'Oaths to '+realm.name][lens];
  const report=[route[2]+' sacks of '+route[3]+' travel under seal. Ravens carry the manifest ahead.', 'Scouts watch the crossing. The northern manifest tracks the carrier’s response.', 'Traveling households carry their customs from '+realm.seat+' toward '+target.seat+'.','Pilgrims leaving '+realm.seat+' bring their rites to neighboring halls.','A raven reports trouble at the crossing. The steward awaits a second witness.','Sworn riders carry a summons from '+realm.seat+'. Rival courts watch for replies.'][lens];
  $('signalType').textContent='Day '+day+' · '+['Caravan manifest','Road watch','Cultural exchange','Pilgrim road','Unconfirmed report','Sworn allegiance'][lens];
  $('signalTitle').textContent=title;$('signalReport').textContent=report;$('signalValue').textContent=lens?intensity:route[2];$('signalUnit').textContent=['sacks','risk /100','reach /100','reach /100','belief %','pull /100'][lens];
  $('pilgrimTrace').replaceChildren(...Array.from({length:48},(_,i)=>{const bar=document.createElement('i');bar.style.height=(3+Math.abs(Math.sin((day+i)*.3+lens)*Math.cos(i*.12))*11)+'px';return bar}));
 }
 function carrierDecision(day=state.day){
  // Scout confidence and escort readiness are illustrative; durations start at the west landing.
  const threat=[72,16,86,57][Math.floor((day-1)/2)%4],wait=[2,6,9,4][Math.floor((day-1)/2)%4];
  const options=[
   {name:'Press on',hours:6,risk:threat,loss:5},
   {name:'Wait for escort',hours:6+wait,risk:Math.round(threat*.22),loss:3},
   {name:'Ridge detour',hours:14,risk:10,loss:2}
  ];
  for(const o of options){o.expected=12-o.risk*o.loss/100;o.score=o.expected-.14*o.hours}
  const best=options.reduce((a,b)=>a.score>=b.score?a:b);
  return {best,options,threat,wait};
 }
 // Each two-day manifest has a fixed scout report, decision and delivery roll.
 const runId=day=>Math.floor((day-1)/2);
 const stock=state.whiteHarbor??={sacks:36,lastRun:-1,received:0};
 function settle(day){
  const run=runId(day);
  if(stock.lastRun>=run)return;
  const {best}=carrierDecision(day);
  const roll=((run+1)*37+19)%100;
  stock.received=12-(roll<best.risk?best.loss:0);
  stock.sacks+=stock.received;stock.lastRun=run;
  record('White Harbor received '+stock.received+' sacks from Winterfell via '+best.name.toLowerCase()+'.',[0]);
  save();
 }
 window.settleGrainRun=day=>{if(day%2===0)settle(day)};
 const overlay=svg('g',{});$('wagonContact').after(overlay);
 const makeRoad=(d,color,width)=>svg('path',{d,stroke:color,'stroke-width':width,fill:'none','pointer-events':'none'});
 const approach=makeRoad('M341 390 Q345 435 377 457','#d9ba7d',3);
 const crossing=makeRoad('M377 457 Q413 472 443 536','#e5c578',4);
 const ridge=makeRoad('M377 457 Q392 451 405 435 Q464 469 443 536','#e5c578',4);
 const threatMark=makeRoad('M383 462 Q400 467 418 493','#ad5847',10);
 threatMark.setAttribute('stroke-dasharray','3 6');
 const wagon=svg('g',{role:'button',tabindex:0,'aria-label':'Inspect Winterfell grain caravan'});
 const inspect=()=>{inspecting=true;showCarrier();$('carrierBrief').scrollIntoView({block:'nearest'})};
 wagon.onclick=inspect;wagon.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();inspect()}};
 wagon.append(svg('circle',{r:55,fill:'transparent'}),miniature('Caravan',58));
 const caption=svg('text',{class:'grainCaption','pointer-events':'none'});
 overlay.append(approach,threatMark,crossing,ridge,wagon,caption);
 const lengths=new Map([approach,crossing,ridge].map(path=>[path,path.getTotalLength()]));
 let lastDraw='',lastStatus='';
 function drawGrain(){
  const run=runId(state.day),hour=((state.day-1)%2+fraction)*24;
  const tick=run+'/'+Math.floor(hour*(reduced.matches?1:60));
  if(lastDraw===tick)return;lastDraw=tick;
  const {best,options,wait}=carrierDecision();
  const escort=best===options[1],detour=best===options[2];
  const arrival=15+best.hours;
  if(hour>=arrival)settle(state.day);
  const delivered=stock.lastRun===run;
  const warned=hour>=12||delivered,chosen=hour>=15||delivered;
  const path=chosen?(detour?ridge:crossing):approach;
  const departure=15+(escort?wait:0);
  const progress=delivered?1:chosen?Math.max(0,(hour-departure)/(arrival-departure)):Math.min(1,hour/12);
  const length=lengths.get(path),at=length*progress;
  const pos=path.getPointAtLength(at),tangent=path.getPointAtLength(Math.max(0,at-1)),ahead=path.getPointAtLength(Math.min(length,at+1));
  wagon.setAttribute('transform','translate('+pos.x+' '+pos.y+') rotate('+Math.atan2(ahead.y-tangent.y,ahead.x-tangent.x)*180/Math.PI+')');
  approach.setAttribute('opacity',warned?.24:.7);
  threatMark.setAttribute('opacity',warned&&!delivered?.85:0);
  for(const road of [ridge,crossing]){
   const visible=chosen&&road===path;
   road.setAttribute('opacity',visible?(delivered?.3:.95):.12);
   if(visible){
    const length=lengths.get(road);
    road.setAttribute('stroke-dasharray',length+' '+length);
    road.setAttribute('stroke-dashoffset',length*(1-Math.min(1,(hour-15)/2))*(delivered?0:1));
   }else{
    road.setAttribute('stroke-dasharray','5 8');road.setAttribute('stroke-dashoffset',0);
   }
  }
  const status=delivered?'+'+stock.received+' sacks':!warned?'Relief grain':!chosen?'Scouts warn':escort&&hour<departure?'Await escort':detour?'Ridge road':escort?'Under escort':'Press on';
  caption.setAttribute('x',pos.x+24);caption.setAttribute('y',pos.y-24);caption.textContent=status;
  const summary='Winterfell grain · '+status+' · White Harbor '+stock.sacks+' sacks';
  if(lastStatus!==summary){$('grainStatus').textContent=summary;lastStatus=summary}
 }
 function showCarrier(){
  const panel=$('carrierBrief');panel.hidden=!inspecting;if(!inspecting)return;
  const {best,options,threat,wait}=carrierDecision();
  const row=(label,format)=>'<tr><th>'+label+'</th>'+options.map(o=>'<td class="'+(o===best?'preferred':'')+'">'+format(o)+'</td>').join('')+'</tr>';
  panel.innerHTML='<header>Winterfell grain caravan <button type="button">Close</button></header><p>West landing · 12 sacks for White Harbor. Scouts put ambush risk at '+threat+'%. Escort due in '+wait+'h. The ridge bridge is open.</p><table><thead>'+row('Route',o=>o.name)+'</thead><tbody>'+row('ETA',o=>'+'+o.hours+'h')+row('Sacks¹',o=>o.expected.toFixed(1))+row('All 12',o=>(100-o.risk)+'%')+'</tbody></table><p><b>Carrier chooses '+best.name.toLowerCase()+'.</b> '+(best===options[0]?'The faster crossing outweighs the expected loss.':best===options[1]?'The escort protects the load with less delay than the ridge road.':'Waiting for protection costs too much time; the ridge preserves more grain than the ferry.')+'</p><small>¹ Expected delivery · POE estimates from the landing</small>';
  panel.querySelector('button').onclick=()=>{inspecting=false;panel.hidden=true};
 }
 function frame(now){
  drawGrain();
  if(key!==[state.day,lens,state.selected].join('/'))refresh();
  if(!document.hidden&&(lastFrame<0||!state.paused&&!reduced.matches)){
   if(!state.paused&&!reduced.matches)time+=Math.min(.1,(now-previous)/1000);
   lastFrame=previous=now;
   for(const v of paths){
    if(v.ring){const t=(time*.42)%1;v.ring.setAttribute('r',19+t*38);v.ring.setAttribute('opacity',1-t);continue}
    const t=(time*(v.bird?.085:.037)+v.offset)%1,progress=t,pos=v.path.getPointAtLength(progress*v.length),ahead=v.path.getPointAtLength(Math.min(v.length,progress*v.length+1));
    v.shape.setAttribute('transform','translate('+pos.x+' '+pos.y+') rotate('+Math.atan2(ahead.y-pos.y,ahead.x-pos.x)*180/Math.PI+') scale(1.25)');
   }
  }
  requestAnimationFrame(frame);
 }
 refresh();requestAnimationFrame(frame);
})();
