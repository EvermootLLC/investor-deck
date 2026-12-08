import * as T from './vendor/three.module.min.js';
import {planet,halo,starCloud,galaxyDust} from './celestial.js';
import {spacecraft} from './fleet-models.js';
import {corridors} from './navigation.js';
import {orbitalScene,hullScene,lightRig} from './inspection.js';

const root=document.documentElement;
const vector=new T.Vector3(),direction=new T.Vector3();
const localCamera=new T.PerspectiveCamera(36,1,.1,100);
localCamera.position.z=4.4;
function surface(id,flag){
 const canvas=$(id),r=new T.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'low-power'});
 let visible=true,lost=false,width=0,height=0,dpr=0;
 const observer=new IntersectionObserver(entries=>visible=entries[0].isIntersecting);
 observer.observe(canvas);
 const enable=on=>{
  root.classList.toggle(flag,on);
  if(id==='galacticGL')$('mapTools').hidden=!on;
  if(id==='orbGL')canvas.parentElement.hidden=!on;
 };
 enable(true);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;enable(false)});
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;enable(true);width=0});
 return {r,canvas,get visible(){return visible&&!lost},draw(camera,scene,quality){
  if(!visible||lost)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const px=Math.min(devicePixelRatio,quality);
  if(w!==width||h!==height||px!==dpr){r.setPixelRatio(px);r.setSize(w,h,false);width=w;height=h;dpr=px}
  camera.aspect=w/h;camera.updateProjectionMatrix();r.render(scene,camera);
 }};
}
function dragModel(canvas){
 let yaw=0,x;canvas.onpointerdown=e=>{x=e.clientX;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(x!=null){yaw+=(e.clientX-x)*.018;x=e.clientX}};
 canvas.onpointerup=canvas.onpointercancel=()=>x=null;
 return ()=>yaw;
}
function bridge(){
 const main=surface('galacticGL','glMap');
 const scene=new T.Scene();scene.background=new T.Color(0x050910);lightRig(scene);
 const stars=starCloud(innerWidth<700?13500:24500),fullCount=stars.geometry.attributes.position.count;scene.add(galaxyDust(),stars);
 const lanes=corridors();scene.add(lanes.group);
 const survey=orbitalScene(),camera=new T.PerspectiveCamera(46,1,.1,2200);
 const center=new T.Vector2(),aim=new T.Vector2();let zoom=1,targetZoom=1,tilt=0,targetTilt=0,systemView=false;
 const labels=$('navTargets'),stage=labels.parentElement;
 function tag(name,klass,fn){
  const b=document.createElement('button');b.type='button';b.className=klass;b.setAttribute('aria-label',name);b.title=name;b.onclick=fn;labels.append(b);return b;
 }
 function focus(p){aim.set(p.x,p.y);targetZoom=1.58}
 const worlds=systems.map((s,i)=>{
  const body=planet(i,false);body.position.set(s.point[0]-187.5,167.5-s.point[1],2);body.scale.setScalar(i===10?4.8:3.7);
  const glow=halo(i===7?0xff9b5a:0x91cfff,.76);glow.position.copy(body.position);glow.scale.setScalar(20);scene.add(glow,body);
  const b=tag(s.name,'portTag',()=>{selectSystem(i);focus(body.position)});b.textContent=s.name;return {body,b};
 });
 const ships=[...fleet,localHull].map((h,k)=>{
  const body=spacecraft(k);scene.add(body);body.scale.setScalar(4.4);
  const b=tag('Inspect '+h[0],'shipTag',()=>{selectMapShip(k);focus(body.position)});b.dataset.name=h[0];
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(54),3));
  const trail=new T.Line(geometry,new T.LineBasicMaterial({color:0x91ced9,transparent:true,opacity:.72}));
  const shade=halo(0x020710,.95);shade.material.blending=T.NormalBlending;shade.renderOrder=1;
  trail.frustumCulled=false;scene.add(trail,shade);return {body,b,trail,shade};
 });
 const burst=halo(0xffcf84);scene.add(burst);let lastMessage=state.messages?.[0],burstTime=-10;
 const transmission=halo(0xffe29c);scene.add(transmission);let commTime=-8,commKey='',reverse=false;
 function place(b,p,x,y){
  vector.copy(p).project(camera);const w=main.canvas.clientWidth,h=main.canvas.clientHeight;
  b.style.transform='translate('+((vector.x+1)*w/2+x).toFixed(1)+'px,'+((1-vector.y)*h/2+y).toFixed(1)+'px)';
 }
 function overview(){systemView=false;aim.set(0,0);targetZoom=1;targetTilt=0;$('orbitalMode').textContent='System view';labels.hidden=false}
 $('resetCamera').onclick=overview;
 $('orbitalMode').onclick=()=>{if(systemView){overview();return}selectSystem(state.inspector==='system'?state.selected:(routes[state.mapHull??charter]?.b??10));systemView=true;labels.hidden=true;$('orbitalMode').textContent='Galaxy view'};
 const pointers=new Map();let distance=0,moved=false;
 const span=()=>{const [a,b]=pointers.values();return b?a.distanceTo(b):0};
 stage.addEventListener('pointerdown',e=>{if(e.target.closest('#mapTools'))return;moved=false;pointers.set(e.pointerId,new T.Vector2(e.clientX,e.clientY));distance=span()});
 stage.addEventListener('pointermove',e=>{
  const p=pointers.get(e.pointerId);if(!p)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.set(e.clientX,e.clientY);
  if(pointers.size===2){const d=span();if(distance>0)targetZoom=T.MathUtils.clamp(targetZoom*d/distance,.65,4);distance=d;moved=true}
  else if(e.shiftKey){targetTilt=T.MathUtils.clamp(targetTilt+dy*.006,-.48,.48);moved=true}
  else if(Math.abs(dx)+Math.abs(dy)>0){const scale=370/(main.canvas.clientHeight*zoom);aim.x-=dx*scale;aim.y+=dy*scale;moved=true}
 });
 for(const ev of ['pointerup','pointercancel','pointerleave'])stage.addEventListener(ev,e=>pointers.delete(e.pointerId));
 stage.addEventListener('click',e=>{if(moved&&!e.target.closest('#mapTools')){e.preventDefault();e.stopPropagation()}},true);
 main.canvas.addEventListener('wheel',e=>{e.preventDefault();targetZoom=T.MathUtils.clamp(targetZoom*Math.exp(-e.deltaY*.0015),.65,4)},{passive:false});
 const orbitCamera=localCamera.clone();
 const drawers=[];
 for(const [id,flag,create] of [['orbGL','glOrb',orbitalScene],['hullGL','glHull',hullScene]]){
  try{const view=surface(id,flag),model=create(),yaw=dragModel(view.canvas);drawers.push((t,q)=>{if(!view.visible)return;model.update(id==='orbGL'?state.selected:state.mapHull??charter,t,yaw(),0);view.draw(localCamera,model.scene,q)})}catch(e){console.warn(id,e)}
 }
 let time=0,last=0,quality=1.5,slow=0,lastHull=state.mapHull,lastSystem=state.selected;
 function frame(now){
  requestAnimationFrame(frame);if(document.hidden){last=0;return}
  const interval=reducedMotion.matches||state.paused?110:quality<.9?45:32;
  const elapsed=now-last;if(elapsed<interval)return;
  if(last&&elapsed>85&&!state.paused&&!reducedMotion.matches){if(++slow>8){quality=Math.max(.65,quality-.2);slow=0}}else slow=Math.max(0,slow-1);
  if(last&&!state.paused&&!reducedMotion.matches)time+=Math.min(.15,elapsed*.001);last=now;
  const k=state.mapHull??charter,i=state.selected;
  if(lastHull!==state.mapHull){if(ships[k].body.visible)focus(ships[k].body.position);lastHull=state.mapHull}
  if(lastSystem!==i){if(state.inspector==='system')focus(worlds[i].body.position);lastSystem=i}
  $('surveyCaption').textContent=systems[i].name+' · illustrative orbital survey';
  const ease=reducedMotion.matches?1:.19;center.lerp(aim,ease);zoom+=(targetZoom-zoom)*ease;
  tilt+=(targetTilt-tilt)*ease;
  const distance=Math.max(360,370*main.canvas.clientHeight/Math.max(1,main.canvas.clientWidth))/(2*Math.tan(23*Math.PI/180)*zoom);
  camera.position.set(center.x,center.y+distance*Math.sin(tilt),distance*Math.cos(tilt));
  camera.lookAt(center.x,center.y,0);camera.updateMatrixWorld();
  stars.geometry.setDrawRange(0,Math.floor(fullCount*Math.min(1,quality*.93)));
  stars.material.uniforms.clock.value=time;stars.material.uniforms.pixels.value=Math.min(devicePixelRatio,quality);
  lanes.update(time,Math.min(devicePixelRatio,quality),Math.min(1,quality*.9));
  worlds.forEach(({body,b},n)=>{body.rotation.y=time*.055;body.material.uniforms.clock.value=time;b.setAttribute('aria-pressed',state.inspector==='system'&&i===n);});
  ships.forEach(({body,b,trail,shade},n)=>{
   const f=state.flights.find(v=>v.route===n),local=n===fleet.length,job=state.coverJob;
   body.visible=!!f||local||n===charter&&!!state.charter;b.hidden=!body.visible;
   shade.visible=trail.visible=body.visible;if(!body.visible)return;
   body.scale.setScalar(Math.max(4.6,(n===k?7.8:6.2)*distance*2*Math.tan(23*Math.PI/180)/Math.max(1,main.canvas.clientHeight)));
   const t=local?(job?coverProgress(job):0):f?flightProgress(f):1;
   lanes.at(n,t,body.position);lanes.at(n,t>.99?t-.008:t+.008,direction).sub(body.position);if(t>.99)direction.negate();
   body.rotation.z=Math.atan2(direction.y,direction.x)-Math.PI/2;body.position.z=6;shade.position.copy(body.position);shade.position.z=2;shade.scale.setScalar(body.scale.x*6);
   body.userData.exhaust.visible=local?!!job&&!job.delivered:!!f&&!f.held;
   trail.visible=body.userData.exhaust.visible;
   if(trail.visible){
    const attr=trail.geometry.attributes.position;
    for(let j=0;j<attr.count;j++){lanes.at(n,Math.max(0,t-.075*j/(attr.count-1)),direction);attr.setXYZ(j,direction.x,direction.y,3)}
    attr.needsUpdate=true;trail.material.color.setHex(n===k?0xffd486:0x87c5dc);
   }
   b.setAttribute('aria-pressed',state.inspector!=='system'&&n===k);
  });
  const msg=state.messages?.[0],report=state.charter?.decision;
  const focusedMessage=state.messages?.find(m=>m.route===k);
  const message=systemView||state.inspector==='system'?systems[i].name+' · '+state.stock[i]+' crates · '+state.flights.filter(f=>routes[f.route].b===i).length+' inbound':
   k===charter&&report?.eris?'Bespin · '+report.eris.action:k===charter&&report?.kes?'Kes → Bespin · '+report.kes.action:
   k===fleet.length?(state.coverJob?(state.coverJob.delivered?'Cover delivered':'Local cover authorized'):'Tibanna platform · on call'):
   focusedMessage?'W'+focusedMessage.watch+' · '+fleet[k][0]+' · '+focusedMessage.type:fleet[k][0]+' · awaiting dispatch';
  const entry=report?.eris||report?.kes;
  const eventKey=entry?[state.charter.id,entry.watch,entry.action,!!report.eris].join('/'):'';
  if(eventKey!==commKey){commKey=eventKey;if(entry&&entry.watch===state.watch){commTime=time;reverse=!!report.eris}}
  const progress=(time-commTime)/2;
  transmission.visible=progress>=0&&progress<1&&!reducedMotion.matches;
  if(transmission.visible){lanes.at(charter,reverse?1-progress:progress,transmission.position);transmission.position.z=5;transmission.scale.setScalar(16)}
  const readout=$('sectorReadout');if(readout.textContent!==message)readout.textContent=message;
  if(msg&&msg!==lastMessage){lastMessage=msg;burstTime=time;lanes.at(msg.route,msg.type==='DOCKED'?1:msg.type==='BEACON CHECK'||msg.type==='HOLD'?flightProgress(state.flights.find(f=>f.id===msg.id)||{held:true}):0,burst.position);burst.position.z=4}
  const age=time-burstTime;burst.visible=age<1.6&&!reducedMotion.matches;burst.scale.setScalar(6+age*20);burst.material.opacity=Math.max(0,1-age/1.6);
  if(systemView){survey.update(i,time,center.x*.01);orbitCamera.position.z=4.4/zoom;main.draw(orbitCamera,survey.scene,quality)}
  else{main.draw(camera,scene,quality);worlds.forEach(({body,b})=>place(b,body.position,5,-15));ships.forEach(({body,b})=>{if(body.visible)place(b,body.position,-12,-12)})}
  for(const draw of drawers)draw(time,quality);
 }
 requestAnimationFrame(frame);
}
try{bridge()}catch(error){root.classList.remove('glMap','glHull','glOrb');$('mapTools').hidden=true;console.warn('Galactic renderer fallback',error)}
