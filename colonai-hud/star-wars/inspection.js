import * as T from './vendor/three.module.min.js';
import {planet,stellarSurface,halo} from './celestial.js';
import {spacecraft} from './fleet-models.js';

export function lightRig(scene){
 scene.add(new T.HemisphereLight(0xe6f3ff,0x4f483f,1.65));
 const lamp=new T.DirectionalLight(0xffe4bb,3.4);lamp.position.set(-4,5,7);scene.add(lamp);
 const rim=new T.DirectionalLight(0x68b9ea,1.7);rim.position.set(4,-1,-2);scene.add(rim);
}
function circle(radius,color,opacity){
 const pts=Array.from({length:144},(_,i)=>new T.Vector3(radius*Math.cos(i*Math.PI/72),radius*Math.sin(i*Math.PI/72),0));
 return new T.LineLoop(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color,transparent:true,opacity}));
}
export function orbitalScene(){
 const scene=new T.Scene();lightRig(scene);
 const globeGroup=new T.Group(),orbits=new T.Group();scene.add(globeGroup,orbits);
 const globes=systems.map((_,i)=>planet(i));globeGroup.add(...globes);
 const ring=circle(1.52,0x78bdd8,.48);ring.rotation.set(1.15,.08,-.27);orbits.add(ring);
 const ring2=circle(1.9,0x597f93,.28);ring2.rotation.copy(ring.rotation);orbits.add(ring2);
 const moon=new T.Mesh(new T.SphereGeometry(.088,16,10),new T.MeshStandardMaterial({color:0xafa99b}));ring.add(moon);
 const station=new T.Group();const city=new T.Mesh(new T.ConeGeometry(.17,.075,32),new T.MeshStandardMaterial({color:0xb5c8c9}));city.rotation.x=Math.PI;station.add(city);
 const tower=new T.Mesh(new T.CylinderGeometry(.022,.032,.12,6),city.material);tower.position.y=.035;station.add(tower);ring.add(station);
 const sun=stellarSurface(),shine=halo(0xffc47e),twin=sun.clone();scene.add(sun,shine,twin);
 sun.position.set(-1.95,.78,-2);sun.scale.setScalar(.115);shine.position.copy(sun.position);shine.scale.setScalar(1.3);
 twin.position.set(-1.62,.68,-2.1);twin.scale.setScalar(.075);
 function update(i,t,yaw){
  globes.forEach((g,k)=>g.visible=k===i);const g=globes[i];g.rotation.set(.12,t*.043+yaw,-.16);g.material.uniforms.clock.value=t;
  moon.visible=i===10||i===0;moon.position.set(1.52*Math.cos(t*.12),1.52*Math.sin(t*.12),0);
  station.visible=[0,1,4,5,6,9,10].includes(i);station.position.set(1.52*Math.cos(t*.085+1.7),1.52*Math.sin(t*.085+1.7),0);
  twin.visible=i===11;sun.material.uniforms.clock.value=t;
 }
 return {scene,update};
}
export function hullScene(){
 const scene=new T.Scene();lightRig(scene);
 const hulls=[...fleet,localHull].map((_,i)=>spacecraft(i));scene.add(...hulls);
 const grid=new T.GridHelper(6,18,0x274658,0x182b36);grid.rotation.x=.9;grid.position.z=-1.15;scene.add(grid);
 const sweep=circle(1.54,0x76e1d1,.55);scene.add(sweep);
 const cells=new T.InstancedMesh(new T.BoxGeometry(.15,.085,.1),new T.MeshBasicMaterial({color:0xf7c77c}),12);
 for(let n=0;n<12;n++)cells.setMatrixAt(n,new T.Matrix4().makeTranslation(-.87+n*.16,-1.33,.16));
 cells.count=0;scene.add(cells);
 const scan=new T.Mesh(new T.PlaneGeometry(3.05,.12),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 uv0;void main(){float a=(1.-abs(uv0.x*2.-1.))*(1.-uv0.y);gl_FragColor=vec4(.38,.84,.91,a*.39);}'
 }));scan.position.z=1.;scene.add(scan);
 function update(i,t,yaw,pitch){
  hulls.forEach((g,k)=>g.visible=k===i);const g=hulls[i];g.rotation.set(-.59+pitch,.28*Math.sin(t*.27),yaw+t*.15-.54);
  const f=state.flights.find(v=>v.route===i);g.userData.exhaust.visible=!!f&&!f.held||i===fleet.length&&!!state.coverJob&&!state.coverJob.delivered;
  cells.count=Math.min(12,f?.qty??(i===fleet.length&&state.coverJob&&!state.coverJob.delivered?state.coverJob.qty:0));
  scan.position.y=Math.sin(t*.85)*1.2;
  sweep.rotation.set(.96,.24,.2);sweep.position.y=Math.sin(t*.85)*.62;
 }
 return {scene,update};
}
