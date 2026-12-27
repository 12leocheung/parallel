/* Working backwards: from a wanted outcome to rule changes that lead there, and the chain of causes in between.
   Pure logic, no page code. Proposals come from atlas.js; the page then re-tests every one on fresh worlds. */
(function(root){
'use strict';
const E=root.Earth||(typeof require!=='undefined'&&require('./engine.js')),AT=()=>root.EARTH_ATLAS,R=Object.fromEntries(E.RULES.map(r=>[r.id,r]));
/* What each rule touches first, as the engine's equations have it. */
const ROOT={
 G:['temp lifeExp mood','Gravity sets both the Earth\'s path round the Sun and how heavy every body is.'],
 sunLight:['temp yield rain','The Sun\'s light warms the land and sea and feeds every plant.'],
 sunMass:['temp yield','The Sun\'s pull sets how closely the Earth circles it, and so how much warmth arrives.'],
 tilt:['temp yield rain','Tilt decides how sunlight is shared out over the year at this latitude.'],
 dayHours:['mood yield workHours friendsH','Bodies cannot adjust to a day that is not 24 hours, so people tire, and longer nights bring harder frosts.'],
 moonMass:['tide','The Moon\'s pull raises the tides.'],moonDist:['tide','The Moon\'s pull on the sea grows quickly as it comes closer.'],
 jupiterMass:['temp','A heavier Jupiter drags the Earth and the Sun out of their usual paths.'],
 co2:['temp yield','Carbon dioxide traps heat and also feeds plants.'],co2Rise:['temp yield','Carbon dioxide traps heat and also feeds plants.'],
 rain:['rain yield','The air gives back a different share of its water.'],gulf:['temp','The Atlantic current carries warmth to the island.'],
 storm:['rain floods yield','Storms carry most of the rain and push the sea ashore.'],photo:['yield','Plants turn light into food at a different rate.'],
 ageing:['lifeExp employment','Bodies wear out at a different speed.'],fertility:['tfr','Couples who try for a child succeed more or less often.'],
 sleep:['friendsH workHours mood','Sleep takes or frees hours from every single day.'],hunger:['foodShare starved mood','Bodies need a different amount of food.'],
 virus:['illness','Colds and flu pass between people more or less easily.'],kindness:['mood crime tfr','Other people\'s feelings, and helping them, count for more or less.'],
 socialNeed:['mood','Being alone hurts more or less.'],memory:['lonely','Friendships fade faster or slower between visits.'],
 learning:['workHours friendsH lonely mood','Minds change their habits faster or slower.'],desire:['mood workHours','Spending brings more or less joy.'],
 tax:['income gini employment lifeExp mood','Tax pays for pensions, care and public jobs.'],pensionAge:['employment income','The state pension starts at a different age.'],
 techGrowth:['income foodShare','Each hour of work produces more or less.'],trade:['foodPrice income employment','Food, orders and visitors stop coming from the mainland.'],
 moving:['arrivals leavers','The ferries bring and take more or fewer people.'],policing:['crime','Thieves are more or less likely to be caught, and people know it.'],medicine:['lifeExp illness','Treatment saves more or fewer lives.'],
 dust:['temp yield foodPrice','Dust and soot high in the air block sunlight around the world.'],deadly:['deaths lifeExp','Each infection is far more likely to kill.'],labFood:['foodPrice','Factories make food whatever the harvest does.'],companions:['lonely','An artificial friend is always there to talk to.'],
 automation:['workHours employment income','Machines do work that people used to be paid for.'],share:['income','What the machines earn is paid out equally to everyone.'],workCap:['workHours','The law stops anyone from working longer.'],ubi:['gini','Every adult gets the same payment, funded by a levy on all incomes.']};
/* the only direction in which these rules can push the first thing they touch */
const PUSH={dust:{temp:-1,yield:-1,foodPrice:1},deadly:{deaths:1,lifeExp:-1},labFood:{foodPrice:-1},companions:{lonely:-1},automation:{workHours:-1,employment:-1,income:-1},share:{income:1},workCap:{workHours:-1},ubi:{gini:-1}};
/* cause, effect, direction (0 = either), reason */
const LINKS=[
['temp','yield',0,'Crops only grow well within a comfortable range of warmth'],['temp','foodPrice',0,'Farms all over the world face the same change, and food is priced by how much there is'],['temp','rain',1,'Warmer seas put more water into the air'],['temp','illness',-1,'Cold weather keeps people indoors together'],['temp','deaths',0,'Extreme heat or cold kills'],['temp','lifeExp',0,'Extreme heat or cold shortens lives'],['temp','mood',0,'Weather this far from normal is hard to live in'],
['rain','yield',1,'Crops need water'],['rain','floods',1,'Rivers burst their banks more often'],['tide','floods',1,'High tides reach the low ground'],['floods','yield',-1,'Salt water ruins fields'],
['yield','foodPrice',-1,'Farms everywhere face the same conditions, and food is priced by how much there is'],['foodPrice','foodShare',1,'The same meals take a different bite out of the budget'],['foodPrice','starved',1,'Some people can no longer eat enough'],
['foodShare','mood',-1,'What is left over for everything else changes'],['foodPrice','workHours',1,'People learn to adjust their hours to pay for food'],['starved','deaths',1,'Hunger kills'],['starved','lifeExp',-1,'Hunger cuts lives short'],['starved','mood',-1,'Hunger makes life miserable'],
['lifeExp','deaths',-1,'How long bodies last sets how many die each year'],['deaths','people',-1,'Deaths take people away'],['births','people',1,'Births add people'],['arrivals','people',1,'Newcomers add people'],['leavers','people',-1,'People moving away shrink the island'],
['mood','arrivals',1,'Newcomers are drawn by how good life here looks'],['mood','leavers',-1,'Unhappy people leave, contented ones stay'],['mood','tfr',1,'Couples have children when life feels good'],['tfr','births',1,'Family size sets the number of births'],
['income','mood',1,'Money left after the basics brings comfort'],['income','tfr',1,'Couples weigh money before having children'],['income','crime',-1,'People with almost nothing are more tempted to steal'],['income','foodShare',-1,'Food takes a share of the budget that depends on its size'],['income','gini',0,'Pay and benefits shift unevenly'],
['employment','income',1,'More people in work brings in more pay'],['workHours','income',1,'Longer hours bring in more pay'],['employment','gini',-1,'Work narrows the gap between households'],['tfr','employment',-1,'Children at home keep some parents out of work'],['arrivals','employment',0,'Newcomers change who is looking for work'],
['workHours','friendsH',-1,'Hours at work cannot be spent with friends'],['workHours','mood',-1,'Longer hours leave people tired'],['friendsH','lonely',-1,'Friendships live on time spent together'],['lonely','mood',-1,'Loneliness weighs on people'],['lonely','lifeExp',-1,'Lonely people die younger'],
['illness','mood',-1,'Being ill feels bad'],['illness','lifeExp',-1,'Infections kill the frail'],['illness','deaths',1,'Infections kill the frail'],['illness','workHours',-1,'Sick people cannot work'],['crime','mood',-1,'Being robbed shakes people'],['mood','friendsH',0,'How people feel changes what they learn to do with their free time'],['foodShare','crime',-1,'With food eating up budgets, fewer people have anything worth stealing'],['mood','workHours',0,'Minds learn to spend their days differently when life feels different']];
const NAMES={births:['Births each year',1],deaths:['Deaths each year',1],arrivals:['Newcomers each year',1],leavers:['People leaving each year',1],starved:['Deaths from hunger each year',1],friendsH:['Hours a week with friends',1]};
const M=Object.fromEntries(E.METRICS.map(m=>[m.id,m]));
const label=f=>M[f]?M[f].label:NAMES[f][0];
/* flows are counted in simulated people; show them as islanders */
const FLOW={births:1,deaths:1,arrivals:1,leavers:1,starved:1};
const show=(f,v)=>{ if(FLOW[f]) return Math.round(v*root.Routes.scale).toLocaleString('en-GB'); if(f==='friendsH') return v.toFixed(1)+' hours'; const m=M[f]; return f==='people'?Math.round(v).toLocaleString('en-GB'):(f==='income'?'£':'')+v.toFixed(m.dp)+(m.unit&&m.unit!=='£'?(/^[%×°\/]/.test(m.unit)?'':' ')+m.unit:''); };
const snap=(r,v)=>{ const s=r.step,d=(String(s).split('.')[1]||'').length; return Math.min(r.max,Math.max(r.min,+(Math.round(v/s)*s).toFixed(d))); };
const cost=(id,v)=>{ const r=R[id],m=/×/.test(r.unit); if(m&&v>0) return Math.min(1,Math.abs(Math.log(v/r.val))/Math.log(3)); return Math.min(1,Math.abs(v-r.val)/((v>r.val?r.max:r.val-r.min)-(v>r.val?r.val:0)||1)); };

/* Rule settings that should reach the goal, gentlest first. */
function propose(goal,target,years){
  const A=AT(),k=years<=5?1:2,i=A.fields.indexOf(goal),pi=A.fields.indexOf('people'),b=A.base[years<=5?5:10],need=target-b[i],sg=Math.sign(need)||1,one=[],part=[];
  for(const id in A.rules){ if(root.Scenarios&&root.Scenarios.EVENT.has(id)) continue; const r=R[id],pts=[...A.rules[id].map(p=>[p[0],p[k]]),[r.val,A.fields.map(()=>0)]].sort((x,y)=>x[0]-y[0]),z=pts.findIndex(p=>p[0]===r.val);
    for(const dir of [-1,1]){ let prev=pts[z],best=0,bv=null; for(let j=z+dir;pts[j];j+=dir){ const p=pts[j],gone=goal!=='people'&&b[pi]+p[1][pi]<.3*b[pi]; if(gone)break; const e=p[1][i]*sg,pe=prev[1][i]*sg;
        if(e>=Math.abs(need)){ const t=(Math.abs(need)-pe)/(e-pe||1),raw=prev[0]+(p[0]-prev[0])*Math.min(1,t*1.12); let v=snap(r,raw); if(v===r.val) v=snap(r,r.val+dir*r.step); one.push({rules:{[id]:v},cost:cost(id,v),group:r.group,dir}); best=0; break; }
        if(e>best){best=e;bv=p[0];} prev=p; }
      if(best>Math.abs(need)*.3) part.push({id,v:bv,got:best/Math.abs(need),group:r.group}); } }
  one.sort((x,y)=>x.cost-y.cost);
  // mixes: two rules from different groups, each doing part of the job
  const mix=[],half=one.slice(0,8).map(o=>{const id=Object.keys(o.rules)[0],r=R[id];return {id,v:snap(r,r.val+(o.rules[id]-r.val)*.6),got:.6,group:r.group,c:o.cost*.6}}).filter(h=>h.v!==R[h.id].val).concat(part.map(p=>({...p,c:cost(p.id,p.v)})));
  for(let a=0;a<half.length;a++)for(let c=a+1;c<half.length;c++){ const x=half[a],y=half[c]; if(x.group===y.group||x.id===y.id||x.got+y.got<1.05)continue; mix.push({rules:{[x.id]:x.v,[y.id]:y.v},cost:x.c+y.c+.05,group:'Mix'}); }
  mix.sort((x,y)=>x.cost-y.cost);
  // vary the kinds of route: the best of each group first, then runners-up
  const seen={},first=[],rest=[],used=new Set; for(const o of one){ const id=Object.keys(o.rules)[0]; if(used.has(id)){continue;} used.add(id); (seen[o.group]=(seen[o.group]||0)+1)===1?first.push(o):rest.push(o); }
  const list=[...first,...rest]; const uses={},mx=[]; for(const m of mix){ const k=Object.keys(m.rules); if(mx.length>=5)break; if(k.some(id=>(uses[id]||0)>=(k.some(q=>!uses[q])?2:1)))continue; k.forEach(id=>uses[id]=(uses[id]||0)+1); mx.push(m); }
  if(mx[0]) list.splice(Math.min(3,list.length),0,mx[0]); list.push(...mx.slice(1));
  if(!list.length&&part.length){ part.sort((x,y)=>y.got-x.got); return {list:[],closest:part[0],base:b[i]}; }
  return {list,base:b[i]}; }
/* A stronger or weaker version of a setting that missed. */
const adjust=(rules,f)=>{ const o={}; for(const id in rules){ const r=R[id]; let v=snap(r,r.val+(rules[id]-r.val)*f); if(v===rules[id]) v=snap(r,rules[id]+Math.sign(rules[id]-r.val)*(f>1?1:-1)*r.step); if(v===r.val) v=rules[id]; o[id]=v; } return o; };

/* What one rule does to one measure on its own, read off the atlas. */
function solo(id,v,f,years){ const A=AT(),i=A.fields.indexOf(f),k=years<=5?1:2,p=[...A.rules[id].map(q=>[q[0],q[k][i]]),[R[id].val,0]].sort((x,y)=>x[0]-y[0]); if(v<=p[0][0])return p[0][1]; for(let j=1;j<p.length;j++) if(v<=p[j][0]) return p[j-1][1]+(p[j][1]-p[j-1][1])*(v-p[j-1][0])/(p[j][0]-p[j-1][0]); return p.at(-1)[1]; }
/* The chain of causes. a and b hold the measured averages in our world and the changed one, z how far apart they are in units of luck. */
function explain(rules,goal,a,b,sd,years=5,story=false){ // story: the rules belong to one scenario and may only work together
  const F=AT().fields,z={}; F.forEach((f,i)=>{ const d=b[i]-a[i]; z[f]=d/(sd[i]/Math.sqrt(1.5)+.004*Math.abs(a[i])+1e-6); if(Math.abs(d)<.004*Math.abs(a[i])||(f==='temp'&&Math.abs(d)<.15)) z[f]=0; });
  const roots={}; for(const id in rules) for(const f of ROOT[id][0].split(' ')) if(!PUSH[id]||PUSH[id][f]*(b[F.indexOf(f)]-a[F.indexOf(f)])>0) (roots[f]=roots[f]||[]).push(id);
  // where little or nothing is grown locally, or local fields fare differently from the world's, food prices follow the world's farms
  const dv=f=>b[F.indexOf(f)]-a[F.indexOf(f)],worldFood=a[F.indexOf('yield')]<.5||Math.abs(z.yield)<1.6||dv('yield')*dv('foodPrice')>0;
  if(worldFood) for(const id in rules) if(/yield/.test(ROOT[id][0])) (roots.foodPrice=roots.foodPrice||[]).push(id);
  // extreme-weather links only count when the weather really is extreme
  const at=f=>b[F.indexOf(f)]-a[F.indexOf(f)], hungry=at('starved')>.5*at('deaths')&&at('starved')>.3;
  if(hungry){ delete roots.mood; if(!['ageing','medicine'].some(id=>id in rules)) delete roots.lifeExp; }
  /* A link must be able to carry at least 15% of the change it is said to explain. Sizes follow from the engine's equations. */
  const SIZE={'illness>mood':-.031,'crime>mood':-.00002,'workHours>mood':-.026,'lonely>mood':-.03,'illness>lifeExp':-2.1,'lonely>lifeExp':-.01,'illness>deaths':.8,'floods>yield':-.05};
  const ok=(c,e)=>{ const k=SIZE[c+'>'+e]; if(k!==undefined&&k*at(c)/at(e)<.15) return false;
    if(hungry){ if(e==='deaths') return c==='starved'||(c==='lifeExp'&&!!roots.lifeExp); if(e==='lifeExp') return c==='starved'; if(e==='mood') return c==='starved'||c==='foodShare'; }
    if(e==='employment'&&'automation' in rules) return false; // the machines took the jobs
    if(c==='temp'&&e==='foodPrice') return worldFood;
    if(c==='temp'&&['deaths','lifeExp','mood'].includes(e)) return at('temp')>7||(e!=='mood'&&b[F.indexOf('temp')]<-15);
    return true; };
  // for population, how many people each flow really added or removed
  const pull={}; for(const f of ['births','arrivals'])pull[f]=b[F.indexOf(f)]-a[F.indexOf(f)]; for(const f of ['deaths','leavers'])pull[f]=a[F.indexOf(f)]-b[F.indexOf(f)];
  const out=[],go=(f,path,score)=>{ if(path.length>7)return; if(roots[f]&&Math.abs(z[f])>1.3) out.push({path:[f,...path],score:score*(path.length?1:1),rule:roots[f][0]});
    for(const [c,e,s,why] of LINKS){ if(e!==f||path.some(p=>p===c)||c===f||Math.abs(z[c])<1.6||!ok(c,e))continue; if(s&&Math.sign(z[c])*s!==Math.sign(z[f]))continue; if(f==='people'&&pull[c]*Math.sign(z[f])<=0)continue;
      const w=f==='people'?6*Math.abs(pull[c])/Math.max(...Object.values(pull).map(Math.abs),1e-9):Math.min(6,Math.abs(z[c])); go(c,[f,...path],Math.min(score,w)); } };
  if(!z[goal]) return {routes:[],z}; go(goal,[],6);
  out.sort((x,y)=>y.score-x.score||x.path.length-y.path.length);
  // keep the strongest chain for each rule, then one that arrives by a different last step
  const many=Object.keys(rules).length>1, fair=(id,o)=>!many||(!AT().rules[id]?!/^(workHours|employment)$/.test(goal):(story?o.path.slice(0,1):o.path).every(f=>{const d=b[F.indexOf(f)]-a[F.indexOf(f)];return solo(id,rules[id],f,years)*Math.sign(d)>.15*Math.abs(d)})); // in a mix, credit a rule only for what it also does alone
  const keep=[]; for(const id in rules){ const o=out.find(o=>roots[o.path[0]].includes(id)&&(!story||o.score>1.6||o.path.length===1)&&fair(id,o)),same=o&&keep.find(k=>k.path.join()===o.path.join()); if(same) same.also=id; else if(o) keep.push({...o,rule:id}); }
  if(keep.length&&Object.keys(rules).length===1){ const k=keep[0],last=k.path.at(-2),o=out.find(o=>o!==k&&o.score>1.6&&o.path.at(-2)!==last&&(o.path.length>1)); if(o) keep.push({...o,rule:k.rule}); }
  const step=(c,e)=>LINKS.find(l=>l[0]===c&&l[1]===e)[3], V=f=>({f,label:label(f),from:show(f,a[F.indexOf(f)]),to:show(f,b[F.indexOf(f)]),up:b[F.indexOf(f)]>a[F.indexOf(f)]});
  const used=new Set(keep.flatMap(k=>k.path)); used.add(goal);
  const side=F.filter(f=>!used.has(f)&&Math.abs(z[f])>3&&V(f).from!==V(f).to).sort((x,y)=>Math.abs(z[y])-Math.abs(z[x])).slice(0,4).map(V);
  return {routes:keep.map(k=>({rule:k.rule,also:k.also,steps:k.path.map((f,i)=>({...V(f),why:i?step(k.path[i-1],f):ROOT[k.rule][1].replace(/\.$/,'')}))})),side,z}; }
root.Routes={scale:351,propose,adjust,explain,show,label,R}; if(typeof module!=='undefined'&&module.exports) module.exports=root.Routes;
})(typeof self!=='undefined'?self:globalThis);
