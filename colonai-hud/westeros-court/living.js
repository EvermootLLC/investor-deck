import {marketBoard} from '../westeros-atlas/markets.mjs';
import {loadWorld} from '../westeros-atlas/ark/project.mjs?v=freecities';
import {openClock} from '../westeros-atlas/ark/clock.mjs?v=2.1';
import {cartography} from '../westeros-atlas/ark/cartography.mjs';
import {startMap} from './map.js?v=ravenry';
import {diagram} from '../westeros-atlas/graph.js';
import {network} from '../westeros-atlas/network.js';
import {miniature} from '../westeros-atlas/engraving.js';

const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const human=x=>String(x).replaceAll('_',' ');
const opt=(id,label)=>'<option value="'+esc(id)+'">'+esc(label)+'</option>';
const groupNames={MOIRAI:'Social state',GAIA:'World state',AION:'Temporal state'};
const tabs={
 MOIRAI:['Social hierarchy','Dynasties','Houses','Characters','Relationships','Government','Institutions','Offices','Factions','Culture','Faith','Population','Succession'],
 GAIA:['Geography','Territories','Settlements','Holdings','Population','Economy','Resources','Ownership','Trade','Transportation','Infrastructure','Military'],
 AION:['World chronology','Historical events','State changes','Communication','Observations and reports','Character-specific knowledge','Scheduled commitments','Agreements and obligations','Causal history','Historical collections']
};
const typeFor={Houses:'House',Characters:'Character',Government:'Government',Institutions:'Institution',Offices:'Office',Factions:'Faction',Culture:'Culture',Faith:'Faith',Geography:'Geography',Holdings:'Holding',Resources:'Resource',Transportation:'Transportation',Infrastructure:'Infrastructure',Military:'Military','Agreements and obligations':'Agreement','Scheduled commitments':'Agreement'};
const stark='house.stark',ned='person.eddard_stark',title='title.lord_of_winterfell',warden='office.warden_of_the_north',grain='resource.winterfell_grain';
const cast=['person.sansa_stark','person.robb_stark','person.jon_snow','person.daenerys_targaryen','person.maester_luwin','role.court_scribe'];
const SQL=await initSqlJs({locateFile:file=>'ark/vendor/'+file});
const response=await fetch('ark/westeros.sqlite?v=freecities');if(!response.ok)throw Error('World database unavailable');
const db=new SQL.Database(new Uint8Array(await response.arrayBuffer()));
// Complete the northern seat records for the opening configuration.
for(const house of ['Tallhart','Dustin']){
 db.run('INSERT OR IGNORE INTO entity(id,name,type,description) VALUES (?,?,?,?)',
   ['house.'+house.toLowerCase(),'House '+house,'dynasty','Northern noble house']);
 db.run("INSERT OR IGNORE INTO identity(id,kind,provenance,details) VALUES (?,'House','register',?)",
   ['house.'+house.toLowerCase(),JSON.stringify({Classification:'dynasty'})]);
}
const northernSeats={umber:'last_hearth',bolton:'the_dreadfort',karstark:'karhold',
 glover:'deepwood_motte',mormont:'bear_island',tallhart:'torrhen_s_square',
 dustin:'barrowton',manderly:'white_harbor',reed:'greywater_watch'};
for(const [house,seat] of Object.entries(northernSeats)){
 db.run("INSERT OR IGNORE INTO fact(id,config,subject,predicate,object,start,provenance) VALUES (?,'opening',?,'seated_at',?,'opening.seal',?)",
   ['seat.'+house+'.'+seat,'house.'+house,'place.'+seat,'Northern house seats · opening configuration']);
}
const profileAsset=await fetch('../westeros-court/profiles.json.gz');
if(!profileAsset.ok)throw Error('Character profiles unavailable');
const packed=await profileAsset.arrayBuffer();
const stream=new Blob([packed]).stream();
const personas=await new Response(new Uint8Array(packed)[0]===31?stream.pipeThrough(new DecompressionStream('gzip')):stream).json();
function profileDossier(id, expanded){
 const record=personas[id];
 const groups=new Map();
 for(const signal of record.profile.signals){
   const [domain,group]=signal.key.split('.');
   const section=domain==='personality'?(group==='big_five'?'Big Five':'Archetypes'):human(domain);
   if(!groups.has(section))groups.set(section,[]);
   groups.get(section).push(signal);
 }
 const sections=Array.from(groups,([title,signals])=>{
   const known=signals.filter(s=>s.value!==null),unknown=signals.filter(s=>s.value===null);
   const label=s=>human(s.key.split('.').at(-1));
   const rows=known.map(s=>'<div class="signal"><dt>'+esc(label(s))+'</dt><dd>'+esc(Array.isArray(s.value)?s.value.join(', '):typeof s.value==='number'?s.value+' / 100':s.value)+'</dd></div>').join('');
   const pending=unknown.length?'<p class="unspecified"><b>Unestablished</b> '+unknown.map(s=>esc(label(s))).join(' · ')+'</p>':'';
   return '<details data-group="'+esc(title)+'" '+(expanded.has(title)?'open':'')+'><summary>'+esc(title)+'<span>'+signals.length+'</span></summary><dl>'+rows+'</dl>'+pending+'</details>';
 });
 return '<section class="persona"><small>MYNDSET · Audience portrait</small><p class="lead">'+esc(record.persona)+'</p><h3>Identity signals <span>'+record.profile.signals.length+'</span></h3>'+sections.join('')+'</section>';
}
const world=loadWorld(db);db.close();
const clock=await openClock(world.configurations,(config,hour)=>world.project(config,hour).events);
let config='succession',module='MOIRAI',tab=tabs.MOIRAI[0],subject=stark,observer='',asOf=null,session,view,map,spatial;
const name=id=>world.entities.get(id)?.name||view?.events.find(e=>e.id===id)?.label||id;
const link=(id,label,cls='link')=>'<button class="'+cls+'" data-id="'+esc(id)+'">'+esc(label||name(id))+'</button>';
const line=(label,value)=>'<div class="line"><span>'+esc(label)+'</span><div>'+value+'</div></div>';
const factValue=f=>f.object?link(f.object):esc(f.value);
const matching=(s,p)=>view.facts.filter(f=>f.subject===s&&(!p||f.predicate===p));
const first=(s,p)=>matching(s,p)[0];
const when=h=>'H+'+String(h).padStart(2,'0');
const eventLink=id=>link(id,view.events.find(e=>e.id===id)?.label||id);
function crest(i){const seat=world.seats[i];return '<svg viewBox="0 0 54 65" aria-hidden="true"><path d="M2 2H52V37Q50 51 27 62Q4 51 2 37Z" fill="'+esc(seat.colour)+'" stroke="#d0b67d" stroke-width="2"/><g transform="translate(2 4)" fill="'+(i===0?'#515853':'#654e2c')+'">'+seat.sigil+'</g></svg>'}
function current(p){return world.configurations.find(x=>x.id===p)}
function visibleEntity(e){
 if(e.kind==='Report')return view.reports.some(r=>r.id===e.id);
 if(e.kind==='Resource')return view.facts.some(f=>f.subject===e.id);
 return true;
}
function evidenceRows(ms){
 return ms.length?ms.slice().reverse().map(m=>'<div class="evidence"><small>'+esc(m.kind)+' · '+esc(m.confidence)+'</small><h3>'+esc(name(m.subject))+' · '+esc(m.claim)+'</h3><p>'+esc(m.description)+'</p>'+line('Observed / learned',when(m.observedHour)+' / '+when(m.learnedHour))+(m.report_id?line('Transmission',link(m.report_id)):'')+'</div>').join(''):'<p class="notice">No observation or delivered report establishes this fact for this character.</p>';
}
function personal(){
 const latest=view.evidence.at(-1);const prior=latest&&view.evidence.some(m=>m.claim!==latest.claim);
 return '<small>CHARACTER PERSPECTIVE</small><h2>'+esc(name(observer))+'</h2><p>Knowledge of Eddard’s condition at '+when(view.time)+'.</p><div class="ruling"><small>LATEST ACQUIRED BELIEF</small><h3>'+esc(latest?.claim||'Unknown')+'</h3><p>'+esc(latest?latest.kind+' · '+latest.confidence:'No evidence acquired')+'</p>'+(prior?'<p>Earlier evidence disagrees with the latest account.</p>':'')+'</div>'+evidenceRows(view.evidence);
}
function perspectiveSubject(){
 if(subject===observer)return personal();
 const acquired=view.evidence.filter(m=>m.subject===subject);
 const related=view.reports.filter(r=>[r.origin,r.destination,r.sender,r.recipient].includes(subject));
 return '<small>AS KNOWN TO '+esc(name(observer).toUpperCase())+'</small><h2>'+esc(name(subject))+'</h2>'+evidenceRows(acquired)+related.map(r=>line(r.channel,link(r.id))).join('')+line('Perspective',link(observer));
}
function reportDetail(r){
 const time=id=>view.events.find(e=>e.id===id)?.hour;
 return '<small>COMMUNICATION</small><h2>'+esc(name(r.id))+'</h2>'+line('Delivery',esc(r.status))+line('Channel',esc(r.channel))+line('Sender',link(r.sender))+line('Recipient',link(r.recipient))+line('Origin',link(r.origin))+line('Destination',link(r.destination))+line('Claim',esc(r.claim))+(observer?'':line('Dispatched',eventLink(r.dispatch)+' · '+when(time(r.dispatch)))+(r.delivery?line('Delivered',eventLink(r.delivery)+' · '+when(time(r.delivery))):'')+line('Subject event',eventLink(r.content_event)));
}
function changeRows(change){
 if(!change)return '';
 const keys=[...new Set([...change.before,...change.after].map(f=>f.subject+'|'+f.predicate))];
 return keys.map(key=>{const [id,p]=key.split('|');const vals=rows=>rows.filter(f=>f.subject===id&&f.predicate===p).map(factValue).join(', ');
 return '<div class="change">'+link(id)+'<small>'+esc(human(p))+'</small><div>'+ (vals(change.before)||'Unrecorded')+' → '+(vals(change.after)||'Ended')+'</div></div>'}).join('');
}
function eventDetail(e){
 const dependents=view.events.filter(x=>x.cause===e.id);
 return '<small>'+esc(e.module)+' · '+when(e.hour)+'</small><h2>'+esc(e.label)+'</h2>'+line('Occurred',when(e.hour))+line('Effective',when(e.hour))+(e.actor?line('Participant',link(e.actor)):'')+(e.place?line('Location',link(e.place)):'')+(e.cause?line('Caused by',eventLink(e.cause)):'')+changeRows(view.changes.find(x=>x.event.id===e.id))+(dependents.length?'<h3>Consequences</h3>'+dependents.map(x=>line(when(x.hour),eventLink(x.id))).join(''):'')+'<button data-hour="'+e.hour+'">Inspect this hour</button>';
}
function entityDetail(id){
 const e=world.entities.get(id);if(!e)return '';
 const seat=world.seats.find(s=>s.house===id),out=matching(id),incoming=view.facts.filter(f=>f.object===id);
 const atlasEntry=world.districts.find(d=>d.entity_id===id);
 const rank=id==='government.the_iron_throne'?'Empire-equivalent':atlasEntry?.view==='Realms'?(atlasEntry.realm_id?'Kingdom-equivalent':'Independent Free City'):atlasEntry?.view==='Subrealms'?'Duchy-equivalent':'';
 const atlasInfo=(rank?line('Atlas tier',esc(rank)):'')+(atlasEntry?.view==='Realms'&&atlasEntry.realm_id?'<button data-subrealms="'+esc(id)+'">View subrealms</button>':'');
 const stamp=f=>'<small class="stamp">'+esc(f.provenance)+' · '+eventLink(f.start)+'</small>';
 return (seat?'<div class="seal">'+crest(seat.idx)+'</div>':miniature(id))+'<small>'+esc(e.kind.toUpperCase())+' · '+when(view.time)+'</small><h2>'+esc(e.name)+'</h2><p class="notice">'+esc(e.source)+'</p>'+atlasInfo+
 out.map(f=>line(human(f.predicate),factValue(f)+stamp(f))).join('')+incoming.map(f=>line('← '+human(f.predicate),link(f.subject))).join('')+
 Object.entries(e.details).filter(([k,v])=>!/(workbook|ontolog)/i.test(k+' '+v)).map(([k,v])=>line(k,esc(v))).join('')+
 (view.events.some(x=>x.actor===id||x.place===id)?'<h3>Chronicle</h3>'+view.events.filter(x=>x.actor===id||x.place===id).map(x=>line(when(x.hour),eventLink(x.id))).join(''):'')+'<p class="notice">'+esc(id)+'</p>';
}
function detail(){
 const district=world.districts.find(d=>d.entity_id===subject);
 const card=$('placeCard');
 card.hidden=!district||Boolean(observer);
 if(!card.hidden){
   const seat=first(subject,'seated_at')?.object;
   const house=seat&&view.facts.find(f=>f.object===seat&&f.predicate==='seated_at'&&world.entities.get(f.subject)?.name.startsWith('House '));
   const parent=first(subject,'political_subdivision_of')?.object;
   card.innerHTML='<div><small>'+esc(district.view)+'</small><strong>'+esc(name(subject))+'</strong></div>'+
     (parent?'<div><small>Realm</small>'+link(parent)+'</div>':'')+
     (house?'<div><small>Holding house</small>'+link(house.subject)+'</div>':'')+
     '<button data-open="inspector">Details</button>';
 }

 if(subject===wall&&!observer){card.hidden=false;card.innerHTML=wallComparison()}
 const house=world.seats.find(s=>[s.house,s.place,s.region].includes(subject))?.house||subject;
 $('inspector').dataset.house=(house.match(/stark|lannister|baratheon|tyrell|greyjoy|tully|arryn|martell|targaryen/i)||[''])[0].toLowerCase();
 const r=view.reports.find(x=>x.id===subject),e=view.events.find(x=>x.id===subject);
 const article=$('detail');
 const html=r?reportDetail(r):observer?perspectiveSubject():e?eventDetail(e):entityDetail(subject);
 if(!observer&&personas[subject]){
   const split=html.indexOf('</h2>')+5;
   if(article.dataset.profile!==subject){
     article.innerHTML='<div class="identity-head"></div>'+profileDossier(subject,new Set())+'<div class="identity-record"></div>';
     article.dataset.profile=subject;
   }
   article.firstElementChild.innerHTML=html.slice(0,split);
   article.lastElementChild.innerHTML=html.slice(split);
 }else{
   delete article.dataset.profile;
   article.innerHTML=html;
 }
}
const tabGraph=['Social hierarchy','Dynasties','Relationships','Institutions','Government','Offices','Succession'];
function graphFacts(){
 let root=world.entities.has(subject)?subject:stark,fs=view.facts.filter(f=>f.object);
 const predicates={ 'Social hierarchy':['traditional_vassal_of','owes_allegiance_to','held_by','led_by','seated_at','vassal_service','owes_feudal_service_to','jurisdiction','governs','recognizes','answers_to'],
 'Dynasties':['biological_parent_of','publicly_recognized_parent_of','married_to','sibling_of','widowed_by','dynastic_member_of','claim_to','led_by'],
 'Institutions':['serves_on','held_by','advises','serves','administrative_authority','recognizes','answers_to','appointed_by'],
 'Offices':['held_by','appointed_by','jurisdiction','serves_on','office_class'],
 'Government':['led_by','governs','owes_allegiance_to','appointed_by','advises','held_by'],
 'Succession':['held_by','claim_to','led_by','jurisdiction']};
 if(predicates[tab])fs=fs.filter(f=>predicates[tab].includes(f.predicate));
 if(['Institutions','Offices','Government'].includes(tab))return fs;
 if(tab==='Succession')return fs.filter(f=>[title,stark,warden].includes(f.subject)||f.object===title);
 let ids=new Set([root]);
 if(root===stark&&tab==='Dynasties'){ids.add(ned);ids.add(first(stark,'led_by')?.object)}
 if(tab==='Social hierarchy'&&[stark,ned,'person.robb_stark',title,'place.winterfell'].includes(root)){ids=new Set([stark,title,warden,'institution.winterfell_household'])}
 return fs.filter(f=>ids.has(f.subject)||ids.has(f.object));
}
function register(){
 $('moduleTitle').textContent=module+' / '+groupNames[module].toUpperCase();$('heading').textContent=observer?'Personal evidence':tab;
 $('collections').hidden=observer||tab!=='Historical collections';
 const query=$('search').value.toLowerCase(),matches=s=>String(s).toLowerCase().includes(query);
 $('filter').hidden=observer||!tabGraph.includes(tab);
 if(observer){$('records').innerHTML=evidenceRows(view.evidence.filter(m=>matches([m.claim,m.kind,m.description].join(' '))));return}
 let html='',items=[];
 if(tabGraph.includes(tab)){
   const evidence=graphFacts(),previous=$('filter').value,types=[...new Set(evidence.map(f=>f.predicate))];
   $('filter').innerHTML=opt('','All relationships')+types.map(t=>opt(t,human(t))).join('');if(types.includes(previous))$('filter').value=previous;
   const fs=evidence.filter(f=>(!$('filter').value||f.predicate===$('filter').value)&&matches([name(f.subject),f.predicate,name(f.object)].join(' ')));
   const graphLink=(id,label,cls='link')=>{
     const life=first(id,'life_status')?.value,rank=first(id,'succession_rank')?.value;
     const annotation=life==='deceased'?' · deceased':rank?' · heir '+rank:'';
     const seat=world.seats.find(s=>s.house===id);
     const art=cls==='branch'&&seat?crest(seat.idx):'';
     return link(id,(label||name(id))+annotation,cls).replace('>', '>'+art);
   };
   const edges=fs.map(f=>({a:f.subject,b:f.object,p:human(f.predicate),source:f.provenance}));
   if(tab==='Social hierarchy'||tab==='Succession'||tab==='Dynasties'){
     const head=first(stark,'led_by'),holder=first(title,'held_by'),ward=first(warden,'held_by');
     html+='<div class="authority">'+[[stark,head],[title,holder],[warden,ward]].map(([id,f])=>'<div>'+link(id)+'<strong>'+(f?link(f.object):'Vacant')+'</strong></div>').join('')+'</div>';
   }
   html+=tab==='Relationships'?network(subject,edges,world.entities,graphLink):diagram(tab,subject,edges,world.entities,graphLink);
   if(tab==='Offices'&&!first(warden,'held_by'))html+=line('Vacant office',link(warden));
   if(tab==='Succession')html+=view.facts.filter(f=>f.predicate==='succession_rank').sort((a,b)=>a.value-b.value).map(f=>line('Priority '+f.value,link(f.subject))).join('');
   html+=edges.map(e=>'<div class="graph">'+graphLink(e.a,null,'node')+'<span class="edge">'+esc(e.p)+'</span>'+graphLink(e.b,null,'node')+'</div>').join('');
 }
 if(tab==='Historical collections'){
   const section=$('collections').value;
   html='<p class="notice">Reference collection · entries may describe other eras or separate relief cases.</p>'+world.archive.filter(r=>r.section===section&&matches(Object.values(r.fields).join(' '))).map(r=>{
     const fields=Object.entries(r.fields).filter(([k,v])=>!/(workbook|ontolog)/i.test(k+' '+v));
     return '<details class="collection"><summary>'+esc(fields[0]?.[1])+'</summary>'+fields.slice(1).map(([k,v])=>line(k,world.entities.has(v)?link(v):esc(v))).join('')+'</details>';
   }).join('');
 }
 if(typeFor[tab])items=[...world.entities.values()].filter(e=>e.kind===typeFor[tab]&&visibleEntity(e));
 if(tab==='Territories')items=world.seats.map(s=>world.entities.get(s.region));
 if(tab==='Settlements')items=[...world.entities.values()].filter(e=>['castle','city','city-state','town','settlement'].includes(e.details.Classification));
 if(tab==='Population')html+=view.facts.filter(f=>f.predicate==='household_count'&&matches(name(f.subject))).map(f=>line(name(f.subject),link(f.subject,Number(f.value).toLocaleString()+' households'))).join('');
 if(['Economy','Ownership','Trade'].includes(tab))html+=view.facts.filter(f=>['legal_owner','physical_custodian','quantity_loaves','produced_from','quantity_sacks','delegates_to','covers','connects'].includes(f.predicate)&&matches(name(f.subject))).map(f=>line(human(f.predicate),link(f.subject)+' · '+factValue(f))).join('');
 if(tab==='Communication')html+=view.reports.filter(r=>matches(name(r.id))).map(r=>line(r.channel+' · '+r.status,link(r.id))).join('');
 if(['Character-specific knowledge','Observations and reports'].includes(tab))html+=view.evidence.filter(m=>matches(name(m.observer)+' '+m.claim)).map(m=>line(when(m.learnedHour)+' · '+m.kind,'<button data-lens="'+esc(m.observer)+'">'+esc(name(m.observer))+'</button> · '+esc(m.claim))).join('');
 if(['World chronology','Historical events','Causal history','State changes'].includes(tab)){
   const es=[...view.events].reverse().filter(e=>matches(e.label+' '+e.module));
   html+=es.map(e=>'<div class="timeline">'+line(when(e.hour)+' · '+e.module,eventLink(e.id))+(tab==='Causal history'&&e.cause?line('Cause',eventLink(e.cause)):'')+(tab==='State changes'&&e.hour>0?changeRows(view.changes.find(c=>c.event.id===e.id)):'')+'</div>').join('');
 }
 html+='<div class="results">'+items.filter(e=>matches(e.name)).map(e=>link(e.id,null,'entry')).join('')+'</div>';
 $('records').innerHTML=html;if(!$('records').textContent.trim())$('records').textContent='No matching records at this hour.';
}
function navigation(){
 $('modules').innerHTML=Object.keys(tabs).map(k=>'<button data-mod="'+k+'" class="'+(module===k?'active':'')+'">'+groupNames[k]+'<small>'+k+'</small></button>').join('');
 $('tabs').innerHTML=tabs[module].map(t=>'<button data-tab="'+t+'" class="'+(t===tab?'active':'')+'">'+t+'</button>').join('');
}
const paintMarket=marketBoard(world.seats,name,()=>document.body.dataset.desk==='economy'&&view&&({history:asOf,observer}));
const deskMemory=new Map();
function intelligence(){
 const holder=observer||$('holder').value;
 $('holder').value=holder;
 $('holder').disabled=Boolean(observer);
 const known=world.project(config,view.time,holder);
 const dossier=(label,body,kind)=>'<section class="folio '+kind+'"><h3>'+label+'</h3>'+body+'</section>';
 const status=first(ned,'life_status');
 $('accounts').innerHTML=(observer?'':dossier('Objective truth',line('Eddard Stark',status?factValue(status):'Unrecorded'),'truth'))+
 dossier('Private state',line('Knowledge holder',link(holder))+line('Latest belief',esc(known.evidence.at(-1)?.claim||'Unknown')),'private')+
 dossier('Evidence and disclosures',evidenceRows(known.evidence),'public')+
 dossier('Public record','<p>Public belief, declared positions and sealed secrets have no classified records in this scenario.</p>','public');
}
$('holder').innerHTML=cast.map(id=>opt(id,name(id))).join('');
$('holder').onchange=intelligence;
$('full').onclick=()=>{const full=document.body.classList.toggle('full-inspection');$('full').textContent=full?'Drawer':'Full screen'};
function setDesk(desk){
 const prior=document.body.dataset.desk;
 if(['society','chronicle'].includes(prior))deskMemory.set(prior,{module,tab,query:$('search').value,filter:$('filter').value});
 document.body.dataset.desk=desk;document.body.dataset.panel='';document.body.classList.remove('expanded');
 for(const b of document.querySelectorAll('.desks button'))b.setAttribute('aria-pressed',String(b.dataset.desk===desk));
 if(['society','chronicle'].includes(desk)){
   module=desk==='chronicle'?'AION':'MOIRAI';tab=tabs[module][0];$('search').value='';$('filter').value='';const prior=deskMemory.get(desk);if(prior){module=prior.module;tab=prior.tab;$('search').value=prior.query}navigation();register();if(prior){$('filter').value=prior.filter;register()}
 }
 if(desk==='intelligence')intelligence();
 map?.refresh();paintMarket();
}
$('settings').onclick=()=>{const el=$('observationSettings');el.hidden=!el.hidden;$('settings').setAttribute('aria-expanded',String(!el.hidden))};
for(const b of document.querySelectorAll('.desks button'))b.onclick=()=>setDesk(b.dataset.desk);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.body.dataset.panel='';document.body.classList.remove('expanded')}});
const wall='place.castle_black',jon='person.jon_snow';
function renderWatch(){
 const strip=$('watchStrip'),desk=$('dispatches');
 $('storeReading').textContent='';strip.hidden=Boolean(observer);desk.replaceChildren();
 if(observer){desk.textContent='Personal reports · '+name(observer);for(const r of view.reports)desk.insertAdjacentHTML('beforeend',line(r.status,link(r.id)));return}
 const holder=first(title,'held_by')?.object,office=first(warden,'held_by')?.object;
 const ravens=view.reports.filter(r=>r.channel==='Raven');
 const delivered=ravens.filter(r=>r.status==='Delivered').length;
 const metric=(caption,value)=>'<div><small>'+caption+'</small><strong>'+value+'</strong></div>';
 strip.innerHTML=metric('Winterfell',holder?link(holder):'Vacant')+metric('Wardenship',office?link(office):'Vacant')+metric('Ravens received',delivered+' / '+ravens.length);
 const hour=id=>view.events.find(e=>e.id===id)?.hour;
 const stores=first(grain,'quantity_sacks');
 $('storeReading').textContent=stores?'Winterfell stores · '+stores.value+' sacks of grain':'';
 const items=[...view.reports].reverse();
 desk.innerHTML=items.length?items.map(r=>'<article><small>'+esc(r.channel)+' · '+esc(r.status)+'</small><h3>'+link(r.id,name(r.origin)+' → '+name(r.destination))+'</h3><p>'+esc(name(r.sender))+' to '+esc(name(r.recipient))+'</p><small>Sent '+when(hour(r.dispatch))+(r.delivery?' · Delivered '+when(hour(r.delivery)):'')+'</small></article>').join(''):'<article><h3>The seals are quiet</h3><p>No dispatch has left the court at this hour.</p></article>';
}
function wallComparison(){
 const memory=world.project(config,view.time,jon).evidence.filter(e=>e.subject===ned).at(-1);
 const holder=first(title,'held_by')?.object;
 return '<div><small>Lord of Winterfell</small><strong>'+esc(holder?name(holder):'Vacant')+'</strong></div><div><small>Castle Black · Jon Snow</small><strong>'+esc(memory?'Eddard last known '+memory.claim:'No word of Eddard')+'</strong></div>'+link(jon,'Dossier','entry');
}
function render(){
 const hour=asOf??session.hour;view=world.project(config,hour,observer);spatial=cartography(world,view);
 spatial.routes=view.reports.filter(r=>r.status==='In transit'&&r.origin!==r.destination).map(r=>[r.origin,r.destination].map(id=>JSON.parse(first(id,'atlas_xy')?.value||'null'))).filter(pair=>pair.every(Array.isArray));
 if(!observer&&!visibleEntity(world.entities.get(subject)||{})||!observer&&!world.entities.has(subject)&&!view.events.some(e=>e.id===subject))subject=stark;
 $('history').innerHTML=opt('','Live world')+Array.from({length:session.hour+1},(_,i)=>opt(String(i),when(i))).join('');$('history').value=asOf===null?'':String(asOf);
 $('clock').textContent=when(session.hour)+' · 298 AC';$('viewstate').textContent=(asOf===null?'Live observation':'Historical inspection')+' · '+when(hour);
 $('live').hidden=asOf===null;$('step').disabled=session.hour>=current(config).duration;$('pause').disabled=$('step').disabled;
 $('pause').textContent=session.paused?'Resume':'Pause';
 $('stats').textContent=observer?'Personal evidence':view.facts.length+' active facts';
 const last=view.events.at(-1);$('latest').textContent=observer?(view.evidence.at(-1)?.description||'No evidence acquired'):last?.label||'Opening court';
 $('scenario').textContent=current(config).description;
 renderWatch();if(document.body.dataset.desk==='intelligence')intelligence();detail();register();map?.refresh();paintMarket();
}
function inspect(id,open=true){
 document.body.classList.remove('full-inspection');$('full').textContent='Full screen';subject=id;detail();register();map?.refresh();
 if(open)document.body.dataset.panel=document.body.dataset.desk==='atlas'&&!$('placeCard').hidden?'':'inspector';
}
function setLens(id){observer=id;$('lens').value=id;subject=id||stark;if(id)document.body.dataset.panel='inspector';render()}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.id)inspect(d.id);
 if(d.subrealms){setDesk('atlas');map?.showSubrealms(d.subrealms)}
 if(d.lens){setLens(d.lens);if(innerWidth<=700)document.body.dataset.panel='inspector'}
 if(d.hour!==undefined){asOf=Number(d.hour);render()}
 if(d.mod||d.tab){if(d.mod)module=d.mod;tab=d.tab||tabs[module][0];$('search').value='';$('filter').value='';navigation();register();if(d.tab)document.body.dataset.panel=''}
 if(d.open)document.body.dataset.panel=document.body.dataset.panel===d.open?'':d.open;
 if('close'in d){document.body.dataset.panel='';document.body.classList.remove('expanded')}
});
$('collections').innerHTML=[...new Set(world.archive.map(r=>r.section))].map(s=>opt(s,s)).join('');$('collections').onchange=register;
$('cfg').innerHTML=world.configurations.map(c=>opt(c.id,c.name)).join('');
$('lens').innerHTML=opt('','Objective world')+cast.map(id=>opt(id,name(id))).join('');
$('lens').onchange=()=>setLens($('lens').value);
$('history').onchange=()=>{asOf=$('history').value===''?null:Number($('history').value);render()};
$('live').onclick=()=>{asOf=null;render()};
let serial=0;
async function update(action='read'){
 const request=++serial,id=config,result=await clock(id,action);
 if(id!==config||request!==serial)return;
 const changed=!session||session.hour!==result.hour||session.paused!==result.paused;
 session=result;if(asOf!==null&&asOf>result.hour)asOf=null;if(changed||action!=='read')render();
}
$('cfg').onchange=async()=>{config=$('cfg').value;asOf=null;subject=stark;observer='';$('lens').value='';session=null;await update()};
$('latest').onclick=()=>inspect(observer||view.events.at(-1)?.id||stark);
$('step').onclick=()=>update('step');$('pause').onclick=()=>update('toggle');$('reset').onclick=()=>{asOf=null;update('restart')};
$('expand').onclick=()=>{document.body.classList.toggle('expanded');$('expand').textContent=document.body.classList.contains('expanded')?'Collapse':'Expand'};
$('search').oninput=register;$('filter').onchange=register;$('world').onchange=e=>{if(e.target.value!=='Westeros')location.href=e.target.value};
$('cfg').value=config;navigation();await update();setDesk('atlas');
const houses=world.seats.map(s=>({id:s.house,place:s.place,seat:name(s.place),mx:s.x,my:s.y}));
const landmarks=world.landmarks.map(l=>({id:l.place,name:name(l.place),x:l.x,y:l.y}));
map=await startMap({districts:world.districts,houses,landmarks,crest,inspect,selected:()=>subject,now:()=>view.time,elapsed:()=>view.time,projection:()=>spatial});
const requested=new URLSearchParams(location.search).get('character');
if(requested&&personas[requested]){
 setDesk('society');tab='Characters';navigation();inspect(requested);
 document.body.classList.add('full-inspection');$('full').textContent='Drawer';
}
setInterval(()=>update().catch(err=>{$('viewstate').textContent=err.message}),750);
