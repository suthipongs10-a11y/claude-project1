"""Character specs for the P1 prototype roster (GDD appendix C)."""
from rig import Spec

KNIGHTS = {
    # id: (spec, display name)
    'k001': Spec(armor='steel', trim='gold', cloth='blue', helm='great', plume='blue',
                 weapon='sword', style='melee1h'),
    'k003': Spec(armor='steel', trim='gold', cloth='blue', helm='great', weapon='shortsword',
                 offhand='tower', style='shield', build='heavy', tabard=True),
    'k021': Spec(armor='leather', trim='steel', cloth='forest', helm='hood', weapon='bow',
                 style='bow', build='light', eyes=None),
    'k031': Spec(armor='steel_lt', trim='gold_lt', cloth='white', helm='winged', weapon='mace',
                 style='melee1h', tabard=True, plume=None, smear='gold'),
    'k062': Spec(armor='navy', trim='gold', cloth='purple', helm='mage', weapon='staff',
                 style='staff', build='light', eyes='cyan', glow='cyan'),
    'k042': Spec(armor='iron_dark', trim='blood', cloth='red', helm='horned', weapon='greatsword',
                 style='melee2h', build='heavy', tattered=True, eyes='red', glow='red', smear='blood'),
    # P2 additions
    'k004': Spec(armor='leather', trim='steel', cloth='red', helm='sallet', weapon='shortsword',
                 style='melee1h', build='light', plume='red'),
    'k019': Spec(armor='gold', trim='white', cloth='white', helm='winged', weapon='shortsword',
                 offhand='kite', style='shield', build='heavy', tabard=True, smear='gold'),
    'k022': Spec(armor='leather', trim='gold', cloth='blood', helm='sallet', weapon='bow',
                 style='bow', build='normal'),
    'k038': Spec(armor='steel_lt', trim='gold_lt', cloth='white', helm='winged', weapon='staff',
                 style='staff', build='light', glow='gold', eyes='gold'),
    'k064': Spec(armor='navy', trim='gold_lt', cloth='blood', helm='mage', weapon='staff',
                 style='staff', build='light', glow='purple', eyes='purple'),
    'k043': Spec(armor='iron_dark', trim='bone', cloth='purple', helm='skull_helm', weapon='greatsword',
                 style='melee2h', build='heavy', tattered=True, eyes='purple', glow='purple', smear='purple'),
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
