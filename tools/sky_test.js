// Where our gravity-only sky puts things decades ahead, against the IAU theories used by observatories.
const D=require('../site/data.js');globalThis.EARTH_DATA=D;const {World}=require('../site/engine.js');const ref=require('./sky_reference.json');
const w=new World({},1,{spin:false,people:10});const s=w.sky;let d=0;const h=.125;
for(const k of Object.keys(ref)){const end=(Date.parse(k+'T12:00:00Z')-Date.parse(D.epoch))/864e5;for(;d<end-1e-6;d+=h){for(let i=0;i<30;i++){s.v[i]+=s.a[i]*h/2;s.p[i]+=s.v[i]*h;}w.accel();for(let i=0;i<30;i++)s.v[i]+=s.a[i]*h/2;}
 const L=(i,j)=>(Math.atan2(s.p[i*3+1]-s.p[j*3+1],s.p[i*3]-s.p[j*3])*180/Math.PI+360)%360,e=(a,b)=>((a-b+540)%360-180).toFixed(2);
 console.log(k,'error in degrees: Sun',e(L(0,3)-0,0)&&e(L(0,3),ref[k].sun),'Mars',e(L(4,3),ref[k].mars),'Jupiter',e(L(5,3),ref[k].jupiter),'Moon',e(L(9,3),ref[k].moon));}
