"""Build the map layers in public/data/geo from open data downloads.

Sources (downloaded once into RAW, see README in this folder):
  - Gemeente Den Haag open data (den-haag-opendata.opendatasoft.com): districts, neighbourhoods,
    parking areas, environmental zone, dog areas, protected cityscapes, municipal monuments,
    archaeology, SGH green, main tree structure, geology, soil quality, groundwater wells,
    libraries, pools, district offices, public toilets, permits register (horeca, night, business).
  - CBS / PDOK: municipality outline.
  - RCE / PDOK: national monuments (points).
  - OpenStreetMap (via OpenFreeMap vector tiles): town hall, hospitals, GGD, garages,
    waste drop-off points, work squares, pool names.

Layers marked demo=True are made for the prototype: the geometry is real (districts or
neighbourhoods), the rule attached to it is an example. The app shows them as demo data.

Usage: python3 scripts/build-geo.py <raw-dir> <out-dir>
"""
import csv, json, math, os, sys, statistics
from collections import defaultdict

RAW, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
DH = os.path.join(RAW, 'dh')


def load(path):
    with open(path, encoding='utf-8-sig') as f:
        return json.load(f)


def feats(name):
    return [f for f in load(os.path.join(DH, name))['features'] if f.get('geometry')]


# ---- geometry helpers ------------------------------------------------------
def rnd(c, n=5):
    return [round(c[0], n), round(c[1], n)]


def dp(points, tol):
    """Douglas-Peucker on [lng, lat] (tolerance in degrees, lat-corrected)."""
    if len(points) < 4:
        return points
    k = math.cos(math.radians(52.08))

    def dist(p, a, b):
        ax, ay, bx, by, px, py = a[0] * k, a[1], b[0] * k, b[1], p[0] * k, p[1]
        dx, dy = bx - ax, by - ay
        if dx == 0 and dy == 0:
            return math.hypot(px - ax, py - ay)
        t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
        return math.hypot(px - (ax + t * dx), py - (ay + t * dy))

    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        i, j = stack.pop()
        best, idx = 0, None
        for m in range(i + 1, j):
            d = dist(points[m], points[i], points[j])
            if d > best:
                best, idx = d, m
        if idx is not None and best > tol:
            keep[idx] = True
            stack += [(i, idx), (idx, j)]
    return [p for p, kp in zip(points, keep) if kp]


def simplify_ring(ring, tol):
    r = dp(ring, tol)
    if len(r) < 4:
        return None
    out = []
    for p in r:
        q = rnd(p)
        if not out or q != out[-1]:
            out.append(q)
    if out[0] != out[-1]:
        out.append(out[0])
    return out if len(out) >= 4 else None


def simplify(geom, tol=0.00002):
    t = geom['type']
    if t == 'Point':
        return {'type': 'Point', 'coordinates': rnd(geom['coordinates'], 6)}
    if t == 'Polygon':
        rings = [simplify_ring(r, tol) for r in geom['coordinates']]
        if not rings[0]:
            return None
        return {'type': 'Polygon', 'coordinates': [r for r in rings if r]}
    if t == 'MultiPolygon':
        polys = []
        for poly in geom['coordinates']:
            rings = [simplify_ring(r, tol) for r in poly]
            if rings[0]:
                polys.append([r for r in rings if r])
        if not polys:
            return None
        return {'type': 'MultiPolygon', 'coordinates': polys} if len(polys) > 1 else {'type': 'Polygon', 'coordinates': polys[0]}
    if t == 'LineString':
        return {'type': 'LineString', 'coordinates': [rnd(p) for p in dp(geom['coordinates'], tol)]}
    return None


def polys_of(geom):
    if geom['type'] == 'Polygon':
        return [geom['coordinates']]
    if geom['type'] == 'MultiPolygon':
        return geom['coordinates']
    return []


def in_ring(pt, ring):
    x, y = pt
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def contains(geom, pt):
    for poly in polys_of(geom):
        if in_ring(pt, poly[0]) and not any(in_ring(pt, h) for h in poly[1:]):
            return True
    return False


def centroid(geom):
    ring = max((p[0] for p in polys_of(geom)), key=len)
    xs = [p[0] for p in ring]
    ys = [p[1] for p in ring]
    return [sum(xs) / len(xs), sum(ys) / len(ys)]


def meters(a, b):
    k = math.cos(math.radians(52.08))
    return math.hypot((a[0] - b[0]) * 111320 * k, (a[1] - b[1]) * 110540)


def fc(features):
    return {'type': 'FeatureCollection', 'features': features}


def write(name, features):
    path = os.path.join(OUT, name + '.json')
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(fc(features), f, ensure_ascii=False, separators=(',', ':'))
    print(f'{name:22s} {len(features):5d} features  {os.path.getsize(path) / 1024:7.0f} KB')


def feature(geom, props, fid=None):
    f = {'type': 'Feature', 'geometry': geom, 'properties': {k: v for k, v in props.items() if v not in (None, '', 'None')}}
    if fid is not None:
        f['id'] = fid
    return f


def clean(s):
    if s is None:
        return None
    s = str(s).strip()
    return None if s in ('', 'None') else s


# ---- municipality, districts, wijken, buurten ------------------------------
gem = next(f for f in load(os.path.join(RAW, 'g.json'))['features'] if f['properties'].get('water') == 'NEE')
boundary = simplify(gem['geometry'], 0.00006)
write('boundary', [feature(boundary, {'name': "'s-Gravenhage"})])

districts = []
for f in feats('stadsdelen.geojson'):
    p = f['properties']
    districts.append(feature(simplify(f['geometry'], 0.00003), {'name': p['stadsdeelnaam'], 'code': str(int(float(p['stadsdeelcode'])))}))
district_by_code = {d['properties']['code']: d['properties']['name'] for d in districts}
write('districts', districts)

wijk_info = {}
wijken = []
for f in feats('wijken.geojson'):
    p = f['properties']
    code = str(int(float(p['wijkcode'])))
    dname = district_by_code[str(int(float(p['stadsdeelcode'])))]
    wijk_info[code] = (p['wijknaam'], dname)
    wijken.append(feature(simplify(f['geometry'], 0.00003), {'name': p['wijknaam'], 'district': dname}))
write('wijken', wijken)

buurten = []
for f in feats('buurten.geojson'):
    p = f['properties']
    wname, dname = wijk_info[str(int(float(p['wijkcode'])))]
    buurten.append(feature(simplify(f['geometry'], 0.00002), {'name': p['buurtnaam'], 'wijk': wname, 'district': dname}))
write('neighbourhoods', buurten)
buurt_geom = {b['properties']['name']: b['geometry'] for b in buurten}


def where(pt):
    for b in buurten:
        if contains(b['geometry'], pt):
            return b['properties']
    return None


def in_city(pt):
    return contains(boundary, pt)


# ---- parking -----------------------------------------------------------------
def parking(name, out, kind):
    rows = []
    for f in feats(name):
        p = f['properties']
        g = simplify(f['geometry'], 0.00002)
        if g:
            rows.append(feature(g, {'code': p.get('code'), 'name': clean(p.get('naam')), 'hours': clean(p.get('werkingstijden')), 'kind': kind}))
    write(out, rows)


parking('parkeervergunninggebieden.geojson', 'parking-permit', 'permit')
parking('parkeertariefgebieden.geojson', 'parking-paid', 'paid')

# Environmental zone
write('environmental-zone', [feature(simplify(f['geometry'], 0.00002), {'name': f['properties']['naam']}) for f in feats('milieuzonedenhaag.geojson')])

# Dog areas
dogs = []
for f in feats('hondengebieden.geojson'):
    p = f['properties']
    kind = clean(p.get('soort'))
    if not kind or f['geometry']['type'] == 'LineString':
        continue
    g = simplify(f['geometry'], 0.00001)
    if g:
        dogs.append(feature(g, {'kind': kind, 'name': clean(p.get('omschr')), 'street': clean(p.get('straatnaam'))}))
write('dog-areas', dogs)

# ---- demo rule areas (real geometry, example rule) --------------------------
DAYS = {'Centrum': 'Monday', 'Laak': 'Monday', 'Segbroek': 'Tuesday', 'Scheveningen': 'Tuesday', 'Loosduinen': 'Wednesday', 'Escamp': 'Thursday', 'Haagse Hout': 'Friday', 'Leidschenveen-Ypenburg': 'Friday'}
CONTAINERS = {'Centrum': 'Underground containers', 'Laak': 'Underground containers', 'Escamp': 'Underground containers'}
waste = []
for d in districts:
    n = d['properties']['name']
    waste.append(feature(d['geometry'], {'name': f'Collection area {n}', 'district': n, 'bulky': DAYS[n], 'residual': CONTAINERS.get(n, 'Wheelie bins (minicontainers)'), 'demo': 1}))
write('waste-areas', waste)

NORMS = {'Centrum': ('A', 'Centre', '0.5 per home'), 'Laak': ('B', 'Inner ring', '0.8 per home'), 'Segbroek': ('B', 'Inner ring', '0.8 per home'), 'Scheveningen': ('B', 'Inner ring', '0.8 per home'), 'Haagse Hout': ('B', 'Inner ring', '0.8 per home'), 'Escamp': ('C', 'Outer area', '1.1 per home'), 'Loosduinen': ('C', 'Outer area', '1.1 per home'), 'Leidschenveen-Ypenburg': ('C', 'Outer area', '1.2 per home')}
write('parking-norms', [feature(d['geometry'], {'name': f"Norm area {NORMS[d['properties']['name']][0]} · {NORMS[d['properties']['name']][1]}", 'zone': NORMS[d['properties']['name']][0], 'norm': NORMS[d['properties']['name']][2], 'district': d['properties']['name'], 'demo': 1}) for d in districts])

CAMERA = ['Kortenbos', 'Voorhout', 'Zuidwal', 'Uilebomen', 'Schildersbuurt-West', 'Schildersbuurt-Noord', 'Schildersbuurt-Oost', 'Transvaalkwartier-Noord', 'Transvaalkwartier-Midden', 'Scheveningen Badplaats', 'Rivierenbuurt-Noord', 'Laakhaven-West']
write('camera', [feature(buurt_geom[n], {'name': f'Camera surveillance {n}', 'buurt': n, 'since': '2022', 'demo': 1}) for n in CAMERA if n in buurt_geom])

FIRE = ['Scheveningen Badplaats', 'Duindorp', 'Kijkduin', 'Kortenbos', 'Voorhout', 'Uilebomen', 'Zuidwal']
write('fireworks', [feature(buurt_geom[n], {'name': f'Fireworks-free zone {n}', 'buurt': n, 'demo': 1}) for n in FIRE if n in buurt_geom])

# ---- places ------------------------------------------------------------------
pois = load(os.path.join(RAW, 'pois.json'))
places = []


def add_place(cat, name, lng, lat, **extra):
    pt = [lng, lat]
    if not in_city(pt):
        return
    w = where(pt)
    props = {'cat': cat, 'name': name, 'buurt': w and w['name'], 'district': w and w['district'], **extra}
    places.append(feature({'type': 'Point', 'coordinates': rnd(pt, 6)}, props, len(places) + 1))


th = next(p for p in pois if p['name'] == 'Stadhuis Den Haag')
add_place('townhall', 'City Hall (Stadhuis)', th['lng'], th['lat'], address='Spui 70', source='OpenStreetMap')

for f in feats('stadsdeelkantoren-den-haag1.geojson'):
    p = f['properties']
    lng, lat = f['geometry']['coordinates']
    w = where([lng, lat])
    addr = f"{p['OpenbareRu']} {p['Huisnummer']}"
    add_place('office', f"District office {w['district'] if w else ''}".strip(), lng, lat, address=addr, source='Gemeente Den Haag')

for p in pois:
    n = p['name'] or ''
    if n in ('Werkplein Haaglanden', 'Servicepunt Arbeid Den Haag'):
        add_place('work', n, p['lng'], p['lat'], source='OpenStreetMap')

for f in feats('openbarebibliotheken.geojson'):
    p = f['properties']
    lng, lat = f['geometry']['coordinates']
    name = p['naam'] if p['naam'].startswith('Centrale') else f"Library {p['naam']}"
    add_place('library', name, lng, lat, address=f"{p['straat']} {int(float(p['hnr']))}", source='Gemeente Den Haag')

pool_pois = [p for p in pois if p['class'] in ('swimming_pool', 'sports_centre') and p['name'] and any(k in p['name'].lower() for k in ('zwem', 'bad', 'thor'))]
for f in feats('zwembaden-den-haag1.geojson'):
    p = f['properties']
    pt = f['geometry']['coordinates']
    near = min(pool_pois, key=lambda q: meters(pt, [q['lng'], q['lat']]))
    name = near['name'] if meters(pt, [near['lng'], near['lat']]) < 900 else f"Swimming pool {p['OpenbareRu']}"
    add_place('pool', name, pt[0], pt[1], address=f"{p['OpenbareRu']} {p['Huisnummer']}", source='Gemeente Den Haag')

for p in pois:
    n = p['name'] or ''
    if p['class'] == 'parking' and ('parkeergarage' in n.lower() or n.lower().endswith('garage') or 'q-park' in n.lower()):
        add_place('garage', n, p['lng'], p['lat'], source='OpenStreetMap')
    if p['class'] == 'hospital' and p['subclass'] == 'hospital' and 'GGD' not in n and not any(q['properties']['name'] == n for q in places):
        add_place('hospital', n, p['lng'], p['lat'], source='OpenStreetMap')
    if 'GGD Haaglanden' == n:
        add_place('ggd', n, p['lng'], p['lat'], address='Westeinde 128', source='OpenStreetMap')
    if p['class'] == 'recycling' and 'brengstation' in n.lower() and 'Avalex' not in n:
        add_place('dropoff', n, p['lng'], p['lat'], source='OpenStreetMap')

for f in feats('openbaretoiletten.geojson'):
    p = f['properties']
    lng, lat = f['geometry']['coordinates']
    add_place('toilet', clean(p.get('omschrijving')) or 'Public toilet', lng, lat, address=clean(p.get('adres')), wheelchair=clean(p.get('rolstoel_toegankelijk')), hours=clean(p.get('openingstijden')), source='Gemeente Den Haag')

write('places', places)

# ---- heritage & archaeology --------------------------------------------------
cityscapes = []
for f in feats('beschermdestadsgezichten.geojson'):
    g = simplify(f['geometry'], 0.00002)
    c = centroid(g)
    w = where(c)
    kind = f['properties']['type']
    cityscapes.append(feature(g, {'name': f"Protected cityscape {w['name'] if w else ''}".strip(), 'kind': 'National' if kind.startswith('Rijks') else 'Municipal'}))
write('cityscapes', cityscapes)

mon = []
for f in load(os.path.join(RAW, 'monuments_raw.json'))['features']:
    p = f['properties']
    if p['namespace'] != 'nlps-rijksmonumenten' or f['geometry']['type'] != 'Point':
        continue
    pt = f['geometry']['coordinates'][:2]
    if not in_city(pt):
        continue
    num = p['ci_citation'].rsplit('/', 1)[-1]
    mon.append(feature({'type': 'Point', 'coordinates': rnd(pt, 6)}, {'kind': 'National monument', 'nr': num, 'name': clean(p.get('text'))}))
for f in feats('gemeentelijkemonumenten.geojson'):
    p = f['properties']
    c = centroid(f['geometry'])
    desc = clean(p.get('omschrijving')) or ''
    desc = desc.replace('Plaatsing in het gemeentelijke monumentenregister: ', '')
    mon.append(feature({'type': 'Point', 'coordinates': rnd(c, 6)}, {'kind': 'Municipal monument', 'nr': clean(p.get('registernummer')), 'name': desc[:80] or None, 'since': clean(p.get('datum_inwerking'))}))
write('monuments', mon)

write('archaeology', [feature(simplify(f['geometry'], 0.00002), {'kind': 'Archaeological value' if 'waarde' in f['properties']['soort'] else 'Archaeological expectation'}) for f in feats('archeologischewaarden.geojson')])

# ---- green & trees ------------------------------------------------------------
green = []
for f in feats('sghgroengebieden.geojson'):
    p = f['properties']
    if f['geometry']['type'] == 'LineString' or p.get('sgh') != 'Ja':
        continue
    g = simplify(f['geometry'], 0.00002)
    if g and in_city(centroid(g)):
        green.append(feature(g, {'name': clean(p.get('naam')), 'kind': clean(p.get('type_sgh_gebied'))}))
write('green', green)

trees = []
for f in feats('ecobomenrijen.geojson'):
    p = f['properties']
    g = simplify(f['geometry'], 0.00001)
    if g:
        trees.append(feature(g, {'street': clean(p.get('beheergebieden_omsc')), 'buurt': clean(p.get('buurt_omsc')), 'status': {'Bestaand': 'Existing', 'Ambitiepotentie': 'Planned', 'Knelpunten': 'Bottleneck'}.get(p.get('potentie'), p.get('potentie'))}))
write('trees', trees)

# ---- soil & groundwater -------------------------------------------------------
geo = []
for f in feats('geologie.geojson'):
    p = f['properties']
    g = simplify(f['geometry'], 0.00004)
    if g:
        geo.append(feature(g, {'unit': p['eenheid_txt'].replace(',', '.'), 'legend': p['legend_krt'].split(': ', 1)[-1]}))
write('geology', geo)

sq = []
for f in feats('bodemkwaliteitskaart.geojson'):
    p = f['properties']
    g = simplify(f['geometry'], 0.00003)
    if g:
        sq.append(feature(g, {'zone': clean(p.get('zone_bg')), 'quality': clean(p.get('kwalit_bg')), 'use': clean(p.get('toep_bg'))}))
write('soil-quality', sq)

wells = defaultdict(list)
with open(os.path.join(DH, 'peil.csv'), encoding='utf-8-sig') as f:
    for row in csv.DictReader(f, delimiter=';'):
        try:
            lat, lng = [float(x) for x in row['geo_point_2d'].split(',')]
            gw = float(row['waterstand_nap'])
            street = float(row['straathoogte']) if row['straathoogte'] else None
        except (ValueError, KeyError):
            continue
        if not (-8 < gw < 15):
            continue
        wells[row['peilbuisid']].append((row['inspectiedatum'][:10], gw, street, lng, lat, row['straatnaam_omsc']))
wl = []
for wid, ms in wells.items():
    ms.sort()
    gws = [m[1] for m in ms]
    streets = [m[2] for m in ms if m[2] is not None and -8 < m[2] < 30]
    last = ms[-1]
    pt = [last[3], last[4]]
    if not in_city(pt) or len(ms) < 2:
        continue
    surf = statistics.median(streets) if streets else None
    props = {'id': wid, 'street': last[5], 'gw': round(statistics.mean(gws), 2), 'low': round(min(gws), 2), 'high': round(max(gws), 2), 'n': len(ms), 'last': last[0], 'lastGw': round(last[1], 2)}
    if surf is not None:
        props['surface'] = round(surf, 2)
        props['depth'] = round(surf - statistics.mean(gws), 2)
    wl.append(feature({'type': 'Point', 'coordinates': rnd(pt, 6)}, props))
write('wells', wl)

# ---- permits with a location ---------------------------------------------------
TYPES = {
    'Drank- en horeca vergunning': ('horeca', 'Horeca licence (alcohol)'),
    'Nachtontheffing Sluitingstijden': ('night', 'Night exemption (closing time)'),
    'APV vergunning art. 2.28': ('business', 'Business activity permit (exploitatievergunning)'),
}
permits = []
for f in feats('vergunningen.geojson'):
    p = f['properties']
    t = TYPES.get(p['type_omschrijving'])
    if not t or p['status'] != 'Verleend':
        continue
    pt = f['geometry']['coordinates']
    if not in_city(pt):
        continue
    addr = ' '.join(str(x) for x in [clean(p.get('straatnaam')), p.get('huisnummer'), clean(p.get('huisletter'))] if x not in (None, ''))
    permits.append(feature({'type': 'Point', 'coordinates': rnd(pt, 6)}, {
        'type': t[0], 'label': t[1], 'name': clean(p.get('omschrijving')), 'detail': clean(p.get('aardaanvraag_omschrijving')),
        'address': addr or None, 'date': clean(p.get('datum_beschikking')) or clean(p.get('datum_indiening')), 'nr': clean(p.get('dossiernr')),
    }, len(permits) + 1))
write('permits', permits)
