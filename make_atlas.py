"""Generate the sea-lane graph and vector coastline from public-domain Natural Earth 1:50m land.
Only needed to change the ports or coastline. Requires numpy, scipy and shapely 2.
"""
from pathlib import Path
import json, sys
from urllib.request import urlopen
import numpy as np
import shapely as geo
from shapely.geometry import shape
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra

base = Path(__file__).parent
url = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson'
data = Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else urlopen(url, timeout=60).read()
polys = [p for f in json.loads(data)['features'] for p in geo.get_parts(shape(f['geometry'])) if p.bounds[3]>-59]
# Use the same land for drawing and collision checks. Keep islands and narrow straits.
world = geo.set_precision(geo.MultiPolygon(polys).simplify(.036), .01)
geo.prepare(world)
coasts = [np.rint(np.array(p.exterior.coords).ravel()*100).astype(int).tolist() for p in world.geoms]
rows = [r.split() for r in (base/'ports.js').read_text().split('`')[1].splitlines() if r and not r.startswith('#')]
port_count = len(rows)
points = [(float(x),float(y)) for _,_,x,y,*_ in rows]

# Coastal turning points, wide ocean waypoints, and pilotage through narrow straits.
for margin, tolerance in [(.09,.12), (.45,.45)]:
    for poly in geo.get_parts(world.buffer(margin, quad_segs=2).simplify(tolerance)):
        if poly.area<.09: continue
        points.extend((round(x,2),round(y,2)) for x,y in poly.exterior.coords if -180<x<180 and -60<y<66)
points.extend((x,y) for x in range(-180,180,6) for y in range(-58,67,5))
points.extend([(-5.6,35.96),(-5.38,35.98),(-5.9,35.94),(1.5,50.92),(1.63,51.05),
 (10.94,55.63),(10.93,55.34),(11.1,54.68),(12.65,55.98),(12.62,56.05),
 (26.16,40.02),(26.36,40.13),(26.42,40.17),(26.56,40.26),(26.76,40.41),
 (29,41),(29.06,41.05),(29.07,41.12),(29.11,41.21),(29.17,41.27),
 (43.31,12.62),(43.38,12.53),(103.46,1.15),(103.65,1.14),(104.25,1.2),
 (99.2,4),(101.85,2.04),(105.8,-5.9),(130.97,33.93),(129.8,34.5),
 (135,34.26),(-67.3,-54.92),(-66.5,-55),(-65.1,-55.2),(-67,-56.45)])
points.extend([(12.8,55.53),(12.76,55.39),(12.74,55.2),(12.8,54.9),(13.46,54.87),(14.2,54.86),
 (26.22,40.04),(26.34,40.09),(26.5,40.23),(26.7,40.4),(26.85,40.47),(27.44,40.67),
 (14,44.15),(15.2,43.49),(16.55,42.56),(17.93,42.06),(18.89,41.49),(19.09,40.22),(19.3,39.64),
 (-122.45,48),(-122.61,48.18),(-122.8,48.29),(-123.02,48.24),(-123.39,48.29),(-124.18,48.37),
 (-124.8,48.45),(-125.32,48.32),(-122.94,48.44),(-122.83,48.74),(-123.2,48.89)])
points.extend([(29.51,60.06),(29.03,60.08),(27.7,60.01),(26.01,59.9),(-122.45,47.81),(-122.49,47.94),(-122.61,47.96),(-122.67,48.07),(-122.75,48.15),(-122.79,48.25)])
points = np.array(list(dict.fromkeys(points)))
wet = ~geo.intersects_xy(world,*points.T)
if not wet[:port_count].all():
    print("Move anchorages offshore:", [row[0] for row,ok in zip(rows,wet) if not ok])
    for i in np.where(~wet[:port_count])[0]:
        x,y=points[i]
        sea=np.array([(x+dx*.01,y+dy*.01) for dx in range(-25,26) for dy in range(-25,26)])
        sea=sea[~geo.intersects_xy(world,*sea.T)]
        print(rows[i][0],sea[np.argmin(np.linalg.norm(sea-points[i],axis=1))] if len(sea) else 'inland')
    sys.exit(1)
points=points[wet]
print('nodes', len(points),flush=True)
# Periodic longitude. Samples on both sides of the date line are adjacent.
extended=np.concatenate([points+[d,0] for d in (0,-360,360)])
def pairs(nodes,k):
    _, other=cKDTree(extended[nodes]).query(points,k)
    a=np.repeat(np.arange(len(points)),k)
    b=nodes[other.ravel()]%len(points)
    return np.column_stack([np.minimum(a,b),np.maximum(a,b)])
coarse=np.where((extended[:,0]%6==0)&((extended[:,1]+58)%5==0))[0]
edges=np.unique(np.concatenate([pairs(np.arange(len(extended)),48),pairs(coarse,10)]),axis=0)
a,b=edges.T
edges=edges[(a!=b)]
segments=points[edges].copy()
cross=np.abs(segments[:,1,0]-segments[:,0,0])>180
segments[cross,:,0]%=360
blocked = geo.intersects(world,geo.linestrings(segments))
blocked[cross] |= geo.intersects(world,geo.linestrings(segments[cross]-[360,0]))
edges=edges[~blocked]
a,b=edges.T
lon,lat=np.radians(points).T
h=np.sin((lat[a]-lat[b])/2)**2 + np.cos(lat[a])*np.cos(lat[b])*np.sin((lon[a]-lon[b])/2)**2
weights=6880.13*np.arcsin(np.sqrt(h))
graph=csr_matrix((weights,(a,b)),shape=(len(points),len(points)))
distance,previous=dijkstra(graph,directed=False,indices=np.arange(port_count),return_predecessors=True)
if not np.isfinite(distance[:,:port_count]).all():
    print('unreachable:', [r[0] for i,r in enumerate(rows) if not np.isfinite(distance[0,i])])
    sys.exit(1)
# Remove nodes and edges that are unused by shortest paths between ports.
needed=set()
for i in range(port_count):
    for j in range(i):
        u=j
        while u!=i:
            v=int(previous[i,u])
            needed.add(tuple(sorted((u,v))))
            u=v
used=sorted(set(i for edge in needed for i in edge))
ids={n:i for i,n in enumerate(used)}
out={'shore':coasts,'ports':port_count,'points':points[used].tolist(),
     'lanes':[[ids[a],ids[b]] for a,b in sorted(needed)]}
print('used',len(used),'lanes',len(needed),'max nm',distance[:,:port_count].max())
for p,q in [('里斯本','广州'),('伊斯坦布尔','敖德萨'),('雅典','伊斯坦布尔'),('巴拿马城','波托韦洛'),('哥本哈根','伦敦'),('马六甲','马尼拉'),('悉尼','瓦尔帕莱索'),('上海','旧金山'),('纽约','魁北克')]:
    i,j=([r[0] for r in rows].index(x) for x in (p,q))
    print(p,q,round(distance[i,j]))
(base/'atlas.js').write_text('// Generated by make_atlas.py · Natural Earth, public domain.\nconst atlas='+json.dumps(out,separators=(',',':'))+'\n')
