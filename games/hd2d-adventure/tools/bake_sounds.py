#!/usr/bin/env python3
"""The sounds of the game: one file for all (assets/sound.bin) and the list of its cuts (src/sounds.js).

  python3 tools/bake_sounds.py RAW

RAW is a folder with one folder for each pack of CREDITS below, named as in PACKS, holding the files as they were downloaded.
Needs numpy, scipy and ffmpeg. Who made them, and on what terms, is written into src/sounds.js and shown in the game and on the website.
Some packs may be used in a game but not handed on as files: the raw files never go into the repository, and what is baked is an mp3 whose bytes
are mixed up (veil), so that nobody can lift a pack out of it.

A line of the recipe is one sound; what stands between '|' are its variants, what is joined with '+' lies on top of each other:
  pack/file  g-6 = 6 dB quieter   @40 = 40 ms later   t300 = 300 ms long   r1.2 = faster and higher   c = begins just before its loudest
  moment   s200 = begins 200 ms in   hp300 lp4000 = without what is below / above   A name in <> is made here, note by note.
"""
import os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy import signal

SR = 44100
# '400': the name of each file has the first word of its folder before it (combat_kick.wav), for names come twice in that pack
PACKS = {  # short name: folder in RAW
  'sn': '20-sword-sound-effects-attacks-and-clashes', 'fx': 'fantasy-sound-effects-tinysized-sfx', 'fw': 'fantasy-weapons-and-apparel-sfx-library', 'ken': '50-rpg-sound-effects', 'art': 'rpg-sound-pack', 'rpg': '80-cc0-rpg-sfx', 'cr': '80-cc0-creature-sfx', 'cr2': '80-cc0-creture-sfx-2',
  'bat': 'battle-sound-effects', 'pun': '37-hitspunches', 'mon': 'monster-sound-pack-volume-1', 'gob': 'goblins-sound-pack', 'zom': 'zombies-sound-pack', 'zv': 'zombie-skeleton-monster-voice-effects', 'wet': '40-cc0-water-splash-slime-sfx', 'deep': 'cc0-deep-monster-roar', 'cure': 'cure-magic', 'com': '150-combat-sound-effects', 'mag': 'magic-spell-sfx', 'wolf': 'wolf-monster-sound',
  'nox': 'nox', 'obs': 'obsydianx', 'ath': 'atelier', 'cow': 'filmcow', 'shape': 'shapeforms', '400': '400', 'kron': 'kronbits' }

def two(a, lst, tail=''): return ' | '.join(f'{a}{x}{tail}' for x in lst.split())
def feet(what, lst, how='t300'): return ' | '.join(f'nox/Footsteps_{what}_{x}* {how}' for x in lst.split())
def voice(k, who, **o): return {k + part: ' | '.join(f'nox/Voice_{who}_{what}_Mono_{x}*' + (' t1500' if part == 'die' else '') for x in lst.split()) for part, (what, lst) in o.items()}
PUNCH = ['com/impact_punch_medium_%03d*' % i for i in range(5)]
HEAVY = ['com/impact_punch_heavy_%03d*' % i for i in range(5)]
R = {
  # ---- steel. The blow itself, then what it does when it lands
  'sword': 'shape/Blade Slash Short 01* + shape/WHOOSH_AIRY_FLUTTER_01* c g-6 | sn/sword.7.ogg s60 + shape/Blade Swing Noise Slice 02* g-3 | 400/weapons_sword_slice* c t260 + bat/swish_4.wav g-5 | sn/sword.10.ogg s60 t420 + shape/Blade Swing Noise Slice 02* g-4 r1.1 | shape/Blade Slash Short 01* r.88 + bat/swish_4.wav g-7',
  'swordbig': 'shape/Dagger Slash 01* r.75 + bat/swish_3.wav g-4 r.75 | shape/Blade Slash Short 01* r.7 + shape/WHOOSH_AIRY_FLUTTER_01* g-4 r.75 | art/sword-unsheathe3.wav + shape/Blade Slash Short 01* g-3 r.78 @30 + bat/swish_3.wav g-5 r.8',
  'cut': f'shape/Gore Splat Stab Poke 03* t230 + shape/Blade Slash Short 01* g-4 r1.2 t200 + {PUNCH[0]} g-4 | 400/combat_splat_quick* + sn/sword_clash.5.ogg g-8 + shape/PUNCH_PERCUSSIVE_HEAVY_09* c g-4 | fx/apple-cut-02.wav + sn/sword_clash.4.ogg g-9 + shape/PUNCH_PERCUSSIVE_HEAVY_08* c g-3 | rpg/blade_03.ogg g-5 + shape/Gore Splat Stab Poke 03* t200 r1.12 g-2 + {PUNCH[3]} g-3 | fx/apple-cut-01.wav + 400/weapons_sword_light* g-9 t160 + 400/combat_punch_2* g-3',
  'cutbig': f'shape/Gore Splat Stab Poke 03* t420 r.85 + shape/Blade Metal Impact Recoil 01* g-7 t420 + {HEAVY[0]} g-1 | 400/combat_splat_double_quick* + sn/sword_clash.1.ogg g-6 + shape/PUNCH_INTENSE_HEAVY_03* c g-2 t320 | fx/apple-cut-01.wav r.8 + shape/Blade Slash Short 01* g-3 r.85 + shape/PUNCH_DESIGNED_HEAVY_86* c g-1',
  'knife': 'shape/Dagger Slash 01* c r1.35 t200 + bat/swish_4.wav g-9 r1.5 | shape/Blade Slash Short 01* r1.4 t180 | rpg/blade_01.ogg + shape/Whoosh Short Light 03* g-5 r1.2 | rpg/blade_02.ogg + shape/Blade Swing Noise Slice 02* g-6 r1.5 | ken/knifeSlice2.ogg s250',
  'stab': f'shape/Gore Splat Stab Poke 03* t170 r1.3 + sn/sword_clash.7.ogg g-11 r1.2 + {PUNCH[1]} g-7 r1.3 | 400/combat_splat_quick* t190 r1.15 + rpg/blade_01.ogg c g-8 r1.2 + shape/PUNCH_PERCUSSIVE_HEAVY_08* c g-6 r1.2 | fx/apple-cut-03.wav c r1.25 + shape/Dagger Slash 01* c g-8 r1.4 t150 + {PUNCH[3]} g-7 r1.3 | fx/apple-cut-02.wav r1.15 + sn/sword_clash.6.ogg g-11 r1.1 + 400/combat_punch_2* g-7 r1.2',
  'swing': 'shape/WHOOSH_ARM_SWING_01_WIDE* + bat/swish_2.wav g-5 | 400/other_whoosh_2* + bat/swish_4.wav g-5 | shape/Whoosh Short Light 03* r.8 + art/swing.wav g-3 r.8 | shape/WHOOSH_AIRY_FLUTTER_01* c t220 r1.15', 'swingbig': 'shape/WHOOSH_AIRY_FLUTTER_01* r.8 + bat/swish_3.wav g-4 r.7 | shape/WHOOSH_ARM_SWING_01_WIDE* r.65 + bat/swish_4.wav g-3 r.65 | shape/WHOOSH_AIRY_FLUTTER_01* r.68 + bat/swish_2.wav g-5 r.6',
  'punch': 'shape/PUNCH_PERCUSSIVE_HEAVY_08* + shape/HIT_SLAP_07* g-9 | shape/PUNCH_PERCUSSIVE_HEAVY_09* c + shape/HIT_SHORT_04* g-9 | 400/combat_punch* t240 + shape/CLOTHING_MATERIAL_MOVEMENT_01* g-12 | shape/PUNCH_DESIGNED_HEAVY_74* c + 400/combat_slap* g-10 | 400/combat_punch_3* + shape/HIT_SLAP_07* g-10 r.9 | shape/PUNCH_CLEAN_HEAVY_10* + 400/combat_punch_2* g-3', 'punchbig': 'shape/PUNCH_INTENSE_HEAVY_03* c + 400/combat_kick* g-3 | shape/PUNCH_DESIGNED_HEAVY_23* c + shape/HIGH_SNAP_02* g-13 + 400/combat_kick* g-4 r.9 | shape/PUNCH_SQUELCH_HEAVY_05* t300 + shape/PUNCH_DESIGNED_HEAVY_86* c g-2 | shape/PUNCH_DESIGNED_HEAVY_86* c r.85 + 400/combat_punch* g-3 r.85',
  'blunt': f'shape/HIT_METAL_WRENCH_HEAVIEST_02* + {HEAVY[0]} g-3 | {HEAVY[2]} + ken/chop.ogg g-5 r.7 + fx/metal-hammer-hit-02.wav g-12 t200 | shape/HIT_METAL_WRENCH_HEAVIEST_02* r.85 + shape/PUNCH_INTENSE_HEAVY_03* c g-3 t300 | {HEAVY[4]} + rpg/item_stone_01.ogg g-7 t180',
  'clang': 'shape/Blade Metal Impact Recoil 01* t450 | 400/weapons_sword_clash* | fw/sword-knife-clash-03.wav t400 | 400/weapons_sword_clash_2* | shape/Blade Metal Impact Recoil 01* t380 r1.15 | fw/sword-knife-clash-09.wav t400',
  # ---- bow
  'bow': 'bat/Bow.wav c + bat/swish_2.wav g-8 @20 r1.3 | bat/Bow.wav c r1.12 + bat/swish_4.wav g-9 @15 r1.5 | bat/Bow.wav c r.92 + bat/swish_2.wav g-8 @20 r1.5', 'bowbig': 'bat/Bow.wav c r.75 + bat/swish_3.wav g-3 @20 | bat/Bow.wav c r.7 + bat/swish_4.wav g-3 @25 r.8',
  'arrow': 'com/SmallImpact_01* + 400/materials_cork_stabbed* g-2 r1.3 | com/SmallImpact_03* + fx/apple-cut-02.wav g-4 r1.4 | 400/materials_cork_stabbed* r1.15 + 400/combat_splat_quick* g-7 t150 r1.2 | com/SmallImpact_02* + ken/chop.ogg g-4 r1.5',
  # ---- spells: spoken, gathered, landing (small, great), for each light a weapon can have
  'cast': 'rpg/spell_01.ogg | art/magic1.wav | mag/magical_5.ogg t700 g-1 | art/spell.wav t600', 'charge': 'com/Retro Charge StereoUP 01* t1000 | com/Retro Charge Magic 11* t900', 'gust': 'rpg/spell_02.ogg + bat/swish_3.wav g-3 r.8 | com/Wind Spell Impact 5* c t700 r1.3',
  'heal': 'cure/Cure1.wav | cure/Cure3.wav | cure/Cure5.wav | cure/Cure8.wav', 'ward': 'shape/Activate Glyph Forcefield* c t900 | com/Healing Spell Impact 10* + shape/Glyph Activation Light 01* c g-6 t700 | com/Healing Spell Impact 4* + shape/Activate Glyph Forcefield* c g-6 t700 r1.2', 'shade': 'com/GravityBomb_01* | com/GravityBomb_02* | mag/magical_6_0.ogg t700',
  'fire': 'rpg/spell_fire_07.ogg | com/Fire Spell Impact 5* c t480 r1.3 | rpg/spell_fire_02.ogg t450', 'frost': 'com/BreakGlass_01* g-4 + com/Ice Spell Impact 5* c t400 r1.2 | com/BreakGlass_02* g-4 + com/Ice Spell Impact 4* c t420 r1.25 | com/BreakGlass_03* g-4 + com/Ice Spell Impact 3* c t420 r1.3',
  'storm': 'com/ElectroZap* | com/HeavyZap* | com/Retro Electric Sparks 01* t450 | shape/PUNCH_ELECTRIC_HEAVY_02* c t420 r1.2', 'holy': 'com/Healing Spell Impact 15* c t500 | com/Healing Spell Impact 9* c t520 | com/Healing Spell Impact 12* c t520',
  'shadow': 'com/GravityBomb_02* r1.3 | com/EnergyZap* + com/GravityBomb_01* g-5 r1.4 | art/shade14.wav g-4 + com/GravityBomb_03* g-3 r1.4', 'earth': 'rpg/stones_01.ogg + com/SmallImpact_01* | rpg/stones_03.ogg + com/SmallImpact_03* | rpg/item_stone_01.ogg + com/SmallImpact_02*',
  'venom': 'wet/slime_03.ogg | wet/slime_08.ogg | com/slime_000*', 'wind': 'com/Wind Spell Impact 1* c t420 r1.4 | com/Wind Spell Impact 4* c t420 r1.4 | bat/swish_3.wav r.9', 'tide': 'com/Water Spell Impact 2* c t500 r1.2 | com/Water Spell Impact 3* c t500 r1.2',
  'bigfire': 'com/explosion_crunch_000* + com/Fire Spell Impact 4* c g-2 t900 | com/explosion_crunch_001* t1000 + rpg/spell_fire_06.ogg g-5', 'bigfrost': 'com/Ice Spell Impact 1* c t1000 | com/Ice Spell Impact 2* c t1000', 'bigstorm': 'com/ElectricExplosion* + com/Lightning Spell Impact 2* c g-2 t1000 | com/Lightning Spell Impact 4* c t1100 + com/HeavyZap* g-5 | shape/PUNCH_ELECTRIC_HEAVY_05* c t700 + com/Lightning Spell Impact 2* c g-3 t1000',
  'bigholy': 'com/Healing Spell Impact 1_* c t900 + com/low_frequency_explosion_001* g-3 | com/Healing Spell Impact 7* c t900 + com/low_frequency_explosion_001* g-3 | shape/Glyph Activation Light 01* c t1100 + com/Healing Spell Impact 7* c t900 g-2 + cow/big distant thump 1* g-5 t700', 'bigshadow': 'com/Retro Impact 20* + com/GravityBomb_03* g-3 | com/low_frequency_explosion_001* + mag/magical_6_0.ogg g-4 t900', 'bigearth': 'com/Earth Spell Impact 2* | com/Earth Spell Impact 4* c t1000 | cow/big distant thump 2* t900 + rpg/stones_04.ogg g-2 + rpg/stones_02.ogg g-4 @160',
  'bigvenom': 'com/Plant Spell Impact 1* c t900 + cow/goo 12* c g-3 t700 | com/Plant Spell Impact 3* c t900 + wet/slime_08.ogg g-4', 'bigwind': 'com/Wind Spell Impact 2* c t1000 | com/Wind Spell Impact 3* c t1000', 'bigtide': 'com/Water Spell Impact 1* c t900 | com/Water Spell Impact 5* c t900', 'bigblast': 'com/explosion_crunch_003* t900 | com/Retro Explosion Short 01* | com/explosion_crunch_000*', 'thud': 'cr2/stomp_01.ogg + cow/big distant thump 1* c g-3 t600 | com/low_frequency_explosion_001* t420 + cow/big distant thump 3* c g-3 t700 | cow/big distant thump 2* c t700 + 400/weapons_harsh_thud* g-3',
  # ---- voices: said when it goes for somebody, when it is hit, when it falls
  'slimecry': 'cow/goo 3* c r1.8 t480 + art/slime6.wav g-3 | cow/goo 12* c r1.7 t480 + art/slime7.wav g-3 | cow/goo 6* c r1.8 t450 + art/slime9.wav g-3', 'slimehurt': '400/combat_squelching_3* t260 + art/slime1.wav g-2 | shape/PUNCH_SQUELCH_HEAVY_01* c t260 r1.2 + art/slime3.wav g-3 | cow/goo 9* c r1.9 t260 + art/slime4.wav g-2 | shape/PUNCH_SQUELCH_HEAVY_05* t260 r1.25 + art/slime10.wav g-3', 'slimedie': '400/combat_squelching_2* t620 + cow/goo 1* c r1.6 t600 g-2 | 400/combat_squelching_1* + art/slime8.wav g-2 | cr2/slime_08.ogg + cow/goo 15* c r1.6 t650 g-2',
  'pigcry': 'cr2/grunt_06.ogg | cr2/grunt_08.ogg | cr2/grunt_09.ogg', 'pighurt': 'cr/hurt_04.ogg | cr/hurt_05.ogg | cr/grunt_03.ogg', 'pigdie': 'cr2/die_03.ogg | cr/grunt_01.ogg',
  'bigcry': 'cr/troll_01.ogg | cr/troll_02.ogg | art/giant2.wav | art/ogre2.wav', 'bighurt': 'art/ogre1.wav | art/ogre5.wav | cr/troll_03.ogg | cr/hurt_05.ogg r.8', 'bigdie': 'art/ogre4.wav r.85 | art/ogre3.wav r.8 | cr2/monster_12.ogg r.85',
  'dogcry': 'cr/barking_01.ogg r.85 | cr/barking_01.ogg | cr2/monster_09.ogg', 'doghurt': 'cr/hurt_03.ogg | cr/barking_02.ogg r1.1', 'dogdie': 'cr/howl.ogg r1.2 | cr/weird_01.ogg', 'howl': 'cr/howl.ogg | cr/howl.ogg r.88 | kron/Retro Wolf B 02*',
  'catcry': 'cr2/monster_15.ogg | cr2/roar_04.ogg r1.3 | cr/grunt_03.ogg', 'cathurt': 'cr/hurt_03.ogg r.9 | cr/grunt_05.ogg', 'catdie': 'cr2/roar_04.ogg | cr2/monster_12.ogg r1.1',
  'bugcry': 'cow/bug people 5* t620 r1.1 | cow/bug people 8* t700 r1.1 | cow/bug people 2* c t600 r1.15 | cr/bug_04.ogg | cr2/bug_05.ogg', 'bughurt': 'cow/bug people 13* c t240 r1.25 | cr2/bug_06.ogg | cr2/bug_08.ogg | cow/bug people 5* c t220 r1.35 | cr2/bug_11.ogg', 'bugdie': 'cow/bug people 11* c t650 r1.1 + 400/combat_crunch_quick* g-4 @90 | cr2/bug_07.ogg + 400/combat_crunch_splat_2* g-3 @60 | cow/bug people 8* c t600 r.95 + 400/combat_crunch_splat* c g-3 @110 t320',
  'birdcry': 'cr/roar_03.ogg r1.25 | mon/monster-10.wav r1.2 | cr/cute_04.ogg r1.2 | kron/Retro Crow 01* c t650 r1.1', 'birdhurt': 'cr/hurt_01.ogg r1.25 | cr/hurt_02.ogg r1.2 | rpg/creature_misc_04.ogg', 'birddie': 'cr2/die_01.ogg r1.2 | cr2/die_02.ogg r1.3',
  'batcry': 'rpg/creature_misc_06.ogg | rpg/creature_misc_07.ogg | rpg/creature_misc_08.ogg', 'bathurt': 'cr/eat_03.ogg | rpg/creature_misc_07.ogg r1.2', 'batdie': 'cr2/die_04.ogg r1.2 t420 | rpg/creature_misc_06.ogg r.8',
  'gobcry': two('gob/goblin-', '1 2 5 11', '.wav'), 'gobhurt': two('gob/goblin-', '6 7 8 10', '.wav'), 'gobdie': two('gob/goblin-', '4 9', '.wav'),
  'deadcry': 'zv/zombieYell3.wav | zv/zombieYell8.wav | zom/zombie-24.wav | zom/zombie-5.wav', 'deadhurt': 'zv/zombieYell2.wav | zv/zombieYell7.wav | zv/zombieYell10.wav', 'deaddie': two('zv/zombieDeath', '1 2 3 4', '.wav'),
  'bonecry': 'zv/zombieYell8.wav r.9 + rpg/wood_02.ogg g-6 | zom/zombie-24.wav r.85 + rpg/wood_04.ogg g-6', 'bonehurt': '400/combat_bone_snap* c t240 | rpg/wood_01.ogg + 400/materials_bamboo_drop* g-3 | rpg/item_wood_03.ogg | 400/materials_wood_small_drop* + rpg/wood_03.ogg g-3', 'bonedie': 'zv/zombieDeath3.wav + 400/combat_bone_snap* c g-3 @120 t300 + 400/materials_bamboo_drop* g-4 @300 | zv/zombieDeath1.wav r.85 + rpg/wood_01.ogg g-3 @130 + 400/materials_wood_small_gather* g-4 @260',
  'ghostcry': two('art/shade', '1 3 5 14', '.wav'), 'ghosthurt': two('art/shade', '2 15', '.wav r1.15'), 'ghostdie': two('art/shade', '4 10 11', '.wav'),
  'dragoncry': 'rpg/creature_roar_02.ogg | rpg/creature_roar_03.ogg | cr/roar_02.ogg', 'dragonhurt': 'cr/monster_03.ogg | rpg/creature_hurt_01.ogg | cr2/monster_15.ogg r.85', 'dragondie': 'cr2/roar_05.ogg | cr2/roar_06.ogg | rpg/creature_monster_03.ogg',
  'snakecry': 'cr/breath.ogg r1.2 | cr/spit_01.ogg | cr2/breath_02.ogg r.85', 'snakehurt': 'cr/spit_03.ogg | cr2/breath_02.ogg r1.3', 'snakedie': 'cr2/die_04.ogg r.9 t560 | cr/spit_02.ogg',
  'leafcry': 'ken/creak1.ogg | ken/creak3.ogg | cr2/weird_08.ogg', 'leafhurt': 'fx/wood-twigs-break-01.wav t260 | fx/wood-twigs-break-02.wav t260 | rpg/item_wood_02.ogg', 'leafdie': 'ken/creak2.ogg + fx/wood-twigs-break-01.wav g-3 @200 t300 | ken/creak1.ogg r.8 + fx/wood-twigs-break-02.wav g-3 @200 t300',
  'cutecry': 'cr/cute_01.ogg | cr/cute_02.ogg | cr/cute_07.ogg', 'cutehurt': 'cr/cute_08.ogg r1.2 | cr/cute_07.ogg r1.3 | cr/cute_10.ogg r1.3', 'cutedie': 'cr/cute_03.ogg r.9 | cr/cute_09.ogg r.9',
  'frogcry': 'cr/burp_01.ogg t500 | cr/grunt_04.ogg', 'froghurt': 'cr/burp_02.ogg r1.3 t300 | cr/weird_02.ogg', 'frogdie': 'cr/burble_02.ogg | cr/burble_01.ogg t700',
  'stonecry': 'shape/Rotate Stone 03* + rpg/stones_02.ogg g-3 + art/giant3.wav g-3 r.8 | rpg/stones_04.ogg + art/giant1.wav g-3 r.8 + 400/materials_stone_push_short* c g-4 t500', 'stonehurt': 'rpg/item_stone_01.ogg | rpg/stones_01.ogg t260 | rpg/stones_03.ogg t260', 'stonedie': 'rpg/stones_04.ogg + art/giant5.wav r.7 + rpg/stones_02.ogg @220 g-2 | rpg/stones_02.ogg + art/ogre4.wav r.7 g-1 + rpg/stones_04.ogg @240 g-2',
  'monkeycry': 'mon/Monster-4.wav r1.2 | mon/Monster-7.wav r1.2 | mon/Monster-8.wav r1.2', 'monkeyhurt': 'mon/monster-10.wav | mon/Monster-8.wav r1.35', 'monkeydie': 'mon/Monster-6.wav r1.15 | mon/Monster-3.wav r1.15',
  'roar': 'cr2/roar_06.ogg r.8 + cow/big distant thump 4* g-8 | rpg/creature_roar_03.ogg r.75 + com/low_frequency_explosion_001* g-10 | deep/monster_roar.wav c t1500 | kron/Retro Roar 02* r.8 + cr2/roar_06.ogg g-5 r.7', 'wail': two('art/shade', '6 7 12 13', '.wav'),
  # ---- hands, pockets and feet
  'coin': 'shape/Coin Dropped on Ceramic Dish* t420 | shape/Coin Dropped on Wood Rattle* | 400/items_coins_gather_small* | 400/items_coin_jingle_small* | shape/Coin Flung* c t380', 'coins': 'shape/Coins_Bottlecaps_Drop* | shape/Coins In Sack Dropped on Wood* | 400/items_coins_gather_medium* | shape/Coins in Sack Dropped on Soft Surface* + 400/items_coins_gather_quick* g-3 @120', 'pick': 'nox/Backpack_Small_Polyester_PickUp* t280 + rpg/item_misc_01.ogg g-3 | 400/items_item_equip* + rpg/item_misc_02.ogg g-3 | rpg/item_misc_05.ogg | 400/materials_wood_small_pickup* t260 + shape/CLOTHING_MATERIAL_MOVEMENT_01* g-4', 'cloth': 'shape/CLOTHING_MATERIAL_MOVEMENT_01* | ken/cloth1.ogg | ken/cloth4.ogg | shape/CLOTHING_MATERIAL_MOVEMENT_01* r.85 | nox/Backpack_Medium_Polyester_Drop* c t300', 'mail': '400/weapons_weapon_equip_short* + art/chainmail1.wav g-2 | 400/weapons_weapon_unequip* c g-2 + art/chainmail2.wav | ken/beltHandle2.ogg + 400/weapons_weapon_equip* c g-5 t260', 'draw': '400/weapons_sword_unsheath* t520 | art/sword-unsheathe2.wav | 400/weapons_weapon_equip* | art/sword-unsheathe5.wav',
  'page': '400/items_page_turn* c t420 | ken/bookFlip1.ogg | ken/bookFlip2.ogg | 400/items_map_open* t480', 'lock': '400/environment_lock_unlock* | rpg/lock_01.ogg | nox/Household_Closet_Key* t420', 'anvil': 'fx/metal-hammer-hit-01.wav t500 + 400/materials_metal_clang* g-7 | fx/metal-hammer-hit-02.wav t500 + shape/Blade Metal Impact Recoil 01* g-9 t400', 'shatter': 'com/BreakGlass_01* + com/Break_02* + 400/materials_glass_ping_big* g-6 | com/BreakGlass_02* + com/Break_01* + 400/materials_glass_ping_small* g-5', 'drink': 'fx/bottle-glass-uncork-01.wav t200 + 400/other_drink_slurp* c g-1 @130 + art/bubble2.wav g-6 @200 | art/bottle.wav + 400/other_drink_slurp* c r1.12 @120 + art/bubble3.wav g-6 @180',
  'warp': 'shape/Activate Glyph Forcefield* + shape/Glyph Activation Light 01* g-4 t1500 @120 + bat/swish_3.wav g-5 r.5',
  'shut': '400/items_book_close* | ken/bookPlace1.ogg | ken/bookPlace2.ogg', 'eat': '400/other_munching_food* t620 | 400/other_munching_food* r1.12 t560 | cr/eat_03.ogg', 'no': 'obs/error_style_5_001* | obs/error_style_5_003*',
  # ---- feet, on every ground there is: a whole step, heel and toe. 'water' is wading, 'land' coming down from a jump
  'grass': feet('Walk_Grass_Mono', '01 02 07 11 16 32'), 'dirt': feet('DirtyGround_Walk', '01 02 03 05 06 09'), 'leaves': feet('Leaves_Walk', '02 03 04 05 06'), 'sand': feet('Sand_Walk', '01 06 07 08 09 16'), 'snow': feet('Snow_Walk', '01 02 04 08 10 11'), 'gravel': feet('Gravel_Walk', '02 03 06 09 10'),
  'stone': feet('Rock_Walk', '02 03 05 06 08'), 'tile': feet('Tile_Walk', '03 05 06 07'), 'wood': feet('Wood_Walk', '01 03 06 08 10'), 'water': feet('WaterV1_Walk', '03 04 07 08 09', 't360'), 'mud': feet('Mud_Walk', '03 04 06 10', 't380'),
  'land': feet('DirtyGround_Jump_Land', '01 02 03', 't420') + ' | ' + feet('Grass_Jump_Land', '01 02', 't420'), 'splash': 'nox/Footsteps_Water_Jump_Big_01* | nox/Footsteps_Water_Jump_Big_02* | wet/splash_05.ogg + 400/environment_water_splashing* c g-3 t600 | wet/splash_12.ogg', 'stroke': 'nox/Footsteps_WaterV2_Walk_01* t700 | nox/Footsteps_WaterV2_Walk_03* t700 | nox/Footsteps_WaterV2_Walk_05* t700',
  # ---- people: two men, two women. att = with a blow, big = with a great one, hit = is struck, die, hop = jumps
  **voice('m1', 'Male_V1', att=('Attack_Short', '01 02 03 06 07 10'), big=('Attack', '03 04 07'), hit=('Hit_Short', '01 04 07 09 11'), die=('Pain', '01 06'), hop=('Jump', '01 03 09')),
  **voice('m2', 'Male_V2', att=('Attack_Short', '01 02 03 04 06 08'), big=('Attack', '01 03 07'), hit=('Hit_Short', '01 02 03 04 06'), die=('Pain', '01 03'), hop=('Jump', '01 02 04')),
  **voice('f1', 'Female_V1', att=('Attack', '02 03 04 07 09'), big=('Attack', '01 06 08'), hit=('Hit_Short', '04 12 13 15 18'), die=('Pain', '03 08'), hop=('Jump', '03 05 08')),
  **voice('f2', 'Female_V2', att=('Attack', '01 02 04 05 08'), big=('Attack', '03 07 09'), hit=('Hit_Short', '01 03 04 05 06'), die=('Pain', '01 04'), hop=('Jump', '02 03 07')),
  # ---- out of doors: birds, what caws over graves, and a brook that runs round without a seam
  'birdsong': 'kron/Retro Birds 07* | kron/Retro Birds 07* r.86 t1100 | kron/Retro Birds 07* s900 r1.14', 'gloom': 'kron/Retro Crow 01* | kron/Retro Owl 01* | kron/Retro Crow 01* r.88 t900 | kron/Retro Owl 01* r.9', 'brook': '<brook>',
  # ---- made here
  'level': '<level>', 'win': '<win>', 'treasure': '<treasure>', 'tick': 'ath/Fantasy_UI (60)*' }

FREE, KIND = 'CC0', 'ใช้ในเกมได้'  # KIND: free to use and to change in a game, not to be handed on as sound files
CREDITS = [  # packs: who made it, what, where it is to be found, on what terms. Only those whose sounds are in the file get into the list
  ('nox', 'Nox Sound', 'Essentials Series: Footsteps · Voices · Foley · Iceland', 'nox-sound-design.itch.io/essentials-series-sfx-nox-sound', FREE),
  ('shape', 'Shapeforms Audio', 'Free Sound Effects: Hack & Slash · Hit & Punch · Arcane Activations · The Mint', 'shapeforms.itch.io/shapeforms-audio-free-sfx', KIND),
  ('400', 'Chequered Ink', '400 Sounds Pack', 'ci.itch.io/400-sounds-pack', KIND),
  ('cow', 'FilmCow', 'Royalty Free Sound Effects Library (Designed SFX)', 'filmcow.itch.io/filmcow-sfx', KIND),
  ('ath', 'Atelier Magicae (Ririsaurus)', 'Fantasy UI SFX', 'ateliermagicae.itch.io/fantasy-ui-sound-effects', KIND),
  ('obs', 'ObsydianX', 'Interface SFX Pack 1', 'obsydianx.itch.io/interface-sfx-pack-1', FREE),
  ('kron', 'Kronbits', '200 Free SFX', 'kronbits.itch.io/freesfx', FREE),
  ('com', 'untamedpixels', '150 Combat Sound Effects', 'opengameart.org/content/150-combat-sound-effects', FREE),
  ('com', 'lentikula', 'Basic / Druid / Healing Spell Impacts', 'lentikula.itch.io', FREE),
  ('com', 'Cosmo Myzrail Gorynych', "CoMiGo's Bleeps and Bloops", 'comigo.itch.io/bleeps-n-bloops', FREE),
  ('sn', 'StarNinjas', '20 Sword Sound Effects (Attacks and Clashes)', 'opengameart.org/content/20-sword-sound-effects-attacks-and-clashes', FREE),
  ('ken com', 'Kenney', '50 RPG sound effects · Impact Sounds · Sci-fi Sounds', 'kenney.nl', FREE),
  ('art gob zom bat', 'artisticdude', 'RPG Sound Pack · Goblins · Zombies · Battle Sound Effects', 'opengameart.org/content/rpg-sound-pack', FREE),
  ('rpg cr cr2 wet', 'rubberduck', '80 CC0 RPG SFX · 80 CC0 creature SFX 1–2 · 40 CC0 water / splash / slime SFX', 'opengameart.org/content/80-cc0-rpg-sfx', FREE),
  ('fx fw', 'Vehicle (Jan Schupke)', 'Fantasy Sound Effects · Fantasy Weapons and Apparel', 'opengameart.org/content/fantasy-sound-effects-tinysized-sfx', FREE),
  ('pun', 'Independent.nu', '37 hits/punches', 'opengameart.org/content/37-hitspunches', FREE),
  ('mon', 'Ogrebane', 'Monster Sound Pack, Volume 1', 'opengameart.org/content/monster-sound-pack-volume-1', FREE),
  ('zv', 'ArcadeParty', 'Zombie / Skeleton / Monster Voice Effects', 'opengameart.org/content/zombie-skeleton-monster-voice-effects', FREE),
  ('cure', 'Someoneman', 'Cure Magic', 'opengameart.org/content/cure-magic', FREE),
  ('mag', 'JaggedStone', 'Magic Spell SFX', 'opengameart.org/content/magic-spell-sfx', FREE),
  ('deep', 'trazzz123', 'CC0 Deep Monster Roar', 'opengameart.org/content/cc0-deep-monster-roar', FREE) ]
veil = lambda b: (np.frombuffer(b, np.uint8) ^ ((np.arange(len(b)) * 167 + (np.arange(len(b)) >> 8) * 31 + 91) & 255).astype(np.uint8)).tobytes()  # audio.js lifts it again

raw = {}
def load(root, name):
    if name in raw: return raw[name]
    p, f = name.split('/', 1); d = os.path.join(root, PACKS[p], 'x'); L = sorted(n for n in os.listdir(d) if (n.startswith(f[:-1]) if f.endswith('*') else n == f) and not n.endswith('.sfk'))
    if not L: raise SystemExit(f'missing: {name}')
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(d, L[0]), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    raw[name] = x = np.frombuffer(b, np.float32).astype(np.float64); return x

def loud(x, w=int(SR * .05)):  # the loudest twentieth of a second
    return np.sqrt(np.convolve(x * x, np.ones(w) / w, 'full').max() + 1e-12) if len(x) else 1e-6
def ramp(x, a, b):
    x = x.copy(); a, b = min(len(x), int(a * SR)), min(len(x), int(b * SR)); x[:a] *= np.linspace(0, 1, a); x[len(x) - b:] *= np.linspace(1, 0, b) ** 1.5; return x

def layer(root, spec):
    m = re.match(r'(\S+/.+?)((?:\s+(?:g-?[\d.]+|@\d+|t\d+|r[\d.]+|c|s\d+|hp\d+|lp\d+))*)$', spec.strip()); name, o = m[1], m[2].split(); x = load(root, name); q = {re.match(r'[a-z@]+', t)[0]: t for t in o}; val = lambda k, d=0: float(q[k][len(k):]) if k in q else d
    e = np.abs(x) / (np.abs(x).max() + 1e-9); on = np.where(e > .03)[0]; x, e = x[on[0]:on[-1] + 1], e[on[0]:on[-1] + 1]
    if 's' in q: x = x[int(val('s') / 1000 * SR):]
    if 'c' in q: w = int(SR * .01); r = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same')); hot = np.where(r > r.max() * .5)[0][0]; x = x[max(0, hot - int(SR * .02)):]
    if 'r' in q: n = int(len(x) / val('r')); x = np.interp(np.arange(n) * val('r'), np.arange(len(x)), x if val('r') <= 1 else signal.sosfiltfilt(signal.butter(6, .47 * SR / val('r'), fs=SR, output='sos'), x))
    if 'hp' in q: x = signal.sosfilt(signal.butter(2, val('hp'), 'high', fs=SR, output='sos'), x)
    if 'lp' in q: x = signal.sosfilt(signal.butter(2, val('lp'), fs=SR, output='sos'), x)
    if 't' in q and len(x) > val('t') / 1000 * SR: x = ramp(x[:int(val('t') / 1000 * SR)], 0, val('t') / 2500)
    x = x / loud(x) * 10 ** (val('g') / 20); return np.concatenate([np.zeros(int(val('@') / 1000 * SR)), x])

# ---- made here: bells, a harp, a choir of saws behind a filter, and a hall round them
def bell(f, d, bright=1.0):
    t = np.arange(int(d * SR)) / SR; return sum(a * np.exp(-t * k / d) * np.sin(2 * np.pi * f * r * t + p) for r, a, k, p in [(1, 1, 5, 0), (2, .55 * bright, 7, .3), (3.01, .28 * bright, 9, 1.1), (4.2, .16 * bright, 13, 2), (5.43, .10 * bright, 17, .7)]) * np.minimum(1, t / .003)
def harp(f, d):
    t = np.arange(int(d * SR)) / SR; return sum(np.exp(-t * (3 + n * 1.6) / d) * np.sin(2 * np.pi * f * n * t) / n ** 1.5 for n in range(1, 7)) * np.minimum(1, t / .002)
def choir(fs, d, rise=.18, fall=.7, seed=3):
    rnd = np.random.default_rng(seed); t = np.arange(int(d * SR)) / SR; x = np.zeros(len(t))
    for f in fs:
        for _ in range(5): vib = 1 + .0045 * np.sin(2 * np.pi * (4.8 + rnd.random()) * t + rnd.random() * 6); x += signal.sawtooth(2 * np.pi * np.cumsum(f * (1 + (rnd.random() - .5) * .011) * vib) / SR + rnd.random() * 6)
    y = sum(g * signal.sosfilt(signal.butter(2, [c / 1.16, c * 1.16], 'band', fs=SR, output='sos'), x) for c, g in [(800, 1), (1150, .6), (2900, .28), (3900, .12)]); return ramp(y / np.abs(y).max(), rise, fall)
def brass(f, d):
    t = np.arange(int(d * SR)) / SR; env = np.minimum(1, t / .025) * np.minimum(1, (d - t) / .09).clip(0); vib = 2 * np.pi * np.cumsum(f * (1 + .003 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / .3))) / SR; return env * sum(np.sin(vib * n) / n ** (1.05 + .5 * np.exp(-t * 9)) for n in range(1, 11)) / 2
def glitter(d, n, seed=1):
    rnd = np.random.default_rng(seed); x = np.zeros(int(d * SR))
    for i in range(n): b = bell(2093 * 2 ** (rnd.choice([0, 2, 4, 7, 9, 12, 14]) / 12), .5, .5) * (.4 + .6 * rnd.random()); at = int(rnd.random() ** 1.2 * (d - .5) * SR); x[at:at + len(b)] += b
    return x
def mix(d, *parts):
    x = np.zeros(int(d * SR))
    for at, g, y in parts: a = int(at * SR); y = y[:len(x) - a]; x[a:a + len(y)] += y * g
    return x
def hall(x, wet=.3, d=1.3, seed=7):
    n = int(d * SR); rnd = np.random.default_rng(seed); ir = rnd.normal(size=n) * np.exp(-np.arange(n) / SR * 5.2 / d); ir = signal.sosfilt(signal.butter(1, [350, 6500], 'band', fs=SR, output='sos'), ir); w = signal.fftconvolve(x, ir)[:len(x)]; return x + w / (np.abs(w).max() + 1e-9) * np.abs(x).max() * wet
note = lambda s: 440 * 2 ** (s / 12)  # half steps above a'
def made(root, k):
    if k == 'brook':  # its end lies over its beginning
        x = load(root, '400/environment_water_babbling_loop*'); n = int(.5 * SR); f = np.linspace(0, 1, n); x = x[int(.05 * SR):]; y = x[:-n].copy(); y[:n] = y[:n] * f ** .5 + x[-n:] * (1 - f) ** .5; return y
    if k == 'level':  # wings open (cloth and air), a harp runs up, the chord stands in the light with a choir behind it
        up = [(.05 + i * .042, .30, harp(note(s), .9)) for i, s in enumerate([3, 5, 7, 10, 12, 15, 17, 19, 22, 24])]; ch = [(.50, .52, bell(note(s), 1.9)) for s in (15, 19, 22)] + [(.50, .40, bell(note(27), 1.7)), (.66, .30, bell(note(31), 1.4)), (.82, .30, bell(note(34), 1.3))]
        air = [(at, .20 * g, layer(root, f'bat/swish_3.wav r{r}') / 6) for at, g, r in [(0, 1, .55), (.2, 1, .6), (.42, 1.5, .5)]]; return ramp(hall(mix(2.7, *up, *ch, *air, (.40, .42, choir([note(3), note(7), note(10), note(15)], 2.1, .16, 1.2)), (.6, .10, glitter(1.6, 22))), .34), 0, .6)
    if k == 'treasure': return ramp(hall(mix(1.6, *[(i * .075, .5, bell(note(s), 1.0)) for i, s in enumerate([3, 7, 10, 15, 19])], (.3, .08, glitter(1.0, 10, 5))), .25), 0, .4)
    if k == 'win':
        tune = [(0, 3, .12), (.13, 3, .12), (.26, 3, .12), (.39, 7, .2), (.60, 5, .14), (.75, 7, .14), (.90, 10, .2), (1.12, 15, 1.35)]; return ramp(hall(mix(3.0, *[(a, .42, brass(note(s - 12), l)) for a, s, l in tune], *[(a, .28, brass(note(s - 12 - (5 if s != 15 else 8)), l)) for a, s, l in tune], (1.12, .30, brass(note(-9), 1.35)), (1.12, .34, choir([note(3), note(7), note(10)], 1.7, .1, .9)), *[(1.14 + i * .07, .3, bell(note(s), 1.3)) for i, s in enumerate([15, 19, 22, 27, 31])]), .3), 0, .5)

def sound(root, k, spec):
    if spec.strip().startswith('<'): x = made(root, spec.strip()[1:-1])
    else:
        L = [layer(root, s) for s in spec.split(' + ')]; x = np.zeros(max(map(len, L)))
        for y in L: x[:len(y)] += y
    x = x / loud(x) * .20; r = np.convolve(np.abs(x), np.ones(441) / 441, 'same'); x = ramp(x[:max(np.where(r > .004)[0][-1] + 1, 400)], .0015, .02); pk = np.abs(x).max(); return np.tanh(x * 1.02) if pk > .9 else x  # as loud as all others; a needle of a peak is rounded off

def main():
    root, here = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__))); J = [(k, s.strip()) for k, v in R.items() for s in v.split(' | ')]; names = {re.match(r'(\S+/.+?)(\s+(g-?[\d.]+|@\d+|t\d+|r[\d.]+|c|s\d+|hp\d+|lp\d+))*$', l.strip())[1] for _, s in J if s[0] != '<' for l in s.split(' + ')}
    with ThreadPoolExecutor(8) as p: list(p.map(lambda n: load(root, n), names)); out = list(p.map(lambda j: sound(root, *j), J))
    # a needle at the very beginning: decoders put a little silence before an mp3, each another one, and this shows where the file really starts
    head = np.zeros(int(.25 * SR)); head[int(.1 * SR):int(.1 * SR) + 30] = .9; at, parts, table = len(head), [head], {}
    for (k, _), x in zip(J, out): table.setdefault(k, []).append((round(at / SR, 4), round(len(x) / SR, 3))); parts += [x, np.zeros(int(.07 * SR))]; at += len(x) + int(.07 * SR)
    pcm = np.concatenate(parts).clip(-1, 1).astype('<f4').tobytes(); f = os.path.join(here, 'assets', 'sound.bin'); mp3 = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', '-f', 'mp3', '-'], input=pcm, capture_output=True, check=True).stdout; open(f, 'wb').write(veil(mp3)); used = {n.split('/')[0] for n in names}
    q = lambda s: "'" + s.replace("\\", "\\\\").replace("'", "\\'") + "'"
    with open(os.path.join(here, 'src', 'sounds.js'), 'w', encoding='utf8') as o:
        o.write('// Written by tools/bake_sounds.py: where each sound lies in assets/sound.bin, [begins, lasts] in seconds, and who made them.\n/** the needle that shows where the file begins, and how long it is */\nexport const MARK = 0.1, LONG = %.1f;\nexport const CUTS = {\n%s\n};\n/** [who, what, where, terms]: CC0 = given to everybody; the others may be used in a game, not handed on as sound files */\nexport const CREDITS = [\n%s\n];\n' % (at / SR, ',\n'.join(f"  {k}: [{', '.join(f'[{a:g}, {b:g}]' for a, b in v)}]" for k, v in table.items()), ',\n'.join('  [' + ', '.join(map(q, c[1:])) + ']' for c in CREDITS if used & set(c[0].split()))))
    print(f'{len(J)} sounds in {len(table)} kinds, {at / SR:.1f} s, {os.path.getsize(f) / 1e6:.2f} MB')
if __name__ == '__main__': main()
