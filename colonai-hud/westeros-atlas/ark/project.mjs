// SQLite owns the world identifiers, typed edges and ordered host receipts.
// The renderer receives a projection for a configuration, hour and observer.
export function rows(db, statement, params=[]) {
  const cursor=db.prepare(statement);
  try {
    cursor.bind(params);
    const result=[];
    while(cursor.step()) result.push(cursor.getAsObject());
    return result;
  } finally {cursor.free()}
}
export function loadWorld(db){
  const entities=new Map(rows(db,'SELECT e.id,e.name,i.kind,i.details,p.description AS source FROM identity i JOIN entity e USING(id) JOIN provenance p ON p.id=i.provenance').map(e=>[e.id,{...e,details:JSON.parse(e.details)}]));
  const configurations=rows(db,'SELECT * FROM configuration ORDER BY duration DESC');
  const events=rows(db,'SELECT * FROM event ORDER BY hour,seq,id');
  const facts=rows(db,'SELECT * FROM fact ORDER BY id');
  const ends=rows(db,'SELECT * FROM termination');
  const reports=rows(db,'SELECT r.*, b.hour-a.hour AS travel_hours FROM report r JOIN event a ON a.id=r.dispatch JOIN event b ON b.id=r.delivery');
  const memories=rows(db,'SELECT * FROM evidence');
  const archive=rows(db,'SELECT section,ordinal,payload FROM source_record ORDER BY section,ordinal').map(r=>({...r,fields:JSON.parse(r.payload)}));
  const landmarks=rows(db,'SELECT * FROM map_landmark');
  const seats=rows(db,'SELECT * FROM map_seat ORDER BY idx');
  const districts=rows(db,'SELECT a.*,e.name FROM atlas_district a JOIN entity e ON a.entity_id=e.id ORDER BY code');
  return {configurations,seats,landmarks,entities,archive,districts,project(config,time,observer=''){
    const chosen=configurations.find(c=>c.id===config);
    if(!chosen||!Number.isInteger(time)||time<0||time>chosen.duration)throw Error('Invalid world revision');
    const lineage=new Set();let c=chosen;
    while(c&&!lineage.has(c.id)){lineage.add(c.id);c=configurations.find(x=>x.id===c.parent)}
    const history=events.filter(e=>lineage.has(e.config)&&e.hour<=time);
    const receipts=new Map(history.map(e=>[e.id,e]));
    const acquired=memories.filter(m=>receipts.has(m.acquired)&&(!observer||m.observer===observer))
      .sort((a,b)=>receipts.get(a.acquired).hour-receipts.get(b.acquired).hour);
    const activeReports=reports.filter(r=>receipts.has(r.dispatch)&&(!observer||(r.sender===observer||r.recipient===observer&&receipts.has(r.delivery))))
      .map(r=>({...r,status:receipts.has(r.delivery)?'Delivered':'In transit',delivery:receipts.has(r.delivery)?r.delivery:null}));
    if(observer){
      const knownEvents=new Set(acquired.map(m=>m.acquired));
      // A recipient learns a claim, never the global event's full state delta.
      return {config,time,observer,memories:acquired,reports:activeReports,events:[],facts:[],changes:[],knownEvents:[...knownEvents],
        evidence:acquired.map(m=>({...m,observedHour:receipts.get(m.observed)?.hour,learnedHour:receipts.get(m.acquired).hour}))};
    }
    const expired=new Map(ends.filter(x=>receipts.has(x.event_id)).map(x=>[x.fact_id,x.event_id]));
    const visible=facts.filter(f=>lineage.has(f.config)&&receipts.has(f.start));
    const active=visible.filter(f=>!expired.has(f.id));
    const changes=history.map(e=>{
      const before=visible.filter(f=>expired.get(f.id)===e.id),after=visible.filter(f=>f.start===e.id);
      return {event:e,before,after};
    });
    return {config,time,observer,events:history,facts:active,changes,reports:activeReports,memories:acquired,
      evidence:acquired.map(m=>({...m,observedHour:receipts.get(m.observed)?.hour,learnedHour:receipts.get(m.acquired).hour}))};
  }};
}
