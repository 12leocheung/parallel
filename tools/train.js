// Teaches the shared starting mind by evolution strategies inside the living world:
// everyone carries a slightly different brain; differences that led to a better-felt year are kept.
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');const fs=require('fs');
const D=require('../site/data.js');globalThis.EARTH_DATA=D;const {World,YEAR,NW,ACT}=require('../site/engine.js');
const SIG=.12;
if(!isMainThread){ let w=null,n=0,seed=workerData; let S;
  parentPort.on('message',th=>{ if(!w||n++%6===0){ seed+=17; S=new Map(); w=new World({learning:0},seed,{brain:th,spin:false}); }
    S=new Map(); const eps=new Map(); let c=seed*1e4+n;
    const rnd=()=>{let x=0;for(let i=0;i<3;i++)x+=Math.random();return (x-1.5)*2};
    for(const p of w.alive){ const e=new Float32Array(NW); for(let i=0;i<NW;i++){e[i]=rnd();p.w[i]=th[i]+SIG*e[i];} eps.set(p.id,[e,p,p.age,p.mood,p.money,p.wear,!!p.partner,p.young||0,p.g[4]]); S.set(p.id,[0,0]); }
    let wk=0; w.train=(p,f)=>{const s=S.get(p.id);if(s&&wk>6){s[0]+=f;s[1]++;}}; for(;wk<44;wk++) w.step();
    // advantage = felt life minus what a linear model expects for someone in that situation
    const X=[],Y=[],E=[]; for(const [id,[e,p,a,m,mo,we,pa,yo,an]] of eps){ const s=S.get(id); if(s[1]<20||a<5)continue; const ab=[5,16,25,45,67,80].filter(b=>a>=b).length; const x=[1,m,Math.log(mo+200),we,+pa,yo,an,+!!p.ill]; for(let b=1;b<6;b++)x.push(+(ab===b)); X.push(x);Y.push(s[0]/s[1]);E.push(e); }
    const k=X[0].length,A=Array.from({length:k},(_,i)=>{const r=new Float64Array(k+1);r[i]=1e-3;return r}); X.forEach((x,q)=>{for(let i=0;i<k;i++){for(let j=0;j<k;j++)A[i][j]+=x[i]*x[j];A[i][k]+=x[i]*Y[q];}});
    for(let i=0;i<k;i++){const d=A[i][i];for(let j=i;j<=k;j++)A[i][j]/=d;for(let q=0;q<k;q++)if(q!==i){const f=A[q][i];for(let j=i;j<=k;j++)A[q][j]-=f*A[i][j];}}
    const g=new Float64Array(NW);let sd=0;const R=Y.map((y,q)=>y-X[q].reduce((t,x,i)=>t+x*A[i][k],0));R.forEach(r=>sd+=r*r);sd=Math.sqrt(sd/R.length)||1; R.forEach((r,q)=>{const z=Math.max(-3,Math.min(3,r/sd));for(let i=0;i<NW;i++)g[i]+=z*E[q][i];}); for(let i=0;i<NW;i++)g[i]/=R.length;
    parentPort.postMessage({g,m:Y.reduce((a,b)=>a+b)/Y.length}); });
}else{ const secs=+process.argv[2]||55; let th=new Float32Array(NW); try{th=Float32Array.from(require('../site/brain.js'))}catch(e){for(let i=0;i<NW;i++)th[i]=(Math.random()-.5)*.25;}
  const m=new Float64Array(NW),v=new Float64Array(NW);let it=0,h=[];const t0=Date.now(); const ws=[1,2,3,4].map(i=>new Worker(__filename,{workerData:i*1000+(Date.now()%997)}));
  const once=w=>new Promise((r,j)=>{w.once('message',r);w.onerr=j;w.postMessage(th)});
  (async()=>{ while(Date.now()-t0<secs*1000){ const o=await Promise.all(ws.map(once)); it++; h.push(o.reduce((a,b)=>a+b.m,0)/4); for(let i=0;i<NW;i++){const g=o.reduce((a,b)=>a+b.g[i],0)/4;m[i]=.9*m[i]+.1*g;v[i]=.99*v[i]+.01*g*g;th[i]=th[i]*.9995+.02*(m[i]/(1-.9**it))/(Math.sqrt(v[i]/(1-.99**it))+1e-4);} }
   const q=Math.max(1,h.length/8|0);console.log(it,'rounds; felt life:',Array.from({length:8},(_,i)=>{const z=h.slice(i*q,i*q+q);return (z.reduce((a,b)=>a+b,0)/z.length).toFixed(2)}).join(' '));
   fs.writeFileSync(__dirname+'/../site/brain.js','(function(g){g.EARTH_BRAIN='+JSON.stringify(Array.from(th,x=>+x.toFixed(4)))+";if(typeof module!=='undefined')module.exports=g.EARTH_BRAIN})(typeof self!=='undefined'?self:globalThis);\n"); process.exit(0); })(); }
