"""Character specs for the P1 prototype roster (GDD appendix C)."""
from rig import Spec

KNIGHTS = {
    # Each knight follows its Aura Knights card (game/public/assets/cards/<ID>.webp):
    # silhouette first (helm, plume / hood, cape, pauldrons, wings), then palette, then weapon.
    # K001 Aldric: open kettle helm with a red plume, red cape and collar, red tassets, longsword.
    'k001': Spec(armor='steel_w', trim='gold', cloth='red', helm='kettle', face='skin', plume='red',
                 plume_shape='curl', weapon='sword', style='melee1h', mantle='red', tabard=True,
                 tab_len=7, tab_trim=True, smear='gold', glow='gold'),
    # K003 Mirelle: flat great helm, pale plate, navy tabard, tall blue tower shield with a gold sun.
    'k003': Spec(armor='pale', trim='gold', cloth='navy_cl', helm='bucket', weapon='sword',
                 offhand='tower', style='shield', build='heavy', tabard=True, tab_len=12, tab_trim=True,
                 emblem='sun', cape=False, pauldron='layered', glow='gold'),
    # K021 Talren: rust hood over a face, olive leathers, tattered rust cloak, quiver, recurve bow.
    'k021': Spec(armor='olive', trim='gold', cloth='rust_cl', hood='rust_dk', helm='hood', face='skin',
                 weapon='bow', style='bow', build='light', tattered=True, tabard=True, tab_cloth='olive',
                 tab_len=9, tab_trim=True, emblem='cross', quiver=True, glow='gold'),
    # K031 Aurel: rounded great helm, heavy layered pauldrons, white-gold sun tabard, blue cape, warhammer.
    'k031': Spec(armor='steel_w', trim='gold_lt', cloth='blue', helm='armet', grill=True, weapon='warhammer',
                 style='melee1h', build='heavy', tabard=True, tab_cloth='white_w', tab_len=13, tab_trim=True,
                 emblem='sun', pauldron='layered', paul=5.5, cape_len=2, smear='gold', glow='gold'),
    # K062 Sigrune: blocky bronze rune plate, stepped helm, rune mace, carved stone tablet (ranged caster).
    'k062': Spec(armor='bronze', trim='gold_lt', cloth='ochre', helm='block', eyes='gold',
                 weapon='runemace', offhand='tablet', style='shield', caster=True, build='heavy',
                 tabard=True, tab_cloth='stone', tab_len=12, tab_trim=True, emblem='rune', tattered=True,
                 pauldron='block', paul=5, smear='gold', glow='gold'),
    # K042 Noxen: crimson spiked plate, finned helm, layered tattered skirt, short blade, blood sigil.
    'k042': Spec(armor='crimson', trim='gold', cloth='blood', helm='crest', crest='fins', crest_ramp='crimson',
                 weapon='darkblade', offhand='sigil', style='melee1h', cape=False, skirt='tattered',
                 skirt_cloth='crimson', skirt_len=0.62, tabard=True, tab_len=12, tab_trim=True, emblem='cross',
                 pauldron='spiked', spike_ramp='crimson', glow='red', smear='blood'),
    # P2 additions
    # K004 Vesper: dark violet-steel armet, purple scarf, tattered hip cloth, two curved sabres.
    'k004': Spec(armor='gunmetal', trim='steel', cloth='violet_br', helm='armet', plume='cloth_dk',
                 weapon='sabre', offweapon='sabre', style='melee1h', build='light', cape=False,
                 mantle='violet_br', scarf=True, skirt='tattered', skirt_cloth='violet', skirt_len=0.45,
                 smear='violet', glow='purple'),
    # K019 Elara: cream hooded robes, teal-dark panel, key-topped staff, raised palm (aegis dome).
    'k019': Spec(armor='cream', trim='gold', under='steel_w', cloth='cream', hood='cream', helm='hood',
                 face='skin', weapon='keystaff', style='staff', offhand='ward', build='light',
                 skirt='robe', skirt_cloth='cream', skirt_len=1.0, tabard=True, tab_cloth='teal_dk',
                 tab_len=14, tab_trim=True, emblem='cross', mantle='cream', paul=0, glow='teal', smear='teal'),
    # K022 Dagmar: barred armet, rust mantle and tabard with a cross, tattered cloak, crossbow, quiver.
    'k022': Spec(armor='steel_w', trim='gold', cloth='rust_cl', helm='armet', grill=True, weapon='crossbow',
                 style='bow', build='normal', mantle='rust_cl', tabard=True, tab_len=11, tab_trim=True,
                 emblem='cross', tattered=True, quiver=True, glow='orange'),
    # K038 Neriel: rose-gold plate, white feather plume, feathered wings, cream skirt, lantern crook.
    'k038': Spec(armor='rose', trim='gold_lt', cloth='cream', helm='armet', helm_ramp='gold', grill=True,
                 plume='feather', plume_shape='up',
                 weapon='crook', style='staff', build='light', wings='feather', cape=False, skirt='tattered',
                 skirt_cloth='cream', skirt_len=0.72, tabard=True, tab_cloth='rose', tab_len=12, tab_trim=True,
                 emblem='cross', glow='gold'),
    # K064 Arveia: spiky violet robes with gold hems, horned helm, crescent-moon staff, violet star.
    'k064': Spec(armor='violet', trim='gold_lt', cloth='violet', cape_cloth='purple', helm='crest', crest='horns',
                 crest_ramp='violet', weapon='crescent', style='staff', build='light', skirt='jag',
                 skirt_cloth='violet', skirt_len=0.95, tabard=True, tab_cloth='purple', tab_len=14,
                 tab_trim=True, emblem='rune', pauldron='spiked', spike_ramp='violet', tattered=True,
                 glow='purple', smear='violet'),
    # K043 Vorren: dark spiked plate, ridged helm with teal eyes, tattered skirt, steel greatsword, ghost wisps.
    'k043': Spec(armor='dark_plate', trim='steel_w', cloth='cloth_dk', helm='crest', crest='ridge',
                 crest_ramp='dark_plate', eyes='teal', weapon='greatsword', blade='steel_w', style='melee2h',
                 build='heavy', cape=False, skirt='tattered', skirt_cloth='cloth_dk', skirt_len=0.7,
                 tabard=True, tab_len=12, tab_trim=True, emblem='cross', pauldron='spiked',
                 spike_ramp='dark_plate', paul=5.5, wisps='teal', glow='teal', smear='teal'),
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
}

BOSSES = {
    'b_thorn_knight': Spec(armor='bronze_gr', trim='thorn', cloth='blood', helm='thorn', weapon='thornblade',
                           style='melee2h', build='heavy', tattered=True, eyes='red', glow='red', spikes=True, smear='green'),
    'b_briar_warden': Spec(armor='moss', trim='thorn', cloth='forest', helm='horned', weapon='thornblade',
                           style='melee2h', build='heavy', tattered=True, eyes='green', glow='green', spikes=True, smear='green'),
}
