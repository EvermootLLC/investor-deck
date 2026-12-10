const goods=['Grain','Timber','Wool','Iron'];
const colors=['#d9b474','#82b3a1','#9caac2','#b87e69'];
const money=new Intl.NumberFormat('en',{maximumFractionDigits:0});
function price(t,r,i){
 return Math.round((8+3*i+r*.6)*(1+.12*Math.sin(t*.13+r+i)+.08*Math.sin(t*.043+i*1.7)) * 10)/10;
}
function sample(t,r){
 const values=goods.map((_,i)=>{
   const lots=Math.round(22+6*r+7*i+9*Math.sin(t*.21+i+r)+5*Math.cos(t*.079+r));
   const unit=price(t,r,i);
   return {lots,unit,total:Math.round(lots*unit)};
 });
 return {values,total:values.reduce((n,v)=>n+v.total,0),lots:values.reduce((n,v)=>n+v.lots,0)};
}
function snapshot(t,selection){
 const rows=selection==='all'?Array.from({length:9},(_,r)=>sample(t,r)):[sample(t,Number(selection))];
 const values=goods.map((_,i)=>{const total=rows.reduce((n,r)=>n+r.values[i].total,0),lots=rows.reduce((n,r)=>n+r.values[i].lots,0);return {total,lots,unit:total/lots}});
 return {values,total:values.reduce((n,v)=>n+v.total,0),lots:values.reduce((n,v)=>n+v.lots,0)};
}
const fmt=v=>money.format(v);
const delta=(a,b)=>{const pct=(a-b)*100/b;return (pct>=0?'+':'')+pct.toFixed(1)+'%'};
function metric(label,value,change){return '<div class="reading"><small>'+label+'</small><strong>'+value+'</strong><span>'+change+'</span></div>'}
function spark(values,color){
 const lo=Math.min(...values),range=Math.max(0.001,Math.max(...values)-lo);
 const points=values.map((v,i)=>(i*68/(values.length-1)).toFixed(1)+','+(19-(v-lo)*16/range).toFixed(1)).join(' ');
 return '<svg class="spark" viewBox="0 0 70 22" aria-hidden="true"><polyline points="'+points+'" fill="none" stroke="'+color+'" stroke-width="1.6"/></svg>';
}
function plot(series){
 const W=440,H=134,left=40,right=10,top=10,bottom=24;
 const min=Math.floor(Math.min(...series)*.97/100)*100,max=Math.ceil(Math.max(...series)*1.03/100)*100;
 const x=i=>left+i*(W-left-right)/(series.length-1),y=v=>H-bottom-(v-min)/(max-min)*(H-bottom-top);
 const points=series.map((v,i)=>x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ');
 const grid=[min,(min+max)/2,max].map(v=>'<line x1="'+left+'" x2="'+(W-right)+'" y1="'+y(v)+'" y2="'+y(v)+'"/><text x="'+(left-5)+'" y="'+(y(v)+4)+'" text-anchor="end">'+(v>=1000?(v/1000).toFixed(1)+'k':fmt(v))+'</text>').join('');
 return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Trade turnover over the latest 24 market ticks. Current value '+fmt(series.at(-1))+' silver."><g class="grid">'+grid+'</g><polygon points="'+left+','+(H-bottom)+' '+points+' '+(W-right)+','+(H-bottom)+'" fill="#c6a163" opacity=".12"/><polyline points="'+points+'" fill="none" stroke="#e3bd7d" stroke-width="2.3"/><circle class="beacon" cx="'+x(series.length-1)+'" cy="'+y(series.at(-1))+'" r="4" fill="#f7d79b"/><text x="'+left+'" y="130">23 ticks ago</text><text x="430" y="130" text-anchor="end">Latest</text></svg>';
}
export function marketBoard(seats,regionName,context){
 const filter=document.getElementById('region'),body=document.getElementById('marketbody');
 filter.add(new Option('All realms','all'));seats.forEach(s=>filter.add(new Option(regionName(s.region),String(s.idx))));
 let last='';
 function paint(){
  const c=context();if(!c)return;
  const key=c.history===null?Math.floor(Date.now()/3000):c.history;
  const identity=[key,c.history,filter.value,c.observer].join('|');if(identity===last)return;last=identity;
  filter.disabled=Boolean(c.observer);
  if(c.observer){body.innerHTML='<p class="marketnote">Market estimates are available in the objective world perspective.</p>';return}
  const history=Array.from({length:24},(_,i)=>snapshot(key-23+i,filter.value)),now=history.at(-1),prev=history.at(-2);
  let start=0;
  const arcs=now.values.map((v,i)=>{const end=start+100*v.total/now.total;const s=colors[i]+' '+start+'% '+end+'%';start=end;return s}).join(',');
  const regions=seats.map(s=>({name:regionName(s.region),...sample(key,s.idx)})).sort((a,b)=>b.total-a.total);
  const rank=regions.map(r=>'<div class="rank"><span>'+r.name+'</span><i><b style="width:'+r.total/regions[0].total*100+'%"></b></i><strong>'+fmt(r.total)+'</strong></div>').join('');
  const composition=now.values.map((v,i)=>'<li><i style="background:'+colors[i]+'"></i>'+goods[i]+'<b>'+(100*v.total/now.total).toFixed(1)+'%</b></li>').join('');
  body.innerHTML='<div class="readings">'+metric('Turnover',fmt(now.total),'silver · '+delta(now.total,prev.total))+metric('Volume',fmt(now.lots),'lots · '+delta(now.lots,prev.lots))+metric('Grain price',now.values[0].unit.toFixed(1),'silver per lot')+'</div><div class="charts"><figure class="trend"><figcaption>Trade turnover <small>SILVER</small></figcaption>'+plot(history.map(x=>x.total))+'</figure><figure class="share"><figcaption>Share of trade value</figcaption><div class="mix"><div class="donut" role="img" aria-label="Trade value by commodity" style="background:conic-gradient('+arcs+')"></div><ul>'+composition+'</ul></div></figure></div><div class="marketdetail"><h3>Commodity ledger</h3><table><thead><tr><th>Commodity</th><th>Lots</th><th>Silver / lot</th><th>Turnover</th></tr></thead><tbody>'+now.values.map((v,i)=>'<tr><th>'+goods[i]+spark(history.map(h=>h.values[i].unit),colors[i])+'</th><td>'+fmt(v.lots)+'</td><td>'+v.unit.toFixed(1)+'</td><td>'+fmt(v.total)+'</td></tr>').join('')+'</tbody></table><h3 class="ranktitle">Turnover by region <small>SILVER</small></h3>'+rank+'</div><p class="marketnote"><i></i>'+(c.history===null?'Market sample every 3 seconds · independent of the scenario clock':'Historical market sample · H+'+c.history)+'</p>';
 }
 filter.onchange=paint;setInterval(()=>{if(!document.hidden)paint()},500);return paint;
}
