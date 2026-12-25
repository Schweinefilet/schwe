"""Hong Kong's relief, and the heights of its buildings, from two Lands Department datasets.

    python3 scripts/models/hong-kong.py --snapshot DIR   once: pack the raw pages of the Building layer in DIR (fetched if it
                                                         is empty) into hong-kong-buildings.xz and hong-kong-buildings.json
    python3 scripts/models/hong-kong.py                  from the packed snapshot, the 5 m terrain model and the Overture
                                                         extracts (fetch.py, cover.py, context.py):
        scripts/models/hong-kong-relief.gz               the land, decimetres above mean sea level on graded knots (src/city/relief.js)
        data/models/hong-kong-lands.json                 the model's buildings: outlines, and levels above mean sea level
        data/models/hong-kong-context-lands.json         the surroundings: a height for each Overture footprint, and the tall ones' outlines

Both datasets are in the HK1980 Grid (EPSG:2326) and in metres above the Hong Kong Principal Datum; pyproj converts the one, and
SEA the other. Needs numpy, scipy, shapely, pyproj and pillow. Licence and sources: docs/hong-kong/reference.md, docs/assets.md."""
import argparse
import gzip
import hashlib
import io
import json
import lzma
import os
import time
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from pyproj import Transformer
from scipy.ndimage import gaussian_filter, grey_opening, map_coordinates

ap = argparse.ArgumentParser()
ap.add_argument('--snapshot', help='pack the raw layer pages in this directory')
ap.add_argument('--dtm', help='the terrain model, if it is already here')
ap.add_argument('--look', help='write pictures of the relief here')
args = ap.parse_args()

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
spec = json.loads((ROOT / 'src/content/models.json').read_text())['hong-kong']
LAT, LON = spec['center']
HALF = (spec['halfLength'], spec['halfWidth'])
M_LAT, M_LON = 110540, 111320 * np.cos(np.radians(LAT))
# Mean sea level is about 1.3 m above the Principal Datum (Hong Kong AIP, GEN 2.1; the Observatory's older figure is 1.23 m).
SEA = 1.3
to_grid = Transformer.from_crs(4326, 2326, always_xy=True)
to_lonlat = Transformer.from_crs(2326, 4326, always_xy=True)
E0, N0 = to_grid.transform(LON, LAT)
PACK = HERE / 'hong-kong-buildings.xz'
LAYER = 'https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637211194312_35158/MapServer/0/query'
KINDS = ['Tower', 'Podium', 'Open-sided Structure', 'Temporary Structure']


def grid_to_model(e, n):
    """HK1980 Grid -> the model's frame: x east, z south, metres."""
    lon, lat = to_lonlat.transform(np.asarray(e, float), np.asarray(n, float))
    return (lon - LON) * M_LON, -(lat - LAT) * M_LAT


def model_to_grid(x, z):
    return to_grid.transform(LON + np.asarray(x, float) / M_LON, LAT - np.asarray(z, float) / M_LAT)


# ---------------------------------------------------------------------------------------------------
# The snapshot

def pages(folder):
    folder.mkdir(parents=True, exist_ok=True)
    n = last = 0
    while True:
        f = folder / f'p{n:03d}.json'
        if not f.exists():
            query = dict(where=f'OBJECTID>{last}', geometry='114.02,22.18,114.31,22.42', geometryType='esriGeometryEnvelope', inSR=4326, outSR=2326,
                         spatialRel='esriSpatialRelIntersects', outFields='*', orderByFields='OBJECTID', geometryPrecision=2, resultRecordCount=3000, f='json')
            page = json.load(urllib.request.urlopen(LAYER, data=urllib.parse.urlencode(query).encode(), timeout=180))
            if not page['features']:
                return
            f.write_text(json.dumps(page))
            time.sleep(0.3)
        features = json.loads(f.read_text())['features']
        yield features
        last = features[-1]['attributes']['OBJECTID']
        n += 1


def deltas(rings, unit):
    """Closed rings, relative to the model's centre, as differences in units of `unit` metres."""
    out = []
    for r in rings:
        p = np.rint((np.array(r[:-1]) - [round(E0), round(N0)]) / unit).astype(int)
        out.append(np.diff(p, axis=0, prepend=[[0, 0]]).ravel().tolist())
    return out


def undelta(flat, unit):
    p = np.cumsum(np.array(flat).reshape(-1, 2), axis=0) * unit + [round(E0), round(N0)]
    return np.vstack([p, p[:1]])


if args.snapshot:
    raw = hashlib.sha256()
    near, tall, low, stamp, seen, skipped = [], [], [], 0, 0, 0
    folder = Path(args.snapshot)
    for features in pages(folder):
        for f in features:
            a, rings = f['attributes'], f['geometry'].get('rings')
            raw.update(json.dumps(f, sort_keys=True).encode())
            seen += 1
            if not rings:
                skipped += 1
                continue
            stamp = max(stamp, a['DateStamp'] or 0)
            e, n = np.mean(np.array(rings[0][:-1]), axis=0)
            kind = KINDS.index(a['BuildingBlockType'])
            base, top = a['BaseHeight'], a['TopHeight']
            if abs(e - E0) < HALF[0] + 200 and abs(n - N0) < HALF[1] + 200:
                near.append([a['BuildingID'], kind, base, top, a['Storeys'], a['BuildingNameEN'], deltas(rings, 0.01)])
            elif top is None:
                skipped += 1
            elif top - (base or 0) >= 30:
                tall.append([a['BuildingID'], kind, base, top, deltas(rings[:1], 0.5)])
            else:
                r = np.array(rings[0])
                area = abs(np.dot(r[:-1, 0] - e, r[1:, 1] - n) - np.dot(r[1:, 0] - e, r[:-1, 1] - n)) / 2
                low.append([round(e - E0), round(n - N0), round(area), round((base or 0) * 10), round(top * 10)])
    low.sort(key=lambda r: (r[1] // 50, r[0] // 50, r))
    columns = np.array(low)
    columns[1:, :2] = np.diff(columns[:, :2], axis=0)
    body = json.dumps(dict(near=near, tall=tall, low=columns.T.tolist()), separators=(',', ':')).encode()
    PACK.write_bytes(lzma.compress(body, preset=9 | lzma.PRESET_EXTREME))
    (HERE / 'hong-kong-buildings.json').write_text(json.dumps(dict(
        source='Building layer, Lands Department, Hong Kong SAR Government (CSDI Portal, landsd_rcd_1637211194312_35158)',
        fetched=time.strftime('%Y-%m-%d', time.gmtime(min(p.stat().st_mtime for p in folder.glob('p*.json')))),
        newestRecord=time.strftime('%Y-%m-%d', time.gmtime(stamp / 1000)), box=[114.02, 22.18, 114.31, 22.42], records=seen, withoutHeightOrOutline=skipped,
        near=len(near), tall=len(tall), low=len(low), rawSha256=raw.hexdigest(), packedSha256=hashlib.sha256(PACK.read_bytes()).hexdigest()), indent=1) + '\n')
    print((HERE / 'hong-kong-buildings.json').read_text(), PACK.stat().st_size, 'bytes')
    raise SystemExit

facts = json.loads((HERE / 'hong-kong-buildings.json').read_text())
if hashlib.sha256(PACK.read_bytes()).hexdigest() != facts['packedSha256']:
    raise ValueError('The packed snapshot is not the one that was recorded')
pack = json.loads(lzma.decompress(PACK.read_bytes()))

# ---------------------------------------------------------------------------------------------------
# The land. The 5 m terrain model holds whole metres; it has the flyovers in it, the woods at the height of their leaves, and
# open basements below the sea.

DTM = ('https://www.landsd.gov.hk/landsd_psi_data/SMO/data/Whole_HK_DTM_5m.zip', '785718f462ae6de3c9e1fed2bf9fe5affe1c1d739c0a969fd62cf3680b4b33ab')
data = ROOT / 'data/models'
file = Path(args.dtm) if args.dtm else data / 'hong-kong-dtm.zip'
if not file.exists():
    urllib.request.urlretrieve(DTM[0], file)
if hashlib.sha256(file.read_bytes()).hexdigest() != DTM[1]:
    raise ValueError('Unexpected terrain model')
with zipfile.ZipFile(file) as z, z.open(next(n for n in z.namelist() if n.endswith('.asc'))) as f:
    head = [f.readline().split() for _ in range(6)]
    if [h[1] for h in head[:5]] != [b'12751', b'9601', b'799997.5', b'799997.5', b'5']:
        raise ValueError(f'Unexpected terrain grid {head}')
    dtm = np.loadtxt(io.TextIOWrapper(f), dtype=np.float32)


def sample(grid, x, z, order=1):
    e, n = model_to_grid(x, z)
    return map_coordinates(grid, [9600 - (n - 800000) / 5, (e - 800000) / 5], order=order, mode='nearest')


load = lambda k: json.loads((data / f'hong-kong-{k}.json').read_text())
lonlat = lambda ring: [((lon - LON) * M_LON, -(lat - LAT) * M_LAT) for lon, lat in ring]


def polygons(g):
    return [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates'] if g['type'] == 'MultiPolygon' else []


class Raster:
    """A north-up mask over the model's frame, `cell` metres a texel, `half` metres either way."""

    def __init__(self, half, cell):
        self.half, self.cell, self.n = half, cell, int(2 * half / cell) + 1
        self.im = Image.new('F', (self.n, self.n), 0)
        self.draw = ImageDraw.Draw(self.im)

    def at(self, ring):
        return [((x + self.half) / self.cell, (z + self.half) / self.cell) for x, z in ring]

    def polygon(self, rings, value, hole=0):
        for i, r in enumerate(rings):
            self.draw.polygon(self.at(r), fill=hole if i else value)

    def array(self):
        return np.array(self.im)


def sea_mask(kind, half, cell):
    r = Raster(half, cell)
    for w in load(kind):
        if w['subtype'] == 'human_made' or w['class'] in ('swimming_pool', 'wastewater', 'fountain', 'reflecting_pool', 'reservoir'):
            continue
        if w['subtype'] in ('ocean', 'physical') or w['class'] in ('ocean', 'sea', 'bay', 'strait', 'dock', 'basin'):
            for poly in polygons(w['geometry']):
                r.polygon([lonlat(q) for q in poly], 1)
    return r.array() > 0.5


NEAR = 3200
sea = sea_mask('water', NEAR, 5)
axis = np.arange(-NEAR, NEAR + 1, 5)
X, Z = np.meshgrid(axis, axis)
land = sample(dtm, X, Z)
print('land share', 1 - sea.mean(), 'mapped land the grid has as sea', (~sea & (land < 1.5)).mean(), 'and the reverse', (sea & (land > 2.5)).mean())


def inpaint(v, hole):
    """Fill the holes with what is round them, from the nearest scale that reaches."""
    out, left = v.copy(), hole.copy()
    for sigma in (3, 6, 12, 24, 48):
        w = gaussian_filter((~hole).astype(np.float32), sigma)
        fill = gaussian_filter(np.where(hole, 0, v), sigma) / np.maximum(w, 1e-6)
        ok = left & (w > 0.08)
        out[ok] = fill[ok]
        left &= ~ok
    return out


# Flyovers, from the map's bridge flags, and everything narrow that stands over the low ground.
deck = Raster(NEAR, 5)
WIDE = dict(motorway=17, trunk=17, primary=15, secondary=13, tertiary=11)
for s in load('streets'):
    line = np.array(lonlat(s['geometry']['coordinates']))
    along = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))]
    for flag in s.get('road_flags') or []:
        if 'is_bridge' not in flag['values']:
            continue
        a, b = (np.array(flag.get('between') or [0, 1]) * along[-1]).tolist()
        d = np.unique(np.r_[a, along[(along > a) & (along < b)], b])
        path = list(zip(np.interp(d, along, line[:, 0]), np.interp(d, along, line[:, 1])))
        deck.draw.line(deck.at(path), fill=1, width=int(2 * WIDE.get(s['class'], 9) / 5 + 1))
for f in load('infra'):
    if f['subtype'] == 'bridge':
        for poly in polygons(f['geometry']):
            deck.polygon([lonlat(poly[0])], 1)
decks = deck.array() > 0.5
hole = decks | (~sea & (land < 2.5))
land = np.where(sea, 0, inpaint(land, hole | sea))
opened = grey_opening(land, size=13)
low = np.clip((16 - opened) / 6, 0, 1)
land += np.where(sea, 0, low * (opened - land))

# Each building that stands on the ground gives its own level of it, which no tree or bridge covers.
from shapely import STRtree
from shapely.geometry import Point, Polygon, box

near = []
for number, kind, base, top, storeys, name, rings in pack['near']:
    rings = [np.c_[grid_to_model(*undelta(r, 0.01).T)] for r in rings]
    shape = Polygon(rings[0], rings[1:]).buffer(0)
    near.append(dict(id=number, kind=kind, base=base, top=top, storeys=storeys, name=name, rings=rings, shape=shape, on=None))
solid = [b for b in near if b['top'] is not None and b['base'] is not None and not b['shape'].is_empty]
tree = STRtree([b['shape'] for b in solid])
for b in solid:
    b['on'] = [solid[j] for j in tree.query(b['shape']) if solid[j] is not b and solid[j]['top'] <= b['base'] + 1.5 and solid[j]['base'] < b['base'] - 1
               and solid[j]['shape'].intersection(b['shape']).area > 0.4 * b['shape'].area]
floor = Raster(NEAR, 5)
grounded = [b for b in solid if not b['on']]
for b in sorted(grounded, key=lambda b: -b['base']):
    floor.polygon([b['rings'][0]], b['base'] + 100)
floor = floor.array()
told = (floor > 0) & ~sea & (abs(floor - 100 - land) < 25)
print(len(solid), 'solids,', len(grounded), 'on the ground; building level less terrain, m, p5/50/95', np.percentile((floor - 100 - land)[told], [5, 50, 95]).round(1))
land = np.where(told, floor - 100, land)

# Above mean sea level, and one smooth surface: whole metres on a 5 m grid would come out as terraces.
def smooth(v, dry, sigma):
    w = gaussian_filter(dry.astype(np.float32), sigma)
    return np.where(dry, gaussian_filter(np.where(dry, v, 0), sigma) / np.maximum(w, 1e-6), 0)


fine = smooth(land - SEA, ~sea, 2.2)

# The knots: fine through the model, wider towards the far ridges. The same ladders are in src/city/relief.js.
LADDER = dict(x=[(25, 2500), (50, 5000), (125, 12500), (500, 22500)], z=[(25, 2400), (50, 5000), (125, 12500), (500, 22500)])


def knots(steps):
    d, out = 0, []
    for step, end in steps:
        while d < end:
            d += step
            out.append(d)
    return np.r_[-np.array(out[::-1]), 0, out].astype(float)


kx, kz = knots(LADDER['x']), knots(LADDER['z'])
KX, KZ = np.meshgrid(kx, kz)
spacing = np.maximum(np.gradient(kx)[None, :], np.gradient(kz)[:, None])
far_sea = sea_mask('context-water', 16000, 25)
wet = map_coordinates(far_sea.astype(np.float32), [(KZ + 16000) / 25, (KX + 16000) / 25], order=1, cval=1) > 0.5
outside = (abs(KX) > 13800) | (KZ < -13400) | (KZ > 10700)  # beyond the map's box the grid's own sea is all there is
y = np.zeros(KX.shape)
for low_s, high_s, sigma in ((0, 30, 2), (30, 60, 4), (60, 200, 8), (200, 900, 20)):
    m = (spacing > low_s) & (spacing <= high_s)
    if m.any():
        y[m] = sample(gaussian_filter(dtm, sigma), KX[m], KZ[m]) - SEA
        # A mean over a wide cell takes the top off a ridge. Half of what stands over it goes back.
        if sigma > 4:
            peak = sample(gaussian_filter(grey_opening(dtm, size=5), 1.5), KX[m], KZ[m]) - SEA
            y[m] += 0.5 * np.maximum(0, peak - y[m])
y = np.where((wet & ~outside) | (y < 0.5), 0, y)
inner = (abs(KX) <= NEAR - 100) & (abs(KZ) <= NEAR - 100)
at = lambda grid: map_coordinates(grid, [(KZ[inner] + NEAR) / 5, (KX[inner] + NEAR) / 5], order=1)
dry = at((~sea).astype(np.float32))
y[inner] = np.where(dry > 0.5, at(fine) / np.maximum(dry, 0.5), 0)
# The quays stand about 2.7 m over the sea, less than the knots can draw: the land comes down to the water there, and
# has its whole height again 40 m up. Roofs keep their measured levels.
QUAY = 2.7
t = np.clip((y - 4) / 36, 0, 1)
y = np.where(y > 0, np.maximum(0, y - QUAY * (1 - t * t * (3 - 2 * t))), 0)
relief = np.rint(y * 10).astype('<i2')
(HERE / 'hong-kong-relief.gz').write_bytes(gzip.compress(relief.tobytes(), 9, mtime=0))
print('relief', relief.shape, relief.max() / 10, 'm,', (HERE / 'hong-kong-relief.gz').stat().st_size, 'bytes')


def ground(x, z):
    """The shipped surface at a point: the triangles of src/city/relief.js."""
    x, z = np.asarray(x, float), np.asarray(z, float)
    u, v = np.interp(x, kx, np.arange(len(kx))), np.interp(z, kz, np.arange(len(kz)))
    i, j = np.minimum(len(kx) - 2, u.astype(int)), np.minimum(len(kz) - 2, v.astype(int))
    a, b = u - i, v - j
    g = relief / 10
    lower = g[j, i] * (1 - a - b) + g[j, i + 1] * a + g[j + 1, i] * b
    upper = g[j + 1, i + 1] * (a + b - 1) + g[j, i + 1] * (1 - b) + g[j + 1, i] * (1 - a)
    return np.where(a + b < 1, lower, upper)


# ---------------------------------------------------------------------------------------------------
# The model's buildings, for build.mjs. Levels above mean sea level.

out = []
for b in near:
    known = b['top'] is not None and b['base'] is not None
    ring = lambda r: [[round(LON + x / M_LON, 7), round(LAT - z / M_LAT, 7)] for x, z in r]
    out.append(dict(id=str(b['id']), kind='building', type=KINDS[b['kind']], name=b['name'], num_floors=b['storeys'],
                    level=[round(b['base'] - SEA, 2), round(b['top'] - SEA, 2)] if known else None, on=[str(o['id']) for o in b['on'] or []],
                    geometry=dict(type='Polygon', coordinates=[ring(r) for r in b['rings']])))
(data / 'hong-kong-lands.json').write_text(json.dumps(out, separators=(',', ':')))
print(len(out), 'structures in and round the model,', sum(b['level'] is not None for b in out), 'with levels')

# ---------------------------------------------------------------------------------------------------
# The surroundings, for context.mjs: Overture's footprints decide what stands there, the layer how high it is.

points, tops, areas = [], [], []
c = np.array(pack['low'])
c[:2] = np.cumsum(c[:2], axis=1)
lx, lz = grid_to_model(c[0] + E0, c[1] + N0)
boxes = []
for number, kind, base, top, rings in pack['tall']:
    ring = np.c_[grid_to_model(*undelta(rings[0], 0.5).T)]
    shape = Polygon(ring).buffer(0)
    if shape.is_empty:
        continue
    p = shape.representative_point()
    boxes.append((ring, shape, p.x, p.y, top - SEA))
px = np.r_[lx, [b[2] for b in boxes]]
pz = np.r_[lz, [b[3] for b in boxes]]
top = np.r_[c[4] / 10 - SEA, [b[4] for b in boxes]]
area = np.r_[c[2], [b[1].area for b in boxes]]
at_ground = ground(px, pz)
tall_height = top[len(lx):] - at_ground[len(lx):]
found = STRtree([Point(p) for p in zip(px, pz)])
heights, matched = [], 0
for h, floors, coords in load('context-buildings'):
    first = coords if isinstance(coords[0][0][0], (int, float)) else coords[0]
    shape = Polygon(lonlat(first[0])).buffer(0)
    j = found.query(shape, predicate='contains')
    j = j[top[j] - at_ground[j] > 2]
    if len(j):
        # The top that covers most of it, or a tower that covers a quarter.
        big = j[area[j] >= 0.25 * area[j].max()]
        k = big[np.argmax(top[big])] if (area[big] >= 0.25 * shape.area).any() else j[np.argmax(area[j])]
        heights.append(round(float(top[k] - at_ground[k]), 1))
        matched += 1
    else:
        heights.append(None)
tall = [[round(float(v), 1) for v in np.ravel(b[0][:-1])] + [round(float(h), 1)] for b, h in zip(boxes, tall_height) if h >= 25]
(data / 'hong-kong-context-lands.json').write_text(json.dumps(dict(heights=heights, tall=tall), separators=(',', ':')))
print(matched, 'of', len(heights), 'footprints round the model matched;', len(tall), 'tall outlines')

if args.look:
    look = Path(args.look)
    look.mkdir(exist_ok=True, parents=True)
    ax = np.arange(-3000, 3001, 5)
    gx, gz = np.meshgrid(ax, ax)
    g = ground(gx, gz)
    dz, dx = np.gradient(g, 5)
    shade = np.clip(0.55 + 0.6 * (dx * 0.7 + dz * 0.7) / np.sqrt(1 + dx**2 + dz**2), 0, 1)
    rgb = np.repeat((shade * 255).astype('u1')[..., None], 3, 2)
    rgb[g == 0] = [40, 80, 150]
    Image.fromarray(rgb).save(look / 'relief.png')
    ax = np.arange(-22000, 22001, 40)
    g = ground(*np.meshgrid(ax, ax))
    Image.fromarray(np.clip(g / 3.7, 0, 255).astype('u1')).save(look / 'relief-far.png')
