#!/usr/bin/env python3
"""tools/pack-props.py: claygen prop strips -> one WebP atlas per prop.

    python3 tools/pack-props.py [names...] [--src .gamegen/candidates/props] [--quality 90]

Per prop (claygen output: <src>/<name>/sprites/<name>.json + one horizontal
strip PNG per clip, frames `frame` = [w, h] wide, anchor `anchor`):
  1. trims every frame to its alpha box (alpha > 8);
  2. shelf-packs the trimmed frames of all its clips into one <= 4096 px wide
     WebP page (lossy q90 with alpha), cropped to what it uses;
  3. writes game/assets/props/<name>/<name>.webp and <name>.json: the claygen
     meta (frame, anchor, heightPx, clips with frames / fps / loop / attach) plus
     `atlas`: { image, clips: { <clip>: [[x, y, w, h, ox, oy], ...] } }, where
     (ox, oy) is where the trimmed rect sits inside the original frame;
  4. removes the old strip PNGs from game/assets/props/<name>/.

render/props.js loads and draws these (fight props, Horror props, results puddle).
"""
import argparse
import json
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PAGE = 4096
PAD = 2
ALPHA_TRIM = 8


def trim(im):
    a = np.asarray(im.getchannel('A'))
    ys, xs = np.nonzero(a > ALPHA_TRIM)
    if not len(xs):
        return None
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def pack(name, src, quality):
    sdir = os.path.join(src, name, 'sprites')
    meta = json.load(open(os.path.join(sdir, f'{name}.json')))
    fw, fh = meta['frame']
    frames = []  # (clip, index, image)
    for clip, c in meta['clips'].items():
        strip = Image.open(os.path.join(sdir, c['files']['right'])).convert('RGBA')
        for i in range(c['frames']):
            fr = strip.crop((i * fw, 0, (i + 1) * fw, fh))
            box = trim(fr)
            if box is None:
                box = (0, 0, 1, 1)
            frames.append((clip, i, fr.crop(box), box[0], box[1]))
    # shelf pack, tallest first
    order = sorted(range(len(frames)), key=lambda k: -frames[k][2].height)
    x = y = shelf = 0
    W = H = 0
    pos = {}
    for k in order:
        im = frames[k][2]
        if x + im.width > PAGE:
            x = 0
            y += shelf + PAD
            shelf = 0
        pos[k] = (x, y)
        x += im.width + PAD
        shelf = max(shelf, im.height)
        W = max(W, x)
        H = max(H, y + im.height)
    if H > PAGE:
        sys.exit(f'{name}: atlas taller than {PAGE}')
    page = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rects = {clip: [None] * c['frames'] for clip, c in meta['clips'].items()}
    for k, (clip, i, im, ox, oy) in enumerate(frames):
        px, py = pos[k]
        page.paste(im, (px, py))
        rects[clip][i] = [px, py, im.width, im.height, ox, oy]
    out = os.path.join(ROOT, 'game', 'assets', 'props', name)
    os.makedirs(out, exist_ok=True)
    page.save(os.path.join(out, f'{name}.webp'), 'WEBP', quality=quality, alpha_quality=100, method=6)
    slim = {k: meta[k] for k in ('name', 'angle', 'frame', 'anchor', 'height', 'heightPx', 'mirror', 'shadow') if k in meta}
    slim['clips'] = {clip: {k: v for k, v in c.items() if k in ('frames', 'fps', 'loop', 'attach')} for clip, c in meta['clips'].items()}
    slim['atlas'] = {'image': f'{name}.webp', 'clips': rects}
    with open(os.path.join(out, f'{name}.json'), 'w') as f:
        json.dump(slim, f, separators=(',', ':'))
    removed = 0
    for c in meta['clips'].values():
        p = os.path.join(out, c['files']['right'])
        if os.path.exists(p):
            removed += os.path.getsize(p)
            os.remove(p)
    size = os.path.getsize(os.path.join(out, f'{name}.webp'))
    print(f'{name:16s} {len(frames):2d} frames  {W}x{H}  {size // 1024} KB webp  (was {removed // 1024} KB png)')
    return size


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('names', nargs='*')
    ap.add_argument('--src', default=os.path.join(ROOT, '.gamegen', 'candidates', 'props'))
    ap.add_argument('--quality', type=int, default=90)
    a = ap.parse_args()
    names = a.names or sorted(d for d in os.listdir(os.path.join(ROOT, 'game', 'assets', 'props')))
    total = sum(pack(n, a.src, a.quality) for n in names)
    print(f'total {total / 1e6:.2f} MB')


if __name__ == '__main__':
    main()
