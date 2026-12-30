#!/usr/bin/env python3
"""Puts pieces of music into the game: assets/music/<place>.mp3, all equally loud, and the list of them in src/tracks.js.

  python3 tools/bake_music.py town.mp3 forest.wav ...     (the name says for which place; the places are the keys of TRACKS in src/music.js)
  python3 tools/bake_music.py                             (only writes the list anew, after a file was taken away)
Needs ffmpeg.
"""
import json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(HERE, 'assets', 'music'); os.makedirs(OUT, exist_ok=True)
PLACES = re.findall(r"(\w+): \['", open(os.path.join(HERE, 'src', 'music.js'), encoding='utf8').read().split('const TRACKS')[1].split('};')[0])
CUT = 'silenceremove=start_periods=1:start_threshold=-55dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse'  # no silence before, and no long dying away after: a piece goes round and round
for f in sys.argv[1:]:
    k = os.path.splitext(os.path.basename(f))[0].lower()
    if k not in PLACES: raise SystemExit(f'{f}: there is no place "{k}". Places: {" ".join(PLACES)}')
    q = subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-i', f, '-af', f'{CUT},loudnorm=I=-17:TP=-1.5:LRA=25:print_format=json', '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr; m = json.loads(q[q.rindex('{'):q.rindex('}') + 1])
    norm = f"loudnorm=I=-17:TP=-1.5:LRA=25:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}"
    subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-y', '-i', f, '-af', f'{CUT},{norm}', '-ac', '2', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '128k', '-map', '0:a:0', '-map_metadata', '-1', os.path.join(OUT, k + '.mp3')], check=True); print(k, f"{os.path.getsize(os.path.join(OUT, k + '.mp3')) / 1e6:.2f} MB")
have = [k for k in PLACES if os.path.exists(os.path.join(OUT, k + '.mp3'))]
with open(os.path.join(HERE, 'src', 'tracks.js'), 'w', encoding='utf8') as o: o.write('// Written by tools/bake_music.py: the pieces of music that lie in assets/music, by the name of their place (music.js).\nexport const HAVE = [%s];\n' % ', '.join(f"'{k}'" for k in have))
print('there:', ' '.join(have) or 'none'); print('missing:', ' '.join(k for k in PLACES if k not in have) or 'none')
