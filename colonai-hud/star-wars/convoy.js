// Each corridor has one contracted hull. The dispatcher allows one active flight per corridor.
const fleet = [
 ['Millennium Falcon','Light freighter','YT-1300','Han Solo','Modified Corellian freighter flown with Chewbacca.','M-15 -7Q-26 8-14 18Q0 30 14 18L20 7 17-5 11-4 7-23 2-11-2-11-7-23-10-7Z'],
 ['Ghost','Armed freighter','VCX-100','Hera Syndulla','Mobile home and command ship of the Spectres.','M0-25 19 4 14 18 8 13 0 20-8 13-14 18-19 4Z'],
 ['Blue Kiln','Bulk hauler','Foundry K-8','Iria Pell','Rebuilt from a ceramic ore barge at Coronet.','M-8-22H8V-14H16V14H8V22H-8V14H-16V-14H-8Z'],
 ['Quiet Dividend','Courier','Ledger-class packet','Vey Olan','Bought by its crew after twelve years of bonded service.','M0-25 7-3 18 15 2 12 0 19-2 12-18 15-7-3Z'],
 ['Copper Moth','Packet ship','Vela twin-boom','Nilo Marr','Its folding radiators once cooled a survey station.','M0-18 5-5 21-16 16 14 5 10 0 19-5 10-16 14-21-16-5-5Z'],
 ['Latchkey','Port tender','Dovetail tug','Sen Ralo','Its captain still keeps the key to its first berth.','M-10-19H7L13-8V4H20V13H5V20H-10V9H-16V-6H-10Z'],
 ['Ember Choir','Relief carrier','Cinder heavy lift','Tessa Vor','Converted from a furnace tender to a relief ship.','M0-23 11-11 16-13 18 16 9 13 0 20-9 13-18 16-16-13-11-11Z'],
 ['Silver Finch','Fast transport','Needlewing II','Oro Tal','A retired survey runner fitted with sealed cargo cells.','M0-25 5-4 21 12 4 8 0 22-4 8-21 12-5-4Z'],
 ['Last Lantern','Charter freighter','Lantern-class lighter','Kes Varo','Former Sullustan rescue tender. Its dorsal beacon still guides arrivals into Cloud City.','M-6-22H6L9-9 17-3 17 12 8 10 6 20H-6L-8 10-17 12-17-3-9-9Z'],
 ['Sandglass','Desert lighter','Brassfin skiff','Uma Rin','Flies condenser components to isolated moisture farms.','M-12-21 0-12 12-21 10-3 18 11 6 17 0 13-6 17-18 11-10-3Z']
];
const charter=8;
let compareDelay=false, pinnedCharter=null;
function recordCharter(f){
 state.charter={id:f.id,depart:f.depart,due:f.due,qty:f.qty,stock:state.stock[10],remaining:state.stock[7],deadline:f.due,status:'In transit'};

}
function convoyView(){
 const c=pinnedCharter||state.charter;
 if(!c){$('charterStatus').textContent='Awaiting dispatch';$('reasons').textContent='Sullust is holding its port reserve. The next available cargo will open the charter.';$('comparison').replaceChildren();$('terms').textContent='';$('delayTest').disabled=true;return}
 $('delayTest').disabled=false;
 const active=state.flights.find(f=>f.id===c.id);
 const eta=pinnedCharter?c.due:(active?.due??c.due);
 $('charterStatus').textContent=c.status+' · W'+c.depart;
 $('reasons').textContent=systems[7].actor+' releases '+c.qty+' crates to meet the lifting crew’s order. Capt. Kes Varo wants a beacon check after a failed approach. The port retains '+c.remaining+' crates left after loading.';
 $('terms').textContent='Cloud City receiving slot W'+c.deadline+' · Cargo: '+c.qty+' crates';
 // Illustrative berth timing distribution: early, on time, one or two watches late.
 function forecast(due){
  const odds=[0,0,0];
  for(const [offset,weight] of [[-1,12],[0,62],[1,20],[2,6]]){
   const late=due+offset-c.deadline; odds[late<=0?0:late===1?1:2]+=weight;
  }
  return odds;
 }
 const base=forecast(eta),alt=forecast(eta+1);
 const choice=p=>p[0]>=50?'Wait for charter':'Book local cover';
 $('comparison').innerHTML='<thead><tr><th>POE · berth model</th><th>ETA W'+eta+'</th><th>'+(compareDelay?'ETA W'+(eta+1):'+1 watch')+'</th></tr></thead><tbody>'+['Slot met','One watch late','Later arrival',systems[10].actor+' · buyer'].map((v,i)=>'<tr><th>'+v+'</th><td>'+(i<3?base[i]+'%':choice(base))+'</td><td>'+(compareDelay?(i<3?alt[i]+'%':choice(alt)):'·')+'</td></tr>').join('')+'</tbody>';
 $('delayTest').textContent=compareDelay?'Clear delay test':'Test one-watch delay';
 $('delayTest').setAttribute('aria-pressed',compareDelay);
}
