#!/usr/bin/env python3
"""Surveyed heights for Tokyo's buildings, from Project PLATEAU, the 3D city models of Japan's Ministry of
Land, Infrastructure, Transport and Tourism (2023 edition). The footprints stay OpenStreetMap's, by way of
Overture Maps: this only answers how tall each of them is.

  data/models/tokyo-plateau.json           {building id: metres}, for build.mjs
  data/models/tokyo-context-plateau.json   [metres | null, ...], in tokyo-context-buildings.json's order

Source: 3D都市モデル（Project PLATEAU）（国土交通省）https://www.mlit.go.jp/plateau/ を加工して作成 (processed here).
PLATEAU's site policy allows use under CC BY 4.0 and beside ODbL data. Read through the GeoParquet copy by
Pacific Spatial Solutions ("flateau", CC BY 4.0), which keeps each building's footprint and heights.

Which height. `measured_height` is the highest point of everything under one record: a mall at the foot of
Skytree is 634.9 m by it. `cal_height_m` is the height PLATEAU itself extrudes the footprint to, its roof
level, and that is the one used. Where the two are far apart the record is a low base with a tower on it;
a footprint with a mapped number of floors then takes them if they reach above the base.
A record that was never measured stands at a placeholder of 3 m and is not used: those buildings fall back
to the rules in build.mjs, as do the cities of Chiba and Saitama at the far edges, which the copy does not hold.

  python3 scripts/models/plateau.py      after fetch.py and context.py; needs duckdb
"""

import json
import os
import urllib.request

import duckdb

BUCKET = 'https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/pacificspatial/flateau/parquet'
WARDS = ['13101_chiyoda-ku', '13102_chuo-ku', '13103_minato-ku', '13104_shinjuku-ku', '13105_bunkyo-ku',
         '13106_taito-ku', '13107_sumida-ku', '13108_koto-ku', '13109_shinagawa-ku', '13116_toshima-ku',
         '13117_kita-ku', '13118_arakawa-ku', '13121_adachi-ku', '13122_katsushika-ku', '13123_edogawa-ku']
FLOOR_M = 3.2
MATCH = 0.5  # the share of a footprint its PLATEAU record must cover

data = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'models')
os.makedirs(os.path.join(data, 'plateau'), exist_ok=True)
for ward in WARDS:
    path = os.path.join(data, 'plateau', f'{ward}.parquet')
    if not os.path.exists(path):
        print('fetching', ward)
        urllib.request.urlretrieve(f'{BUCKET}/{ward}_2023_building_lod0.parquet', path + '.part')
        os.rename(path + '.part', path)

con = duckdb.connect()
con.execute('INSTALL spatial; LOAD spatial;')
# Metres on the ground: the Japan Plane Rectangular system's zone for Tokyo.
metres = lambda g: f"ST_SetCRS(ST_Transform(ST_MakeValid({g}), 'EPSG:4326', 'EPSG:6677', always_xy := true), 'EPSG:6677')"
con.execute(f"""
    CREATE TABLE survey AS
    SELECT measured_height AS peak, cal_height_m AS roof, {metres('GEOM')} AS g
    FROM read_parquet('{data}/plateau/*.parquet', union_by_name = true)
    WHERE measured_height > 0 AND cal_height_m > 0""")


def match(rows):
    """rows: (key, floors, GeoJSON) -> {key: height}; each footprint takes the record that covers most of it."""
    lines = os.path.join(data, 'plateau', 'footprints.ndjson')
    with open(lines, 'w') as f:
        for k, floors, geometry in rows:
            f.write(json.dumps({'k': str(k), 'floors': floors, 'g': json.dumps(geometry)}) + '\n')
    con.execute(f"""
        CREATE OR REPLACE TABLE footprint AS
        SELECT k, floors, {metres('ST_GeomFromGeoJSON(g)')} AS g
        FROM read_json('{lines}', format = 'newline_delimited', maximum_object_size = 100000000,
                       columns = {{k: 'VARCHAR', floors: 'INTEGER', g: 'VARCHAR'}})""")
    os.remove(lines)
    found = con.execute("""
        SELECT k, floors, peak, roof,
               ST_Area(ST_Intersection(f.g, s.g)) / greatest(ST_Area(f.g), 0.01) AS share
        FROM footprint f JOIN survey s ON ST_Intersects(f.g, s.g)
        QUALIFY row_number() OVER (PARTITION BY k ORDER BY share DESC, peak DESC) = 1""").fetchall()
    heights = {}
    bases = 0
    for k, floors, peak, roof, share in found:
        if share < MATCH:
            continue
        if peak - roof > 15 and peak > 1.6 * roof and floors and floors * FLOOR_M > roof:
            roof = floors * FLOOR_M
            bases += 1
        heights[k] = round(roof, 1)
    return heights, bases


def write(name, value, count, total, bases):
    json.dump(value, open(os.path.join(data, name), 'w'))
    print(f'{name}: {count} of {total} footprints matched, {bases} of them towers on a base, taken from their floors')


buildings = json.load(open(os.path.join(data, 'tokyo-buildings.json')))
whole = [b for b in buildings if b['kind'] == 'building']
heights, bases = match((b['id'], b.get('num_floors'), b['geometry']) for b in whole)
write('tokyo-plateau.json', heights, len(heights), len(whole), bases)

raw = json.load(open(os.path.join(data, 'tokyo-context-buildings.json')))
shape = lambda c: {'type': 'Polygon' if isinstance(c[0][0][0], (int, float)) else 'MultiPolygon', 'coordinates': c}
heights, bases = match((i, floors, shape(c)) for i, (_, floors, c) in enumerate(raw))
write('tokyo-context-plateau.json', [heights.get(str(i)) for i in range(len(raw))], len(heights), len(raw), bases)
