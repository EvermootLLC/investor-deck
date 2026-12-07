'use strict';
const $=id=>document.getElementById(id);
const {systems,routes}=atlas;
const key='evermoot.star-wars.galaxy.v1';
const values=['Duty','Opportunity','Caution'];
const goods=['provisions','repair parts','medical crates','machine parts','provisions','repair parts','medical crates','raw coaxium','supply crates','water'];
const reserve=i=>[4,2,6][i%3];
const duration=r=>2+Math.ceil(Math.hypot(systems[r.a].point[0]-systems[r.b].point[0],systems[r.a].point[1]-systems[r.b].point[1])/60);
function initial(){
 return {version:1,watch:0,paused:false,selected:1,stock:systems.map((_,i)=>8+i%4),flights:[],logs:systems.map(()=>[]),sequence:0};
}
function read(){
 try{const s=JSON.parse(localStorage.getItem(key));if(s?.version===1&&s.logs.length===systems.length&&systems[s.selected])return s}catch{}
 return initial();
}
let state=read();
function save(){try{localStorage.setItem(key,JSON.stringify(state));return true}catch{return false}}
function log(i,choice,why){
 const events=state.logs[i];events.unshift({watch:state.watch,choice,why});events.length=Math.min(4,events.length);
}
function dispatch(i){
 const outgoing=routes.map((r,k)=>({r,k})).filter(({r,k})=>r.a===i&&!state.flights.some(f=>f.route===k));
 if(!outgoing.length){log(i,'Reserve freight capacity','No outbound span is available. Keep the remaining crates for local demand.');return}
 outgoing.sort((u,v)=>state.stock[u.r.b]-state.stock[v.r.b]);
 const {r,k}=outgoing[0],qty=Math.min(3,state.stock[i]-reserve(i));
 if(qty<=0){log(i,'Retain local stock','The '+reserve(i)+'-crate reserve takes priority over the next outbound consignment.');return}
 state.stock[i]-=qty;
 state.flights.push({id:++state.sequence,route:k,qty,depart:state.watch,due:state.watch+duration(r),held:false});
 log(i,'Dispatch '+qty+' '+goods[k]+' to '+systems[r.b].name,'Of the available outbound spans, this destination has the lowest stores ('+state.stock[r.b]+' crates). The shipment leaves '+state.stock[i]+' in reserve.');
}
function advance(){
 state.watch++;
 const handled=new Set();
 for(const f of [...state.flights]){
  if(f.due>state.watch)continue;
  const r=routes[f.route],i=r.b;
  if(!f.held&&(handled.has(i)||(state.watch+i)%5===0)){
   f.held=true;f.due++;log(i,'Hold freight at the approach fix','The berth is occupied. '+systems[r.a].name+' freight receives a revised clearance for watch '+f.due+'.');handled.add(i);continue;
  }
  state.stock[i]+=f.qty;state.flights.splice(state.flights.indexOf(f),1);handled.add(i);
  log(i,'Clear '+f.qty+' '+goods[f.route]+' for unloading','The approach window is open. The port has taken custody of the shipment from '+systems[r.a].name+'.');
 }
 systems.forEach((_,i)=>{
  if((state.watch+i)%3===0)state.stock[i]=Math.max(0,state.stock[i]-2);
  if((state.watch+i)%4===0)state.stock[i]+=3;
  if(!handled.has(i)&&(state.watch+i)%3===1)dispatch(i);
 });
 save();render();
}
const svg=(tag,attrs)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el};
for(let i=1;i<=170;i++){
 const x=(i*147.753)%375,y=(i*i*11.413)%335;
 $('stars').append(svg('circle',{cx:x,cy:y,r:i%9===0?1:.55,fill:'#c0dae5',opacity:.25+i%6/10}));
}
const spans=routes.map(r=>{
 const [x1,y1]=systems[r.a].point,[x2,y2]=systems[r.b].point;
 const l=svg('line',{x1,y1,x2,y2,'stroke-width':1,'stroke-dasharray':r.kind==='Optional charter'?'3 4':'none'});
 $('lanes').append(l);return l;
});
const nodes=systems.map((s,i)=>{
 const [x,y]=s.point,g=svg('g',{class:'node',role:'button',tabindex:0,'aria-label':'Inspect '+s.name});
 const marker=svg('circle',{cx:x,cy:y,r:4,stroke:'#afd6d7'}),label=svg('text',{x:x+(x>270?-8:8),y:y-7,'text-anchor':x>270?'end':'start'});
 label.textContent=s.name;const width=34+s.name.length*6;
 g.append(svg('rect',{x:x>270?x+17-width:x-17,y:y-21,width,height:42,fill:'transparent'}),marker,label);
 const pick=()=>{state.selected=i;save();render()};
 g.onclick=pick;g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}};
 $('nodes').append(g);return {g,marker};
});
function line(parent,text,strong=false){const p=document.createElement('p');if(strong){const b=document.createElement('strong');b.textContent=text;p.append(b)}else p.textContent=text;parent.append(p)}
function render(){
 const i=state.selected,s=systems[i];
 $('clock').textContent='WATCH '+String(state.watch).padStart(3,'0');$('pause').textContent=state.paused?'Resume':'Pause';
 $('system').textContent=s.name;$('systemID').textContent=s.id.toUpperCase();
 $('port').textContent=s.port||'Orbital freight interchange';
 $('stocks').textContent=state.stock[i]+' crates on hand · '+reserve(i)+' preferred reserve';
 $('factions').textContent=s.factions.map(f=>f[0]+' ('+f[1]+')').join(' · ');
 nodes.forEach(({g,marker},n)=>{g.setAttribute('aria-pressed',n===i);marker.setAttribute('fill',n===i?'#ffcf75':'#568c99');marker.setAttribute('r',n===i?6:4)});
 $('ships').replaceChildren();
 spans.forEach((l,k)=>{const r=routes[k];l.setAttribute('stroke',r.a===i||r.b===i?'#cfab68':'#3a6575')});
 for(const f of state.flights){
  const r=routes[f.route],[x,y]=systems[r.a].point,[endX,endY]=systems[r.b].point;
  const progress=Math.min(.94,(state.watch-f.depart+.3)/(f.due-f.depart));
  const px=x+(endX-x)*progress,py=y+(endY-y)*progress;
  $('ships').append(svg('path',{d:'M0 -3 3 0 0 3 -3 0Z',transform:'translate('+px+' '+py+')',fill:'#f7d68f'}));
 }
 const pane=$('decisions');pane.replaceChildren();
 line(pane,s.actor+' · port dispatcher',true);line(pane,s.factions[0][0]+' liaison · '+values[i%3]+' · reserve target '+reserve(i));
 for(const e of state.logs[i].slice(0,2)){line(pane,'W'+e.watch+' · '+e.choice,true);line(pane,e.why)}
 const open=new Set([...$('routes').querySelectorAll('details[open]')].map(d=>d.dataset.id));$('routes').replaceChildren();
 routes.forEach((r,k)=>{
  if(r.a!==i&&r.b!==i)return;
  const f=state.flights.find(f=>f.route===k),d=document.createElement('details'),summary=document.createElement('summary');
  d.dataset.id=r.id;d.open=open.has(r.id);
  summary.textContent=r.name+' · '+(r.a===i?'to '+systems[r.b].name:'from '+systems[r.a].name);
  d.append(summary);line(d,r.kind+' · '+r.use);line(d,'Navigation: '+r.nav);line(d,'Passage: '+r.authority);
  line(d,f?f.qty+' '+goods[k]+' · '+(f.held?'Holding':'In transit')+' · ETA watch '+f.due:'No active consignment');$('routes').append(d);
 });
}
function seedActivity(){
 systems.forEach((s,i)=>log(i,'Review local obligations','Opening stock is '+state.stock[i]+' crates. '+s.actor+' reserves '+reserve(i)+' before releasing freight.'));
 advance();
}
$('world').onchange=()=>{
 if(!save()){alert('Unable to save Star Wars in this browser. Your session is still open.');$('world').value='./';return}
 location.assign($('world').value);
};
$('step').onclick=advance;
$('pause').onclick=()=>{state.paused=!state.paused;save();render()};
$('restart').onclick=()=>{if(confirm('Restart Star Wars? This resets its systems, cargo and decision history.')){state=initial();seedActivity()}};
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
if(state.watch===0)seedActivity();else render();
setInterval(()=>{if(!state.paused&&!document.hidden)advance()},6500);
