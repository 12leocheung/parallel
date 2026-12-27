#!/usr/bin/env node
/* Compare our universe with one where you changed a rule.
   node run.js moonMass=0 --years 30 --seeds 6      node run.js --rules   (lists every rule)
   Add --place singapore (or any file name in site/places) to simulate somewhere else. */
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads'),os=require('os');
globalThis.EARTH_DATA=require('./site/data.js');globalThis.EARTH_BRAIN=require('./site/brain.js');const E=require('./site/engine.js');
const pi=process.argv.indexOf('--place'),pl=isMainThread?(pi>0?process.argv[pi+1]:'wight'):workerData.place;if(pl!=='wight'){const f=__dirname+'/site/places/'+pl+'.json';if(!/^\w+$/.test(pl)||!require('fs').existsSync(f)){console.error('Unknown place '+pl);process.exit(1)}EARTH_DATA={...EARTH_DATA,...JSON.parse(require('fs').readFileSync(f))}}
if(!isMainThread){ for(const [seed,rules,years,tag] of workerData.jobs){ const w=new E.World(rules,seed).run(years),Y=w.years.slice(-Math.min(5,years)); parentPort.postMessage({seed,tag,m:Object.fromEntries(E.METRICS.map(k=>[k.id,Y.reduce((a,y)=>a+y[k.id],0)/Y.length])),years:w.years}); } }
else{ const a=process.argv.slice(2),opt=(n,d)=>{const i=a.indexOf('--'+n);return i<0?d:+a[i+1]}; 
 if(a.includes('--rules')||!a.length){ for(const r of E.RULES)console.log(`${r.id.padEnd(12)} ${r.label} (normally ${r.val} ${r.unit}, ${r.min} to ${r.max}). ${r.help}`); process.exit(); }
 const rules={};for(const x of a){const m=/^(\w+)=(-?[\d.]+)$/.exec(x);if(m){if(!(m[1] in E.defaults())){console.error('Unknown rule '+m[1]+'. Try --rules');process.exit(1)}rules[m[1]]=+m[2];}}
 const years=opt('years',20),n=Math.max(2,opt('seeds',6)),jobs=[];for(let s=1;s<=n;s++)jobs.push([s,{},years,'ours'],[s,rules,years,'parallel']);
 const k=Math.max(1,Math.min(jobs.length,os.cpus().length)),out=[];Promise.all(Array.from({length:k},(_,i)=>new Promise((r,j)=>{const w=new Worker(__filename,{workerData:{place:pl,jobs:jobs.filter((_,q)=>q%k===i)}});w.on('message',m=>out.push(m));w.on('error',j);w.on('exit',r)}))).then(()=>{
  console.log(`\nLast ${Math.min(5,years)} of ${years} years, ${n} pairs of universes with matching luck. Changed: ${JSON.stringify(rules)}\n`);console.log('                              ours   parallel     change   verdict');
  for(const m of E.METRICS){const g=t=>out.filter(o=>o.tag===t).sort((x,y)=>x.seed-y.seed).map(o=>o.m[m.id]),A=g('ours'),B=g('parallel'),c=E.compare(A,B);console.log(m.label.padEnd(26),c.a.toFixed(m.dp).padStart(8),c.b.toFixed(m.dp).padStart(10),((c.d>0?'+':'')+c.d.toFixed(m.dp)).padStart(10),'  '+c.verdict);}
  const f=a.indexOf('--csv');if(f>=0){const K=Object.keys(out[0].years[0]).filter(k=>k!=='act');require('fs').writeFileSync(a[f+1],['universe,seed,'+K,...out.flatMap(o=>o.years.map(y=>[o.tag,o.seed,...K.map(k=>y[k])].join()))].join('\n'));console.log('\nYearly data written to '+a[f+1]);} }); }
