"""Character specs for the P1 prototype roster (GDD appendix C)."""
from rig import Spec

KNIGHTS = {
    # Each knight follows its Aura Knights card (game/public/assets/cards/<ID>.webp):
    # silhouette first (helm, plume / hood, cape, pauldrons, wings), then palette, then weapon.
    # K001 Aldric: open kettle helm with a red plume, red cape and collar, red tassets, longsword.
    'k001': Spec(armor='steel_w', trim='gold', cloth='red', helm='kettle', face='skin', plume='red',
                 plume_shape='curl', weapon='sword', style='melee1h', mantle='red', tabard=True,
                 tab_len=7, tab_trim=True, smear='gold', glow='gold', ornate=True, cape_trim=True, sparks='gold'),
    # K003 Mirelle: flat great helm, pale plate, navy tabard, tall blue tower shield with a gold sun.
    'k003': Spec(armor='pale', trim='gold', cloth='navy_cl', helm='bucket', weapon='sword',
                 offhand='tower', style='shield', build='heavy', tabard=True, tab_len=12, tab_trim=True,
                 emblem='sun', cape=False, pauldron='layered', glow='gold', ornate=True, sparks='gold'),
    # K021 Talren: rust hood over a face, olive leathers, tattered rust cloak, quiver, recurve bow.
    'k021': Spec(armor='olive', trim='gold', cloth='rust_cl', hood='rust_dk', helm='hood', face='skin_sh',
                 weapon='bow', style='bow', build='light', tattered=True, tabard=True, tab_cloth='olive',
                 tab_len=9, tab_trim=True, emblem='cross', quiver=True, glow='gold', cape_trim=True, sparks='gold'),
    # K031 Aurel: rounded great helm, heavy layered pauldrons, white-gold sun tabard, blue cape, warhammer.
    'k031': Spec(armor='steel_w', trim='gold_lt', cloth='blue', helm='armet', grill=True, weapon='warhammer',
                 style='melee1h', build='heavy', tabard=True, tab_cloth='white_w', tab_len=13, tab_trim=True,
                 emblem='sun', pauldron='layered', paul=5.5, cape_len=2, smear='gold', glow='gold', tslit=True, ornate=True, cape_trim=True, sparks='gold'),
    # K062 Sigrune: blocky bronze rune plate, stepped helm, rune mace, carved stone tablet (ranged caster).
    'k062': Spec(armor='bronze', trim='gold_lt', cloth='ochre', helm='block', eyes='gold',
                 weapon='runemace', offhand='tablet', style='shield', caster=True, build='heavy',
                 tabard=True, tab_cloth='stone', tab_len=12, tab_trim=True, emblem='rune', tattered=True,
                 pauldron='block', paul=5, smear='gold', glow='gold', sparks='gold', sigil='gold'),
    # K042 Noxen: crimson spiked plate, finned helm, layered tattered skirt, short blade, blood sigil.
    'k042': Spec(armor='crimson', trim='gold', cloth='blood', helm='crest', crest='fins', crest_ramp='crimson',
                 weapon='darkblade', offhand='sigil', style='melee1h', cape=False, skirt='tattered',
                 skirt_cloth='crimson', skirt_len=0.62, tabard=True, tab_len=12, tab_trim=True, emblem='cross',
                 pauldron='spiked', spike_ramp='crimson', glow='red', smear='blood', sparks='red', sigil='red', sigil_shape='ring'),
    # P2 additions
    # K004 Vesper: dark violet-steel armet, purple scarf, tattered hip cloth, two curved sabres.
    'k004': Spec(armor='gunmetal', trim='steel', cloth='violet_br', helm='armet',
                 weapon='sabre', offweapon='sabre', style='melee1h', build='light', cape=False,
                 mantle='violet_br', scarf=True, skirt='tattered', skirt_cloth='violet', skirt_len=0.45,
                 smear='violet', glow='purple', sparks='purple'),
    # K019 Elara: cream hooded robes, teal-dark panel, key-topped staff, raised palm (aegis dome).
    'k019': Spec(armor='cream', trim='gold', under='steel_w', cloth='cream', hood='cream', helm='hood',
                 face='skin', weapon='keystaff', style='staff', offhand='ward', build='light',
                 skirt='robe', skirt_cloth='cream', skirt_len=1.0, tabard=True, tab_cloth='teal_dk',
                 tab_len=14, tab_trim=True, emblem='cross', mantle='cream', paul=0, glow='teal', smear='teal', sparks='teal', sigil='teal', sigil_shape='ring'),
    # K022 Dagmar: barred armet, rust mantle and tabard with a cross, tattered cloak, crossbow, quiver.
    'k022': Spec(armor='steel_w', trim='gold', cloth='rust_cl', helm='armet', grill=True, weapon='crossbow',
                 style='bow', build='normal', mantle='rust_cl', tabard=True, tab_len=11, tab_trim=True,
                 emblem='cross', tattered=True, quiver=True, glow='orange', ornate=True, sparks='orange'),
    # K038 Neriel: rose-gold plate, white feather plume, feathered wings, cream skirt, lantern crook.
    'k038': Spec(armor='rose', trim='gold_lt', cloth='cream', helm='armet', helm_ramp='gold', grill=True,
                 plume='feather', plume_shape='up',
                 weapon='crook', style='staff', build='light', wings='feather', cape=False, skirt='tattered',
                 skirt_cloth='cream', skirt_len=0.72, tabard=True, tab_cloth='rose', tab_len=12, tab_trim=True,
                 emblem='cross', glow='gold', ornate=True, sparks='gold'),
    # K064 Arveia: spiky violet robes with gold hems, horned helm, crescent-moon staff, violet star.
    'k064': Spec(armor='violet', trim='gold_lt', cloth='violet', cape_cloth='purple', helm='crest', crest='horns',
                 crest_ramp='violet', weapon='crescent', style='staff', build='light', skirt='jag',
                 skirt_cloth='violet', skirt_len=0.95, tabard=True, tab_cloth='purple', tab_len=14,
                 tab_trim=True, emblem='rune', pauldron='spiked', spike_ramp='violet', tattered=True,
                 glow='purple', smear='violet', cape_trim=True, sparks='purple', sigil='purple', sigil_shape='ring'),
    # K043 Vorren: dark spiked plate, ridged helm with teal eyes, tattered skirt, steel greatsword, ghost wisps.
    'k043': Spec(armor='dark_plate', trim='steel_w', cloth='cloth_dk', helm='crest', crest='ridge',
                 crest_ramp='dark_plate', eyes='teal', weapon='greatsword', blade='steel_w', style='melee2h',
                 build='heavy', cape=False, skirt='tattered', skirt_cloth='cloth_dk', skirt_len=0.7,
                 tabard=True, tab_len=12, tab_trim=True, emblem='cross', pauldron='spiked',
                 spike_ramp='dark_plate', paul=5.5, wisps='teal', glow='teal', smear='teal', sparks='teal'),
    # ---- Martial family (K002, K005-K010): plate knights, one signature weapon each.
    # K002 Brannoc: dark iron plate with gold edges, bucket helm, tattered amber cape, cross tabard, greatsword.
    'k002': Spec(armor='gunmetal', trim='gold', cloth='ochre', helm='bucket', weapon='greatsword', blade='steel_lt',
                 style='melee2h', build='heavy', tattered=True, cape_len=3, tabard=True, tab_cloth='cloth_dk',
                 tab_len=12, tab_trim=True, emblem='cross', pauldron='layered', paul=5.5, glow='gold', smear='gold', cape_trim=True, sparks='gold'),
    # K005 Rowan: bright steel, armet with a white plume, green cloak and tabard, lance with a green banner.
    'k005': Spec(armor='steel_w', trim='gold', cloth='forest', helm='armet', grill=True, plume='feather', plume_shape='curl',
                 weapon='lance', pennant='forest', blade='steel_lt', style='melee2h', tattered=True, cape_len=2,
                 tabard=True, tab_len=12, tab_trim=True, emblem='cross', pauldron='layered', glow='green', smear='green', ornate=True, cape_trim=True, sparks='green'),
    # K006 Garran: kettle helm over a shadowed face, dark bronze plate, crimson tabard with a gold cross, halberd.
    'k006': Spec(armor='bronze', trim='gold', cloth='blood', helm='kettle', face='skin_sh', weapon='halberd',
                 blade='steel_lt', style='melee2h', build='heavy', tattered=True, cape_len=1, tabard=True, tab_cloth='crimson',
                 tab_len=13, tab_trim=True, emblem='cross', pauldron='layered', glow='orange', smear='orange', ornate=True, sparks='orange'),
    # K007 Hilda: copper plate, fur collar, olive cloak and tabard, two-handed great axe (lightning-charged).
    'k007': Spec(armor='rust', helm_ramp='rust', trim='gold', cloth='olive', helm='bucket', weapon='axe', blade='steel_lt',
                 haft='wood', style='melee2h', mantle='ermine', shaggy=True, tattered=True, cape_len=1, tabard=True, tab_cloth='moss_cl',
                 tab_len=12, tab_trim=True, emblem='sun', pauldron='layered', glow='gold', smear='gold', sparks='gold'),
    # K008 Torren: massive dark steel with gold rims, bucket helm, teal tabard and cape, two-handed war hammer.
    'k008': Spec(armor='steel', trim='gold', cloth='teal_dk', helm='bucket', weapon='greathammer', blade='steel_lt',
                 style='melee2h', build='heavy', tabard=True, tab_len=13, tab_trim=True, emblem='cross', cape_len=1,
                 pauldron='layered', paul=6, glow='cyan', smear='teal', ornate=True, sparks='cyan'),
    # K009 Sable: black iron armet, navy hooded cape, round studded shield, spiked flail on a chain.
    'k009': Spec(armor='iron_dark', helm_ramp='gunmetal', trim='gold', cloth='navy_cl', helm='armet', weapon='flail',
                 offhand='round', style='shield', tattered=True, cape_len=2, tabard=True, tab_cloth='navy', tab_len=12,
                 tab_trim=True, mantle='navy_cl', pauldron='round', glow='purple', smear='violet', sparks='purple'),
    # K010 Kael: bronze-gold armet, orange scarf and tabard, huge plated gauntlets ringed with fire.
    'k010': Spec(armor='bronze', helm_ramp='steel', trim='gold_lt', cloth='rust_cl', helm='armet', grill=True, weapon='fist',
                 offweapon='fist', style='melee1h', build='heavy', cape=False, mantle='rust_cl', scarf=True, tabard=True,
                 tab_len=12, tab_trim=True, pauldron='layered', paul=5, glow='orange', smear='orange', ornate=True, sparks='orange'),
    # ---- Guardian family (K011-K018, K020): shield walls, each knight carries its card's shield.
    # K011 Edric: bright steel armet with a grey crest, green cape and gold-trimmed green tabard, kite shield, longsword.
    'k011': Spec(armor='steel_w', trim='gold', cloth='forest', helm='armet', grill=True, plume='white', plume_shape='curl',
                 weapon='sword', offhand='kite', shield_face='steel', shield_rim='bronze', style='shield',
                 cape_len=3, tabard=True, tab_len=13, tab_trim=True, emblem='cross', pauldron='layered',
                 glow='green', smear='green', ornate=True, cape_trim=True, sparks='green', sigil='green'),
    # K012 Dunhald: towering dark iron plate, bucket helm, torn red tabard, castle-wall shield, spiked morningstar.
    'k012': Spec(armor='iron_dark', helm_ramp='gunmetal', trim='bronze', cloth='crimson', helm='bucket', weapon='morningstar',
                 offhand='castle', shield_face='rust_dk', shield_rim='iron_dark', style='shield', build='heavy',
                 cape=False, tabard=True, tab_len=12, tab_trim=True, tattered=True, pauldron='block', paul=6,
                 glow='orange', smear='orange', sparks='orange', sigil='orange', sigil_shape='ring'),
    # K013 Maera: dark steel over a shadowed face, red ponytail, crimson tabard, two-handed bearded axe.
    'k013': Spec(armor='gunmetal', trim='bronze', cloth='crimson', helm='kettle', face='skin_sh', plume='blood',
                 plume_shape='back', weapon='axe', blade='steel_w', haft='bronze', style='melee2h', cape=False,
                 tabard=True, tab_len=13, tab_trim=True, tattered=True, pauldron='layered', glow='cyan', smear='steel', ornate=True, sparks='ice'),
    # K014 Corvin: iron scale coat, navy tabard with a gold cross, bronze round shield, spear with a gold pennant.
    'k014': Spec(armor='iron_dark', helm_ramp='steel', trim='gold', cloth='navy', helm='armet', weapon='spear',
                 pennant='ochre', offhand='round', shield_face='bronze', shield_rim='gold', style='shield',
                 cape=False, tabard=True, tab_len=14, tab_trim=True, emblem='cross', skirt='tattered',
                 skirt_cloth='navy_cl', skirt_len=0.6, pauldron='layered', glow='cyan', smear='ice', sparks='cyan'),
    # K015 Brigit: spiky bronze plate, bucket helm, red scarf and tower tabard, war hammer raised to build walls.
    'k015': Spec(armor='rust', helm_ramp='bronze', trim='gold', cloth='blood', helm='bucket', weapon='warhammer',
                 style='melee1h', cape=False, mantle='blood', scarf=True, tabard=True, tab_cloth='crimson', tab_len=13,
                 tab_trim=True, emblem='sun', pauldron='spiked', spike_ramp='bronze', glow='orange', smear='orange', ornate=True, sparks='orange'),
    # K016 Isolde: gilded steel, armet with a pink plume, royal purple cape, longsword, navy round shield with a fleur.
    'k016': Spec(armor='steel_w', trim='gold', cloth='purple', helm='armet', plume='rose', plume_shape='up',
                 weapon='sword', offhand='round', shield_face='navy', shield_rim='gold', emblem='fleur',
                 style='shield', build='light', cape_len=5, tabard=True, tab_cloth='violet', tab_len=13, tab_trim=True,
                 pauldron='round', glow='purple', smear='violet', ornate=True, cape_trim=True, sparks='purple'),
    # K017 Roderic: olive hooded cloak over rusted scale, tall plank door shield, short spear.
    'k017': Spec(armor='rust_dk', trim='bronze', cloth='olive', hood='olive', helm='hood', face='iron_dark',
                 weapon='spear', offhand='door', shield_face='wood', shield_rim='iron_dark', style='shield',
                 build='heavy', tattered=True, cape_len=3, mantle='olive', tabard=True, tab_cloth='moss_cl',
                 tab_len=12, pauldron='layered', glow='green', smear='green', cape_trim=True, sparks='green'),
    # K018 Seren: silver plate, armet with flowing white hair, lavender tabard, sword, octagonal mirror shield.
    'k018': Spec(armor='steel_w', trim='steel_lt', cloth='violet', helm='armet', plume='white_w', plume_shape='back',
                 weapon='sword', offhand='mirror', shield_face='steel_lt', shield_rim='steel_w', style='shield',
                 build='light', cape=False, tabard=True, tab_len=14, tab_trim=True, skirt='tattered',
                 skirt_cloth='violet', skirt_len=0.55, pauldron='layered', glow='purple', smear='violet', ornate=True, sparks='purple', sigil='purple'),
    # K020 Vardek: blood-red hood over dark plate, tattered red cape, glowing red greatsword.
    'k020': Spec(armor='dark_plate', trim='rust', cloth='blood', hood='crimson', helm='hood', face='iron_dark', eyes='red',
                 weapon='greatsword', blade='ember', style='melee2h', build='heavy', tattered=True, cape_len=4,
                 mantle='crimson', tabard=True, tab_cloth='blood', tab_len=12, emblem='cross', pauldron='layered',
                 paul=5.5, glow='red', smear='blood', cape_trim=True, sparks='red', sigil='red', sigil_shape='ring', crack='red'),
    # ---- Ranged family (K023-K030): bows, thrown spears, siege bows and black-powder arms.
    # K023 Sylva: bright steel, armet with a golden ponytail, long navy skirt and cross tabard, tall longbow.
    'k023': Spec(armor='steel_w', trim='gold', cloth='navy', helm='armet', plume='gold_lt', plume_shape='back',
                 weapon='longbow', style='bow', build='light', cape=False, skirt='robe', skirt_cloth='navy',
                 skirt_len=0.9, tabard=True, tab_cloth='navy_cl', tab_len=14, tab_trim=True, emblem='cross',
                 pauldron='layered', glow='ice', smear='ice', ornate=True, sparks='ice'),
    # K024 Kestrel: bronze cuirass, crested open helm, crimson tunic and torn kilt, javelins on the back.
    'k024': Spec(armor='bronze', trim='gold', cloth='crimson', helm='kettle', face='skin', plume='blood', plume_shape='curl',
                 weapon='javelin', style='melee1h', cape=False, quiver=True, skirt='tattered', skirt_cloth='crimson',
                 skirt_len=0.5, tabard=True, tab_len=10, tab_trim=True, emblem='cross', pauldron='round',
                 glow='red', smear='blood', ornate=True, sparks='red'),
    # K025 Osric: heavy bronze plate, armet, purple cloth and fur mantle, siege ballista braced on the shoulder.
    'k025': Spec(armor='bronze', helm_ramp='bronze', trim='gold', cloth='purple', helm='armet', grill=True,
                 weapon='ballista', style='bow', build='heavy', mantle='violet', shaggy=True, tabard=True, tab_len=13, tab_trim=True,
                 emblem='cross', tattered=True, cape_len=1, pauldron='layered', paul=5.5, glow='purple', smear='violet', sparks='purple'),
    # K026 Calder: wide-brimmed hat over a shadowed face, long dark coat with a navy cross panel, rune rifle.
    'k026': Spec(armor='gunmetal', trim='gold', cloth='cloth_dk', hood='cloth_dk', helm='hat', face='skin',
                 weapon='rifle', style='bow', tattered=True, cape_len=3, skirt='tattered', skirt_cloth='cloth_dk',
                 skirt_len=0.8, tabard=True, tab_cloth='navy', tab_len=14, tab_trim=True, emblem='cross',
                 pauldron='round', glow='ice', smear='ice', cape_trim=True, sparks='ice', sigil='ice', sigil_shape='ring'),
    # K027 Brumhild: bearded, bandana and brass goggles, ochre fur mantle over riveted plate, bronze hand-cannon.
    'k027': Spec(armor='rust', trim='gold', cloth='ochre', hood='rust_cl', helm='bandana', face='skin', plume='rust',
                 weapon='cannon', haft='bronze', style='bow', build='heavy', cape=False, mantle='ochre', scarf=True,
                 tabard=True, tab_cloth='ochre', tab_len=12, tab_trim=True, emblem='cross', pauldron='layered',
                 glow='orange', smear='fire', sparks='orange'),
    # K028 Lysara: rose-silver plate, armet with a pink ponytail, flowing violet cape, ornate glowing bow.
    'k028': Spec(armor='steel_w', trim='gold_lt', cloth='violet', helm='hair', hair='rose', face='skin',
                 weapon='bow', haft='violet', style='bow', build='light', cape_len=4, skirt='tattered',
                 skirt_cloth='violet', skirt_len=0.6, tabard=True, tab_cloth='purple', tab_len=12, tab_trim=True,
                 pauldron='layered', glow='purple', smear='violet', cape_trim=True, sparks='purple'),
    # K029 Valek: dark iron plate, armet, blood-red scarf and torn skirt, chain sickle and a studded buckler.
    'k029': Spec(armor='iron_dark', helm_ramp='gunmetal', trim='bronze', cloth='blood', helm='armet', grill=True,
                 weapon='chainsickle', offhand='round', shield_face='bronze', shield_rim='iron_dark', style='shield',
                 cape=False, mantle='blood', scarf=True, skirt='tattered', skirt_cloth='crimson', skirt_len=0.6,
                 tabard=True, tab_len=12, tab_trim=True, pauldron='layered', paul=5, glow='red', smear='blood', ornate=True, sparks='red'),
    # K030 Eirwyn: pale spectral plate, ghost-green hood and rags, spirit wisps, a glowing ghost bow.
    'k030': Spec(armor='steel', trim='steel_lt', cloth='white', hood='white', helm='hood', face='bone_w',
                 weapon='bow', haft='frost_cl', style='bow', build='light', tattered=True, cape_len=4, skirt='tattered',
                 skirt_cloth='white', skirt_len=0.7, wisps='lich', quiver=True, pauldron='round', glow='lich', smear='lich', cape_trim=True, sparks='teal'),
    # ---- Holy family (K032-K037, K039, K040)
    # K032 Hadrian: bronze plate, bucket helm, crimson mantle and gold-cross tabard, blazing greatsword.
    'k032': Spec(armor='bronze', helm_ramp='bronze', trim='gold', cloth='blood', helm='bucket', weapon='greatsword',
                 blade='steel_w', style='melee2h', build='heavy', mantle='blood', cape_len=2, tabard=True, tab_len=14,
                 tab_trim=True, emblem='cross', pauldron='layered', paul=5.5, glow='orange', smear='fire', ornate=True, cape_trim=True, sparks='orange'),
    # K033 Petra: violet-steel armet with a purple plume, navy tabard, cross sceptre, kite shield with a gold padlock.
    'k033': Spec(armor='gunmetal', trim='gold', cloth='navy', helm='armet', plume='purple', plume_shape='curl',
                 weapon='crossstaff', offhand='kite', shield_face='navy', shield_rim='gold', emblem='lock', style='shield',
                 cape_len=2, tabard=True, tab_len=13, tab_trim=True, pauldron='layered', glow='purple', smear='violet', ornate=True, sparks='purple', sigil='purple'),
    # K034 Solen: rose-gold plate, armet with a golden ponytail, cream robes, tall sun banner.
    'k034': Spec(armor='rose', trim='gold', cloth='cream', helm='armet', plume='gold_lt', plume_shape='back',
                 weapon='banner', pennant='ochre', style='staff', cape=False, skirt='tattered', skirt_cloth='cream',
                 skirt_len=0.85, tabard=True, tab_cloth='cream', tab_len=13, tab_trim=True, emblem='sun',
                 pauldron='layered', glow='gold', smear='gold', ornate=True, sparks='gold', sigil='gold', sigil_shape='ring'),
    # K035 Lumira: silver plate under a cream hood, yellow sash and tabard, crystal staff of light.
    'k035': Spec(armor='steel_w', trim='gold', cloth='gold_lt', hood='cream', helm='hood', face='skin',
                 weapon='crystalstaff', style='staff', build='light', mantle='gold_lt', scarf=True, skirt='tattered',
                 skirt_cloth='cream', skirt_len=0.75, tabard=True, tab_cloth='gold_lt', tab_len=13, emblem='cross',
                 glow='gold', smear='gold', sparks='gold'),
    # K036 Caelon: black plate with heavy gold pauldrons, great helm, navy cape, judgement greatsword.
    'k036': Spec(armor='dark_plate', helm_ramp='gunmetal', trim='gold', cloth='navy_cl', helm='great', weapon='greatsword',
                 blade='steel_w', style='melee2h', build='heavy', cape_len=4, tabard=True, tab_len=14, tab_trim=True,
                 emblem='cross', pauldron='layered', paul=6, glow='gold', smear='gold', ornate=True, cape_trim=True, sparks='gold'),
    # K037 Vesta: hooded seer in purple and cream robes over bronze, an eye-orb staff.
    'k037': Spec(armor='bronze', trim='gold', cloth='purple', hood='purple', helm='hood', face='skin',
                 weapon='orbstaff', style='staff', build='light', cape_len=3, skirt='robe', skirt_cloth='purple',
                 skirt_len=1.0, tabard=True, tab_cloth='cream', tab_len=14, tab_trim=True, emblem='cross',
                 mantle='cream', glow='purple', smear='violet', cape_trim=True, sparks='purple', sigil='purple', sigil_shape='ring'),
    # K039 Mirabel: cream hood and robes, teal tabard, swinging gold censer trailing green incense.
    'k039': Spec(armor='steel_w', trim='gold', cloth='cream', hood='cream', helm='hood', face='skin',
                 weapon='censer', style='melee1h', build='light', cape=False, skirt='robe', skirt_cloth='cream',
                 skirt_len=0.9, tabard=True, tab_cloth='teal_dk', tab_len=14, tab_trim=True, emblem='cross',
                 mantle='cream', glow='green', smear='green', sparks='green'),
    # K040 Justar: violet-dark plate, finned helm, cream sash, longsword, hexagonal glass shield.
    'k040': Spec(armor='gunmetal', trim='steel_lt', cloth='cream', helm='crest', crest='fins', crest_ramp='gunmetal',
                 weapon='sword', blade='steel_w', offhand='kite', shield_face='sky', shield_rim='steel_lt', emblem='cross',
                 style='shield', cape=False, mantle='cream', scarf=True, tabard=True, tab_len=12, tab_trim=True,
                 pauldron='layered', glow='cyan', smear='ice', ornate=True, sparks='cyan', sigil='cyan'),
    # ---- Dark family (K041, K044-K050)
    # K041 Morcant: dark iron plate, grilled bucket helm, ragged grey cape, black notched cleaver.
    'k041': Spec(armor='iron_dark', helm_ramp='iron_dark', trim='steel', cloth='stone', helm='bucket', grill=True,
                 weapon='cleaver', blade='iron_dark', style='melee1h', build='heavy', cape_len=4, tattered=True,
                 skirt='tattered', skirt_cloth='cloth_dk', skirt_len=0.6, pauldron='layered', paul=5,
                 glow='abyss', smear='violet', cape_trim=True, sparks='purple'),
    # K044 Ravena: crimson plate, crested helm with a long red ponytail, twin curved gold-hilted sabres.
    'k044': Spec(armor='crimson', trim='gold', cloth='blood', helm='armet', plume='red', plume_shape='back', weapon='sabre', offweapon='sabre', blade='crimson', style='melee1h',
                 build='light', cape=False, skirt='jag', skirt_cloth='crimson', skirt_len=0.5, pauldron='layered',
                 glow='red', smear='blood', ornate=True, sparks='red'),
    # K045 Omeris: plague-beak hood, black long coat trimmed gold, doom spear and a burning sigil.
    'k045': Spec(armor='iron_dark', trim='gold', cloth='cloth_dk', hood='cloth_dk', helm='hood', face='gunmetal',
                 weapon='spear', haft='bronze', offhand='sigil', style='melee1h', cape_len=3, skirt='robe',
                 skirt_cloth='cloth_dk', skirt_len=0.95, tabard=True, tab_cloth='cloth_dk', tab_len=15, tab_trim=True,
                 emblem='cross', mantle='cloth_dk', glow='orange', smear='fire', ornate=True, cape_trim=True, sparks='orange', sigil='orange'),
    # K046 Nyxara: violet hooded robe trimmed gold, a void orb cradled at the chest.
    'k046': Spec(armor='abyss_v', trim='gold', cloth='violet', hood='violet', helm='hood', weapon='orbstaff',
                 style='staff', build='light', cape_len=4, tattered=True, skirt='robe', skirt_cloth='violet',
                 skirt_len=1.0, tabard=True, tab_cloth='abyss_v', tab_len=15, tab_trim=True, emblem='cross',
                 mantle='violet', glow='abyss', smear='violet', cape_trim=True, sparks='purple', sigil='purple', sigil_shape='ring'),
    # K047 Malrec: bronze-dark plate, horned great helm, olive rags, war horn and a cracked kite shield.
    'k047': Spec(armor='rust_dk', helm_ramp='rust_dk', trim='bronze', cloth='moss_cl', helm='horned', weapon='horn',
                 offhand='kite', shield_face='rust_dk', shield_rim='bronze', emblem='crack', style='shield',
                 build='heavy', cape_len=3, tattered=True, skirt='tattered', skirt_cloth='moss_cl', skirt_len=0.6,
                 pauldron='layered', paul=5.5, glow='gold', smear='gold', sparks='gold'),
    # K048 Tavrin: steel plate, bucket helm under a thorned gold halo, sword and a torn cream banner.
    'k048': Spec(armor='steel', trim='gold', cloth='rust_cl', helm='bucket', halo='gold', weapon='sword',
                 blade='steel_w', offweapon='banner', pennant='cream', haft='bronze', style='melee1h', cape_len=2,
                 tattered=True, tabard=True, tab_cloth='cream', tab_len=15, emblem='cross', pauldron='layered',
                 glow='gold', smear='gold', halo_back=True, ornate=True, sparks='gold'),
    # K049 Vesna: lavender tattered plate, finned crest, cream scarf, hooked cursed sabre with green hexes.
    'k049': Spec(armor='lilac', trim='steel_lt', cloth='violet', helm='crest', crest='fins', crest_ramp='lilac',
                 eyes='green', weapon='sabre', blade='steel_lt', style='melee1h', build='light', cape=False,
                 mantle='cream', scarf=True, skirt='tattered', skirt_cloth='violet', skirt_len=0.75,
                 pauldron='spiked', spike_ramp='lilac', glow='green', smear='green', sparks='green'),
    # K050 Garmund: hooded executioner over heavy riveted pauldrons, cream tabard, great headsman's axe.
    'k050': Spec(armor='rust_dk', trim='bronze', cloth='cloth_dk', hood='cloth_dk', helm='hood', face='iron_dark',
                 weapon='axe', blade='steel_lt', haft='wood', style='melee2h', build='heavy', cape_len=3,
                 tabard=True, tab_cloth='cream', tab_len=14, emblem='cross', pauldron='block', paul=6,
                 glow='red', smear='blood', sparks='red'),
    # ---- Arcane family (K061, K063, K065-K070)
    # K061 Sorel: steel plate, plumed navy tricorn over a steel face, navy coat with gold fleurs, blue-lit sword.
    'k061': Spec(armor='steel', trim='gold', cloth='navy', hood='navy', helm='hat', face='steel_lt', weapon='sword',
                 blade='steel_w', style='melee1h', build='light', cape_len=3, skirt='robe', skirt_cloth='navy',
                 skirt_len=0.85, tabard=True, tab_cloth='navy_cl', tab_len=14, tab_trim=True, emblem='cross',
                 pauldron='layered', glow='cyan', smear='ice', plume='white_w', plume_shape='up', ornate=True, cape_trim=True, sparks='cyan'),
    # K063 Ialon: bronze plate, long sallet, teal mantle and tabard over cream rags, lantern crook.
    'k063': Spec(armor='bronze', trim='gold', cloth='teal_dk', helm='sallet', weapon='crook', style='staff',
                 build='light', cape=False, mantle='teal_dk', scarf=True, skirt='tattered', skirt_cloth='cream',
                 skirt_len=0.85, tabard=True, tab_cloth='teal_dk', tab_len=14, tab_trim=True, emblem='cross',
                 glow='cyan', smear='ice', ornate=True, sparks='cyan'),
    # K065 Ulthar: rust-dark plate, olive hood with yellow eyes in the dark, olive rags, an eldritch tome.
    'k065': Spec(armor='rust_dk', trim='bronze', cloth='moss_cl', hood='moss_cl', helm='hood', eyes='gold',
                 weapon='tome', style='staff', build='heavy', cape_len=4, tattered=True, skirt='tattered',
                 skirt_cloth='moss_cl', skirt_len=0.7, tabard=True, tab_cloth='rust_cl', tab_len=14, emblem='rune',
                 pauldron='layered', glow='gold', smear='gold', sparks='gold'),
    # K066 Temrin: bronze plate, sallet, crimson robes with a gear, clock-faced round shield, hourglass staff.
    'k066': Spec(armor='bronze', trim='gold', cloth='blood', helm='sallet', weapon='hourglass', offhand='round',
                 shield_face='gold', shield_rim='bronze', style='shield', cape_len=3, skirt='robe', skirt_cloth='blood',
                 skirt_len=0.9, tabard=True, tab_cloth='blood', tab_len=14, tab_trim=True, emblem='sun',
                 pauldron='layered', glow='gold', smear='gold', ornate=True, cape_trim=True, sparks='gold', sigil='gold', sigil_shape='clock'),
    # K067 Vesrin: heavy gunmetal plate, crested helm, ochre rags, a gravity orb in the gauntlet.
    'k067': Spec(armor='gunmetal', trim='gold', cloth='ochre', helm='crest', crest='ridge', crest_ramp='gunmetal',
                 weapon='gravorb', style='melee1h', build='heavy', cape_len=3, tattered=True, skirt='tattered',
                 skirt_cloth='ochre', skirt_len=0.6, tabard=True, tab_cloth='ochre', tab_len=13, emblem='sun',
                 pauldron='block', paul=6, glow='purple', smear='violet', sparks='purple'),
    # K068 Nohema: black plate, crescent-finned helm, violet rags, a void spear.
    'k068': Spec(armor='dark_plate', helm_ramp='gunmetal', trim='violet_br', cloth='abyss_v', helm='crest', crest='fins',
                 crest_ramp='gunmetal', weapon='spear', haft='gunmetal', style='melee1h', build='light', cape_len=4,
                 tattered=True, skirt='tattered', skirt_cloth='abyss_v', skirt_len=0.7, pauldron='spiked',
                 spike_ramp='gunmetal', glow='purple', smear='violet', cape_trim=True, sparks='purple'),
    # K069 Rifel: pale plate, round sallet, red mantle, cream tabard; a teal rift sigil in the off hand.
    'k069': Spec(armor='steel_w', trim='gold', cloth='rust_cl', helm='sallet', weapon='shortsword', offhand='sigil',
                 style='melee1h', cape_len=2, mantle='rust_cl', tattered=True, skirt='tattered', skirt_cloth='cream',
                 skirt_len=0.8, tabard=True, tab_cloth='cream', tab_len=15, emblem='cross', pauldron='layered',
                 glow='teal', smear='teal', sparks='teal', sigil='teal'),
    # K070 Elyth: teal robes trimmed gold, closed helm under a gold halo, a thread-trailing fate needle.
    'k070': Spec(armor='steel', trim='gold', cloth='teal_dk', helm='sallet', halo='gold', weapon='needle',
                 style='melee1h', build='light', cape=False, skirt='robe', skirt_cloth='teal_dk', skirt_len=1.0,
                 tabard=True, tab_cloth='teal_dk', tab_len=15, tab_trim=True, emblem='cross', mantle='teal_dk',
                 glow='gold', smear='gold', halo_back=True, ornate=True, sparks='gold'),
    # ---- Elemental family (K051-K060)
    # K051 Ignara: copper plate, armet with a flame-red plume, red cape, a burning sabre.
    'k051': Spec(armor='bronze', trim='gold', cloth='blood', helm='armet', plume='lava', plume_shape='back', weapon='sabre',
                 blade='ember', style='melee1h', build='light', cape_len=4, tattered=True, tabard=True, tab_cloth='blood',
                 tab_len=13, tab_trim=True, emblem='sun', pauldron='layered', glow='orange', smear='fire', tslit=True, ornate=True, cape_trim=True, sparks='orange'),
    # K052 Isen: pale steel plate, great helm, cream fur mantle, navy tabard, a frost spear.
    'k052': Spec(armor='steel_lt', trim='ice', cloth='navy', helm='great', weapon='spear', haft='steel', style='melee1h',
                 cape=False, mantle='ermine', shaggy=True, scarf=True, tabard=True, tab_cloth='navy_cl', tab_len=14, tab_trim=True,
                 emblem='sun', pauldron='layered', rim='ice', glow='ice', smear='ice', sparks='ice'),
    # K053 Neris: sea-green scale plate, finned helm, navy tabard, trident and a wave-painted kite shield.
    'k053': Spec(armor='moss', helm_ramp='moss', trim='gold', cloth='navy', helm='crest', crest='fins', crest_ramp='teal_dk',
                 weapon='trident', offhand='kite', shield_face='teal_dk', shield_rim='gold', emblem='sun', style='shield',
                 cape_len=2, scales=True, tabard=True, tab_cloth='navy', tab_len=14, tab_trim=True, pauldron='layered',
                 glow='cyan', smear='ice', cape_trim=True, sparks='cyan'),
    # K054 Aerik: grey plate, finned helm, violet storm scarf and rags, crescent glaive.
    'k054': Spec(armor='steel', trim='steel_lt', cloth='storm', helm='crest', crest='fins', crest_ramp='steel',
                 weapon='halberd', blade='steel_lt', style='melee2h', build='light', cape_len=4, tattered=True,
                 mantle='storm', scarf=True, skirt='tattered', skirt_cloth='storm', skirt_len=0.6, pauldron='layered',
                 glow='storm', smear='ice', sparks='ice'),
    # K055 Voltrin: heavy bronze plate, bucket helm, golden warhammer crackling with lightning.
    'k055': Spec(armor='bronze', helm_ramp='bronze', trim='gold', cloth='cloth_dk', helm='bucket', weapon='warhammer',
                 style='melee2h', build='heavy', cape=False, tabard=True, tab_cloth='cloth_dk', tab_len=13, tab_trim=True,
                 emblem='sun', pauldron='block', paul=6, rim='gold', glow='gold', smear='gold', ornate=True, sparks='gold'),
    # K056 Dalmar: a walking cliff: stone plate, block helm, a rune-cut stone slab and a stone fist.
    'k056': Spec(armor='stone', helm_ramp='stone', trim='gold', cloth='moss_cl', helm='block', weapon='fist',
                 offhand='tablet', style='shield', build='heavy', cape=False, tabard=True, tab_cloth='moss_cl', tab_len=13,
                 emblem='rune', pauldron='block', paul=6.5, glow='gold', smear='gold', sparks='gold'),
    # K057 Thalia: leaf-cloaked bronze, blonde ponytail under an open helm, a budding vine staff.
    'k057': Spec(armor='bronze', trim='gold', cloth='moss', helm='hair', hair='gold_lt', face='skin',
                 weapon='staff', haft='wood', style='staff', build='light', cape_len=4, tattered=True, mantle='moss',
                 skirt='tattered', skirt_cloth='moss', skirt_len=0.8, tabard=True, tab_cloth='forest', tab_len=13,
                 emblem='sun', glow='green', smear='green', cape_trim=True, sparks='green'),
    # K058 Cindros: cracked obsidian plate glowing with lava seams, a molten morningstar.
    'k058': Spec(armor='obsidian', helm_ramp='obsidian', trim='lava', cloth='lava', helm='great', weapon='morningstar',
                 haft='obsidian', style='melee1h', build='heavy', cape_len=3, tattered=True, pauldron='spiked',
                 spike_ramp='obsidian', paul=5.5, rim='orange', eyes='orange', glow='orange', smear='fire', sparks='orange', sigil='orange', sigil_shape='ring'),
    # K059 Prissa: lilac plate with a pink plume, longsword and a violet crystal kite shield.
    'k059': Spec(armor='lilac', trim='gold', cloth='violet_br', helm='armet', plume='rose', plume_shape='back',
                 weapon='sword', blade='steel_w', offhand='kite', shield_face='violet_br', shield_rim='gold',
                 style='shield', cape=False, skirt='tattered', skirt_cloth='violet_br', skirt_len=0.6, tabard=True,
                 tab_cloth='violet_br', tab_len=13, tab_trim=True, pauldron='spiked', spike_ramp='violet_br',
                 glow='purple', smear='violet', ornate=True, sparks='purple'),
    # K060 Sahrel: sand-wrapped hood and scarf over bronze, teal tabard, a khopesh.
    'k060': Spec(armor='bronze', trim='gold', cloth='white_w', hood='white_w', helm='hood', face='bronze',
                 weapon='sabre', blade='steel_lt', style='melee1h', build='light', cape=False, mantle='white_w',
                 scarf=True, skirt='tattered', skirt_cloth='white_w', skirt_len=0.75, tabard=True, tab_cloth='teal_dk',
                 tab_len=14, tab_trim=True, emblem='sun', glow='gold', smear='gold', sparks='gold'),
    # ---- Assassin family (K071-K080)
    # K071 Darion: dark steel, closed sallet under a navy hood-cape, a long dagger.
    'k071': Spec(armor='gunmetal', trim='steel_lt', cloth='navy_cl', helm='sallet', weapon='dagger', style='melee1h',
                 build='light', cape_len=4, tattered=True, mantle='navy_cl', skirt='tattered', skirt_cloth='navy_cl',
                 skirt_len=0.6, pauldron='layered', glow='storm', smear='ice', cape_trim=True, sparks='ice'),
    # K072 Lyra: bronze and leather, open kettle helm with a dark ponytail, crimson tabard, twin daggers.
    'k072': Spec(armor='bronze', trim='gold', cloth='blood', helm='hair', hair='rust_dk', face='skin',
                 weapon='dagger', offweapon='dagger', style='melee1h', build='light', cape=False, skirt='tattered',
                 skirt_cloth='blood', skirt_len=0.6, tabard=True, tab_cloth='blood', tab_len=13, tab_trim=True,
                 emblem='cross', glow='orange', smear='fire', ornate=True, sparks='orange', sigil='orange', sigil_shape='ring'),
    # K073 Reven: a phantom: pale lavender plate, finned crest, violet wisps, a short blade.
    'k073': Spec(armor='lilac', trim='steel_lt', cloth='violet', helm='crest', crest='fins', crest_ramp='lilac',
                 weapon='shortsword', blade='steel_w', style='melee1h', cape_len=3, tattered=True, skirt='tattered',
                 skirt_cloth='lilac', skirt_len=0.7, pauldron='spiked', spike_ramp='lilac', wisps='purple',
                 rim='purple', glow='purple', smear='violet', sparks='purple'),
    # K074 Tazin: grey hood and face mask over bronze plate, ragged grey coat, a straight sword.
    'k074': Spec(armor='bronze', trim='gold', cloth='stone', hood='cloth_dk', helm='hood', face='gunmetal',
                 weapon='sword', blade='steel_lt', style='melee1h', cape_len=2, tattered=True, skirt='tattered',
                 skirt_cloth='stone', skirt_len=0.8, tabard=True, tab_cloth='cloth_dk', tab_len=14, emblem='cross',
                 pauldron='layered', glow='teal', smear='teal', ornate=True, sparks='teal', sigil='teal', sigil_shape='ring'),
    # K075 Noctel: black plate, finned helm, a navy moon-cape, twin crescent blades.
    'k075': Spec(armor='dark_plate', helm_ramp='gunmetal', trim='gold', cloth='navy_cl', helm='crest', crest='fins',
                 crest_ramp='gunmetal', weapon='sabre', offweapon='sabre', blade='steel_lt', style='melee1h', cape_len=4,
                 tattered=True, tabard=True, tab_cloth='navy', tab_len=14, tab_trim=True, emblem='sun',
                 pauldron='spiked', spike_ramp='gunmetal', glow='storm', smear='ice', cape_trim=True, sparks='ice'),
    # K076 Syra: green scale armour, serpent helm, a dripping venom dagger.
    'k076': Spec(armor='moss', helm_ramp='moss', trim='gold', cloth='forest', helm='drake', crest_ramp='gold',
                 weapon='dagger', blade='steel_lt', style='melee1h', build='light', sleek=True, scales=True, cape=False,
                 skirt='tattered', skirt_cloth='moss', skirt_len=0.85, pauldron='layered', eyes='green',
                 glow='green', smear='green', sparks='green'),
    # K077 Corra: raven-feather cloak and wings, beaked helm, a hooked sickle.
    'k077': Spec(armor='gunmetal', helm_ramp='gunmetal', trim='bronze', cloth='cloth_dk', helm='drake', crest_ramp='bronze',
                 weapon='sabre', blade='steel', style='melee1h', wings='cloth_dk', cape_len=4, tattered=True,
                 mantle='cloth_dk', skirt='tattered', skirt_cloth='cloth_dk', skirt_len=0.8, tabard=True,
                 tab_cloth='rust_cl', tab_len=13, emblem='cross', glow='storm', smear='violet', sparks='ice'),
    # K078 Malwyn: skull helm with antlers, crimson rags over dark plate, a great scythe.
    'k078': Spec(armor='dark_plate', trim='bronze', cloth='blood', helm='skull_helm', weapon='scythe', style='melee2h',
                 cape_len=4, tattered=True, mantle='blood', skirt='tattered', skirt_cloth='blood', skirt_len=0.8,
                 tabard=True, tab_cloth='blood', tab_len=14, emblem='cross', pauldron='spiked', spike_ramp='dark_plate',
                 eyes='red', glow='purple', smear='blood', cape_trim=True, sparks='purple'),
    # K079 Nemor: violet-steel plate, finned helm, a streaming orange scarf, kunai in both hands.
    'k079': Spec(armor='abyss_v', helm_ramp='gunmetal', trim='steel_lt', cloth='ochre', helm='crest', crest='fins',
                 crest_ramp='gunmetal', weapon='dagger', offweapon='dagger', style='melee1h', build='light', cape=False,
                 mantle='ochre', scarf=True, skirt='tattered', skirt_cloth='abyss_v', skirt_len=0.5, pauldron='spiked',
                 spike_ramp='gunmetal', glow='cyan', smear='ice', sparks='cyan'),
    # K080 Avriel: pale silver plate in mist, crescent crest, white rags, a long spear.
    'k080': Spec(armor='steel_w', trim='steel_lt', cloth='white_w', helm='crest', crest='fins', crest_ramp='steel_w',
                 weapon='spear', haft='bronze', style='melee1h', cape_len=4, tattered=True, mantle='white_w', scarf=True,
                 skirt='tattered', skirt_cloth='white_w', skirt_len=0.85, wisps='ice', glow='ice', smear='ice', cape_trim=True, sparks='ice'),
    # ---- Beast family (K091-K100)
    # K091 Leovar: bronze-gold plate, lion helm with a flaming golden mane, crimson lion tabard, longsword.
    'k091': Spec(armor='bronze', helm_ramp='bronze', trim='gold', cloth='blood', helm='beast', beast='lion', crest_ramp='lava',
                 weapon='sword', blade='steel_w', style='melee1h', cape_len=3, tattered=True, mantle='mane', shaggy=True,
                 tabard=True, tab_cloth='blood', tab_len=14, tab_trim=True, emblem='sun', pauldron='layered',
                 glow='gold', smear='gold', ornate=True, cape_trim=True, sparks='gold'),
    # K092 Fenrik: grey steel, wolf helm, grey fur mantle, twin hooked axes.
    'k092': Spec(armor='steel', helm_ramp='steel', trim='steel_lt', cloth='stone', helm='beast', beast='wolf', crest_ramp='steel',
                 weapon='axe', offweapon='axe', blade='steel_lt', style='melee1h', cape_len=3, tattered=True, mantle='stone', shaggy=True,
                 tabard=True, tab_cloth='navy_cl', tab_len=13, emblem='cross', pauldron='layered', glow='ice', smear='ice', sparks='ice'),
    # K093 Tasha: striped orange tiger plate, tiger helm, ragged tabard, steel claws.
    'k093': Spec(armor='ember', helm_ramp='ember', trim='obsidian', cloth='rust_cl', helm='beast', beast='tiger', crest_ramp='ember',
                 weapon='fist', claws=True, style='melee1h', build='light', cape=False, scarf=True, mantle='rust_cl', skirt='tattered',
                 skirt_cloth='rust_cl', skirt_len=0.5, pauldron='layered', glow='orange', smear='fire', sparks='orange'),
    # K094 Borund: heavy rust plate under a bear-head pelt, a round wooden paw shield, iron claws.
    'k094': Spec(armor='rust_dk', helm_ramp='leather', trim='bronze', cloth='leather', helm='beast', beast='bear', crest_ramp='leather',
                 weapon='fist', claws=True, offhand='round', shield_face='wood', shield_rim='bronze', style='shield', build='heavy',
                 cape_len=2, mantle='pelt', shaggy=True, tabard=True, tab_cloth='leather', tab_len=13, emblem='sun', pauldron='spiked',
                 spike_ramp='rust_dk', paul=6, glow='gold', smear='gold', sparks='gold'),
    # K095 Aerwyn: crimson-bronze plate, eagle helm with a feather crest, feather mantle, longbow.
    'k095': Spec(armor='bronze', helm_ramp='white_w', trim='gold', cloth='rust_cl', helm='beast', beast='eagle', crest_ramp='white_w',
                 weapon='longbow', style='bow', build='light', cape_len=3, tattered=True, mantle='white_w', skirt='tattered',
                 skirt_cloth='rust_cl', skirt_len=0.7, tabard=True, tab_cloth='blood', tab_len=13, emblem='sun', quiver=True,
                 glow='gold', smear='gold', ornate=True, sparks='gold'),
    # K096 Sareth: green scale robes, cobra hood helm, a coiled serpent staff.
    'k096': Spec(armor='moss', helm_ramp='moss', trim='gold', cloth='forest', helm='beast', beast='cobra', crest_ramp='moss',
                 weapon='staff', haft='gold', style='staff', build='light', scales=True, cape_len=3, tattered=True,
                 skirt='robe', skirt_cloth='forest', skirt_len=1.0, tabard=True, tab_cloth='forest', tab_len=15,
                 tab_trim=True, emblem='sun', glow='green', smear='green', cape_trim=True, sparks='green'),
    # K097 Velissa: dark mauve plate, sallet, spider legs fanning from the back, a slim lance.
    'k097': Spec(armor='abyss', helm_ramp='abyss', trim='bronze', cloth='blood', helm='sallet', legs8='violet',
                 weapon='spear', haft='abyss', style='melee1h', build='light', cape=False, skirt='tattered',
                 skirt_cloth='blood', skirt_len=0.8, tabard=True, tab_cloth='abyss', tab_len=14, emblem='cross',
                 pauldron='spiked', spike_ramp='abyss', glow='purple', smear='violet', sparks='purple'),
    # K098 Khepra: amber plate, horned great helm, a curled scorpion tail, a crushing pincer.
    'k098': Spec(armor='bronze', helm_ramp='bronze', trim='gold', cloth='ochre', helm='horned', weapon='morningstar',
                 haft='bronze', style='melee1h', tail='bronze', tail_len=1.0, tail_tip='sting', cape=False,
                 skirt='tattered', skirt_cloth='ochre', skirt_len=0.6, tabard=True, tab_cloth='ochre', tab_len=13,
                 emblem='sun', pauldron='layered', glow='gold', smear='gold', ornate=True, sparks='gold'),
    # K099 Pyrael: rose-gold plate, plumed armet, flame-feather wings, a flaming blade.
    'k099': Spec(armor='pale', helm_ramp='pale', trim='gold', cloth='ember', helm='armet', plume='lava', plume_shape='up', wings='ember',
                 weapon='sabre', blade='ember', style='melee1h', build='light', cape=False, skirt='tattered',
                 skirt_cloth='ember', skirt_len=0.8, tabard=True, tab_cloth='cream', tab_len=13, emblem='sun',
                 glow='orange', smear='fire', ornate=True, sparks='orange', sigil='gold', sigil_shape='ring'),
    # K100 Hydren: teal scale plate, serpent-headed helm, a trident.
    'k100': Spec(armor='moss', helm_ramp='bronze_gr', trim='gold', cloth='teal_dk', helm='beast', beast='cobra', crest_ramp='bronze_gr',
                 weapon='trident', style='melee1h', scales=True, cape_len=3, tattered=True, mantle='teal_dk',
                 tabard=True, tab_cloth='teal_dk', tab_len=14, emblem='sun', pauldron='layered', glow='teal', smear='teal', ornate=True, cape_trim=True, sparks='teal', sigil='teal', sigil_shape='ring'),
    # ---- Spirit family (K101-K110)
    # K101 Veyrn: pale ghost-blue plate, hooded armet, tattered frost cloak, ghost wisps, a longsword.
    'k101': Spec(armor='ice', helm_ramp='frost_cl', trim='steel_w', cloth='frost_cl', hood='frost_cl', helm='hood', face='navy',
                 weapon='sword', blade='ice', style='melee1h', cape_len=4, tattered=True, skirt='tattered',
                 skirt_cloth='frost_cl', skirt_len=0.8, tabard=True, tab_cloth='navy_cl', tab_len=14, emblem='cross',
                 pauldron='layered', wisps='ice', eyes='ice', glow='ice', smear='ice', cape_trim=True, sparks='ice'),
    # K102 Draisa: dark plate under a hooded violet wraith shroud, a void orb in the hand.
    'k102': Spec(armor='abyss', trim='abyss_v', cloth='violet', hood='violet', helm='hood', face='abyss',
                 weapon='orbstaff', style='staff', build='light', cape_len=4, tattered=True, skirt='tattered',
                 skirt_cloth='violet', skirt_len=1.0, mantle='violet', wisps='purple', eyes='purple',
                 glow='purple', smear='violet', sparks='purple'),
    # K103 Ossek: a skeleton in a rusted kettle helm and rags, bone sword and a skull round shield.
    'k103': Spec(armor='rust', helm_ramp='iron_dark', trim='bone', cloth='cloth_dk', helm='skull_helm', weapon='shortsword',
                 blade='bone_w', offhand='round', shield_face='rust_dk', shield_rim='bone', style='shield',
                 build='skeleton', cape=False, skirt='tattered', skirt_cloth='cloth_dk', skirt_len=0.6,
                 eyes='green', glow='green', smear='green', sparks='green', sigil='green', sigil_shape='ring'),
    # K104 Vengar: rust-red plate, crimson scarf and cape, bucket helm, a great stone maul.
    'k104': Spec(armor='rust_dk', trim='bronze', cloth='blood', helm='bucket', weapon='greathammer', style='melee1h',
                 build='heavy', cape_len=4, tattered=True, scarf=True, tabard=True, tab_cloth='blood', tab_len=14,
                 emblem='cross', pauldron='layered', paul=5.5, eyes='red', glow='red', smear='blood', ornate=True, sparks='orange', sigil='orange', sigil_shape='ring', crack='orange'),
    # K105 Phelris: dark teal spectral plate, spiked crest helm, tattered teal rags, a glowing scythe-blade.
    'k105': Spec(armor='teal_dk', helm_ramp='iron_dark', trim='steel_lt', cloth='teal_dk', helm='crest', crest='fins',
                 crest_ramp='iron_dark', weapon='scythe', blade='ice', haft='iron_dark', style='melee1h', cape=False,
                 skirt='tattered', skirt_cloth='teal_dk', skirt_len=0.8, tabard=True, tab_cloth='navy_cl', tab_len=14,
                 emblem='cross', pauldron='spiked', spike_ramp='iron_dark', eyes='teal', glow='teal', smear='teal', sparks='teal'),
    # K106 Talmor: crowned skull, grey-violet robes trimmed gold, a gold lantern staff, green lich-fire.
    'k106': Spec(armor='stone', trim='gold', cloth='lilac', helm='skull', crown=True, weapon='censer', style='staff',
                 build='light', cape_len=4, tattered=True, skirt='robe', skirt_cloth='lilac', skirt_len=1.0,
                 tabard=True, tab_cloth='cloth_dk', tab_len=15, tab_trim=True, emblem='cross', mantle='lilac',
                 wisps='lich', eyes='lich', glow='lich', smear='green', cape_trim=True, sparks='green', sigil='green'),
    # K107 Dulvan: dark bronze plate, no head (a red ghost flame), crimson rags, a long spear.
    'k107': Spec(armor='iron_dark', trim='bronze', cloth='blood', helm='headless', weapon='spear', haft='iron_dark',
                 style='melee1h', cape_len=4, tattered=True, tabard=True, tab_cloth='abyss_v', tab_len=14, tab_trim=True,
                 emblem='cross', pauldron='layered', eyes='red', glow='red', smear='blood', ornate=True, sparks='red', sigil='red', sigil_shape='ring'),
    # K108 Anwen: cream hooded robes, teal sash, a soul lantern, teal soul lights.
    'k108': Spec(armor='bone', trim='bronze', cloth='cream', hood='cream', helm='hood', face='skin',
                 weapon='orbstaff', style='staff', build='light', cape_len=3, tattered=True, skirt='robe',
                 skirt_cloth='cream', skirt_len=0.95, tabard=True, tab_cloth='teal_dk', tab_len=15, tab_trim=True,
                 emblem='cross', mantle='cream', wisps='teal', glow='teal', smear='teal', cape_trim=True, sparks='teal'),
    # K109 Cavren: cracked grey stone-plate shell, great helm, a long spear.
    'k109': Spec(armor='stone', helm_ramp='stone', trim='steel', cloth='cloth_dk', helm='great', weapon='spear',
                 haft='iron_dark', style='melee1h', build='heavy', cape=False, tabard=True, tab_cloth='cloth_dk',
                 tab_len=14, emblem='crack', pauldron='layered', paul=5.5, eyes='purple', glow='purple', smear='violet', sparks='purple', crack='purple'),
    # K110 Morholt: dark plate under a moss hooded cloak, a grave spade and a headstone tablet.
    'k110': Spec(armor='iron_dark', trim='bronze', cloth='moss_cl', hood='moss_cl', helm='hood', face='gunmetal',
                 weapon='spear', haft='wood', offhand='tablet', shield_face='stone', style='shield', cape_len=4,
                 tattered=True, skirt='tattered', skirt_cloth='moss_cl', skirt_len=0.7, mantle='moss_cl',
                 eyes='green', glow='green', smear='green', sparks='green'),
    # ---- Summoner family (K111-K120)
    # K111 Ilvara: bronze plate, teal robes, winged helm, a crescent-moon staff.
    'k111': Spec(armor='bronze', trim='gold', cloth='teal_dk', helm='hair', hair='rust_dk', face='skin', weapon='crescent', haft='bronze',
                 style='staff', build='light', cape_len=4, tattered=True, skirt='robe', skirt_cloth='teal_dk',
                 skirt_len=0.95, tabard=True, tab_cloth='navy_cl', tab_len=15, tab_trim=True, emblem='sun',
                 mantle='teal_dk', wisps='cyan', glow='cyan', smear='teal', ornate=True, cape_trim=True, sparks='cyan', sigil='cyan', sigil_shape='ring'),
    # K112 Choris: steel plate, crowned armet, cream and violet robes, a bell staff, singing spirits.
    'k112': Spec(armor='steel', trim='gold', cloth='violet', helm='armet', crown=True, weapon='bellstaff', haft='gold',
                 style='staff', build='light', cape_len=3, tattered=True, skirt='robe', skirt_cloth='cream',
                 skirt_len=0.95, tabard=True, tab_cloth='violet', tab_len=15, tab_trim=True, emblem='cross',
                 mantle='cream', wisps='purple', glow='purple', smear='violet', ornate=True, sparks='purple', sigil='purple', sigil_shape='ring'),
    # K113 Ferran: steel kettle helm, fur mantle, green hunting cloak, a hunting blade.
    'k113': Spec(armor='steel', trim='bronze', cloth='moss_cl', helm='kettle', face='skin', weapon='shortsword',
                 style='melee1h', cape_len=4, tattered=True, mantle='pelt', shaggy=True, skirt='tattered', skirt_cloth='moss_cl',
                 skirt_len=0.6, tabard=True, tab_cloth='forest', tab_len=13, emblem='sun', quiver=True,
                 glow='orange', smear='gold', sparks='orange'),
    # K114 Osmera: dark plate under a hooded bone-cream shroud, an antler staff, green grave light.
    'k114': Spec(armor='iron_dark', trim='bronze', cloth='cream', hood='cream', helm='hood', face='abyss',
                 weapon='staff', haft='bone_w', style='staff', build='light', cape_len=4, tattered=True,
                 skirt='tattered', skirt_cloth='cream', skirt_len=0.9, mantle='cream', wisps='lich', eyes='lich',
                 glow='lich', smear='green', sparks='green', sigil='green'),
    # K115 Marion: red-bronze clockwork plate, tall bucket helm, puppet strings from a short sceptre.
    'k115': Spec(armor='rust_dk', helm_ramp='rust_dk', trim='gold', cloth='blood', helm='bucket', weapon='sceptre',
                 style='melee1h', cape=False, tabard=True, tab_cloth='blood', tab_len=14, tab_trim=True, emblem='cross',
                 pauldron='layered', paul=5.5, glow='red', smear='blood', ornate=True, sparks='red', sigil='red', sigil_shape='clock'),
    # K116 Tormund: heavy stone plate, block helm, orange ember seams, stone fists.
    'k116': Spec(armor='stone', helm_ramp='stone', trim='ember', cloth='rust_cl', helm='block', weapon='fist',
                 style='melee1h', build='heavy', cape=False, skirt='tattered', skirt_cloth='rust_cl', skirt_len=0.6,
                 pauldron='layered', paul=6, eyes='orange', glow='orange', smear='fire', sparks='orange'),
    # K117 Azriel: bronze plate, ram-horned helm, crimson tattered cloak, a pact blade and a burning sigil.
    'k117': Spec(armor='bronze', helm_ramp='rust_dk', trim='gold', cloth='crimson', helm='horned', horns='bone',
                 horn_shape='ram', weapon='darkblade', offhand='sigil', style='melee1h', cape_len=4, tattered=True,
                 skirt='tattered', skirt_cloth='crimson', skirt_len=0.6, pauldron='spiked', spike_ramp='crimson',
                 eyes='red', glow='red', smear='blood', cape_trim=True, sparks='red', sigil='red', sigil_shape='ring'),
    # K118 Nimara: silver plate, winged helm with a white plume, navy tabard, a longsword.
    'k118': Spec(armor='steel_w', trim='gold', cloth='navy_cl', helm='winged', plume='white_w', plume_shape='back',
                 weapon='sword', blade='steel_w', style='melee1h', cape_len=3, tabard=True, tab_cloth='navy_cl',
                 tab_len=14, tab_trim=True, emblem='cross', pauldron='layered', wisps='purple', glow='purple', smear='violet', ornate=True, sparks='purple', sigil='purple', sigil_shape='ring'),
    # K119 Decimus: gold legion plate, red-crested helm, red cape, a short gladius.
    'k119': Spec(armor='gold', trim='bronze', cloth='red', helm='armet', tslit=True, plume='red', plume_shape='up',
                 weapon='shortsword', style='melee1h', cape_len=4, tabard=True, tab_cloth='red', tab_len=13,
                 emblem='sun', pauldron='layered', glow='gold', smear='gold', ornate=True, cape_trim=True, sparks='gold'),
    # K120 Iyara: teal and gold robes, gold sun headdress, a sun-wheel staff, ancestral light.
    'k120': Spec(armor='bronze', trim='gold', cloth='teal_dk', helm='mage', face='skin', crown=True, weapon='crossstaff',
                 haft='gold', style='staff', build='light', cape_len=4, skirt='robe', skirt_cloth='teal_dk',
                 skirt_len=1.0, tabard=True, tab_cloth='cream', tab_len=15, tab_trim=True, emblem='sun',
                 mantle='teal_dk', wisps='teal', glow='teal', smear='teal', ornate=True, cape_trim=True, sparks='teal', sigil='teal', sigil_shape='ring'),
    # ---- Mounted family (K121-K130)
    # K121 Alben: steel plate, kettle helm, green cloak, a pennoned lance on a bay horse in green caparison.
    'k121': Spec(armor='steel', trim='gold', cloth='moss_cl', helm='armet', tslit=True, weapon='lance', style='melee1h',
                 cape_len=3, tattered=True, tabard=True, tab_cloth='moss_cl', tab_len=10, emblem='cross',
                 pauldron='layered', mount='horse', mount_ramp='leather', mount_mane='rust_dk', mount_cloth='moss_cl',
                 glow='green', smear='green', ornate=True, cape_trim=True, sparks='green'),
    # K122 Hrosta: black-gold heavy plate, tower helm, a morningstar, on an armoured black destrier.
    'k122': Spec(armor='iron_dark', trim='gold', cloth='cloth_dk', helm='bucket', weapon='morningstar', haft='bronze',
                 style='melee1h', build='heavy', cape_len=3, tabard=True, tab_cloth='cloth_dk', tab_len=10, tab_trim=True,
                 emblem='sun', pauldron='layered', paul=5.5, mount='horse', mount_ramp='iron_dark', mount_mane='obsidian',
                 mount_cloth='cloth_dk', glow='gold', smear='gold', ornate=True, sparks='gold', sigil='gold', sigil_shape='ring'),
    # K123 Serelle: silver plate, winged helm, navy tabard, a spear, on a white pegasus.
    'k123': Spec(armor='steel_w', trim='gold', cloth='navy_cl', helm='winged', weapon='spear', haft='bronze',
                 style='melee1h', build='light', cape_len=3, tabard=True, tab_cloth='navy_cl', tab_len=10, emblem='cross',
                 mount='pegasus', mount_ramp='white_w', mount_mane='white', mount_cloth='navy_cl', glow='ice', smear='ice', ornate=True, sparks='ice'),
    # K124 Graven: bronze plate, eagle helm, red cape, a halberd, on a golden griffin.
    'k124': Spec(armor='bronze', helm_ramp='white_w', trim='gold', cloth='rust_cl', helm='beast', beast='eagle',
                 crest_ramp='white_w', weapon='halberd', style='melee1h', cape_len=3, tattered=True,
                 mount='griffin', mount_ramp='ochre', mount_mane='cream', glow='gold', smear='gold', ornate=True, cape_trim=True, sparks='gold'),
    # K125 Nocara: black spiked plate, finned crest helm, crimson rags, a sabre, on a burning nightmare.
    'k125': Spec(armor='obsidian', trim='crimson', cloth='blood', helm='crest', crest='fins', crest_ramp='obsidian',
                 weapon='sabre', blade='steel_lt', style='melee1h', cape_len=4, tattered=True, pauldron='spiked',
                 spike_ramp='obsidian', emblem='crack', mount='nightmare', mount_ramp='obsidian', mount_mane='blood',
                 mount_cloth='blood', eyes='red', glow='red', smear='blood', sparks='red'),
    # K126 Bjorik: horned helm, fur mantle, a long spear, on a woolly mammoth with a blue blanket.
    'k126': Spec(armor='steel', trim='bronze', cloth='navy_cl', helm='horned', horns='bone', weapon='spear', haft='wood',
                 style='melee1h', build='heavy', cape_len=3, tattered=True, mantle='pelt', shaggy=True, mount='mammoth',
                 mount_ramp='leather', mount_mane='rust_dk', mount_cloth='navy_cl', emblem='sun', glow='ice', smear='ice', sparks='ice'),
    # K127 Vaska: olive leathers, plumed kettle helm, a curved sabre, on a feathered raptor.
    'k127': Spec(armor='olive', trim='bronze', cloth='moss_cl', helm='kettle', plume='ember', plume_shape='up', face='skin',
                 weapon='sabre', blade='steel_lt', style='melee1h', build='light', cape_len=3, tattered=True, scarf=True,
                 mount='raptor', mount_ramp='ochre', mount_mane='ember', mount_cloth='moss_cl', glow='orange', smear='fire', sparks='orange'),
    # K128 Charonel: gold legion plate, red-crested helm, red cape, a spear, in a gilded war chariot.
    'k128': Spec(armor='gold', trim='bronze', cloth='red', helm='kettle', plume='red', plume_shape='up', face='skin',
                 weapon='spear', haft='bronze', style='melee1h', cape_len=4, pauldron='layered', emblem='sun',
                 mount='chariot', mount_ramp='rust', mount_mane='rust_dk', mount_cloth='blood', glow='gold', smear='gold', ornate=True, cape_trim=True, sparks='gold'),
    # K129 Alynne: silver plate, armet, lilac robes, a lantern staff, on a white unicorn.
    'k129': Spec(armor='steel_w', trim='gold', cloth='lilac', helm='armet', weapon='censer', style='staff', build='light',
                 cape_len=4, tabard=True, tab_cloth='lilac', tab_len=10, tab_trim=True, emblem='sun', mount='unicorn',
                 mount_ramp='white_w', mount_mane='lilac', mount_cloth='lilac', wisps='purple', glow='purple', smear='violet', ornate=True, cape_trim=True, sigil='gold', sigil_shape='ring'),
    # K130 Narvos: teal scale plate, finned crest helm, a trident, riding a sea serpent.
    'k130': Spec(armor='teal_dk', helm_ramp='bronze_gr', trim='gold', cloth='teal_dk', helm='crest', crest='fins',
                 crest_ramp='bronze_gr', weapon='trident', style='melee1h', scales=True, cape_len=3, tattered=True,
                 mount='serpent', mount_ramp='teal_dk', mount_mane='bronze_gr', glow='teal', smear='teal', cape_trim=True, sparks='teal'),
    # ---- Eastern family (K131-K140)
    # K131 Takemori: indigo lacquered o-yoroi, crescent kabuto, a katana.
    'k131': Spec(armor='navy', helm_ramp='navy', trim='gold', cloth='navy_cl', helm='kabuto', maedate='crescent',
                 mask='iron_dark', weapon='sabre', blade='steel_w', style='melee1h', cape=False, skirt='tattered',
                 skirt_cloth='navy_cl', skirt_len=0.6, pauldron='layered', paul=5.5, eyes='ice', glow='ice', smear='ice', ornate=True, sparks='ice'),
    # K132 Renzo: ragged rust cloak, straw kasa hat, a katana.
    'k132': Spec(armor='iron_dark', trim='bronze', cloth='rust_cl', hood='cloth_dk', helm='kasa', face='skin',
                 weapon='sabre', blade='steel_lt', style='melee1h', build='light', cape_len=4, tattered=True, scarf=True,
                 skirt='tattered', skirt_cloth='leather', skirt_len=0.7, glow='orange', smear='fire', sparks='orange'),
    # K133 Kagoru: crimson oni armour, horned kabuto with a red demon mask, a spiked kanabo club.
    'k133': Spec(armor='crimson', helm_ramp='crimson', trim='gold', cloth='blood', helm='kabuto', maedate='horns',
                 horns='bone', mask='red', weapon='morningstar', haft='wood', style='melee1h', build='heavy', cape=False,
                 skirt='tattered', skirt_cloth='blood', skirt_len=0.6, pauldron='layered', paul=6, eyes='orange',
                 glow='orange', smear='fire', ornate=True, sparks='orange'),
    # K134 Matsura: black-gold o-yoroi, antlered kabuto, a war fan and a clan banner.
    'k134': Spec(armor='obsidian', helm_ramp='obsidian', trim='gold', cloth='blood', helm='kabuto', maedate='antler',
                 mask='iron_dark', weapon='sceptre', offweapon='banner', pennant='red', haft='wood', style='melee1h',
                 cape=False, skirt='tattered', skirt_cloth='ochre', skirt_len=0.6, pauldron='layered', paul=5.5,
                 glow='gold', smear='gold', ornate=True, sparks='gold'),
    # K135 Yu Lan: jade-green scale plate, finned helm, a straight jian and a round jade shield.
    'k135': Spec(armor='moss', helm_ramp='moss', trim='gold', cloth='forest', helm='kettle', face='skin', plume='white_w', plume_shape='back',
                 weapon='sword', blade='steel_w', offhand='round', shield_face='moss', shield_rim='gold', style='shield',
                 scales=True, cape_len=3, tattered=True, tabard=True, tab_cloth='forest', tab_len=14, emblem='sun',
                 glow='green', smear='green', ornate=True, cape_trim=True, sparks='green', sigil='green'),
    # K136 Zhen Wei: imperial red lamellar, tall plumed helm, a guandao halberd.
    'k136': Spec(armor='crimson', helm_ramp='gold', trim='gold', cloth='red', helm='kettle', plume='red', plume_shape='up',
                 face='skin', weapon='halberd', haft='gold', style='melee1h', build='heavy', cape_len=4, tabard=True,
                 tab_cloth='red', tab_len=15, tab_trim=True, emblem='sun', pauldron='layered', paul=5.5,
                 glow='gold', smear='gold', ornate=True, cape_trim=True, sparks='gold'),
    # K137 Shen Rui: monk's cream and blue robes, topknot, bare fists wreathed in golden qi.
    'k137': Spec(armor='cream', trim='gold', cloth='navy_cl', helm='hair', hair='cloth_dk', face='skin', weapon='fist', style='melee1h', build='light', cape=False, scarf=True,
                 skirt='robe', skirt_cloth='cream', skirt_len=0.8, wisps='gold', glow='gold', smear='gold', sparks='gold', sigil='gold', sigil_shape='ring'),
    # K138 Ling Xia: silver-lilac plate, winged crest helm, a floating spirit sword.
    'k138': Spec(armor='steel_w', helm_ramp='steel_w', trim='violet_br', cloth='lilac', helm='hair', hair='violet', laurel=True, face='skin', weapon='runeblade',
                 blade='violet_br', style='melee1h', build='light', cape_len=4, tattered=True, skirt='robe',
                 skirt_cloth='lilac', skirt_len=0.9, tabard=True, tab_cloth='violet', tab_len=15, emblem='cross',
                 wisps='purple', glow='purple', smear='violet', cape_trim=True, sparks='purple'),
    # K139 Mei Xue: pink lotus robes, a lotus-headed staff, falling petals.
    'k139': Spec(armor='white_w', trim='gold', cloth='rose', helm='hair', hair='rose', laurel=True, face='skin', weapon='crook', haft='gold',
                 style='staff', build='light', cape_len=4, tattered=True, skirt='robe', skirt_cloth='rose',
                 skirt_len=1.0, tabard=True, tab_cloth='teal_dk', tab_len=15, tab_trim=True, emblem='sun',
                 wisps='red', glow='red', smear='blood', cape_trim=True, sparks='magenta', sigil='magenta', sigil_shape='ring', flank=True),
    # K140 Varaksha: bronze demon plate, a crowned asura mask, twin war discs.
    'k140': Spec(armor='bronze', helm_ramp='bronze', trim='gold', cloth='blood', helm='kabuto', maedate='horns',
                 horns='gold', mask='red', crown=True, weapon='fist', offhand='round', shield_face='bronze',
                 shield_rim='gold', style='shield', build='heavy', cape=False, skirt='tattered', skirt_cloth='blood',
                 skirt_len=0.6, pauldron='spiked', spike_ramp='bronze', paul=6, eyes='orange', glow='orange', smear='fire', ornate=True, sparks='orange', sigil='orange', sigil_shape='ring'),
    # ---- Mechanical family (K141-K150)
    # K141 Ferrik: bright riveted steel slab-plate, block helm with a red visor slit, a huge greatsword.
    'k141': Spec(armor='chrome', helm_ramp='chrome', trim='steel', cloth='red', helm='block', weapon='greatsword',
                 blade='chrome', style='melee2h', build='heavy', cape=False, tabard=True, tab_cloth='red', tab_len=15,
                 emblem='cross', pauldron='block', paul=6.5, eyes='red', glow='ice', smear='ice', ornate=True, sparks='ice', crack='ice'),
    # K142 Brenna: copper boiler armour, grilled bucket helm, twin smokestacks, a piston hammer.
    'k142': Spec(armor='copper', helm_ramp='copper', trim='brass', cloth='leather', helm='bucket', grill=True,
                 weapon='greathammer', haft='iron_dark', style='melee2h', build='heavy', cape=False,
                 stacks='iron_dark', core='orange', pauldron='round', paul=6.5, eyes='orange', glow='orange',
                 smear='fire', ornate=True, sparks='orange', sigil='gold', sigil_shape='ring'),
    # K143 Tickerin: slim brass clockwork body, sallet helm, a cog turning on the back, a winding-key staff.
    'k143': Spec(armor='brass', helm_ramp='brass', trim='copper', cloth='navy_cl', helm='sallet', weapon='keystaff',
                 haft='brass', style='staff', build='light', cape=False, gear='gold_lt', tabard=True,
                 tab_cloth='navy_cl', tab_len=15, emblem='sun', eyes='gold', glow='gold', smear='gold', ornate=True, sparks='gold', flank=True),
    # K144 Cyren: dark gunmetal cyber plate, ridged crest helm, teal circuit traces and data motes, claws.
    'k144': Spec(armor='gunmetal', helm_ramp='gunmetal', trim='teal_dk', cloth='gunmetal', helm='crest', crest='ridge',
                 crest_ramp='gunmetal', weapon='fist', claws=True, style='melee1h', build='light', sleek=True,
                 rim='teal', circuit='teal', wisps='teal', wisp_shape='pixel', cape=False, skirt='tattered',
                 skirt_cloth='gunmetal', skirt_len=0.7, pauldron='spiked', spike_ramp='gunmetal', eyes='teal',
                 glow='teal', smear='teal', ornate=True, sparks='teal'),
    # K145 Veltron: violet-grey plate, finned crest helm, a magenta plasma blade.
    'k145': Spec(armor='steel_w', helm_ramp='steel_w', trim='violet_br', cloth='violet', helm='crest', crest='fins',
                 crest_ramp='steel_w', weapon='runeblade', blade='violet_br', style='melee1h', sleek=True,
                 rim='magenta', circuit='magenta', tattered=True, cape_len=3, cape_cloth='violet', skirt='tattered',
                 skirt_cloth='violet', skirt_len=0.6, pauldron='spiked', spike_ramp='steel_w', eyes='magenta',
                 glow='magenta', smear='violet', ornate=True, sparks='magenta'),
    # K146 Gantor: a walking fortress of gold-trimmed iron, block helm, glowing heart core, huge gauntlets.
    'k146': Spec(armor='steel_w', helm_ramp='steel_w', trim='gold', cloth='navy_cl', helm='block', weapon='fist',
                 style='melee1h', build='heavy', cape=False, core='orange', tabard=True, tab_cloth='navy_cl',
                 tab_len=15, emblem='cross', pauldron='block', paul=7.5, eyes='orange', glow='orange', smear='gold', ornate=True, sparks='orange', sigil='orange'),
    # K147 Authek: bronze automaton frame, round brim hat with lens eyes, a sword and a brass target shield.
    'k147': Spec(armor='bronze', helm_ramp='bronze', trim='brass', cloth='navy_cl', helm='hat', hood='bronze', face='bronze', weapon='sword',
                 blade='steel_lt', offhand='round', shield_face='bronze', shield_rim='brass', style='shield',
                 build='light', cape=False, tabard=True, tab_cloth='navy_cl', tab_len=15, emblem='sun', eyes='gold',
                 glow='gold', smear='gold', ornate=True, sparks='gold'),
    # K148 Naella: pearl-white plate with teal circuit traces, ponytailed sallet, a nano-crystal staff.
    'k148': Spec(armor='pale', helm_ramp='pale', trim='teal_dk', cloth='cream', helm='sallet', plume='white_w',
                 plume_shape='back', weapon='crystalstaff', style='staff', build='light', cape=False, skirt='tattered',
                 skirt_cloth='cream', skirt_len=0.9, circuit='teal', wisps='teal', wisp_shape='pixel', glow='teal',
                 smear='teal', ornate=True, sparks='teal', flank=True),
    # K149 Qorin: abyss-violet spiked plate, ridged crest helm, ice-blue quantum cubes, a crystal spear.
    'k149': Spec(armor='abyss', helm_ramp='abyss', trim='ice', cloth='abyss', helm='crest', crest='ridge',
                 crest_ramp='abyss', weapon='spear', blade='ice', style='melee2h', sleek=True, rim='ice',
                 circuit='ice', wisps='ice', wisp_shape='pixel', tattered=True, cape_len=3, skirt='tattered',
                 skirt_cloth='abyss', skirt_len=0.7, pauldron='spiked', spike_ramp='abyss', eyes='ice', glow='ice',
                 smear='ice', ornate=True, sparks='ice', crack='ice'),
    # K150 Omevrax: black war-machine plate, horned helm, a blazing omega core, red tabard, a reactor mace.
    'k150': Spec(armor='iron_dark', helm_ramp='iron_dark', trim='lava', cloth='red', helm='horned', horns='iron_dark',
                 weapon='morningstar', haft='iron_dark', style='melee1h', build='heavy', sleek=True, rim='orange',
                 core='orange', cape=False, tabard=True, tab_cloth='red', tab_len=15, tab_trim=True,
                 pauldron='spiked', spike_ramp='iron_dark', paul=6.5, eyes='orange', glow='orange', smear='fire', ornate=True, sparks='orange', helm_horns='iron_dark'),
    # ---- Cosmic family (K151-K160)
    # K151 Solvan: solar crimson-copper plate, great helm with a rayed sun halo, a sword and a sun shield.
    'k151': Spec(armor='sun_red', helm_ramp='sun_red', trim='gold_lt', cloth='blood', helm='armet', tslit=True, halo='gold',
                 halo_shape='sun', weapon='sword', blade='gold_lt', offhand='round', shield_face='gold',
                 shield_rim='gold_lt', emblem='sun', style='shield', build='heavy', cape_len=4, tattered=True,
                 tabard=True, tab_cloth='blood', tab_len=14, tab_trim=True, pauldron='layered', paul=5.5,
                 glow='gold', smear='gold', halo_back=True, ornate=True, cape_trim=True, sparks='gold'),
    # K152 Selune: silver plate under star-flecked night-blue robes, a crescent moon behind the helm, a moon staff.
    'k152': Spec(armor='steel_w', helm_ramp='steel_w', trim='gold', cloth='cosmos', helm='horned', horns='steel_w',
                 halo='moon', halo_shape='moon', weapon='crescent', haft='gold', style='staff', build='light',
                 starry=True, cape_len=4, tattered=True, skirt='robe', skirt_cloth='cosmos', skirt_len=1.0,
                 tabard=True, tab_cloth='cosmos', tab_len=15, glow='moon', smear='ice', ornate=True, cape_trim=True, sparks='moon', sigil='moon', sigil_shape='ring', flank=True),
    # K153 Arystar: hooded star-blade, violet starry cloak, a long sword and thrown stars.
    'k153': Spec(armor='steel_w', trim='gold', cloth='nebula', helm='hood', hood='stone',
                 weapon='sword', blade='steel_lt', style='melee1h', build='light', starry=True, cape_len=4,
                 tattered=True, skirt='tattered', skirt_cloth='nebula', skirt_len=0.8, eyes='gold', glow='gold',
                 smear='gold', cape_trim=True, sparks='moon'),
    # K154 Eclyra: half gold, half shadow plate, sun-rayed helm, a sword and an eclipse kite shield.
    'k154': Spec(armor='pale', helm_ramp='obsidian', trim='gold', cloth='cream', cape_cloth='abyss_v', helm='armet', tslit=True,
                 halo='gold', halo_shape='sun', weapon='sword', blade='steel_w', offhand='kite', shield_face='pale',
                 shield_rim='gold', emblem='sun', style='shield', cape_len=4, tattered=True, skirt='tattered',
                 skirt_cloth='cream', skirt_len=0.6, pauldron='spiked', spike_ramp='obsidian', glow='abyss',
                 smear='gold', halo_back=True, ornate=True, cape_trim=True, sparks='gold'),
    # K155 Meridan: astral plate in plum star robes, an armillary orb staff, a constellation orbit.
    'k155': Spec(armor='steel_w', helm_ramp='steel_w', trim='gold', cloth='violet', helm='kettle', face='skin',
                 weapon='orbstaff', style='staff', starry=True, cape_len=3, tattered=True, tabard=True,
                 tab_cloth='violet', tab_len=15, tab_trim=True, orbit='gold', glow='gold', smear='gold', ornate=True, cape_trim=True, sparks='gold', flank=True),
    # K156 Nevissa: rose-lilac plate, swirling nebula robes, a censer of star smoke.
    'k156': Spec(armor='lilac', helm_ramp='lilac', trim='gold', cloth='nebula', cape_cloth='abyss_v', helm='winged',
                 weapon='censer', style='staff', build='light', starry=True, cape_len=5, tattered=True, skirt='robe',
                 skirt_cloth='nebula', skirt_len=1.0, wisps='abyss', glow='abyss', smear='violet', cape_trim=True, sparks='magenta'),
    # K157 Castron: silver comet lancer, crested helm, a red streaming cloak, a long spear.
    'k157': Spec(armor='steel_w', helm_ramp='steel_w', trim='gold', cloth='red', helm='crest', crest='fins',
                 crest_ramp='steel_w', weapon='spear', blade='steel_lt', style='melee2h', build='light', sleek=True,
                 rim='ice', cape_len=6, tattered=True, scarf=True, mantle='red', pauldron='spiked',
                 spike_ramp='steel_w', glow='ice', smear='ice', ornate=True, sparks='ice', crack='ice'),
    # K158 Galenna: crowned galaxy guardian, violet starry robes, a sword and a spiral-galaxy shield.
    'k158': Spec(armor='steel_w', helm_ramp='steel_w', trim='gold', cloth='nebula', helm='great', crown=True,
                 weapon='sword', blade='steel_w', offhand='kite', shield_face='nebula', shield_rim='gold',
                 emblem='sun', style='shield', build='heavy', starry=True, cape_len=4, tabard=True,
                 tab_cloth='cosmos', tab_len=15, tab_trim=True, skirt='robe', skirt_cloth='nebula', skirt_len=0.8,
                 pauldron='layered', paul=5.5, orbit='purple', glow='purple', smear='violet', ornate=True, cape_trim=True, sparks='purple'),
    # K159 Vorthek: hulking void-black plate, hooded great helm, a gravity flail ringed by an orange accretion orbit.
    'k159': Spec(armor='iron_dark', helm_ramp='iron_dark', trim='bronze', cloth='rust_dk', helm='great',
                 weapon='gravorb', style='melee1h', build='heavy', cape_len=3, tattered=True, tabard=True,
                 tab_cloth='rust_dk', tab_len=15, emblem='rune', pauldron='spiked', spike_ramp='iron_dark', paul=6.5,
                 orbit='orange', eyes='orange', glow='orange', smear='fire', ornate=True, sparks='orange'),
    # K160 Eterna: pale timeworn plate, moss-green hood and cloak, an hourglass staff, green time wisps.
    'k160': Spec(armor='steel_w', trim='gold', cloth='moss_cl', hood='moss_cl', helm='hood', face='skin_sh',
                 weapon='hourglass', haft='gold', style='staff', cape_len=4, tattered=True, tabard=True,
                 tab_cloth='forest', tab_len=15, emblem='sun', wisps='green', glow='green', smear='green', ornate=True, cape_trim=True, sparks='green', sigil='green', sigil_shape='clock', flank=True),
    # ---- Strategic family (K161-K170)
    # K161 Lucan: steel commander, red-plumed great helm, navy fleur cape with a red sash, a sword.
    'k161': Spec(armor='steel_lt', trim='gold_lt', cloth='navy_cl', helm='armet', tslit=True, plume='red', plume_shape='curl',
                 weapon='sword', blade='steel_w', style='melee1h', cape_len=6, tabard=True, tab_cloth='navy_cl',
                 tab_len=14, tab_trim=True, emblem='sun', pauldron='layered', glow='gold', smear='gold', ornate=True, cape_trim=True, sparks='gold'),
    # K162 Brial: banner bearer in steel, cream cross tabard, red cape, a sword and a griffin standard.
    'k162': Spec(armor='steel_lt', trim='gold', cloth='red', helm='armet', tslit=True, plume='red', plume_shape='up',
                 weapon='sword', blade='steel_w', offweapon='banner', pennant='red', haft='wood', style='melee1h',
                 build='heavy', cape_len=3, tabard=True, tab_cloth='white_w', tab_len=15, tab_trim=True,
                 emblem='cross', pauldron='layered', paul=5.5, glow='gold', smear='gold', ornate=True, cape_trim=True, sparks='orange'),
    # K163 Torval: dark iron warlord, horned helm, a golden fur mantle, a huge battle axe.
    'k163': Spec(armor='iron_dark', helm_ramp='iron_dark', trim='bronze', cloth='ochre', helm='horned',
                 weapon='greataxe', blade='steel_lt', style='melee2h', build='heavy', cape_cloth='mane', shaggy=True, cape_len=2,
                 mantle='mane', tabard=True, tab_cloth='ochre', tab_len=14, emblem='cross', pauldron='spiked',
                 spike_ramp='iron_dark', paul=6.5, glow='orange', smear='fire', helm_horns='bronze', ornate=True, sparks='orange'),
    # K164 Sivran: bare-headed tactician in a teal campaign cloak, a pointer baton and a war-table slab.
    'k164': Spec(armor='steel_w', trim='gold', cloth='teal_dk', helm='hair', hair='cloth_dk', hair_short=True, face='skin',
                 weapon='sceptre', style='staff', build='light', cape_len=4, tattered=True,
                 tabard=True, tab_cloth='cream', tab_len=14, emblem='rune', glow='green', smear='green', cape_trim=True, sparks='green'),
    # K165 Oswin: hooded alchemist in violet over mail, potion belt, a glowing green flask.
    'k165': Spec(armor='steel', trim='bronze', cloth='violet', hood='violet', helm='hood', face='skin_sh',
                 weapon='flask', style='staff', build='light', cape_len=3, tattered=True, tabard=True,
                 tab_cloth='violet', tab_len=14, emblem='rune', wisps='green', glow='green', smear='green', ornate=True, cape_trim=True, sparks='green'),
    # K166 Mireya: field medic in a pale blue hood and cream robes, a bandage-bound tome of remedies.
    'k166': Spec(armor='steel_w', trim='gold', cloth='frost_cl', hood='frost_cl', helm='hood', face='skin',
                 weapon='tome', style='staff', build='light', cape_len=4, tattered=True, skirt='robe',
                 skirt_cloth='cream', skirt_len=0.9, tabard=True, tab_cloth='white_w', tab_len=14, emblem='cross',
                 glow='ice', smear='ice', cape_trim=True, mantle='frost_cl', sparks='ice'),
    # K167 Bront: soot-bronze smith, bucket helm, leather apron, a heavy forge hammer.
    'k167': Spec(armor='bronze', helm_ramp='bronze', trim='gold', cloth='leather', helm='bucket', grill=True,
                 weapon='warhammer', haft='wood', style='melee1h', build='heavy', cape=False, tabard=True,
                 tab_cloth='leather', tab_len=15, emblem='cross', pauldron='round', paul=6.5, eyes='orange',
                 glow='orange', smear='fire', ornate=True, sparks='orange'),
    # K168 Lysandre: bard in red and cream checks, a wide feathered hat, a lute.
    'k168': Spec(armor='steel_w', trim='gold', cloth='imperial', hood='imperial', helm='hat', face='skin',
                 weapon='lute', style='melee1h', build='light', cape_len=4, tattered=True, skirt='tattered',
                 skirt_cloth='imperial', skirt_len=0.5, mantle='cream', glow='red', smear='blood', cape_trim=True, sparks='magenta'),
    # K169 Varken: rust-bronze jailer, grilled great helm, heavy chains and a swinging ball.
    'k169': Spec(armor='rust', helm_ramp='rust', trim='bronze', cloth='cloth_dk', helm='great', grill=True,
                 weapon='flail', style='melee1h', build='heavy', cape=False, tabard=True, tab_cloth='cloth_dk',
                 tab_len=15, emblem='rune', pauldron='layered', paul=6, wisps='purple', glow='purple',
                 smear='violet', ornate=True, sparks='purple'),
    # K170 Edenor: oath-sworn steel knight, winged helm, green laurel cape, a sword and a cross kite shield.
    'k170': Spec(armor='steel_lt', helm_ramp='steel_lt', trim='gold_lt', cloth='forest', helm='winged', weapon='sword',
                 blade='steel_w', offhand='kite', shield_face='steel_lt', shield_rim='gold', emblem='cross',
                 style='shield', cape_len=4, tattered=True, tabard=True, tab_cloth='cream', tab_len=15,
                 tab_trim=True, pauldron='layered', glow='green', smear='green', ornate=True, cape_trim=True, sparks='green'),
    # ---- Mythical family (K171-K180)
    # K171 Khazred: jagged black-violet chaos plate, horned helm, a crystal spear, magenta shards.
    'k171': Spec(armor='abyss', helm_ramp='abyss', trim='abyss_v', cloth='abyss_v', helm='horned', horns='abyss_v',
                 weapon='spear', blade='violet_br', style='melee2h', sleek=True, rim='magenta', tattered=True,
                 cape_len=4, skirt='tattered', skirt_cloth='abyss_v', skirt_len=0.6, pauldron='spiked',
                 spike_ramp='abyss_v', wisps='magenta', wisp_shape='shard', eyes='red', glow='magenta',
                 smear='violet',
                 ornate=True, cape_trim=True, sparks='magenta', helm_horns='abyss_v', crack='magenta'),
    # K172 Ordriel: pale-gold plate, haloed great helm, a cross-staff of judgement, teal order tabard.
    # (card-detail pass: champagne plate, T-visor armet with a comb, the scales of judgement on a tall staff,
    # a gold-hemmed parchment cape, the halo behind the head and the card's hexagon sigil and twinkles)
    'k172': Spec(armor='champagne', trim='gold_lt', under='gold', cloth='parchment', helm='armet', tslit=True,
                 halo='gold', halo_shape='sun', halo_back=True, weapon='scalestaff', haft='bronze', style='staff',
                 build='heavy', cape_len=6, cape_trim=True, tabard=True, tab_cloth='teal_dk', tab_len=15,
                 tab_trim=True, emblem='order', pauldron='layered', paul=5.5, ornate=True, sigil='gold',
                 sparks='gold', rest_fh=(13, 6), glow='gold', smear='gold'),
    # K173 Genevra: laurel-crowned genesis maiden, cream and green robes, a seed-of-life orb staff.
    'k173': Spec(armor='white_w', trim='gold_lt', cloth='forest', helm='hair', hair='white_w', laurel=True, face='skin', mantle='forest',
                 weapon='orbstaff', style='staff', build='light', cape_len=4, tattered=True, skirt='robe',
                 skirt_cloth='cream', skirt_len=1.0, tabard=True, tab_cloth='forest', tab_len=15, tab_trim=True,
                 emblem='sun', wisps='green', glow='green', smear='green',
                 cape_trim=True, sparks='green', flank=True, sigil='green', sigil_shape='ring'),
    # K174 Vorlach: rust-red doom plate, crowned great helm, a tolling apocalypse censer, ragged red cloak.
    'k174': Spec(armor='rust', helm_ramp='rust', trim='bronze', cloth='blood', helm='great', crown=True,
                 weapon='bellstaff', haft='bronze', style='staff', cape_len=5, tattered=True, skirt='tattered', skirt_cloth='blood',
                 skirt_len=0.7, pauldron='spiked', spike_ramp='rust', eyes='red', glow='red', smear='blood',
                 ornate=True, sparks='red', sigil='red', sigil_shape='clock', rest_fh=(13, 6), mantle='blood'),
    # K175 Primara: primordial brute in a shaggy fur cloak, flame-plumed bucket helm, a stone axe.
    'k175': Spec(armor='bronze', helm_ramp='iron_dark', trim='bone', cloth='pelt', shaggy=True, helm='bucket', plume='red',
                 plume_shape='up', weapon='greataxe', blade='stone', style='melee2h', build='heavy', cape_len=6,
                 tattered=True, mantle='pelt', skirt='tattered', skirt_cloth='pelt', skirt_len=0.6,
                 pauldron='spiked', spike_ramp='bone', glow='orange', smear='fire',
                 ornate=True, sparks='orange'),
    # K176 Destara: silver duelist of fate, blue-plumed sallet, star-flecked navy cloak, a golden rapier.
    'k176': Spec(armor='steel_w', helm_ramp='steel_w', trim='gold_lt', cloth='cosmos', helm='armet', grill=True, tabard=True, tab_cloth='gold', tab_len=9, tab_trim=True, plume='sky',
                 plume_shape='back', weapon='sword', blade='gold_lt', style='melee1h', build='light', starry=True,
                 cape_len=5, tattered=True, skirt='robe', skirt_cloth='cosmos', skirt_len=0.9, pauldron='layered', glow='gold', smear='gold',
                 ornate=True, cape_trim=True, sparks='gold'),
    # K177 Rhegon: god-slayer in scarred iron, red scarf, a cracked violet-lit greatsword, crystal shards.
    'k177': Spec(armor='iron_dark', helm_ramp='iron_dark', trim='bronze', cloth='red', helm='great', grill=True,
                 weapon='greatsword', blade='stone', style='melee2h', build='heavy', cape_len=3, tattered=True,
                 tabard=True, tab_cloth='red', tab_len=15, emblem='crown', mantle='red', scarf=True,
                 pauldron='layered', paul=6, wisps='purple', wisp_shape='shard', glow='purple', smear='violet',
                 ornate=True, sparks='purple', crack='purple'),
    # K178 Braxor: world-breaker in spiked rust-red plate, horned block helm, a giant stone hammer, lava cracks.
    'k178': Spec(armor='drake_red', helm_ramp='drake_red', trim='lava', cloth='blood', helm='horned', horns='iron_dark',
                 weapon='greathammer', haft='iron_dark', style='melee2h', build='heavy', cape=False, tabard=True,
                 tab_cloth='blood', tab_len=15, emblem='cross', pauldron='spiked', spike_ramp='iron_dark', paul=7,
                 rim='orange', eyes='orange', glow='orange', smear='fire',
                 ornate=True, sparks='orange', helm_horns='iron_dark', crack='orange'),
    # K179 Infinel: pearl-lilac plate, an infinity-ring staff, flowing lilac ribbons, violet motes.
    'k179': Spec(armor='lilac', helm_ramp='white_w', trim='violet_br', cloth='lilac', helm='hair', hair='lilac', blind='violet_br', face='skin', weapon='infinitystaff',
                 haft='white_w', style='staff', build='light', cape_len=5, tattered=True, skirt='robe',
                 skirt_cloth='lilac', skirt_len=1.0, tabard=True, tab_cloth='violet', tab_len=15, scarf=True,
                 mantle='lilac', wisps='abyss', glow='abyss', smear='violet',
                 ornate=True, cape_trim=True, sparks='abyss', sigil='abyss', sigil_shape='ring', rest_fh=(13, 6)),
    # K180 Sovarel: the sovereign: gold plate, crowned great helm, a sun halo, fur-trimmed royal blue cape,
    # a sword and a fleur kite shield.
    'k180': Spec(armor='gold', helm_ramp='gold', trim='gold_lt', cloth='navy_cl', cape_cloth='navy_cl', helm='great',
                 crown=True, halo='gold', halo_shape='sun', weapon='sword', blade='steel_w', offhand='kite',
                 shield_face='navy_cl', shield_rim='gold_lt', emblem='sun', style='shield', build='heavy',
                 cape_len=5, mantle='ermine', tabard=True, tab_cloth='navy_cl', tab_len=15, tab_trim=True,
                 pauldron='layered', paul=5.5, glow='gold', smear='gold',
                 halo_back=True, ornate=True, cape_trim=True, sparks='gold'),
    # ---- Dragon family (K081-K090): upright armoured knights in dragon-themed plate (same rig and scale
    # as the knights above): horned dragon-muzzle great helms with a glowing visor, layered scale
    # pauldrons, capes / tabards with metal trim. Only K082 (membrane) and K089 (feathers) have wings.
    # K081 Draevor: red-brown scale plate, gold trim, dark-red tattered cape, flame greatsword.
    'k081': Spec(armor='drake_red', helm_ramp='drake_red', trim='gold', cloth='blood', under='obsidian', helm='drake', horns='bone',
                 horn_shape='back', crest_ramp='gold', weapon='greatsword', blade='ember', style='melee2h',
                 sleek=True, scales=True, rim='orange', tattered=True, cape_len=3, tabard=True, tab_cloth='obsidian',
                 tab_len=11, tab_trim=True, pauldron='layered', paul=5, eyes='orange', glow='orange', smear='fire', cape_trim=True, sparks='orange', crack='orange'),
    # K082 Vyra: olive-gold wyvern plate, bat wings, scythe-halberd, tattered olive cloth.
    'k082': Spec(armor='wyvern', helm_ramp='wyvern', trim='gold', cloth='wyvern_mem', helm='drake', horns='gold',
                 horn_shape='back', crest_ramp='gold', weapon='scythe', blade='steel_lt', style='melee2h', build='light',
                 sleek=True, rim='gold', dwings='wyvern_mem', wing_bone='gold', wing_size=1.0, cape=False,
                 skirt='tattered', skirt_cloth='wyvern_mem', skirt_len=0.55, pauldron='spiked', spike_ramp='gold',
                 eyes='gold', glow='gold', smear='wyvern', sparks='gold'),
    # K083 Ostrax: bone-white plate over glowing green ribs, ragged green cloak and tabard, trident staff.
    'k083': Spec(armor='bone_w', helm_ramp='bone_w', trim='bronze', cloth='ghost', helm='drake', horns='bone_w',
                 horn_shape='back', crest_ramp='bone', weapon='trident', blade='bone_w', style='staff', sleek=True,
                 rim='lich', ribs='lich', tattered=True, cape_len=3, tabard=True, tab_cloth='ghost', tab_len=14,
                 tab_trim=True, emblem='rune', pauldron='spiked', spike_ramp='bone_w', paul=4.5, eyes='lich',
                 glow='lich', smear='lich', sparks='lich', sigil='lich', sigil_shape='ring'),
    # K084 Ignavar: red scale plate with obsidian, molten cracks, crimson cape, big flaming axe.
    'k084': Spec(armor='drake_red', helm_ramp='obsidian', trim='lava', cloth='obsidian', helm='drake',
                 horns='obsidian', horn_shape='back', crest_ramp='lava', weapon='greataxe', blade='ember',
                 style='melee2h', build='heavy', sleek=True, scales=True, rim='orange', tattered=True, cape_len=2,
                 cape_cloth='blood', tabard=True, tab_cloth='obsidian', tab_len=12, tab_trim=True,
                 pauldron='spiked', spike_ramp='lava', paul=5.5, eyes='orange', glow='orange', smear='fire', sparks='orange'),
    # K085 Kryssia: silver-white plate with ice-blue helm and trim, pale frost cape, icy halberd.
    'k085': Spec(armor='steel_w', helm_ramp='steel_w', trim='ice', cloth='frost_cl', helm='drake', horns='ice',
                 horn_shape='up', crest_ramp='ice', weapon='halberd', blade='ice', style='melee2h', sleek=True,
                 rim='ice', tattered=True, cape_len=4, tabard=True, tab_cloth='sky', tab_len=12, tab_trim=True,
                 emblem='sun', pauldron='layered', eyes='ice', glow='ice', smear='ice', cape_trim=True, sparks='ice'),
    # K086 Volkar: dark violet plate with gold, tattered storm cloak, long lightning lance.
    'k086': Spec(armor='abyss', helm_ramp='abyss', trim='gold_lt', cloth='storm', helm='drake', horns='gold',
                 horn_shape='up', crest_ramp='gold_lt', weapon='spear', blade='gold_lt', style='melee2h', sleek=True,
                 rim='storm', tattered=True, cape_len=2, tabard=True, tab_cloth='storm', tab_len=12, tab_trim=True,
                 emblem='sun', pauldron='spiked', spike_ramp='gold_lt', eyes='storm', glow='storm', smear='storm', sparks='gold', crack='gold'),
    # K087 Abraxen: dark abyss plate with violet scales, violet tatters, curved purple blade, whip tail.
    'k087': Spec(armor='gunmetal', helm_ramp='gunmetal', trim='abyss_v', cloth='abyss_v', helm='drake', horns='abyss_v',
                 horn_shape='ram', crest_ramp='abyss_v', weapon='sabre', blade='abyss_v', offhand='sigil',
                 style='melee1h', sleek=True, scales=True, rim='abyss', tail='abyss_v', tail_tip='curl',
                 tail_len=0.8, tattered=True, cape_len=2, skirt='tattered', skirt_cloth='abyss_v', skirt_len=0.6,
                 pauldron='spiked', spike_ramp='abyss_v', eyes='abyss', glow='abyss', smear='abyss', sparks='purple', sigil='purple', sigil_shape='ring'),
    # K088 Orund: massive stone-bronze brute, mossy mantle and tabard, spiral shell pauldron, stone maul.
    'k088': Spec(armor='ancient', helm_ramp='ancient', trim='bronze', cloth='moss_cl', helm='drake', horns='bone',
                 horn_shape='ram', crest_ramp='moss_cl', weapon='maul', style='melee2h', build='heavy', sleek=True,
                 scales=True, rim='gold', mantle='moss_cl', tattered=True, cape_len=1, tabard=True,
                 tab_cloth='moss_cl', tab_len=13, tab_trim=True, pauldron='shell', paul=6, eyes='gold', glow='gold',
                 smear='stone', sparks='gold'),
    # K089 Aurelys: celestial white-silver plate, feathered wings, sky-blue tabard, orb staff.
    'k089': Spec(armor='celest', helm_ramp='celest', trim='gold_lt', cloth='celest', helm='drake', horns='gold_lt',
                 horn_shape='up', crest_ramp='gold_lt', weapon='orbstaff', style='staff', build='light', sleek=True,
                 rim='gold', wings='celest', cape=False, skirt='tattered', skirt_cloth='celest', skirt_len=0.85,
                 tabard=True, tab_cloth='sky', tab_len=14, tab_trim=True, emblem='sun', paul=3, eyes='cyan',
                 glow='cyan', smear='gold', sparks='gold', sigil='gold', sigil_shape='ring'),
    # K090 Kaidrax: crimson-gold emperor, crown over the horns, fur collar, crimson robe and cape, sceptre.
    'k090': Spec(armor='gold', helm_ramp='gold', trim='gold_lt', cloth='imperial', cape_cloth='fur', helm='drake',
                 horns='gold_lt', horn_shape='crown', crest_ramp='gold_lt', crown=True, weapon='sceptre',
                 style='melee1h', build='heavy', sleek=True, scales=True, rim='orange', cape_len=5, mantle='fur',
                 skirt='robe', skirt_cloth='imperial', skirt_len=0.95, tabard=True, tab_cloth='imperial', tab_len=14,
                 tab_trim=True, emblem='sun', pauldron='layered', paul=5.5, eyes='red', glow='orange', smear='gold', shaggy=True, cape_trim=True, sparks='orange', sigil='orange', sigil_shape='ring'),
}

# temporary allies called by summoner skills (sprite keys = MINIONS[...].sprite)
MINION_SPECS = {
    'minion_spirit': Spec(armor='ice', helm_ramp='frost_cl', trim='steel_w', cloth='frost_cl', hood='frost_cl', helm='hood',
                          face='navy', weapon='shortsword', blade='ice', style='melee1h', build='light', cape_len=3,
                          tattered=True, wisps='cyan', eyes='cyan', glow='cyan', smear='ice'),
    'minion_puppet': Spec(armor='wood', helm_ramp='wood', trim='gold', cloth='blood', helm='bucket', weapon='shortsword',
                          style='melee1h', build='light', cape=False, eyes='red', glow='red', smear='blood'),
    'minion_golem': Spec(armor='stone', helm_ramp='stone', trim='ember', cloth='stone', helm='block', weapon='fist',
                         style='melee1h', build='heavy', cape=False, paul=6, eyes='orange', glow='orange', smear='fire'),
    'minion_imp': Spec(armor='crimson', helm_ramp='crimson', trim='obsidian', cloth='blood', helm='horned', horns='obsidian',
                       horn_shape='ram', weapon='fist', claws=True, style='melee1h', build='light', cape=False,
                       dwings='crimson', tail='crimson', tail_tip='spade', tail_len=0.7, eyes='red', glow='red', smear='blood'),
    # the Broodmother's hatchlings: small ember-skinned imps
    'minion_brood_imp': Spec(armor='ember', helm_ramp='ember', trim='obsidian', cloth='blood', helm='horned', horns='obsidian',
                             horn_shape='up', weapon='fist', claws=True, style='melee1h', build='light', cape=False,
                             dwings='lava', tail='ember', tail_tip='spade', tail_len=0.6, eyes='orange', glow='orange', smear='fire'),
    'minion_legionary': Spec(armor='gold', trim='bronze', cloth='red', helm='kettle', plume='red', plume_shape='up', face='skin',
                             weapon='shortsword', offhand='tower', shield_face='red', shield_rim='gold', style='shield',
                             cape=False, tabard=True, tab_cloth='red', tab_len=12, emblem='sun', glow='gold', smear='gold'),
    'minion_ancestor': Spec(armor='ghost', helm_ramp='ghost', trim='gold', cloth='teal_dk', hood='teal_dk', helm='hood', face='ghost',
                            crown=True, weapon='staff', haft='gold', style='staff', cape_len=4, tattered=True, skirt='robe',
                            skirt_cloth='teal_dk', skirt_len=1.0, wisps='teal', eyes='teal', glow='teal', smear='teal'),
}

ENEMIES = {
    'e_hollow_squire': Spec(armor='rust', trim='rust', cloth='cloth_dk', helm='sallet', weapon='broken',
                            style='melee1h', tattered=True, eyes='cyan', smear='rust'),
    'e_grave_archer': Spec(armor='bone', trim='bone', cloth='cloth_dk', helm='skull', weapon='bow',
                           style='bow', build='skeleton', cape=False, eyes='cyan'),
    'e_bone_guard': Spec(armor='rust', trim='bone', cloth='cloth_dk', helm='skull_helm', weapon='shortsword',
                         offhand='round', style='shield', build='skeleton', cape=False, eyes='cyan'),
    # floors 6-10 (Whispering Woods deep): poison casters, a healer and a root-bound tank
    'e_spore_shaman': Spec(armor='moss', trim='wood', cloth='forest', helm='hood', weapon='staff',
                           style='staff', build='light', eyes='green', glow='green', tattered=True),
    'e_moss_druid': Spec(armor='leather', trim='moss', cloth='forest', helm='mage', weapon='staff',
                         style='staff', eyes='green', glow='green'),
    'e_thorn_sentinel': Spec(armor='bronze_gr', trim='thorn', cloth='cloth_dk', helm='thorn', weapon='mace',
                             offhand='tower', style='shield', build='heavy', eyes='green', spikes=True, smear='green'),
    # floors 11-20 (Grayfang Wilds): a wolf-pelt moon shaman and a fur-hooded hunter
    'e_moon_howler': Spec(armor='smoke', helm_ramp='smoke', trim='bone', cloth='navy_cl', helm='beast', beast='wolf', weapon='staff',
                          style='staff', build='light', eyes='ice', glow='moon', tattered=True, skirt='tattered',
                          skirt_cloth='navy_cl', skirt_len=0.7),
    'e_wild_hunter': Spec(armor='leather', trim='wood', cloth='olive', hood='olive', helm='hood', face='skin', weapon='bow',
                          style='bow', build='light', quiver=True, cape_len=2, tattered=True, glow='orange'),
    # floors 21-30 (Ember Hollows): an ash-robed fire caster and a volcanic-glass shield wall
    'e_ash_cultist': Spec(armor='obsidian', trim='lava', cloth='cloth_dk', hood='cloth_dk', helm='hood', weapon='staff',
                          style='staff', build='light', eyes='orange', glow='orange', tattered=True, skirt='tattered',
                          skirt_cloth='cloth_dk', skirt_len=0.8, smear='fire'),
    # floors 31-40 (Moonlit Crypt): a hunched rag-wrapped ghoul, a moon-silvered skeleton archer, a moon acolyte
    'e_ghoul': Spec(armor='pale', helm_ramp='pale', trim='bone', cloth='moss_cl', helm='skull', weapon='fist', claws=True,
                    style='melee1h', build='light', cape=False, tattered=True, skirt='tattered', skirt_cloth='moss_cl',
                    skirt_len=0.5, eyes='green', glow='green', smear='green'),
    'e_crypt_archer': Spec(armor='bone_w', trim='steel_w', cloth='navy_cl', helm='skull', weapon='longbow',
                           style='bow', build='skeleton', cape=True, cape_cloth='navy_cl', tattered=True, eyes='ice', glow='ice'),
    'e_moon_acolyte': Spec(armor='steel_w', trim='steel_w', cloth='navy_cl', hood='navy_cl', helm='hood', face='ghost',
                           weapon='crescent', style='staff', build='light', skirt='robe', skirt_cloth='navy_cl', skirt_len=0.9,
                           halo='moon', halo_shape='moon', eyes='ice', glow='moon', smear='ice'),
    'e_ash_guard': Spec(armor='obsidian', trim='lava', cloth='blood', helm='great', weapon='mace', offhand='tower',
                        shield_face='obsidian', shield_rim='lava', style='shield', build='heavy', eyes='orange',
                        spikes=True, spike_ramp='lava', smear='fire', glow='orange'),
}

BOSSES = {
    'b_thorn_knight': Spec(armor='bronze_gr', trim='thorn', cloth='blood', helm='thorn', weapon='thornblade',
                           style='melee2h', build='heavy', tattered=True, eyes='red', glow='red', spikes=True, smear='green'),
    'b_briar_warden': Spec(armor='moss', trim='thorn', cloth='forest', helm='horned', weapon='thornblade',
                           style='melee2h', build='heavy', tattered=True, eyes='green', glow='green', spikes=True, smear='green'),
    # floor 25: a winged stone gargoyle (claws, horns, tail; no cloth)
    'b_gargoyle': Spec(armor='stone', helm_ramp='stone', trim='obsidian', cloth=None, cape=False, helm='horned', horns='obsidian',
                       horn_shape='ram', weapon='fist', claws=True, style='melee1h', build='heavy', pauldron='spiked',
                       dwings='stone', wing_bone='obsidian', wing_size=1.35, tail='stone', tail_tip='spade', tail_len=1.1,
                       sleek=True, eyes='orange', glow='orange', smear='steel'),
    # floor 30: the demon mother of imps, bigger than any knight, a glowing brood-belly and crown of horns
    'b_broodmother': Spec(armor='drake_red', helm_ramp='obsidian', trim='lava', cloth='blood', cape=False, helm='horned',
                          horns='obsidian', horn_shape='crown', weapon='fist', claws=True, style='melee1h', build='heavy',
                          pauldron='spiked', spikes=True, spike_ramp='obsidian', dwings='abyss_v', wing_bone='obsidian',
                          wing_size=1.2, wing_rag=True, tail='crimson', tail_tip='spikes', tail_len=1.2, skirt='jag',
                          skirt_cloth='obsidian', skirt_len=0.7, ribs='orange', wisps='orange', sleek=True, rim='orange',
                          eyes='orange', glow='orange', smear='fire'),
    # floor 40: a horned contract devil with an open ledger, violet wings and a burning halo
    'b_contract_fiend': Spec(armor='sun_red', helm_ramp='obsidian', trim='gold', cloth='abyss_v', cape_cloth='abyss_v', cape_len=6,
                             helm='horned', horns='gold', horn_shape='back', weapon='tome', style='staff', build='heavy',
                             pauldron='spiked', spikes=True, spike_ramp='gold', tabard=True, tab_cloth='cloth_dk', tab_len=16,
                             emblem='rune', dwings='abyss_v', wing_bone='obsidian', wing_size=1.25, tail='imperial',
                             tail_tip='spade', halo='magenta', sleek=True, rim='magenta', eyes='magenta', glow='magenta',
                             smear='blood'),
    # ---- legend bosses (floors 45-80); the medusa, phoenix and black dragon are beasts (beast_boss.py)
    # floor 45: a dullahan in black plate on a nightmare horse, green ghost-fire where the head should be
    'b_headless_knight': Spec(armor='obsidian', trim='bronze_gr', cloth='cloth_dk', cape_cloth='cloth_dk', cape_len=4,
                              helm='headless', weapon='greatsword', blade='steel_lt', style='melee2h', build='heavy',
                              tattered=True, pauldron='spiked', spike_ramp='obsidian', mount='nightmare',
                              mount_ramp='obsidian', mount_mane='moss', mount_cloth='cloth_dk', wisps='green',
                              eyes='green', glow='green', smear='green'),
    # floor 55: the pale reaper: a hooded skeleton in tattered black robes with a great scythe and soul wisps
    'b_death_reaper': Spec(armor='bone_w', trim='steel_w', cloth='cloth_dk', hood='cloth_dk', helm='hood', weapon='scythe',
                           style='melee2h', build='skeleton', cape=True, cape_cloth='cloth_dk', cape_len=6, tattered=True,
                           skirt='tattered', skirt_cloth='cloth_dk', skirt_len=1.0, ribs='teal', wisps='teal',
                           eyes='teal', glow='lich', smear='lich'),
    # floor 60: the bone king: a crowned giant skeleton in violet rags with a glowing ribcage and a great axe
    'b_bone_king': Spec(armor='bone_w', helm_ramp='bone_w', trim='gold', cloth='abyss_v', cape_cloth='abyss_v', cape_len=5,
                        helm='skull', crown=True, weapon='greataxe', blade='bone_w', haft='obsidian', style='melee2h', build='heavy', tattered=True,
                        pauldron='spiked', spike_ramp='bone', ribs='purple', skirt='tattered', skirt_cloth='abyss_v',
                        skirt_len=0.6, eyes='purple', glow='purple', smear='violet'),
    # floor 65: Count Valcarne: crimson court plate, a high-collared blood cape, bat wings, a duelling sabre
    'b_vampire_lord': Spec(armor='crimson', trim='gold', cloth='blood', cape_cloth='blood', cape_len=7, hood='cloth_dk',
                           helm='hood', face='pale', crown=True, weapon='sabre', blade='steel_lt', style='melee1h', mantle='crimson',
                           dwings='abyss_v', wing_bone='obsidian', wing_size=1.15, sleek=True, rim='red', tabard=True,
                           tab_cloth='cloth_dk', tab_len=12, emblem='cross', eyes='red', glow='red', smear='blood'),
    # floor 70: Nephariel: black-feathered wings, a broken thorn halo, ruined dark-gold plate and a black blade
    'b_fallen_angel': Spec(armor='obsidian', trim='gold', cloth='abyss_v', cape=False, helm='armet', helm_ramp='obsidian',
                           weapon='greatsword', blade='obsidian', style='melee2h', wings='obsidian', halo='abyss',
                           skirt='robe', skirt_cloth='abyss_v', skirt_len=0.8, pauldron='layered', sleek=True,
                           rim='purple', eyes='purple', glow='abyss', smear='abyss'),
}

# boss size on screen: (rig scale, cell); the rest use (1.5, 144)
BOSS_SIZE = {'b_broodmother': (1.85, 176), 'b_gargoyle': (1.65, 160), 'b_contract_fiend': (1.85, 176),
             'b_headless_knight': (1.6, 192), 'b_death_reaper': (1.75, 176), 'b_bone_king': (1.9, 176),
             'b_vampire_lord': (1.7, 176), 'b_fallen_angel': (1.8, 176)}
