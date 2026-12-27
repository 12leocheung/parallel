const D=require('../site/data.js');globalThis.EARTH_DATA=D;try{globalThis.EARTH_BRAIN=require('../site/brain.js')}catch(e){}
const {World,YEAR,METRICS,ACT}=require('../site/engine.js');
const ref=require('./sky_reference.json');
let t=Date.now();const w=new World({},+process.argv[2]||1);const mon=Array.from({length:12},()=>[0,0,0,0]);
console.log('spin ms',Date.now()-t);t=Date.now();const Y=+process.argv[3]||30;
for(let i=0;i<Y*YEAR;i++){w.step();const m=Math.min(11,((w.sunLon-280+360)%360)/30|0);const q=mon[m];q[0]+=w.air;q[1]+=w.rainMm;q[2]++;q[3]+=w.sea}
console.log('ms',Date.now()-t);
console.log('air',mon.map(q=>(q[0]/q[2]).toFixed(1)).join(' '));console.log('sea',mon.map(q=>(q[3]/q[2]).toFixed(1)).join(' '));console.log('rain',mon.map(q=>(q[1]/q[2]*30.4/7).toFixed(0)).join(' '));
for(const y of w.years.filter((_,i)=>i%3==0))console.log(y.year,METRICS.map(m=>m.id+':'+y[m.id].toFixed(m.dp)).join(' '),'b',y.births,'d',y.deaths,'in',y.arrivals,'out',y.leavers,'hd',y.harvestDay.toFixed(0),'gT',y.globalT.toFixed(2),'act',y.act.map(x=>x.toFixed(0)).join('/'));
