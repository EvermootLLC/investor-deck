import {tracks,position} from './traffic.js';
export async function startMap({houses,crest,inspect,selected,now,elapsed}){
 const $=id=>document.getElementById(id),canvas=$('terrain'),view=$('viewport'),labels=$('labels');
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
 const images=await Promise.all(['relief.webp','regions.png','traffic.webp'].map(src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src})));
 const mask=document.createElement('canvas');mask.width=1400;mask.height=1600;const ctx=mask.getContext('2d',{willReadFrequently:true});ctx.drawImage(images[1],0,0);
 const layers=['Political territories','Feudal hierarchy','Dynastic influence','Culture','Faith','Population','Economy','Resources','Trade','Military presence','Transportation','Communication'];
 const notes=['Opening court · territorial boundaries','Sworn houses per paramount house','Registered vassal lineages by seat','Regional culture associations','Regional faith associations','Illustrative census · 1,200 to 6,700 households','Relief stores · Winterfell / White Harbor','Grain lots · northern relief register','Authored relief corridor','Royal guard and Wall garrisons','Northern relief road','Courier reports · relief chronology'];
 $('layer').innerHTML=layers.map(s=>'<option>'+s+'</option>').join('');
 let cx=470,cy=735,scale=1,base,w,h,program,uniform={},raf=0;
 const stops=[[341,390],[425,510],[480,572]];
 function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
 if(gl){
 program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x,-p.y)*.5+.5;gl_Position=vec4(p,0.,1.);}'));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 uv;uniform sampler2D relief,regions;uniform vec2 size,center;uniform float zoom,mode,t,clock;uniform vec3 colors[12];
 float route(vec2 p,vec2 a,vec2 b){vec2 v=b-a;return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));}
 void main(){vec2 pos=center+(uv-.5)*size/zoom,st=pos/vec2(1400.,1600.);bool inside=all(greaterThanEqual(st,vec2(0.)))&&all(lessThanEqual(st,vec2(1.)));vec3 rgb=inside?texture2D(relief,st).rgb:vec3(.13,.24,.27);float rid=inside?floor(texture2D(regions,st).r*255.+.5):0.;if(rid<.5){rgb+=.010*sin(pos.y*.14+sin(pos.x*.04)+t*.55);vec2 g=abs(fract(pos/100.+.5)-.5);rgb+=.021*(1.-smoothstep(0.,.013,min(g.x,g.y)));}else if(mode>.5){vec3 color=vec3(.45);for(int i=0;i<12;i++){if(abs(float(i)-rid)<.5)color=colors[i];}rgb=mix(vec3(dot(rgb,vec3(.28,.55,.17))),color*(.48+dot(rgb,vec3(.48,.85,.26))),.53);}
 vec2 a=vec2(341.,390.),b=vec2(425.,510.),c=vec2(480.,572.);if(mode>=6.&&mode!=9.){float road=min(route(pos,a,b),route(pos,b,c))*zoom;rgb=mix(rgb,vec3(.93,.76,.42),.85*(1.-smoothstep(.5,1.6,road))*step(.38,fract((pos.y+pos.x)*.042)));}
 if(clock>=249.&&clock<=279.){vec2 caravan=clock<251.?mix(a,b,(clock-249.)/2.):clock<271.?b:mix(b,c,(clock-271.)/8.);float r=length(pos-caravan)*zoom;rgb=mix(rgb,vec3(1.,.83,.42),1.-smoothstep(2.,4.,r));}
 rgb*=1.-.14*dot(uv-.5,uv-.5);gl_FragColor=vec4(rgb,1.);}`));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);let p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
 for(const k of ['size','center','zoom','mode','t','clock','colors'])uniform[k]=gl.getUniformLocation(program,k);
 images.slice(0,2).forEach((img,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);for(const a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,i?gl.NEAREST:gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.uniform1i(gl.getUniformLocation(program,i?'regions':'relief'),i)});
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
 tracks.forEach((tr,i)=>{const pt=position(tr,elapsed());if(!pt)return;gl.uniform2f(sp.anchor,(pt[0]-cx)*z*2/w,(cy-pt[1])*z*2/h);gl.uniform2f(sp.extent,32/w,32/h);gl.uniform1f(sp.idx,i);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)});gl.disable(gl.BLEND);gl.useProgram(program);
 }
 const towns=[...houses.map((h,i)=>({x:h.mx,y:h.my,name:h.seat,id:h.id,i})),{x:480,y:572,name:'White Harbor',id:'place.white_harbor'},{x:921,y:652,name:'Braavos',id:'place.braavos'},{x:909,y:920,name:'Pentos',id:'place.pentos'}];
 for(const t of towns){let b=document.createElement('button');b.className='pin';b.title=t.name;b.innerHTML=(t.i!==undefined?crest(t.i):'◆')+'<span>'+t.name+'</span>';b.onclick=()=>inspect(t.id);labels.append(b);t.el=b}
 const seas=[[370,302,'THE NORTH'],[469,680,'THE VALE'],[290,826,'RIVERLANDS'],[310,1130,'THE REACH'],[505,1365,'DORNE'],[735,786,'Narrow Sea'],[18,585,'Sunset Sea'],[1090,800,'Essos']];
 for(const t of seas){let l=document.createElement('span');l.className='seaName';l.textContent=t[2];if(t[2]===t[2].toUpperCase())l.classList.add('realmName');labels.append(l);t.push(l)}
 function palette(mode){
 let out=[];for(let i=0;i<12;i++){let house=houses[i-2],v=house?.subjects.length||0,c=[.48,.47,.40];
 if(house&&mode===1)c=[.35+.048*v,.38+.032*v,.32];
 if(house&&mode===2)c=[.40+.05*v,.31,.45+.025*v];
 if(house&&(mode===3||mode===4)){let s=(mode===3?house.cultures:house.faiths)[0]?.[0]||'';let hash=[...s].reduce((a,b)=>(a*31+b.charCodeAt(0))>>>0,0);c=[0,8,16].map(n=>.30+((hash>>n)&255)/550)}
 if(house&&mode===5){let v=[38,26,46,12,40,67,28,24,55][i-2]/67;c=[.22+.63*v,.38+.27*v,.34]}if(i===2&&mode>=6)c=[.81,.66,.33];if(mode===9&&[1,10].includes(i))c=[.7,.37,.29];out.push(...c)}return out}
 function draw(time=0){
 const z=base*scale;if(gl){gl.uniform2f(uniform.size,w,h);gl.uniform2f(uniform.center,cx,cy);gl.uniform1f(uniform.zoom,z);gl.uniform1f(uniform.mode,$('layer').selectedIndex);gl.uniform1f(uniform.t,time/1000);gl.uniform1f(uniform.clock,now());gl.drawArrays(gl.TRIANGLE_STRIP,0,4);traffic(z)}
 else {canvas.style.backgroundImage='url(relief.webp)';canvas.style.backgroundRepeat='no-repeat';canvas.style.backgroundSize=1400*z+'px '+1600*z+'px';canvas.style.backgroundPosition=(w/2-cx*z)+'px '+(h/2-cy*z)+'px'}
 }
 function refresh(){w=view.clientWidth;h=view.clientHeight;base=h<300?Math.min(w/760,h/470):Math.min(w/890,h/974);if(!w||!h)return;let d=Math.min(devicePixelRatio,1.75);canvas.width=w*d;canvas.height=h*d;if(gl){gl.viewport(0,0,canvas.width,canvas.height);gl.uniform3fv(uniform.colors,palette($('layer').selectedIndex))}
 const position=(el,x,y)=>{el.style.left=w/2+(x-cx)*base*scale+'px';el.style.top=h/2+(y-cy)*base*scale+'px'};
 for(const t of towns){position(t.el,t.x,t.y);t.el.classList.toggle('selected',t.id===selected())}
 for(const [x,y,,el] of seas)position(el,x,y);
 $('legend').textContent=notes[$('layer').selectedIndex]+(gl?'':' · static terrain fallback');draw(performance.now())}
 function frame(t){if(!document.hidden&&t-raf>75){draw(t);raf=t}requestAnimationFrame(frame)}if(gl)requestAnimationFrame(frame);
 $('layer').onchange=refresh;
 function zoom(f,x=w/2,y=h/2){let old=scale;scale=Math.max(.52,Math.min(5,scale*f));cx+=(x-w/2)/base*(1/old-1/scale);cy+=(y-h/2)/base*(1/old-1/scale);refresh()}
 $('plus').onclick=()=>zoom(1.35);$('minus').onclick=()=>zoom(1/1.35);$('fit').onclick=()=>{cx=610;cy=790;scale=Math.min(w/1320,h/1580)/base;refresh()};
 view.onwheel=e=>{e.preventDefault();let r=view.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top)};view.addEventListener('wheel',e=>e.preventDefault(),{passive:false});
 const pointers=new Map();let moved=false;
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);moved=pointers.size>1};
 canvas.onpointermove=e=>{let p=pointers.get(e.pointerId);if(!p)return;let next=[e.clientX,e.clientY];if(pointers.size===2){let q=[...pointers].find(([id])=>id!==e.pointerId)[1],len=a=>Math.hypot(a[0]-q[0],a[1]-q[1]);zoom(len(next)/Math.max(1,len(p)));moved=true}else{let dx=next[0]-p[0],dy=next[1]-p[1];cx-=dx/base/scale;cy-=dy/base/scale;if(dx||dy)moved=true;refresh()}pointers.set(e.pointerId,next)};
 canvas.onpointercancel=e=>pointers.delete(e.pointerId);canvas.onpointerup=e=>{pointers.delete(e.pointerId);if(moved)return;let r=view.getBoundingClientRect(),x=cx+(e.clientX-r.left-w/2)/base/scale,y=cy+(e.clientY-r.top-h/2)/base/scale;if(x>=0&&y>=0&&x<1400&&y<1600){let i=ctx.getImageData(x,y,1,1).data[0]-2;let actor=tracks.findIndex(tr=>{let pt=position(tr,elapsed());return pt&&Math.hypot(pt[0]-x,pt[1]-y)*base*scale<16});if(actor>=0)inspect('traffic.'+actor);else if(houses[i])inspect(houses[i].id)}};
 new ResizeObserver(refresh).observe(view);refresh();return {refresh};
}
