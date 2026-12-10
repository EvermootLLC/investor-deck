const layers=['Political jurisdiction','Sworn vassals','Dynastic leadership','Regional cultures','Regional faiths','Illustrative households','Stock on hand','Grain reserves','Supply routes','Stationed organizations','Road connections','Report traffic'];
export function cartography(world,view){
  const {facts,reports,time}=view;
  const find=(s,p)=>facts.find(f=>f.subject===s&&f.predicate===p);
  const name=id=>world.entities.get(id)?.name||'Unrecorded';
  const labels={},colors=layers.map(()=>Array.from({length:12},()=>[.45,.47,.41])),journeys=[];
  function color(key){let n=0;for(const c of key)n=(n*31+c.charCodeAt(0))>>>0;return [0,8,16].map(v=>.30+((n>>>v)&255)/500)}
  for(const seat of world.seats){
    const index=seat.idx+2,head=find(seat.house,'led_by')?.object;
    if(head&&seat.idx===0)labels[seat.place]=name(head).split(' ')[0];
    const sworn=facts.filter(f=>f.object===seat.house&&f.predicate==='traditional_vassal_of').length;
    const households=Number(find(seat.region,'household_count')?.value||0);
    const localOrganizations=facts.filter(f=>f.object===seat.place&&f.predicate==='stationed_at').length;
    const roads=facts.filter(f=>f.object===seat.place&&f.predicate==='connects').length;
    const communication=reports.filter(r=>r.origin===seat.place||r.destination===seat.place).length;
    if(!view.observer){
      colors[0][index]=color(seat.house);colors[1][index]=[.33+sworn*.035,.45,.33];
      colors[2][index]=color(head||seat.house);
      for(const [layer,key] of [[3,'regional_culture'],[4,'regional_faith']]){
        const values=facts.filter(f=>f.subject===seat.region&&f.predicate===key).map(f=>f.object);
        if(values.length)colors[layer][index]=color(values.join('|'));
      }
      colors[5][index]=[.29+households/13000,.45+households/22000,.35];
      if(seat.idx===0){let qty=Number(find('resource.winterfell_grain','quantity_sacks')?.value||0);colors[6][index]=[.35+qty/100,.54,.30];colors[7][index]=[.64,.55,.34]}
      if(roads){colors[8][index]=[.62,.50,.32];colors[10][index]=[.42,.59,.54]}
      if(localOrganizations)colors[9][index]=[.62,.39,.34];
      if(communication)colors[11][index]=[.59,.47,.64];
    }
  }
  for(const r of reports.filter(r=>r.status==='In transit'&&r.origin!==r.destination)){
    const coord=id=>JSON.parse(find(id,'atlas_xy')?.value||'null');
    const a=coord(r.origin),b=coord(r.destination);if(!a||!b)continue;
    const send=view.events.find(e=>e.id===r.dispatch);if(!send)continue;
    const duration=r.travel_hours;if(!duration)continue;
    const t=Math.max(0,Math.min(1,(time-send.hour)/duration));
    journeys.push({id:r.id,point:a.map((x,i)=>x+(b[i]-x)*t),sprite:r.channel==='Messenger'?1:2});
  }
  const legends=layers.map(label=>view.observer?'Geographic reference · personal evidence only':label+' · '+(view.time===0?'opening state':'hour '+view.time));
  return {labels,colors,journeys,legends};
}
