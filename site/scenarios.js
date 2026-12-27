/* Scenarios: events told as a story, played out through the engine's rules. Only the causes are set here; the outcomes are whatever the simulation does.
   rules = the scenario at full strength. env = depends on land, sea and sky, so it is measured separately for each place. */
(function(root){
'use strict';
const LIST=[
 {id:'aishare',name:'AI does the work and shares the wealth',rules:{automation:100,share:70},story:'Machines take over nearly every job within two years. Most of what they earn is paid out equally to everyone.'},
 {id:'aitake',name:'AI takeover',rules:{automation:100,share:10,policing:3,moving:0},story:'Machines run the economy and keep almost everything they earn. They watch everyone, and nobody may leave.'},
 {id:'cap',name:'The law limits work',rules:{workCap:0,ubi:100},story:'A new law caps the working week, and everyone gets a basic income to soften the loss of pay.'},
 {id:'ubi',name:'A basic income for all',rules:{ubi:300},story:'Every adult is paid the same amount each week, funded by a levy on all incomes.'},
 {id:'mates',name:'AI companions for everyone',rules:{companions:100},story:'Everybody has an artificial friend that is always there to talk to.'},
 {id:'pill',name:'A pill replaces sleep',rules:{sleep:1},story:'A safe drug does the work of a night\'s sleep, and people gain extra waking hours every day.'},
 {id:'young',name:'A cure for ageing',rules:{ageing:.1,medicine:2},story:'Doctors learn to repair the damage that ageing does.'},
 {id:'wombs',name:'Fertility revolution',rules:{fertility:4,ubi:100},story:'Artificial wombs and fertility treatment work for everyone, and families get steady support.'},
 {id:'kind',name:'A worldwide movement for kindness',rules:{kindness:2.5,desire:.6},story:'People everywhere start to care more about each other and less about owning things.'},
 {id:'watch',name:'Total surveillance',rules:{policing:3,learning:.5},story:'Cameras and software see every theft, and habits harden.'},
 {id:'boom',name:'A technology boom',rules:{techGrowth:9,desire:1.6},story:'Cheap clean energy and new inventions make every hour of work produce far more.'},
 {id:'crash',name:'Economic collapse',rules:{techGrowth:-5,trade:.2,tax:10},story:'Banks fail, trade dries up and the state can hardly pay its bills.'},
 {id:'plague',name:'A deadly pandemic',rules:{virus:3,deadly:60},story:'A new virus spreads easily and kills far more often than flu.'},
 {id:'vats',name:'Food without farms',env:1,rules:{labFood:100,hunger:.8},story:'Factories make cheap food from air, water and electricity, so harvests stop mattering.'},
 {id:'nuke',name:'Nuclear winter',env:1,rules:{dust:70,trade:.3,medicine:.5},feas:{dust:[4,'About 12,000 nuclear warheads exist, so it could happen on any day. Nobody can say how likely it is.']},story:'A nuclear war far away fills the sky with soot. Sunlight fades for years, trade breaks down and hospitals run short.'},
 {id:'volcano',name:'A supervolcano erupts',env:1,rules:{dust:35},feas:{dust:[3,'Eruptions this large happen perhaps once or twice in a thousand years. Tambora in 1815 caused a year without a summer.']},story:'Ash and sulphur spread round the world and dim the Sun, clearing slowly over several years.'},
 {id:'rock',name:'An asteroid strikes',env:1,rules:{dust:95,trade:.1,storm:3},feas:{dust:[1,'No known asteroid of this size is on course to hit the Earth in the next hundred years. Strikes this big come millions of years apart.']},story:'The impact is far away, but the dust it throws up turns day to dusk around the world.'},
 {id:'shade',name:'A sunshade in space goes too far',env:1,rules:{sunLight:.85},story:'A project to cool the planet blocks more sunlight than planned, and cannot be undone.'},
 {id:'green',name:'Runaway warming',env:1,rules:{co2:3000,storm:2},along:['storm'],story:'Thawing ground releases huge amounts of carbon at once, and storms grow stronger.'},
 {id:'moon',name:'The Moon is knocked closer',env:1,rules:{moonDist:.4},story:'A passing object pushes the Moon into a much lower orbit.'}];
const R=()=>Object.fromEntries(root.Earth.RULES.map(r=>[r.id,r])),LEVELS=[.35,.7,.9,1];
/* the same scenario at a lower strength: every change moves part of the way */
const at=(sc,k)=>{ const q=R(),o={}; for(const id in sc.rules){ const r=q[id],d=(String(r.step).split('.')[1]||'').length,v=+(Math.round((r.val+(sc.rules[id]-r.val)*k)/r.step)*r.step).toFixed(d); if(v!==r.val) o[id]=Math.min(r.max,Math.max(r.min,v)); } return o; };
/* scenarios that should reach a goal, by the table of tested effects */
function propose(goal,target,years){ const A=root.EARTH_ATLAS,k=years<=5?1:2,i=A.fields.indexOf(goal),pi=A.fields.indexOf('people'),b=A.base[years<=5?5:10],need=target-b[i],sg=Math.sign(need)||1,out=[];
 for(const s of LIST){ const T=(A.scen||{})[s.id]; if(!T)continue; let pl=0,pe=0,best=null,far=0; for(const row of T){ const e=row[k][i]*sg; if(goal!=='people'&&b[pi]+row[k][pi]<.3*b[pi]) break; if(e>far)far=e; if(e>=Math.abs(need)){ const t=(Math.abs(need)-pe)/(e-pe||1); best=Math.min(row[0],pl+(row[0]-pl)*Math.min(1,t*1.15)); break; } pl=row[0]; pe=Math.max(0,e); }
  if(best) out.push({sc:s.id,rules:at(s,Math.max(.1,best)),cost:best}); else if(far>.85*Math.abs(need)) out.push({sc:s.id,rules:at(s,1),cost:1.5}); }
 return out.sort((x,y)=>x.cost-y.cost); }
const byId=Object.fromEntries(LIST.map(s=>[s.id,s]));
/* how strong a tested version is, compared with the full scenario */
const strength=(id,rules)=>{ const q=R(),s=byId[id],v=Object.keys(s.rules).map(r=>Math.abs((rules[r]??q[r].val)-q[r].val)/Math.abs(s.rules[r]-q[r].val)); return v.reduce((x,y)=>x+y,0)/v.length; };
const title=(id,rules)=>{ const k=strength(id,rules); return byId[id].name+(k<.4?' (a mild version)':k<.8?' (a partial version)':''); };
/* rules that only exist to tell a scenario: the search offers them as part of one, not as a lone dial */
const EVENT=new Set(['dust','deadly','labFood','companions','automation','share','workCap','ubi']);
root.Scenarios={EVENT,LIST,byId,at,propose,title,LEVELS}; if(typeof module!=='undefined'&&module.exports) module.exports=root.Scenarios;
})(typeof self!=='undefined'?self:globalThis);
