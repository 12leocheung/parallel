/* Runs one universe off the main thread. The page joins data.js, brain.js, engine.js and this file into one worker. */
(function(){
let w=null,evN=0,yrN=0;
const snap=()=>{ const A=w.alive,p=new Float64Array(A.length*6); A.forEach((q,i)=>{p[i*6]=q.id;p[i*6+1]=q.x;p[i*6+2]=q.y;p[i*6+3]=q.mood;p[i*6+4]=q.age;p[i*6+5]=q.ill;});
  const s=w.sky.p,e=9,years=w.years.slice(yrN);yrN=w.years.length; const log=w.log.filter(x=>!x.sent).slice(-60);w.log.forEach(x=>x.sent=1);
  return {people:p,years,log:log.map(x=>({y:x.y,kind:x.kind,text:x.text,ids:x.ids})),year:w.year,pop:A.length,scale:w.scale,air:w.air,rain:w.rainMm,tide:w.tide,sea:w.sea,day:w.dayFrac,g:w.g,flooded:w.flooded,wet:w.wetness,crop:w.biomass,phase:w.moonPhase,moonKm:w.moonDistKm,dist:w.dist,dec:w.dec,mood:w.meanMood,sky:Array.from(s)}; };
const full=q=>{ const d=w.describe(q); d.act=Array.from(q.hrs); d.now=q.now; const z=q.visit&&w.all.get(q.visit); d.visit=z?z.first:null; d.nowHours=q.now>=0?q.a[q.now]*q.h:0; d.alive=q.alive;d.died=q.died;d.why=q.why;d.left=q.left;d.mem=q.mem; return d; };
self.onmessage=ev=>{ const m=ev.data; let r=null; const say=p=>self.postMessage({k:m.k,p}), grow=y=>{const a=3/(3+y),o=new Earth.World(m.rules,m.seed,{progress:f=>say(f*a)});o.run(y,f=>say(a+f*(1-a)));return o;}; try{
  if(m.t==='init'){ yrN=0; w=new Earth.World(m.rules,m.seed,{progress:say}); r=snap(); }
  else if(m.t==='step'){ const due=yrN+(m.years||0); for(let i=0;i<m.n*7;i++) w.stepDay(); for(let i=0;i<14&&w.years.length<due;i++) w.stepDay(); /* 52 weeks fall a day short of a year */ r=snap(); }
  else if(m.t==='day'){ w.stepDay(); r=snap(); const A=w.alive,q=new Float64Array(A.length*3),d=w.days[(w.dow+6)%7]; A.forEach((p,i)=>{const [x,y]=w.place(p);q[i*3]=x;q[i*3+1]=y;q[i*3+2]=p.now;});
    r.place=q; r.air=w.airToday; r.tide=d.tide; r.sky=d.sky; }
  else if(m.t==='person'){ const q=w.all.get(m.id); r=q?full(q):null; }
  else if(m.t==='find'){ const s=m.q.toLowerCase(); r=w.alive.filter(q=>(q.first+' '+q.last).toLowerCase().includes(s)).slice(0,12).map(q=>[q.id,q.first+' '+q.last,q.age|0]); }
  else if(m.t==='lab'){ const o=grow(m.years); const Y=o.years.slice(-Math.min(5,m.years)); r={}; for(const k of Earth.METRICS) r[k.id]=Y.reduce((a,y)=>a+y[k.id],0)/Y.length; }
  else if(m.t==='trace'){ const o=grow(m.years); r=o.years.map(y=>[y.year,m.fields.map(f=>f==='friendsH'?y.act[2]:y[f])]); }
  self.postMessage({k:m.k,r}); }catch(e){ self.postMessage({k:m.k,err:String(e&&e.stack||e)}); } };
})();
