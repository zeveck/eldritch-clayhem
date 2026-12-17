#!/usr/bin/env python3
"""tools/repack.py: claygen sprite groups -> game atlases, boxes and preview strip.

    python3 tools/repack.py cthulhu shoggoth [--src .gamegen/candidates/sprites] [--budget 110]

Per god (design "Sprite pipeline" and "Hitbox and hurtbox pipeline"):
  1. reads the 4 groups (G1..G4: <god>.json + one horizontal strip PNG per clip);
  2. fits each group to the god's target heightPx (one scale per god; at most +-5%);
  3. storage scale: starts at 1.0 and drops in 0.02 steps (to 0.88) while the
     decoded atlas pages are over the budget (110 MB); fails if 0.88 still doesn't fit;
  4. trims every frame to its alpha box (alpha > 8) and shelf-packs the frames
     into <= 4096x4096 WebP pages (q90, with alpha), each page cropped to what it uses;
  5. writes game/assets/sprites/<god>/<god>.atlas.json (rects in stored px, offsets
     from the feet anchor in stored px, `store`; attach points in game px),
     game/src/fight/data/<god>.boxes.js (hit / hurt boxes per clip frame, game px),
     and <god>.preview.webp + <god>.preview.json (idle loop + one strike pose per
     move at half game size, <= 400 KB);
  6. prints the decoded size (sum of page w*h*4) and the gate result.

The renderer draws each frame at 1/store, so the god keeps its on-screen size.
"""
import argparse
import json
import math
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PAGE = 4096
PAD = 2
ALPHA_TRIM = 8
ALPHA_HURT = 64
SIZE = {'L': 36, 'M': 48, 'H': 60, 'E': 72}

# Per god: target heightPx and, per clip, the striker point, the box size and the
# active clip frames (from design/clips/<god>.md). Clips not listed have no
# generated hitboxes (grabs, props, projectiles: the move file gives those).
GODS = {
    'cthulhu': {
        'target': 400,
        'strike': {
            '5L': ('Strike_L', 36, [2]), '5M': ('Strike_M', 48, [3]), '5H': ('Strike_H', 60, [4, 5]),
            '5E': ('Strike_E', 72, [4, 5]), '2L': ('Strike_L', 36, [2]), '2H': ('Strike_H', 60, [4, 5]),
            'jL': ('Strike_L', 36, [2, 3]), 'jH': ('Strike_H', 60, [3, 4]),
            'madness': ('Strike_L', 60, [6, 7]), 'horror': ('Strike_H', 72, [6, 7, 8]),
        },
        # Clips with no striker still record a tip (for FX, grabs, the debug page).
        'tip': {'throw': 'Strike_M', 'special1': 'Strike_L', 'special2': 'Strike_H', 'special3': 'Strike_M'},
        'preview': [('5L', 2), ('5M', 3), ('5H', 4), ('5E', 4), ('2L', 2), ('2H', 4), ('jL', 2), ('jH', 3),
                    ('throw', 2), ('special1', 3), ('special2', 4), ('special3', 4), ('madness', 6), ('horror', 6)],
    },
    'shoggoth': {
        'target': 262,
        'strike': {
            '5L': ('Strike_L', 36, [2]), '5M': ('Strike_M', 48, [3]), '5H': ('Strike_H', 60, [4]),
            '5E': ('Strike_E', 72, [5]), '2L': ('Strike_L', 36, [2]), '2H': ('Strike_M', 60, [4, 5]),
            'jL': ('Strike_L', 36, [2]), 'jH': ('Strike_H', 60, [3, 4]),
            'special1': ('Strike_H', 60, [3, 4, 5, 6, 7, 8]), 'special3': ('Strike_M', 48, [3, 4]),
            'madness': ('Strike_H', 60, [5, 6]), 'horror': ('Strike_H', 72, [5, 6, 7]),
        },
        'tip': {'throw': 'Strike_M', 'special2': 'Strike_H'},
        'preview': [('5L', 2), ('5M', 3), ('5H', 4), ('5E', 5), ('2L', 2), ('2H', 4), ('jL', 2), ('jH', 3),
                    ('throw', 1), ('special1', 3), ('special2', 4), ('special3', 3), ('madness', 5), ('horror', 5)],
    },
    'yogsothoth': {
        'target': 339,
        'strike': {
            '5L': ('Strike_L', 36, [2]), '5M': ('Strike_M', 48, [3]), '5H': ('Strike_H', 60, [4]),
            '5E': ('Strike_E', 72, [5]), '2L': ('Strike_L', 36, [2]), '2H': ('Strike_E', 60, [4, 5]),
            'jL': ('Strike_L', 36, [2]), 'jH': ('Strike_H', 60, [3, 4]),
            'special3': ('Strike_H', 48, [3, 4]),
            'madness': ('Strike_M', 48, [5, 6]), 'horror': ('Strike_H', 72, [5, 6, 7]),
        },
        # All-in-One fires its orbs from Strike_M; The Gate has no box.
        'tip': {'throw': 'Strike_M', 'special1': 'Strike_M', 'special2': 'Strike_M'},
        'preview': [('5L', 2), ('5M', 3), ('5H', 4), ('5E', 5), ('2L', 2), ('2H', 4), ('jL', 2), ('jH', 3),
                    ('throw', 1), ('special1', 4), ('special2', 5), ('special3', 3), ('madness', 5), ('horror', 5)],
    },
    'elderthing': {
        'target': 293,
        'strike': {
            '5L': ('Strike_L', 36, [2]), '5M': ('Strike_M', 48, [3]), '5H': ('Strike_H', 60, [4]),
            '5E': ('Strike_E', 72, [5]), '2L': ('Strike_L', 36, [2]), '2H': ('Strike_H', 60, [4, 5]),
            'jL': ('Strike_L', 36, [2]), 'jH': ('Strike_H', 60, [3, 4]),
            'madness': ('Strike_E', 48, [5, 6]), 'horror': ('Strike_L', 72, [5, 6, 7]),
        },
        # Star-Head Flare spawns at Strike_E; Fan Gust's wind box starts at Strike_M (code boxes).
        'tip': {'throw': 'Strike_L', 'special1': 'Strike_E', 'special2': 'Strike_M', 'special3': 'Strike_L'},
        'preview': [('5L', 2), ('5M', 3), ('5H', 4), ('5E', 5), ('2L', 2), ('2H', 4), ('jL', 2), ('jH', 3),
                    ('throw', 1), ('special1', 4), ('special2', 3), ('special3', 4), ('madness', 5), ('horror', 5)],
    },
    'dagon': {
        'target': 308,
        'strike': {
            '5L': ('Strike_L', 36, [2]), '5M': ('Strike_M', 48, [3]), '5H': ('Strike_H', 60, [4, 5]),
            '5E': ('Strike_E', 72, [4, 5]), '2L': ('Strike_L', 36, [2]), '2H': ('Strike_H', 60, [4, 5]),
            'jL': ('Strike_L', 36, [2, 3]), 'jH': ('Strike_H', 60, [3, 4]),
            # Innsmouth Surge: the punch rides the wave (Strike_L at H size) over the whole ride.
            'special1': ('Strike_L', 60, [3, 4, 5, 6, 7]),
            'madness': ('Strike_E', 60, [6, 7]), 'horror': ('Strike_M', 72, [6, 7, 8]),
        },
        # The throw victim hangs from RightHand (pts); Shoal Slap's fish leave Strike_L / Strike_M.
        'tip': {'throw': 'Strike_L', 'special2': 'Strike_L', 'special3': 'Strike_L'},
        'preview': [('5L', 2), ('5M', 3), ('5H', 4), ('5E', 4), ('2L', 2), ('2H', 4), ('jL', 2), ('jH', 3),
                    ('throw', 5), ('special1', 3), ('special2', 4), ('special3', 2), ('madness', 6), ('horror', 6)],
    },
    'migo': {
        'target': 231,
        'strike': {
            '5L': ('Strike_L', 36, [2]), '5M': ('Strike_M', 48, [3]), '5H': ('Strike_H', 60, [4, 5]),
            '5E': ('Strike_E', 72, [5, 6]), '2L': ('Strike_L', 36, [2]), '2H': ('Strike_H', 60, [4, 5]),
            'jL': ('Strike_L', 36, [2, 3]), 'jH': ('Strike_H', 60, [3, 4]),
            # Wing-Glide: the leading right foot over the whole dive.
            'special2': ('Strike_H', 60, [3, 4, 5, 6, 7]),
            'madness': ('Strike_M', 48, [6, 7]), 'horror': ('Strike_M', 72, [6, 7, 8]),
        },
        # Brain Cylinder leaves LeftHand (frame 4); Spore Cloud spawns 60 px ahead of Head (frame 4).
        'tip': {'throw': 'Strike_M', 'special1': 'LeftHand', 'special3': 'Head'},
        'preview': [('5L', 2), ('5M', 3), ('5H', 4), ('5E', 5), ('2L', 2), ('2H', 4), ('jL', 2), ('jH', 3),
                    ('throw', 5), ('special1', 4), ('special2', 3), ('special3', 4), ('madness', 6), ('horror', 6)],
    },
    'king': {
        'target': 323,
        'strike': {
            '5L': ('Strike_L', 36, [2]), '5M': ('Strike_M', 48, [3]), '5H': ('Strike_H', 60, [4, 5]),
            '5E': ('Strike_E', 72, [4, 5]), '2L': ('Strike_L', 36, [2]), '2H': ('Strike_H', 60, [4, 5]),
            'jL': ('Strike_L', 36, [2, 3]), 'jH': ('Strike_H', 60, [3, 4]),
            # Tattered Mantle: the whole stole at reach (E size).
            'special1': ('Strike_E', 72, [4, 5]),
            'madness': ('Strike_E', 60, [6, 7]), 'horror': ('Strike_L', 72, [6, 7, 8]),
        },
        # The Yellow Sign's pointing hand; Mist of Hali spawns between Strike_L and Strike_M (pts).
        'tip': {'throw': 'Strike_L', 'special2': 'Strike_L', 'special3': 'Strike_L'},
        'preview': [('5L', 2), ('5M', 3), ('5H', 4), ('5E', 4), ('2L', 2), ('2H', 4), ('jL', 2), ('jH', 3),
                    ('throw', 6), ('special1', 4), ('special2', 4), ('special3', 4), ('madness', 6), ('horror', 6)],
    },
    'shub': {
        'target': 339,
        'strike': {
            '5L': ('Strike_L', 36, [2]), '5M': ('Strike_M', 48, [3]), '5H': ('Strike_H', 60, [3, 4]),
            # 5E: the horns only (the tendrils fly forward too, but they are not the striker).
            '5E': ('Strike_E', 72, [4, 5]), '2L': ('Strike_L', 36, [2]), '2H': ('Strike_H', 60, [3, 4]),
            'jL': ('Strike_L', 36, [2]), 'jH': ('Strike_H', 60, [3, 4]),
            'madness': ('Strike_H', 60, [5, 6]), 'horror': ('Strike_H', 72, [5, 6]),
        },
        # The throw victim hangs from Strike_L; the goat kids leave Strike_H; the other props are code-placed.
        'tip': {'throw': 'Strike_L', 'special1': 'Head', 'special2': 'Strike_H', 'special3': 'Head'},
        'preview': [('5L', 2), ('5M', 3), ('5H', 3), ('5E', 4), ('2L', 2), ('2H', 3), ('jL', 2), ('jH', 3),
                    ('throw', 2), ('special1', 3), ('special2', 3), ('special3', 3), ('madness', 5), ('horror', 5)],
    },
    'nyarlathotep': {
        'target': 308,
        'strike': {
            '5L': ('Strike_L', 36, [2]), '5M': ('Strike_M', 48, [3]), '5H': ('Strike_H', 60, [4, 5]),
            '5E': ('Strike_E', 72, [4, 5]), '2L': ('Strike_L', 36, [2]), '2H': ('Strike_H', 60, [4, 5]),
            'jL': ('Strike_L', 36, [2, 3]), 'jH': ('Strike_H', 60, [3, 4]),
            # Thousand Masks: the counter's mask strike (frame 5; 2-4 are the parry stance, no box).
            'special2': ('Strike_M', 48, [5]),
            'madness': ('Strike_E', 60, [6, 7]), 'horror': ('Strike_L', 72, [6, 7, 8]),
        },
        # The throw victim hangs from RightHand (pts); the gem leaves Strike_L; the step has no point.
        'tip': {'throw': 'Strike_L', 'special1': 'Head', 'special3': 'Strike_L'},
        'preview': [('5L', 2), ('5M', 3), ('5H', 4), ('5E', 4), ('2L', 2), ('2H', 4), ('jL', 2), ('jH', 3),
                    ('throw', 6), ('special1', 7), ('special2', 5), ('special3', 4), ('madness', 6), ('horror', 6)],
    },
}
# Entity boxes (game px, about the entity's position): the prop / FX sprite's alpha box x 0.8.
#   orb (60 px prop, 89 px rendered): centred on its position; mini-shoggoth (130 px, feet
#   anchor, union over its slide frames, clipped at the floor); starburst (FX drawn 100 px).
ENTS = {
    'cthulhu': {'ripple': [-40, -60, 80, 120]},
    'shoggoth': {},
    'yogsothoth': {'orb': [-24, -24, 48, 48]},
    'elderthing': {'starburst': [-33, -31, 66, 62], 'minishog': [-75, -112, 145, 100]},
    # fish (60 px prop, centred on its Core); Deep One head (100 px, feet anchor, union of the pop frames 2-7).
    # brass cylinder (120 px prop, centred on its Core); spore cloud (code puff, ≈170 px across).
    'migo': {'cylinder': [-28, -48, 56, 96], 'spores': [-80, -75, 160, 150]},
    # Yellow Sign (a floor sigil ≈ 130 px across, its position on the floor); Mist of Hali (a column of mist
    # round its centre, down to the floor).
    'king': {'sign': [-55, -40, 110, 40], 'mist': [-90, -110, 180, 330]},
    # dark-young (300 px prop, feet anchor, union of its stomp loop); goat kid (90 px, feet anchor);
    # roots (250 px, grown frames 3-7).
    'shub': {'darkyoung': [-95, -250, 190, 250], 'goatkid': [-34, -80, 70, 80], 'roots': [-115, -200, 230, 200]},
    # The Shining Trapezohedron (80 px prop, centred on its Core).
    'nyarlathotep': {'gem': [-36, -30, 72, 60]},
    'dagon': {'fish': [-36, -24, 72, 48], 'deepone': [-40, -98, 80, 98]},
}
# Frames in the air: hurtboxes are not clipped at the anchor line there.
AIR = {'jump': [1, 2, 3, 4, 5], 'jL': None, 'jH': None, 'knockdown': [0, 1, 2, 3]}
# Per god: more clips drawn in the air (Mi-Go's Wing-Glide).
AIR_GOD = {'migo': {'special2': None}}
# Loops: one union hurtbox per clip (standing still never jitters the hurtbox).
LOOPS = ['idle', 'walk', 'victory']


def is_air(clip, i):
    extra = AIR_GOD.get(god_name, {})
    if clip in extra:
        return extra[clip] is None or i in extra[clip]
    if clip not in AIR:
        return False
    return AIR[clip] is None or i in AIR[clip]


def load_groups(src, god):
    groups = []
    for g in ['G1', 'G2', 'G3', 'G4']:
        d = os.path.join(src, god, g)
        meta = json.load(open(os.path.join(d, f'{god}.json')))
        groups.append((g, d, meta))
    return groups


def scaled_frames(groups, target, store):
    """Yield (clip, i, group, image RGBA at fit*store, fit, anchor at that scale)."""
    out = {}
    for g, d, meta in groups:
        fit = target / meta['heightPx']
        fit = max(0.95, min(1.05, fit))
        fw, fh = meta['frame']
        ax, ay = meta['anchor']
        s = fit * store
        for clip, c in meta['clips'].items():
            strip = Image.open(os.path.join(d, c['files']['right'])).convert('RGBA')
            n = c['frames']
            assert strip.width == fw * n, f'{god_name} {clip}: strip width {strip.width} != {fw}x{n}'
            frames = []
            for i in range(n):
                fr = strip.crop((i * fw, 0, (i + 1) * fw, fh))
                if abs(s - 1) > 1e-4:
                    fr = fr.resize((max(1, round(fw * s)), max(1, round(fh * s))), Image.LANCZOS)
                frames.append(fr)
            out[clip] = {'group': g, 'meta': c, 'fit': fit, 's': s, 'anchor': (ax * s, ay * s),
                         'frame': (fw, fh, ax, ay), 'frames': frames}
    return out


def trim(img):
    a = np.asarray(img)[:, :, 3]
    ys, xs = np.nonzero(a > ALPHA_TRIM)
    if not len(xs):
        return (0, 0, 1, 1)
    return (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)


def shelf_pack(sizes):
    """sizes: list of (w, h). Returns placements [(page, x, y)] and page sizes."""
    order = sorted(range(len(sizes)), key=lambda k: (-sizes[k][1], -sizes[k][0]))
    place = [None] * len(sizes)
    pages = []  # [used_w, used_h]
    page, x, y, shelf_h = -1, 0, 0, 0
    for k in order:
        w, h = sizes[k][0] + PAD, sizes[k][1] + PAD
        if page < 0:
            page, x, y, shelf_h = 0, 0, 0, h
            pages.append([0, 0])
        if x + w > PAGE:
            x, y, shelf_h = 0, y + shelf_h, h
        if y + h > PAGE:
            page += 1
            pages.append([0, 0])
            x, y, shelf_h = 0, 0, h
        place[k] = (page, x, y)
        pages[page][0] = max(pages[page][0], x + w)
        pages[page][1] = max(pages[page][1], y + h)
        x += w
    return place, pages


def measure(groups, target, store):
    data = scaled_frames(groups, target, store)
    sizes, keys = [], []
    for clip, c in data.items():
        c['trim'] = []
        for i, fr in enumerate(c['frames']):
            t = trim(fr)
            c['trim'].append(t)
            sizes.append((t[2] - t[0], t[3] - t[1]))
            keys.append((clip, i))
    place, pages = shelf_pack(sizes)
    decoded = sum(w * h * 4 for w, h in pages)
    alpha_boxes = sum(w * h * 4 for w, h in sizes)
    return data, keys, sizes, place, pages, decoded, alpha_boxes


# ───────────────────────── boxes ─────────────────────────

def band_rect(a, y0, y1, x_off, y_off, inv):
    """Columns where >= 20% of the band's rows have alpha > 64, shrunk 10% each side."""
    band = a[y0:y1]
    if band.shape[0] == 0:
        return None
    frac = (band > ALPHA_HURT).mean(axis=0)
    cols = np.nonzero(frac >= 0.2)[0]
    if not len(cols):
        cols = np.nonzero((band > ALPHA_HURT).any(axis=0))[0]
        if not len(cols):
            return None
    c0, c1 = int(cols.min()), int(cols.max()) + 1
    w = c1 - c0
    c0 += w * 0.1
    c1 -= w * 0.1
    return [(c0 + x_off) * inv, (y0 + y_off) * inv, (c1 - c0) * inv, (y1 - y0) * inv]


def hurt_for(img, anchor, inv):
    """img at stored scale, anchor at stored scale; boxes back in game px (x inv)."""
    a = np.asarray(img)[:, :, 3]
    ys, xs = np.nonzero(a > ALPHA_HURT)
    if not len(ys):
        return []
    top, bot = int(ys.min()), int(ys.max()) + 1
    h = bot - top
    cuts = [top, top + round(h * 0.25), top + round(h * 0.70), bot]
    out = []
    for k in range(3):
        r = band_rect(a, cuts[k], cuts[k + 1], -anchor[0], -anchor[1], inv)
        if r:
            out.append(r)
    return out


def clip_floor(boxes):
    out = []
    for b in boxes:
        x, y, w, h = b
        if y >= 0:
            continue
        if y + h > 0:
            h = -y
        out.append([x, y, w, h])
    return out


def union(boxsets):
    """Band-wise union of several frames' 3-band hurtboxes."""
    n = max(len(b) for b in boxsets)
    out = []
    for k in range(n):
        rs = [b[k] for b in boxsets if len(b) > k]
        x0 = min(r[0] for r in rs); y0 = min(r[1] for r in rs)
        x1 = max(r[0] + r[2] for r in rs); y1 = max(r[1] + r[3] for r in rs)
        out.append([x0, y0, x1 - x0, y1 - y0])
    return out


def hitbox(tip, core, size):
    """A square of `size` round the tip, extended 40% of the way back toward Core."""
    s2 = size / 2
    bx, by = (core[0] - tip[0]) * 0.4, (core[1] - tip[1]) * 0.4
    x0 = min(tip[0] - s2, tip[0] - s2 + bx); x1 = max(tip[0] + s2, tip[0] + s2 + bx)
    y0 = min(tip[1] - s2, tip[1] - s2 + by); y1 = max(tip[1] + s2, tip[1] + s2 + by)
    return [x0, y0, x1 - x0, y1 - y0]


def clamp_box(b, fr):
    x0 = max(b[0], fr[0]); y0 = max(b[1], fr[1])
    x1 = min(b[0] + b[2], fr[0] + fr[2]); y1 = min(b[1] + b[3], fr[1] + fr[3])
    return [x0, y0, max(1, x1 - x0), max(1, y1 - y0)]


R = lambda v: int(round(v))
RB = lambda b: [R(v) for v in b]


def build_boxes(god, spec, data, store):
    inv = 1 / store
    clips = {}
    for clip, c in data.items():
        fw, fh, ax, ay = c['frame']
        fit = c['fit']
        frame = RB([-ax * fit, -ay * fit, fw * fit, fh * fit])
        att = c['meta'].get('attach', {})
        pt = lambda name, i: [v * fit for v in att[name]['right'][i]] if name in att else None
        strike = spec['strike'].get(clip)
        tipname = strike[0] if strike else spec['tip'].get(clip)
        frames = []
        for i, img in enumerate(c['frames']):
            hurt = hurt_for(img, c['anchor'], inv)
            if not is_air(clip, i):
                hurt = clip_floor(hurt)
            core = pt('Core', i) or [0, -150]
            tip = pt(tipname, i) if tipname else None
            hit = []
            if strike and i in strike[2] and tip:
                hb = hitbox(tip, core, strike[1])
                # Floor = anchor: a grounded strike's box never reaches below the floor line.
                if not is_air(clip, i) and hb[1] + hb[3] > 0:
                    hb[1] -= hb[1] + hb[3]
                hit.append(clamp_box(hb, frame))
                limb = strike[1] * 0.6
                lb = [tip[0] - limb / 2, tip[1] - limb / 2, limb, limb]
                if not is_air(clip, i) and lb[1] + lb[3] > 0:
                    lb[1] -= lb[1] + lb[3]
                hurt.append(clamp_box(lb, frame))
            f = {'hurt': [RB(clamp_box(b, frame)) for b in hurt], 'hit': [RB(b) for b in hit],
                 'tip': RB(tip) if tip else None, 'core': RB(core)}
            pts = {}
            for name in ['Strike_L', 'Strike_M', 'Strike_H', 'Strike_E', 'Head', 'RightHand', 'LeftHand']:
                p = pt(name, i)
                if p:
                    pts[name[-1] if name.startswith('Strike') else name] = RB(p)
            f['pts'] = pts
            frames.append(f)
        if clip in LOOPS:
            u = [RB(b) for b in union([f['hurt'] for f in frames])]
            for f in frames:
                f['hurt'] = [b[:] for b in u]
        if clip == 'crouch':
            # The crouch hold (frame 3) is the held pose; frames 1-2 dip toward it.
            pass
        clips[clip] = {'frame': frame, 'frames': frames}
    return clips


def write_boxes(god, spec, clips, path, extra_ents):
    lines = [
        f'// fight/data/{god}.boxes.js: GENERATED by tools/repack.py from the claygen sprites',
        '// (do not edit; hand edits go in fight/moves/<god>.js under boxOverrides / a move\'s boxes).',
        '// Schema: see fight/data/capsule.boxes.js. px from the feet anchor, facing right, y up negative.',
        '// hit: active frames only (Strike_* tip square, 40% back toward Core); hurt: 3 alpha bands,',
        '// clipped at the anchor line on grounded frames; pts: the frame\'s attach points (L/M/H/E/Head).',
        '',
        'export default ' + json.dumps({
            'god': god, 'heightPx': spec['target'],
            'frame': clips['idle']['frame'],
            'clips': clips, 'ents': extra_ents,
        }, separators=(',', ':')) + ';',
        '',
    ]
    open(path, 'w').write('\n'.join(lines))


# ───────────────────────── main ─────────────────────────

def repack(god, src, budget, out_root):
    global god_name
    god_name = god
    spec = GODS[god]
    groups = load_groups(src, god)
    store = 1.0
    while True:
        data, keys, sizes, place, pages, decoded, alpha_boxes = measure(groups, spec['target'], store)
        mb = decoded / 1e6
        print(f'{god}: store {store:.2f}: {len(keys)} frames, {len(pages)} page(s) '
              f'{" + ".join(f"{w}x{h}" for w, h in pages)}, decoded {mb:.1f} MB '
              f'(alpha boxes {alpha_boxes / 1e6:.1f} MB)')
        if mb <= budget:
            break
        if store <= 0.88 + 1e-6:
            print(f'FAIL {god}: {mb:.1f} MB > {budget} MB at store 0.88: cut idle, victory and intro to 12 frames')
            sys.exit(1)
        store = round(store - 0.02, 2)

    out = os.path.join(out_root, 'game', 'assets', 'sprites', god)
    os.makedirs(out, exist_ok=True)
    for f in os.listdir(out):
        if f.startswith(god) and (f.endswith('.webp') or f.endswith('.json')):
            os.remove(os.path.join(out, f))
    canv = [Image.new('RGBA', (w, h), (0, 0, 0, 0)) for w, h in pages]
    atlas = {'god': god, 'store': store, 'heightPx': spec['target'], 'pages': [], 'clips': {}}
    for k, (clip, i) in enumerate(keys):
        c = data[clip]
        t = c['trim'][i]
        p, x, y = place[k]
        canv[p].paste(c['frames'][i].crop(t), (x, y))
        ent = atlas['clips'].setdefault(clip, {
            'group': c['group'], 'fps': c['meta']['fps'], 'loop': c['meta']['loop'], 'fit': round(c['fit'], 5),
            'frames': [None] * len(c['frames']),
        })
        ax, ay = c['anchor']
        ent['frames'][i] = [p, x, y, t[2] - t[0], t[3] - t[1], round(t[0] - ax, 2), round(t[1] - ay, 2)]
    total = 0
    for n, im in enumerate(canv):
        name = f'{god}-{n}.webp'
        im.save(os.path.join(out, name), 'WEBP', quality=90, method=6, exact=False)
        sz = os.path.getsize(os.path.join(out, name))
        total += sz
        atlas['pages'].append(name)
    atlas['frameFormat'] = '[page, x, y, w, h, ox, oy] (stored px; ox/oy from the feet anchor; draw at 1/store)'
    # Attach points in game px (fit applied, not store).
    for clip, c in data.items():
        att = c['meta'].get('attach', {})
        atlas['clips'][clip]['pts'] = {k: [[round(v * c['fit'], 1) for v in p] for p in a['right']] for k, a in att.items()}
    atlas['decodedMB'] = round(decoded / 1e6, 1)
    json.dump(atlas, open(os.path.join(out, f'{god}.atlas.json'), 'w'), separators=(',', ':'))
    print(f'{god}: wrote {len(canv)} page(s), {total / 1e6:.2f} MB WebP')

    # Boxes (game px).
    clips = build_boxes(god, spec, data, store)
    ents = ENTS.get(god, {})
    bpath = os.path.join(out_root, 'game', 'src', 'fight', 'data', f'{god}.boxes.js')
    write_boxes(god, spec, clips, bpath, ents)
    print(f'{god}: wrote {os.path.relpath(bpath, out_root)} ({os.path.getsize(bpath) / 1000:.0f} KB)')

    # Preview strip: idle loop + one strike pose per move, half game size.
    picks = [('idle', i) for i in range(len(data['idle']['frames']))] + spec['preview']
    half = 0.5 / store
    cells = []
    for clip, i in picks:
        c = data[clip]
        t = c['trim'][i]
        im = c['frames'][i].crop(t)
        im = im.resize((max(1, round(im.width * half)), max(1, round(im.height * half))), Image.LANCZOS)
        ax, ay = c['anchor']
        cells.append((clip, i, im, (t[0] - ax) * half, (t[1] - ay) * half))
    sizes = [(im.width, im.height) for _, _, im, _, _ in cells]
    pl, pg = shelf_pack(sizes)
    assert len(pg) == 1
    sheet = Image.new('RGBA', tuple(pg[0]), (0, 0, 0, 0))
    pj = {'god': god, 'scale': 0.5, 'image': f'{god}.preview.webp', 'idle': [], 'strike': {}}
    for k, (clip, i, im, ox, oy) in enumerate(cells):
        _, x, y = pl[k]
        sheet.paste(im, (x, y))
        rec = [x, y, im.width, im.height, round(ox, 1), round(oy, 1)]
        if clip == 'idle' and k < len(data['idle']['frames']):
            pj['idle'].append(rec)
        else:
            pj['strike'][clip] = {'frame': i, 'rect': rec}
    q = 90
    while True:
        ppath = os.path.join(out, f'{god}.preview.webp')
        sheet.save(ppath, 'WEBP', quality=q, method=6)
        if os.path.getsize(ppath) <= 400_000 or q <= 50:
            break
        q -= 5
    pj['quality'] = q
    json.dump(pj, open(os.path.join(out, f'{god}.preview.json'), 'w'), separators=(',', ':'))
    psz = os.path.getsize(ppath)
    print(f'{god}: preview {sheet.width}x{sheet.height} q{q}, {psz / 1000:.0f} KB ({"ok" if psz <= 400_000 else "OVER 400 KB"})')
    ok = decoded / 1e6 <= budget
    print(f'{god}: GATE decoded {decoded / 1e6:.1f} MB <= {budget} MB at store {store:.2f}: {"PASS" if ok else "FAIL"}')
    return decoded / 1e6, store


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('gods', nargs='+')
    ap.add_argument('--src', default=os.path.join(ROOT, '.gamegen', 'candidates', 'sprites'))
    ap.add_argument('--budget', type=float, default=110)
    a = ap.parse_args()
    for g in a.gods:
        repack(g, a.src, a.budget, ROOT)


if __name__ == '__main__':
    main()
