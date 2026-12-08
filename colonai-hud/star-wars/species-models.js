// Front faces +Z. Cross sections set the silhouette, cheek planes and jaw of each bust.
import * as T from './vendor/three.module.min.js';

export const speciesIDs={'Human':'human','Twi’lek':'twilek','Jawa':'jawa','Rodian':'rodian','Sullustan':'sullustan','Tusken':'tusken','Duros':'duros','Pyke':'pyke','Ugnaught':'ugnaught'};

export function speciesBust(id){
 const positions=[],colors=[],tint=new T.Color();
 function add(shape,color,x=0,y=0,z=0,sx=1,sy=1,sz=1,rz=0,rx=0){
  shape.scale(sx,sy,sz);shape.rotateX(rx);shape.rotateZ(rz);shape.translate(x,y,z);
  const g=shape.index?shape.toNonIndexed():shape,p=g.attributes.position;tint.set(color);
  for(let j=0;j<p.count;j++){positions.push(p.getX(j),p.getY(j),p.getZ(j));colors.push(tint.r,tint.g,tint.b)}
  if(g!==shape)g.dispose();shape.dispose();
 }
 const oval=(c,x,y,z,w,h,d,rz=0)=>add(new T.SphereGeometry(1,14,10),c,x,y,z,w,h,d,rz);
 function shell(c,rows,n=14){
  const vertices=[],indices=[];
  for(const [y,w,d,z=0] of rows)for(let j=0;j<n;j++){
   const a=2*Math.PI*j/n;vertices.push(w*Math.sin(a),y,z+d*Math.cos(a));
  }
  for(let r=1;r<rows.length;r++)for(let j=0;j<n;j++){
   const a=(r-1)*n+j,b=(r-1)*n+(j+1)%n;indices.push(a,b,a+n,b,b+n,a+n);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);add(g,c);
 }
 function cord(c,points,radii,n=8){
  const verts=[],ix=[],path=points.map(p=>new T.Vector3(...p));
  for(let j=0;j<path.length;j++){
   const axis=path[Math.min(j+1,path.length-1)].clone().sub(path[Math.max(0,j-1)]).normalize();
   const basis=new T.Vector3(Math.abs(axis.z)>.85?1:0,0,Math.abs(axis.z)>.85?0:1).cross(axis).normalize();
   const other=axis.clone().cross(basis);
   for(let s=0;s<n;s++){
    const a=s*2*Math.PI/n,v=path[j].clone().addScaledVector(basis,radii[j]*Math.cos(a)).addScaledVector(other,radii[j]*Math.sin(a));verts.push(v.x,v.y,v.z);
    if(j){const i=(j-1)*n+s,k=(j-1)*n+(s+1)%n;ix.push(i,k,i+n,k,k+n,i+n)}
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(ix);add(g,c);
 }
 const skin={human:0x955d46,twilek:0x4aa991,rodian:0x629653,sullustan:0xc29981,duros:0x508f91,pyke:0x899e92,ugnaught:0xc58d74}[id];
 const cloth={human:0x365469,twilek:0x594452,jawa:0x865334,rodian:0x99754a,sullustan:0x52657a,tusken:0x998466,duros:0x4c5467,pyke:0x364759,ugnaught:0x62574d}[id];
 const dark=0x242227,ivory=0xefe1c5,steel=0x728184;
 shell(cloth,[[-1.35,1.17,.48],[-.94,1.1,.46],[-.68,.93,.43],[-.51,.50,.37],[-.39,.27,.26]]);
 // Collar, overlapping lapels and seam on the flight coat.
 for(const s of [-1,1]){
  cord(cloth,[[s*.26,-.36,.11],[s*.42,-.48,.27],[s*.36,-.68,.39],[s*.16,-1.12,.46]],[.12,.12,.085,.022]);
 }
 if(skin)oval(skin,0,-.39,0,.24,.37,.24);
 const eyes=(x,y,z,w,h,color,tilt=0,iris=false)=>{
  for(const s of [-1,1]){
   oval(dark,s*x,y,z,w*1.12,h*1.16,.095,s*tilt);
   oval(color,s*x,y,z+.055,w,h,.075,s*tilt);
   if(iris)oval(0x32281e,s*x,y,z+.124,w*.43,h*.93,.025);
   oval(0xf7eccf,s*x-.035,y+.035,z+(iris?.153:.128),.021,.021,.009);
  }
 };
 const mouth=(y,z,w)=>cord(0x50383a,[[-w,y+.012,z-.038],[0,y-.021,z],[w,y+.012,z-.038]],[.012,.022,.012]);
 const brows=(c,x,y,z)=>{for(const s of [-1,1])cord(c,[[s*.07,y-.025,z],[s*x,y+.025,z+.025],[s*(x+.15),y+.015,z-.08]],[.031,.05,.024])};
 const ears=(c,w,y)=>{for(const s of [-1,1])oval(c,s*w,y,0,.09,.16,.10,-s*.22)};
 const humanHead=c=>shell(c,[[-.37,.15,.19,.04],[-.27,.31,.29,.04],[-.01,.46,.37],[.34,.50,.42],[.66,.45,.37],[.82,.29,.26],[.88,.03,.04]]);
 if(id==='human'||id==='twilek'){
  humanHead(skin);ears(skin,.47,.13);eyes(.203,.25,.36,.121,.052,ivory,.05,true);brows(dark,.22,.365,.365);
  cord(skin,[[0,.29,.365],[0,.105,.43],[0,.041,.477]],[.054,.073,.09]);mouth(-.126,.38,.173);
  for(const s of [-1,1])oval(skin,s*.216,.027,.285,.191,.108,.085,s*.16);
  if(id==='human'){
   shell(0x262227,[[.48,.50,.39,-.018],[.62,.52,.43,-.025],[.81,.46,.39,-.04],[.96,.27,.26,-.07],[.99,.025,.03,-.07]]);
   for(const s of [-1,1])oval(0x33282b,s*.438,.38,.035,.058,.20,.085);
  }else{
   for(const s of [-1,1]){
    cord(skin,[[s*.29,.68,-.08],[s*.46,.54,-.14],[s*.57,.15,-.16],[s*.64,-.31,-.12],[s*.72,-.62,.02],[s*.66,-.97,.2]],[.205,.208,.176,.14,.093,.016],12);
    oval(0x977747,s*.505,.43,-.14,.201,.052,.198,s*.22);
   }
   shell(0x59414a,[[.50,.475,.393],[.565,.473,.395]]);oval(0xd0ac6a,0,.529,.399,.075,.062,.016);
  }
 }else if(id==='duros'||id==='pyke'){
  const pyke=id==='pyke';
  shell(skin,[[-.43,pyke?.09:.18,.15,.12],[-.23,pyke?.18:.30,.23,.12],[.09,.39,.32,.06],[.41,.52,.43],[.70,pyke?.58:.50,.39,-.035],[.93,.34,.29,-.08],[1.015,.045,.06,-.08]]);
  eyes(.227,.33,.37,pyke?.115:.168,pyke?.049:.105,pyke?0x2d3430:0xa74239,.26);
  if(pyke){
   cord(0x455c57,[[0,.26,.36],[0,.055,.40],[0,-.17,.33],[0,-.35,.28]],[.077,.08,.052,.02]);
   for(const s of [-1,1])cord(skin,[[s*.37,.24,.25],[s*.3,.014,.33],[s*.145,-.19,.33]],[.10,.08,.03]);
   shell(0x506476,[[-.62,.52,.32],[-.44,.46,.31],[-.34,.41,.30]]);
  }else{mouth(-.14,.36,.207);for(const s of [-1,1])oval(0x315c5c,s*.045,.044,.39,.021,.028,.015)}
 }else if(id==='rodian'){
  oval(skin,0,.27,0,.485,.58,.43);
  for(const s of [-1,1]){
   oval(skin,s*.48,.37,-.07,.094,.20,.11,-s*.30);
   cord(skin,[[s*.19,.73,-.02],[s*.235,.89,.012],[s*.294,1.04,.046]],[.059,.04,.035]);oval(skin,s*.294,1.04,.046,.081,.086,.068);
  }
  eyes(.259,.326,.323,.158,.17,0x222c25,.20);
  cord(skin,[[0,.115,.22],[0,.044,.41],[0,-.08,.58],[0,-.137,.69]],[.259,.209,.152,.119],12);
  oval(0x546a41,0,-.143,.69,.114,.091,.036);oval(dark,0,-.149,.721,.066,.048,.014);
  for(let n=0;n<5;n++)oval(0x668748,0,.80-n*.018,.24-n*.105,.06,.078,.08);
 }else if(id==='sullustan'||id==='ugnaught'){
  const pig=id==='ugnaught';
  shell(skin,[[-.35,.22,.22,.03],[-.22,.39,.33],[.10,.50,.42],[.38,.51,.40],[.62,.43,.33],[.77,.24,.23],[.79,.03,.025]]);
  ears(skin,.50,.18);eyes(.207,.30,.349,pig?.09:.132,pig?.052:.115,pig?0x594938:0x252323,.035);
  if(pig){
   brows(0xccc0ae,.22,.423,.36);
   oval(skin,0,.072,.431,.211,.128,.138);for(const s of [-1,1])oval(0x573d39,s*.086,.068,.548,.044,.05,.018);
   for(const s of [-1,1])for(let n=0;n<4;n++)cord(0xb5b2a5,[[s*(.43-.014*n),.30-n*.08,-.028],[s*(.52-.012*n),.03-n*.084,.029],[s*.47,-.21-n*.055,.048]],[.078,.071,.012]);
   mouth(-.146,.365,.19);
  }else{
   oval(skin,0,.12,.399,.105,.083,.105);
   for(const s of [-1,1])cord(skin,[[s*.105,.10,.415],[s*.204,.016,.446],[s*.256,-.108,.404],[s*.21,-.25,.32]],[.065,.111,.096,.03],10);
   mouth(-.16,.382,.103);
   shell(0x483d36,[[.53,.486,.371],[.72,.43,.334],[.84,.28,.241],[.86,.035,.04]]);
  }
 }else if(id==='jawa'){
  shell(0x905732,[[-.48,.48,.32],[-.25,.59,.43],[.12,.62,.45],[.49,.50,.39],[.78,.30,.26,-.04],[.94,.035,.04,-.13]],12);
  oval(0x17171c,0,.105,.39,.406,.405,.118);
  for(const s of [-1,1]){
   cord(0xb07545,[[0,.59,.32],[s*.30,.42,.402],[s*.447,.13,.377],[s*.38,-.19,.363],[s*.24,-.37,.31]],[.052,.078,.087,.089,.055]);
   oval(0xffc653,s*.164,.15,.506,.053,.048,.016);
  }
  cord(0x49342e,[[-.59,-.55,.28],[0,-.79,.46],[.61,-1.1,.36]],[.076,.09,.075]);
 }else if(id==='tusken'){
  oval(0xad9776,0,.25,0,.45,.59,.40);
  for(let n=0;n<5;n++)shell(n%2?0xa18d71:0xc0ad8b,[[.46+n*.067,.44-n*.035,.386-n*.029],[.53+n*.068,.43-n*.036,.379-n*.029]]);
  for(const s of [-1,1]){
   cord(steel,[[s*.207,.31,.30],[s*.207,.31,.51]],[.139,.112],12);oval(dark,s*.207,.31,.511,.083,.077,.018);
   cord(0xb8a385,[[s*.36,.02,.21],[s*.40,-.13,.29],[s*.25,-.31,.32]],[.099,.093,.054]);
   cord(steel,[[s*.31,.66,.12],[s*.36,.84,.15]],[.058,.04]);
  }
  oval(0x54483e,0,-.066,.369,.15,.171,.112);
  for(let j=-2;j<=2;j++)cord(steel,[[j*.044,-.157,.455],[j*.043,.02,.458]],[.012,.012]);
 }
 // Wardrobe details stay below the jaw so the species silhouette reads at census scale.
 if(id==='human'||id==='duros'||id==='sullustan'){
  add(new T.BoxGeometry(.34,.15,.05),0x2b3946,-.43,-.82,.406);
  for(let j=0;j<3;j++)add(new T.BoxGeometry(.067,.055,.025),j===2?0xd09f67:0x9aadb0,-.52+.085*j,-.81,.44);
 }else if(id==='rodian'||id==='ugnaught'){
  for(const side of [-1,1]){
   cord(0x504038,[[side*.55,-.55,.18],[side*.55,-.75,.34],[side*.45,-1.19,.43]],[.062,.075,.062]);
   add(new T.BoxGeometry(.13,.083,.049),0xa99d80,side*.53,-.82,.405);
  }
 }else if(id==='pyke'){
  for(const side of [-1,1])cord(0xb4a07e,[[side*.42,-.49,.22],[side*.33,-.62,.365],[0,-.85,.45]],[.024,.031,.022]);
 }else if(id==='twilek'){
  oval(0xb09265,0,-.55,.322,.105,.116,.039);oval(0x407f7b,0,-.55,.36,.054,.067,.018);
 }else if(id==='tusken'){
  for(let j=0;j<3;j++)cord(j%2?0x927960:0xb9a488,[[-.53,-.47-j*.08,.13],[-.22,-.57-j*.08,.36],[.27,-.53-j*.08,.35],[.52,-.45-j*.08,.12]],[.084,.076,.085,.065]);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 return new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.94,flatShading:true,side:T.DoubleSide}));
}
export function portraitStudio(){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.17,1.17,1.13,-1.13,.1,18);
 camera.position.set(0,.08,5);camera.lookAt(0,.03,0);
 scene.add(new T.HemisphereLight(0xfff1d7,0x58637e,1.55));
 for(const [color,intensity,x,y,z] of [[0xffe1bf,2.45,-3,4,5],[0x84cdf0,2.4,3,2,-2]]){
  const lamp=new T.DirectionalLight(color,intensity);lamp.position.set(x,y,z);scene.add(lamp);
 }
 return {scene,camera};
}
