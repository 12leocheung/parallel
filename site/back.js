/* The "Work backwards" tab. Needs window.PE from index.html, plus atlas.js and routes.js. */
{
const $=i=>document.getElementById(i),X=Routes,AT=()=>EARTH_ATLAS,F=EARTH_ATLAS.fields,E2=Earth,MM=Object.fromEntries(E2.METRICS.map(m=>[m.id,m])),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const COL=['light-dark(#b3126b,#ff7dbd)','light-dark(#2d7a2f,#83d186)','light-dark(#b8560b,#ffab66)','light-dark(#5b3fa8,#bda6ff)','light-dark(#0a7571,#62d5cd)','light-dark(#7a6200,#d9c14f)'],SEEDS=[201,202,203];
/* goals people can pick: measure, slider range, step */
const GOALS={mood:[2,10,.1],people:[0,350000,5000],lifeExp:[20,150,1],tfr:[0,5,.1],workHours:[0,60,1],employment:[0,95,1],income:[0,1000,10],gini:[.15,.8,.01],foodShare:[0,80,1],foodPrice:[.3,10,.1],lonely:[0,90,1],crime:[0,120,1],illness:[0,4,.05],temp:[-20,50,.5],rain:[0,6000,50],tide:[0,30,.5],yield:[0,20,.5],floods:[0,8,.5]};
let PRE=[];
/* examples and ranges that suit the place */
const suit=()=>{const b=g=>AT().base[5][F.indexOf(g)],to=(v,s)=>+(Math.round(v/s)*s).toFixed(1),p=b('people'),ps=10**Math.floor(Math.log10(p))/20,cold=to(b('temp')-9,.5);GOALS.people=[0,Math.round(2.5*p/ps)*ps,ps];
 PRE=[['Happier islanders','mood',8.5],['Half as many people','people',to(p/2,ps)],['Baby boom','tfr',2.5],['Living to 100','lifeExp',100],['A 1-hour week','workHours',1],['A 25-hour week','workHours',25],['Almost nobody lonely','lonely',2],['Hardly any theft','crime',5],[cold<=3?'A frozen island':'Nine degrees colder','temp',cold],...(b('yield')>1?[['Double the harvest','yield',Math.min(20,to(2*b('yield'),.5))]]:[])];
 $('bp').innerHTML=PRE.map((p,i)=>`<button data-i="${i}">${p[0]}</button>`).join('')};
$('bg').innerHTML=E2.METRICS.map(m=>`<option value="${m.id}">${m.label}</option>`).join('');suit();
const yrs=()=>+$('by').value,baseOf=g=>AT().base[yrs()][F.indexOf(g)];
const pickGoal=(g,t)=>{const [a,b,s]=GOALS[g];$('bg').value=g;for(const e of [$('bs'),$('bn')]){e.min=a;e.max=b;e.step=s;e.value=t}say()};
const say=()=>{const g=$('bg').value,t=+$('bn').value,b=baseOf(g);$('bu').textContent=MM[g].unit&&MM[g].unit!=='£'?MM[g].unit:'';$('bnow').textContent=`In our universe this stays near ${X.show(g,b)}, so you are asking for ${t>b?'more':'less'}.`};
$('bg').onchange=e=>{const g=e.target.value,[a,b,s]=GOALS[g],v=baseOf(g)*(g==='temp'?.5:1.25);pickGoal(g,Math.min(b,Math.round(v/s)*s).toFixed((String(s).split('.')[1]||'').length))};
$('bs').oninput=e=>{$('bn').value=e.target.value;say()};$('bn').onchange=e=>{const [a,b]=GOALS[$('bg').value];e.target.value=Math.min(b,Math.max(a,+e.target.value||0));$('bs').value=e.target.value;say()};$('by').onchange=say;
$('bp').onclick=e=>{const b=e.target.closest('button');if(b){pickGoal(PRE[b.dataset.i][1],PRE[b.dataset.i][2]);find()}};
const name=r=>Object.keys(r).map(id=>{const q=X.R[id],v=r[id],n=q.val,u=q.unit;return v===0&&u==='×'?`${q.label}: none at all`:`${q.label}: ${v}${/^[×°%]/.test(u)?'':' '}${u}${u==='×'?' normal':` instead of ${n}`}`}).join(', and ');
const mean=rows=>F.map((_,i)=>rows.reduce((t,r)=>t+r[i],0)/rows.length);
let missedList=[],run=0,ways=[],goal=null,baseY=null;
/* one pool of workers shared by every test in a search */
const pool=n=>{const W=[],Q=[];let dead=false;const go=async w=>{while(!dead){const j=Q.shift();if(!j){w.idle=true;return}try{j.ok(await w.ask(j.m,j.p))}catch(e){j.no(e)}}};for(let i=0;i<n;i++){const w=PE.mk();w.idle=true;W.push(w)}return {ask:(m,p)=>new Promise((ok,no)=>{Q.push({m,ok,no,p});const w=W.find(w=>w.idle);if(w){w.idle=false;go(w)}}),end:()=>{dead=true;W.forEach(w=>w.end());for(const j of Q)j.no(Error('stopped'))}}};
let P=null;
async function find(){const id=++run,g=$('bg').value,t=+$('bn').value,Y=yrs();if(P)P.end();P=null;PE.pause();ways=[];goal={g,t,Y};baseY=null;$('bw').innerHTML='';$('bfail').textContent='';$('bchart').hidden=true;$('bempty').hidden=true;$('bov').hidden=true;PE.bar('lB','busy','Working out which scenarios and rules could get there…');missedList=[];
 const st=s=>{if(id===run)$('bst').textContent=s};const b0=baseOf(g);if(Math.abs(t-b0)<=Math.max(AT().sd[Y][F.indexOf(g)]*.8,Math.abs(b0)*.01)){st('');$('bfail').textContent=`Our universe already lands there by itself (about ${X.show(g,b0)}). Pick something further away.`;PE.bar('lB',null);return}
 const plan=X.propose(g,t,Y),SC=Scenarios.propose(g,t,Y);if(!plan.list.length&&!SC.length){st('');const c=plan.closest;$('bfail').textContent=c?`No scenario, single rule or pair of rules gets there within ${Y} years. The closest is “${name({[c.id]:c.v})}”, which covers about ${Math.round(c.got*100)}% of the distance.`:`Nothing you can change here moves this that far within ${Y} years.`;PE.bar('lB',null);return}
 if(!await PE.ready()){st('The simulation files did not load.');PE.bar('lB',null);return}if(id!==run)return;
 P=pool(Math.max(1,Math.min(6,(navigator.hardwareConcurrency||4)-1)));const p=P;$('bgo').textContent='Search again';let done=0,total=3,part=0,top=0;const live=new Map();
 const paint=()=>{if(id!==run)return;part=0;for(const f of live.values())part+=f;top=Math.max(top,Math.min(.98,(done+part)/Math.max(total,15)));PE.bar('lB',top,`Testing worlds: ${done} finished, ${ways.length} ${ways.length===1?'way':'ways'} found so far`)},tick=k=>{live.delete(k);done++;paint()};
 const ask=m=>{const k={};return p.ask(m,f=>{live.set(k,f);paint()}).then(x=>{tick(k);return x})};
 const test=async rules=>{total+=3;const r=await Promise.all(SEEDS.map(seed=>ask({t:'trace',seed,rules,years:Y,fields:F})));return r};
 paint();
 try{const baseP=Promise.all(SEEDS.map(seed=>ask({t:'trace',seed,rules:{},years:Y,fields:F})));
  const end=T=>mean(T.map(y=>mean(y.slice(-2).map(r=>r[1])))),sum=T=>T[0].map((r,i)=>[r[0],mean(T.map(y=>y[i][1]))]);
  const missed=[],cnt=sc=>ways.filter(w=>!w.sc===!sc).length,full=c=>cnt(c.sc)>=3||(c.sc&&ways.some(w=>w.sc===c.sc));const attempt=async c=>{let rules=c.rules;const B=await baseP,a=end(B),gi=F.indexOf(g),sg=Math.sign(t-a[gi])||1;let keep=null;const inside=(m,o)=>{if(m.sc||o.sc)return !!o.sc&&!m.sc&&Object.keys(o.rules).join()===Object.keys(m.rules).join();const k=Object.keys(o.rules),q=k[0],n=X.R[q].val;return Object.keys(m.rules).length>1&&k.length===1&&q in m.rules&&Math.abs(m.rules[q]-n)>=.9*Math.abs(o.rules[q]-n)&&(m.rules[q]-n)*(o.rules[q]-n)>0}; // a mix that contains a change which already works alone is not a new way
    const add=w=>{if(id===run&&!full(c)&&!ways.some(o=>inside(w,o))){ways=ways.filter(o=>!inside(o,w));w.f=Feasible.rate(w.rules,Y,w.sc);w.c=COL.find(c=>!ways.some(o=>o.c===c));ways.push(w);ways.sort((x,y)=>y.f.score-x.f.score);baseY=sum(B);draw()}};for(let k=0;k<3;k++){if(id!==run||full(c))return;const T=await test(rules),b=end(T),hits=T.filter(y=>(mean(y.slice(-2).map(r=>r[1]))[gi]-t)*sg>=0).length;if(id!==run)return;
     if((b[gi]-t)*sg>=0&&hits>=2){const w={rules,sc:c.sc,title:c.sc&&Scenarios.title(c.sc,rules),a,b,hits,T:sum(T),ex:X.explain(rules,g,a,b,AT().sd[Y],Y,!!c.sc)},over=Math.abs(b[gi]-a[gi])/Math.abs(t-a[gi]),nx=X.adjust(rules,.72); // far past the goal: see whether a gentler change is enough
      if(!keep&&k<2&&over>1.7&&JSON.stringify(nx)!==JSON.stringify(rules)){keep=w;rules=nx;continue}add(w);return}
     if(keep){add(keep);return}
     const got=(b[gi]-a[gi])*sg,need=Math.abs(t-a[gi]);const nx=X.adjust(rules,Math.min(1.9,Math.max(1.2,need/Math.max(got,need*.4)*1.12)));if(JSON.stringify(nx)===JSON.stringify(rules)||k>=1){missed.push([rules,b[gi],c.sc]);return}rules=nx}};
  /* test the most feasible candidates early, so that something people could really do gets a chance */
  const can=plan.list.map(c=>[c,Feasible.rate(c.rules,Y).score]).filter(q=>q[1]>=4).sort((a,b)=>b[1]-a[1]).slice(0,2).map(q=>q[0]),L=[...can,...plan.list.filter(c=>!can.includes(c))].slice(0,9);/* scenarios: the most feasible and the gentlest first */
  const sf=SC.map(c=>[c,Feasible.rate(c.rules,Y,c.sc).score]),top2=[...sf].sort((a,b)=>b[1]-a[1]).slice(0,2).map(q=>q[0]),S6=[...top2,...SC.filter(c=>!top2.includes(c))].slice(0,6);
  const lane=async(L,n)=>{await Promise.all(L.slice(0,n).map(attempt));for(let i=n;i<L.length&&id===run&&!full({sc:L[0].sc});i+=2)await Promise.all(L.slice(i,i+2).map(attempt))};await Promise.all([lane(S6,3),lane(L,3)]);
  if(id!==run)return;PE.bar('lB',null);missedList=missed;if(ways.length){draw();$('bov').hidden=false;overview()}st(ways.length?`Found ${ways.length} ${ways.length===1?'way':'different ways'} after living through ${done} worlds.`:'');
  $('bfail').textContent=(ways.length?'':`None of the ${missed.length} most promising changes held up when tested. `)+(missed.length?'Tried, but fell short: '+missed.slice(0,4).map(m=>`${m[2]?`“${Scenarios.title(m[2],m[0])}”`:name(m[0])} (reached ${X.show(g,m[1])})`).join('; ')+'.':'')}
 catch(e){if(id===run){PE.bar('lB',null);st('');$('bfail').textContent='The search stopped: '+e.message.split('\n')[0]}}finally{p.end();if(P===p)P=null}}
$('bgo').onclick=find;
const overview=()=>PE.paras('otB',Overview.routes({goal:goal.g,target:goal.t,years:goal.Y,ways,missed:missedList}));
const flat=s=>s.from===s.to?`${s.from}, a small shift`:`<b>${esc(s.from)}</b> to <b>${esc(s.to)}</b>`;
function draw(){const {g,t,Y}=goal;$('bchart').hidden=!ways.length;$('bct').textContent=`${MM[g].label}: every way there`;chart();
 $('bw').innerHTML=ways.map((w,i)=>`<article style="--c:${w.c}">${w.sc?`<p class="note" style="margin:0">Scenario</p><h2>${esc(w.title)}</h2><p>${esc(Scenarios.byId[w.sc].story)}</p><p class="note">In the simulation: ${esc(name(w.rules))}.</p>`:`<p class="note" style="margin:0">Change of rule</p><h2>${esc(name(w.rules))}</h2>`}<p>${esc(MM[g].label)} went from ${esc(X.show(g,w.a[F.indexOf(g)]))} to <strong style="color:var(--c)">${esc(X.show(g,w.b[F.indexOf(g)]))}</strong>. ${Math.abs(w.b[F.indexOf(g)]-w.a[F.indexOf(g)])>1.4*Math.abs(t-w.a[F.indexOf(g)])?'That is well past your goal, which was':'Your goal was'} met in ${w.hits} of 3 test worlds.</p>
  <div class="feas"><strong>Feasibility on today's Earth: ${w.f.score} out of 10</strong><br>${w.f.word}<div class="m" aria-hidden="true">${Array.from({length:10},(_,k)=>`<i class="${k<w.f.score?'y':''}"></i>`).join('')}</div>${w.f.parts.map(p=>`<p class="note" style="margin:0 0 6px">${w.f.parts.length>1?`<strong>${esc(X.R[p.id].label)}, ${p.score} out of 10.</strong> `:''}${esc(p.why)}</p>`).join('')}</div>
  ${w.ex.routes.length?w.ex.routes.map((r,k)=>`<h3>${Object.keys(w.rules).length>1?`Through ${esc(X.R[r.rule].label.toLowerCase()+(r.also?' and '+X.R[r.also].label.toLowerCase():''))}`:k?'And also this way':'How it got there'}</h3><ol>${r.steps.map(s=>`<li><span class="lab">${esc(s.label)}</span> ${flat(s)}<br><span class="note">${esc(s.why)}.</span></li>`).join('')}</ol>`).join(''):`<p class="note">The change is real, but too tangled to pin on one clear chain of causes: the parts only do this together.</p>`}
  ${w.ex.side&&w.ex.side.length?`<h3>What else changed</h3><ul>${w.ex.side.map(s=>`<li>${esc(s.label)}: ${flat(s)}</li>`).join('')}</ul>`:''}<button data-o="${i}">Watch this universe</button></article>`).join('')}
$('bw').onclick=e=>{const b=e.target.closest('[data-o]');if(b)PE.open(ways[b.dataset.o].rules,ways[b.dataset.o])};
function chart(){const sv=$('bsvg'),W=sv.clientWidth,H=sv.clientHeight;if(!W||!ways.length||!baseY)return;const {g,t}=goal,i=F.indexOf(g),S=[[baseY,'var(--ours)',4],...ways.map(w=>[w.T,w.c,2.5])],all=S.flatMap(s=>s[0].map(r=>r[1][i])).concat(t);let lo=Math.min(...all),hi=Math.max(...all),d=(hi-lo)*.08||1;lo=lo>=0?Math.max(0,lo-d):lo-d;hi+=d;const x0=baseY[0][0],x1=baseY.at(-1)[0],Lf=62,X1=y=>Lf+(y-x0)/(x1-x0||1)*(W-Lf-24),Yy=v=>12+(1-(v-lo)/(hi-lo))*(H-44),dp=hi-lo<.5?2:hi-lo<8?1:0;
 let s='';for(let k=0;k<5;k++){const v=lo+(hi-lo)*k/4;s+=`<line x1="${Lf}" x2="${W-24}" y1="${Yy(v)}" y2="${Yy(v)}" stroke="var(--line)"/><text x="${Lf-8}" y="${Yy(v)+4}" text-anchor="end">${g==='people'?PE.kfmt(v,hi-lo,hi):v.toFixed(dp)}</text>`}
 const st=Math.ceil((x1-x0)/Math.max(2,W/90))||1;for(let y=x0;y<=x1;y+=st)s+=`<text x="${X1(y)}" y="${H-8}" text-anchor="middle">${y}</text>`;
 s+=`<line x1="${Lf}" x2="${W-24}" y1="${Yy(t)}" y2="${Yy(t)}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="6 5"/>`+S.map(([T,c,w])=>`<polyline fill="none" style="stroke:${c}" stroke-width="${w}" stroke-linejoin="round" points="${T.map(r=>X1(r[0]).toFixed(1)+','+Yy(r[1][i]).toFixed(1)).join(' ')}"/>`).join('');sv.innerHTML=s;
 $('bkey').innerHTML=[['Our universe','var(--ours)'],...ways.map(w=>[w.title||name(w.rules),w.c])].map(k=>`<span><i style="background:${k[1]}"></i>${esc(k[0])}</span>`).join('')+'<span><i class="dash"></i>Your goal</span>'}
const bro=new ResizeObserver(chart);bro.observe($('bsvg'));
/* tabs */
const tab=()=>{const b=location.hash==='#work-backwards';for(const [i,on] of [['A',!b],['B',b]]){$('h'+i).hidden=!on;$('p'+i).hidden=!on;$('t'+i).setAttribute('aria-current',on?'page':'false')}if(b)PE.pause()};
addEventListener('hashchange',tab);PE.back=()=>{location.hash='compare';tab();scrollTo(0,0)};
for(const [i,h] of [['A','compare'],['B','work-backwards']])$('t'+i).onclick=e=>{e.preventDefault();location.hash=h;tab()};
PE.placed=()=>{run++;if(P)P.end();P=null;ways=[];goal=null;$('bw').innerHTML='';$('bst').textContent='';$('bfail').textContent='';$('bchart').hidden=$('bov').hidden=true;$('bempty').hidden=false;PE.bar('lB',null);suit();pickGoal('mood',8.5)};
pickGoal('mood',8.5);tab();
}
