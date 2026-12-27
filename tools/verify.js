// Reality check: runs our unmodified universe with several seeds and scores it against measurements.
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');
const D=require('../site/data.js');globalThis.EARTH_DATA=D;globalThis.EARTH_BRAIN=require('../site/brain.js');
const E=require('../site/engine.js');const YRS=+process.argv[2]||12;
if(!isMainThread){ for(const s of workerData){ const w=new E.World({},s),mon=Array.from({length:12},()=>[0,0,0]);
  for(let i=0;i<YRS*E.YEAR;i++){w.step();const q=mon[Math.min(11,((w.sunLon-280+360)%360)/30|0)];q[0]+=w.air;q[1]+=w.rainMm;q[2]++;}
  const o={}; const Y=w.years; for(const k of Object.keys(Y[0])) if(typeof Y[0][k]==='number') o[k]=Y.reduce((a,y)=>a+y[k],0)/Y.length; o.act=E.ACT.map((_,i)=>Y.reduce((a,y)=>a+y.act[i],0)/Y.length);
  o.birthRate=1000*o.births/o.pop;o.deathRate=1000*o.deaths/o.pop;o.growth=100*(Math.pow(Y[Y.length-1].pop/400,1/(YRS+2))-1);o.tideMax=Math.max(...Y.map(y=>y.tide));o.warming=(Y[Y.length-1].globalT-Y[0].globalT)/(Y.length-1)*10;
  o.old=100*w.alive.filter(p=>p.age>=65).length/w.alive.length;o.partner=100*w.alive.filter(p=>p.age>=25&&p.partner).length/w.alive.filter(p=>p.age>=25).length;
  o.jan=mon[0][0]/mon[0][2];o.jul=mon[6][0]/mon[6][2];o.rm=mon.map(q=>q[1]/q[2]*30.4/7);o.am=mon.map(q=>q[0]/q[2]);o.friends=w.alive.reduce((a,p)=>a+(p.friends||0),0)/w.alive.length;
  parentPort.postMessage(o);} }
else{ const n=4,all=[];Promise.all(Array.from({length:n},(_,i)=>new Promise((r,j)=>{const w=new Worker(__filename,{workerData:[i+1,i+5],argv:[YRS]});w.on('message',m=>all.push(m));w.on('error',j);w.on('exit',r)}))).then(()=>{
  const av=k=>all.reduce((a,o)=>a+o[k],0)/all.length,sd=k=>Math.sqrt(all.reduce((a,o)=>a+(o[k]-av(k))**2,0)/(all.length-1));
  const T=[['temp',11.2,'C'],['jan',6.3,'C'],['jul',17.4,'C'],['rain',941,'mm'],['tideMax',3.7,'m'],['yield',7.8,'t/ha'],['harvestDay',216,'day'],['warming',.24,'C/decade'],['lifeExp',82,'yrs'],['tfr',1.5,''],['birthRate',6.5,'/1000'],['deathRate',13,'/1000'],['growth',.2,'%/yr'],['old',30,'% 65+'],['partner',61,'% 25+'],['workHours',31.8,'h'],['employment',75,'%'],['gini',.33,''],['foodShare',12,'%'],['mood',7.5,'/10'],['lonely',7,'%'],['crime',25,'/1000'],['illness',.6,'/yr'],['income',0,'£'],['friends',0,'']];
  for(const [k,t,u] of T) console.log(k.padEnd(11),av(k).toFixed(2).padStart(8),'±'+sd(k).toFixed(2).padEnd(6),'real',t,u);
  const L=k=>all[0][k].map((_,i)=>(all.reduce((a,o)=>a+o[k][i],0)/all.length).toFixed(k==='rm'?0:1)).join(' ');console.log('rain/mo',L('rm'));console.log('air/mo',L('am'));console.log('hours',E.ACT.map((a,i)=>a+' '+L('act').split(' ')[i]).join(', '));
  require('fs').writeFileSync(__dirname+'/verify.json',JSON.stringify(Object.fromEntries(T.map(([k,t])=>[k,[av(k),sd(k),t]]))));
 }); }
