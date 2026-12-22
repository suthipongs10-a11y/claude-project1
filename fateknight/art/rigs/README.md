# Knight rigs (art/rigs/kNNN.json)

Each knight's card (`game/public/assets/cards/KNNN.webp`, 240x283) is cut into parts by polygons and posed at joints by `art/hd_puppet.py`. Coordinates are card pixels.

    python3 art/hd_puppet.py grid  kNNN OUT.png   # card x5 with coordinate lines: 10 px apart, labels every 20. Label N is at line N
    python3 art/hd_puppet.py check kNNN OUT.png   # your outlines + cut parts + 12 key poses in one picture

Worked examples: `k002.json` (both hands on a sword), `k021.json` (bow), `k019.json` (robe, casting hand, staff in the other hand). `k001` in `hd_rigs.py` shows a plain one-hand sword.

## File
    {"move":"swing","fx":"spark","glow":"#ffc84a","bulk":1.0,"clean":[],"robe":false,
     "joints":{"neck":[x,y],"hip":[x,y],"shoulder":..,"elbow":..,"wrist":..,"grip":..,"tip":.., "shoulderO":.., "hipN","kneeN","ankN","hipF","kneeF","ankF","cape","tabard", ...},
     "parts":[["cape",[[x,y],...]], ...  BACK TO FRONT ],
     "attach":{"quiver":"torso"}}

**move** how it fights:
- `swing` one-hand sword / axe / sabre / dagger; `heavy` one-hand mace, hammer, flail (blow into the ground)
- `two` great weapons held in both hands; `spear` spear, lance, trident, halberd used to thrust
- `aim` bow, crossbow, gun, cannon, ballista held aimed; `staff` staff, sceptre, banner, bell, scales, hourglass held up (magic bursts at its top)
- `cast` an open or glowing hand, a tome, an orb, a flask, a lute (magic bursts from the hand); `fist` fists, claws, gauntlets
- `dual` a blade in each hand: the second one is part `off`, with joints `gripO` and `tipO`

**fx** `fire` embers, `lava` lightning/cracks, `shard` crystals, `spark` twinkles, `leaf` leaves/feathers/petals, `wind` swirls, `rune` runes/tech squares, `drop` water/poison/bubbles. **glow** the main colour of the card's light.

**parts** (use those that exist): `cape` (also `cape2`...), `back...` (wings, extra arms, banners on the back), `legF`, `legN`, `armO` (the arm WITHOUT the weapon), `off` (shield or whatever that hand holds), `torso`, `skirt` (cloth over the legs), `tabard` (centre cloth), `head`, `weapon`, `armW` (weapon arm incl. hand), `handW` (optional: fingers over the grip), `pauld` (shoulder plate over the weapon arm). Any other name needs `attach` to one of: torso, head, armO, armW, weapon, back, skirt, off, root.
- `legN` is the leg on the LEFT of the picture, `legF` the one on the right. One polygon per whole leg, hip to sole: it is split at the knee and ankle joints. Draw it up under the torso / skirt so nothing gaps when it moves.
- `armW` is split at `elbow` and `wrist`. **Leave `elbow` and `wrist` out** when both hands hold the weapon (then `armW` = both forearms and hands, `shoulder` = middle of the chest) and always for `aim`.
- `grip` = the hand on the weapon, `tip` = the striking end (arrow head, muzzle, top of the staff, blade point, fist or finger tips; for `cast` just past the hand).
- `neck` and `hip` are the turning points of head and body. `gripO` lets the `off` item turn in the hand.
- `robe:true` when a long skirt hides most of the legs (short steps). No visible legs at all: leave the legs out, everything rests on `skirt`.

**Drawing rules**
1. Follow the dark outline of the figure closely (within 1-2 px) wherever a part borders the background or glowing light; plain card background just inside the polygon is removed by itself, glow is NOT.
2. Where a part goes under another part, run it well under (10-20 px): hidden area is painted in by itself.
3. Everything of the figure belongs to exactly one visible part: no piece of armour, cloth, hair or shoulder plate may be missing from the outlines. Leave out magic circles, light trails, sparks, floating pieces and the ground.
4. A light trail lying across a part: list the part in `clean` (pixels in the glow colour are replaced). Never for a part that has that colour itself (gold trim with gold glow).
   Light of a colour that `clean` cannot tell apart (white wind, gold on gold): `"erase":{"legN":[[x,y],...]}` = one polygon over that light; what it covers is painted anew from the rest of the part.
   Very dark cloth or armour that gets eaten as background: name the part in `"solid":["cape"]` and draw its outline exactly.
   Riders, chariots, wide mounts, floating figures: give `"ground":[x,y]` = the middle of what stands on the ground (hooves, wheels) so the whole figure is scaled and placed by that; the picture is about 1.2 x figure height wide on each side.
5. `bulk` real size: 0.92 small / slight, 1.0 normal, 1.08 heavy, 1.15 giants. `crest` = px of plume or horns above the helmet, so the BODY stays the same size as others.
6. 10-30 points per part are enough.

**Seen in the first rounds**
- `two`: draw `armW` as one polygon with a bridge along the shaft that joins the two fists; `tip` = the far end of the head measured ALONG the shaft (a blade point off to the side makes the swing start wrong).
- A shield is `off`: give `gripO` (its middle) so it stays upright, and follow its rim exactly.
- Legs cut off by the bottom of the card: put the ankle joints about 18 px above the last row and let the polygon run to y 283.
- Sword still in its sheath on the card (k131, k132)? `"blade":[x,y]` = where the blade starts on the hilt, joint `tip` = where its point would be: a blade is drawn in the fighting poses only.
- Only one leg visible (the other behind a shield or light)? Draw it as `legN` and give `"twin":[dx,dy]`: the second leg is a darker copy that far away. No legF part, no F joints.
- Flags, chains, tassels on a weapon belong to the weapon polygon (or a part attached to `weapon`).

**Judge the check picture:** idle must look like the card; no holes or floating bits in any pose; arm and weapon stay joined; the weapon does not carry background or glow with it; feet on one line; walk legs under the body.
