"""Compile illustrative atlas districts. Political subdivisions use realm masks.
Physical districts use continent masks, independently of political borders."""
import json, re, hashlib
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

def install(db,root):
    mask=np.array(Image.open(root/'regions.png'))
    height,width=mask.shape
    y,x=np.mgrid[:height,:width]
    db.execute('CREATE TABLE atlas_district(code INTEGER PRIMARY KEY,view TEXT,entity_id TEXT REFERENCES entity,realm_id TEXT REFERENCES entity,x INTEGER,y INTEGER)')
    tiles=np.zeros((height,width,3),dtype=np.uint8)
    realms=db.execute('SELECT idx,region,place,x,y FROM map_seat ORDER BY idx').fetchall()
    def feature(id,name,kind,fields):
        db.execute('INSERT OR IGNORE INTO entity VALUES (?,?,?,?)',(id,name,kind,'Illustrative atlas'))
        db.execute('INSERT OR IGNORE INTO identity VALUES (?,?,?,?)',(id,kind,'atlas',json.dumps(fields)))
    def edge(a,p,b):
        db.execute('INSERT OR IGNORE INTO predicate VALUES (?,?)',(p,p.replace('_',' ')))
        key=hashlib.sha256((a+p+b).encode()).hexdigest()[:20]
        db.execute('INSERT OR IGNORE INTO fact VALUES (?,?,?,?,?,?,?,?,?)',('atlas.'+key,'opening',a,p,b,None,'opening.seal',None,'atlas'))
    def slug(n):return re.sub('[^a-z0-9]+','_',n.lower()).strip('_')
    def record(view,id,parent,px,py):
        code=db.execute('SELECT count(*)+1 FROM atlas_district').fetchone()[0]
        db.execute('INSERT INTO atlas_district VALUES (?,?,?,?,?,?)',(code,view,id,parent,px,py))
        return code
    def divide(channel,area,points,limit=None):
        yy,xx=np.where(area)
        if not points or not len(xx):return
        # Small cartographic deviations avoid ruler-straight inland borders.
        xy=np.column_stack((xx+9*np.sin(yy/29)+4*np.sin(xx/13),yy+8*np.sin(xx/33)))
        dist,index=cKDTree([(px,py) for _,px,py in points]).query(xy)
        value=np.array([p[0] for p in points])[index]
        if limit:value[dist>limit]=0
        tiles[yy,xx,channel]=value
    groups=[
      'Winterfell:341,390|Last Hearth:480,255|Dreadfort:475,345|Karhold:571,280|Deepwood Motte:236,335|Bear Island:222,254|Torrhen’s Square:254,463|Barrowton:251,535|White Harbor:467,566|Greywater Watch:387,645',
      'The Eyrie:505,798|Runestone:555,787|Gulltown:590,850|Ironoaks:475,833',
      'Riverrun:299,935|The Twins:318,748|Harrenhal:406,933|Seagard:266,790',
      'Pyke:141,892|Great Wyk:115,841|Harlaw:159,852',
      'Casterly Rock:140,1062|Castamere:190,952|The Golden Tooth:256,969',
      'Highgarden:246,1298|Oldtown:196,1390|Horn Hill:293,1320|Tumbleton:362,1147',
      'Storm’s End:611,1236|Blackhaven:459,1293|Nightsong:409,1320',
      'Sunspear:668,1490|Yronwood:485,1411|Starfall:309,1446',
      'King’s Landing:497,1093|Rosby:520,1040|Stokeworth:481,1020|Dragonstone:630,960']
    for (i,region,seat,px,py),group in zip(realms,groups):
        rc=record('Realms',region,'government.the_iron_throne',px,py)
        edge(region,'political_subdivision_of','government.the_iron_throne')
        tiles[:,:,0][mask==i+2]=rc
        points=[]
        for item in group.split('|'):
            label,coords=item.split(':');sx,sy=map(int,coords.split(','))
            id='subrealm.'+slug(label);feature(id,label,'Subrealm',{'Atlas rank':'Duchy-equivalent','Boundary':'Illustrative jurisdiction'})
            edge(id,'political_subdivision_of',region)
            seatId={'Dreadfort':'place.the_dreadfort','Storm’s End':'place.storm_s_end','King’s Landing':'place.king_s_landing'}.get(label,'place.'+slug(label))
            feature(seatId,label,'Geography',{'Classification':'seat'});edge(id,'seated_at',seatId)
            points.append((record('Subrealms',id,region,sx,sy),sx,sy))
        divide(1,mask==i+2,points)
    cities=[('Braavos',921,652),('Lorath',1090,582),('Pentos',909,920),('Norvos',1150,796),('Qohor',1283,911),('Myr',916,1110),('Tyrosh',854,1388),('Lys',990,1450),('Volantis',1210,1375)]
    points=[]
    for name,px,py in cities:
        id='place.'+slug(name);rc=record('Realms',id,None,px,py)
        feature('polity.'+slug(name),name+' city-state','Government',{'Political status':'Independent Free City'})
        edge(id,'seat_of_free_city','polity.'+slug(name))
        points.append((rc,px,py))
    divide(0,mask==11,points,100)
    # Island seats remain selectable even where the inherited coastal mesh is too coarse.
    for rc,px,py in points:
        tiles[:,:,0][(x-px)**2+(y-py)**2<8**2]=rc
    tiles[:,:,1][tiles[:,:,0]>=points[0][0]]=tiles[:,:,0][tiles[:,:,0]>=points[0][0]]
    geo=[
    ('The Frozen Shore',400,110),('The Haunted Forest',530,170),('The Gift',415,235),('The Last Lands',486,275),('The Wolfswood',257,354),('Red Lands',504,386),('Winterfell Uplands',352,412),('Stony Shore',145,465),('The Barrows and Rills',291,523),('The White Knife',436,506),('Cape Kraken',186,612),('The Neck',381,648),('The Sisters',582,700),('The Fingers',584,765),('Mountains of the Moon',461,797),('The Vale',530,834),('The Trident',348,889),('Iron Islands',139,863),('The Rock',180,1020),('The Blackwater',460,1043),('The Goldroad',310,1083),('The Mander',270,1212),('The Kingswood',506,1164),('The Rainwood',593,1290),('The Marches',420,1334),('The Red Mountains',385,1392),('The Drylands',463,1460),('The Greenblood',605,1478)]
    east=[('Braavosi Coast',947,666),('Lorathi Coast',1090,590),('Andalos',1010,793),('Hills of Norvos',1169,787),('Forest of Qohor',1280,890),('Flatlands',984,948),('Myrish Coast',936,1106),('Disputed Lands',994,1270),('Lower Rhoyne',1190,1254),('Volantene Coast',1215,1380)]
    for rows,area in [(geo,(mask>0)&(mask<11)),(east,mask==11)]:
        points=[]
        for name,px,py in rows:
            id='terrain.'+slug(name);feature(id,name,'Geographic territory',{'Boundary':'Illustrative geographic extent','Classification':'Physical region'})
            points.append((record('Geographic territories',id,None,px,py),px,py))
        divide(2,area,points)
    Image.fromarray(tiles).save(root/'districts.png',optimize=True)
