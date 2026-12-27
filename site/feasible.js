/* How feasible is a rule change on today's Earth? 0 = impossible, 10 = already happening.
   Where physics sets the price (moving the Moon, clearing the air of CO2) the score comes from a calculation against what humanity
   can do now. For the rest it comes from the real range seen in the world today. These bands are judgements: edit them here. */
(function(root){
'use strict';
const ENERGY=6.2e20, // J, all energy humanity uses in a year
 GT_PER_PPM=7.8,     // billion tonnes of CO2 per ppm in the air
 REMOVED=2,          // billion tonnes of CO2 taken out of the air on purpose each year, nearly all by forests
 MOON_E=3.8e28,      // J, orbital energy of the Moon
 SPIN_E=2.1e29,      // J, energy in the Earth's spin
 MOON_M=7.3e22,JUP=318;
const big=x=>x>=1e12?`${+(x/1e12).toPrecision(2)} trillion`:x>=1e9?`${+(x/1e9).toPrecision(2)} billion`:x>=1e6?`${+(x/1e6).toPrecision(2)} million`:Math.round(x).toLocaleString('en-GB');
const near=(v,L)=>{ for(const [lim,s] of L) if(v<=lim+1e-9) return s; return L.at(-1)[1]; }; // first band that contains v
const pct=v=>Math.round(Math.abs(v-1)*100)+'%';
const RATE={
 G:()=>[0,'The strength of gravity is a law of nature. Nobody knows any way to change it.'],
 sunLight:v=>v<1?[near(1-v,[[.02,4],[.05,2],[.1,1],[1,0]]),`Blocking ${pct(v)} of sunlight would take haze spread high in the air or a giant sunshade in space. The Pinatubo eruption in 1991 dimmed sunlight by about 2% for a year or so, and nobody has tried it on purpose at this scale.`]:[v<=1.01?1:0,`Nothing can make the Sun brighter. Mirrors in space large enough to add ${pct(v)} are far beyond anything ever launched.`],
 sunMass:v=>[0,`It would mean ${v>1?'adding to':'taking from'} the Sun the mass of ${big(Math.abs(v-1)*332946)} Earths.`],
 tilt:()=>[0,'Tipping the whole planet over is far beyond any machine. The Moon holds the tilt nearly steady.'],
 dayHours:v=>[0,`Changing the Earth's spin this much takes as much energy as humanity uses in ${big(SPIN_E*Math.abs((24/v)**2-1)/ENERGY)} years.`],
 moonMass:v=>[0,`It would mean moving ${big(MOON_M*Math.abs(v-1)/1e3/1e12)} trillion tonnes of rock ${v>1?'to':'away from'} the Moon.`],
 moonDist:v=>[0,`Moving the Moon this far takes as much energy as humanity uses in ${big(MOON_E*Math.abs(1-1/v)/ENERGY)} years.`],
 jupiterMass:v=>[0,`It would mean ${v>1?'adding':'removing'} the mass of ${big(Math.abs(v-1)*JUP)} Earths at Jupiter.`],
 co2:(v,y)=>{ if(v>428){ const f=(v-428)/(3*y); return [near(f,[[1.1,9],[2,5],[5,3],[15,2],[1e9,1]]),`Carbon dioxide now rises about 2.5 to 3 ppm a year. Reaching ${v} ppm in ${y} years means rising ${f<1.1?'about that fast':`${+f.toPrecision(2)} times as fast`}.`]; }
  const gt=(428-v)*GT_PER_PPM,f=gt/(REMOVED*y); return [near(f,[[2,5],[8,3],[40,2],[120,1],[1e9,0]]),`That means taking ${big(gt*1e9)} tonnes of carbon dioxide out of the air in ${y} years, about ${big(f)} times today's pace, and it would keep rising meanwhile.`]; },
 co2Rise:v=>v<0?[near(-v,[[1,3],[3,2],[99,1]]),'The air would have to lose carbon dioxide every year. That needs near-zero emissions and removal on a scale that does not exist yet.']:v<=2.5?[near(2.5-v,[[.5,6],[1.5,4],[2.5,3]]),'Slowing the rise means cutting world emissions of about 40 billion tonnes a year. The tools exist, but emissions have not started to fall.']:[near(v-2.5,[[1.5,7],[5,4],[99,2]]),'This means burning fossil fuel faster than ever. It takes no new invention, only more of it.'],
 rain:v=>[near(Math.abs(v-1),[[.05,4],[.15,2],[.3,1],[9,0]]),'Cloud seeding can add perhaps 5 to 15% to clouds that are already close to raining. Nobody can set the rainfall of a whole region.'],
 gulf:v=>[v<1?near(1-v,[[.2,2],[1,1]]):0,'The Atlantic current moves far more water than every river on Earth together. Warming may be weakening it, but nobody can steer it.'],
 storm:()=>[0,'Attempts to weaken storms have been tried since the 1960s and none has been shown to work.'],
 photo:v=>v>1?[near(v,[[1.2,6],[1.5,3],[2,2],[9,0]]),`Engineered crops with better photosynthesis have yielded roughly 20% more in field trials. Changing every plant on Earth by ${pct(v)} is another matter.`]:[near(1-v,[[.1,3],[.4,1],[1,0]]),'There is no realistic way to make plants everywhere worse at using light, and good reason not to look for one.'],
 dust:v=>[near(v,[[20,6],[50,5],[100,3]]),'It could happen: the world holds about 12,000 nuclear warheads, and the eruption of Tambora in 1815 caused a year without a summer. Possible does not mean likely, or wanted.'],
 deadly:v=>v>1?[near(v,[[10,6],[40,5],[1000,3]]),'New diseases far deadlier than flu have appeared before, such as the 1918 flu and Ebola. One that also spreads easily is a real risk, not a choice.']:[near(1-v,[[.4,6],[.8,4],[1,1]]),'Vaccines and better treatment make infections less deadly, one disease at a time.'],
 labFood:v=>[near(v,[[10,5],[40,3],[80,2],[100,1]]),'Food grown in tanks and lit farms is on sale today, but it is a tiny share of what the world eats and costs more.'],
 companions:v=>[near(v,[[20,8],[50,6],[100,4]]),'Millions of people already talk to AI companions. Whether they truly replace human company is doubtful.'],
 automation:v=>[near(v,[[15,7],[35,5],[70,3],[99,2],[100,1]]),`Software and robots already do part of many jobs. Handing over ${v}% of all work within two years would need machines that can do nearly anything, including care and repairs.`],
 share:v=>[near(v,[[30,6],[75,4],[100,3]]),'Alaska already pays every resident a yearly share of its oil fund. Sharing out this much would take a huge political change.'],
 workCap:v=>[near(80-v,[[45,9],[52,7],[65,4],[80,2]]),`Laws already limit working hours: France has a 35-hour week. A limit of ${v} hours ${v<20?'goes far beyond any country and needs somebody, or something, to do the rest of the work':'is close to what some countries and firms have tried'}.`],
 ubi:v=>[near(v,[[80,6],[200,4],[500,2]]),`Trials of basic income have run in several countries, though never for everyone for good. Paying each adult £${v} a week would need a very large levy.`],
 ageing:v=>v<1?[near(1-v,[[.1,5],[.2,3],[.35,2],[.6,1],[1,0]]),`No treatment is proven to slow ageing in people. Drugs have stretched the lives of mice by roughly 10 to 25%, and healthy habits give people several extra years. This needs ${pct(v)}.`]:[near(v-1,[[.2,5],[.6,3],[9,1]]),'Smoking, pollution and hard conditions wear bodies out sooner, but only by a limited amount.'],
 fertility:v=>v>1?[near(v,[[1.3,6],[2,3],[9,1]]),'Fertility treatment helps many couples, but it cannot multiply everyone\'s chances.']:[near(1-v,[[.6,7],[1,5]]),'Contraception already does this, though here it would have to reach couples who are trying for a child.'],
 sleep:v=>v<8?[near(8-v,[[.5,5],[1.5,3],[3,1],[9,0]]),'A few families carry rare genes that let them thrive on about six hours or less. Nobody can give that to everyone else.']:[near(v-8,[[1,5],[3,2],[9,1]]),'Needing more sleep is common in illness, but there is no sensible way to cause it in everyone.'],
 hunger:v=>v<1?[near(1-v,[[.1,5],[.25,2],[.5,1],[1,0]]),'Smaller, less active people need a little less food. Bodies cannot run on much less than they do now.']:[near(v-1,[[.25,5],[.6,3],[9,1]]),'Very active people eat this way, up to a point.'],
 virus:v=>v<1?[near(1-v,[[.3,7],[.65,5],[.95,2],[1,1]]),'Vaccines, clean indoor air and masks work. In 2020 and 2021 flu almost vanished in many countries, but few people wanted to keep living that way.']:[near(v-1,[[.5,5],[9,3]]),'New strains spread more easily now and then. It could happen, but should never be done on purpose.'],
 kindness:v=>v>1?[near(v,[[1.2,6],[1.6,4],[2.2,2],[9,1]]),'Teaching and practice make people modestly kinder in studies. Nothing is known that would shift a whole population this far.']:[near(1-v,[[.3,4],[1,2]]),'Fear and scarcity can make people colder, but rarely everyone and rarely for long.'],
 socialNeed:v=>[near(Math.abs(v-1),[[.2,4],[.5,2],[9,1]]),'People differ in how much company they need, partly by birth. There is no known way to change it for everyone.'],
 memory:v=>v>1?[near(v,[[1.5,7],[2.5,5],[9,3]]),'Phones, messages and reminders already keep friendships alive over long gaps.']:[near(1-v,[[.4,4],[1,1]]),'Friendships do fade faster in busy or uprooted lives, but not to this degree everywhere.'],
 learning:v=>v>1?[near(v,[[1.3,5],[2,3],[9,1]]),'Good coaching and feedback help people change habits faster, within limits.']:[near(1-v,[[.3,4],[.9,1],[1,0]]),'Minds cannot simply stop learning from experience.'],
 desire:v=>v<1?[near(1-v,[[.25,5],[.6,3],[1,1]]),'Some communities live contentedly with less. Persuading everybody has never been done.']:[near(v-1,[[.3,6],[1,4],[9,2]]),'Advertising already pushes this way.'],
 tax:v=>[v>=15&&v<=50?8:v<15?5:near(v,[[60,4],[100,2]]),`Governments can do this by passing a law. Countries range from no income tax in some Gulf states to top rates a little above 50% in parts of Europe.${v<15||v>50?' At this level, paying for pensions and care another way is the hard part.':''}`],
 pensionAge:v=>[v>=60&&v<=70?9:v>=55&&v<=75?6:3,'Pension ages are set by law. Most countries sit between about 60 and 67, and Denmark has voted for 70 by 2040.'],
 techGrowth:v=>v>=1?[near(v,[[2.5,6],[4,4],[7,2],[99,1]]),'Rich countries manage about 1% a year now and reached 3 to 4% after 1945. Faster growth has only come from catching up with others.']:[near(1-v,[[1.5,7],[9,4]]),'Growth has stalled in several rich countries. Falling for years on end takes a war or a collapse.'],
 trade:v=>[near(1-v,[[.5,7],[1,6]]),'Borders and ports can be closed by order, and blockades have done it. The cost to the people inside is the real obstacle.'],
 moving:v=>v<1?[near(1-v,[[.5,8],[1,7]]),'Many countries closed their borders in 2020, so this can be done within days.']:[near(v,[[1.5,7],[2,5],[9,3]]),'Governments can open the door wider. Finding homes for that many newcomers takes longer.'],
 policing:v=>v>1?[near(v,[[1.5,7],[2,5],[9,3]]),'More officers, cameras and case work raise the odds of being caught. Most thefts go unsolved today, so there is room.']:[near(1-v,[[.5,8],[1,7]]),'Cutting police work is easy to do.'],
 medicine:v=>v>1?[near(v,[[1.15,7],[1.5,4],[2,2],[9,1]]),'Good care spreads slowly. Large jumps in what medicine can cure have taken decades.']:[near(1-v,[[.5,6],[1,5]]),'Health services can be run down, or lost in a war. That is possible, not desirable.']};
const WORD=['Impossible today','Almost impossible','Far beyond us today','Very hard','Hard','Possible with huge effort','Possible with effort','Doable','Quite easy to do','Already happening','Already happening'];
/* A mix is only as feasible as its hardest part. */
function rate(rules,years,sc){ const s=sc&&root.Scenarios.byId[sc],ids=Object.keys(rules).filter(id=>!s||(s.feas?id in s.feas:!(s.along||[]).includes(id))); // what a disaster brings along is not rated on its own
 const parts=ids.map(id=>{ const [score,why]=s&&s.feas?s.feas[id]:RATE[id](rules[id],years); return {id,score,why}; }).sort((a,b)=>a.score-b.score),score=parts.length?parts[0].score:10; return {score,word:WORD[score],parts}; }
root.Feasible={rate,RATE}; if(typeof module!=='undefined'&&module.exports) module.exports=root.Feasible;
})(typeof self!=='undefined'?self:globalThis);
