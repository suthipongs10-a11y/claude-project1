// Everything that glows: slash arcs, flying crescents, lances, lightning, sparks, the scorched, frozen or
// charged ground, and the real lights they throw on it. Flames and ice crystals come from matter.js.
// Three draw calls for the lot.
import * as THREE from 'three';
import { material, ADD_BLEND, U } from './shading.js';
import { clamp, lerp, TAU } from './util.js';
import { AURA } from './kinds.js';
import { T, Matter, ROWS, rampTexture, shock, furrow, erupt } from './matter.js';
export { T }; export { AURA }; export { cross, rock, stuck, bird, wings, crumb, sprout, coin, sledge, cart, orb, heart, twinkle } from './matter.js';

const quiet = new Map(), STEEL = [0.62, 0.70, 0.80];
/** the same aura with most of its colour taken out: a normal attack, where the steel shows more than the element */
export const plain = au => { let q = quiet.get(au); if (!q) quiet.set(au, q = { ...au, c: au.c.map((v, i) => v * 0.60 + STEEL[i] * 0.42), hot: au.hot.map((v, i) => v * 0.62 + STEEL[i] * 0.80) }); return q; };
/** Blades are sharp lines of light; whatever touches the ground is the element itself (matter.js).
 *  s = size and a = strength per shape (missing = `size` / `str`), sparks = share that is shown, light = what is thrown on the scene. */
const LOOK = { size: 0.72, str: 0.9, sparks: 0.45, spark: 0.8, light: 0.28,
  s: { [T.SLASH]: 0.86, [T.STAR]: 0.62, [T.SWORD]: 0.55, [T.RING]: 0.72, [T.CIRCLE]: 0.58, [T.CRACK]: 0.6, [T.WARN]: 1, [T.ORB]: 0.9, [T.ARROW]: 1, [T.RUNE]: 1, [T.CUT]: 1, [T.BUBBLE]: 1 }, a: { [T.SLASH]: 2.1, [T.STAR]: 0.8, [T.SWIRL]: 0.35, [T.WARN]: 1.2, [T.RING]: 1, [T.CIRCLE]: 1, [T.CRACK]: 1, [T.ARROW]: 1.5, [T.RUNE]: 0.9, [T.CUT]: 1.9, [T.BUBBLE]: 0.8 } };

/** the player's choice how much there is to be seen of skills and blows (power.js): 1 = soft, 2 = off. a = strength per shape (missing = `rest`), sparks = share of them, light = of what is thrown on the scene, bits = strength of the elements,
 *  thing = of whatever flies or stands there by itself (matter.js). What still has to be seen stays with "off", too, only faint: where a shot is, whom a shield covers, which ground heals */
const DIM = [null, { rest: 0.4, sparks: 0.35, light: 0.35, bits: 0.45, thing: 0.75, a: { [T.ARROW]: 0.8, [T.ORB]: 0.75, [T.WAVE]: 0.55, [T.BUBBLE]: 0.6 } }, { rest: 0, sparks: 0, light: 0, bits: 0, thing: 0.5, a: { [T.ARROW]: 0.65, [T.ORB]: 0.55, [T.WAVE]: 0.35, [T.BUBBLE]: 0.3, [T.CIRCLE]: 0.2, [T.RUNE]: 0.2, [T.SWORD]: 0.25, [T.LANCE]: 0.35 } }];

const SV = /* glsl */`
attribute vec3 iR, iU, iP; attribute vec4 iC, iD, iQ; varying vec2 vQ; varying vec4 vC, vD, vK; varying vec3 vW; varying float vDepth; varying vec2 vL;
void main() {
  vL = 32. * vec2(length(iR), length(iU)); vQ = position.xy; vC = iC; vD = iD; vK = iQ; vW = iP + iR * position.x + iU * position.y; vec4 mv = viewMatrix * vec4(vW, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv;
  vec4 b = projectionMatrix * vec4(mv.xyz + vec3(0., 0., iD.w), 1.); gl_Position.z = b.z / b.w * gl_Position.w;   // drawn slightly in front of the ground it lies on
}`;
const SF = /* glsl */`
varying vec2 vQ, vL; varying vec4 vC, vD, vK; varying vec3 vW; uniform sampler2D uRamp;
vec3 ramp(float row, float tone) { return texture2D(uRamp, vec2((clamp(floor(tone + .5), 0., 5.) + .5) / 6., (row + .5) / ${ROWS.toFixed(1)})).rgb; }
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float line(float d, float w) { return smoothstep(w, w * .35, abs(d)); }
float seg(vec2 p, vec2 a, vec2 b, float w) { vec2 e = b - a, q = p - a; return smoothstep(w, w * .35, length(q - e * sat(dot(q, e) / dot(e, e)))); }
/** a band of the element at radius r, u = 0 at the front and 1 at the tail; gives a tone, or -1 for nothing */
float band(float el, float a, float r, float u, float t, float sd, float px, float thick) {
  if (el < .5) { float n = texture2D(uNoise, vec2(a * .34 + sd, r * .8 - uTime * 1.3)).g, m = texture2D(uNoise, vec2(a * .9 + sd, r * 1.6 - uTime * 2.1)).b, e = .80 + .20 * n, th = thick * smoothstep(0., .12, u) * pow(1. - u, .6), x = (r - e + th) / max(th, .01);
    if (x < 0. || r > e || n + m * .5 < u * .55 + t * .85 - .02) return -1.; return floor(x * 2.6 + (1. - u) * 2.6 + (m - .5) * 2. - t * 2.4 + .6); }
  if (el < 1.5) { float q = a * 4.2 + sd * 9., id = floor(q), f = abs(fract(q) - .5) * 2., w = h1(id + 3.), e = .82 + w * .10 + (1. - f) * .08, th = thick * (.55 + .5 * h1(id + 7.)) * smoothstep(0., .08, u) * pow(1. - u, .45); if (r > e || r < e - th || h1(id + 9.) < (t - .42) * 1.9) return -1.;
    return r > e - 1.6 / px ? 5. : fract(q) < .5 ? 3. + step(.6, w) : 2. - step(.75, w); }
  if (el > 4.5) { float n = texture2D(uNoise, vec2(a * .30 + sd, r * .7 - uTime * .7)).g, m = texture2D(uNoise, vec2(a * .8 + sd, r * 1.4 - uTime * 1.1)).b, e = .78 + .22 * n, th = thick * 1.3 * smoothstep(0., .12, u) * pow(1. - u, .5), x = (r - e + th) / max(th, .01); if (x < 0. || r > e || m < u * .5 + t * .7 - .1) return -1.; return r > e - 1.3 / px ? 4. : floor(x * 1.7 + (m - .5) * 1.5 + .3); }
  if (el > 3.5) { if (r > .885 && r < .97 && fract(a * 5.7296 + sd) < .16 && u + t < 1.1) return 4.; float d = abs(r - .86) * px; return u > .95 || t > .85 ? -1. : d < 1. ? 5. : d < 2. ? 4. : abs(r - .74) * px < .8 ? 3. : -1.; }
  if (el > 2.5) { for (int i = 0; i < 4; i++) { float q = float(i), e = .95 - q * .085 + (texture2D(uNoise, vec2(a * .16 + sd + q * .3, uTime * .3)).b - .5) * .10; if (abs(r - e) * px < .9 && fract(a * .159 * (2. + mod(q, 2.)) + q * .37 + sd - uTime * 1.6) < .62 - t * .5) return 5. - q; } return -1.; }
  float f = floor(uTime * 22.) + sd * 9., k = -1.; for (int i = 0; i < 2; i++) { float g = f + float(i) * 3.7, o = (texture2D(uNoise, vec2(a * .42 + g * .137, g * .31)).b - .5) * .34 + (texture2D(uNoise, vec2(a * 1.5 + g * .37, g * .17)).a - .5) * .20, d = abs(r - .85 - o) * px; if (i == 1) d += .8; k = max(k, d < 1. ? 5. : d < 1.9 ? 4. : d < 2.9 ? 2. : -1.); }
  return u > .9 - t * .5 || t > .8 ? -1. : k;
}
/** what a strike does to the ground: hard tones on the characters' own pixel grid */
vec4 soil(float ty, float row, float t, float sd, float R, vec2 p, float r, float a) {
  float el = row > .5 && row < 2.5 ? row : row > 7.5 ? row - 5. : 0., k = -1., al = 1.;
  if (ty < 1.5) { bool gold = row > 3.5 && row < 4.5; k = band(el, a, r, .12 + t * .55, t, sd, R, gold ? .07 : .16); al = gold ? .75 : .9; } // shock ring
  else { // scorched, frozen or charged
    float in0 = 1. - pow(1. - sat(t * (ty < 2.5 ? 7. : 14.)), 3.), out0 = smoothstep(1., .7, t), n = texture2D(uNoise, p * .45 + sd).g, e = in0 * (el > 3.5 && el < 4.5 ? .97 : .78 + .22 * n); if (r > e) discard; float rim = step(e - 2. / R, r); al = 0.;
    if (el < .5) { float c = abs(texture2D(uNoise, p * .30 + sd).b - texture2D(uNoise, p * .30 + sd + .37).b), g = smoothstep(.055, .02, c) * (1.1 - r * .7) * (.75 + .25 * sin(uTime * 7. + r * 9.)); k = g > .25 ? 1. + g * 3.4 : 0.; al = g > .25 ? .95 : .38 * (1. - r * r); if (rim > .5) { k = 2.; al = .55; } }
    else if (el < 1.5) { vec4 q = texture2D(uNoise, p * .16 + sd), g = texture2D(uNoise, p * .16 + sd + .37); float c = min(abs(q.b - g.b), abs(q.a - g.a) * 1.3); k = 2. + step(.5, q.r) + step(.62, n); al = .26 + .10 * step(.5, q.g); if (c < .012) { k = 5.; al = .62; } else if (c < .03) { k = 4.; al = .45; } if (rim > .5) { k = 4.; al = .6; } }
    else if (el > 4.5) { vec2 w = vec2(a * .16 + r * .5 - uTime * .12, r * .6 + uTime * .1) + sd; float g = abs(texture2D(uNoise, w).b - texture2D(uNoise, w + .37).b); k = n > .55 ? 1. : 0.; al = .58 * (1. - r * r * .4); if (g < .030) { k = g < .010 ? 3. : 2.; al = .72; } if (rim > .5) { k = 2.; al = .8; } }
    else if (el > 3.5) { al = .07; k = 3.; vec2 v = abs(p); float s = min(abs(v.x + v.y - .74), abs(max(v.x, v.y) - .53)) * R; if (s < .8 && r < .80) { k = 4.; al = .55; } if (abs(r - .80) * R < .8 || abs(r - .34) * R < .8) { k = 5.; al = .75; } if (rim > .5) { k = 5.; al = .85; } if (r > .82 && r < .92 && fract(a * 3.8197 - uTime * .15) < .22) { k = 4.; al = .7; } }
    else if (el > 2.5) { al = .12 * (1. - r * r); k = 3.; for (int i = 0; i < 2; i++) { float q = float(i), s = abs(fract(a * .4775 + log(r + .12) * (.9 + q * .5) - uTime * (.5 + q * .3) + q * .4) - .5) * r * R * 2.1; if (s < 1. && texture2D(uNoise, p * .5 + sd + q * .3).r > .42) { k = 5. - q; al = .8; } } }
    else { float f = floor(uTime * 14.) + sd * 9.; for (int i = 0; i < 5; i++) { float g = f + float(i) * 5.3, b = h1(g) * 6.2832, o = (texture2D(uNoise, vec2(r * .5 + g * .13, g * .29)).b - .5) * 1.3, d = abs(sin(a - b - o)) * r * R; if (cos(a - b - o) > 0. && d < 1.6) { k = d < .8 ? 5. : 3.; al = .95; } } if (al < .1) { k = 1.; al = .30 * (1. - r * r); } }
    al *= out0 * (ty < 2.5 ? 1. : .85); }
  if (k < 0.) discard; return vec4(ramp(row, k) * al, al);
}
void main() {
  float ty = floor(vK.x + .5), t = vK.y, sd = vK.z, R = vK.w; float row = floor(ty / 16.); ty -= row * 16.; bool low = ty > .5 && ty < 3.5; vec2 g = low ? vL : vec2(R), p = (floor(vQ * g) + .5) / g; float r = length(p), a = atan(p.x, p.y), k = 0., hot = 0.;
  if (low) { vec4 c = soil(ty, row, t, sd, vL.x, p, r, a) * min(vC.a, 1.); if (c.a < .02) discard; gl_FragColor = c; return; }
  if (ty < .5) { // slash: the head runs ahead, the tail burns away
    float span = 1.95, head = mix(-span, span * 1.15, 1. - pow(1. - sat(t * 2.1), 2.4)), tail = mix(2.6, 1.5, t), u = (head - a) / tail; if (u < 0. || u > 1. || a < -span) discard;
    float th = ${(0.26 * 0.60).toFixed(3)} * smoothstep(0., .30, u) * pow(1. - u, .75) + .025, band = smoothstep(1. - th, 1. - th * .35, r) * smoothstep(1., .975, r); float n = texture2D(uNoise, vec2(a * .16 + sd, r * .85)).g * .6 + texture2D(uNoise, vec2(a * .05 + sd, r * 2.2)).b * .4;
    float burn = smoothstep(.0, .25, n + .55 - u * .5 - t * .95); k = band * burn * (1. - u * .55) * (1. - t * t); hot = step(r, 1.) * smoothstep(.84, .97, r) * (1. - u) * (1. - u) * burn * (1. - t) * .8 + smoothstep(.16, 0., u) * band * (1. - t) * .6;
  } else if (ty < 4.5) { // danger zone that fills up
    // laid over the ground instead of added to it, so it reads on sand and snow as well as on grass
    float rim = line(r - .97, .03), al = max(rim * .9, step(r, .97) * (.14 + .22 * step(r, t)) + line(r - t * .97, .03) * .6) * min(1., vC.a * 1.3) * smoothstep(0., .06, t); if (al < .02) discard; gl_FragColor = vec4(mix(vec3(.95, .035, .06), vec3(1.75, .17, .17), rim) * al * mix(1., .55, uNight), al * .85); return;
  } else if (ty < 5.5) { // flying crescent, p.y points forward
    float o = length(p) - .96, i = length(p + vec2(0., .46)) - 1.02, m = smoothstep(0., -.05, o) * smoothstep(-.02, .10, i); float n = texture2D(uNoise, vec2(p.x * .5 + sd, p.y * .25 + uTime * 1.6)).g; k = m * (.55 + .8 * n); hot = m * smoothstep(-.17, -.02, o) * 1.1; float w = smoothstep(.95, .2, abs(p.x)) * smoothstep(-1., .4, p.y) * step(i, .02); k += w * smoothstep(.52, .75, n) * .55; k *= smoothstep(0., .08, t) * smoothstep(1., .75, t); hot *= smoothstep(1., .75, t);
  } else if (ty < 6.5) { // shield: a thin skin with a honeycomb in it
    vec2 q = p * 5.5 / max(.35, sqrt(1.02 - r * r * .9)); q.y += uTime * .4; vec2 h = abs(fract(vec2(q.x, q.y + step(1., mod(q.x, 2.)) * .5)) - .5); float e = smoothstep(.40, .49, max(h.x, h.y)), rim = smoothstep(.80, .97, r) * smoothstep(1., .985, r), blink0 = exp(-t * 14.); k = rim * .9 + e * step(r, .97) * (.05 + r * r * .22 + blink0); hot = rim * (.28 + blink0) + smoothstep(.12, .0, abs(p.x + p.y * .6 - 1.6 + fract(uTime * .35) * 3.2)) * step(r, .96) * .22; k *= smoothstep(1., .94, t); hot *= smoothstep(1., .94, t);
  } else if (ty < 7.5) { // lance: point down, streaks above
    float y = p.y, x = abs(p.x), w = y < -.55 ? max(.001, (y + 1.) / .45 * .30) : mix(.30, .10, (y + .55) / 1.55), m = smoothstep(w, w * .55, x); float g = seg(vec2(x, y), vec2(0., -.16), vec2(.62, -.02), .07); k = max(m, g) * smoothstep(1., -.1, y) + smoothstep(.9, 0., x) * .22 * smoothstep(1., -.3, y); hot = smoothstep(w * .5, 0., x) * smoothstep(.7, -.4, y); k *= 1. - t * t; hot *= 1. - t;
  } else if (ty < 8.5) { // lightning
    float y = p.y * .5 + .5, f = floor(uTime * 26.) + sd * 9., o = (texture2D(uNoise, vec2(y * .85 + f * .137, f * .31)).b - .5) * 1.5 * smoothstep(0., .18, y) + (texture2D(uNoise, vec2(y * 3.1 + f * .37, f * .17)).a - .5) * .5 * smoothstep(0., .1, y), d = abs(p.x - o), e = abs(p.x - o * -.7 - (y - .5) * .5); k = smoothstep(.30, .02, d) * .75 + smoothstep(.10, .02, e) * .5 * step(.35, y) * step(y, .85); hot = smoothstep(.085, .0, d) * 1.6; k *= pow(1. - t, .6); hot *= 1. - t;
  } else if (ty < 9.5) { // orb
    k = pow(sat(1. - r), 2.2) * 1.1 + smoothstep(.42, .30, r) * .8; hot = smoothstep(.34, .12, r) * 1.1; float q = abs(sin(a * 2. + uTime * 3. + sd)); k += pow(q, 14.) * sat(1. - r) * .5; k *= 1. - t * t;
  } else if (ty < 10.5) { // hit star
    float s = sin(sd * 40.), c = cos(sd * 40.); vec2 q = mat2(c, s, -s, c) * p; float g = max(smoothstep(.13 * (1. - abs(q.x)), 0., abs(q.y)) * step(abs(q.x), 1.), smoothstep(.09 * (1. - abs(q.y) * 1.4), 0., abs(q.x)) * step(abs(q.y), .72)); k = g + exp(-r * r * 11.) * .6; hot = smoothstep(.5, 1., g) * .7 + exp(-r * r * 40.); float f = 1. - t; k *= f * f; hot *= f * f;
  } else if (ty < 11.5) { // colossal sword, point down
    float x = abs(p.x), y = p.y, blade = y < -.80 ? (y + 1.) / .2 * .36 : .36, m = step(x, blade) * step(-1., y) * step(y, .38), g = step(x, .92 - (y - .38) * 1.5) * step(.38, y) * step(y, .47), h = step(x, .10) * step(.47, y) * step(y, .82), o = step(length(vec2(x, (y - .89) * 3.4)), .24); float edge = smoothstep(blade * .55, blade, x) * m, rune = step(.45, h1(floor(y * 26.) + floor(x * 14.) * 7.)) * step(x, .13) * m;
    k = m * .55 + edge * .9 + (g + h + o) * 1.1 + rune * .9; hot = edge * .8 + rune * .5 + g * .5; float n = texture2D(uNoise, vec2(p.x * .3 + sd, y * .4 + uTime)).g, gone = smoothstep(.62, 1., t); if (n < gone * 1.05) discard; k *= 1. - gone * .6;
  } else if (ty > 14.5) { // a cut: runs from one end to the other and is gone
    float y = p.y, w = pow(max(0., 1. - y * y), .8), head = mix(-1.1, 1.05, 1. - pow(1. - sat(t * 3.2), 2.)), tail = mix(-1.2, 1.1, sat(t * 2.2 - .9)), d = abs(p.x) / max(w, .01); if (y > head || y < tail) discard; k = smoothstep(1., .35, d) * (1. - t * .5); hot = smoothstep(.55, .1, d) * 1.2 * (1. - t * t);
  } else if (ty > 13.5) { // magic circle, thin lines on the pixel grid
    float s = uTime * .5 + sd * 6., c0 = cos(s), s0 = sin(s), px = 1.05 / R, l = 0.; vec2 q = mat2(c0, s0, -s0, c0) * p; for (int i = 0; i < 6; i++) { float b = float(i) * 1.0472; l = max(l, step(abs(dot(q, vec2(cos(b), sin(b))) - .43), px * .8) * step(r, .86)); } float ring0 = max(step(abs(r - .97), px * .8), max(step(abs(r - .86), px * .7), step(abs(r - .26), px * .7))), b = atan(q.x, q.y) * (R > 80. ? 12.732 : 6.366), gl = step(.32, h1(floor(b) + 3.)) * step(abs(fract(b) - .5), .30) * step(abs(r - .915), .028);
    float in0 = sat(t * 9.), out0 = smoothstep(1., .72, t); k = (ring0 * 1.2 + l * .8 + gl * .9) * step(r, .2 + in0) * out0; hot = (ring0 * .55 + l * .30 + gl * .25) * step(r, .2 + in0) * out0 + smoothstep(.35, 0., t) * step(r, .97) * .05;
  } else if (ty > 12.5) { // arrow: a line of light with a head and a tail
    float y = p.y, x = abs(p.x), m = max(max(step(x, .22) * step(-1., y) * step(y, .70), step(x, (1. - y) * 2.2) * step(.55, y)), step(x, .80 - (y + .95) * 1.0) * step(y, -.62) * step(.25, fract((y - x * .12) * 9.))); k = m * (.8 + .4 * step(.3, y)); hot = m * smoothstep(-.9, .7, y) * step(x, .5) * 1.15;
  } else { // swirl gathering inwards
    float s = a + log(r + .04) * 2.6 + uTime * 9.; k = pow(.5 + .5 * sin(s * 3.), 5.) * smoothstep(1., .6, r) * smoothstep(.05, .35, r) * sin(3.14159 * t); hot = k * .5 * smoothstep(.6, .1, r); }
  k *= vC.a; hot *= vC.a; if (k + hot < .012) discard;
  k *= .42; hot *= 1.15; float hold = sat(k * .9 + hot) * .55; gl_FragColor = vec4(vC.rgb * k * .52 + vD.rgb * hot * .60, hold * mix(1., .6, uNight));
}`;
const PV = /* glsl */`
attribute vec4 aA, aB; attribute vec4 aV; varying vec3 vC; varying vec2 vQ; varying vec3 vW; varying float vDepth;
void main() { vC = aB.rgb; vQ = position.xy; vW = aA.xyz; vec4 mv = viewMatrix * vec4(vW, 1.); vec2 d = (viewMatrix * vec4(aV.xyz, 0.)).xy; float l = length(d); vec2 u = l > .02 ? d / l : vec2(0., 1.); vec2 p = position.xy * aA.w; mv.xy += u * p.y * (1. + min(l * aV.w, 9.)) + vec2(u.y, -u.x) * p.x; vDepth = -mv.z; mv.z += .22; gl_Position = projectionMatrix * mv; }`;
const PF = /* glsl */`varying vec3 vC; varying vec2 vQ; varying vec3 vW; void main() { vec2 q = abs(floor(vQ * 4.) + .5) / 4.; float r = max(q.x + q.y * .55, q.y); if (r > 1.05) discard; gl_FragColor = vec4(vC * (r < .5 ? 1.5 : .6), r < .5 ? .8 : .5); }`;

const X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(), R = Math.random;
const instanced = (n, names) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.setAttribute('position', q.attributes.position); g.setIndex(q.index); const a = {}; for (const [k, s] of Object.entries(names)) { a[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a[k]); } g.instanceCount = 0; return [g, a]; };

export class Vfx {
  constructor(scene, tex, { sparks = 1300, shapes = 180, bits = 640 } = {}) {
    const ramp = rampTexture(); this.matter = new Matter(scene, tex, ramp, bits); this.basis = [[1, 0, 0], [0, 1, 0]];
    [this.sg, this.sa] = instanced(shapes, { iR: 3, iU: 3, iP: 3, iC: 4, iD: 4, iQ: 4 }); [this.pg, this.pa] = instanced(sparks, { aA: 4, aB: 4, aV: 4 }); this.maxS = shapes; this.maxP = sparks;
   
    const m = new THREE.Mesh(this.sg, material({ vert: SV, frag: SF, uniforms: { uRamp: { value: ramp } }, side: THREE.DoubleSide, ...ADD_BLEND })), p = new THREE.Mesh(this.pg, material({ vert: PV, frag: PF, side: THREE.DoubleSide, ...ADD_BLEND })); m.frustumCulled = p.frustumCulled = false; m.renderOrder = 9; p.renderOrder = 10; scene.add(m, p);
    this.shapes = []; this.lights = []; this.P = new Float32Array(sparks * 14); this.pn = 0; this.head = 0; this.later = []; this.flash = 0; this.flashCol = [1, 1, 1]; this.gain = 1; this.ctx = null; this.who = null; this.mode = 0; this.others = false; this.me = null; this.matter.V = this; }
  // ---- how much of it the player wants to see
  /** whose effect comes into being just now: of him whose skill it is, or of him who is being moved. Nobody = a foe, the land, a window: they are always whole */
  get owner() { return this.ctx?.f || this.who; }
  /** what is taken from the effects of f, or null. others = only from those of everybody else; what somebody has called up is his */
  dim(f = this.owner) { return !this.mode || !f || this.others && (f.master || f) === this.me ? null : DIM[this.mode]; }
  /** the whole screen lights up: only the player's own great blows do that */
  get glare() { return this.flash * (this.dim(this.me)?.light ?? 1); }
  // ---- primitives
  /** o: type, x,y,z, w,h (half sizes), face 'cam' | 'up' (stands, turns to camera) | 'flat' | [right, up], aura or c + c2, life, grow, a (strength), follow */
  shape(o) { if (this.shapes.length >= this.maxS) this.shapes.shift(); const au = o.aura || AURA.gold, s = { t: 0, life: 0.4, w: 1, h: 0, face: 'cam', c: au.c, c2: au.hot, a: 1, grow: 0, seed: R(), bias: 0.35, spin: 0, ...o }; s.h ||= s.w; const k = LOOK.s[s.type] ?? LOOK.size; s.a *= this.gain * (LOOK.a[s.type] ?? LOOK.str); s.au = au; s.off = s.face === 'up' ? -s.h * (1 - k) : 0; s.w *= k; if (s.face !== 'axis') s.h *= k; if (s.to) s.to *= k; s.w0 = s.w; s.h0 = s.h; s.who = this.owner; const D = s.type === T.WARN || au === AURA.foe ? null : this.dim(); s.k = D ? D.a[s.type] ?? D.rest : 1; if (s.type === T.RING) shock(this, s); else if (s.type === T.WAVE) furrow(this, s); this.shapes.push(s); return s; }
  light(x, y, z, r, c, k = 1, life = 0.3, follow) { const l = { x, y, z, r, c, k: life > 1e6 ? k : k * this.gain * LOOK.light * (this.dim()?.light ?? 1), life, t: 0, follow }; this.lights.push(l); return l; }
  spark(x, y, z, vx, vy, vz, c, size = 0.05, life = 0.5, { g = 0, drag = 2.5, k = 1 } = {}) { if (R() > LOOK.sparks * (this.mode ? this.dim()?.sparks ?? 1 : 1)) return; size *= LOOK.spark; const i = this.head * 14, P = this.P; this.head = (this.head + 1) % this.maxP; this.pn = Math.min(this.maxP, this.pn + 1); P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = vx; P[i + 4] = vy; P[i + 5] = vz; P[i + 6] = c[0] * k; P[i + 7] = c[1] * k; P[i + 8] = c[2] * k; P[i + 9] = size; P[i + 10] = P[i + 11] = life; P[i + 12] = g; P[i + 13] = drag; }
  /** ctx = whose skill it belongs to and how strong it is: whatever a skill sets off later still knows it */
  after(s, fn) { const g = this.gain, c = this.ctx, w = this.who; this.later.push([s, () => { this.gain = g; this.ctx = c; this.who = w; fn(); this.gain = 1; this.ctx = this.who = null; }]); }
  // ---- phrases
  burst(x, y, z, au, n = 14, v = 6, o = {}) { for (let i = 0; i < n; i++) { const a = R() * TAU, b = (R() - 0.3) * 1.5, s = v * (0.35 + R() * 0.8), h = Math.cos(b) * s; this.spark(x, y, z, Math.cos(a) * h, Math.sin(b) * s + 1.2, Math.sin(a) * h, R() < 0.3 ? au.hot : au.c, 0.035 + R() * 0.035, 0.25 + R() * 0.4, { g: 9, drag: 2.2, ...o }); } }
  motes(x, y, z, r, au, n = 6, up = 2.2) { for (let i = 0; i < n; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r; this.spark(x + Math.cos(a) * d, y + R() * 0.4, z + Math.sin(a) * d, (R() - 0.5) * 0.6, up * (0.5 + R()), (R() - 0.5) * 0.6, au.c, 0.03 + R() * 0.035, 0.6 + R() * 0.7, { drag: 0.5 }); } }
  slash(x, y, z, h, au, { tilt = 0, r = 2.1, flip = false, life = 0.3, a = 1.25, lift = 0, still = false } = {}) { const s = flip ? -1 : 1, f = new THREE.Vector3(Math.sin(h), lift, Math.cos(h)).normalize(), side = new THREE.Vector3(Math.cos(h), 0, -Math.sin(h)).multiplyScalar(s * Math.cos(tilt)).addScaledVector(Y, Math.sin(tilt)); this.shape({ type: T.SLASH, x, y, z, w: r, face: [side, f], aura: au, life, a, grow: 0.12, bias: 0.5 }); if (still) return; this.light(x + f.x, y + 0.3, z + f.z, 4.6, au.c, 0.9, 0.22);
    for (let i = 0; i < 9; i++) { const q = (R() - 0.5) * 2.4, dx = f.x * Math.cos(q) - side.x * Math.sin(q), dz = f.z * Math.cos(q) - side.z * Math.sin(q); this.spark(x + dx * r * 0.85, y + (R() - 0.4) * 0.5 - side.y * Math.sin(q) * r * 0.8, z + dz * r * 0.85, dx * 3 + (R() - 0.5) * 2, R() * 2.4, dz * 3 + (R() - 0.5) * 2, au.c, 0.04, 0.3 + R() * 0.25, { g: 3 }); } }
  ring(x, y, z, r, au, life = 0.5, a = 1.2) { this.shape({ type: T.RING, x, y: y + 0.08, z, w: r * 0.2, face: 'flat', aura: au, life, a, to: r, bias: 0.7 }); }
  circle(x, y, z, r, au, life = 1.4, a = 1) { return this.shape({ type: T.CIRCLE, x, y: y + 0.06, z, w: r, face: 'flat', aura: au, life, a, bias: 0.6 }); }
  crack(x, y, z, r, au, life = 1.2, a = 1.3) { this.shape({ type: T.CRACK, x, y: y + 0.05, z, w: r, face: 'flat', aura: au, life, a, bias: 0.6 }); }
  warn(x, y, z, r, life) { return this.shape({ type: T.WARN, x, y: y + 0.07, z, w: r, face: 'flat', aura: AURA.foe, life, a: 0.75, bias: 0.7 }); }
  /** a pillar of the element breaks out of the ground */
  beam(x, y, z, w, h, au, life = 0.6) { erupt(this, x, y, z, w * 0.6, h, au, life); }
  star(x, y, z, r, au, life = 0.18, a = 1.4) { this.shape({ type: T.STAR, x, y, z, w: r, aura: au, life, a, bias: 0.8 }); }
  bolt(x, y, z, h, au, life = 0.24, w = 0.9) { this.shape({ type: T.BOLT, x, y: y + h / 2, z, w, h: h / 2, face: 'up', aura: au, life, a: 1.6 }); }
  /** thin flying blade of light along the direction d */
  dart(x, y, z, d, au, w = 0.15, h = 0.6, life = 1e9) { return this.shape({ type: T.ARROW, x, y, z, w, h, face: 'axis', axis: new THREE.Vector3(...d), aura: au, life, a: 1.1, bias: 0.6 }); }
  /** magic circle: flat on the ground, or upright facing h */
  rune(x, y, z, r, au, life = 1, h) { return this.shape({ type: T.RUNE, x, y: h === undefined ? y + 0.09 : y, z, w: r, face: h === undefined ? 'flat' : [this.dirR(h), Y.clone()], aura: au, life, a: 1, bias: 0.65 }); }
  /** one straight cut across the screen, leaning by `turn` */
  cut(x, y, z, l, turn, au, life = 0.22, w = 0.055) { this.shape({ type: T.CUT, x, y, z, w: w + l * 0.012, h: l, turn, aura: au, life, a: 1.2, bias: 0.9 }); }
  arc(a, b, au, life = 0.2) { const d = X.set(b.x - a.x, b.y - a.y, b.z - a.z), l = d.length() || 1; this.shape({ type: T.BOLT, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, w: 0.45, h: l / 2, face: 'axis', axis: d.clone().divideScalar(l), aura: au, life, a: 1.5, bias: 0.8 }); }
  /** a normal hit: one small glint and a few chips */
  tick(x, y, z, au, big = 0) { this.star(x, y, z, 0.55 + big * 0.25, au, 0.12, 0.9); this.burst(x, y, z, au, 4 + big * 4, 4); }
  hit(x, y, z, au, big = 0) { this.star(x, y, z, 0.85 + big * 0.6, au, 0.17 + big * 0.06, 1.1); this.burst(x, y, z, au, 7 + big * 14, 5 + big * 4); this.light(x, y, z, 2.6 + big * 2.2, au.c, 0.5 + big * 0.6, 0.16 + big * 0.12); }
  blast(x, y, z, r, au, k = 1) { this.ring(x, y, z, r, au, 0.45 + r * 0.03, 1.3); this.crack(x, y, z, r * 0.8, au, 1.3); this.beam(x, y, z, r * 0.32, r * 0.75, au, 0.45, 1.2 * k); this.star(x, y + 0.6, z, r * 0.6, au, 0.22, 1.4); this.burst(x, y + 0.3, z, au, 18 + r * 7, 5 + r * 1.3); this.motes(x, y, z, r * 0.8, au, 8 + r * 3, 3); this.light(x, y + 1, z, r * 2.2, au.c, 3 * k, 0.45); }
  // ---- per frame
  update(dt, cam, player) {
    for (let i = this.later.length; i--;) { const l = this.later[i]; if ((l[0] -= dt) <= 0) { this.later.splice(i, 1); l[1](); } }
    const e = cam.matrixWorld.elements, right = [e[0], e[1], e[2]], up = [e[4], e[5], e[6]], A = this.sa; let n = 0; this.basis = [right, up];
    this.shapes = this.shapes.filter(s => (s.t += dt) < s.life && !s.dead);
    for (const s of this.shapes) { const t = s.t / s.life; if (s.follow) { s.x = s.follow.x; s.y = s.follow.y + (s.dy || 0); s.z = s.follow.z; } if (s.tick || s.trail) { this.who = s.who; s.tick?.(s, dt); s.trail?.(dt); this.who = null; } if (!s.k) continue; /* it goes on doing what it does, unseen */ let w = s.to ? lerp(s.w0, s.to, 1 - (1 - t) ** 3) : s.w * (1 + s.grow * t), h = s.to ? w : s.h * (1 + s.grow * t), r = right, u = up; if (s.turn !== undefined) { const c = Math.cos(s.turn), q = Math.sin(s.turn); r = right.map((v, i) => v * c + up[i] * q); u = right.map((v, i) => up[i] * c - v * q); }
      if (s.face === 'flat') { r = [1, 0, 0]; u = [0, 0, -1]; } else if (s.face === 'up') { X.set(e[0], 0, e[2]).normalize(); r = [X.x, 0, X.z]; u = [0, 1, 0]; } else if (s.face === 'axis') { Z.set(cam.position.x - s.x, cam.position.y - s.y, cam.position.z - s.z); X.crossVectors(s.axis, Z).normalize(); r = [X.x, X.y, X.z]; u = [s.axis.x, s.axis.y, s.axis.z]; } else if (Array.isArray(s.face)) { r = s.face[0].toArray(); u = s.face[1].toArray(); }
      A.iR.array.set([r[0] * w, r[1] * w, r[2] * w], n * 3); A.iU.array.set([u[0] * h, u[1] * h, u[2] * h], n * 3); A.iP.array.set([s.x, s.y + s.off, s.z], n * 3); A.iC.array.set([...s.c, s.a * s.k], n * 4); A.iD.array.set([...s.c2, s.bias], n * 4); A.iQ.array.set([s.type + s.au.i * 16, Math.min(t, 0.999), s.seed, Math.max(10, Math.min(96, Math.max(w, h) * 24))], n * 4); n++; }
    this.sg.instanceCount = n; for (const k in A) A[k].needsUpdate = true; this.matter.update(dt);
    const P = this.P, B = this.pa, a = B.aA.array, b = B.aB.array, v = B.aV.array; let m = 0;
    for (let i = 0; i < this.pn; i++) { const o = i * 14; if (P[o + 10] <= 0) continue; P[o + 10] -= dt; const k = Math.exp(-P[o + 13] * dt); P[o + 3] *= k; P[o + 5] *= k; P[o + 4] = P[o + 12] ? P[o + 4] - P[o + 12] * dt : P[o + 4] * k; P[o] += P[o + 3] * dt; P[o + 1] += P[o + 4] * dt; P[o + 2] += P[o + 5] * dt; const q = clamp(P[o + 10] / P[o + 11]); a[m * 4] = P[o]; a[m * 4 + 1] = P[o + 1]; a[m * 4 + 2] = P[o + 2]; a[m * 4 + 3] = P[o + 9] * (0.35 + 0.65 * q); b[m * 4] = P[o + 6] * q; b[m * 4 + 1] = P[o + 7] * q; b[m * 4 + 2] = P[o + 8] * q; v[m * 4] = P[o + 3]; v[m * 4 + 1] = P[o + 4]; v[m * 4 + 2] = P[o + 5]; v[m * 4 + 3] = 0.55; m++; }
    this.pg.instanceCount = m; B.aA.needsUpdate = B.aB.needsUpdate = B.aV.needsUpdate = true;
    // the eight lights that matter most right now
    this.lights = this.lights.filter(l => (l.t += dt) < l.life); const L = []; for (const l of this.lights) { if (l.follow) { l.x = l.follow.x; l.y = l.follow.y + 1; l.z = l.follow.z; } const k = l.k * (l.life > 1e6 ? 1 : (1 - l.t / l.life)); L.push([k * l.r / (4 + Math.hypot(l.x - player.x, l.z - player.z)), l, k]); } L.sort((p, q) => q[0] - p[0]); const N = Math.min(this.maxL ?? 8, L.length); for (let i = 0; i < N; i++) { const [, l, k] = L[i]; U.uGlowP.value[i].set(l.x, l.y, l.z, l.r); U.uGlowC.value[i].set(l.c[0] * k, l.c[1] * k, l.c[2] * k); } U.uGlowN.value = N;
    this.flash = Math.max(0, this.flash - dt * 3.2); }
}
Vfx.prototype.dirR = h => new THREE.Vector3(Math.cos(h), 0, -Math.sin(h)); Vfx.prototype.dirF = h => new THREE.Vector3(Math.sin(h), 0, Math.cos(h));
