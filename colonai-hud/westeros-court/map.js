
export async function startMap({districts,houses,crest,inspect,selected,now,elapsed,projection,landmarks}){
 const $=id=>document.getElementById(id),canvas=$('terrain'),view=$('viewport'),labels=$('labels');
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});
 const images=await Promise.all(['relief.webp','regions.png','traffic.webp','districts.png','../westeros-court/ink.webp'].map(src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src})));
 const mask=document.createElement('canvas');mask.width=1400;mask.height=1600;const ctx=mask.getContext('2d',{willReadFrequently:true});ctx.drawImage(images[1],0,0);
 const thematic=['Realms','Subrealms','Geographic territories'];
 const layers=[...thematic,'Feudal hierarchy','Dynastic influence','Culture','Faith','Population','Economy','Resources','Trade','Military presence','Transportation','Communication'];
 $('layer').innerHTML=layers.map(s=>'<option>'+s+'</option>').join('');
 let cx=0,cy=790,scale=1,base,w,h,program,uniform={},raf=0;
 const atlas=document.createElement('canvas');atlas.width=1400;atlas.height=1600;
 const pixels=atlas.getContext('2d',{willReadFrequently:true});pixels.drawImage(images[3],0,0);
 const indexed=new Map(districts.map(d=>[d.code,d]));
 const level=()=>$('layer').selectedIndex;
 const sourceLayer=()=>Math.max(0,level()-2);
 const layerNames=['Kingdom-tier realms · independent Free Cities','Duchy-equivalent jurisdictions · illustrative limits','Physical regions · illustrative limits'];
 const free=d=>d.view==='Realms'&&!d.realm_id;
 const shown=d=>d.view===thematic[level()]||(level()===1&&free(d));
 const fallbackImages=new Map();
 function fallbackTexture(){
   const channel=level();if(channel===0)return images[4].src;if(channel>2)return 'relief.webp';
   if(fallbackImages.has(channel))return fallbackImages.get(channel);
   const preview=document.createElement('canvas');preview.width=1400;preview.height=1600;
   const pen=preview.getContext('2d');pen.drawImage(images[0],0,0);
   const terrain=pen.getImageData(0,0,1400,1600),district=pixels.getImageData(0,0,1400,1600).data;
   for(let i=0;i<district.length;i+=4){
     const id=district[i+channel];if(!id)continue;
     const lum=(terrain.data[i]*.27+terrain.data[i+1]*.55+terrain.data[i+2]*.18)/255;
     const border=district[i+4+channel]!==id||district[i+5600+channel]!==id;
     for(let k=0;k<3;k++)terrain.data[i+k]=border?[229,207,163][k]:255*(.28*lum+.72*(.56+.23*Math.cos(id*2.399+[.3,2.15,4.2][k]))*(.35+1.30*lum));
   }
   pen.putImageData(terrain,0,0);const url=preview.toDataURL();fallbackImages.set(channel,url);return url;
 }
 function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
 if(gl){
 program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x,-p.y)*.5+.5;gl_Position=vec4(p,0.,1.);}'));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 uv;uniform sampler2D relief,regions,districtMap,ink;uniform vec2 size,center;uniform float zoom,mode,t,clock,districtMode;uniform vec3 colors[12];
 float route(vec2 p,vec2 a,vec2 b){vec2 v=b-a;return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));}
 float district(vec2 st){vec3 v=texture2D(districtMap,st).rgb;return floor(255.*(districtMode<.5?v.r:districtMode<1.5?v.g:v.b)+.5);}
 void main(){vec2 pos=center+(uv-.5)*size/zoom,st=pos/vec2(1400.,1600.);bool inside=all(greaterThanEqual(st,vec2(0.)))&&all(lessThanEqual(st,vec2(1.)));vec3 rgb=inside?texture2D(relief,st).rgb:vec3(.13,.24,.27);float rid=inside?floor(texture2D(regions,st).r*255.+.5):0.;if(rid<.5){rgb+=.010*sin(pos.y*.14+sin(pos.x*.04)+t*.55);vec2 g=abs(fract(pos/100.+.5)-.5);rgb+=.021*(1.-smoothstep(0.,.013,min(g.x,g.y)));}else if(mode>.5){vec3 color=vec3(.45);for(int i=0;i<12;i++){if(abs(float(i)-rid)<.5)color=colors[i];}rgb=mix(vec3(dot(rgb,vec3(.28,.55,.17))),color*(.48+dot(rgb,vec3(.48,.85,.26))),.53);}
 if(inside && districtMode>=0.){float id=district(st);float lum=dot(rgb,vec3(.27,.55,.18));if(id>.5){vec3 tone=.56+.23*cos(id*2.399+vec3(.3,2.15,4.2));rgb=mix(vec3(lum),tone*(.35+1.30*lum),.72);vec2 edge=vec2(1./1400.,1./1600.)*clamp(1./zoom,1.,4.);if(district(st+vec2(edge.x,0.))!=id||district(st+vec2(0.,edge.y))!=id)rgb=mix(rgb,vec3(.91,.82,.64),.85);}else if(rid>.5){rgb=mix(rgb,vec3(lum),.8);}}
 if(inside && districtMode==0.)rgb=texture2D(ink,st).rgb;rgb*=1.-.14*dot(uv-.5,uv-.5);gl_FragColor=vec4(rgb,1.);}`));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);let p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
 for(const k of ['size','center','zoom','mode','t','clock','colors','districtMode'])uniform[k]=gl.getUniformLocation(program,k);
 images.slice(0,2).forEach((img,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);for(const a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,i?gl.NEAREST:gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.uniform1i(gl.getUniformLocation(program,i?'regions':'relief'),i)});
 gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,images[4]);gl.uniform1i(gl.getUniformLocation(program,'ink'),4);
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);
 for(const a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.NEAREST);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,images[3]);gl.uniform1i(gl.getUniformLocation(program,'districtMap'),3);
 }
 let sprite,sp,tex,quad,spPos;
 if(gl){
 sprite=gl.createProgram();gl.attachShader(sprite,shader(gl.VERTEX_SHADER,'attribute vec2 p;uniform vec2 anchor,extent;uniform float idx;varying vec2 uv;void main(){gl_Position=vec4(anchor+p*extent,0.,1.);uv=vec2((idx+(p.x+1.)*.5)/5.,(.5-.5*p.y));}'));
 gl.attachShader(sprite,shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 uv;uniform sampler2D art;void main(){gl_FragColor=texture2D(art,uv);}'));gl.linkProgram(sprite);gl.useProgram(sprite);
 sp=Object.fromEntries(['anchor','extent','idx','art'].map(k=>[k,gl.getUniformLocation(sprite,k)]));spPos=gl.getAttribLocation(sprite,'p');
 quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 gl.activeTexture(gl.TEXTURE2);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);for(const a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[2]);gl.uniform1i(sp.art,2);gl.useProgram(program);
 }
 function traffic(z){
 gl.useProgram(sprite);gl.enableVertexAttribArray(spPos);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.vertexAttribPointer(spPos,2,gl.FLOAT,false,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 for(const journey of projection().journeys){const pt=journey.point;gl.uniform2f(sp.anchor,(pt[0]-cx)*z*2/w,(cy-pt[1])*z*2/h);gl.uniform2f(sp.extent,32/w,32/h);gl.uniform1f(sp.idx,journey.sprite);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}gl.disable(gl.BLEND);gl.useProgram(program);
 }
 const tracks=document.createElementNS('http://www.w3.org/2000/svg','svg');
 tracks.setAttribute('aria-hidden','true');tracks.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';view.insertBefore(tracks,labels);
 const towns=[...houses.map((h,i)=>({x:h.mx,y:h.my,name:h.seat,id:h.place,i})),...landmarks];
 for(const t of towns){let b=document.createElement('button');b.className='pin';b.title=t.name;b.innerHTML=(t.i!==undefined?crest(t.i):'◆')+'<span>'+t.name+'</span>';b.onclick=()=>inspect(t.id);labels.append(b);t.el=b}
 const districtLabels=districts.map(d=>{
   const el=document.createElement('button');el.className='districtLabel';el.textContent=d.name;el.onclick=()=>inspect(d.entity_id);labels.append(el);
   return {...d,el};
 });
 function locator(){
   const sel=$('locate');sel.replaceChildren(new Option('Choose a location…',''));
   const options=level()<3?districts.filter(shown):districts.filter(d=>d.view==='Realms');
   sel.add(new Option("Castle Black","wall"));for(const d of options)sel.add(new Option(d.name,String(d.code)));
 }
 $('locate').onchange=()=>{if($('locate').value==='wall'){focusDistrict(towns.find(t=>t.id==='place.castle_black'));inspect('place.castle_black');return}const d=indexed.get(Number($('locate').value));if(!d)return;focusDistrict(d);inspect(d.entity_id)};
 locator();
 const seas=[[735,786,'Narrow Sea'],[18,585,'Sunset Sea']];
 for(const t of seas){let l=document.createElement('span');l.className='seaName';l.textContent=t[2];if(t[2]===t[2].toUpperCase())l.classList.add('realmName');labels.append(l);t.push(l)}
 function palette(mode){
 const colors=projection().colors[mode];return Array.from({length:12},(_,i)=>colors[i]||[.46,.48,.42]).flat()}
 function draw(time=0){
 const z=base*scale;if(gl){gl.uniform2f(uniform.size,w,h);gl.uniform2f(uniform.center,cx,cy);gl.uniform1f(uniform.zoom,z);gl.uniform1f(uniform.mode,sourceLayer());gl.uniform1f(uniform.districtMode,level()<3?level():-1);gl.uniform1f(uniform.t,time/1000);gl.uniform1f(uniform.clock,now());gl.drawArrays(gl.TRIANGLE_STRIP,0,4);traffic(z)}
 else {canvas.style.backgroundImage='url('+fallbackTexture()+')';canvas.style.backgroundRepeat='no-repeat';canvas.style.backgroundSize=1400*z+'px '+1600*z+'px';canvas.style.backgroundPosition=(w/2-cx*z)+'px '+(h/2-cy*z)+'px'}
 }
 function refresh(){const rotated=w!==view.clientWidth;w=view.clientWidth;h=view.clientHeight;
 if(rotated){const selectedDistrict=districts.find(d=>d.entity_id===selected());if(selectedDistrict)cy=selectedDistrict.y}
 if(!w||!h)return;base=w/1321;cx=1321-w/(2*base);const half=h/(2*base);cy=half>=800?800:Math.max(half,Math.min(1600-half,cy));let d=Math.min(devicePixelRatio,1.75);const px=Math.round(w*d),py=Math.round(h*d);if(canvas.width!==px)canvas.width=px;if(canvas.height!==py)canvas.height=py;if(gl){gl.viewport(0,0,canvas.width,canvas.height);gl.uniform3fv(uniform.colors,palette(sourceLayer()))}
 const position=(el,x,y)=>{el.style.left=w/2+(x-cx)*base*scale+'px';el.style.top=h/2+(y-cy)*base*scale+'px'};
 const routes=projection().routes||[];
 tracks.setAttribute('viewBox',[cx-w/(2*base),cy-h/(2*base),w/base,h/base].join(' '));
 tracks.innerHTML=routes.map(([a,b])=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="#fff3c9" stroke-opacity=".8" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>').join('');
 const occupied=[];
 for(const d of [...districtLabels].sort((a,b)=>Number(b.entity_id===selected())-Number(a.entity_id===selected()))){
   const px=w/2+(d.x-cx)*base*scale,py=h/2+(d.y-cy)*base*scale;
   const width=Math.max(40,d.name.length*7.5+12);
   const visible=shown(d)&&(level()!==0||free(d))&&px>=0&&px<=w&&py>=0&&py<=h&&!occupied.some(([x,y,a])=>Math.abs(x-px)<(a+width)/2&&Math.abs(y-py)<44);
   d.el.classList.toggle('selected',d.entity_id===selected());d.el.hidden=!visible;if(visible){occupied.push([px,py,width]);position(d.el,d.x,d.y);d.el.classList.toggle('city',free(d))}
 }
 for(const t of [...towns].sort((a,b)=>Number(b.id===selected())-Number(a.id===selected()))){t.el.hidden=level()<3&&level()!==0&&t.id!==selected();const subtitle=level()===0?'':projection().labels[t.id]||'';t.el.querySelector('span').textContent=t.name+(subtitle?' · '+subtitle:'');const x=w/2+(t.x-cx)*base*scale,y=h/2+(t.y-cy)*base*scale,width=Math.max(44,t.el.textContent.length*7.5+12);
 if(!t.el.hidden){t.el.hidden=x<0||x>w||y<0||y>h||occupied.some(([ox,oy,ow])=>Math.abs(ox-x)<(ow+width)/2&&Math.abs(oy-y)<46);if(!t.el.hidden)occupied.push([x,y,width])}
 position(t.el,t.x,t.y);t.el.classList.toggle('selected',t.id===selected())}
 for(const [x,y,,el] of seas){el.hidden=scale<1.3;position(el,x,y)}
 $('legend').textContent=(layerNames[level()]||projection().legends[sourceLayer()])+(gl?'':' · static terrain fallback');draw(performance.now())}
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 function frame(t){if(view.clientWidth&&w&&h&&!document.hidden&&!reduced.matches&&t-raf>75){draw(t);raf=t}requestAnimationFrame(frame)}if(gl)requestAnimationFrame(frame);
 $('layer').onchange=()=>{locator();refresh()};
 function focusDistrict(d){cy=d.y;refresh()}
 const pointers=new Map();let moved=false;
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e.clientY);moved=pointers.size>1};
 canvas.onpointermove=e=>{if(!pointers.has(e.pointerId))return;const dy=e.clientY-pointers.get(e.pointerId);if(pointers.size===1&&dy){cy-=dy/base;moved=true;refresh()}pointers.set(e.pointerId,e.clientY)};
 view.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();cy+=e.deltaY/base;refresh()},{passive:false});
 canvas.onpointercancel=e=>pointers.delete(e.pointerId);canvas.onpointerup=e=>{pointers.delete(e.pointerId);if(moved)return;let r=view.getBoundingClientRect(),x=cx+(e.clientX-r.left-w/2)/base/scale,y=cy+(e.clientY-r.top-h/2)/base/scale;if(x>=0&&y>=0&&x<1400&&y<1600){let i=ctx.getImageData(x,y,1,1).data[0]-2;let actor=projection().journeys.find(j=>Math.hypot(j.point[0]-x,j.point[1]-y)*base*scale<16);if(actor)inspect(actor.id);else if(level()<3){const cell=indexed.get(pixels.getImageData(x,y,1,1).data[level()]);if(cell)inspect(cell.entity_id)}else if(houses[i])inspect(houses[i].id)}};
 new ResizeObserver(refresh).observe(view);refresh();return {refresh,showSubrealms(id){
 const realm=districts.find(d=>d.view==='Realms'&&d.entity_id===id);if(!realm)return;
 $('layer').selectedIndex=1;locator();focusDistrict(realm);
 }};
}
