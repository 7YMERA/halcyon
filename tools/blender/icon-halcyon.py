"""Puts the halcyon icon and logo in place. python3 tools/blender/icon-halcyon.py <icon.png> <small.png> <logo.png>  (the three pictures icon-bird.py makes; below 100 pixels the letter goes and only she stays)"""
import sys, os
from PIL import Image, ImageDraw
big, small, logo = Image.open(sys.argv[1]).convert('RGB'), Image.open(sys.argv[2]).convert('RGB'), Image.open(sys.argv[3]); R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../')
for n in (1024, 512, 180): big.resize((n, n), Image.LANCZOS).save(f'{R}docs/icons/halcyon-{n}.png', optimize=True)
m = Image.new('L', small.size, 0); w = small.width; ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, w - 1), w * .22, 255); r = small.convert('RGBA'); r.putalpha(m)
for n in (64, 32): r.resize((n, n), Image.LANCZOS).save(f'{R}docs/icons/halcyon-{n}.png', optimize=True)
for a, b in (('512', 'icon'), ('180', 'icon-180'), ('64', 'icon-64')): Image.open(f'{R}docs/icons/halcyon-{a}.png').save(f'{R}public/media/{b}.png', optimize=True)
logo = logo.crop(logo.getbbox()); logo.save(f'{R}docs/icons/halcyon-logo.png', optimize=True); logo.resize((1200, round(logo.height * 1200 / logo.width)), Image.LANCZOS).save(f'{R}public/media/logo.webp', quality=90)
