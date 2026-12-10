// Each ray is a directed edge in the selected entity's relationship register.
// The fan can be filtered without recomputing or mutating source records.
export function network(focus,rows,entities,button){
 const incident=rows.filter(e=>e.a===focus||e.b===focus).slice(0,12);if(!incident.length)return '';
 const ids=[...new Set(incident.map(e=>e.a===focus?e.b:e.a))],height=Math.max(170,ids.length*29),middle=height/2;
 const lines=incident.map(e=>{let id=e.a===focus?e.b:e.a,y=(ids.indexOf(id)+.5)*height/ids.length;
 let color=e.p.includes('parent')?'#bba0b3':/office|authority|member|heads/.test(e.p)?'#95b6ae':'#d0b578';
 return '<path d="M 26 '+middle+' C 42 '+middle+',40 '+y+',59 '+y+'" stroke="'+color+'" stroke-width="'+(e.p==='biological parent of'?2:1)+'" fill="none"/><path d="'+(e.a===focus?'M56 '+(y-3)+'l3 3-3 3':'M29 '+(middle-3)+'l-3 3 3 3')+'" fill="none" stroke="'+color+'"/>'}).join('');
 return '<div class="network" style="height:'+height+'px"><svg viewBox="0 0 100 '+height+'" preserveAspectRatio="none" aria-hidden="true">'+lines+'</svg><div class="hub">'+button(focus,null,'branch')+'</div><div class="leaves">'+ids.map(id=>button(id,entities.get(id).name,'branch')).join('')+'</div></div>';
}
