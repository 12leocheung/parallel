/* Writes the overviews. No AI service and no stored stories: it measures a run, works out what mattered and why
   (using the cause-and-effect search in routes.js), and builds the sentences from that. Free, instant, unlimited. */
(function(root){
'use strict';
const X=root.Routes||require('./routes.js'),E=root.Earth||require('./engine.js'),AT=()=>root.EARTH_ATLAS;
/* how to talk about each measure: noun, verb when it rises, verb when it falls, and whether a rise is good (1), bad (-1) or neither */
const N={people:['the population','grew','shrank',0],mood:['life satisfaction','rose','fell',1],lifeExp:['life expectancy','rose','fell',1],tfr:['the number of children per woman','rose','fell',0],workHours:['the working week','grew','shrank',0],employment:['the share of people in work','rose','fell',0],income:['weekly income','rose','fell',1],gini:['the gap between rich and poor','widened','narrowed',-1],foodShare:['the share of spending that goes on food','rose','fell',-1],foodPrice:['the price of food','rose','fell',-1],lonely:['the share of adults who are often lonely','rose','fell',-1],crime:['theft','rose','fell',-1],illness:['infections per person','rose','fell',-1],temp:['the average temperature','rose','fell',0],rain:['yearly rainfall','rose','fell',0],tide:['the biggest tide','grew','shrank',0],yield:['the grain harvest','rose','fell',1],floods:['the number of floods a year','rose','fell',-1],births:['births a year','rose','fell',0],deaths:['deaths a year','rose','fell',-1],arrivals:['newcomers a year','rose','fell',0],leavers:['the number of people leaving each year','rose','fell',0],starved:['deaths from hunger each year','rose','fell',-1],friendsH:['time with friends each week','rose','fell',1]};
const cap=s=>s[0].toUpperCase()+s.slice(1),low=s=>/^(Earth|Moon|Sun|Atlantic)/.test(s)?s:s[0].toLowerCase()+s.slice(1),list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`,word=n=>['no','one','two','three','four','five','six'][n]||n;
const move=(f,a,b)=>{ const x=X.show(f,a),y=X.show(f,b); return x===y?`${N[f][0]} hardly moved`:`${N[f][0]} ${b>a?N[f][1]:N[f][2]} from ${x} to ${y}`; };
const setting=id=>v=>{ const r=X.R[id],n=({virus:'the catchiness of illness',hunger:'the need for food',sleep:'the need for sleep'})[id]||low(r.label).replace(/^(brightness|mass|strength|speed|distance|chance|length|tilt) /,'the $1 '),pc=Math.round(Math.abs(v/r.val-1)*100); if(r.unit==='×') return v===0?`${n} switched off completely`:pc<100?`${n} ${v>r.val?'up':'down'} ${pc}%`:`${n} at ${v} times normal`; return `${n} ${v>r.val?'raised':'lowered'} from ${r.val} to ${v}${r.unit==='%'||r.unit==='°'?'':' '}${r.unit}`; };
const changes=r=>list(Object.keys(r).map(id=>setting(id)(r[id])));
/* a chain of causes as prose, varying the sentence with its place in the chain */
function tell(steps){ const S=steps.map(s=>({...s,mv:s.from===s.to?`${N[s.f][0]} shifted slightly`:`${N[s.f][0]} ${s.up?N[s.f][1]:N[s.f][2]} from ${s.from} to ${s.to}`,w:low(s.why)})); const n=S.length;
  return S.map((s,i)=>i===0?`${cap(s.w)}, and here ${s.mv}.`:i===n-1&&n>2?`In the end ${s.mv}, because ${s.w}.`:i%2?`${cap(s.w)}, so ${s.mv}.`:`${cap(s.mv)} as a result, since ${s.w}.`).join(' '); }

/* ---- tab 1: how one parallel universe turned out ---- */
function compare(o){ // {rules, ours:[[year,values]], par:[[year,values]], now:{pop:[a,b],mood:[a,b],newShare}, luck}
  const F=AT().fields,ix=f=>F.indexOf(f),ids=Object.keys(o.rules);
  if(!ids.length) return ['No rule has been changed, so both universes share the same laws and the same luck. Every person, birth and storm is identical in the two, and will stay that way. Change a rule to split them apart.'];
  const yrs=o.par.length-1,what=changes(o.rules);
  if(yrs<1) return [`The parallel universe has ${what}. That began in January 2027, and until then the two islands were the same in every detail.`,`It is too early for yearly results. ${o.now.newShare?`Already ${o.now.newShare}% of the people on the parallel island have no counterpart in ours.`:'The same people still live on both islands.'} ${o.now.mood[0].toFixed(1)===o.now.mood[1].toFixed(1)?`Life satisfaction stands at ${o.now.mood[1].toFixed(1)} out of 10 on both.`:`Life satisfaction is ${o.now.mood[1].toFixed(1)} out of 10 there, against ${o.now.mood[0].toFixed(1)} here.`} This overview will grow as the years pass.`];
  const k=Math.min(2,yrs),avg=h=>F.map((_,i)=>h.slice(-k).reduce((t,y)=>t+y[1][i],0)/k),a=avg(o.ours),b=avg(o.par),sd=AT().sd[yrs<=5?5:10].map(s=>s*1.75),ex=g=>X.explain(o.rules,g,a,b,sd,yrs);
  const z=ex('people').z,P=[],used=new Set(),since=`after ${plural(yrs,'year')}`;
  if(o.now.pop[1]===0){ const sr=q=>q.routes.find(w=>w.steps.some(v=>v.f==='deaths'))||q.routes[0],last=o.par.findIndex(y=>y[1][ix('people')]===0),before=o.par[Math.max(1,(last<0?o.par.length:last)-1)][1],from=o.ours[Math.max(1,(last<0?o.ours.length:last)-1)][1],s=X.explain(o.rules,'people',from,before,sd,yrs);
    P.push(`With ${what}, nobody is left on the parallel island ${since}. In our universe ${X.show('people',a[ix('people')])} people still live there.`); if(sr(s)) P.push('This is how it was unfolding shortly before the end. '+tell(sr(s).steps)); P.push(`Temperature now averages ${X.show('temp',b[ix('temp')])} there, against ${X.show('temp',a[ix('temp')])} here.`); return P; }
  const big=F.filter(f=>Math.abs(z[f])>=2.6&&X.show(f,a[ix(f)])!==X.show(f,b[ix(f)])).sort((x,y)=>Math.abs(z[y])-Math.abs(z[x]));
  if(!big.length){ P.push(`With ${what}, life on the parallel island looks much like ours ${since}. None of the measures has moved further than ordinary luck could explain.`); P.push(`${o.now.newShare?`Even so, ${o.now.newShare}% of the people there have no counterpart here, because small nudges change who meets, who is born and who moves.`:'Even the people are the same.'} ${o.luck?'':'The luck test below can pick up smaller effects.'}`.trim()); return P; }
  // the headline is what matters most to the people living there
  const lead=['starved','people','mood','lifeExp','foodPrice','income','lonely','workHours'].find(f=>big.includes(f)&&(f!=='people'||Math.abs(b[ix('people')]/a[ix('people')]-1)>.04))||big[0]; used.add(lead);
  const score=['mood','lifeExp','income','starved','lonely','foodShare'].reduce((t,f)=>t+(big.includes(f)?Math.sign(z[f])*N[f][3]*(f==='starved'?3:f==='mood'?2:1):0),0);
  P.push(`With ${what}, the parallel island is ${score>=2?'a better place to live than ours':score<=-2?'a harder place to live than ours':'a different place, though not clearly better or worse'} ${since}. Compared with our universe, ${move(lead,a[ix(lead)],b[ix(lead)])}.`);
  // why
  let r=ex(lead).routes[0],about=lead; if(!r||r.steps.length<2) for(const f of ['mood','people','lifeExp',...big]){ const q=big.includes(f)&&ex(f).routes[0]; if(q&&q.steps.length>1){r=q;about=f;break;} }
  if(r){ r.steps.forEach(s=>used.add(s.f)); P.push(tell(r.steps)); }
  // when it opened up
  const i=ix(about),dir=Math.sign(b[i]-a[i]),t=o.par.findIndex((y,j)=>j>0&&o.ours[j]&&o.par.slice(j).every((q,m)=>o.ours[j+m]&&(q[1][i]-o.ours[j+m][1][i])*dir>sd[i])); let extra=t>0&&yrs>2?`The two islands have differed clearly on ${N[about][0]} ever since ${o.par[t][0]}. `:'';
  const rest=big.filter(f=>!used.has(f)).slice(0,3); if(rest.length) extra+=`${extra?'Elsewhere':'Beyond that'}, ${list(rest.map(f=>move(f,a[ix(f)],b[ix(f)])))}. `;
  const calm=['tide','rain','lifeExp','workHours','crime','tfr','employment','gini'].filter(f=>!big.includes(f)&&Math.abs(z[f])<1.2).slice(0,2); if(calm.length) extra+=`${cap(list(calm.map(f=>N[f][0])))} stayed about the same.`; if(extra) P.push(extra.trim());
  const tail=[]; if(o.now.newShare) tail.push(`By now ${o.now.newShare}% of the people on the parallel island have no counterpart in ours.`);
  if(o.luck){ const y=o.luck.filter(q=>q.verdict==='the rule did this').length; tail.push(`The luck test ties ${y} of ${o.luck.length} measures firmly to the rule${o.luck.some(q=>q.id===lead)?`, and ${N[lead][0]} is ${o.luck.find(q=>q.id===lead).verdict==='the rule did this'?'one of them':'not one of them, so treat that part with care'}`:''}.`); }
  else tail.push('This is a single pair of worlds, so run the luck test below before trusting the smaller gaps.'); P.push(tail.join(' ')); return P; }

/* ---- tab 1: what happened in one year, in both universes ---- */
function year(o){ // {rules, ours:[[year,values]], par:[[year,values]], i}
  const F=AT().fields,ix=f=>F.indexOf(f),i=o.i,Y=o.ours[i][0],a=o.ours[i][1],b=o.par[i][1],a0=i?o.ours[i-1][1]:null,b0=i?o.par[i-1][1]:null,v=(w,f)=>w[ix(f)],sh=(w,f)=>X.show(f,v(w,f)),P=[];
  const one=AT().sd[5].map((s,j)=>s*2.5+.004*Math.abs(a[j])+1e-9),z=(p,q)=>f=>(v(q,f)-v(p,f))/one[ix(f)],same=a.every((x,j)=>x===b[j]);
  // population: size, direction, and which flow outweighed which
  const pop=(w,w0,who)=>{ if(!w0) return `${cap(who)} ended the year with ${sh(w,'people')} people.`; const d=v(w,'people')-v(w0,'people'),nat=v(w,'births')-v(w,'deaths'),mig=v(w,'arrivals')-v(w,'leavers'),pc=Math.abs(d)/v(w0,'people');
    if(pc<.003) return `The population ${who==='our island'?'here':'there'} held steady at ${sh(w,'people')}.`;
    const why=d>0?(mig>=nat?`more people moved in (${sh(w,'arrivals')}) than left (${sh(w,'leavers')})`:`births (${sh(w,'births')}) outnumbered deaths (${sh(w,'deaths')})`):(mig<=nat?`more people left (${sh(w,'leavers')}) than moved in (${sh(w,'arrivals')})`:`deaths (${sh(w,'deaths')}) outnumbered births (${sh(w,'births')})`);
    return `The population ${who==='our island'?'here':'there'} ${d>0?'grew':'fell'} ${pc>=.1?'sharply ':''}to ${sh(w,'people')}, mainly because ${why}.`; };
  const LIFE=['starved','mood','lifeExp','foodPrice','yield','income','illness','crime','lonely','employment','workHours','gini','temp','rain','floods','tide'];
  const shifts=(w0,w,n)=>w0?LIFE.filter(f=>sh(w0,f)!==sh(w,f)&&Math.abs(z(w0,w)(f))>=2&&(f!=='tide'||Math.abs(v(w,f)/v(w0,f)-1)>.2)).sort((p,q)=>Math.abs(z(w0,w)(q))-Math.abs(z(w0,w)(p))).slice(0,n):[];
  const news=(w0,w,n)=>{ const s=shifts(w0,w,n); return s.length?`Compared with the year before, ${list(s.map(f=>f==='yield'&&v(w,f)<.05?(v(w,'temp')<9?'no grain ripened before the year ended':'no grain could be harvested'):f==='yield'&&v(w0,f)<.05?`grain was harvested again, at ${sh(w,f)}`:move(f,v(w0,f),v(w,f))))}.`:w0?'Daily life changed little from the year before.':''; };
  const weather=w=>`The weather averaged ${sh(w,'temp')} with ${sh(w,'rain')} of rain${v(w,'yield')>.05?`, and grain fields gave ${sh(w,'yield')}`:''}`;
  if(same){ P.push(`${Y<2027?'This was before any rule changed, so both islands lived the same year':Object.keys(o.rules).length?'The two islands still matched in every yearly figure':'With no rule changed, both islands lived the same year'}. Life satisfaction averaged ${sh(a,'mood')}. ${pop(a,a0,'our island').replace(' here ',' ')}`); P.push(`${weather(a)}. ${news(a0,a,2)}`.trim()); return P; }
  if(!v(b,'people')){ const ended=!b0||v(b0,'people')>0; P.push(ended?`This was the year the parallel island emptied. ${v(b,'deaths')||v(b,'leavers')?`${sh(b,'deaths')} people died${v(b,'starved')?`, ${sh(b,'starved')} of them from hunger,`:''} and ${sh(b,'leavers')} left.`:''}`.trim():`Nobody lives on the parallel island any more. Its weather goes on without them, averaging ${sh(b,'temp')}.`); P.push(`In our universe life satisfaction averaged ${sh(a,'mood')}. ${pop(a,a0,'our island')} ${news(a0,a,2)}`); return P; }
  // the overall verdict weighs hunger, contentment, health and money
  const g=z(a,b),good=['mood','lifeExp','income','starved','foodShare'].reduce((t,f)=>t+(Math.abs(g(f))<2?0:Math.sign(g(f))*N[f][3]*(f==='starved'?3:f==='mood'?2:1)),0),hung=v(b,'starved')>0;
  const bit=!hung&&Math.abs(v(b,'mood')-v(a,'mood'))<.5&&Math.abs(good)<=2?'a little ':'';
  P.push(`Overall, ${good>=2?`life was ${bit}better on the parallel island than on ours`:good<=-2?`life was ${bit}harder on the parallel island than on ours`:'life was about as good on both islands'}. Life satisfaction averaged ${sh(b,'mood')} there and ${sh(a,'mood')} here${hung?`, and ${sh(b,'starved')} people there died of hunger`:''}.`);
  P.push(`On the parallel island: ${low(pop(b,b0,'the parallel island'))} ${news(b0,b,2)}`.replace(/^On the parallel island: the population there/,'On the parallel island the population'));
  P.push(`In our universe: ${low(pop(a,a0,'our island'))} ${news(a0,a,1)}`.replace(/^In our universe: the population here/,'In our universe the population'));
  const apart=(p,q)=>LIFE.concat('people').filter(f=>X.show(f,v(p,f))!==X.show(f,v(q,f))&&Math.abs(z(p,q)(f))>=2),now=apart(a,b),was=b0?apart(a0,b0).length:0,top=[...now].sort((p,q)=>Math.abs(g(q))-Math.abs(g(p)))[0];
  if(!now.length) P.push('No measure was further apart between the islands than chance alone could explain.');
  else P.push(`The two islands were clearly apart on ${now.length} of ${LIFE.length+1} measures${b0?now.length>was?`, up from ${was}`:now.length<was?`, down from ${was}`:', the same as the year before':''}. The widest gap was in ${N[top][0]}, at ${sh(b,top)} there and ${sh(a,top)} here.`);
  return P.map(t=>t.trim()); }

/* ---- tab 2: how the different ways to one goal compare ---- */
function routes(o){ // {goal,target,years,ways:[{name,rules,a,b,hits,T,ex}],missed}
  const F=AT().fields,g=o.goal,i=F.indexOf(g),W=o.ways,sd=AT().sd[o.years<=5?5:10],P=[],a=W[0].a,sg=Math.sign(o.target-a[i]);
  const own=new Set([g]); // upheaval: how far everything other than the goal was pushed, each measure capped so one runaway number cannot dominate
  const cost=w=>F.reduce((t,f,j)=>own.has(f)?t:t+Math.min(4,Math.log2(1+Math.abs(w.b[j]-w.a[j])/(sd[j]+.01*Math.abs(w.a[j])+1e-6))),0), harm=w=>w.b[F.indexOf('starved')]>.5?'people starve':w.b[F.indexOf('people')]<.6*w.a[F.indexOf('people')]&&g!=='people'?'the island empties':w.b[F.indexOf('mood')]<w.a[F.indexOf('mood')]-1&&g!=='mood'?'people are much unhappier':'';
  const say=w=>w.sc?`“${w.title}”`:changes(w.rules),rank=[...W].sort((x,y)=>cost(x)-cost(y)),soon=w=>{const j=w.T.findIndex((y,n)=>n>0&&(y[1][i]-o.target)*sg>=0);return j<0?1e9:w.T[j][0]};
  P.push(`The goal was to move ${N[g][0]} from ${X.show(g,a[i])} to ${X.show(g,o.target)} within ${o.years} years. ${W.length===1?`Only one way held up when tested: ${say(W[0])}.`:`${cap(word(W.length))} different ways held up when tested: ${W.map(say).join('; ')}.`}`);
  const first=w=>w.ex.routes[0]&&w.ex.routes[0].steps.map(s=>s.f).slice(0,-1)||[],paths=W.map(first),shared=W.length>1?[...new Set(paths.flat())].map(f=>[f,paths.filter(p=>p.includes(f)).length]).filter(q=>q[1]>1&&q[1]>=W.length/2).sort((x,y)=>y[1]-x[1]||paths.flat().lastIndexOf(y[0])-paths.flat().lastIndexOf(x[0]))[0]:null;
  let how=''; const s=shared&&shared[0]; if(shared) how=`${shared[1]===W.length?'They all':cap(word(shared[1]))+' of them'} pass through the same bottleneck, ${N[s][0]}, even though they start from different causes. `; else if(W.length>1&&paths.filter(p=>p.length).length>1) how='They get there by separate paths rather than one common cause. ';
  const best=rank.find(w=>!harm(w))||rank[0],bh=harm(best),br=best.ex.routes[0];
  P.push(how+(W.length>1?`The gentlest is ${say(best)}, which disturbs the rest of life least${bh?`, though even there ${bh}`:''}. `:bh?`It comes at a price, because ${bh}. `:'')+(br?tell(br.steps):''));
  if(W.length>1){ const w=rank.at(-1),h=harm(w),bits=[]; if(w!==best) bits.push(`The most disruptive is ${say(w)}${h?`, where ${h}`:''}${w.ex.side&&w.ex.side.length?`. Along the way ${list(w.ex.side.slice(0,2).map(q=>`${N[q.f][0]} ${q.up?N[q.f][1]:N[q.f][2]} from ${q.from} to ${q.to}`))}`:''}.`);
    const f=[...W].sort((x,y)=>soon(x)-soon(y)),q=soon(f[0]); if(q<1e9&&soon(f[1])>q) bits.push(`The quickest is ${say(f[0])}, which first crossed the line in ${q}.`); if(bits.length) P.push(bits.join(' ')); }
  const Fs=root.Feasible; if(Fs){ const f=W.map(w=>[w,Fs.rate(w.rules,o.years,w.sc)]).sort((x,y)=>y[1].score-x[1].score),[w,q]=f[0]; P.push(q.score===0?`${W.length===1?'It could not':'None of them could'} be done on today's Earth.`:`On today's Earth the most feasible is ${say(w)}, at ${q.score} out of 10 (${low(q.word)}).${f.some(x=>x[1].score===0)?` ${cap(word(f.filter(x=>x[1].score===0).length))} of the ways ${f.filter(x=>x[1].score===0).length===1?'is':'are'} impossible today.`:''}`); }
  const weak=W.filter(w=>w.hits<3),t=[]; if(weak.length) t.push(`${cap(list(weak.map(say)))} met the goal in only two of three test worlds, so luck plays a part there.`); else t.push(`${W.length===1?'It':'Every one'} met the goal in all three test worlds.`);
  if(o.missed.length) t.push(`${cap(word(o.missed.length))} other ${o.missed.length===1?'idea':'ideas'} fell short.`); P.push(t.join(' ')); return P; }
root.Overview={compare,routes,year}; if(typeof module!=='undefined'&&module.exports) module.exports=root.Overview;
})(typeof self!=='undefined'?self:globalThis);
