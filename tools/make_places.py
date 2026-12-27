"""Builds site/places/*.json: real terrain (AWS Terrain Tiles), coastlines (Natural Earth, NYC boroughs) and local facts.
Needs land.json (ne_10m_land.geojson) and nyc.json (NYC boroughs) in the folder given as the first argument.
Climate numbers marked "real" are rounded published normals; tools/tune_places.js then fits the engine's constants to them."""
import io,json,base64,math,sys,urllib.request
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage
from concurrent.futures import ThreadPoolExecutor
SRC=sys.argv[1]; W,H=328,204
n=lambda s:s.split()
# real: mean, coldest month, warmest month (deg C), rain (mm/yr), biggest spring tide range (m). wet: [size of wet season, solar longitude of its peak]
P={
'malta':dict(name='Malta',the='Malta',region='Mediterranean',Z=11,c=(14.44,35.88),pop=480000,dens=4000,farm=.28,ages=[.155,.16,.255,.25,.10,.06,.02],real=[19.3,12.9,27.2,567,.2],wet=[.9,250],
 towns=[['Valletta',35.899,14.514,30],['Birkirkara',35.897,14.461,90],['Sliema',35.912,14.502,80],['Mosta',35.909,14.426,60],["St Paul's Bay",35.948,14.402,55],['Rabat',35.882,14.399,30],['Żabbar',35.876,14.535,45],['Marsaskala',35.862,14.567,35],['Żurrieq',35.831,14.474,30],['Mellieħa',35.957,14.362,25]],seas=[['Mediterranean Sea',35.99,14.62]],
 F=n('Maria Rita Carmen Doris Josephine Claire Maya Martina Emma Julia Rebecca Marija Giulia Nicole Rachel'),M=n('Joseph Mario Carmel Paul Luca Matthew Karl Anthony Jake Kurt Liam Zak Andrew Noel Ġorġ'),S=n('Borg Camilleri Vella Farrugia Zammit Galea Micallef Grech Attard Spiteri Azzopardi Mifsud Caruana Muscat Pace')),
'singapore':dict(name='Singapore',the='Singapore',region='Southeast Asia, on the equator',Z=11,c=(103.8,1.36),pop=6040000,dens=16000,farm=.01,ages=[.15,.16,.265,.285,.095,.035,.01],real=[27.8,26.8,28.6,2113,2.7],wet=[.3,265],
 towns=[['Downtown',1.285,103.852,400],['Bedok',1.324,103.930,560],['Tampines',1.353,103.945,540],['Jurong',1.34,103.72,720],['Woodlands',1.437,103.786,500],['Yishun',1.429,103.835,440],['Ang Mo Kio',1.369,103.846,500],['Punggol',1.399,103.907,580],['Queenstown',1.294,103.806,500],['Choa Chu Kang',1.385,103.744,560],['Toa Payoh',1.334,103.856,500]],seas=[['Singapore Strait',1.215,103.87],['Johor Strait',1.47,103.71]],
 F=n('Mei Hui Siti Priya Xin Jia Nurul Kavitha Li Wei-Ling Aisha Shu Anita Min Farah'),M=n('Wei Ahmad Raj Jun Kai Hafiz Arjun Ming Daniel Ismail Boon Suresh Zhi Marcus Rizal'),S=n('Tan Lim Lee Ng Ong Wong Goh Chua Chan Koh Teo Kumar Rahman Singh Ibrahim')),
'bahrain':dict(name='Bahrain',the='Bahrain',region='Persian Gulf desert',Z=11,c=(50.55,26.1),pop=1500000,dens=8000,farm=.04,ages=[.215,.225,.35,.175,.025,.008,.002],real=[27.0,17.6,34.3,85,2.0],wet=[1,300],
 towns=[['Manama',26.223,50.582,400],['Muharraq',26.205,50.615,100],['Riffa',26.13,50.555,260],['Hamad Town',26.115,50.506,170],['Isa Town',26.173,50.548,120],["A'ali",26.155,50.527,110],['Sitra',26.155,50.615,90],['Budaiya',26.21,50.453,60],['Zallaq',26.045,50.49,20],['Awali',26.085,50.545,15]],seas=[['Persian Gulf',26.02,50.80],['Gulf of Bahrain',25.92,50.24]],
 F=n('Fatima Maryam Noora Aisha Zainab Layla Hessa Priya Sara Amal Reem Dana Mona Anjali Huda'),M=n('Ahmed Ali Mohammed Hassan Khalid Yusuf Hamad Raj Salman Omar Isa Faisal Imran Jaffar Arun'),S=n('Al-Khalifa Hassan Ali Kumar Al-Doseri Janahi Fakhro Khan Mahmood Yousif Thomas Al-Zayani Ebrahim Nair Kanoo')),
'barbados':dict(name='Barbados',the='Barbados',region='Caribbean',Z=11,c=(-59.55,13.17),pop=282000,dens=1500,farm=.27,ages=[.21,.15,.19,.28,.10,.05,.02],real=[27.0,25.9,27.9,1465,1.0],wet=[.6,190],
 towns=[['Bridgetown',13.106,-59.613,90],['Speightstown',13.25,-59.643,15],['Oistins',13.065,-59.535,35],['Holetown',13.186,-59.638,15],['Bathsheba',13.21,-59.52,8],['Six Cross Roads',13.115,-59.475,20],['Warrens',13.147,-59.612,40],['The Crane',13.105,-59.445,8],['Welchman Hall',13.19,-59.57,12]],seas=[['Caribbean Sea',13.10,-59.80],['Atlantic Ocean',13.27,-59.42]],
 F=n('Shanice Keisha Marva Alicia Rihanna Joy Sandra Tanya Zoe Cheryl Kim Faith Nia Donna Gail'),M=n('Garfield Shai Kemar Wesley Joel Desmond Carlos Jofra Trevor Andre Dwayne Clyde Rashid Malik Sherwin'),S=n('Clarke Brathwaite Greenidge Worrell Holder Alleyne Gittens Walcott Best Haynes Griffith Marshall Blackman Springer Weekes')),
'manhattan':dict(name='Manhattan',the='Manhattan',region='New York City',Z=12,c=(-73.97,40.78),pop=1620000,dens=42000,farm=0,ages=[.14,.215,.245,.225,.10,.052,.023],real=[13.1,.9,25.3,1258,1.8],wet=[0,0],
 towns=[['Lower Manhattan',40.71,-74.008,120],['East Village',40.727,-73.985,170],['Chelsea',40.746,-74.0,150],['Midtown',40.755,-73.982,170],['Upper East Side',40.774,-73.96,220],['Upper West Side',40.787,-73.975,215],['East Harlem',40.796,-73.94,125],['Harlem',40.812,-73.948,200],['Washington Heights',40.842,-73.94,170],['Inwood',40.867,-73.922,45]],seas=[['Hudson River',40.80,-74.03],['East River',40.735,-73.955]],
 F=n('Sofia Maya Grace Ruth Jasmine Elena Naomi Chloe Rosa Hannah Aaliyah Mei Carmen Zoe Rachel'),M=n('David Marcus Luis Daniel Wei Anthony Jamal Ben Carlos Michael Eli Kevin Andre Sam Omar'),S=n('Rodriguez Cohen Chen Williams Garcia Johnson Rossi Kim Brown Goldberg Rivera Smith Murphy Patel Davis')),
'streymoy':dict(name='Streymoy',the='Streymoy',region='Faroe Islands, North Atlantic',Z=12,c=(-7.0,62.1),pop=25500,dens=1500,farm=.06,ages=[.245,.155,.195,.235,.095,.055,.02],real=[6.8,4.0,10.8,1320,1.5],wet=[.15,230],gulf=1,
 towns=[['Tórshavn',62.009,-6.772,14],['Hoyvík',62.028,-6.765,4.5],['Argir',61.997,-6.772,2.3],['Vestmanna',62.156,-7.166,1.2],['Kollafjørður',62.117,-6.907,.8],['Kvívík',62.119,-7.074,.4],['Hvalvík',62.189,-7.03,.4],['Kirkjubøur',61.956,-6.793,.1]],seas=[['Atlantic Ocean',61.95,-7.50],['Norwegian Sea',62.33,-6.62]],
 F=n('Anna Maria Barbara Katrin Rakul Sanna Eyð Bjørk Marjun Turið Elin Ró Súsanna Lív Hansina'),M=n('Jógvan Hans Páll Jákup Rógvi Bárður Tróndur Sjúrður Óli Magnus Poul Høgni Dánjal Eli Búi'),S=n('Joensen Hansen Jacobsen Olsen Poulsen Petersen Johannesen Thomsen Nielsen Rasmussen Djurhuus Patursson Dam Højgaard Zachariasen')),
'mauritius':dict(name='Mauritius',the='Mauritius',region='Indian Ocean, southern hemisphere',Z=10,c=(57.55,-20.3),pop=1210000,dens=2200,farm=.38,ages=[.21,.18,.215,.27,.085,.03,.01],real=[24.4,21.3,27.0,1750,.8],wet=[.6,325],
 towns=[['Port Louis',-20.162,57.499,145],['Curepipe',-20.316,57.525,80],['Quatre Bornes',-20.265,57.479,78],['Vacoas',-20.298,57.478,105],['Beau Bassin',-20.234,57.468,105],['Goodlands',-20.04,57.65,22],['Mahébourg',-20.408,57.70,16],['Centre de Flacq',-20.19,57.714,18],['Grand Baie',-20.009,57.58,12],['Souillac',-20.517,57.517,8],['Triolet',-20.055,57.548,24]],seas=[['Indian Ocean',-20.5,57.95]],
 F=n('Priya Marie Anjali Fatima Sheila Aurélie Devi Nadia Kavita Chloé Roshni Joëlle Meera Yasmine Sandrine'),M=n('Raj Jean Vikash Kevin Imran Olivier Anil Ashvin Pierre Nitish Yusuf Didier Sanjay Fabrice Li'),S=n('Ramgoolam Appadoo Jugnauth Lebrun Boodhoo Khan Gopaul Rivière Seetohul Li Peerally Bissessur Dupont Naidoo Joomun')),
'jeju':dict(name='Jeju',the='Jeju',region='South Korea',Z=10,c=(126.55,33.36),pop=675000,dens=3500,farm=.28,ages=[.165,.135,.19,.33,.095,.06,.025],real=[16.2,6.1,27.2,1500,2.6],wet=[.6,130],
 towns=[['Jeju City',33.50,126.53,390],['Seogwipo',33.253,126.56,95],['Aewol',33.463,126.32,37],['Hallim',33.41,126.267,22],['Jocheon',33.535,126.635,25],['Seongsan',33.44,126.90,15],['Daejeong',33.225,126.253,22],['Namwon',33.28,126.72,18],['Pyoseon',33.327,126.83,12]],seas=[['Korea Strait',33.60,126.75],['East China Sea',33.14,126.35]],
 F=n('Ji-woo Seo-yeon Min-ji Hye-jin Soo-ah Yuna Eun-ji Young-hee Mi-sook Ha-eun Bo-ram Kyung-ja Sun-ja Da-eun Na-ri'),M=n('Min-jun Seo-jun Ji-ho Hyun-woo Dong-hyun Sung-ho Young-ho Jae-won Woo-jin Joon Tae-yang Kyung-soo Chang-ho Do-yun Han-sol'),S=n('Kim Lee Park Ko Yang Bu Kang Hyun Oh Moon Jung Choi Song Han Hong')),
'chiloe':dict(name='Chiloé',the='Chiloé',region='southern Chile',Z=9,c=(-73.9,-42.6),pop=160000,dens=2200,farm=.2,ages=[.235,.155,.215,.26,.08,.04,.015],real=[10.8,7.3,14.7,1700,5.5],wet=[.45,95],
 towns=[['Castro',-42.48,-73.763,34],['Ancud',-41.868,-73.828,29],['Quellón',-43.117,-73.617,18],['Dalcahue',-42.378,-73.65,9],['Chonchi',-42.623,-73.773,6],['Quemchi',-42.143,-73.475,3],['Queilen',-42.898,-73.48,2.5],['Cucao',-42.63,-74.10,.6]],seas=[['Pacific Ocean',-42.4,-74.75],['Gulf of Corcovado',-43.35,-73.15]],
 F=n('María Camila Rosa Francisca Javiera Carmen Daniela Antonia Marta Constanza Elena Valentina Ximena Isidora Teresa'),M=n('José Matías Pedro Juan Benjamín Luis Diego Sebastián Héctor Tomás Víctor Cristián Manuel Joaquín Bastián'),S=n('Bahamonde Barría Cárdenas Mansilla Oyarzún Díaz Vargas Pérez Soto Andrade Chiguay Muñoz Vera Ojeda Aguilar')),
}
def inside(r,x,y):
  c=False
  for (a,b),(d,e) in zip(r,r[1:]+r[:1]):
    if (b>y)!=(e>y) and x<(d-a)*(y-b)/(e-b)+a:c=not c
  return c
LAND=[[q[:2] for q in p[0]] for f in json.load(open(SRC+'/land.json'))['features'] for p in (f['geometry']['coordinates'] if f['geometry']['type']=='MultiPolygon' else [f['geometry']['coordinates']])]
NYC=[[q[:2] for q in p[0]] for f in json.load(open(SRC+'/nyc.json'))['features'] if f['properties']['name']=='Manhattan' for p in f['geometry']['coordinates']]
def poly(k,c):
  if k=='manhattan': return [max(NYC,key=len)]
  if k=='streymoy': c=(-6.85,62.03)
  return [r for r in LAND if len(r)<2000 and inside(r,*c)][:1]
def build(k):
  p=P[k];cx,cy=p['c'];Z=p['Z'];N=2**Z*256;kx=111.32*math.cos(math.radians(cy));ky=110.95
  fx=lambda l:(l+180)/360*N; fy=lambda b:(1-math.asinh(math.tan(math.radians(b)))/math.pi)/2*N
  R=poly(k,p['c']); b=[min(q[0] for r in R for q in r),max(q[0] for r in R for q in r),min(q[1] for r in R for q in r),max(q[1] for r in R for q in r)] if R else [-7.26,-6.70,61.93,62.35]
  w=(b[1]-b[0])*kx;h=(b[3]-b[2])*ky;m=.09*max(w,h)*(.6 if k=='manhattan' else 1);w+=2*m*.7;h+=2*m
  if w/h<W/H: w=h*W/H
  else: h=w*H/W
  mx=(b[0]+b[1])/2;my=(b[2]+b[3])/2;L0,L1,B0,B1=mx-w/2/kx,mx+w/2/kx,my-h/2/ky,my+h/2/ky
  x0,x1=int(fx(L0)//256),int(fx(L1)//256);y0,y1=int(fy(B1)//256),int(fy(B0)//256);big=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256))
  def tile(t):
    x,y=t;a=np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png",timeout=60).read())).convert('RGB')).astype(float)
    big[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
  with ThreadPoolExecutor(8) as e: list(e.map(tile,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]))
  if R is None: # two islands a narrow sound apart: separate them at full resolution first
    lab,_=ndimage.label(big>1.5);full=lab==lab[int(fy(cy)-y0*256),int(fx(cx)-x0*256)]
  lon=L0+(np.arange(W)+.5)/W*(L1-L0);lat=B1-(np.arange(H)+.5)/H*(B1-B0);X=np.array([fx(l) for l in lon])-x0*256;Y=np.array([fy(v) for v in lat])-y0*256
  G=np.meshgrid(Y,X,indexing='ij');cell=w*h/W/H;pxk=40075/N*math.cos(math.radians(cy));sg=max(.6,.45*math.sqrt(cell)/pxk)
  g=ndimage.map_coordinates(ndimage.gaussian_filter(big,sg),G,order=1);land=g>.4
  if R:
    im=Image.new('L',(W*8,H*8),0)
    for r in R: ImageDraw.Draw(im).polygon([((a-L0)/(L1-L0)*W*8,(B1-c)/(B1-B0)*H*8) for a,c in r],fill=255)
    pm=np.asarray(im.resize((W,H),Image.BOX))>127
    isl=pm if k in ('manhattan','streymoy') else ndimage.binary_dilation(pm,iterations=max(1,round(.8/math.sqrt(cell))))&(land|ndimage.binary_erosion(pm,iterations=3))
  else: isl=ndimage.map_coordinates(full.astype(float),G,order=1)>.5
  lab,q=ndimage.label(isl);sz=ndimage.sum(isl,lab,range(1,q+1));isl=lab==1+int(np.argmax(sz))
  other=land&~ndimage.binary_dilation(isl,iterations=2);other=ndimage.binary_opening(other)
  mxh=float(g[isl].max());K=max(1,mxh/250);hh=np.where(isl,np.clip(np.round(g/K),1,250),0).astype(np.uint8);hh[other]=255
  out={'id':k,**{a:p[a] for a in ('name','the','region','pop','dens','farm','ages','real','wet','towns','seas','F','M','S')},'gulf':p.get('gulf',0),'W':W,'H':H,'lon0':round(L0,5),'lon1':round(L1,5),'lat0':round(B0,5),'lat1':round(B1,5),'km':[round(w,3),round(h,3)],'elevK':round(K,4),'elev':base64.b64encode(hh.tobytes()).decode()}
  try: old=json.load(open(f'site/places/{k}.json'));out.update({a:old[a] for a in ('fit','atlas','sim') if a in old})
  except FileNotFoundError: pass
  json.dump(out,open(f'site/places/{k}.json','w'),ensure_ascii=False,separators=(',',':'))
  rgb=np.zeros((H,W,3),np.uint8);rgb[...]=(170,210,230);rgb[other]=(200,200,190);rgb[isl]=np.stack([120+hh[isl]//2,150-hh[isl]//3,90-hh[isl]//5],-1)
  im=Image.fromarray(rgb)
  for t in p['towns']: ImageDraw.Draw(im).ellipse([(t[2]-L0)/(L1-L0)*W-2,(B1-t[1])/(B1-B0)*H-2,(t[2]-L0)/(L1-L0)*W+2,(B1-t[1])/(B1-B0)*H+2],fill=(220,0,60))
  print(k,'land km2',round(isl.sum()*cell),'top',round(mxh),'m',flush=True);return im
if __name__=='__main__':
  with ThreadPoolExecutor(4) as e: ims=list(e.map(build,P))
  s=Image.new('RGB',(W*3+20,H*3+20));[s.paste(im,((i%3)*(W+10),(i//3)*(H+10))) for i,im in enumerate(ims)];s.save(SRC+'/sheet.png')
