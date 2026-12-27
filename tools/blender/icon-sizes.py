"""Cuts one big icon into the sizes a site needs. Run: python3 tools/blender/icon-sizes.py <big.png> <name>"""
import sys, os
from PIL import Image, ImageDraw
big, name = Image.open(sys.argv[1]).convert('RGB'), sys.argv[2]; d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../docs/icons/')
for n in (1024, 512, 180): big.resize((n, n), Image.LANCZOS).save(f'{d}{name}-{n}.png', optimize=True)
m = Image.new('L', big.size, 0); w = big.width; ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, w - 1), w * .22, 255); r = big.convert('RGBA'); r.putalpha(m)
for n in (64, 32): r.resize((n, n), Image.LANCZOS).save(f'{d}{name}-{n}.png', optimize=True)
