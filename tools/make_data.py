"""Builds site/data.js: real terrain (AWS Terrain Tiles) + real solar-system state (IAU ERFA theories, via astropy)."""
import io,json,base64,math,urllib.request,datetime
import numpy as np
from PIL import Image
from scipy import ndimage
from astropy.time import Time
from astropy.coordinates import get_body_barycentric_posvel,solar_system_ephemeris
from astropy.utils import iers
iers.conf.auto_download=False
import warnings;warnings.filterwarnings('ignore')
L0,L1,B0,B1=-1.62,-1.04,50.56,50.79
Z=12;n=2**Z*256
fx=lambda lon:(lon+180)/360*n
fy=lambda lat:(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
x0,x1=int(fx(L0)//256),int(fx(L1)//256);y0,y1=int(fy(B1)//256),int(fy(B0)//256)
big=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256))
for x in range(x0,x1+1):
  for y in range(y0,y1+1):
    d=urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png").read()
    a=np.asarray(Image.open(io.BytesIO(d)).convert('RGB')).astype(float)
    big[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
W,H=328,204
lon=L0+(np.arange(W)+.5)/W*(L1-L0);lat=B1-(np.arange(H)+.5)/H*(B1-B0)
X=np.array([fx(l) for l in lon])-x0*256;Y=np.array([fy(b) for b in lat])-y0*256
g=ndimage.map_coordinates(ndimage.gaussian_filter(big,1.2),np.meshgrid(Y,X,indexing='ij'),order=1)
land=g>1.2
lab,k=ndimage.label(land)
c=lab[int((B1-50.68)/(B1-B0)*H),int((-1.30-L0)/(L1-L0)*W)]
from PIL import ImageDraw
im=Image.new('L',(W*8,H*8),0);ImageDraw.Draw(im).polygon([((a-L0)/(L1-L0)*W*8,(B1-b)/(B1-B0)*H*8) for a,b in json.load(open('tools/coast.json'))],fill=255)
isl=np.asarray(im.resize((W,H),Image.BOX))>127  # official coastline (ONS boundary via martinjc/UK-GeoJSON)
edge=set(lab[0])|set(lab[:60,0]);edge.discard(0);other=np.isin(lab,list(edge))&~ndimage.binary_dilation(isl,iterations=6)
cell=(40900/W)*(25580/H)/1e6
print('island km2',isl.sum()*cell,'max m',g[isl].max(),'grid',W,H,'mainland px',other.sum())
hh=np.where(isl,np.clip(np.round(g),1,250),0).astype(np.uint8);hh[other]=255
# solar system, heliocentric-ecliptic J2000, AU & AU/day
B=['sun','mercury','venus','earth','mars','jupiter','saturn','uranus','neptune','moon']
e=math.radians(23.4392911);R=np.array([[1,0,0],[0,math.cos(e),math.sin(e)],[0,-math.sin(e),math.cos(e)]])
def st(t):
  t=Time(t,scale='tdb');o=[]
  with solar_system_ephemeris.set('builtin'):
    for b in B:
      p,v=(q.xyz for q in get_body_barycentric_posvel(b,t)) 
      o.append(list(R@p.to('AU').value)+list(R@v.to('AU/day').value))
  return o
s=st('2024-01-01T12:00:00')
for j in (3,4,5): s[9][j]=s[3][j]+(s[9][j]-s[3][j])*(1-6.8e-5) # removes a 1 deg/yr drift: the tables' starting speed is only good to ~1e-4
ref={}
for d in ['2027-01-01','2035-01-01','2050-01-01','2075-01-01']:
  q=np.array(st(d+'T12:00:00'));f=lambda i,j:float(np.degrees(np.arctan2(*(q[i]-q[j])[[1,0]]))%360)
  ref[d]={'moon':f(9,3),'sun':f(0,3),'mars':f(4,3),'jupiter':f(5,3)}
json.dump(ref,open('tools/sky_reference.json','w'),indent=1);print(ref)
open('site/data.js','w').write("(function(g){g.EARTH_DATA="+json.dumps({'W':W,'H':H,'lon0':L0,'lon1':L1,'lat0':B0,'lat1':B1,'elev':base64.b64encode(hh.tobytes()).decode(),'bodies':B,'state':s,'epoch':'2024-01-01T12:00:00Z'})+";if(typeof module!=='undefined')module.exports=g.EARTH_DATA})(typeof self!=='undefined'?self:globalThis);\n")
Image.fromarray(hh).resize((W*3,H*3)).save('island_preview.png')
