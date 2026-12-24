"""The nine pictures for the bag: trims bake_novice's icons sheet onto 30 x 30 tiles.
usage: bake_icons.py <icons.pam> <out.png>   (needs numpy, pillow)"""
import sys
import numpy as np
from PIL import Image
head, body = open(sys.argv[1], 'rb').read().split(b'ENDHDR\n', 1); k = dict(l.split(b' ', 1) for l in head.split(b'\n')[1:] if b' ' in l)
s = Image.fromarray(np.frombuffer(body, np.uint8).reshape(int(k[b'HEIGHT']), int(k[b'WIDTH']), 4), 'RGBA'); n = s.width // 80; o = Image.new('RGBA', (n * 30, 30))
for i in range(n):
    c = s.crop((i * 80, 0, i * 80 + 80, 80)); c = c.crop(c.getbbox()); r = min(1, 30 / max(c.size)); c = c.resize((max(1, round(c.width * r)), max(1, round(c.height * r))), 0); o.alpha_composite(c, (i * 30 + (30 - c.width) // 2, (30 - c.height) // 2))
o.save(sys.argv[2], optimize=True)
