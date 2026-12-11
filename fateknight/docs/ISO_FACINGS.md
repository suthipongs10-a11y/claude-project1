# Iso 3/4 facing sheets

Every unit sheet (knights, enemies, minions, beasts, bosses) has, besides its side sheet, two
3/4 views drawn by the same rig with the same identity and animation rows:

| facing | file | looks toward | mirror (`flipX`) for |
|---|---|---|---|
| `f` front | `sprites/<key>_f.webp` | the camera, down-right (SE) | down-left (SW) |
| `b` back  | `sprites/<key>_b.webp` | away, up-right (NE) | up-left (NW) |

The front shows face/visor, chest, both arms and the weapon; the back shows the back, cape,
and the shield / weapon silhouette. The side sheet (`sprites/<key>.webp`) is unchanged.

## Manifest (`game/public/assets/sprites.json`)

Backward compatible: the side entry is untouched, the facings are an extra `faces` field.

```jsonc
"knight_k001_base": {
  "file": "sprites/knight_k001_base.webp", "cell": 96, "pivot": [40, 86],
  "anims": { "idle": { "row": 0, "frames": 6, "fps": 6 }, ... },
  "faces": {
    "f": { "file": "sprites/knight_k001_base_f.webp", "cell": 96, "pivot": [48, 80],
           "yaw": 36, "tilt": 0.36,
           "anims": { "idle": {...}, "walk": { ..., "stride": 42, "plant": [0, 4], "hz": [1.3, 1.8] },
                      "attack": { ..., "contact": 2 }, ..., "kneel": {...}, "rise": {...} } },
    "b": { ... }
  }
}
```

- `cell` / `pivot` are per facing (a front view can need a taller or wider cell than the side view;
  frames are fitted so nothing touches the cell edge). Always anchor a facing sprite with its own pivot.
- `anims` holds the same metadata as the side sheet (`contact`, `air`, walk gait), row layout
  `row * cols + frame` with `cols = max(frames)`.
- Rows: `idle walk attack hit guard death attack2 skill cast ult victory` (those the unit has);
  bosses also `stomp roar`; knights' front sheets also `kneel rise` (summon cinematic).
- `yaw` / `tilt` record the projection used (degrees from side view / vertical squash) for reference.

## Runtime (`game/src/scenes/sheets.ts`)

| key | meaning |
|---|---|
| `<key>` | side texture, anims `<key>:<anim>` (as before) |
| `<key>@f`, `<key>@b` | facing textures, anims `<key>@f:<anim>`, `<key>@b:<anim>` |

```ts
import { ensureFaces, releaseFaces, faceKey, faceAnim, faceMeta, hasFace, sheetMeta } from './sheets';
await ensureFaces(game, ['knight_k001_base'], ['f']);           // or ensureSheets(game, ['knight_k001_base@f'])
const m = faceMeta('knight_k001_base', 'f')!;                     // file, cell, pivot, anims
scene.add.sprite(x, y, faceKey(k, 'f')).setOrigin(m.pivot[0] / m.cell, m.pivot[1] / m.cell)
  .play(faceAnim(k, 'f', 'idle'));                                // .setFlipX(true) for SW
releaseFaces(game, [k]);                                           // drop now, or let releaseSheets() age them out
```

- URLs go through `sheetUrl()` (content hash from `vite.config.ts`, which hashes every file in
  `public/assets/sprites`, facings included).
- `registerAnims()` takes side or facing keys; its missing-frame guard (stale, shorter sheet ->
  frame 0) covers both.
- `releaseSheets(game, keep)` counts facing textures against the same budget; keeping `<key>`
  also keeps its `@f` / `@b` sheets.
- Facing sheets are never core (boot-loaded); load them per scene.
- In use: the summon cinematic shows the newcomer from the front (`@f` idle, kneel, rise, a
  victory flourish), falling back to the side sheet if the facing sheet is missing.

## Building (`fateknight/art`)

```sh
python3 art/build_all.py                       # everything, facings included
python3 art/build_all.py --no-faces            # everything except the facing sheets
python3 art/build_all.py --faces               # facing sheets only (all units, multiprocess)
python3 art/build_all.py --faces --only k001,b_medusa --preview   # some units; previews in art/preview
python3 art/build_all.py --only e_gray_wolf    # side sheets of some units; keeps their faces blocks
```

Code: `art/iso.py` (projection, `IsoRig` humanoid / mounted, `build_beast`, `build_thorn`),
`art/iso_head.py` (3/4 helms and heads, all 21 helm types). The side rig pose is projected:
a side point `(x, y)` plus a lateral offset `w` maps to
`X = xc + v·sin(yaw) − w·cos(yaw)`, `Y = y + tilt·(v·cos(yaw) + w·sin(yaw))` with yaw 36° (front) /
144° (back), tilt 0.36 (heads use 26°/146°, tilt 0.2; quadrupeds 42°/138°). Weapons, shields,
wings, tails, mounts and beasts reuse the side drawing code in projected planes.
