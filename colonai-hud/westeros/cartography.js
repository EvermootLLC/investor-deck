// Relief marks are clipped to the political coastlines so seat and route coordinates stay exact.
(()=>{
 const atlas=$('atlas'),defs=atlas.querySelector('defs'),terrain=$('terrainInk');
 const land=svg('clipPath',{id:'landMask'});
 atlas.querySelectorAll('.territory').forEach(p=>land.append(svg('path',{d:p.getAttribute('d')})));
 land.append(svg('use',{href:'#essosShore'}));defs.append(land);
 let seed=427;function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 for(const [cx,cy,rx,ry,count,mountains] of [[310,326,135,107,230,0],[266,507,110,86,150,0],[463,766,50,110,80,1],[188,1005,67,110,80,1],[384,1364,150,55,115,1],[476,1163,70,52,95,0],[1020,856,105,140,165,1],[1040,1195,120,106,180,0]]){
  for(let i=0;i<count;i++){
   const a=random()*6.283,r=Math.sqrt(random()),x=cx+Math.cos(a)*r*rx,y=cy+Math.sin(a)*r*ry,z=.45+random()*.8;
   terrain.append(svg('use',{href:mountains?'#crag':'#pine',transform:'translate('+x+' '+y+') scale('+z+')'}));
  }
 }
})();
