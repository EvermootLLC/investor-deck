import {network} from './network.js';
import {miniature} from './engraving.js';
import {tracks} from './traffic.js';
import {diagram} from './graph.js';
import {startMap} from './map.js';
const {tables,houses,devices}=await (await fetch('atlas.json')).json();
const [geo,cult,faith,house,person,rels,recipes,gov,events,knowledge,routes,econ,pledges,laws]=Object.values(tables);
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tabs={MOIRAI:'Social hierarchy|Dynasties|Houses|Characters|Relationships|Government|Institutions|Offices|Factions|Culture|Faith|Population',GAIA:'Geography|Territories|Settlements|Holdings|Population|Economy|Resources|Ownership|Trade|Transportation|Infrastructure|Military',AION:'World chronology|Historical events|State changes|Communication|Observations and reports|Character-specific knowledge|Scheduled commitments|Agreements and obligations|Causal history'};
const groups=['Social state','World state','Temporal state'];
const norm=s=>String(s).toLowerCase().replace(/^(the )|[^a-z0-9 ]/g,'').trim();
const entities=new Map(), byName=new Map();
function add(id,name,type,fields,source){let e={id,name,type,fields,source};entities.set(id,e);byName.set(norm(name),id);return e}
for(const [rows,type] of [[geo,'Geography'],[cult,'Culture'],[faith,'Faith'],[house,'House'],[person,'Character'],[gov,'Authority']])for(const r of rows){
 if(type==='Character'&&['Talisa Maegyr','Yara Greyjoy','Young Griff','Jeyne Westerling'].includes(r.Name))continue;
 if(type==='Authority'&&!['Office','Government','Institution'].includes(r['Record type']))continue;
 add(r['Entity ID']||r['Stable ID'],r.Name,r['Record type']||type,r,'Ontology register');
}
const idOf=name=>byName.get(norm(name)), edges=[];
function connect(a,p,b,source='Ontology relationship'){if(entities.has(a)&&entities.has(b)&&!edges.some(e=>e.a===a&&e.b===b&&e.p===p))edges.push({a,p,b,source})}
for(const r of rels)if(r.Configuration==='baseline'&&!['endorses','claims identity of'].includes(r.Relationship)&&!(r.Subject==='Robb Stark'&&r.Relationship==='marries'))connect(r['Subject ID'],r.Relationship,r['Object ID']);
const inferred='Prototype annotation · opening court, before Jon Arryn’s death';
for(const [a,p,b] of [['Eddard Stark','married to','Catelyn Tully'],['Robert Baratheon','married to','Cersei Lannister'],['Jon Arryn','married to','Lysa Tully'],['Robb Stark','heir to','House Stark'],['Eddard Stark','holds office','Warden'],['Eddard Stark','friend of','Robert Baratheon'],['Jon Arryn','former guardian of','Eddard Stark']])connect(idOf(a),p,idOf(b),inferred);
const royal=idOf('The Iron Throne');
for(const h of houses){
 h.id=idOf('House '+h.name)||royal;h.place=idOf(h.seat);h.lord=idOf(h.actor);
 if(h.id!==royal)connect(h.id,'owes allegiance to',royal,inferred);
 connect(h.lord,'heads',h.id,inferred);connect(h.id,'holds seat at',h.place,inferred);
 for(const [name] of [...h.cultures,...h.faiths])connect(h.place,'regional tradition',idOf(name),'Existing atlas · regional association');
 for(const [name] of h.offices)connect(h.id,'associated authority',idOf(name),'Existing atlas · authority model');
}
for(const p of person){const surname=p.Name.split(' ').at(-1);connect(p['Entity ID'],'member of',idOf('House '+surname),'Derived from register surname')}
for(const office of ['Hand of the King','Master of coin','Master of laws','Master of ships','Master of whisperers','Grand Maester'])connect(idOf(office),'serves on',idOf('Small council'),inferred);
connect(idOf('Small council'),'advises',royal,inferred);connect(idOf('Jon Arryn'),'holds office',idOf('Hand of the King'),inferred);
const chron=events.filter(e=>e.Configuration==='Relief');
function hour(s){let m=String(s).match(/(\d+) (\d+):/);return m?+m[1]*24+ +m[2]:Infinity}
for(const r of chron)add(r.ID,r['Action or belief'],'Chronicle',r,'Authored relief replay · '+r['Day / hour']);
for(const r of chron){for(const prior of chron)if(prior.ID!==r.ID&&String(r['Cause / evidence']).includes(prior.ID))connect(r.ID,'follows',prior.ID,'Workbook · causal evidence')}
const append=(rows,type,key,field)=>rows.map((r,i)=>add('record.'+key+i,r[field]||r[Object.keys(r)[0]],type,r,'Workbook · authored relief example'));
const reports=append(knowledge.filter(r=>!JSON.stringify(r.Configuration).match(/early|fork/i)),'Report','report','Observation or claim');
const contracts=append(pledges,'Obligation','pledge','Commitment and deadline');
const roads=append(routes.filter(r=>!String(r['Record type']).includes('Alternate')),'Route','route','Connection or decision');
const stocks=append(econ.filter(r=>!String(r.Branch).match(/early|fork/i)),'Stock record','stock','Economic checkpoint');
for(const e of reports)for(const c of chron)if(String(e.fields['Event IDs']).split(/[,; ]+/).includes(c.ID))connect(e.id,'reports',c.ID);
const faction=add('demo.northern.court','Northern household council','Faction',{Purpose:'Illustrative alignment around stewardship of the northern seat.',Scope:'Opening-court demonstration. Membership indicates a modeled political interest.'},'Illustrative faction');
connect(idOf('Eddard Stark'),'chairs',faction.id,'Illustrative affiliation');connect(faction.id,'affiliated with',houses[0].id,'Illustrative affiliation');
const census=houses.map((h,i)=>{const n=[38,26,46,12,40,67,28,24,55][i];const e=add('demo.census.'+i,h.realm+' census','Population',{Region:h.realm,'Rural households':n*80,'Urban households':n*20,'Regional traditions':h.cultures.map(x=>x[0]).join(', ')},'Illustrative household counts · prototype');connect(e.id,'enumerates households at',h.place,'Illustrative census');return e});
const movements=tracks.map((t,i)=>{const entity=add('traffic.'+i,t.name,'Journey',{Mode:t.kind,Origin:t.from,Destination:t.to,'Departure (hours after opening)':t.start,'Duration (hours)':t.duration},i===4?'Relief chronology · illustrative track':'Illustrative traffic · authored itinerary');connect(entity.id,'departs from',idOf(t.from),entity.source);connect(entity.id,'travels to',idOf(t.to),entity.source);return entity});
const names=Array.from(entities.values()),byType=t=>names.filter(e=>e.type===t);
const button=(id,label,cls='link')=>'<button class="'+cls+'" data-id="'+esc(id)+'">'+esc(label||entities.get(id)?.name)+'</button>';
let module='MOIRAI',tab='Social hierarchy',selected=houses[0].id,focus=selected,now=9*24+8,paused=false,map;
const sourceNote='Political atlas and terrain are illustrative. Opening court of 298 AC, before Jon Arryn’s death. Genealogies include deceased ancestors. Relief dates are a separate authored demonstration clock.';
function crest(i){return '<svg viewBox="0 0 54 65" aria-hidden="true"><path d="M2 2H52V37Q50 51 27 62Q4 51 2 37Z" fill="'+(['#cfcec0','#62879f','#7e4540','#333b37','#953e36','#436147','#bd9d50','#b76d39','#745263'][i])+'" stroke="#d0b67d" stroke-width="2"/><g transform="translate(2 4)" fill="'+(i===0?'#515853':'#e5cc89')+'" color="#d9bd79">'+devices[i]+'</g></svg>'}
const territory=houses.map(h=>entities.get(h.place)||entities.get(h.id));
$('stats').textContent=house.length+' houses  ·  '+byType('Character').length+' character records';
function currentEvents(){return chron.filter(r=>hour(r['Day / hour'])<=now)}
function list(){
 const temporal=()=>currentEvents().map(r=>entities.get(r.ID));
 const registry={'Factions':[faction],'Population':census,'Houses':byType('House'),'Characters':byType('Character'),'Government':byType('Government'),'Institutions':byType('Institution'),'Offices':byType('Office'),'Faith':byType('Faith'),'Culture':byType('Culture'),'Geography':byType('Geography'),'Territories':territory,'Settlements':byType('Geography').filter(e=>/seat|town|castle|port|city|settlement/i.test(e.fields.Type)),'Holdings':territory,'Military':byType('Institution').filter(e=>/watch|guard/i.test(e.name)),'Infrastructure':roads,'Transportation':[...movements,...roads],'Scheduled commitments':contracts,'Agreements and obligations':contracts};
 if(['Economy','Resources','Trade','Ownership'].includes(tab))return stocks.filter(e=>hour(e.fields['Local time'])<=now);
 if(['Communication','Observations and reports','Character-specific knowledge'].includes(tab))return reports.filter(e=>hour(e.fields['Learned / received'])<=now);
 if(tab==='State changes')return temporal().filter(e=>!e.id.startsWith('know.')&&!e.id.startsWith('cfg.'));
 if(tab==='Causal history')return temporal().filter(e=>e.fields['Cause / evidence']);
 if(module==='AION')return temporal();
 return registry[tab]||[];
}
const graphTabs=['Social hierarchy','Dynasties','Relationships','Institutions','Offices','Government'];
function renderRegister(){
 $('moduleTitle').textContent=module+' / '+groups[Object.keys(tabs).indexOf(module)].toUpperCase();$('heading').textContent=tab;
 let q=norm($('search').value), root=entities.get(focus), relevant=edges.filter(e=>e.a===focus||e.b===focus);
 if(tab==='Dynasties'){let centre=root.type==='Character'?focus:houses.find(h=>h.id===focus)?.lord||idOf('Eddard Stark');let family=new Set([centre,...edges.filter(e=>e.b===centre&&e.p.includes('parent')).map(e=>e.a)]);relevant=edges.filter(e=>(family.has(e.a)||family.has(e.b))&&/parent|marri/.test(e.p))}
 if(tab==='Social hierarchy'){let h=houses.find(h=>[h.id,h.lord,h.place].includes(focus));if(h)relevant=edges.filter(e=>(e.a===h.id||e.b===h.id)&&/vassal|allegiance|heads|seat|authority/.test(e.p))}
 if(['Institutions','Offices','Government'].includes(tab)){const ids=new Set(list().map(e=>e.id));relevant=edges.filter(e=>ids.has(e.a)||ids.has(e.b))}
 const isGraph=graphTabs.includes(tab), prev=$('filter').value;
 $('filter').hidden=!isGraph;$('filter').innerHTML='<option value="">All relationships</option>'+[...new Set(relevant.map(e=>e.p))].map(p=>'<option>'+esc(p)+'</option>').join('');if([...$('filter').options].some(o=>o.value===prev))$('filter').value=prev;
 let rows=isGraph?relevant.filter(e=>(!$('filter').value||e.p===$('filter').value)&&norm([entities.get(e.a).name,e.p,entities.get(e.b).name].join(' ')).includes(q)):[];
 let items=list().filter(e=>norm(e.name+' '+e.type).includes(q));
 if(q&&isGraph)items=names.filter(e=>['House','Character','Government','Institution','Office'].includes(e.type)&&norm(e.name).includes(q));
 $('records').innerHTML=(tab==='Relationships'?network(focus,rows,entities,button):diagram(tab,focus,rows,entities,button))+rows.map(e=>'<div class="graph">'+button(e.a,null,'node')+'<span class="edge" title="'+esc(e.source)+'">'+esc(e.p)+'</span>'+button(e.b,null,'node')+'</div>').join('')+'<div class="results">'+items.map(e=>button(e.id,null,'entry')).join('')+'</div>';
 if(tab==='Population'&&items.length)$('records').insertAdjacentHTML('afterbegin','<div class="bars"><small>ILLUSTRATIVE HOUSEHOLDS</small>'+items.map(e=>'<div>'+button(e.id,e.fields.Region)+'<meter min="0" max="6700" value="'+(e.fields['Rural households']+e.fields['Urban households'])+'"></meter><b>'+(e.fields['Rural households']+e.fields['Urban households']).toLocaleString()+'</b></div>').join('')+'</div>');
 if(!rows.length&&!items.length)$('records').textContent=tab==='Population'?'Regional traditions are recorded. The source supplies no census counts or demographic shares.':tab==='Factions'?'No dated faction membership is recorded for this opening court.':'No matching records at this time.';
}
function renderDetail(){
 const e=entities.get(selected),i=houses.findIndex(h=>h.id===e.id),linked=edges.filter(x=>x.a===e.id||x.b===e.id);
 const office=houses[i];const summary=office?'<div class="summary">'+(office.lord?'<div><small>HEAD OF COURT</small>'+button(office.lord)+'</div>':'')+(office.place?'<div><small>PRINCIPAL SEAT</small>'+button(office.place)+'</div>':'')+'</div>':'';
 const fields=Object.entries(e.fields).filter(([k])=>!(e.type==='Obligation'&&k==='Fulfillment and stock effect')).filter(([k,v])=>!['Entity ID','Stable ID','Name','Aliases','Alternate configuration','Type','Description','Family','Titles','Alliances','Succession','Record type'].includes(k)&&!String(v).startsWith('='));
 $('detail').innerHTML=(i>=0?'<div class="seal">'+crest(i)+'</div>':miniature(e.id))+'<small>'+esc(e.type.toUpperCase())+'</small><h2>'+esc(e.name)+'</h2><p>'+esc(e.fields.Description||e.fields.Jurisdiction||e.source)+'</p>'+summary+'<dl>'+fields.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl><small>LINKED RECORDS · '+linked.length+'</small>'+linked.map(x=>'<div class="line"><span title="'+esc(x.source)+'">'+esc(x.b===e.id?'← '+x.p:x.p+' →')+'</span>'+button(x.b===e.id?x.a:x.b)+'</div>').join('')+(e.type==='Chronicle'?'<button data-time="'+hour(e.fields['Day / hour'])+'">View world at this hour</button>':'')+'<p class="notice">'+esc(e.source)+'<br>'+esc(sourceNote)+'</p>';
}
function inspect(id,open=true){if(!entities.has(id))return;selected=focus=id;renderDetail();renderRegister();map?.refresh();if(open&&innerWidth<=700)document.body.dataset.panel='inspector'}
function navigation(){
 $('modules').innerHTML=Object.keys(tabs).map((k,i)=>'<button data-mod="'+k+'" class="'+(k===module?'active':'')+'">'+groups[i]+'<small>'+k+'</small></button>').join('');
 $('tabs').innerHTML=tabs[module].split('|').map(t=>'<button data-tab="'+t+'" class="'+(t===tab?'active':'')+'">'+t+'</button>').join('');renderRegister();
}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;let d=b.dataset;if(d.time){paused=true;tick(+d.time)}if(d.id)inspect(d.id);if(d.mod){module=d.mod;tab=tabs[module].split('|')[0];$('search').value='';navigation()}if(d.tab){tab=d.tab;$('search').value='';navigation();document.body.dataset.panel='register'}if(d.open)document.body.dataset.panel=document.body.dataset.panel===d.open?'':d.open;if('close'in d){document.body.dataset.panel='';document.body.classList.remove('expanded')}});
$('expand').onclick=()=>{document.body.classList.toggle('expanded');$('expand').textContent=document.body.classList.contains('expanded')?'Collapse':'Expand'};
$('search').oninput=renderRegister;$('filter').onchange=renderRegister;$('world').onchange=e=>{if(e.target.value!=='Westeros')location.href=e.target.value};
let anchor=performance.now(), fraction=0;function elapsed(){return now-224+(paused?fraction:Math.min(.999,(performance.now()-anchor)/10000))}
function tick(n){if(n!==now){anchor=performance.now();fraction=0}now=Math.min(12*24+8,n);if(now===12*24+8)paused=true;$('clock').textContent='Day '+Math.floor(now/24)+' · '+String(Math.floor(now%24)).padStart(2,'0')+':00';$('pause').textContent=paused?'Resume':'Pause';let last=currentEvents().at(-1);$('latest').textContent=last['Action or belief'];$('latest').onclick=()=>inspect(last.ID);if(module==='AION'&&entities.get(selected)?.type==='Chronicle'&&hour(entities.get(selected).fields['Day / hour'])>now)inspect(houses[0].id,false);renderRegister();map?.refresh()}
$('pause').onclick=()=>{if(!paused)fraction=elapsed()-(now-224);else anchor=performance.now()-fraction*10000;paused=!paused;tick(now)};$('step').onclick=()=>tick(now+1);$('reset').onclick=()=>{paused=false;inspect(houses[0].id,false);tick(224)};
navigation();inspect(selected,false);tick(now);
map=await startMap({houses,crest,inspect,selected:()=>selected,now:()=>now,elapsed});setInterval(()=>{if(!paused&&performance.now()-anchor>=10000)tick(now+1)},200);
