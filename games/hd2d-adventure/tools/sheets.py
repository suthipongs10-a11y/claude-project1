"""A sheet that carries the list of its own cuts: a piece of the PNG named 'cuTs' holds the same JSON that pack_sprites.py writes beside other
sheets, pressed with zlib. Picture and cuts are one file, so they are never of different age, and the game asks for half as many files.
Any program shows such a PNG; one that saves it again drops the piece. src/sheet.js reads it. By hand: sheets.py <file.png> prints the list."""
import json, struct, sys, zlib
NAME = b'cuTs'
def pieces(b):
    p = 8
    while p < len(b): n = struct.unpack('>I', b[p:p + 4])[0]; yield b[p + 4:p + 8], b[p:p + 12 + n]; p += 12 + n
def put(f, meta):
    b = open(f, 'rb').read(); d = zlib.compress(json.dumps(meta, separators=(',', ':')).encode(), 9); own = struct.pack('>I', len(d)) + NAME + d + struct.pack('>I', zlib.crc32(NAME + d))
    open(f, 'wb').write(b[:8] + b''.join((own if t == b'IEND' else b'') + q for t, q in pieces(b) if t != NAME))
def get(f): return next((json.loads(zlib.decompress(q[8:-4])) for t, q in pieces(open(f, 'rb').read()) if t == NAME), None)
if __name__ == '__main__': json.dump(get(sys.argv[1]), sys.stdout, separators=(',', ':'))
