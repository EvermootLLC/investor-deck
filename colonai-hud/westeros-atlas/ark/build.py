"""Compile the complete source registers and deterministic host ledger into SQLite."""
import hashlib
import json
import sqlite3
import sys
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent
SOURCE_DB, SOURCE_BOOK, OUTPUT = map(Path, sys.argv[1:4])
if OUTPUT.resolve() == SOURCE_DB.resolve():
    raise ValueError("Choose a separate output database")
OUTPUT.unlink(missing_ok=True)
db = sqlite3.connect(OUTPUT)
with sqlite3.connect(SOURCE_DB) as source:
    source.backup(db)
db.execute("PRAGMA foreign_keys=ON")
db.executescript("""
PRAGMA user_version=2;
CREATE TABLE source_record(section TEXT, ordinal INTEGER, payload TEXT NOT NULL, PRIMARY KEY(section,ordinal));
CREATE TABLE provenance(id TEXT PRIMARY KEY, description TEXT NOT NULL);
CREATE TABLE configuration(id TEXT PRIMARY KEY, name TEXT, description TEXT, duration INTEGER, parent TEXT REFERENCES configuration);
CREATE TABLE identity(id TEXT PRIMARY KEY REFERENCES entity, kind TEXT NOT NULL, provenance TEXT REFERENCES provenance, details TEXT NOT NULL);
CREATE TABLE event(id TEXT PRIMARY KEY, config TEXT REFERENCES configuration, hour INTEGER NOT NULL, seq INTEGER NOT NULL,
 label TEXT NOT NULL, module TEXT NOT NULL, cause TEXT REFERENCES event, actor TEXT REFERENCES entity, place TEXT REFERENCES entity,
 provenance TEXT REFERENCES provenance, UNIQUE(config,hour,seq));
CREATE TABLE fact(id TEXT PRIMARY KEY, config TEXT REFERENCES configuration, subject TEXT NOT NULL REFERENCES entity,
 predicate TEXT NOT NULL REFERENCES predicate(name), object TEXT REFERENCES entity, value TEXT, start TEXT NOT NULL REFERENCES event,
 finish TEXT REFERENCES event, provenance TEXT NOT NULL REFERENCES provenance, CHECK((object IS NULL)!=(value IS NULL)));
CREATE INDEX fact_subject ON fact(subject,predicate);
CREATE INDEX fact_object ON fact(object);
CREATE TABLE report(id TEXT PRIMARY KEY REFERENCES entity, content_event TEXT REFERENCES event, sender TEXT REFERENCES entity,
 recipient TEXT REFERENCES entity, channel TEXT NOT NULL, origin TEXT REFERENCES entity,destination TEXT REFERENCES entity,
 dispatch TEXT REFERENCES event, delivery TEXT REFERENCES event, claim TEXT NOT NULL);
CREATE TABLE evidence(id TEXT PRIMARY KEY,observer TEXT REFERENCES entity,subject TEXT REFERENCES entity,predicate TEXT REFERENCES predicate(name),
 claim TEXT NOT NULL,kind TEXT NOT NULL,confidence TEXT NOT NULL,observed TEXT REFERENCES event,
 acquired TEXT REFERENCES event,report_id TEXT REFERENCES report, description TEXT NOT NULL);
CREATE TABLE succession_candidate(title TEXT REFERENCES entity, candidate TEXT REFERENCES entity,priority INTEGER NOT NULL,
 PRIMARY KEY(title,candidate),UNIQUE(title,priority));
CREATE TABLE map_seat(idx INTEGER PRIMARY KEY,house TEXT REFERENCES entity,place TEXT REFERENCES entity,region TEXT REFERENCES entity,
 x REAL,y REAL,sigil TEXT,colour TEXT);
CREATE TABLE source_manifest(source TEXT PRIMARY KEY,sha256 TEXT NOT NULL);
""")
for name,path in [('world register',SOURCE_DB),('extended register',SOURCE_BOOK)]:
    db.execute('INSERT INTO source_manifest VALUES (?,?)',(name,hashlib.sha256(path.read_bytes()).hexdigest()))
for k,v in [('register','Established world register'),('opening','Opening-era configuration'),('demo','Authored alternate timeline'),('rule','Deterministic world rule'),('atlas','Illustrative cartography')]:
    db.execute('INSERT INTO provenance VALUES (?,?)',(k,v))
for cfg,title,desc,end,parent in [
 ('opening','Opening court','298 AC, immediately before the death of Jon Arryn.',0,None),
 ('succession','The succession of Winterfell','Alternate 298 AC. Eddard and Sansa have been summoned to the capital during Robert’s reign. Jon Arryn remains Hand.',16,'opening')]:
    db.execute('INSERT INTO configuration VALUES (?,?,?,?,?)',(cfg,title,desc,end,parent))
book=openpyxl.load_workbook(SOURCE_BOOK,read_only=True,data_only=True)
sections={}
for sheet in book:
    it=iter(sheet.values);keys=next(it)
    rows=[{k:v for k,v in zip(keys,r) if k and v is not None} for r in it]
    sections[sheet.title]=rows
    db.executemany('INSERT INTO source_record VALUES (?,?,?)',[(sheet.title,i+1,json.dumps(r,ensure_ascii=False)) for i,r in enumerate(rows)])
def add(id,name,kind,description='',origin='demo',details=None):
    db.execute('INSERT OR IGNORE INTO entity VALUES (?,?,?,?)',(id,name,kind,description))
    db.execute('INSERT OR REPLACE INTO identity VALUES (?,?,?,?)',(id,kind,origin,json.dumps(details or {},ensure_ascii=False)))
    return id
inactive={'person.young_griff','person.yara_greyjoy','person.talisa_maegyr'}
for id,name,kind,desc in db.execute('SELECT * FROM entity').fetchall():
    if id in inactive:continue
    k={'person':'Character','dynasty':'House','culture':'Culture','faith tradition':'Faith'}.get(kind,'Geography')
    add(id,name,k,origin='register',details={'Classification':kind})
for r in sections['Governments, Inst. and Offices']:
    if r['Record type'] in ['Government','Institution','Office']:
        add(r['Stable ID'],r['Name'],r['Record type'],r['Jurisdiction'],'register',{k:r[k] for k in ['Jurisdiction','Powers','Limits'] if k in r})
for section in ['Cultures','Faiths']:
    for r in sections[section]:
        fields={k:v for k,v in r.items() if k not in ['Aliases','Entity ID','Type','Name','Description'] and 'AMP' not in k}
        db.execute('UPDATE identity SET details=? WHERE id=?',(json.dumps(fields),r['Entity ID']))
def event(id,h,seq,label,module='AION',cause=None,actor=None,place=None,cfg='succession',origin='demo'):
    db.execute('INSERT INTO event VALUES (?,?,?,?,?,?,?,?,?,?)',(id,cfg,h,seq,label,module,cause,actor,place,origin))
    return id
base=event('opening.seal',0,0,'The opening court is recorded','ARK',cfg='opening',origin='opening')
def pred(p):
    db.execute('INSERT OR IGNORE INTO predicate VALUES (?,?)',(p,p.replace('_',' ')))
def fact(a,p,b=None,*,value=None,start=base,source='opening'):
    pred(p)
    cfg=db.execute('SELECT config FROM event WHERE id=?',(start,)).fetchone()[0]
    key='|'.join(map(str,[cfg,a,p,b,value,start]))
    id='fact.'+hashlib.sha256(key.encode()).hexdigest()[:20]
    db.execute('INSERT OR IGNORE INTO fact VALUES (?,?,?,?,?,?,?,?,?)',(id,cfg,a,p,b,value,start,None,source))
    return id
def person(key):return 'person.'+key
ned,robb,bran,rickon,sansa,arya,cat,jon,dany=map(person,['eddard_stark','robb_stark','bran_stark','rickon_stark','sansa_stark','arya_stark','catelyn_tully','jon_snow','daenerys_targaryen'])
stark='house.stark';winter='place.winterfell';capital='place.king_s_landing'
def resolve(name):
    norm=lambda s: ''.join(c for c in s.lower() if c.isalnum()).removeprefix('the')
    for id,label in db.execute('SELECT e.id,e.name FROM entity e JOIN identity i USING(id) UNION ALL SELECT entity_id,name FROM alias'):
        if norm(label)==norm(name):return id
    raise KeyError(name)
capital=resolve("King’s Landing")
for a,p,b,cfg in db.execute('SELECT * FROM relation'):
    if cfg=='baseline' and a not in inactive and b not in inactive and p not in ('claims_identity_of','endorses','marries'):
        fact(a,p,b,source='register')
atlas=json.loads((ROOT.parent/'atlas.json').read_text())
regions=['North','Vale of Arryn','Riverlands','Iron Islands','Westerlands','Reach','Stormlands','Dorne','Crownlands']
crown='government.the_iron_throne'
for i,h in enumerate(atlas['houses']):
    realm=resolve(regions[i]);seat=resolve(h['seat']);house=resolve('House '+h['name']) if i!=8 else crown
    leader=resolve(h['actor'])
    fact(house,'led_by',leader);fact(house,'seated_at',seat);fact(house,'governs',realm)
    if house!=crown:fact(house,'owes_allegiance_to',crown)
    for name,*_ in h['cultures']:fact(realm,'regional_culture',resolve(name))
    for name,*_ in h['faiths']:fact(realm,'regional_faith',resolve(name))
    db.execute('INSERT INTO map_seat VALUES (?,?,?,?,?,?,?,?)',(i,house,seat,realm,h['mx'],h['my'],atlas['devices'][i],h['color']))
for id,name in db.execute("SELECT e.id,e.name FROM entity e JOIN identity i USING(id) WHERE i.kind='Character'").fetchall():
    surname=name.split()[-1].lower()
    if db.execute('SELECT 1 FROM identity WHERE id=?',('house.'+surname,)).fetchone():fact(id,'dynastic_member_of','house.'+surname)
dead='rickard_stark brandon_stark lyanna_stark joanna_lannister steffon_baratheon cassana_estermont minisa_whent rodrik_greyjoy maron_greyjoy quellon_greyjoy luthor_tyrell aerys_ii_targaryen rhaegar_targaryen rhaella_targaryen rhaenys_targaryen elia_martell'.split()
for id, in db.execute("SELECT id FROM identity WHERE kind='Character'"):
    status='deceased' if id.split('.')[1] in dead else 'unresolved' if id.endswith('aegon_son_of_elia') else 'living'
    fact(id,'life_status',value=status)
for a,b in [('eddard_stark','catelyn_tully'),('robert_baratheon','cersei_lannister'),('jon_arryn','lysa_tully'),('stannis_baratheon','selyse_florent'),('mace_tyrell','alerie_hightower'),('balon_greyjoy','alannys_harlaw'),('doran_martell','mellario_of_norvos')]:
    fact(person(a),'married_to',person(b))
for a,b in db.execute("select distinct x.object,y.object from relation x join relation y on x.subject=y.subject and x.object<y.object where x.predicate='biological_parent_of' and y.predicate=x.predicate and x.configuration='baseline' and y.configuration='baseline'"):
    fact(a,'sibling_of',b,source='rule')
title=add('title.lord_of_winterfell','Lord of Winterfell','Title',origin='opening')
warden=add('office.warden_of_the_north','Warden of the North','Office',origin='opening');fact(warden,'office_class','office.warden')
north=resolve('North');household=add('institution.winterfell_household','Winterfell household','Institution',origin='opening')
garrison=add('institution.winterfell_garrison','Winterfell garrison','Military',origin='opening')
steward=add('role.winterfell_steward','Winterfell storekeeper','Office')
lot=add('resource.winterfell_grain','Winterfell grain reserve','Resource')
store=add('holding.winterfell_granary','Winterfell granary','Holding')
faction=add('faction.northern_court','Northern household council','Faction')
pledge=add('agreement.reserve','Household provisioning mandate','Agreement')
means=add('infrastructure.rookery','Winterfell rookery','Infrastructure')
market=add('route.northern_road','Winterfell supply road','Transportation')
for a,p,b in [(title,'held_by',ned),(title,'jurisdiction',north),(warden,'held_by',ned),(warden,'appointed_by',crown),(winter,'under_control_of',garrison),(store,'legal_owner',household),(lot,'legal_owner',household),(lot,'physical_custodian',steward),(lot,'located_at',store),(store,'located_at',winter),(means,'located_at',winter),(market,'connects',winter),(market,'connects',resolve('White Harbor')),(pledge,'principal',household),(pledge,'delegates_to',steward),(pledge,'covers',lot),(household,'administrative_authority',ned),(ned,'chairs',faction),(ned,'personal_friend_of',person('robert_baratheon')),(ned,'cultural_affiliation','culture.northerner'),(ned,'professes','faith.old_gods_of_the_forest'),(cat,'professes','faith.faith_of_the_seven'),(ned,'resides_at',winter),(sansa,'resides_at',winter),(robb,'resides_at',winter),(jon,'resides_at',winter),(dany,'resides_at',resolve('Pentos'))]:
    fact(a,p,b,source='demo' if a in [pledge,lot,store,means,market,faction] else 'opening')
for k in [ned,robb,bran,rickon,sansa,arya]:fact(k,'social_class',value='high nobility')
fact(lot,'quantity_sacks',value='40',source='demo');fact(market,'road_condition',value='open',source='demo')
fact('office.hand_of_the_king','held_by',person('jon_arryn'))
for key in ['hand_of_the_king','master_of_coin','master_of_laws','master_of_ships','master_of_whisperers','grand_maester']:
    fact('office.'+key,'serves_on','institution.small_council')
fact('institution.small_council','advises',crown)
for i,child in enumerate([robb,bran,rickon,sansa,arya],1):
    db.execute('INSERT INTO succession_candidate VALUES (?,?,?)',(title,child,i))
    fact(child,'succession_rank',value=str(i));fact(child,'claim_to',title)
for p in ['vassal_service','personal_loyalty','receives_patronage_from','trusts','rival_of']:pred(p)
fact('house.manderly','vassal_service',title)
fact(steward,'serves',household,source='demo');fact(robb,'personal_loyalty',ned,source='demo')
# Closing a shared baseline record in a branch must never end it in its parent.
db.execute('CREATE TABLE termination(fact_id TEXT REFERENCES fact, event_id TEXT REFERENCES event, PRIMARY KEY(fact_id,event_id))')
def close(a,p,when,b=None):
    query='SELECT id FROM fact WHERE subject=? AND predicate=? AND NOT EXISTS (SELECT 1 FROM termination WHERE fact_id=fact.id)'
    args=[a,p]
    if b:query+=' AND object=?';args.append(b)
    matches=db.execute(query,args).fetchall()
    if len(matches)!=1:raise ValueError((a,p,when,matches))
    db.execute('INSERT INTO termination VALUES (?,?)',(matches[0][0],when))
def change(a,p,when,b=None,value=None):
    close(a,p,when);fact(a,p,b,value=value,start=when,source='rule')
start=event('winter.open',0,0,'A royal summons brings Eddard and Sansa to court',cause=base,actor=ned,place=capital)
for actor in [ned,sansa]:change(actor,'resides_at',start,capital)
black=resolve('Castle Black')
change(jon,'resides_at',start,black)
fact(jon,'guest_at',black,start=start,source='demo')
death=event('winter.death',2,0,'Eddard dies in King’s Landing','MOIRAI',start,ned,capital)
change(ned,'life_status',death,value='deceased')
widow=event('winter.widow',2,1,'Catelyn becomes a widow','MOIRAI',death,cat,winter)
close(ned,'married_to',widow);fact(cat,'widowed_by',ned,start=widow,source='rule')
def successor():
    return db.execute("""SELECT c.candidate FROM succession_candidate c JOIN fact f ON f.subject=c.candidate
    WHERE c.title=? AND f.predicate='life_status' AND f.value='living' AND NOT EXISTS
    (SELECT 1 FROM termination t WHERE t.fact_id=f.id) ORDER BY priority LIMIT 1""",(title,)).fetchone()[0]
heir=successor()
inherit=event('winter.succession',2,2,'The hereditary title passes to '+db.execute('SELECT name FROM entity WHERE id=?',(heir,)).fetchone()[0],'MOIRAI',death,heir,winter)
change(title,'held_by',inherit,heir);change(stark,'led_by',inherit,heir)
for priority,child in enumerate([robb,bran,rickon,sansa,arya]):
    close(child,'succession_rank',inherit)
    if priority:fact(child,'succession_rank',value=str(priority),start=inherit,source='rule')
close(heir,'claim_to',inherit)
vacancy=event('winter.vacancy',2,3,'The northern wardenship falls vacant','MOIRAI',death,warden,north)
close(warden,'held_by',vacancy);fact(warden,'appointment_status',value='vacant',start=vacancy,source='rule');close(ned,'chairs',vacancy)
grant=event('winter.jurisdiction',2,4,'Administrative jurisdiction follows the hereditary title','GAIA',inherit,heir,winter)
change(household,'administrative_authority',grant,heir)
def observe(id,observer,claim,kind,confidence,observed,acquired,detail,report=None):
    db.execute('INSERT INTO evidence VALUES (?,?,?,?,?,?,?,?,?,?,?)',(id,observer,ned,'life_status',claim,kind,confidence,observed,acquired,report,detail))
for actor in [robb,jon,dany,sansa]:
    if actor!=dany:observe('memory.open.'+actor,actor,'living','Prior observation','Established at departure',start,start,'Last personal knowledge at the opening of the demonstration.')
observe('memory.witness',sansa,'deceased','Direct observation','Witnessed',death,death,'Present in the capital when her father died.')
sender=add('role.court_scribe','Royal court scribe','Character')
maester=add('person.maester_luwin','Maester Luwin','Character',origin='opening')
fact(maester,'serves',household);fact(maester,'resides_at',winter)
observe('memory.scribe',sender,'deceased','Direct observation','Witnessed',death,death,'Recorded the death at court.')
def send(key,label,author,to,origin,dest,channel,send_at,arrive,cause,content,claim,kind,confidence):
    id=add('report.'+key,label,'Report')
    dispatched=event(key+'.sent',send_at,10,label+' dispatched','AION',cause,author,origin)
    delivered=event(key+'.received',arrive,12,label+' received','AION',dispatched,to,dest)
    db.execute('INSERT INTO report VALUES (?,?,?,?,?,?,?,?,?,?)',(id,content,author,to,channel,origin,dest,dispatched,delivered,claim))
    observe('memory.'+key,to,claim,kind,confidence,content,delivered,label,report=id)
    return delivered
raven=send('royal_raven','Sealed court dispatch',sender,maester,capital,winter,'Raven',3,6,death,death,'deceased','Received report','Authenticated seal')
rumor=event('winter.rumor',4,0,'A traveler repeats an unconfirmed sighting','AION',start,robb,winter)
observe('memory.rumor',robb,'living','Rumor','Unconfirmed',start,rumor,'A traveler claims Eddard was alive when he left the capital.')
learn=send('read_seal','Reading of the court dispatch',maester,robb,winter,winter,'In person',6,7,raven,death,'deceased','Received report','Corroborated by seal')
recognition=event('winter.recognition',8,0,'The household recognizes Robb’s authority','MOIRAI',learn,robb,winter)
fact(household,'recognizes',robb,start=recognition,source='rule')
fact(garrison,'answers_to',robb,start=recognition,source='rule')
send('north_raven','Castle Black relay',maester,jon,winter,black,'Raven',8,14,raven,death,'deceased','Received report','Named sender')
cons=event('winter.issue',10,0,'The steward issues two sacks under the existing mandate','GAIA',recognition,steward,store)
change(lot,'quantity_sacks',cons,value='38')
event('winter.close',16,0,'The northern communication watch closes','AION','north_raven.received',maester,winter)
# Persistent census and economic records from the atlas. Quantities are illustrative.
for (i,region,seat),count in zip(db.execute('SELECT idx,region,place FROM map_seat ORDER BY idx').fetchall(),[38,26,46,12,40,67,28,24,55]):
    fact(region,'household_count',value=str(count*100),source='demo')
    fact(seat,'regional_seat_of',region)
    fact(seat,'map_marker',value='seat',source='atlas')
for place,x,y in [(capital,0,0),(black,425,206),(winter,341,390),(resolve('White Harbor'),480,572),(resolve('Pentos'),909,920),(resolve('Braavos'),921,652)]:
    if place==capital:
        x,y=db.execute('SELECT x,y FROM map_seat WHERE place=?',(place,)).fetchone()
    fact(place,'atlas_xy',value=json.dumps([x,y]),source='atlas')
fact(winter,'administered_by',household)
fact(garrison,'stationed_at',winter)
fact('institution.kingsguard','stationed_at',capital)
fact('institution.night_s_watch','stationed_at',black)
fact('office.sovereign_of_the_iron_throne','held_by',person('robert_baratheon'))
for key in ['riverlands','north','dorne','crownlands']:
    place='place.'+key
    if db.execute('SELECT 1 FROM entity WHERE id=?',(place,)).fetchone():fact(place,'political_jurisdiction',crown)
for a,p,b in [(ned,'trusted_by',robb),(steward,'receives_patronage_from',household),(faction,'supports',stark),(household,'owes_service_to',title)]:
    fact(a,p,b,source='demo')
for actor in [robb,bran,rickon,sansa,arya]:
    fact(actor,'legitimacy',value='recognized legitimate child',source='opening')
door=add('holding.winterfell_demense','Winterfell household estates','Holding')
fact(door,'legal_owner',stark);fact(door,'located_at',north);fact(door,'jurisdiction',title)
for section in ['Households, Jobs & Obligations','Laws, Customs & Disputes','Routes, Terrain & Map Links']:
    for i,r in enumerate(sections[section]):
        keys=list(r)
        typ={'Households, Jobs & Obligations':'Agreement','Laws, Customs & Disputes':'Law','Routes, Terrain & Map Links':'Transportation'}[section]
        code='register.'+typ.lower()+'.'+str(i+1)
        add(code,str(r[keys[0]]),typ,origin='register',details={'Context':'Separate northern relief case',**r})
# A delayed, non-authoritative commercial account is retained alongside authenticated evidence.
inference=event('winter.inference',5,1,'Robb records a provisional belief at Winterfell','MOIRAI',rumor,robb,winter)
observe('memory.inference',robb,'living','Inference','Low confidence',start,inference,'The traveler’s account is consistent with his last sighting. No court seal has arrived.')
# Regional offices, minor nobility and household command remain distinct.
for house,character,label,seat_name in [
    ('house.bolton','roose_bolton','Roose Bolton','The Dreadfort'),
    ('house.manderly','wyman_manderly','Wyman Manderly','White Harbor')]:
    lord=add(person(character),label,'Character',origin='opening')
    minor=add('title.lord_'+character.split('_')[-1],'Lord of '+seat_name,'Title',origin='opening')
    for a,p,b in [(house,'led_by',lord),(lord,'dynastic_member_of',house),(minor,'held_by',lord),
                  (minor,'jurisdiction',resolve(seat_name)),(house,'owes_feudal_service_to',title)]:
        fact(a,p,b)
    fact(lord,'life_status',value='living');fact(lord,'social_class',value='regional lord')
knight=add('person.gregor_clegane','Gregor Clegane','Character',origin='opening')
landed=add('title.clegane_keep','Landed knighthood of House Clegane','Title',origin='opening')
clegane=add('house.clegane','House Clegane','House',origin='opening')
fact(landed,'held_by',knight);fact(knight,'dynastic_member_of',clegane);fact(clegane,'owes_feudal_service_to','house.lannister')
fact(knight,'social_class',value='landed knight');fact(knight,'life_status',value='living')
lf=add('person.petyr_baelish','Petyr Baelish','Character',origin='opening')
fact('office.master_of_coin','held_by',lf);fact(lf,'institutional_member_of','institution.small_council')
fact(lf,'politically_affiliated_with',crown)
fact(lf,'rival_of',ned,source='demo');fact(ned,'regards_with_suspicion',lf,source='demo')
fact(lf,'publicly_professes_loyalty_to',crown,source='demo')
fact(lf,'private_ambition',value='Increase personal influence at court',source='demo')
bread=add('resource.household_bread','Winterfell bread issue','Resource')
bake=event('winter.baking',12,0,'The household converts the issued grain into bread','GAIA',cons,steward,store)
fact(bread,'produced_from',lot,start=bake,source='demo');fact(bread,'quantity_loaves',value='16',start=bake,source='demo')
fact(bread,'legal_owner',household,start=bake,source='demo');fact(bread,'physical_custodian',steward,start=bake,source='demo')
fact(bread,'located_at',store,start=bake,source='demo')
# A courier supplies independent corroboration after the raven. Travel times are authored.
send('seal_courier','Duplicate court letter',sender,robb,capital,winter,'Messenger',4,15,death,death,'deceased','Received report','Second sealed copy')
db.execute('CREATE TABLE map_landmark(place TEXT PRIMARY KEY REFERENCES entity,x REAL NOT NULL,y REAL NOT NULL)')
for place in [black,resolve('White Harbor'),resolve('Pentos'),resolve('Braavos')]:
    x,y=json.loads(db.execute("SELECT value FROM fact WHERE subject=? AND predicate='atlas_xy'",(place,)).fetchone()[0])
    db.execute('INSERT INTO map_landmark VALUES (?,?,?)',(place,x,y))
from districts import install
install(db,ROOT.parent)
assert not db.execute('PRAGMA foreign_key_check').fetchall()
db.commit();db.execute('VACUUM');db.close()
