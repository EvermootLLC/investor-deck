import * as T from './vendor/three.module.min.js';
import {speciesIDs,speciesBust,portraitStudio} from './species-models.js';

const dialog=$('speciesDialog'),canvas=$('portraitView'),still=$('portraitStill');
const controls=dialog.querySelector('.portraitActions');
let studio,renderer,bust,yaw=-.22,drag=null,lost=false;

function paint(){
 if(renderer&&dialog.open&&!lost){bust.rotation.y=yaw;renderer.render(studio.scene,studio.camera)}
}
function display3d(available){
 canvas.hidden=!available;controls.hidden=!available;still.hidden=available;
}
function releaseBust(){
 if(!bust)return;
 studio.scene.remove(bust);bust.geometry.dispose();bust.material.dispose();bust=null;
}
$('dossier').addEventListener('click',event=>{
 const button=event.target.closest('button[data-species]');if(!button)return;
 const name=button.dataset.species,reference=speciesGuide[name];
 $('portraitTitle').textContent=name;$('portraitTraits').textContent=reference.traits;
 $('portraitReference').href=reference.source;still.src=reference.image;still.alt=name+' portrait';
 display3d(false);dialog.showModal();yaw=-.22;
 try{
  if(!renderer){
   renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(360,360,false);studio=portraitStudio();
  }
  releaseBust();bust=speciesBust(speciesIDs[name]);studio.scene.add(bust);
  display3d(!lost);paint();
 }catch{display3d(false)}
});
$('closePortrait').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{drag=null;releaseBust()});
$('turnLeft').onclick=()=>{yaw-=Math.PI/8;paint()};
$('turnRight').onclick=()=>{yaw+=Math.PI/8;paint()};
$('turnFront').onclick=()=>{yaw=0;paint()};
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX}};
canvas.onpointermove=e=>{if(drag?.id===e.pointerId){yaw+=(e.clientX-drag.x)*.015;drag.x=e.clientX;paint()}};
canvas.onpointerup=canvas.onpointercancel=()=>{drag=null};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;display3d(false)});
canvas.addEventListener('webglcontextrestored',()=>{lost=false;if(dialog.open&&bust){display3d(true);paint()}});
