// Graphs are projections of the same directed records used by the inspector.
export function diagram(tab,root,rows,entities,button){
 if(!rows.length)return '';
 const layer=(title,ids)=>'<div class="tier"><small>'+title+'</small><div>'+[...new Set(ids)].map(id=>button(id,entities.get(id).name,'branch')).join('')+'</div></div>';
 let levels=[];
 if(tab==='Social hierarchy'){
 const lord=rows.filter(e=>e.p==='owes allegiance to').map(e=>e.b),sworn=rows.filter(e=>e.p==='traditional vassal of'&&e.b===root).map(e=>e.a);
 if(sworn.length)levels=[layer('SOVEREIGN AUTHORITY',lord),layer('PARAMOUNT HOUSE',[root]),layer('SWORN HOUSES',sworn)];
 }else if(tab==='Dynasties'){
 const parents=rows.filter(e=>e.p.includes('parent')),children=new Set(parents.map(e=>e.b)),older=[...new Set(parents.map(e=>e.a))].filter(x=>!children.has(x));
 let previous=older;
 for(let i=0;i<4&&previous.length;i++){levels.push(layer(['ANCESTORS','CHILDREN','GRANDCHILDREN','DESCENDANTS'][i],previous));previous=[...new Set(parents.filter(e=>previous.includes(e.a)).map(e=>e.b))]}
 }else if(['Government','Offices','Institutions'].includes(tab)){
 const r=rows.filter(e=>e.p==='serves on');if(r.length)levels=[layer('ROYAL ADMINISTRATION',[r[0].b]),layer('COUNCIL OFFICES',r.map(e=>e.a))];
 }
 return levels.length?'<div class="pedigree">'+levels.join('')+'</div>':'';
}
