"""The lab's own train, built from nothing: a car with a lofted nose, a middle car, and one 24 m viaduct span.
Run:  python3 tools/blender/train.py [preview.png]     (needs `pip install bpy`)
Writes public/lab/train.glb. Metres; the car runs along +X, rails at z = 0. No operator's livery or logo."""
import bpy, bmesh, math, os, sys, random
from mathutils import Vector
random.seed(7); HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../public/lab/train.glb')
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def mat(n, c, metal=0., rough=.5, emit=0., alpha=1.):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = emit
    if alpha < 1: b.inputs['Alpha'].default_value = alpha
    return m
M = {k: mat(k, *v) for k, v in {
 'paint': ((.95, .52, .015), 0, .22), 'pearl': ((.83, .84, .82), .1, .25), 'visor': ((.006, .008, .011), .2, .06), 'glass': ((.02, .035, .04), .0, .04, 0, .30), 'black': ((.012, .013, .015), .1, .5),
 'steel': ((.42, .44, .46), 1, .32), 'dark': ((.05, .053, .058), .6, .55), 'lamp': ((1, .93, .80), 0, .4, 9), 'tail': ((1, .02, .01), 0, .4, 5), 'cabin': ((1, .80, .55), 0, .5, 3.2), 'sign': ((1, .42, .04), 0, .5, 5),
 'seat': ((.02, .26, .33), 0, .6), 'floor': ((.16, .17, .18), 0, .7), 'lining': ((.72, .70, .66), 0, .6), 'pole': ((.95, .55, .04), .3, .3), 'skin': ((.34, .17, .09), 0, .7), 'cloth': ((.10, .13, .20), 0, .8), 'cloth2': ((.45, .12, .07), 0, .8), 'cloth3': ((.62, .58, .50), 0, .8),
 'concrete': ((.36, .35, .33), 0, .85), 'rail': ((.55, .50, .46), 1, .25), 'sleeper': ((.22, .21, .20), 0, .9)}.items()}
def obj(name, bm, mats, smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    for m in mats: me.materials.append(M[m])
    for p in me.polygons: p.use_smooth = smooth
    return o
def box(x0, x1, y0, y1, z0, z1, m, bev=.015, parts=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); 
    for v in bm.verts: v.co = Vector(((x0+x1)/2 + v.co.x*(x1-x0), (y0+y1)/2 + v.co.y*(y1-y0), (z0+z1)/2 + v.co.z*(z1-z0)))
    b = min(bev, min(x1-x0, y1-y0, z1-z0)*.3)
    if b > .002: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=2, affect='EDGES', profile=.7)
    o = obj('b', bm, [m]); parts.append(o); return o
def cyl(a, b, r, m, n=16, parts=None):
    a, b = Vector(a), Vector(b); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=(b-a).length)
    q = (b-a).to_track_quat('Z', 'Y'); 
    for v in bm.verts: v.co = q @ v.co + (a+b)/2
    o = obj('c', bm, [m]); parts.append(o); return o
def ball(c, r, m, s=(1,1,1), parts=None):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=r)
    for v in bm.verts: v.co = Vector((v.co.x*s[0], v.co.y*s[1], v.co.z*s[2])) + Vector(c)
    parts.append(obj('s', bm, [m]))

L, HW, TOP = 21.0, 1.46, 3.78
# half profile, bottom to top: (half width, height)
PRO = [(1.10,.34),(1.30,.42),(1.42,.62),(1.45,.95),(1.46,1.12),(1.46,1.24),(1.46,1.50),(1.455,1.60),(1.45,2.10),(1.43,2.60),(1.42,2.70),(1.39,2.95),(1.32,3.18),(1.19,3.40),(.98,3.57),(.70,3.69),(.36,3.76),(0,3.78)]
RING = [(w, z) for w, z in PRO] + [(-w, z) for w, z in reversed(PRO[:-1])]
WZ = (7, 9)  # rows of the window band
MATS = ['paint','pearl','visor','glass','black','lamp','tail','sign','dark']; MI = {m:i for i, m in enumerate(MATS)}
def car(name, nose):
    parts = []; doors = [4.4, 10.5, 16.6] if not nose else [4.4, 10.3, 15.2]; N = 4.6 if nose else 0
    xs = {0., L}; xs |= {round(i*.7, 3) for i in range(31)}
    for d in doors: xs = {x for x in xs if abs(x-d) > 1.02} | {d-1.0, d-.94, d-.02, d+.02, d+.94, d+1.0, d-.72, d-.2, d+.2, d+.72}
    if nose: xs = {x for x in xs if x < L-N} | {L-N*math.pow(1-i/22, 1.55) for i in range(23)}
    xs = sorted(xs); bm = bmesh.new(); rows = []
    for x in xs:
        d = (L-x)/N if nose else 1; row = []
        for w, z in RING:
            if d < 1:
                q = 1-d; h = (z-.34)/(TOP-.34)
                top = 1-.80*math.pow(q, 2.5); width = math.pow(max(1-math.pow(q, 3.0), 0), 1/2.4)*.86+.14*(1-q); low = .34+.26*math.pow(q, 3)
                zz = low+(z-.34)*(top*(TOP-.34)-(low-.34))/(TOP-.34); ww = w*width*(1-.10*q*h); row.append(bm.verts.new((x, ww, zz)))
            else: row.append(bm.verts.new((x, w, z)))
        rows.append(row)
    n = len(RING); half = len(PRO)-1
    for i in range(len(xs)-1):
        xm = (xs[i]+xs[i+1])/2; door = next((dd for dd in doors if abs(xm-dd) < 1.0), None)
        for j in range(n-1):
            k = j if j < half else n-2-j; f = bm.faces.new((rows[i][j], rows[i+1][j], rows[i+1][j+1], rows[i][j+1])); zc = f.calc_center_median().z
            m = 'black' if k < 1 else 'paint' if k < 4 else 'pearl' if k < 7 else 'pearl' if k < 11 else 'pearl'
            if k == 4: m = 'black'
            if 5 <= k <= 6: m = 'pearl'
            if door is not None:
                e = abs(xm-door)
                m = 'black' if (e < .021 or e > .94) and 2 <= k <= 10 else 'paint' if 2 <= k <= 10 else m
                if WZ[0]-1 <= k < WZ[1] and .2 < e < .72: m = 'glass'
            elif WZ[0] <= k < WZ[1] and .5 < xm < L-N-(.4 if nose else .5): m = 'glass' if all(abs(xm-p) > .0 for p in [0]) else m
            if nose and xm > L-N:
                q = (xm-(L-N))/N
                if k >= 6 and (q > .30 or k >= 9 and q > .12+.02*(k-9)) : m = 'visor'
                elif WZ[0] <= k < WZ[1]+1: m = 'visor'
                elif k in (4,): m = 'black'
                elif k == 5 and q > .42: m = 'lamp'
                elif k >= 9 and q > .0: m = 'pearl'
                if k in (1, 2, 3) : m = 'paint'
            f.material_index = MI[m]
    # front cap (closes the very small opening at the tip) and the end walls
    for r, mm in ((rows[0], 'black'), (rows[-1], 'visor' if nose else 'black')):
        try: f = bm.faces.new(r if r is rows[-1] else list(reversed(r))); f.material_index = MI[mm]
        except ValueError: pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # windows: rounded-looking black gasket, glass set back into it
    g = [f for f in bm.faces if f.material_index == MI['glass']]
    seen = set(); 
    for f0 in g:
        if f0 in seen: continue
        reg = []; st = [f0]; seen.add(f0)
        while st:
            f = st.pop(); reg.append(f)
            for e in f.edges:
                for q in e.link_faces:
                    if q not in seen and q.material_index == MI['glass'] and (abs(q.calc_center_median().x - f0.calc_center_median().x) < 1.8): seen.add(q); st.append(q)
        r = bmesh.ops.inset_region(bm, faces=reg, thickness=.055, depth=-.035, use_even_offset=True)
        for f in r['faces']: f.material_index = MI['black']
    body = obj(name+'_body', bm, MATS)
    parts.append(body); P = dict(parts=parts)
    # inside: floor, ceiling light, seats facing across the aisle, poles, people
    end = L-N-.2 if nose else L-.15
    box(.15, end, -1.30, 1.30, .98, 1.04, 'floor', 0, **P); box(.15, end, -1.2, 1.2, 2.98, 3.02, 'lining', 0, **P)
    for y in (-.62, .62): box(.4, end-.3, y-.07, y+.07, 2.93, 2.975, 'cabin', .01, **P)
    if nose: box(end-.05, end, -1.25, 1.25, 1.04, 2.98, 'lining', 0, **P)
    edges = [.3]+[v for d in doors for v in (d-1.15, d+1.15)]+[end-.3]
    for a, b in zip(edges[::2], edges[1::2]):
        if b-a < .9: continue
        for s in (-1, 1):
            k = int((b-a)/.52)
            for i in range(k):
                x = a+.04+i*(b-a)/k; w = (b-a)/k-.05
                box(x, x+w, min(s*.88, s*1.34), max(s*.88, s*1.34), 1.40, 1.48, 'seat', .03, **P); box(x, x+w, min(s*1.28, s*1.36), max(s*1.28, s*1.36), 1.44, 1.92, 'seat', .03, **P)
                if random.random() < .42: person(x+w/2, s*1.04, 1.46, True, -s, P)
        for x in (a, b): cyl((x, .84, 1.04), (x, .84, 2.95), .018, 'pole', 8, **P); cyl((x, -.84, 1.04), (x, -.84, 2.95), .018, 'pole', 8, **P)
        for y in (-.5, .5): cyl((a, y, 2.55), (b, y, 2.55), .016, 'pole', 8, **P)
    for d in doors:
        cyl((d, 0, 1.04), (d, 0, 2.95), .02, 'pole', 8, **P)
        for i in range(random.choice([1, 2, 2, 3])): person(d+random.uniform(-.7, .7), random.uniform(-.75, .75), 1.04, False, random.choice((-1, 1)), P)
        for s in (-1, 1): box(d-.45, d+.45, s*1.435-.008, s*1.435+.008, 2.77, 2.89, 'sign', .004, **P); box(d-1.0, d+1.0, min(s*1.40, s*1.53), max(s*1.40, s*1.53), .98, 1.03, 'steel', .01, **P)
    # roof: cooling units, ducts, aerial
    for x in ((3.0, 8.2, 13.2) if nose else (3.2, 10.4, 17.6)):
        box(x-1.15, x+1.15, -.62, .62, 3.70, 3.97, 'pearl', .05, **P)
        for i in range(9): box(x-1.0+i*.24, x-.94+i*.24, -.5, .5, 3.965, 3.985, 'dark', 0, **P)
    for y in (-.86, .86): box(.6, end-.4, y-.05, y+.05, 3.60, 3.70, 'dark', .01, **P)
    # below: equipment boxes and two bogies
    for a, b in ((5.3, 7.6), (7.8, 9.0), (9.3, 12.0), (12.3, 14.4)): box(a, b, -1.25, 1.25, .22, .62, 'dark', .03, **P); box(a+.1, b-.1, -1.27, 1.27, .30, .52, 'black', .01, **P)
    for c in (3.0, L-(4.9 if nose else 3.0)):
        for s in (-1, 1):
            box(c-1.55, c+1.55, min(s*.92, s*1.06), max(s*.92, s*1.06), .34, .56, 'dark', .04, **P); box(c-.35, c+.35, min(s*.95, s*1.15), max(s*.95, s*1.15), .22, .42, 'steel', .03, **P)
            for x in (c-1.1, c+1.1):
                cyl((x, s*.66, .42), (x, s*.80, .42), .42, 'steel', 32, **P); cyl((x, s*.80, .42), (x, s*.84, .42), .30, 'dark', 24, **P); cyl((x, s*.84, .42), (x, s*1.12, .42), .11, 'steel', 16, **P)
                for i in range(5): cyl((x+.30, s*.99, .42+i*.05), (x+.30, s*.99, .445+i*.05), .075, 'black', 12, **P)
        for x in (c-1.1, c+1.1): cyl((x, -.7, .42), (x, .7, .42), .08, 'steel', 12, **P)
    for i in range(5): box(-.36+i*.075, -.31+i*.075, -1.22, 1.22, .62, 3.40, 'black', .02, **P)  # gangway bellows
    if nose:
        for s in (-1, 1): box(L-N*.36, L-N*.24, min(s*.98, s*1.16), max(s*.98, s*1.16), 1.02, 1.06, 'tail', .01, **P)
        box(L-.9, L+.12, -.16, .16, .44, .60, 'dark', .04, **P)
    return join(name, parts)
def person(x, y, z, sit, face, P):
    c = random.choice(['cloth', 'cloth', 'cloth2', 'cloth3', 'seat']); s = random.uniform(.93, 1.05); hair = random.choice(['black', 'cloth3', 'cloth2', 'black'])
    if sit:
        ball((x, y-face*.08, z+.36*s), .20, c, (.95, .62, 1.5), **P); cyl((x-.09, y, z+.08), (x-.09, y+face*.42, z+.08), .075, 'cloth', 8, **P); cyl((x+.09, y, z+.08), (x+.09, y+face*.42, z+.08), .075, 'cloth', 8, **P); h = z+.80*s; yy = y-face*.06
    else:
        cyl((x-.08, y, z), (x-.07, y, z+.85*s), .075, 'cloth', 8, **P); cyl((x+.08, y, z), (x+.07, y, z+.85*s), .075, 'cloth', 8, **P); ball((x, y, z+1.12*s), .20, c, (1.0, .66, 1.65), **P); h = z+1.60*s; yy = y
        cyl((x+.2, y, z+1.32*s), (x+.14, y+face*.16, z+1.06*s), .045, c, 8, **P)
    ball((x, yy, h), .108, 'skin', (.88, .95, 1.12), **P); ball((x, yy-face*.022, h+.03), .118, hair, (.92, .96, 1.05), **P)
def join(name, parts):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    md = o.modifiers.new('n', 'EDGE_SPLIT'); md.split_angle = math.radians(38); return o
def span():
    parts = []; P = dict(parts=parts); S = 24.0
    bm = bmesh.new(); prof = [(-2.6,-.75),(-4.7,-.42),(-4.7,.32),(-4.45,.32),(-4.45,-.30),(4.45,-.30),(4.45,.32),(4.7,.32),(4.7,-.42),(2.6,-.75),(2.0,-2.3),(-2.0,-2.3)]
    a = [bm.verts.new((0.03, y, z)) for y, z in prof]; b = [bm.verts.new((S-.03, y, z)) for y, z in prof]
    for i in range(len(prof)): j = (i+1) % len(prof); bm.faces.new((a[i], b[i], b[j], a[j]))
    bm.faces.new(a); bm.faces.new(list(reversed(b))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); parts.append(obj('deck', bm, ['concrete'], False))
    for t in (-2.15, 2.15):
        for r in (-.72, .72): box(0, S, t+r-.035, t+r+.035, -.10, 0, 'rail', .008, **P); box(0, S, t+r-.075, t+r+.075, -.16, -.12, 'rail', 0, **P)
        for i in range(34): box(i*.7+.2, i*.7+.45, t-1.15, t+1.15, -.29, -.155, 'sleeper', .012, **P)
        box(0, S, t+(1.28 if t > 0 else -1.36), t+(1.36 if t > 0 else -1.28), -.02, .08, 'steel', .01, **P)
    for s in (-1, 1):
        for i in range(12): cyl((i*2+1, s*4.57, .32), (i*2+1, s*4.57, 1.25), .025, 'steel', 8, **P)
        for z in (.62, .93, 1.25): cyl((0, s*4.57, z), (S, s*4.57, z), .02, 'steel', 8, **P)
        box(0, S, min(s*4.05, s*4.35), max(s*4.05, s*4.35), -.3, -.12, 'dark', .02, **P); box(0, S, min(s*4.44, s*4.42), max(s*4.44, s*4.42), .20, .235, 'cabin', 0, **P)
    box(-1.3, 1.3, -2.7, 2.7, -3.3, -2.3, 'concrete', .12, **P)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=1.35, radius2=1.15, depth=30)
    for v in bm.verts: v.co.z -= 18
    parts.append(obj('pier', bm, ['concrete'])); return join('span', parts)
A = car('lead', True); B = car('mid', False); C = span()
tri = lambda o: sum(len(p.vertices)-2 for p in o.data.polygons)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_apply=True, export_texcoords=False)
print('TRIS', {o.name: tri(o) for o in (A, B, C)}, 'KB', os.path.getsize(OUT)//1024)
if len(sys.argv) > 1:
    A.location = (0, -2.15, 0); B.location = (-21.4, -2.15, 0)
    for i in range(-2, 3): o = C.copy(); o.location = (i*24, 0, 0); sc.collection.objects.link(o)
    C.hide_render = True
    c = bpy.data.cameras.new('c'); c.lens = 30; co = bpy.data.objects.new('c', c); co.location = (27.5, -11, 3.6); co.rotation_euler = (Vector((13, -1.6, 1.75))-co.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(co); sc.camera = co
    for loc, e, col, sz in (((20, -14, 12), 1800, (.7, .85, 1), 8), ((34, 4, 6), 900, (1, .7, .4), 5), ((0, -16, 5), 900, (.8, .9, 1), 6)):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = col; l.size = sz; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector((13, 0, 2))-o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.02, .035, .05, 1)
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 14; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 960, 540; sc.view_settings.view_transform = 'AgX'; sc.render.filepath = os.path.abspath(sys.argv[1]); bpy.ops.render.render(write_still=True)
