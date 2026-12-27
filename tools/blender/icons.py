"""The four site icons, sculpted and rendered from nothing.
Run: python3 tools/blender/icons.py <halcyon|mindthetrain|kakilima|7ymera> <out.png> [size] [samples]   Needs bpy (Blender as a Python module).
One family: one bold thing each, seen three quarters on, warm key from the left, cool rim from the right."""
import sys, os, math, random, bpy, bmesh, numpy as np
from mathutils import Vector, Matrix
which, out = sys.argv[1], os.path.abspath(sys.argv[2]); size = int(sys.argv[3]) if len(sys.argv) > 3 else 512; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 48
here = os.path.dirname(os.path.abspath(__file__))
if which == 'mindthetrain':  # the lab's own train, as train.py builds it
    src = open(os.path.join(here, 'train.py')).read(); src = src[:src.index("tri = lambda o")]; keep, sys.argv = sys.argv, ['train.py']; exec(compile(src, 'train.py', 'exec'), globals()); sys.argv = keep
else: bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def lin(h): h = h.lstrip('#'); return tuple(((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))) + (1,)
def mt(name, col, rough=.38, metal=0, coat=.35, emit=0, trans=0, attr=None, ior=1.45, sss=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); c = lin(col) if isinstance(col, str) else col
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12; b.inputs['IOR'].default_value = ior; b.inputs['Transmission Weight'].default_value = trans
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.2, .1, .06)
    if emit: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    if attr: a = n.new('ShaderNodeVertexColor'); a.layer_name = attr; m.node_tree.links.new(a.outputs['Color'], b.inputs['Base Color'])
    return m
def add(o, m=None, smooth=True):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if smooth: o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    return o
def mesh(name, bm, m, smooth=True): me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return add(o, m, smooth)
def orb(c, r, m, s=(1, 1, 1), rot=None, seg=64):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r); bm.transform(Matrix.Translation(c) @ (rot or Matrix()) @ Matrix.Diagonal((*s, 1))); return mesh('orb', bm, m)
def block(x0, x1, y0, y1, z0, z1, m, bev=.03, seg=4):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bm.transform(Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)) @ Matrix.Diagonal((x1 - x0, y1 - y0, z1 - z0, 1))); o = mesh('block', bm, m, False)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = min(bev, .49 * min(x1 - x0, y1 - y0, z1 - z0)); b.segments = seg; add(o)
    return o
def rod(a, b, r, m, r2=None, n=40):
    a, b = Vector(a), Vector(b); d = b - a; bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=d.length); bm.transform(Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()); o = mesh('rod', bm, m); e = o.modifiers.new('b', 'BEVEL'); e.width = min(.02, r * .3); e.segments = 3; e.limit_method = 'ANGLE'; return o
def plate(pts, depth, m, bev=.06, seg=6, y=0):  # an outline in x and z, given thickness
    bm = bmesh.new(); vs = [bm.verts.new((x, y - depth / 2, z)) for x, z in pts]; f = bm.faces.new(vs); g = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in g['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, depth, 0)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = mesh('plate', bm, m)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'ANGLE'
    return o
def lamp(loc, look, e, col, sz): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = lin(col)[:3]; l.size = sz; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); return o
def cam(loc, look, lens): c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); o.location = loc; o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); sc.camera = o; return o
def world(col, k=1): w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; n = w.node_tree.nodes; bg = n.get('Background') or n.new('ShaderNodeBackground'); bg.inputs[0].default_value = lin(col); bg.inputs[1].default_value = k
def backdrop(c, look, dist, stops, wide=60):  # a wall behind everything, facing the camera, with an up and down gradient
    d = (Vector(look) - Vector(c.location)).normalized(); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=.5); o = mesh('wall', bm, None); q = d.to_track_quat('-Z', 'Y'); s = dist * 36 / c.data.lens; o.scale = (s, s, 1); o.rotation_euler = q.to_euler(); o.location = Vector(c.location) + d * dist
    m = bpy.data.materials.new('wall'); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); L = m.node_tree.links; t = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); r = n.new('ShaderNodeValToRGB'); e = n.new('ShaderNodeEmission'); u = n.new('ShaderNodeOutputMaterial'); L.new(t.outputs['Generated'], sp.inputs[0]); L.new(sp.outputs['Y'], r.inputs[0]); L.new(r.outputs[0], e.inputs[0]); L.new(e.outputs[0], u.inputs[0])
    r.color_ramp.interpolation = 'EASE'
    while len(r.color_ramp.elements) < len(stops): r.color_ramp.elements.new(.5)
    for el, (p, h) in zip(r.color_ramp.elements, stops): el.position = p; el.color = lin(h)
    o.data.materials.append(m); o.visible_shadow = False; o.visible_diffuse = False; o.visible_glossy = False; return o

def halcyon():
    # one skin over the head, neck and body, then coloured by where each point is, the way she is marked
    parts = [orb((0, 0, 0), 1, None, (1.12, .98, .98)), orb((.42, 0, -.72), 1.06, None, (1.05, .98, 1.1)), orb((.82, 0, -1.40), 1.26, None, (1.1, .97, 1.1)), orb((1.35, 0, -2.3), 1.55, None, (1.25, .95, 1.2))]
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in parts]; bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = parts[0]
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .026; s = o.modifiers.new('s', 'SMOOTH'); s.iterations = 260; s.factor = .5; dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
    n = len(me.vertices); P = np.empty(n * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); x, y, z = P.T
    st = lambda a, b, t: np.clip((t - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((t - a) / (b - a), 0, 1))
    C = np.tile(np.array(lin('#7a2d16')), (n, 1)); mix = lambda C, c, k: C * (1 - k[:, None]) + np.array(lin(c)) * k[:, None]
    C = mix(C, '#8f3a1c', st(.2, .9, z))
    bib = st(.0, .035, -(x - .02) * .92 - (z + .40) * .62 + .16 - .05 * np.abs(y)) * st(.0, .04, -.36 - z - .10 * x); C = mix(C, '#fff4e2', bib)
    back = st(.0, .04, (x - 1.22) * .80 + (z + 1.02) * .62); C = mix(C, '#0f8fe0', back)
    a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', C.astype(np.float32).ravel()); add(o, mt('skin', '#ffffff', .5, coat=.12, attr='col'))
    # the bill: two halves, a little open
    red, dark = mt('bill', '#ff4a22', .22, coat=.7), mt('gape', '#a81f10', .4)
    def bill(z0, tip, up, m):
        bm = bmesh.new(); rings = []; K, S = 28, 40
        for i in range(K + 1):
            t = i / K; c = Vector((-.60, 0, z0)).lerp(Vector(tip), t); w = .47 * (1 - t) ** .8 + .02; h = (.42 if up else .30) * (1 - t) ** .85 + .02
            rings.append([bm.verts.new((c.x, math.cos(q) * w, c.z + (max(math.sin(q), -.12) if up else min(math.sin(q), .12)) * h)) for q in (2 * math.pi * j / S for j in range(S))])
        for i in range(K):
            for j in range(S): bm.faces.new((rings[i][j], rings[i][(j + 1) % S], rings[i + 1][(j + 1) % S], rings[i + 1][j]))
        bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return mesh('bill', bm, m)
    bill(.03, (-2.5, 0, .04), True, red); bill(-.02, (-2.38, 0, -.12), False, red)
    ink, ring = mt('eye', '#0a0504', .04, coat=1), mt('lid', '#3a120a', .4)
    for s in (-1, 1): orb((-.50, s * .80, .27), .235, ring, (1, .5, 1)); orb((-.525, s * .865, .275), .20, ink, (1, .62, 1)); orb((-.60, s * .985, .355), .05, mt('glint', '#ffffff', .2, emit=3), seg=24)
    # feathers: overlapping scales down the near wing
    blues = [mt('f%d' % i, h, .34, coat=.3) for i, h in enumerate(['#17b4ff', '#0f8fe6', '#0a6fc8', '#0b4f9e'])]; bay = mt('bay', '#8a2f14', .4)
    def body(px, pz):  # where the skin is, seen from the side
        hit, loc, nor, _ = o.ray_cast(Vector((px, -6, pz)), Vector((0, 1, 0))); return (loc, nor) if hit else (Vector((px, 0, pz)), Vector((0, -1, 0)))
    for row in range(7):
        for k in range(6):
            px = .50 + row * .27 + k * .07; pz = -1.05 - row * .10 - k * .30 - (row % 2) * .13
            loc, nor = body(px, pz); 
            if loc.y > -.05: continue
            d = Vector((.80, 0, -.60)); d = (d - nor * d.dot(nor)).normalized(); s = nor.cross(d); R = Matrix((d, s, nor)).transposed().to_4x4(); orb(loc + d * .10 + nor * (.10 - row * .008), .31, bay if row < 0 else blues[min(3, (row - 1 + (k > 2)) % 4)], (1.35, .78, .20), R, 40)
    c = cam((-5.2, -8.9, 1.2), (-.52, 0, -.20), 70); backdrop(c, (-.52, 0, -.20), 26, [(0, '#03343f'), (.40, '#0b7f8c'), (.72, '#ffb25e'), (1, '#ffdf9e')])
    d = (Vector((-.52, 0, -.20)) - c.location).normalized(); q = d.to_track_quat('-Z', 'Y'); bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=128, radius=4.1); sun = mesh('sun', bm, mt('sun', '#ffe9b8', emit=.85, coat=0)); sun.rotation_euler = q.to_euler(); sun.location = Vector(c.location) + d * 22 + q @ Vector((.9, 1.3, 0)); sun.visible_shadow = sun.visible_diffuse = sun.visible_glossy = False
    lamp((-6, -6, 6), (0, 0, -.5), 900, '#ffe2bd', 3.5); lamp((6, 3, 4), (0, 0, -.6), 1300, '#5fd4ff', 3); lamp((-5, -7, -4), (0, 0, -.8), 170, '#58c8d8', 5); world('#8fc4d4', .32)

def kakilima():
    # a corner shophouse and the covered five-foot way the name comes from
    wall, trim, roof, dark, shut, tile, glow = mt('wall', '#19b3a3', .5), mt('trim', '#fff3dc', .5), mt('roof', '#ff6a3a', .45), mt('dark', '#0d3b3c', .6), mt('shut', '#ffb82e', .42), mt('tile', '#ffd9a0', .5), mt('glow', '#ffcf7a', emit=2.4)
    block(-2.6, 2.6, -2.7, 2.3, -.55, -.15, mt('base', '#fff3dc', .5), .16); block(-2.6, 2.6, -2.7, 2.3, -.9, -.57, mt('base2', '#e2553a', .5), .16)
    block(-1.7, 1.7, -.75, 1.6, -.15, 3.15, wall, .05)
    block(-1.69, 1.69, -1.95, -.5, 1.52, 3.14, wall, .05); block(-1.82, 1.82, -2.08, .2, 1.40, 1.62, trim, .05); block(-1.82, 1.82, -2.08, 1.7, 3.05, 3.25, trim, .05)
    for x in (-1.5, 0, 1.5): block(x - .2, x + .2, -1.95, -1.55, -.15, 1.45, trim, .05); block(x - .28, x + .28, -2.03, -1.47, -.15, .08, trim, .04); block(x - .28, x + .28, -2.03, -1.47, 1.2, 1.44, trim, .04)
    block(-1.5, -1.1, -1.95, -1.55, -.15, .02, trim, .03)
    for y in (1.35,): block(-1.72, -1.4, y - .2, y + .2, -.15, 1.45, trim, .05)
    for x in (-.75, .75):  # the shopfronts, lit from inside, under the arcade
        block(x - .56, x + .56, -.80, -.7, -.1, 1.2, glow, .03); block(x - .06, x + .06, -.84, -.7, -.1, 1.2, dark, .02); block(x - .6, x + .6, -.84, -.7, .72, .82, dark, .02)
        block(x - .48, x + .48, -2.02, -1.9, 1.86, 2.86, trim, .04)
        for s in (-1, 1): block(x + s * .22 - .19, x + s * .22 + .19, -2.09, -1.97, 1.95, 2.78, shut, .03); [block(x + s * .22 - .14, x + s * .22 + .14, -2.115, -2.05, 2.03 + i * .145, 2.09 + i * .145, mt('slat', '#e08a12', .5), .01, 2) for i in range(5)]
    for y in (-1.2, .3): block(-1.78, -1.66, y - .42, y + .42, 1.86, 2.86, trim, .04); block(-1.84, -1.72, y - .33, y + .33, 1.95, 2.78, shut, .03)
    # a pitched roof with fat clay ridges
    for s in (-1, 1):
        for i in range(11): x = -1.8 + i * .36; rod((x, -.19 + s * 2.05, 3.2), (x, -.19, 4.28), .19, roof, n=24)
    plate([(-1.9, 3.2), (1.9, 3.2), (1.9, 3.21), (-1.9, 3.21)], 4, roof, 0, y=-.19)
    bm = bmesh.new(); v = [bm.verts.new(q) for x in (-1.86, 1.86) for q in ((x, -2.15, 3.2), (x, 1.78, 3.2), (x, -.19, 4.25))]; bm.faces.new(v[:3]); bm.faces.new(v[3:]); mesh('gable', bm, wall, False); rod((-2.0, -.19, 4.33), (2.0, -.19, 4.33), .16, trim)
    # a street tree and a stool with a drink on it
    rod((2.05, -1.6, -.2), (2.05, -1.6, 1.0), .11, mt('bark', '#7a4326', .7)); [orb(p, r, mt('leaf', h, .55), seg=40) for p, r, h in [((2.05, -1.6, 1.35), .62, '#2fbf5b'), ((2.32, -1.85, 1.05), .4, '#1fa54c'), ((1.85, -1.85, 1.72), .42, '#5bd873')]]
    red = mt('stool', '#ff3d2e', .3); block(-.98, -.52, -2.52, -2.06, .12, .2, red, .03); [rod((-.75 + a * .17, -2.29 + b * .17, .14), (-.75 + a * .22, -2.29 + b * .22, -.15), .035, red) for a in (-1, 1) for b in (-1, 1)]; rod((-.75, -2.29, .2), (-.75, -2.29, .42), .085, mt('teh', '#ff9d3c', .15, trans=.2), .10)
    c = cam((-8.6, -12.6, 7.0), (.10, -.25, 1.5), 70); backdrop(c, (.10, -.25, 1.5), 34, [(0, '#0b4a5c'), (.45, '#1f8f98'), (1, '#8fe0cf')])
    lamp((-8, -9, 10), (0, 0, 1), 3300, '#ffe0b2', 4); lamp((8, 1, 7), (0, 0, 1.5), 1900, '#7fd8ff', 4); lamp((0, -1.2, 1.1), (0, -1.2, 0), 50, '#ffb45a', 1.6); world('#a9dcdc', .55)

def mindthetrain():
    for o in (A, B, C): o.hide_render = False
    A.location = (0, -2.15, 0); B.location = (-21.4, -2.15, 0); [setattr(m.node_tree.nodes.get('Principled BSDF') and m.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'], 'default_value', .5) for m in bpy.data.materials if m.name in ('paint', 'pearl', 'visor') and m.use_nodes and m.node_tree.nodes.get('Principled BSDF')]
    bm = bmesh.new(); bm.from_mesh(C.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y < -4.4 and f.calc_center_median().z > .2], context='FACES'); bm.to_mesh(C.data); bm.free()  # no railing in front of her nose
    for i in range(-2, 2):
        if i: o = C.copy(); o.location = (i * 24, 0, 0); sc.collection.objects.link(o)
    nose = max((A.matrix_world @ v.co).x for v in A.data.vertices) + 0; print('nose at', nose); N = nose
    look = (N - 2.35, -2.15, 1.72); c = cam((N + 10.2, -7.2, 2.5), look, 80); backdrop(c, look, 60, [(0, '#0a1c3a'), (.36, '#2b3f78'), (.60, '#ff8f4d'), (.8, '#ffc46b'), (1, '#ffe0a0')])
    lamp((N + 9, -9, 9), look, 2600, '#fff0d8', 4); lamp((N - 4, 9, 6), look, 2600, '#ff9d58', 4); lamp((N + 7, 3, 2), look, 700, '#7fb4ff', 4); world('#7f9cc8', .55)

def seven():
    # the mark, as it is on the portfolio: a leaning stroke and a 7, cut from solid glass over the planet
    body = mt('glass', '#ffffff', .05, coat=1, trans=0); b = body.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = lin('#f4f8ff')
    side = mt('side', '#1d6bff', .12, metal=.0, coat=1)
    back = [(-2.30, 1.9), (-1.42, 1.9), (.02, -1.9), (-.94, -1.9)]; sev = [(.42, 1.9), (2.42, 1.9), (2.42, 1.28), (1.20, -1.9), (.24, -1.9), (1.34, .98), (.42, .98)]
    for pts in (back, sev):
        f = plate(pts, .30, body, .09, 8, y=-.42); s = plate(pts, .95, side, .05, 4, y=.16)
        for o in (f, s): o.rotation_euler = (0, 0, math.radians(-0))
    # the planet: sea, land and cloud, and a lit edge of air
    R = 9; e = orb((0, 6.4, -10.2), R, None, seg=160); m = bpy.data.materials.new('earth'); m.use_nodes = True; n = m.node_tree.nodes; L = m.node_tree.links; p = n['Principled BSDF']; nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.1; nz.inputs['Detail'].default_value = 9; tc = n.new('ShaderNodeTexCoord'); L.new(tc.outputs['Generated'], nz.inputs['Vector']); r = n.new('ShaderNodeValToRGB'); L.new(nz.outputs[0], r.inputs[0]); r.color_ramp.elements[0].position = .50; r.color_ramp.elements[0].color = lin('#0b57c9'); r.color_ramp.elements[1].position = .56; r.color_ramp.elements[1].color = lin('#2fae6a'); L.new(r.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .4
    fr = n.new('ShaderNodeLayerWeight'); fr.inputs[0].default_value = .22; mu = n.new('ShaderNodeMath'); mu.operation = 'POWER'; mu.inputs[1].default_value = 2.2; L.new(fr.outputs['Facing'], mu.inputs[0]); mm = n.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = 2.6; L.new(mu.outputs[0], mm.inputs[0]); p.inputs['Emission Color'].default_value = lin('#5cc4ff'); L.new(mm.outputs[0], p.inputs['Emission Strength']); add(e, m)
    cl = orb((0, 6.4, -10.2), R * 1.012, None, seg=160); k = bpy.data.materials.new('cloud'); k.use_nodes = True; n = k.node_tree.nodes; L = k.node_tree.links; p = n['Principled BSDF']; nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3.4; nz.inputs['Detail'].default_value = 10; nz.inputs['Distortion'].default_value = 1.2; tc = n.new('ShaderNodeTexCoord'); L.new(tc.outputs['Generated'], nz.inputs['Vector']); r = n.new('ShaderNodeValToRGB'); L.new(nz.outputs[0], r.inputs[0]); r.color_ramp.elements[0].position = .54; r.color_ramp.elements[1].position = .70; L.new(r.outputs[0], p.inputs['Alpha']); p.inputs['Base Color'].default_value = (1, 1, 1, 1); add(cl, k)
    c = cam((-6.2, -10.2, 1.9), (.10, 0, -.12), 66); backdrop(c, (.10, 0, -.12), 40, [(0, '#0c3da0'), (.40, '#0e2f86'), (.75, '#0a1a52'), (1, '#060d2e')])
    lamp((-5, -9, 7), (0, 0, 0), 1050, '#ffffff', 3); lamp((8, 2, 5), (0, 0, 1.5), 700, '#ffab63', 2); lamp((-7, 4, 2), (0, 0, 0), 900, '#53b4ff', 3); world('#5f8fd8', .35)

{'halcyon': halcyon, 'kakilima': kakilima, 'mindthetrain': mindthetrain, '7ymera': seven}[which]()
sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.render.resolution_x = sc.render.resolution_y = size; sc.render.resolution_percentage = 100; sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
