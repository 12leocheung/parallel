/* Parallel Earth engine. One file, no dependencies. Runs in a browser, a worker or Node.
   People sense, decide, act, feel and learn every day. Weather, soil and pay move weekly; the sky every 3 hours.
   See README.md for which numbers are laws, which are calibrated, and which emerge. */
(function (root) {
'use strict';

/* ---------- RULES: everything you may change ---------- */
const RULES = [
 // id, group, label, default, min, max, step, unit, help
 ['G','Space','Strength of gravity',1,0,3,.05,'×','Newton\'s constant. Changes your weight and every orbit.'],
 ['sunLight','Space','Brightness of the Sun',1,.5,1.5,.01,'×','Energy leaving the Sun.'],
 ['sunMass','Space','Mass of the Sun',1,.2,3,.05,'×','Bends the orbits of all planets. Brightness stays the same.'],
 ['tilt','Space','Tilt of the Earth',23.44,0,90,1,'°','The tilt causes the seasons.'],
 ['dayHours','Space','Length of a day',24,6,96,1,'h','Bodies still expect about 24 hours.'],
 ['moonMass','Space','Mass of the Moon',1,0,20,.1,'×','0 removes the Moon.'],
 ['moonDist','Space','Distance to the Moon',1,.3,2,.05,'×','Tides grow with the cube of closeness.'],
 ['jupiterMass','Space','Mass of Jupiter',1,0,1000,1,'×','At about 1000 it weighs as much as the Sun.'],
 ['co2','Air and sea','Carbon dioxide in the air',428,0.1,3000,1,'ppm','Traps heat and feeds plants.'],
 ['co2Rise','Air and sea','Yearly rise in carbon dioxide',2.5,-10,30,.5,'ppm','Emissions from the rest of the world.'],
 ['rain','Air and sea','Rainfall',1,0,3,.05,'×','How much water the air gives back.'],
 ['gulf','Air and sea','Warm ocean current',1,0,2,.05,'×','Heat carried north by the Atlantic.'],
 ['storm','Air and sea','Storminess',1,0,4,.1,'×','Strength of week-to-week weather swings and surges.'],
 ['dust','Air and sea','Dust and soot in the sky',0,0,95,5,'%','Sunlight blocked at first by war, impact or eruption. Clears by half about every 17 months.'],
 ['photo','Living things','Photosynthesis',1,0,3,.05,'×','How well plants turn light into food.'],
 ['ageing','Living things','Speed of ageing',1,0,3,.05,'×','0 means bodies never wear out.'],
 ['fertility','Living things','Human fertility',1,0,4,.05,'×','Chance of conceiving when a couple tries.'],
 ['sleep','Living things','Sleep people need',8,0,16,.5,'h','Per 24 hours.'],
 ['hunger','Living things','Food people need',1,0,3,.05,'×','0 means nobody ever has to eat.'],
 ['virus','Living things','How catching illness is',1,0,4,.05,'×','Colds, flu and similar.'],
 ['deadly','Living things','Deadliness of illness',1,0,100,1,'×','How often an infection kills.'],
 ['labFood','Living things','Food made without farms',0,0,100,5,'%','Share of food that factories can make whatever the harvest does.'],
 ['kindness','Minds','Kindness',1,0,4,.1,'×','How much others\' feelings weigh on each mind.'],
 ['socialNeed','Minds','Need for company',1,0,3,.1,'×','How much being alone hurts.'],
 ['memory','Minds','Memory for people',1,0,5,.1,'×','How long a friendship lasts without contact.'],
 ['learning','Minds','Learning from experience',1,0,5,.1,'×','0 means minds never change after birth.'],
 ['desire','Minds','Wanting more things',1,0,3,.1,'×','How much joy spending brings.'],
 ['companions','Minds','Company from AI friends',0,0,100,5,'%','At 100, as good as about 25 hours a week with people.'],
 ['automation','Machines and money','Work done by machines',0,0,100,1,'%','Phased in over two years. Jobs and hours both shrink.'],
 ['share','Machines and money','Machine earnings shared with everyone',0,0,100,5,'%','The rest goes to owners elsewhere. Only matters if machines do some of the work.'],
 ['workCap','Machines and money','Legal limit on the working week',80,0,80,1,'h','80 is no real limit.'],
 ['ubi','Machines and money','Basic income for every adult',0,0,500,10,'£/week','Paid for by a levy on all incomes.'],
 ['tax','Society','Income tax',33,0,90,1,'%','Pays for pensions, schools and care.'],
 ['pensionAge','Society','Pension age',67,50,100,1,'yrs','When the state pension starts.'],
 ['techGrowth','Society','Technology growth',1,-5,10,.25,'%/yr','Yearly gain in output per hour.'],
 ['trade','Society','Trade with the mainland',1,0,1,.05,'×','0 cuts the island off from outside goods and food.'],
 ['moving','Society','Moving to and from the island',1,0,3,.1,'×','0 closes the ferries to migrants.'],
 ['policing','Society','Chance a thief is caught',1,0,3,.1,'×','0 means theft is never punished.'],
 ['medicine','Society','Quality of medicine',1,0,3,.05,'×','0 is a world with no treatment.'],
].map(r => ({id:r[0],group:r[1],label:r[2],val:r[3],min:r[4],max:r[5],step:r[6],unit:r[7],help:r[8]}));
const defaults = () => Object.fromEntries(RULES.map(r => [r.id, r.val]));

/* ---------- chance: every random draw is addressed, not streamed ----------
   draw(channel, who, when) always gives the same number for the same address, so
   two universes share all their luck and differ only where the changed rule reaches. */
function hash(a,b,c,d){
  let h = Math.imul(a|0,0x9E3779B1) ^ Math.imul((b|0)+0x7F4A7C15,0x85EBCA6B);
  h = Math.imul(h ^ (h>>>15), 0x2C1B3C6D) ^ Math.imul((c|0)+0x165667B1,0xC2B2AE35);
  h = Math.imul(h ^ (h>>>13), 0x297A2D39) ^ Math.imul((d|0)+0x27D4EB2F,0x9E3779B1);
  h = Math.imul(h ^ (h>>>16), 0x85EBCA6B); h ^= h>>>13; h = Math.imul(h,0xC2B2AE35); h ^= h>>>16;
  return h>>>0;
}
const clamp=(x,a,b)=>x<a?a:x>b?b:x, exp=Math.exp, D2R=Math.PI/180, YEAR=365.2422/7;
const sig=x=>1/(1+exp(-x));

/* ---------- constants of nature (SI unless noted) ---------- */
const AU=1.495978707e11, K_GAUSS=0.01720209895, GM_SUN=K_GAUSS*K_GAUSS; // AU^3/day^2
const MASS=[1,1/6023600,1/408523.71,1/332946.05,1/3098708,1/1047.3486,1/3497.898,1/22902.98,1/19412.24,1/(332946.05*81.30057)];
const L_SUN=3.828e26, SIGMA=5.670374e-8, G_SI=6.6743e-11, M_E=5.9722e24, R_E=6.371e6, M_MOON=7.342e22;
const S_REF=1361.0*1.0002793;

/* ---------- places and names ---------- */
const TOWNS=[['Newport',50.7010,-1.2910,25],['Ryde',50.7270,-1.1630,24],['Cowes',50.7560,-1.3020,14],['East Cowes',50.7530,-1.2800,8.5],
 ['Sandown',50.6560,-1.1590,12],['Shanklin',50.6290,-1.1790,9.5],['Ventnor',50.5960,-1.2100,6],['Freshwater',50.6810,-1.5150,7.5],
 ['Yarmouth',50.7030,-1.4970,1.5],['Bembridge',50.6880,-1.0880,4],['Wootton',50.7240,-1.2350,4],['Brighstone',50.6430,-1.3950,2],
 ['Niton',50.5870,-1.2870,2.5],['Godshill',50.6340,-1.2540,2.5],['Calbourne',50.6830,-1.4000,1.5]];
/* Everything that belongs to one place rather than to nature or to people. Other places arrive as data (site/places/*.json) and override these.
   fit: heat brought by sea and wind (heat, gulf), how slowly land and sea warm (inertia), rain and tide strength. Each was tuned once to that place's records. */
const WIGHT={id:'wight',name:'Isle of Wight',the:'the Isle of Wight',region:'southern England',pop:140459,dens:2600,farm:null,high:135,towns:TOWNS,km:[40.9,25.58],elevK:1,real:[11.2,6.3,17.4,941,3.7],wet:[0,0],gulf:1,
 ages:[.168,.115,.155,.27,.155,.097,.040],seas:[['The Solent',50.768,-1.41],['English Channel',50.595,-1.545]],fit:{heat:0,gulf:34,inertia:1,rain:18.7,tide:9.2,swing:1,yieldHa:7.5}};
const WIGHT_FARM=.001975; // km2 of farmland per person here
const BAND=[0,18,30,45,65,75,85,97];
const SOOT=.25; // soot soaks up most of the light it blocks and passes that heat on, so the ground darkens far more than the climate cools
const SECTORS=['Food','Making and building','Care','Shops and tourism','Teaching and public service'];
const JOBS=[['farmer','fisher','grower'],['builder','boat maker','electrician','engineer'],['nurse','carer','doctor','pharmacist'],['shopkeeper','cook','hotel worker','ferry worker'],['teacher','council worker','bus driver','librarian']];
const F=['Amelia','Isla','Ruth','Priya','Grace','Edith','Maya','Hannah','Orla','Freya','Joan','Wendy','Tess','Nadia','Elsie','Carol','Poppy','Zara','Alice','Marion','Bea','Lucy','Ivy','Sylvia','Martha','Kim','Rosa','Jean','Eve','Phoebe'];
const M=['Oliver','Arthur','Tom','Ravi','George','Stan','Leo','Callum','Finn','Hugh','Peter','Colin','Jack','Omar','Alfie','Keith','Theo','Sam','Edwin','Brian','Noah','Max','Reg','Dylan','Frank','Lee','Hugo','Alan','Ned','Isaac'];
const S=['Attrill','Barton','Cooper','Downer','Ellis','Flux','Grimes','Harvey','Ingram','Jolliffe','Kemp','Long','Morris','Newnham','Orchard','Phillips','Quinn','Reed','Snudden','Taylor','Urry','Vine','Wheeler','Young','Hollis','Rayner','Dyer','Squibb','Matthews','Shah'];

/* ---------- the mind: a small neural network owned by each person ---------- */
const NI=22, NH=12, ACT=['work','study','friends','family','rest','exercise','helping','stealing'], NA=ACT.length, NW=NH*(NI+1)+NA*(NH+1);
const TRAITS=['curious','diligent','outgoing','kind','anxious'];

class World {
  constructor(rules, seed=1, opt={}) {
    this.R=Object.assign(defaults(),rules||{}); this.future=this.R; this.seed=seed|0;
    this.D=opt.data||root.EARTH_DATA; this.N0=opt.people||400; const P=this.P=this.D.fit?Object.assign({},WIGHT,{F,M,S,high:400},this.D):Object.assign({F,M,S},WIGHT); this.scale=P.pop/this.N0; this.popK=P.towns.reduce((s,t)=>s+t[3],0);
    this.lat=(P.id==='wight'?50.68:(this.D.lat0+this.D.lat1)/2)*D2R; this.hotAt=P.id==='wight'?26:Math.max(26,P.real[2]+3); this.usual=P.id==='wight'?11:P.real[0]; this.wall=P.id==='wight'?2.05:P.real[4]/2+.5;
    this.spin=opt.spin===undefined?true:opt.spin; this.train=null;
    this.theta=opt.brain||root.EARTH_BRAIN||null;
    this.week=0; this.dow=0; this.log=[]; this.years=[]; this.alive=[]; this.all=new Map();
    this.initLand(); 
    // The first three years always use our universe's rules. The changed rule switches on at t=0.
    this.R=defaults(); this.initSky(); this.initClimate(); this.initPeople(); this.resetTally();
    this.t0=0;
    if(this.spin){ const n=Math.round(3*YEAR); for(let i=0;i<n;i++){ this.step(); if(opt.progress&&i%8===0) opt.progress(i/n); } this.log.length=0; this.years=this.years.slice(-1); if(this.years[0])this.years[0].year=2026; this.t0=this.week; }
    this.applyRules(this.future); this.resetTally();
  }
  u(ch,a,b){ return hash(this.seed,ch,a,b)/4294967296; }
  n(ch,a,b){ const x=this.u(ch,a,b)||1e-9, y=this.u(ch+500,a,b); return Math.sqrt(-2*Math.log(x))*Math.cos(6.283185307*y); }
  get year(){ return 2027+(this.week-this.t0+this.dow/7)/YEAR; }
  get tick(){ return this.week*7+this.dow; } // days since the simulation began
  event(kind,text,ids){ this.log.push({y:this.year,kind,text,ids}); if(this.log.length>4000) this.log.splice(0,1000); }

  applyRules(r){
    const o=this.R; this.R=Object.assign({},r);
    if(r.moonDist!==o.moonDist){ const s=this.sky,k=r.moonDist/o.moonDist; // move the Moon and give it the speed of the same-shaped orbit
      for(let j=0;j<3;j++){ s.p[27+j]=s.p[9+j]+(s.p[27+j]-s.p[9+j])*k; s.v[27+j]=s.v[9+j]+(s.v[27+j]-s.v[9+j])/Math.sqrt(k); } }
    this.co2+=r.co2-o.co2; this.setMasses();
  }

  /* ----- sky: ten bodies pulling on each other (velocity Verlet, 3-hour steps) ----- */
  initSky(){
    const st=this.D.state; this.sky={p:new Float64Array(30),v:new Float64Array(30),a:new Float64Array(30),m:new Float64Array(10)};
    st.forEach((s,i)=>{ for(let j=0;j<3;j++){ this.sky.p[i*3+j]=s[j]; this.sky.v[i*3+j]=s[3+j]; } });
    this.setMasses(); this.tide=3; this.dist=1; this.dec=0;
  }
  setMasses(){ const R=this.R,m=this.sky.m; for(let i=0;i<10;i++) m[i]=MASS[i]*GM_SUN*R.G;
    m[0]*=R.sunMass; m[5]*=R.jupiterMass; m[9]*=R.moonMass; this.accel();
    this.g=G_SI*R.G*M_E/(R_E*R_E); }
  accel(){ const {p,a,m}=this.sky; a.fill(0);
    for(let i=0;i<10;i++) for(let j=i+1;j<10;j++){ const I=i*3,J=j*3,x=p[J]-p[I],y=p[J+1]-p[I+1],z=p[J+2]-p[I+2],
      r2=x*x+y*y+z*z+1e-12,q=1/(r2*Math.sqrt(r2)),mi=m[i]*q,mj=m[j]*q;
      a[I]+=mj*x;a[I+1]+=mj*y;a[I+2]+=mj*z;a[J]-=mi*x;a[J+1]-=mi*y;a[J+2]-=mi*z; } }
  stepSky(){
    const s=this.sky,{p,v}=s,h=.125,eps=this.R.tilt*D2R,se=Math.sin(eps),ce=Math.cos(eps); let tm=0,tmin=99; const days=this.days=[];
    for(let k=0;k<56;k++){
      const a=s.a; for(let i=0;i<30;i++){ v[i]+=a[i]*h/2; p[i]+=v[i]*h; }
      this.accel(); const b=s.a; for(let i=0;i<30;i++) v[i]+=b[i]*h/2;
      if(k%4===3){ // equilibrium semidiurnal tide from the Sun and Moon where they really are
        const t=(b,mk)=>{ const x=p[b*3]-p[9],y=p[b*3+1]-p[10],z=p[b*3+2]-p[11],r2=x*x+y*y+z*z,r=Math.sqrt(r2),
          sd=(y*se+z*ce)/r,L=Math.atan2(y*ce-z*se,x); return [mk*(1-sd*sd)/(r2*r),2*L]; };
        const A=t(9,s.m[9]),B=t(0,s.m[0]);
        const c=A[0]*Math.cos(A[1])+B[0]*Math.cos(B[1]),q=A[0]*Math.sin(A[1])+B[0]*Math.sin(B[1]);
        // equilibrium height = 3/4 (M/d^3) R^4 / M_earth ... G cancels against the Earth's own pull
        const r=Math.sqrt(c*c+q*q)/(MASS[3]*GM_SUN*(this.R.G||1e-9))*.75*Math.pow(R_E/AU,3)*R_E*Math.cos(this.lat)**2*2*this.P.fit.tide;
        const rr=Math.min(r,200); if(rr>tm)tm=rr; if(rr<tmin)tmin=rr; if(days){ const d=days[k>>3]||(days[k>>3]={tide:0}); if(rr>d.tide)d.tide=rr; if(k%8===7)d.sky=Array.from(p); }
      } }
    const x=p[0]-p[9],y=p[1]-p[10],z=p[2]-p[11],d=Math.sqrt(x*x+y*y+z*z);
    this.dist=d; this.sunLon=(Math.atan2(y,x)/D2R+360)%360; this.dec=Math.asin(clamp((y*se+z*ce)/d,-1,1));
    this.tide=tm; this.tideMin=tmin;
    const mx=p[27]-p[9],my=p[28]-p[10],mz=p[29]-p[11]; this.moonDistKm=Math.sqrt(mx*mx+my*my+mz*mz)*AU/1000;
    this.moonPhase=((Math.atan2(my,mx)-Math.atan2(y,x))/6.283185307+2)%1;
    this.S=S_REF*this.R.sunLight/(d*d); const dim=this.R.dust?this.R.dust/100*exp(-(this.week-this.t0)/YEAR/2):0; this.shine=1-dim; if(dim) this.S*=1-SOOT*dim;
  }
  insol(lat){ const c=clamp(-Math.tan(lat)*Math.tan(this.dec),-1,1),H=Math.acos(c);
    this._H=H; return this.S/Math.PI*(H*Math.sin(lat)*Math.sin(this.dec)+Math.cos(lat)*Math.cos(this.dec)*Math.sin(H)); }

  /* ----- climate: energy balance for the globe, the Channel and the island's air ----- */
  initClimate(){ this.co2=428-3*2.5; this.T=-.05; this.Td=-1.42; this.sea=this.P.id==='wight'?10.2:this.usual; this.land=this.P.id==='wight'?6:(this.usual+this.P.real[1])/2; this.nT=0; this.nR=0; this.fluxAvg=S_REF; this.hist=[]; this.level=0; this.other=0; this.rainAvg=18; }
  stepClimate(){
    const R=this.R,w=this.week,dt=1/YEAR;
    this.co2=Math.max(.1,this.co2+R.co2Rise*dt);
    this.other+=.012*R.co2Rise/2.5*dt; const F=1.2+this.other+5.35*Math.log(this.co2/428)*(this.co2<428&&this.co2<40?1.3:1)+.7*(this.S-S_REF)/4;
    const lam=this.T>0?Math.max(.7,1.3-.02*this.T):1.3, ice=-clamp((-this.T-4)*1.6,0,60)*clamp(this.S/S_REF,0,1); // bright ice reflects sunlight
    this.T+=dt*(F+ice-lam*this.T-.73*(this.T-this.Td))/7.3; this.Td+=dt*.73*(this.T-this.Td)/106;
    if(!(this.T>-270))this.T=-270; if(this.T>400)this.T=400;
    const Tg=15+this.T, Q=this.insol(this.lat), hs=this.lat<0?-1:1, Q20=this.insol(hs*20*D2R), Q65=this.insol(hs*65*D2R); this.insol(this.lat); const fit=this.P.fit;
    this.Q=Q; this.dayFrac=this._H/Math.PI;
    const frozen=this.sea<-1.5, gh=5.35*Math.log(this.co2/428)*.5;
    const c=World.CLIM;
    for(let i=0;i<2;i++){ const h=dt/2;
      this.sea+=h*(Q*(frozen?.35:c.absSea)-(203+2.09*this.sea)+gh+c.D*(Tg-this.sea)+fit.heat+fit.gulf*R.gulf)/(c.Csea*fit.inertia);
      this.land+=h*(Q*c.absLand-(203+2.09*this.land)+gh+c.D*(Tg-this.land)+fit.heat+fit.gulf*R.gulf+c.K*(this.sea-this.land))/(c.Cland*fit.inertia); }
    this.sea=Math.max(this.sea,-250); this.land=Math.max(this.land,-260);
    this.stormy=R.storm*(.5+.5*Math.pow(clamp((Q20-Q65)/210,0,4),.8));
    this.nT=.45*this.nT+.9*this.n(1,w,0); this.nR=.3*this.nR+.95*this.n(2,w,0);
    this.air=this.land+1.35*fit.swing*R.storm*this.nT;
    const es=T=>exp(17.6*T/(T+243)); // water vapour the air can hold
    const wet=clamp(Math.pow(es(clamp(this.sea,-40,60))/es(11.5),.6),0,12);
    const wetS=this.P.wet[0]?Math.max(.03,1+this.P.wet[0]*Math.min(1,R.tilt/23.44)*Math.cos((this.sunLon-this.P.wet[1])*D2R)):1; // the wet season follows the Sun's swing north and south
    this.rainMm=fit.rain*R.rain*wet*wetS*(.25+.75*this.stormy)*exp(.75*this.nR-.28);
    this.rainAvg+=(this.rainMm-this.rainAvg)*dt/2;
    // sea level: warming ocean and melting ice
    this.level+=dt*.0045*clamp(1+this.T*.8,-2,12);
    const surge=Math.max(0,.55*this.stormy*Math.max(0,this.n(3,w,0)-.2)); this.surge=surge;
    this.high=this.tide/2+surge+this.level;
    this.diurnal=7*Math.min(4,R.dayHours/24);
  }

  /* ----- land: soil water, rivers, crops, floods ----- */
  initLand(){
    const D=this.D,bin=typeof atob==='function'?atob(D.elev):Buffer.from(D.elev,'base64').toString('binary'),f=4;
    this.W=D.W/f|0; this.Hh=D.H/f|0; const n=this.W*this.Hh; this.elev=new Float32Array(n); this.use=new Uint8Array(n);
    this.cells=[]; for(let y=0;y<this.Hh;y++)for(let x=0;x<this.W;x++){ let s=0,c=0; for(let j=0;j<f;j++)for(let i=0;i<f;i++){ const v=bin.charCodeAt((y*f+j)*D.W+x*f+i); if(v&&v<255){s+=v;c++;} }
      const k=y*this.W+x; if(c>=8){ this.elev[k]=s/c*this.P.elevK; this.use[k]=1; this.cells.push(k);} }
    this.km2=this.P.km[0]*this.P.km[1]/n; this.xy=(la,lo)=>[(lo-D.lon0)/(D.lon1-D.lon0)*this.W,(D.lat1-la)/(D.lat1-D.lat0)*this.Hh];
    this.towns=this.P.towns.map(t=>{ let [x,y]=this.xy(t[1],t[2]),b=1e9,bk=0; for(const k of this.cells){ const d=(k%this.W+.5-x)**2+((k/this.W|0)+.5-y)**2; if(d<b){b=d;bk=k;} } return {name:t[0],x,y,k:bk,pop:t[3],r:Math.sqrt(t[3]*1000*(this.P.id==='wight'?1:this.P.pop/this.popK/1000)/this.P.dens/this.km2/Math.PI)}; });
    for(const k of this.cells){ const x=k%this.W+.5,y=(k/this.W|0)+.5; let u=1;
      for(const t of this.towns) if((x-t.x)**2+(y-t.y)**2<Math.max(.6,t.r*t.r)) u=3;
      if(u===1&&this.P.farm!==null) u=this.elev[k]>this.P.high?4:1; else if(u===1){ const h=hash(77,k,1,1)/4294967296, [px,py]=this.xy(50.713,-1.337); if((x-px)**2+(y-py)**2<9) u=2; else if(h<.13) u=2; else if(this.elev[k]>135) u=4; }
      this.use[k]=u; }
    if(this.P.farm!==null){ // elsewhere: farm the real share of the land, lowest ground first, and leave the rest wild
      const open=this.cells.filter(k=>this.use[k]===1).sort((a,b)=>this.elev[a]+30*hash(77,a,1,1)/4294967296-this.elev[b]-30*hash(77,b,1,1)/4294967296),m=Math.round(this.P.farm*this.cells.length); open.forEach((k,i)=>{ if(i>=m) this.use[k]=2; }); }
    this.soil=new Float32Array(n).fill(110); this.crop=new Float32Array(n);
    this.farm=this.cells.filter(k=>this.use[k]===1); this.feeds=this.P.id==='wight'?1:this.farm.length*this.km2/this.P.pop/WIGHT_FARM; /* farmland per person, compared with the Isle of Wight */ this.gdd=900; this.stock=1; this.yieldHa=8; this.worldFood=1; this.harvestDay=0; this.wetSeason=0;
    this.low=this.cells.filter(k=>{ if(this.elev[k]>5)return false; const x=k%this.W,y=k/this.W|0; for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){ const q=(y+j)*this.W+x+i; if(!this.use[q])return true;} return false; });
  }
  cropT(T){ return T<=1?0:T<17?(T-1)/16:T<24?1:Math.max(0,1-(T-24)/14); }
  stepLand(){
    const T=this.air,R=this.R; let run=0; 
    const et=Math.max(0,this.Q*.62-45)*7*86400/2.45e6*clamp((T+4)/16,0,1.5)*.62; // mm/week the sun can evaporate
    const par=this.Q*this.shine*.5*.46*7*86400/1e6; // MJ/m2/week reaching leaves through typical cloud
    const cf=clamp(1+.55*Math.log(this.co2/428),0,1.7)*(this.co2<60?0:1)*R.photo, tf=this.cropT(T);
    const ripeAt=2750, snow=T<-1; this.gdd+=Math.max(0,T)*7; if(this.gdd<250&&this.gdd>=0)this.sown=true;
    const cover=clamp((this.gdd-250)/750,0,1)*clamp((ripeAt+50-this.gdd)/350,0,1);
    const frost=T-this.diurnal<-6?.93:1; let sw=0,sb=0;
    for(const k of this.cells){ const e=this.elev[k]; let s=this.soil[k]+(snow?.3:1)*this.rainMm*(.88+Math.min(e,250)*.0028);
      const f=clamp(s/75,0,1); s-=et*f; if(s>170){ run+=s-170; s=170; } this.soil[k]=s<0?0:s; sw+=s;
      if(this.use[k]===1){ const water=clamp(s/60,0,1)*(s>168?.93:1); this.crop[k]=this.crop[k]*frost+.0034*par*cover*tf*water*cf; sb+=this.crop[k]; } }
    this.wetness=sw/this.cells.length/170; this.river=.6*(this.river||0)+.4*run/this.cells.length; this.biomass=this.farm.length?sb/this.farm.length:0;
    if(this.gdd>=ripeAt || (this.weeksSince=(this.weeksSince||0)+1)>62){ // grain is ripe: bring in the harvest
      const lab=clamp(this.farmHands===undefined?1:this.farmHands,0,1.15); this.yieldHa=this.biomass*10*.5*Math.pow(lab,.4)*this.tech**.3;
      this.harvests=(this.harvests||0)+1; this.harvestDay=((this.sunLon-280+360)%360)/360*365; this.crop.fill(0); this.gdd=-1e9; this.weeksSince=0; this.idle=0;
      this.stock+=this.yieldHa/World.SELF_SUFF*this.feeds; if(this.stock>2.2)this.stock=2.2; this.tal.yield.push(this.yieldHa); if(this.farm.length&&this.yieldHa<.6*this.P.fit.yieldHa) this.event('land',`Harvest failed: ${this.yieldHa.toFixed(1)} tonnes per hectare`); }
    if(this.gdd<0){ this.idle++; if(this.idle>=8&&T>3&&T<13||this.idle>=24) this.gdd=0; }
    // the rest of the world farms under the same physics
    const wt=20.5+this.T+0, wf=clamp((this.cropT(wt)*clamp(this.S/S_REF*this.shine,0,1.3)*cf/(this.rainRel=1))*clamp(R.rain,0,1.05),0,2);
    this.worldFood+=(wf-this.worldFood)*.04;
    // floods
    this.flooded=0; for(const k of this.low) if(this.high>this.elev[k]*.55+this.wall){ this.flooded++; this.soil[k]=170; if(this.use[k]===1)this.crop[k]*=.4; }
    if(this.river>28&&this.week>10) this.flooded+=1;
    if(this.flooded>2&&(!this.lastFlood||this.week-this.lastFlood>8)){ this.lastFlood=this.week; this.tal.floods++; this.event('land',`Sea and rivers flooded ${this.flooded} low-lying squares`); }
  }

  /* ----- people ----- */
  person(id,sex,age,mum,dad){
    const p={id,sex,age,g:new Float32Array(5),fem:sex===0,mum:mum?mum.id:0,dad:dad?dad.id:0,partner:0,kids:[],ties:new Map(),money:0,skill:.5,job:-1,wage:0,
      wear:0,fatigue:.2,lonely:.3,mood:6,ill:0,immune:0,hunger:0,crimes:0,jail:0,mem:[],a:new Float32Array(NA).fill(1/NA),hrs:new Float32Array(NA).fill(9),paid:0,pals:[],bond:1,kinMood:0,now:-1,visit:0,bias:null,home:0,x:0,y:0,b:0,v:0,income:0,alive:true,
      // every field is declared here so that all people share one memory layout, which keeps daily thinking fast
      talent:0,first:'',last:'',gay:false,w:null,trace:null,h:0,wh:0,cons:0,extra:0,food:0,coldHome:0,felt:0,friends:0,young:0,adult:0,births:0,school:false,onShift:false,title:'',since:0,idleSince:0,
      guilt:0,shame:0,shock:0,grief:0,baby:0,stay:0,move:0,plan:null,died:0,why:'',left:0};
    for(let i=0;i<5;i++) p.g[i]=clamp((mum?(.5*(mum.g[i]+dad.g[i])+.75*this.n(20+i,id,0)):this.n(20+i,id,0)),-2.5,2.5);
    p.talent=mum?.45*(mum.talent+dad.talent)*.5+.42*this.n(26,id,0):.47*this.n(26,id,0); { const L=sex===0?this.P.F:this.P.M; p.first=L[hash(9,id,3,3)%L.length]; } p.last=mum?(dad||mum).last:this.P.S[hash(9,id,4,4)%this.P.S.length]; p.gay=this.u(30,id,0)<.035;
    p.w=new Float32Array(NW); const th=this.theta;
    for(let i=0;i<NW;i++){ const base=mum?.5*(mum.w[i]+dad.w[i]):(th?th[i]:0); p.w[i]=base+(th?.04:.12)*this.nq(40,id,i); }
    this.all.set(id,p); return p;
  }
  nq(ch,a,b){ return (this.u(ch,a,b)+this.u(ch+1,a,b)+this.u(ch+2,a,b)-1.5)*2; }
  settle(p,t){ const T=this.towns[t]; p.home=t; for(let i=0;i<12;i++){ const r=T.r*Math.sqrt(this.u(33,p.id,i+this.week*13))*1.15,q=6.2832*this.u(34,p.id,i+this.week*13); p.x=T.x+r*Math.cos(q); p.y=T.y+r*Math.sin(q); if(this.use[(p.y|0)*this.W+(p.x|0)]) return; } p.x=T.k%this.W+.5; p.y=(T.k/this.W|0)+.5; }
  tie(a,b,s){ if(a===b)return; const f=(p,q)=>p.ties.set(q.id,Math.min(1,(p.ties.get(q.id)||0)+s)); f(a,b); f(b,a); }
  initPeople(){
    // starting ages follow the real population of the place
    const bands=this.P.ages.map((s,i)=>[BAND[i],BAND[i+1],s]), N=this.N0, TW=this.P.towns; this.tech=1; this.nextMig=100000;
    const tot=this.popK; let id=1;
    for(let i=0;i<N;i++){ let q=(i+.5)/N,b=0; while(b<6&&q>bands[b][2]){q-=bands[b][2];b++;}
      const age=bands[b][0]+(bands[b][1]-bands[b][0])*clamp(q/bands[b][2],0,.999)+.5*this.u(31,id,1), p=this.person(id,hash(5,id,2,2)%100<51?0:1,age); id++;
      let r=this.u(32,p.id,0)*tot,t=0; while(r>TW[t][3]&&t<TW.length-1){ r-=TW[t][3]; t++; } this.settle(p,t); 
      p.skill=clamp(age<18?.3+age*.03:.95+.22*this.n(35,p.id,0)+.08*p.g[0],.4,2); p.wear=.11*exp((age-62)*.045); p.money=age<18?0:clamp(exp(this.n(36,p.id,0)*1.0)*350*Math.max(1,age-20),200,4e5);
      this.alive.push(p); }
    const A=this.alive;
    for(const p of A) if(p.age>=23&&!p.partner&&this.u(37,p.id,0)<.30-(p.age>80?.25:0)){ let best=null,bs=1e9; for(const q of A) if(q!==p&&!q.partner&&q.age>=21&&this.match(p,q)){ const s=Math.abs(q.age-p.age)+3*this.u(38,p.id,q.id)+(q.home===p.home?0:6); if(s<bs){bs=s;best=q;} } if(best&&bs<14) this.wed(p,best,true); }
    for(const c of A) if(c.age<24){ let m=null,bs=1e9; for(const q of A) if(q.fem){ const d=q.age-c.age; if(d>19&&d<43){ const s=Math.abs(d-30)+(q.partner?0:9)+7*q.kids.length+6*this.u(39,c.id,q.id); if(s<bs){bs=s;m=q;} } }
      if(m){ const f=this.all.get(m.partner); m.kids.push(c.id); c.mum=m.id; this.tie(m,c,.9); if(f){ f.kids.push(c.id); c.dad=f.id; this.tie(f,c,.8);} c.last=(f||m).last; if(c.age<18){c.home=m.home;c.x=m.x;c.y=m.y;} } }
    for(const p of A) for(let i=0;i<5;i++){ const near=A[hash(this.seed,41,p.id,i)%A.length]; if(near.home===p.home||i>2) this.tie(p,near,.25+.4*this.u(42,p.id,i)); }
    this.sec=SECTORS.map((_,i)=>({pay:18,hours:1,need:1,n:0})); const share=[.05,.2,.24,.27,.24];
    for(const p of A) if(p.age>=18&&p.age<66&&this.u(43,p.id,0)<.8){ let r=this.u(44,p.id,0),s=0; while(r>share[s]&&s<4){r-=share[s];s++;} this.hire(p,s); }
    for(let i=0;i<6;i++) A[hash(this.seed,45,i,0)%A.length].ill=1; for(const p of A) p.immune=this.u(46,p.id,0);
    this.rent=140; this.homes=N*1.0; this.avgInc=350; this.meanMood=6;
  }
  match(a,b){ return a.gay===b.gay&&(a.gay?a.sex===b.sex:a.sex!==b.sex)&&a.mum!==b.id&&b.mum!==a.id&&a.dad!==b.id&&b.dad!==a.id&&(!a.mum||a.mum!==b.mum); }
  wed(a,b,quiet){ a.partner=b.id; b.partner=a.id; this.tie(a,b,.9); b.home=a.home;b.x=a.x;b.y=a.y; if(!quiet){ this.event('love',`${a.first} ${a.last} and ${b.first} ${b.last} became a couple`,[a.id,b.id]); this.remember(a,`Got together with ${b.first}`); this.remember(b,`Got together with ${a.first}`); } }
  hire(p,s){ p.job=s; p.title=JOBS[s][hash(p.id,s,7,7)%JOBS[s].length]; p.since=this.week; }
  remember(p,t){ p.mem.push([this.year,t]); if(p.mem.length>14)p.mem.splice(1,1); }
  name(p){ return p.first+' '+p.last; }

  sense(p,I){ // what this person can perceive this week
    const a=p.age; I[0]=(a-40)/30; I[1]=a<16?1:0; I[2]=a>=this.R.pensionAge?1:0; I[3]=p.job>=0?1:0;
    I[4]=clamp(Math.log((p.money+200)/6000)/2.5,-1.5,1.5); I[5]=p.fatigue*2-1; I[6]=p.lonely*2-1; I[7]=p.partner?1:0; I[8]=Math.min(3,p.young||0)/2;
    I[9]=p.wear*2; I[10]=p.ill?1:0; I[11]=(this.dayFrac-.5)*3; I[12]=clamp((this.airToday-this.usual)/12,-2,2); I[13]=(p.mood-6)/2; I[14]=clamp(this.foodPrice-1,-1,2);
    for(let i=0;i<5;i++) I[15+i]=p.g[i]*.5; I[20]=p.onShift?1:0; I[21]=p.hrs[0]/30-.7; }
  think(p){ // forward pass, with a little experimentation, so that each mind can learn from what follows
    const I=World.I,H=World.H,w=p.w; this.sense(p,I); let k=0;
    for(let h=0;h<NH;h++){ let s=w[k++]; for(let i=0;i<NI;i++) s+=w[k++]*I[i]; H[h]=Math.tanh(s); }
    const L=World.L, no=World.NOISE, t=this.tick; let m=-1e9, bits=hash(this.seed,60,p.id,t);
    for(let o=0;o<NA;o++){ if(o===4) bits=hash(this.seed,61,p.id,t); let s=w[k++]+World.PRIOR[o]; for(let h=0;h<NH;h++) s+=w[k++]*H[h]; no[o]=1.04*((bits&255)/255-.5); bits>>>=8; s+=no[o]; if(p.bias) s+=p.bias[o]; L[o]=s; }
    if(p.job>=0) L[0]+=p.onShift?.5:-4; // rotas and closed shops: most work happens on working days
    if(p.age<16) { L[0]=-9; L[7]-=2; } if(p.age<5) L[1]=-9; if(p.age>=16&&p.job<0&&p.age>=this.R.pensionAge) L[0]-=2;
    for(let o=0;o<NA;o++) if(L[o]>m) m=L[o]; let z=0; for(let o=0;o<NA;o++) z+=(p.a[o]=exp(L[o]-m)); for(let o=0;o<NA;o++) p.a[o]/=z;
    if(p.school&&p.a[1]<.53){ const q=.47/(1-p.a[1]); for(let o=0;o<NA;o++) p.a[o]*=q; p.a[1]=.53; } // school is compulsory
    if(this.R.learning&&p.age>=5){ // remember what was tried lately, and in what situation, fading over a week
      const e=p.trace||(p.trace=new Float32Array(NA*(NH+1))); let j=0; for(let o=0;o<NA;o++){ const n=no[o]; e[j]=e[j]*.857+n; j++; for(let h=0;h<NH;h++){ e[j]=e[j]*.857+n*H[h]; j++; } } }
  }
  learn(p,adv){ // nudge the network towards whatever made life better than expected
    const r=.0019*this.R.learning*clamp(adv,-1.5,1.5); if(!r||!p.trace)return; const e=p.trace,w=p.w,k=NH*(NI+1);
    for(let j=0;j<e.length;j++) w[k+j]+=r*e[j]; }

  weekStart(){ // prices, conditions and the state's needs for the week ahead
    const R=this.R,A=this.alive,w=this.week,dt=1/YEAR,g=this.g/9.82,all=this.all;
    this.auto=R.automation/100*Math.min(1,(w-this.t0)/104); this.hoursLeft=Math.sqrt(1-this.auto); // machines cut both the number of jobs and the hours in each
    this.tech*=1+R.techGrowth/100*dt; const n=A.length;
    // prices. Food: mix of mainland price and the island's own store
    const lab=R.labFood/100, pop=n/this.N0*(1-lab), fed=lab?this.worldFood*(1-lab)+Math.max(this.worldFood,1.1)*lab:this.worldFood; this.stock=Math.max(0,this.stock-pop*Math.max(R.hunger,1e-6)*dt/1.0);
    const worldP=clamp(Math.pow(Math.max(.02,fed),-1.5),.4,40), ownP=clamp(Math.pow(Math.max(.02,this.stock/ .55),-.8),.35,40);
    const fp=R.trade*Math.min(worldP,40)+(1-R.trade)*(lab?ownP*(1-lab)+lab*Math.min(ownP,.9):ownP); this.foodPrice+=(fp-(this.foodPrice||1))*.12; if(!this.foodPrice)this.foodPrice=1;
    this.foodAvail=clamp(R.trade*2*Math.min(1,fed*1.6)+Math.min(1,this.stock*12)+lab,0,1);
    this.rent+=(140*Math.pow(clamp(n/this.homes,.2,3),1.5)*this.tech-this.rent)*.03; this.homes+=(Math.max(n,this.homes*.99)-this.homes)*.012;
    const cold=clamp((15.5-this.air)/10,0,4), heat=22*cold, hot=clamp((this.air-this.hotAt)/8,0,6);
    // time: a day always has 24 hours; the need for sleep and a strange day length eat into it
    const lag=clamp(Math.abs(R.dayHours-24)/24,0,1.5); this.C={g,cold,hot,heat,lag,awake:Math.max(6,168-R.sleep*7-20-5*lag)/7};
  }
  dayPeople(){ // every person: sense, decide, act, meet, feel, learn
    const R=this.R,A=this.alive,n=A.length,t=this.tick,d=this.dow,{g,cold,hot,lag,awake}=this.C,tal=this.tal,all=this.all,light=this.dayFrac,weekend=d>4;
    let inf=0,moodS=0; for(const p of A) if(p.ill>0)inf++; const press=inf/n;
    // --- decide: what each person does with today ---
    for(let i=0;i<n;i++){ const p=A[i],x=p.hrs; if(p.jail>0)p.jail--;
      p.school=!weekend&&p.age>=5&&p.age<18; // care, farms, shops and ferries run on rotas; everyone else keeps Monday to Friday
      if(p.job>=0){ if(p.job===1||p.job===4) p.onShift=!weekend; else { const o=(d+p.id%7)%7; p.onShift=o!==0&&o!==1; } if(p.jail)p.onShift=false; } else p.onShift=false;
      this.think(p); p.h=awake*(p.ill?.55:1)*(1-.3*p.hunger);
      if(p.job>=0&&(this.hoursLeft<1||R.workCap<80)){ // less work to go round: the freed hours go to everything else
        const was=p.a[0], now=Math.min(was*this.hoursLeft,R.workCap/5/p.h); if(now<was&&was<1){ const q=(1-now)/(1-was); for(let o=1;o<NA;o++) p.a[o]*=q; p.a[0]=now; } }
      const wk=p.job>=0&&!p.jail&&p.age>=16?Math.min(p.a[0]*p.h,15):0; p.paid+=wk;
      for(let o=0;o<NA;o++) x[o]=x[o]*(6/7)+p.a[o]*p.h; // hours over about the last week
      p.visit=0; if(p.ill) p.now=-1; else if(wk>2.5) p.now=0; else if(p.school) p.now=1; else {
        let q=this.u(62,p.id,t)*(p.a[2]+p.a[5]+p.a[6]+.55*(p.a[3]+p.a[4])); p.now=(q-=p.a[2])<0?2:(q-=p.a[5])<0?5:(q-=p.a[6])<0?6:-1; }
      if((p.now===2||p.now===6)&&p.pals.length){ // choose whom to see: someone close, if they are about
        let best=0,bs=-1; for(let c=0;c<3;c++){ const k=p.pals[hash(this.seed,64+c,p.id,t)%p.pals.length],q=all.get(k); if(!q||!q.alive)continue; const v=(p.ties.get(k)||0)+.5*this.u(67+c,p.id,t)+(p.now===6?q.lonely+.5*q.wear:0)-(q.onShift?.4:0)-(q.ill?.5:0); if(v>bs){bs=v;best=k;} }
        if(best){ p.visit=best; this.tie(p,all.get(best),.012); } } }
    // --- what the day brings ---
    for(let i=0;i<n;i++){ const p=A[i],x=p.hrs,age=p.age, wk=p.job>=0?x[0]:0, stu=x[1],soc=x[2],fam=x[3],rst=x[4],ex=x[5],hlp=x[6],st=x[7];
      if(p.ties.size<14&&this.u(57,p.id,t)<clamp(soc*.006+wk*.0009+hlp*.004+(age<18?.05:0),0,.5)/7){ let q=null; for(let c=0;c<4;c++){ const z=A[hash(this.seed,58+c*100,p.id,t)%n]; if(z!==p&&Math.abs(z.age-age)<8+age*.18&&(z.home===p.home||c>1)){q=z;break;} } if(q){ let d=0; for(let j=0;j<5;j++)d+=Math.abs(p.g[j]-q.g[j]); if(this.u(59,p.id,t)<1.35-d*.13) this.tie(p,q,.22); } }
      const contact=(R.companions?.25*R.companions:0)+soc*1.0+fam*(p.partner||age<18||p.young?.8:.3)+hlp*.5+wk*.22+(age<18?9:0)+(age>=5&&age<18?8:0);
      const need=.35*R.socialNeed*(1+.15*p.g[2]), company=1-exp(-contact*(.35+p.bond*.25)/22); p.lonely+=(clamp((1-company)*1.25,0,1)-p.lonely)*.018;
      const load=wk+stu*.8+hlp*.55+ex*.45*g+(p.young||0)*3+fam*.1, fat=clamp(.012*(load-26)-.013*(rst-16)+.14*lag*2+(g-1)*.16+(p.ill?.35:0)+.03*Math.max(0,R.sleep-8),0,1); p.fatigue+=(fat-p.fatigue)*.05;
      let pain=p.wear*.9; if(p.ill>0){ p.ill--; pain+=.8; } else { p.immune*=.9982; const beta=(1.28*R.virus*(.72+.5*cold)*press*(contact/28)*(1-p.immune)+.00035*R.virus*(R.moving>0||R.trade>0?1:0))/7; if(this.u(61,p.id,t)<beta){ p.ill=6+(this.u(63,p.id,t)*7|0); p.immune=1; tal.ill++; } }
      if(age>=12&&!p.jail&&this.u(163,p.id,t)<(st*.6+.011+(p.money<400?.012:0)+.1*p.hunger)*.026/7*exp(.6*(1-R.policing))*(age<30?1.5:.7)*exp(-.35*p.g[3])){ const v=A[hash(this.seed,164,p.id,t)%n]; if(v!==p&&v.age>16&&v.money>300){ const q=Math.min(v.money*.1,350); v.money-=q;p.money+=q; tal.crime++; p.guilt=(p.guilt||0)+1; v.shock=(v.shock||0)+1; if(this.u(65,p.id,t)<.22*R.policing){ p.jail=42; p.money*=.6; p.shame=1.5; this.remember(p,'Was caught stealing'); this.event('crime',`${this.name(p)} was caught stealing from ${this.name(v)}`,[p.id,v.id]); } else this.remember(p,`Stole from ${v.first} and got away with it`); this.remember(v,'Was robbed'); } }
      // how life feels today: this is the only thing a mind ever learns from
      const cons=.93*R.desire*Math.log(1+3*Math.max(0,age<16?1:p.cons||0)), others=this.meanMood-6;
      const meaning=.42*Math.log(1+(hlp*(.22+.09*p.g[3])*Math.max(.05,R.kindness)+stu*.35*(1+.4*p.g[0])*(age<25?1.5:.5)+wk*.10*(1+.3*p.g[1]))/3);
      const famJ=.38*Math.log(1+fam*(.5*!!p.partner+.6*Math.min(2,p.young||0)+(age<16?.8:0)+.12*Math.min(3,p.kids.length))/2.5);
      const rec=.62*Math.log(1+rst/8)+.13*Math.log(1+ex/1.2)*(1-p.wear)+.2*Math.log(1+soc/4);
      const f=3.9+cons+meaning+famJ+rec-2.3*need*2*p.lonely-2.2*p.fatigue-1.5*pain-3.5*p.hunger-1.1*Math.min(2,p.coldHome||0)-.25*hot+.7*(light-.5)-.22*p.g[4]
        -(p.guilt||0)*1.2*R.kindness*exp(.4*p.g[3])-(p.shame||0)*1.6-(p.shock||0)*1.2-(p.grief||0)*1.6+.25*R.kindness*p.kinMood+.1*R.kindness*others;
      if(p.guilt)p.guilt*=.87; if(p.shock)p.shock*=.87; if(p.shame)p.shame*=.985; if(p.grief)p.grief*=.995;
      p.felt=clamp(f,0,10); const adv=p.felt-p.b; p.b+=adv*.018; if(age>=5) this.learn(p,adv); p.mood+=(p.felt-p.mood)*.031; moodS+=p.mood; if(this.train) this.train(p,p.felt); }
    this.meanMood=moodS/n;
  }
  weekEnd(){ // payday, spending, hiring, and the slow changes in bodies and friendships
    const R=this.R,A=this.alive,n=A.length,w=this.week,dt=1/YEAR,tal=this.tal,all=this.all,{g,cold,hot,heat}=this.C,light=this.dayFrac;
    const demand=[0,0,0,0,0], supply=[0,0,0,0,0]; let taxes=0,vol=0,inc=0;
    // state spending creates care, teaching and public jobs
    let kidsN=0,oldN=0,sickN=0; for(const p of A){ if(p.age<18)kidsN++; if(p.age>=R.pensionAge)oldN++; if(p.ill){sickN++;} }
    const taxPow=clamp(R.tax/33,0,1.6);
    // --- work, pay, spending ---
    for(let i=0;i<n;i++){ const p=A[i]; if(p.age<16)continue; const s=p.job,wh=Math.min(p.paid,80); p.paid=0; p.wh=0; let y=0;
      if(s>=0&&!p.jail){ p.wh=wh; const eff=p.skill*exp(p.talent-.1)*(1-.25*p.fatigue)*(1-.12*(Math.max(g,1)-1)); p.wage=this.sec[s].pay*eff*this.tech; const gross=p.wage*wh*(this.sec[s].fill||1); supply[s]+=wh*eff; vol+=wh; y=gross; taxes+=gross*R.tax/100; y-=gross*R.tax/100; }
      const pw=clamp(taxPow,0,1.5)*this.tech; if(p.age>=R.pensionAge) y+=265*pw; else if(s<0) y+=(p.age<20?40:95)*pw;
      if(p.young) y+=26*p.young*pw; p.income=y; inc+=y; }
    if((R.share&&this.auto)||R.ubi){ let ad=0; for(const p of A) if(p.age>=16) ad++; inc=0; const div=R.share/100*(this.machine||0)/Math.max(1,ad); let tot=0; for(const p of A) if(p.age>=16) tot+=(p.income+=div); const cost=R.ubi*this.tech*ad, levy=cost/Math.max(1e-9,tot+cost);
      for(const p of A) if(p.age>=16){ p.income=(p.income+R.ubi*this.tech)*(1-levy); inc+=p.income; } }
    this.avgInc+=(inc/n-this.avgInc)*.05;
    for(let i=0;i<n;i++){ const p=A[i]; if(p.age<16&&p.mum)continue; // children eat from their parents' purse
      const q=p.partner?all.get(p.partner):null, y=q&&q.age>=16?(p.income+q.income)/2:p.income; const mouths=1+.45*(p.young||0)*(q?.5:1);
      const food=48*this.foodPrice*R.hunger*(.7+.3*Math.max(.3,g))*mouths*(1+.05*cold), base=food+(this.rent*(q?.6:1)*(p.age>60?.45:1)+heat)*(.8+.2*mouths);
      if(p.money+y<base&&R.kindness>0){ let gap=base-p.money-y; // family and friends step in, then neighbours
        for(const [k,v] of p.ties){ if(gap<=0)break; const z=all.get(k); if(v>.3&&z.alive&&z.age>=18&&z.money>1500){ const q=Math.min(gap,(z.money-1200)*.03*v*R.kindness,z.money-1200); if(q>0){z.money-=q;p.money+=q;gap-=q;} } }
        for(let c=0;c<3&&gap>0;c++){ const z=A[hash(this.seed,66+c*100,p.id,w)%n]; if(z!==p&&z.alive&&z.money>8000){ const q=Math.min(gap,z.money*.004*R.kindness); z.money-=q;p.money+=q;gap-=q; } } }
      const can=Math.max(0,p.money+y), want=base+Math.max(0,(y-base))*.9+Math.max(0,p.money-4000)*.0012, sp=Math.min(can,Math.max(base,want)); p.money=can-sp;
      const got=base>0?clamp(sp/base,0,1):1, ate=Math.min(got<1?Math.sqrt(got):1,this.foodAvail); p.hunger+=(((R.hunger>0?1-ate:0))-p.hunger)*.25; p.coldHome=cold*(1-got);
      p.food=food; p.extra=Math.max(0,sp-base)/this.tech/mouths; p.cons=p.extra/170;
      const x=Math.max(0,sp-base); demand[0]+=food*.16*(1.0+.6*(1-R.trade)); demand[1]+=.16*x+(this.rent+heat)*.22; demand[3]+=.42*x+food*.14; demand[2]+=.05*x; tal.foodSpend+=Math.min(food,sp); tal.spend+=sp; }
    this.balance=(this.balance||0)+taxes;
    const pw=taxPow*this.tech; demand[2]+=(oldN*175+n*52+sickN*90)*pw; demand[4]+=(kidsN*215+n*92)*pw;
    const tourists=R.trade*clamp((this.air-2)/13,0,1.25)*(hot>1?.5:1)*(1+.6*(light-.5)*2); demand[3]+=n*44*tourists*this.tech; demand[1]+=n*52*R.trade*this.tech*(this.exportLuck=1+.12*this.n(4,w>>4,0));
    // --- labour market: firms hire when orders exceed hands, and let people go when they do not ---
    this.machine=this.auto?this.auto*demand.reduce((x,y)=>x+y,0)/1.34:0; // what the machines' work is worth
    const count=[0,0,0,0,0]; for(const p of A) if(p.job>=0) count[p.job]++;
    for(let s=0;s<5;s++){ const S=this.sec[s],price=S.pay*this.tech*1.34, need=demand[s]/price*(1-this.auto); S.need+=(need-S.need)*.06; S.sup=(S.sup===undefined?supply[s]:S.sup+(supply[s]-S.sup)*.15); S.n=count[s];
      const gap=clamp((S.need-S.sup)/Math.max(S.need,20),-1,1); S.gap=gap; S.pay=clamp(S.pay*(1+.004*gap+.002*(18-S.pay)/18),6,60); S.fill=1; }
    this.farmHands=clamp(this.sec[0].sup/Math.max(1,this.sec[0].need),0,1.2)*1;
    for(let i=0;i<n;i++){ const p=A[i]; if(p.age<16)continue;
      if(p.job<0){ const seek=p.hrs[0]/84*(p.jail?0:1), stud=p.age<22&&p.hrs[1]>25?.35:1; if(seek>.06){ let bs=-1,bg=.0; for(let s=0;s<5;s++){ const q=this.sec[s].gap+.1*this.u(50+s,p.id,w>>3)-.05+(this.sec[s].pay-18)*.01; if(q>bg&&this.sec[s].gap>-.02){bg=q;bs=s;} }
          if(bs>=0&&this.u(55,p.id,w)<clamp(seek*.2*stud*(1-clamp((p.wear-.15)*2,0,.8))*(p.age>55?.35:1)*(p.age>=R.pensionAge?.12:1)*(.5+4*bg),0,.8)){ this.hire(p,bs); this.sec[bs].gap-=30/Math.max(20,this.sec[bs].need); this.remember(p,`Started work as a ${p.title}`); } } }
      else { const S=this.sec[p.job]; const quit=p.age>=R.pensionAge?.012+.02*(1-Math.min(1,p.hrs[0]/13)):(p.hrs[0]<8?.03:.0072)+.05*Math.max(0,p.wear-.10)+(p.young&&p.kids.length&&p.fem?.0015:0)+(p.age>55?.0022*clamp(p.money/60000,0,2):0); const cut=S.gap<-.1?(-S.gap-.1)*.06:0;
        const r=this.u(56,p.id,w); if(r<cut){ p.job=-1; p.idleSince=w; this.remember(p,`Lost the job as a ${p.title}`); tal.fired++; } else if(r<cut+quit){ p.job=-1; p.idleSince=w; this.remember(p,p.age>=R.pensionAge?`Retired from work as a ${p.title}`:`Left the job as a ${p.title}`); } } }
    // --- friendships, skill and wear ---
    const decay=R.memory>0?exp(-.02/R.memory):0;
    for(let i=0;i<n;i++){ const p=A[i],x=p.hrs,age=p.age,wk=p.wh||0,stu=x[1],soc=x[2],fam=x[3],ex=x[5];
      let tieSum=0,fr=0,kin=0,kn=0; p.pals.length=0; for(const [k,v] of p.ties){ const q=all.get(k); let s=v*decay; if(!q||!q.alive||s<.05){ p.ties.delete(k); continue; } const near=k===p.partner||p.mum===k||p.dad===k||q.mum===p.id||q.dad===p.id; s+=(near?fam*.0022:soc*.0007*(1+.15*p.g[2]))*(1-s); if(s>1)s=1; p.ties.set(k,s); tieSum+=s; if(!near&&s>.3)fr++; if(k!==p.partner&&s>.2&&(q.x!==p.x||q.y!==p.y)) p.pals.push(k); if(s>.4){ kin+=(q.mood-6)*s; kn+=s; } }
      p.friends=fr; p.bond=Math.min(tieSum,4); p.kinMood=kn?kin/kn:0;
      if(age<40||stu>3) p.skill=clamp(p.skill+(stu*.00016*(1+.15*p.g[0])*(age<25?1:.45)-(age>60?.00012:0)+wk*.0000035),.2,2.6);
      if(p.young) for(const c of p.kids){ const k=all.get(c); if(k&&k.alive&&k.age<18) k.skill+=fam*.000012; }
      const care=clamp(R.medicine*(.6+.4*Math.min(1.1,(this.sec[2].sup===undefined?1:this.sec[2].sup/Math.max(1,this.sec[2].need)))),0,3); p.wear=clamp(p.wear+dt*(R.ageing*exp((age-62)*.045)*.0065+.03*p.hunger+(g-1)*(g>1?.02:.008)*(g>1?1:-1)*.5+.004*Math.max(0,p.fatigue-.6)+.004*p.lonely*0)-dt*Math.min(.02,ex*.0010)*(p.wear>0?1:0)-dt*.004*care*p.wear,0,1);
      if(age>=16){ tal.adult++; tal.lonely+=p.lonely>.32?1:0; for(let o=0;o<NA;o++) tal.act[o]+=x[o]; } if(wk>0){tal.workH+=wk;tal.workN++;} }
    tal.weeks++; tal.temp+=this.air; tal.rain+=this.rainMm; tal.mood+=this.meanMood; tal.inc+=this.avgInc/this.tech; tal.fp+=this.foodPrice; if(this.tide>tal.tide)tal.tide=this.tide; if(this.air>tal.hot)tal.hot=this.air; if(this.air<tal.cold)tal.cold=this.air;
    let wa=0,em=0; for(const p of A) if(p.age>=16&&p.age<65){ wa++; if(p.job>=0)em++; } tal.emp+=wa?em/wa:0; tal.sick+=sickN;
  }

  /* ----- births, deaths, love, moving ----- */
  lives(){ // runs every day
    const R=this.R,w=this.tick,dt=1/YEAR/7,all=this.all,tal=this.tal,{g,cold,hot}=this.C; const A=this.alive, dead=[], born=[];
    const care=clamp(R.medicine*(.55+.45*Math.min(1.1,(this.sec[2].sup===undefined?1:this.sec[2].sup/Math.max(1,this.sec[2].need)))),0,3), med=Math.pow(2.6,1-care), infectMed=Math.pow(6,Math.max(0,1-R.medicine));
    for(let i=0;i<A.length;i++){ const p=A[i]; p.age+=dt; const age=p.age;
      // mortality: bodies fail exponentially faster with age (Gompertz), then life circumstances multiply it
      const bio=World.GOMP*exp(.098*Math.min(age,130)*R.ageing)*(R.ageing>0?1:.2)*(p.fem?.80:1.2);
      let h=(bio*exp(1.5*(p.wear-.12)+.5*(p.lonely-.3)+.08*cold)+.00018*g*g+(age<1?.0032*med*infectMed:0)+(age<5?.0002*infectMed*med:0))*med;
      h+=p.ill?(.0006+bio*9)*infectMed*R.deadly:0; h+=1.6*Math.max(0,p.hunger-.35)**1.5+.25*Math.max(0,hot-.8)**2+(this.air<-25?.1*(-25-this.air)*.1:0)+(p.coldHome>1?.02*p.coldHome:0)+(g>1.6?(g-1.6)**2*.05:0);
      const b=Math.min(19,age/5|0); tal.haz[b]+=h*dt; tal.exp[b]+=dt;
      if(this.u(70,p.id,w)<1-exp(-h*dt)){ dead.push(p); p.alive=false; const why=p.hunger>.4?'hunger':hot>1.5?'heat':p.ill?'an infection':age>60?'old age':'an accident or illness'; p.died=this.year; p.why=why; tal.deaths++; tal.ageD+=age; if(why==='hunger')tal.starved++;
        this.event('death',`${this.name(p)} died of ${why} at ${age|0}`,[p.id]); this.remember(p,`Died of ${why}`);
        const heirs=[]; const q=p.partner&&all.get(p.partner); if(q&&q.alive){ heirs.push(q); q.partner=0; q.grief=2; this.remember(q,`Lost ${p.first}`); } for(const k of p.kids){ const c=all.get(k); if(c&&c.alive){ c.grief=(c.grief||0)+.8; this.remember(c,`Lost ${p.first}`); if(!heirs.length||heirs[0]!==q) heirs.push(c); } } for(const c of heirs) c.money+=p.money/heirs.length; continue; }
      if(age<17){ if(age>=16&&!p.adult) p.adult=1; continue; }
      if(age>=18.5&&p.adult===1){ p.adult=2; let r=this.u(71,p.id,1)*(this.P.id==='wight'?78:this.popK*.62),t=0; if(this.u(71,p.id,2)<.6){ const v=this.P.towns; while(t<v.length-1&&r>v[t][3]){r-=v[t][3];t++;} this.settle(p,t);} }
      let yk=0,yng=99; for(const k of p.kids){ const c=all.get(k); if(c&&c.alive&&c.age<18){yk++; if(c.age<yng)yng=c.age;} } p.young=yk;
      // love
      if(!p.partner){ const out=p.hrs[2]+.5*p.hrs[6]+.25*p.hrs[0]; if(age>18&&this.u(72,p.id,w)<clamp(out*.0000257*(p.grief>.3?.2:1)*(age>65?.3:1),0,.3)){ for(let c=0;c<10;c++){ const q=A[hash(this.seed,730+c,p.id,w)%A.length]; if(q.alive&&!q.partner&&q.age>18&&Math.abs(q.age-age)<3+age*.16&&this.match(p,q)){ let d=0; for(let j=0;j<5;j++)d+=Math.abs(p.g[j]-q.g[j]); if(this.u(74,p.id,q.id)<1.25-.12*d){ this.wed(p,q); } break; } } } }
      else { const q=all.get(p.partner); if(!q||!q.alive){p.partner=0;continue;} if(p.id<q.id){ const bond=p.ties.get(q.id)||0, strain=Math.max(0,6.2-(p.mood+q.mood)/2); if(this.u(75,p.id,w)<dt*(.026+.16*Math.max(0,.75-bond)+.022*strain)*(age>60?.35:1)*(p.stay===1||q.stay===1?.2:1)*(p.stay===-1||q.stay===-1?25:1)){ p.partner=q.partner=0; p.ties.set(q.id,.3);q.ties.set(p.id,.3); this.settle(q,q.home); this.event('love',`${this.name(p)} and ${this.name(q)} separated`,[p.id,q.id]); this.remember(p,`Separated from ${q.first}`); this.remember(q,`Separated from ${p.first}`); tal.split++; } } 
      // children: the couple weighs love, money, tiredness and what they already have
        if(p.fem&&!q.fem&&age<50&&yng>.95){ const purse=(p.money+q.money)/2, wish=-3.3+.40*(p.g[3]+q.g[3])*.5-1.15*yk+(p.kids.length===0?.35:0)+.30*(p.mood-6)+.32*clamp(Math.log((purse+300)/9000),-2.5,2)+1.5*(age>29?1:0)*(p.kids.length<2?1:0)-1.4*(age<25?1:0)-1.6*(p.job<0&&q.job<0?1:0)-3*(p.hunger+q.hunger)-1.2*(p.fatigue-.3)+(p.baby||0)+(q.baby||0);
          const fec=age<31?1:age<48?Math.max(0,1-((age-31)/16)**1.35):0, pr=clamp(sig(wish)*fec*1.75*R.fertility,0,40)*dt; const bb=(age/5|0); tal.con[bb]=(tal.con[bb]||0)+pr;
          if(this.u(76,p.id,w)<pr) born.push([p,q]); } }
      if(p.fem&&age<50){ const bb=(age/5|0); tal.fem[bb]=(tal.fem[bb]||0)+dt; }
      // leaving
      if(R.moving&&!yk){ const urge=(age<27?.24:age<67?.055:.018)*exp(-.45*(p.mood-6.3))*(p.job<0&&age<62?1.6:1)*(p.move===1?30:p.move===-1?0:1)*R.moving*(p.partner?.45:1); if(this.u(77,p.id,w)<urge*dt){ this.leave(p); const q=p.partner&&all.get(p.partner); if(q&&q.alive){ this.leave(q);} } }
    }
    for(const [m,f] of born){ if(!m.alive||A.length>1100)continue; const k=(m.births=(m.births||0)+1); const id=1000000+(hash(m.id,k,11,11)%2000000000>>>0); const c=this.person(id,this.u(78,id,0)<.488?0:1,0,m,f); c.home=m.home;c.x=m.x;c.y=m.y;c.skill=.2; c.immune=.4; m.kids.push(id); f.kids.push(id); this.tie(m,c,.95); this.tie(f,c,.85); A.push(c); tal.births++; this.event('birth',`${c.first} ${c.last} was born to ${m.first} and ${f.first}`,[id,m.id,f.id]); this.remember(m,`Had ${c.first}`); this.remember(f,`Had ${c.first}`); }
    // arrivals from the mainland, drawn by how good life here looks
    const pull=R.moving*exp(.55*(this.meanMood-6.2))*World.ARRIVE*this.N0*(this.T<-25||this.T>25?.05:1)*clamp(this.homes*1.12/Math.max(1,A.length),.2,1.4); let k=0;
    if(this.meanMood>3) for(let i=0;i<3;i++) if(this.u(79+i,w,0)<pull*dt/3){ const r=this.u(85,w,i),age=r<.62?22+24*this.u(86,w,i):r<.8?46+16*this.u(86,w,i):56+18*this.u(86,w,i); const a=this.arrive(200000+w*8+i*2,this.u(87,w,i)<.51?0:1,age); if(this.u(88,w,i)<.38){ const b=this.arrive(200000+w*8+i*2+1,1-a.sex,age+4*(this.u(89,w,i)-.4)); b.gay=a.gay=false; this.wed(a,b,true); } k++; }
    if(dead.length||this.gone){ this.alive=A.filter(p=>p.alive); this.gone=0; }
    if(!this.alive.length&&!this.extinct){ this.extinct=this.year; this.event('death','The last person on the island is gone'); }
  }
  leave(p){ p.alive=false; p.left=this.year; this.gone=1; this.tal.out++; this.remember(p,'Moved to the mainland'); this.event('move',`${this.name(p)} moved to the mainland`,[p.id]); }
  arrive(id,sex,age){ const p=this.person(id,sex,age); const v=this.P.towns; let r=this.u(90,id,0)*(this.P.id==='wight'?124:this.popK),t=0; while(t<v.length-1&&r>v[t][3]){r-=v[t][3];t++;} this.settle(p,t); p.skill=clamp(1+.22*this.n(91,id,0)+.08*p.g[0],.4,2.2); p.money=clamp(exp(this.n(92,id,0)*.8)*450*Math.max(1,age-20),500,4e5); p.immune=this.u(93,id,0); p.wear=.11*exp((age-62)*.045); p.adult=2; this.alive.push(p); this.tal.in++; this.remember(p,'Moved to the island'); this.event('move',`${this.name(p)} moved to the island`,[id]); return p; }

  /* ----- weekly clock and yearly record ----- */
  resetTally(){ this.tal={weeks:0,temp:0,rain:0,mood:0,inc:0,fp:0,tide:0,hot:-99,cold:99,emp:0,births:0,deaths:0,ageD:0,starved:0,in:0,out:0,split:0,crime:0,ill:0,sick:0,fired:0,floods:0,adult:0,lonely:0,workH:0,workN:0,foodSpend:0,spend:1e-9,act:new Float64Array(NA),haz:new Float64Array(20),exp:new Float64Array(20),con:new Float64Array(12),fem:new Float64Array(12),yield:[]}; }
  step(){ do this.stepDay(); while(this.dow!==0); }
  stepDay(){
    if(this.dow===0){ const was=this.air===undefined?this.land:this.air; this.stepSky(); this.stepClimate(); this.stepLand(); this.airWas=was; if(this.alive.length) this.weekStart(); }
    this.airToday=this.airWas+(this.air-this.airWas)*(this.dow+1)/7;
    if(this.alive.length) this.dayPeople();
    if(this.alive.length) this.lives();
    if(this.dow===6){ if(this.alive.length) this.weekEnd(); else { this.tal.weeks++; this.tal.temp+=this.air; this.tal.rain+=this.rainMm; } }
    if(++this.dow===7){ this.dow=0; this.week++; const k=this.week-this.t0; if((k/YEAR|0)!==((k-1)/YEAR|0)) this.closeYear(); } }
  gini(){ const x=this.alive.filter(p=>p.age>=16).map(p=>{const q=p.partner&&this.all.get(p.partner);return q?(p.income+q.income)/2:p.income}).sort((a,b)=>a-b); let s=0,c=0; x.forEach((v,i)=>{s+=v;c+=v*(i+1);}); return s>0?2*c/(x.length*s)-(x.length+1)/x.length:0; }
  closeYear(){ const t=this.tal,k=t.weeks||1; if(k<20&&this.years.length===0){} let l=1,le=0; const B=this.bank||(this.bank={h:new Float64Array(20),e:new Float64Array(20),c:new Float64Array(12),f:new Float64Array(12)});
    for(let b=0;b<20;b++){B.h[b]=B.h[b]*.7+t.haz[b];B.e[b]=B.e[b]*.7+t.exp[b];} for(let b=0;b<12;b++){B.c[b]=B.c[b]*.7+(t.con[b]||0);B.f[b]=B.f[b]*.7+(t.fem[b]||0);}
    let last=0; for(let b=0;b<20;b++){ const h=B.e[b]>.4?B.h[b]/B.e[b]:(b?last*1.63:0); last=h; if(b===19){le+=h>1e-4?Math.min(200,l/h):200*l;} else { const q=exp(-5*h); le+=h>1e-9?l*(1-q)/h:5*l; l*=q; } }
    let tfr=0; for(let b=3;b<10;b++) if(B.f[b]>0) tfr+=5*B.c[b]/B.f[b];
    const n=this.alive.length; this.years.push({year:Math.round(this.year)-1+0,pop:n,people:Math.round(n*this.scale),births:t.births,deaths:t.deaths,arrivals:t.in,leavers:t.out,lifeExp:le,tfr,mood:n?t.mood/k:0,income:n?t.inc/k:0,foodPrice:n?t.fp/k:0,foodShare:100*t.foodSpend/t.spend,workHours:t.workN?t.workH/t.workN:0,employment:100*t.emp/k,gini:n?this.gini():0,crime:n?1000*t.crime/n:0,illness:n?t.ill/n:0,lonely:t.adult?100*t.lonely/t.adult:0,starved:t.starved,temp:t.temp/k,hot:t.hot,cold:t.cold,rain:t.rain/k*YEAR,tide:t.tide,floods:t.floods,yield:t.yield.length?t.yield.reduce((a,b)=>a+b)/t.yield.length:0,harvestDay:this.harvestDay,co2:this.co2,globalT:15+this.T,yearLen:0,act:Array.from(t.act,x=>t.adult?x/t.adult:0)});
    this.resetTally(); if(this.onYear)this.onYear(this); }
  run(y,progress){ const a=this.week,e=a+Math.round(y*YEAR); while(this.week<e){ this.stepDay(); if(progress&&this.dow===0&&this.week%8===0) progress((this.week-a)/(e-a)); } return this; }

  /* Where someone is today, following what they decided this morning. */
  place(p){ const T=this.towns, at=(t,i)=>{ const q=6.2832*this.u(310,p.id,i),r=.3+.5*T[t].r*this.u(311,p.id,i),x=T[t].x+r*Math.cos(q),y=T[t].y+r*Math.sin(q); return this.use[(y|0)*this.W+(x|0)]?[x,y]:[p.x,p.y]; };
    if(p.now===1) return at(p.home,1);
    if(p.now===0){ let t=p.home; const r=this.u(312,p.id,p.since||0)*2; if(r>1.3) t=r>1.6?0:hash(p.id,p.since||0,5,5)%T.length; return at(t,2); }
    if(p.visit){ const q=this.all.get(p.visit); if(q) return [q.x,q.y]; }
    if(p.now===5){ const q=6.2832*this.u(330,p.id,this.tick),x=p.x+2.2*Math.cos(q),y=p.y+2.2*Math.sin(q); if(this.use[(y|0)*this.W+(x|0)]) return [x,y]; }
    return [p.x,p.y]; }

  /* A plain-language account of one person's situation, for an outside mind to think with. */
  describe(p){ const q=p.partner&&this.all.get(p.partner), top=[...p.ties].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,v])=>{const z=this.all.get(k);const rel=k===p.partner?'partner':k===p.mum||k===p.dad?'parent':p.kids.includes(k)?'child':'friend';return `${z.first} (${rel}, ${z.age|0})`});
    const acts=ACT.map((a,i)=>[a,Math.round(p.hrs[i])]).filter(a=>a[1]>=1).sort((a,b)=>b[1]-a[1]).map(a=>`${a[0]} ${a[1]}h`);
    return {id:p.id,name:this.name(p),age:p.age|0,sex:p.fem?'woman':'man',town:this.towns[p.home].name,job:p.age<16?'child':p.job>=0?p.title:p.age>=this.R.pensionAge?'retired':'not working',nature:TRAITS.map((t,i)=>p.g[i]>.6?'very '+t:p.g[i]<-.6?'not '+t:'').filter(Boolean),savings:Math.round(p.money),weeklyIncome:Math.round(p.income||0),partner:q?q.first:null,childrenAtHome:p.young||0,closest:top,mood:+p.mood.toFixed(1),tired:+p.fatigue.toFixed(2),lonely:+p.lonely.toFixed(2),health:+(1-p.wear).toFixed(2),hungry:+p.hunger.toFixed(2),ill:!!p.ill,week:acts,memories:p.mem.slice(-9).map(m=>`${Math.floor(m[0])}: ${m[1]}`),plan:p.plan||null}; }
  surroundings(){ const R=this.R; return {year:Math.floor(this.year),airTempC:+this.air.toFixed(1),rainThisWeekMm:Math.round(this.rainMm),daylightShareOfDay:+this.dayFrac.toFixed(2),hoursInADay:R.dayHours,weightComparedWithNormal:+(this.g/9.82).toFixed(2),highestTideThisWeekM:+this.tide.toFixed(1),moonInSky:R.moonMass>0,foodPriceComparedWith2024:+(this.foodPrice||1).toFixed(2),incomeTaxPercent:R.tax,pensionAge:R.pensionAge,sleepNeededHours:R.sleep,islandMood:+this.meanMood.toFixed(1)}; }
  /* An outside mind's decision. Shifts what this person tends to do for the coming year. */
  decide(id,d){ const p=this.all.get(id); if(!p||!p.alive)return false; const b=new Float32Array(NA); ACT.forEach((a,i)=>{ const v=d.week&&+d.week[a]; if(v) b[i]=clamp(v,-2,2)*.6; }); p.bias=b; p.baby=d.child==='yes'?2:d.child==='no'?-3:0; p.stay=d.partner==='stay'?1:d.partner==='leave'?-1:0; p.move=d.move==='leave'?1:d.move==='stay'?-1:0; if(d.plan){ p.plan=String(d.plan).slice(0,240); this.remember(p,'Decided: '+p.plan); } return true; }
}
World.I=new Float32Array(NI); World.H=new Float32Array(NH); World.L=new Float32Array(NA); World.NOISE=new Float32Array(NA);
World.PRIOR=[.4,-1.2,-.5,-.4,.2,-1.5,-1.8,-4.5];
/* Calibrated numbers: tuned once so that our universe matches measurements, never touched by a rule. */
World.GOMP=1.15e-5; World.SELF_SUFF=8; World.ARRIVE=.0128;
World.CLIM={absSea:.66,absLand:.56,D:3.0,K:22,Csea:4.0,Cland:1.4};

const METRICS=[['people','Population','',0],['mood','Life satisfaction','/10',2],['lifeExp','Life expectancy','years',1],['tfr','Children per woman','',2],['workHours','Working week','hours',1],['employment','In work, 16 to 64','%',0],['income','Weekly income, real terms','£',0],['gini','Income inequality (Gini)','',2],['foodShare','Spending that goes on food','%',0],['foodPrice','Food price','×',2],['lonely','Adults often lonely','%',0],['crime','Thefts per 1,000 people','',0],['illness','Infections per person','',2],['temp','Average temperature','°C',1],['rain','Rain in a year','mm',0],['tide','Biggest tide','m',1],['yield','Grain harvest','t/ha',1],['floods','Floods','',1]].map(m=>({id:m[0],label:m[1],unit:m[2],dp:m[3]}));

/* Is a difference the rule's doing or luck? Paired t-test at the 1% level across matching seeds. */
const T99=[0,63.66,9.925,5.841,4.604,4.032,3.707,3.499,3.355,3.250,3.169,3.106,3.055];
function compare(A,B){ const n=A.length,av=x=>x.reduce((p,q)=>p+q,0)/n,d=A.map((a,i)=>B[i]-a),m=av(d),sd=Math.sqrt(d.reduce((p,x)=>p+(x-m)**2,0)/Math.max(1,n-1)),se=sd/Math.sqrt(n),a=av(A),spread=Math.sqrt(A.reduce((p,x)=>p+(x-a)**2,0)/Math.max(1,n-1)),big=Math.abs(m)>.005*Math.abs(a)+1e-6;
  return {a,b:av(B),d:m,spread,verdict:!big&&se<.01*Math.abs(a)+1e-6?'no real change':Math.abs(m)>(T99[n-1]||2.8)*se&&big?'the rule did this':'could be luck'}; }
const api={WIGHT,World,compare,RULES,METRICS,TOWNS,SECTORS,ACT,TRAITS,defaults,YEAR,NW,NI,NH,NA,clamp};
root.Earth=api; if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(typeof self!=='undefined'?self:globalThis);
