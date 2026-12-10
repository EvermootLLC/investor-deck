// Authored tracks in atlas coordinates. Hours are offsets from the first relief checkpoint.
export const tracks=[
 {kind:'Galley',name:'Narrow Sea galley',from:'White Harbor',to:'Braavos',points:[[480,572],[580,610],[730,630],[921,652]],duration:22,start:0},
 {kind:'Envoy',name:'Northern envoy',from:'Winterfell',to:'White Harbor',points:[[341,390],[375,420],[405,482],[480,572]],duration:19,start:0},
 {kind:'Raven',name:'Winterfell rookery raven',from:'Winterfell',to:'Riverrun',points:[[341,390],[303,610],[330,690],[315,834]],duration:8,start:0},
 {kind:'Army',name:'Riverlands levy',from:'Riverrun',to:'The Twins',points:[[315,834],[320,810],[330,780],[348,737]],duration:21,start:0},
 {kind:'Caravan',name:'Relief grain carrier',from:'Winterfell',to:'White Harbor',points:[[341,390],[425,510],[425,510],[480,572]],hours:[25,27,47,55],duration:30,start:25}
];
export function position(track,elapsed){
 let times=track.hours||[0,1,2,3].map(i=>track.start+i*track.duration/3);
 if(elapsed<times[0]||elapsed>times[3])return null;
 let i=times.findIndex((t,j)=>j>0&&t>=elapsed)-1;
 if(i<0)i=2;
 let f=(elapsed-times[i])/(times[i+1]-times[i]);
 return track.points[i].map((p,k)=>p+(track.points[i+1][k]-p)*f);
}
