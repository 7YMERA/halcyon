"""The halcyon icon and logo: her real feathers, flying across the name.
python3 tools/blender/icon-bird.py <bird.json from bird-export.mjs> <font.ttf> <icon|small|logo|logo-dark> <out.png> [size] [samples]   Needs bpy (Blender as a Python module).
The font is Anybody at width 140, weight 760, cut from the site's own variable font."""
import sys, json, math, bpy, numpy as np
from mathutils import Vector, Matrix
src, font, which, out = sys.argv[1:5]; INK, GLOW = ('#0f4a5c', .12) if which == 'logo-dark' else ('#fff6e4', .22); which = which.replace('-dark', ''); size = int(sys.argv[5]) if len(sys.argv) > 5 else 512; spp = int(sys.argv[6]) if len(sys.argv) > 6 else 32
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
lin = lambda h: tuple(((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))) + (1,)
# ---- her pose: the same sums as the vertex shader in src/flight/bird.js
d = json.load(open(src)); A = lambda k, n: np.array(d[k], float).reshape(-1, n); P, C, UV, W, V, S = A('position', 3), A('color', 3), A('uv', 2), A('aW', 4), A('aPivot', 3), np.array(d['aSide'], float)
FLAP, HAND, FLEX, SPREAD = (.34, -.2, .34, .95) if which != 'logo' else (.2, -.12, .34, .9)
def rx(p, a): c, s = np.cos(a), np.sin(a); return np.stack([p[:, 0], c * p[:, 1] - s * p[:, 2], s * p[:, 1] + c * p[:, 2]], 1)
def ry(p, a): c, s = np.cos(a), np.sin(a); return np.stack([c * p[:, 0] + s * p[:, 2], p[:, 1], -s * p[:, 0] + c * p[:, 2]], 1)
def rz(p, a): c, s = np.cos(a), np.sin(a); return np.stack([c * p[:, 0] - s * p[:, 1], s * p[:, 0] + c * p[:, 1], p[:, 2]], 1)
w = (W[:, 0] > .5) & (W[:, 0] < 1.5); p = P[w].copy(); a = W[w]; wr = np.array([2.3, 0, -.36]); p[:, 1] += a[:, 3] ** 2 * FLEX * (.25 + a[:, 2] * .75); p = ry(p, a[:, 1]) + V[w]; q = rz(p - wr, HAND * a[:, 2]) + wr; p = p + (q - p) * a[:, 2:3]; p = rz(p, np.full(len(p), FLAP)) + np.array([.55, .34, -.72]); p[:, 0] *= S[w]; P[w] = p
t = (W[:, 0] > 1.5) & (W[:, 0] < 2.5); p = P[t].copy(); p[:, 1] -= W[t][:, 3] ** 2 * FLEX * .3; P[t] = ry(p, W[t][:, 1] * SPREAD) + V[t]
# ---- which way she flies: climbing across the picture (T), back and spread wings toward the camera, bill a little up
f = Vector((1, -.20, .1) if which != 'logo' else (1, -.16, .02)).normalized(); up = Vector((-.05, -.84, .54) if which != 'logo' else (0, -.74, .67)); r = f.cross(up).normalized(); up = r.cross(f)
T = Matrix.Rotation(-math.radians(34 if which != 'logo' else 13), 3, 'Y'); M = T @ Matrix((r, up, -f)).transposed(); P = P @ np.array(M).T
me = bpy.data.meshes.new('bird'); I = np.array(d['index']).reshape(-1, 3); me.from_pydata(P.tolist(), [], I.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(I))
c = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[C, np.ones(len(C))].ravel()); u = me.attributes.new('fea', 'FLOAT_VECTOR', 'POINT'); u.data.foreach_set('vector', np.c_[UV, W[:, 0]].ravel())
bird = bpy.data.objects.new('bird', me); sc.collection.objects.link(bird)
def mat(name, col, rough=.4, coat=0): m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = col; b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat; return m, b
m, b = mat('feather', (1, 1, 1, 1), .5); nt = m.node_tree; N = lambda k, **kw: (lambda n: [setattr(n, a, v) for a, v in kw.items()] and n or n)(nt.nodes.new(k)); L = nt.links.new
col = N('ShaderNodeAttribute', attribute_name='col'); fe = N('ShaderNodeAttribute', attribute_name='fea'); sep = N('ShaderNodeSeparateXYZ'); L(fe.outputs['Vector'], sep.inputs[0])
def math_(op, x, y=None, clamp=False):
    n = N('ShaderNodeMath', operation=op, use_clamp=clamp)
    for i, v in enumerate((x, y)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        else: L(v, n.inputs[i])
    return n.outputs[0]
isf = math_('LESS_THAN', sep.outputs[2], 2.5); au = math_('ABSOLUTE', sep.outputs[0]); edge = math_('MULTIPLY', math_('MULTIPLY', math_('SUBTRACT', au, .6), 2.5, True), .42); shaft = math_('MULTIPLY', math_('LESS_THAN', au, .07), -.35); shade = math_('SUBTRACT', 1.12, math_('MULTIPLY', math_('ADD', edge, shaft), isf))
mx = N('ShaderNodeVectorMath', operation='SCALE'); L(col.outputs['Color'], mx.inputs[0]); L(shade, mx.inputs['Scale']); hs = N('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = 1.12; hs.inputs['Value'].default_value = 1.2; L(mx.outputs[0], hs.inputs['Color']); L(hs.outputs[0], b.inputs['Base Color'])
rg = math_('ADD', .16, math_('MULTIPLY', isf, .34)); L(rg, b.inputs['Roughness']); me.materials.append(m)
# ---- the letters
def letters(s, h, depth, loc):
    cu = bpy.data.curves.new('t', 'FONT'); cu.font = bpy.data.fonts.load(font); cu.body = s; cu.size = h; cu.extrude = depth; cu.bevel_depth = h * .012; cu.bevel_resolution = 5; cu.space_character = .97; cu.align_x = 'CENTER'; o = bpy.data.objects.new('t', cu); sc.collection.objects.link(o); o.rotation_euler = (math.pi / 2, 0, 0); o.location = loc; cm, cb = mat('cream', lin(INK), .42 if INK == '#fff6e4' else .85, .3 if INK == '#fff6e4' else 0); cb.inputs['Emission Color'].default_value = lin(INK); cb.inputs['Emission Strength'].default_value = GLOW; cu.materials.append(cm); return o
def lamp(loc, e, c, s): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = lin(c)[:3]; l.size = s; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
lamp((-9, -15, 13), 3000, '#fff0d8', 5); lamp((12, -9, 3), 900, '#ffb46e', 6); lamp((3, 8, 12), 1400, '#8fdcf0', 6)
wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes.get('Background') or wd.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = lin('#b9d6dc'); bg.inputs[1].default_value = .3
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam; cam.rotation_euler = (math.pi / 2, 0, 0)
R = sc.render; R.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; R.image_settings.file_format = 'PNG'; sc.view_settings.view_transform = 'Standard'
if which != 'logo':
    if which == 'icon': letters('h', 12.6, .75, (-.3, 3.6, -4.5))
    bird.location = (.35, 0, .55) if which == 'icon' else (-.05, 0, -.3); bird.scale = (.84 if which == 'icon' else .9,) * 3; cam.location = (0, -30, 0); cd.lens = 98 if which == 'icon' else 108
    pl = bpy.data.meshes.new('sky'); pl.from_pydata([(-30, 9, -30), (30, 9, -30), (30, 9, 30), (-30, 9, 30)], [], [(0, 1, 2, 3)]); sky = bpy.data.objects.new('sky', pl); sc.collection.objects.link(sky); sm = bpy.data.materials.new('sky'); sm.use_nodes = True; k = sm.node_tree; k.nodes.clear(); o = k.nodes.new('ShaderNodeOutputMaterial'); e = k.nodes.new('ShaderNodeEmission'); g = k.nodes.new('ShaderNodeValToRGB'); x = k.nodes.new('ShaderNodeSeparateXYZ'); tc = k.nodes.new('ShaderNodeTexCoord'); mr = k.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .02 * 1; mr.inputs[2].default_value = .98
    k.links.new(tc.outputs['Window'], x.inputs[0]); k.links.new(x.outputs[1], mr.inputs[0]); k.links.new(mr.outputs[0], g.inputs[0]); k.links.new(g.outputs[0], e.inputs[0]); k.links.new(e.outputs[0], o.inputs[0]); els = g.color_ramp.elements; els[0].position = 0; els[0].color = lin('#e8883a'); els[1].position = 1; els[1].color = lin('#0d4f63')
    for ps, h in ((.3, '#eeae62'), (.58, '#4a9ea6')): n = els.new(ps); n.color = lin(h)
    pl.materials.append(sm); R.resolution_x = R.resolution_y = size
else:
    letters('halcyon', 7.4, .45, (0, 2.6, -1.1)); bird.location = (.7, -1.2, .35); bird.scale = (1.06,) * 3; cam.location = (0, -60, .25); cd.lens = 54; R.film_transparent = True; R.resolution_x = size; R.resolution_y = int(size * .36); R.image_settings.color_mode = 'RGBA'
R.filepath = out; bpy.ops.render.render(write_still=True)
