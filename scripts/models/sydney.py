"""Build the pinned Sydney relief from NSW Spatial Services contours and Overture water.
Run after fetch.py. The live service changes, so the small derived grid is versioned.
"""
import gzip
import json
import math
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
from scipy.interpolate import LinearNDInterpolator
from scipy.ndimage import gaussian_filter
from shapely import contains_xy, prepare
from shapely.geometry import shape

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DATA = ROOT / 'data/models'
URL = 'https://portal.spatial.nsw.gov.au/server/rest/services/NSW_Elevation_and_Depth_Theme/MapServer/2/query?'
features = []
while True:
    args = dict(geometry='151.19,-33.881,151.24,-33.833', geometryType='esriGeometryEnvelope',
                inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='elevation,objectid',
                orderByFields='objectid', resultOffset=len(features), resultRecordCount=2000, f='geojson')
    page = json.load(urllib.request.urlopen(URL + urllib.parse.urlencode(args), timeout=120))
    features.extend(page['features'])
    print(len(features), 'contours')
    if not page.get('exceededTransferLimit') or not page['features']:
        break
assert len(set(f['id'] for f in features)) == len(features)

lat, lon = json.loads((ROOT / 'src/content/models.json').read_text())['sydney']['center']
kx = 111320 * math.cos(math.radians(lat))
samples = []
for f in features:
    line = shape(f['geometry'])
    for part in getattr(line, 'geoms', [line]):
        for a, b in part.coords:
            x, z = (a - lon)*kx, (lat - b)*110540
            if abs(x) < 2200 and abs(z) < 2600:
                samples.append((x, z, f['properties']['elevation']))

# Add zero samples at the mapped water line. Use subcells to hold every
# triangle touching the harbour at sea level, even on the narrow inlets.
x, z = np.meshgrid(np.linspace(-2100, 2100, 337), np.linspace(-2500, 2500, 401))
wet = np.zeros_like(x, dtype=bool)
for w in json.loads((DATA / 'sydney-water.json').read_text()):
    if w['subtype'] not in ('water', 'ocean', 'physical'):
        continue
    g = shape(w['geometry'])
    prepare(g)
    wet |= contains_xy(g, lon + x/kx, lat - z/110540)
assert 0.15 < wet.mean() < 0.75
from scipy.ndimage import maximum_filter
edge = wet & maximum_filter(~wet, size=3)
samples.extend(zip(x[edge], z[edge], np.zeros(edge.sum())))
a = np.asarray(samples)
h = LinearNDInterpolator(a[:, :2], a[:, 2], fill_value=0)(x, z)
h[wet] = 0
h = gaussian_filter(h, 0.85)
h[maximum_filter(wet, size=3)] = 0
assert 40 < h.max() < 127
print('Peak', h.max(), 'wet fraction', wet.mean())
grid = np.rint(h*2).astype('uint8')
(HERE / 'sydney-relief.gz').write_bytes(gzip.compress(grid.tobytes(), mtime=0))
