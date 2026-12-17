"""Copernicus GLO-30, point registered, metres EGM2008. See docs/mecca/reference.md for licence."""
import gzip
import hashlib
import json
from pathlib import Path
from urllib.request import urlretrieve

import numpy as np
from PIL import Image
from scipy.ndimage import grey_opening, map_coordinates, gaussian_filter

root = Path(__file__).resolve().parents[2]
tile = "Copernicus_DSM_COG_10_N21_00_E039_00_DEM"
file = root / 'data/models/mecca.tif'
file.parent.mkdir(exist_ok=True, parents=True)
if not file.exists():
    urlretrieve(f'https://copernicus-dem-30m.s3.amazonaws.com/{tile}/{tile}.tif', file)
if hashlib.sha256(file.read_bytes()).hexdigest() != '67cadfa6e9133bb27d8cf4ddc3cea7fefa8969579987aaa73d09baccb2092beb':
    raise ValueError("Unexpected DEM revision")
lat, lon = json.loads((root / 'src/content/models.json').read_text())['mecca']['center']
# 30 m through the slab, then 60 and 120 m towards the far skyline.
half = np.r_[30:2401:30, 2460:6001:60, 6120:12001:120]
axis = np.r_[-half[::-1], 0, half]
x, z = np.meshgrid(axis, axis)
raw = np.array(Image.open(file))
y = map_coordinates(raw, [(22-lat+z/110540)*3600, (lon-39+x/(111320*np.cos(np.radians(lat))))*3600], order=1)
# A DSM includes roofs. Suppress isolated peaks on developed ground near the valley,
# preserving the original ridgelines on higher ground and outside the inner city.
print('DSM at origin', y[190,190], 'range', y.min(), y.max())
radius = np.hypot(x,z)
weight = np.clip((390-y)/50,0,1)*np.clip((3000-radius)/1000,0,1)
y = gaussian_filter(y + weight*(grey_opening(y, size=3)-y), 0.48)
# Adopt 292 m as common construction datum across the mosque and clock podium,
# estimated from the low samples around the court. Taper out over three samples.
pad = np.maximum.reduce([abs(x+55)-240, abs(z)-410, z-545, abs(x+70)+0.55*z-470])
podium = np.maximum(abs(x+70)-195, abs(z-425)-120)
y = (y-292)*np.clip(np.minimum(pad,podium)/90,0,1)
print('Inner ground',y[110:271,110:271].min(),y[110:271,110:271].max())
(root/'scripts/models/mecca-relief.gz').write_bytes(gzip.compress(np.rint(y*2).astype('<i2').tobytes(),mtime=0))

# Estimate local height where a mapped block coincides with a positive DSM residual.
# No claims of building-level survey accuracy. Reject steep ground, low residuals
# and the levelled precinct. Fall back to the local or city median elsewhere.
from shapely.geometry import shape
crop = raw[1600:2560, 2490:3460]
floor = grey_opening(crop, size=5)
slope = np.hypot(*np.gradient(gaussian_filter(floor,1)))/30
def estimate(coords):
    while isinstance(coords[0][0][0], list):
        coords = coords[0]
    p = shape({'type':'Polygon','coordinates':coords}).centroid
    j, i = round((22-p.y)*3600)-1600, round((p.x-39)*3600)-2490
    if not (0<=j<floor.shape[0] and 0<=i<floor.shape[1]):
        return None
    h = round(float(crop[j,i]-floor[j,i]),1)
    if slope[j,i] < 0.12 and 3.2 <= h <= 150:
        return h
    return None

for context in ['', 'context-']:
    prefix = root/('data/models/mecca-'+context)
    buildings = json.loads(Path(str(prefix)+'buildings.json').read_text())
    if context:
        values = [None if h or f else estimate(c) for h,f,c in buildings]
    else:
        values = {}
        for b in buildings:
            if b['kind']=='building' and not (b.get('height') or b.get('num_floors')):
                h = estimate(b['geometry']['coordinates'])
                if h:
                    values[b['id']] = h
    Path(str(prefix)+'residual.json').write_text(json.dumps(values))
    heights = list(filter(None,values if context else values.values()))
    print(context, len(heights), 'DSM residual estimates, median', np.median(heights))
