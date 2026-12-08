// Illustrative day-indexed atlas activity. The northern manifest uses the workbook relief order.
(()=>{
 const data=[
  ['Trade','#e3b877'],['Banditry','#df8268'],['Culture','#c0b183'],['Faith','#abbcd4'],['Beliefs','#baa5c8'],['Loyalties','#c79284']
 ];
 const harbor={mx:443,my:536,seat:'White Harbor'};
 const corridors=[[houses[0],harbor,12,'relief grain'],[houses[5],houses[8],18,'harvest grain'],[houses[2],houses[1],6,'salt fish'],[houses[4],houses[2],8,'iron ingots'],[houses[7],houses[6],10,'red wine']];
 let inspecting=false;
 let lens=0,key='',paths=[],time=0,previous=performance.now(),lastFrame=-100;
 const layer=$('roadActivity'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const textNode=(s,x,y)=>{const el=svg('text',{x,y,class:'trafficText'});el.textContent=s;return el};
 data.forEach(([title],i)=>{const b=document.createElement('button');b.textContent=title;b.onclick=()=>{lens=i;inspecting=false;refresh()};$('lens').append(b)});
 const wagon='M-12 -5H5V3H-12ZM5 -3H10L15 1V4H5ZM-9 6a2 2 0 1 0 0-.1M4 6a2 2 0 1 0 0-.1';
 const raven='M-17 -8Q-8 -7 0 0Q5 -12 18 -10L7 -2 4 4-2 5-8 10-5 2Z';
 function refresh(){
  const day=state.day,realm=houses[state.selected],color=data[lens][1];
  key=[day,lens,state.selected].join('/');$('wagonContact').replaceChildren();layer.replaceChildren();paths=[];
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
   const plan=i===0&&lens<2?carrierDecision():null;
   const d=plan&&plan.best===plan.options[2]?'M341 390 Q365 428 378 450 L405 435 Q460 465 443 536':'M'+a.mx+' '+a.my+' Q'+((a.mx+b.mx)/2+36)+' '+((a.my+b.my)/2-42)+' '+b.mx+' '+b.my;
   const path=svg('path',{d,class:'roadThread',stroke:active?color:'#99865e','stroke-width':active?5:2,opacity:active?.95:.65});layer.append(path);
   const length=path.getTotalLength();
   for(let j=0;j<(active?3:1);j++){
    const bird=j===1||lens>=4;
    const shape=svg('path',{d:bird?raven:wagon,fill:bird?'#211e21':color,stroke:color,'stroke-width':2});
    let marker=shape;
    if(i===0&&lens<2&&!bird){
     if(j>0)continue;
     marker=svg('g',{role:'button',tabindex:0,'aria-label':'Inspect Winterfell grain caravan'});
     marker.append(svg('circle',{r:30,fill:'transparent'}),svg('circle',{r:15,fill:'#31271e',stroke:'#e9bc78','stroke-width':2}),shape);
     const inspect=()=>{inspecting=true;showCarrier();$('carrierBrief').scrollIntoView({block:'nearest'})};
     marker.onclick=inspect;marker.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();inspect()}};
     $('wagonContact').append(marker);
    }else layer.append(shape);
    paths.push({hold:plan&&j===0&&plan.best===plan.options[1]?plan.wait/plan.best.hours:0,shape:marker,path,length,offset:i*.13+j*.31,bird});
   }
   if(active){
    const ring=svg('circle',{cx:b.mx,cy:b.my,r:23,fill:'none',stroke:color,'stroke-width':3});layer.append(ring);paths.push({ring});
    if(lens===1){const mid=path.getPointAtLength(length*.53);layer.append(textNode('Ambush',mid.x+8,mid.y));}
   }
  });
  const title=[route[0].seat+' → '+route[1].seat,'Raiders on the '+route[1].seat+' road',realm.cultures[0]?.[0]||realm.realm,realm.faiths[0]?.[0]||'Regional rites','A report reaches '+target.seat,'Oaths to '+realm.name][lens];
  const report=[route[2]+' sacks of '+route[3]+' travel under seal. Ravens carry the manifest ahead.', 'Scouts report missing packhorses. The caravan waits for an escort.', 'Traveling households carry their customs from '+realm.seat+' toward '+target.seat+'.','Pilgrims leaving '+realm.seat+' bring their rites to neighboring halls.','A raven reports trouble at the crossing. The steward awaits a second witness.','Sworn riders carry a summons from '+realm.seat+'. Rival courts watch for replies.'][lens];
  $('signalType').textContent='Day '+day+' · '+['Caravan manifest','Road watch','Cultural exchange','Pilgrim road','Unconfirmed report','Sworn allegiance'][lens];
  $('signalTitle').textContent=title;$('signalReport').textContent=report;$('signalValue').textContent=lens?intensity:route[2];$('signalUnit').textContent=['sacks','risk /100','reach /100','reach /100','belief %','pull /100'][lens];
  $('pilgrimTrace').replaceChildren(...Array.from({length:48},(_,i)=>{const bar=document.createElement('i');bar.style.height=(3+Math.abs(Math.sin((day+i)*.3+lens)*Math.cos(i*.12))*11)+'px';return bar}));
 }
 function carrierDecision(){
  // Scout confidence and escort readiness are illustrative; durations start at the west landing.
  const threat=[72,16,86,57][(state.day-1)%4],wait=[2,6,9,4][(state.day-1)%4];
  const options=[
   {name:'Press on',hours:6,risk:threat,loss:5},
   {name:'Wait for escort',hours:6+wait,risk:Math.round(threat*.22),loss:3},
   {name:'Ridge detour',hours:14,risk:10,loss:2}
  ];
  for(const o of options){o.expected=12-o.risk*o.loss/100;o.score=o.expected-.14*o.hours}
  const best=options.reduce((a,b)=>a.score>=b.score?a:b);
  return {best,options,threat,wait};
 }
 function showCarrier(){
  const panel=$('carrierBrief');panel.hidden=!inspecting;if(!inspecting)return;
  const {best,options,threat,wait}=carrierDecision();
  const row=(label,format)=>'<tr><th>'+label+'</th>'+options.map(o=>'<td class="'+(o===best?'preferred':'')+'">'+format(o)+'</td>').join('')+'</tr>';
  panel.innerHTML='<header>Winterfell grain caravan <button type="button">Close</button></header><p>West landing · 12 sacks for White Harbor. Scouts put ambush risk at '+threat+'%. Escort due in '+wait+'h. The ridge bridge is open.</p><table><thead>'+row('Route',o=>o.name)+'</thead><tbody>'+row('ETA',o=>'+'+o.hours+'h')+row('Sacks¹',o=>o.expected.toFixed(1))+row('All 12',o=>(100-o.risk)+'%')+'</tbody></table><p><b>Carrier chooses '+best.name.toLowerCase()+'.</b> '+(best===options[0]?'The faster crossing outweighs the expected loss.':best===options[1]?'The escort protects the load with less delay than the ridge road.':'Waiting for protection costs too much time; the ridge preserves more grain than the ferry.')+'</p><small>¹ Expected delivery · POE estimates from the landing</small>';
  panel.querySelector('button').onclick=()=>{inspecting=false;panel.hidden=true};
 }
 function frame(now){
  if(key!==[state.day,lens,state.selected].join('/'))refresh();
  if(!document.hidden&&now-lastFrame>=65){
   if(!state.paused&&!reduced.matches)time+=Math.min(.1,(now-previous)/1000);
   lastFrame=previous=now;
   for(const v of paths){
    if(v.ring){const t=(time*.42)%1;v.ring.setAttribute('r',19+t*38);v.ring.setAttribute('opacity',1-t);continue}
    const t=(time*(v.bird?.085:.037)+v.offset)%1,progress=v.hold&&t>.35?Math.max(.35,(t-v.hold*.35)/(1-v.hold)-v.hold/(1-v.hold)*.65):t,pos=v.path.getPointAtLength(progress*v.length),ahead=v.path.getPointAtLength(Math.min(v.length,progress*v.length+1));
    v.shape.setAttribute('transform','translate('+pos.x+' '+pos.y+') rotate('+Math.atan2(ahead.y-pos.y,ahead.x-pos.x)*180/Math.PI+') scale(1.25)');
   }
  }
  requestAnimationFrame(frame);
 }
 refresh();requestAnimationFrame(frame);
})();
