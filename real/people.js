// The people, done properly. Same job and same answers as makeCreatures() in people/people.js (group, reset, sync, gripOf, wardrobeOf,
// dispose, stats, texture), which still does the cows and the sheep; this does everybody else. The shapes are in people-shapes.js, what they're
// made of in people-cloth.js, and what everybody has on comes from the same wardrobe, with more care taken over who they are.
//
// Three meshes for the lot, one for each distance (close up, across the street, down the road), each with room for so many people. Whoever
// comes near enough is built into the next free place (a few milliseconds, one a frame at most) and stays there till somebody else needs it.
// A row of a small texture holds everybody's bones; only those on the screen are moved.
//
// For the others:
//   gripOf(p)            where his hands are (as before)
//   boneOf(p, name, M)   a bone's place in the world this frame, into a Matrix4: put a thing made around the joint, in metres, on that. Null if
//                        he's not drawn. Names: PEL ABD CHEST NECK HEAD JAW, ARL FOL HAL (upper arm, forearm, hand; R for the right), THL SHL FTL (thigh, shin, foot)
//   jointOf(p, name)     where that bone turns, in the body at rest (metres, feet at 0, facing +x, right hand +z)
//   ride(p, v, car)     he's on that bike (v: its model) till he's told otherwise: drawn there though p.gone
//   p.lost = { FOR: 1 }  that bone and all after it are gone (it shuts to a point at the joint). p.lost = null: back again
//   p.sick 0-1 pale, p.shutEyes, p.mouth 0-1, p.lookAt {x, y}
import { wardrobe, OUTFITS } from '../people/people.js';
import { SEATS } from './seats.js';
import { drawSheet, SHEET_H } from '../people/sheet.js';
import { lin } from '../people/bodies.js';
import { Cast, castPerson, pivots, B, NB, PARENT, ORDER, sm } from './people-shapes.js';
import { clothStack, facePaint, TILE_M, BUMP } from './people-cloth.js';
import { bloody, WOUNDS } from '../people/gore-skin.js';   // (wounds: seven more texels to a row, and the paint for them)
import { HURT } from '../people/gore-pose.js';

// (and a smoker's breath goes to the puff(x, y, height) it was made with)
const HURT_AT = NB * 3 + 6, TW = HURT_AT + 1 + WOUNDS, SCALE = 17.2, LEG = .8345, FACE0 = 28;   // (FACE0: the first of the face's own bones)

// ---------------------------------------------------------------- who they are
const SK0 = lin('#d9a284'), GREYS = ['#d8d6d2', '#c2bfba', '#ece9e4', '#a9a6a2'].map(lin), W1 = [1, 1, 1], IRIS = [[.13, .22, .33], [.1, .17, .13], [.2, .2, .19], [.12, .06, .025], [.17, .1, .035], [.08, .15, .25]];
export function dress(p, i, hash) {
  const q = p.kind === 'child' ? Object.assign(Object.create(p), { kind: 'lad' }) : p, K = wardrobe(q, i, hash), sd = Math.round((p.speed || 30) * 977), h = k => hash(i * 37 + k, sd + 5), pk = (a, k) => a[Math.floor(h(k) * a.length)], k = q.kind;
  const F = K.f = { male: 1, age: .3, fat: 0, lean: 0, wide: h(1) - .5, jaw: h(2), chin: h(3) * 2 - 1, nose: h(4) * 2 - .7, noseW: h(5) * 2 - 1, brow: h(6), cheek: h(7) * 2 - 1, lip: h(8) * 2 - 1, ear: h(9) * 2 - .6, open: .8 + h(10) * .35, deep: h(11) };
  K.seed = h(12); K.iris = Math.floor(h(13) * IRIS.length); if (K.skin[0] < .8) K.iris = 3;
  const f = K.face === 'woman' || K.face === 'granny' || K.face === 'sister', yrs = (a, b) => { K.years = a + h(14) * (b - a); }; F.male = f ? 0 : 1;
  if (k === 'dezzie') K.years = 71; else if (k === 'granny') yrs(68, 90); else if (k === 'farmer') yrs(42, 80); else if (k === 'priest') yrs(48, 82); else if (k === 'lad') yrs(18, 27); else if (k === 'garda' || k === 'soldier' || k === 'paramedic') yrs(24, 52); else if (k === 'footballer') yrs(18, 34); else if (k === 'hen') yrs(22, 48); else if (k === 'musician' || k === 'barman') yrs(30, 74); else yrs(19, 76);
  const Y = K.years, dark = K.skin[0] < .8; F.age = sm(34, 84, Y); F.lean = Math.max(0, h(15) - .55) * 1.6; F.fat = Math.max(0, h(16) - .5) * 1.5 * (Y > 30 ? 1 : .5) + (K.belly || 0) * 6; if (F.fat > .5) F.lean = 0;
  if (f) { F.nose = F.nose * .6 - .35; F.noseW = F.noseW * .6 - .4; F.brow *= .3; F.jaw *= .4; F.chin = F.chin * .5 - .3; F.lip += .5; F.wide -= .25; F.open += .1; }
  // height and build: no two the same width
  if (k === 'man' || k === 'woman' || k === 'surfer' || k === 'farmer' || k === 'lad' || k === 'barman') { const g = h(17); K.waist = (K.waist ?? 1) * (1 + F.fat * .16); K.belly = (K.belly || 0) + F.fat * (f ? .03 : .045); K.hip = (K.hip ?? 1) * (1 + F.fat * (f ? .1 : .04)); K.sh = (K.sh ?? 1) * (.96 + g * .08); K.arm = (K.arm ?? 1) * (1 + F.fat * .1); if (f) K.bust = .028 + h(18) * .03 + F.fat * .015; }
  if (Y > 66 && k !== 'dezzie') K.stoop = Math.max(K.stoop || 0, .06 + .12 * sm(66, 90, Y)); K.neck = (f ? .84 : 1.0) * (1 + F.fat * .1) * (Y > 70 ? .94 : 1); if (k === 'garda' || k === 'soldier') K.neck *= 1.06;
  // hair goes grey, thin and then away
  const H = K.hair = { ...(K.hair || { kind: 'short', col: GREYS[1] }) }; if (!dark || Y > 58) { const g = sm(40, 68, Y + h(19) * 14 - 7), G = GREYS[Math.floor(h(20) * 4)]; if (k !== 'hen' && k !== 'busker' && p.outfit !== 'sister') H.col = H.col.map((c, j) => c * (1 - g) + G[j] * g); }
  if (!f && ['man', 'farmer', 'priest', 'musician', 'barman', 'carr', 'stj'].includes(k)) H.kind = Y > 52 ? pk(['bald', 'recede', 'short', 'comb', 'recede', 'slick', 'crop'], 21) : Y > 30 ? pk(['short', 'side', 'crop', 'recede', 'short', 'bald', 'fade'], 21) : pk(['fade', 'mop', 'side', 'curly', 'short', 'crop'], 21);
  if (k === 'lad' || k === 'footballer') H.kind = pk(['fade', 'mop', 'crop', 'curly', 'side', 'fade'], 21); if (f && k !== 'granny' && H.kind !== 'set' && Y > 54) H.kind = pk(['bob', 'set', 'bob', 'bun', 'curly'], 21); else if (f && H.kind === 'long') H.len = 1.3 + h(22) * .12;
  // a shave or not, and what's grown if not
  K.stubble = f ? 0 : k === 'lad' ? h(23) * .35 : k === 'priest' || k === 'garda' ? .18 : k === 'farmer' || k === 'dezzie' ? .55 : h(23) * .75; const bc = H.col.map(c => c * .82);
  if (K.beard) K.beard = { col: K.beard, long: .13 }; else if (K.face === 'man2') { K.beard = { col: lin('#4a2c1a').map((c, j) => c * (1 - F.age) + GREYS[0][j] * F.age), long: h(24) < .3 ? .03 : .004 }; H.col = K.beard.col.slice(); }
  else if (!f && k !== 'dezzie' && !['garda', 'soldier', 'priest', 'lad'].includes(k) && h(25) < .3) K.beard = { col: bc, long: h(24) < .25 ? .05 : .002 };
  K.skinC = SK0.map((c, j) => c * K.skin[j] * (k === 'farmer' || k === 'dezzie' ? [1, .92, .9][j] : 1) * (.94 + h(26) * .14)); K.blush = k === 'farmer' || k === 'dezzie' ? .85 : f ? .5 : .25 + h(27) * .5; K.freckle = !dark && h(28) < .3 ? 1 : F.age * .5;
  K.lipC = p.outfit === 'sister' && k === 'dezzie' ? [.55, .02, .04] : f && h(29) < .55 && Y > 18 ? lin(pk(['#b03a4a', '#a8404a', '#c25a60', '#8e2f3c'], 30)) : [K.skinC[0] * .78, K.skinC[1] * .52, K.skinC[2] * .55]; K.lipK = f ? .75 : .55; K.browC = (f && k !== 'granny' ? H.col.map(c => c * .5 + .01) : H.col.map(c => c * .75)); K.browK = f ? .7 : .95 + F.age * .2;
  if (k === 'granny' ? h(31) < .6 : k === 'dezzie' ? false : k === 'priest' ? h(31) < .7 : Y > 45 ? h(31) < .38 : h(31) < .12) K.glasses = lin(pk(['#1c1c20', '#5a3a28', '#6a6a70', '#7a5a2a'], 32)); if (f && h(33) < .5) K.earring = 1; K.watch = h(34) < .5;
  // clothes of their own: headscarves, suits, skirts, aprons, and a fag
  const top = K.top, plain = lin(pk(['#8a94a8', '#a8b4c4', '#c8c0a8', '#9aa88a', '#b0a0b0', '#d0ccc4'], 35)); K.shirtC = plain; K.tie = lin(pk(['#6a2430', '#24405a', '#3a4a2a', '#5a4a20', '#4a2a4a'], 36));
  if (k === 'granny') { if (h(37) < .32) { K.hat = 'scarf'; K.hatTint = pk([[1, 1, 1], [1.2, .75, .7], [.7, 1, .9], [1.1, 1, .6]], 38); top.scarf = null; } if (top.tile === 't_coat' && h(39) < .4) K.legs = { tile: 's_tights', tint: K.legs.tint, w: .9 }; }
  if (k === 'man' && Y > 40 && h(40) < .3) { const c = lin(pk(['#3a3c46', '#4a4238', '#2c3440', '#54504a'], 41)); K.top = { tile: h(42) < .5 ? 't_suit' : 't_check', sleeve: h(42) < .5 ? 's_suit' : 's_check', tint: h(42) < .5 ? c : lin(pk(['#9ab0c8', '#c8a890', '#a8b898'], 43)), hem: h(42) < .5 ? .8 : .85, loose: .02 }; K.legs = { tile: 's_suit', tint: c.map(v => v * .8), w: 1.06, flare: 1.14 }; K.shoes = { tile: 'shoe', tint: lin('#2a1a10') }; }
  if ((k === 'man' && Y > 55 || k === 'farmer') && !K.hat && h(44) < .5) { K.hat = 'cap'; K.hatTint = lin(pk(['#7d6a4f', '#5f5d55', '#55606a'], 45)); }
  if (k === 'woman' && h(46) < .3 && top.tile === 't_knit') K.legs = { tile: 's_tights', tint: lin(pk(['#2b2830', '#8a6a55', '#3a3a48'], 47)), w: .92 }, K.top = { tile: 't_dress', sleeve: 's_dress', tint: pk([[1, 1, 1], [1.2, .7, .7], [.65, 1, .8], [1.3, 1.1, .55]], 48), hem: .5, loose: .012, flare: 1.2 };
  if (k === 'woman' && h(49) < .12 && !K.tote) { K.top = { tile: 't_check', sleeve: 's_check', tint: lin('#a8c0d8'), hem: .85, loose: .012, short: 1 }; K.apron = lin(pk(['#7a2f3c', '#2f4a3a', '#c8c0b0'], 50)); }
  if (k === 'lad' && h(56) < .5) { const c = lin(pk(['#4a4e58', '#7a3038', '#2f4f6e', '#3f5a40', '#b8b2a4', '#6a5a86', '#24262c'], 57)); K.top = h(58) < .55 ? { tile: 't_knit', sleeve: 's_knit', tint: c, hem: .84, loose: .026, hood: 1 } : { tile: 't_puffer', sleeve: 's_puffer', tint: c, hem: .84, loose: .02 }; }   // (they can't all be number 84)
  if (k === 'barman' && h(51) < .6) K.apron = lin('#1c1c20'); if (['man', 'farmer', 'lad'].includes(k) && !K.prop && h(52) < .3) K.prop = 'cig'; if (K.bow) { K.tieBow = K.bow; K.tie = null; K.shirtC = [.9, .9, .88]; } if (k === 'musician' || top.tile === 't_waist') K.shirtC = [.8, .8, .78];
  if (K.unit = p.unit) { K.vest = p.unit === 'asu' ? [.012, .014, .02] : [.06, .075, .035]; }
  if (k === 'dezzie') dezzie(K, F, p); if (h(53) < .45 && k !== 'garda') K.idle = 1 + Math.floor(h(54) * 5); K.head = f ? 1.05 : 1.07; return K;
}
// Himself. A long oul' face, a nose that's seen weather, ears like the doors of a taxi, and eyebrows with ideas of their own
function dezzie(K, F, p) {
  Object.assign(F, { male: 1, age: .8, fat: .22, lean: .15, wide: .1, jaw: .7, chin: .55, nose: .95, noseW: .7, brow: .9, cheek: .7, lip: -.5, ear: 1.3, open: .86, deep: .4 }); K.seed = .37; K.iris = 0; K.hair.kind = K.hair.kind === 'set' ? 'set' : 'recede'; if (K.hair.kind !== 'set') K.hair.col = [.62, .61, .58]; K.bushy = 1.7; K.browC = [.5, .49, .46]; K.browK = 2.2; K.stubble = .5; K.neck = .98; K.arm = 1.0; K.glasses = null; K.watch = true; K.freckle = .45; K.blush = .8;
  K.shirtC = lin('#9fb0c4'); K.tie = lin('#7a3a2a'); if (p.outfit === 'suit' || p.outfit === 'tuxedo') K.shirtC = [.86, .86, .84]; if (p.outfit === 'suit') K.tie = lin('#24305a'); if (p.outfit === 'tuxedo') K.tie = null, K.tieBow = [.012, .012, .014]; if (p.outfit === 'sister') { K.stubble = .75; K.earring = 1; K.browC = [.12, .07, .03]; K.lipK = 1; K.blush = 1; } if (p.outfit === 'cardigan' || !p.outfit) { K.top = { ...K.top, tint: lin('#6c6078') }; K.legs = { ...K.legs, tile: 's_suit', tint: lin('#51493c'), w: 1.06, flare: 1.14 }; } if (K.beard) K.stubble = 0;
}

// ---------------------------------------------------------------- how the light takes them
const SHADOW = `#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  vDirectionalShadowCoord[ 0 ] = directionalShadowMatrix[ 0 ] * vec4( worldPosition.xyz + uSunDir * 16.0, 1.0 );
#endif`;   // (looked up a little nearer the sun, as before: walls shade them, their own arms don't speckle them)
const VP = `
attribute vec4 aBi; attribute vec4 aBw; attribute float aWho; uniform highp sampler2D uBones; uniform vec3 uSunDir;
vec4 boneRow(int r) { int y = int(aWho + 0.5); vec4 m = texelFetch(uBones, ivec2(int(aBi.x + 0.5) * 3 + r, y), 0) * aBw.x;
  if (aBw.y > 0.0) m += texelFetch(uBones, ivec2(int(aBi.y + 0.5) * 3 + r, y), 0) * aBw.y; if (aBw.z > 0.0) m += texelFetch(uBones, ivec2(int(aBi.z + 0.5) * 3 + r, y), 0) * aBw.z; if (aBw.w > 0.0) m += texelFetch(uBones, ivec2(int(aBi.w + 0.5) * 3 + r, y), 0) * aBw.w; return m; }
`, VM = `
vec4 bR0 = boneRow(0), bR1 = boneRow(1), bR2 = boneRow(2);
`, VPC = `
attribute vec4 aCol; attribute vec2 aDet; attribute vec4 aMt; varying vec4 vCol; varying vec2 vDet; varying float vN; flat varying vec3 vMt; flat varying vec4 vP0, vP1, vP2, vP3;
`, VMC = `
vCol = vec4(aCol.rgb * aCol.rgb * 2.0, aCol.a); vDet = aDet; vN = aMt.w / 255.0; vMt = vec3(aMt.x, aMt.y, aMt.z / 255.0);
if (aMt.y > 0.5) { int wy = int(aWho + 0.5), wo = aMt.y > 4.5 ? ${NB * 3 + 4} : ${NB * 3}; vP0 = texelFetch(uBones, ivec2(wo, wy), 0); vP1 = texelFetch(uBones, ivec2(wo + 1, wy), 0); vP2 = texelFetch(uBones, ivec2(${NB * 3 + 2}, wy), 0); vP3 = texelFetch(uBones, ivec2(${NB * 3 + 3}, wy), 0); } else vP0 = vP1 = vP2 = vP3 = vec4(0.0);
`;
const arr = a => `float[16](${a.map(v => v.toFixed(4)).join(', ')})`;
const FP = `
varying vec4 vCol; varying vec2 vDet; varying float vN; flat varying vec3 vMt; flat varying vec4 vP0, vP1, vP2, vP3; uniform highp sampler2DArray uCloth; uniform highp sampler2DArray uFace; uniform vec3 uSunDir;
const float TILES[16] = ${arr(TILE_M.map(v => 1 / v))}; const float BUMPS[16] = ${arr(BUMP)};
vec4 clothT; float skinK = 0.0, clothK = 0.0, gloss = 1.0; vec2 foldN = vec2(0.0), ageN = vec2(0.0);
vec3 tipped(vec3 n, vec3 pos, vec2 uv, vec2 b, float face) { vec3 q0 = dFdx(pos), q1 = dFdy(pos); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 q1p = cross(q1, n), q0p = cross(n, q0), T = q1p * s0.x + q0p * s1.x, C = q1p * s0.y + q0p * s1.y; float d = max(dot(T, T), dot(C, C)), k = d == 0.0 ? 0.0 : inversesqrt(d); return normalize(n + (T * b.x + C * b.y) * k * face); }
`;
const FMAP = `
int lay = int(mod(vMt.x + 0.5, 32.0)), kind = int(vMt.y + 0.5); vec3 tint = vCol.rgb;
#ifdef FINE
clothT = texture(uCloth, vec3(vDet * TILES[lay], float(lay)));
#else
clothT = vec4(0.5);
#endif
vec3 base = tint;
if (kind == 0) { base *= texture2D(map, vMapUv).rgb; clothK = 1.0;
  #ifdef FINE
  vec4 fd = texture(uCloth, vec3(vDet * vec2(vMt.x > 31.5 ? 2.0 : 2.38), vMt.x > 31.5 ? 14.0 : 13.0)); foldN = (fd.rg * 2.0 - 1.0) * vN; base *= (0.95 + 0.1 * clothT.a) * (0.72 + 0.56 * clothT.b) * mix(1.0, 0.5 + fd.b, vN);
  #endif
} else if (kind == 1) { skinK = 1.0; base *= 0.88 + 0.24 * clothT.a; base = mix(base, base * vec3(1.0, 0.72, 0.68), vP2.x * 0.18 * clothT.b); base = mix(base, vec3(dot(base, vec3(0.4, 0.5, 0.1))) * vec3(1.0, 1.0, 0.93), vP3.w); }
else if (kind == 2) {
  #ifdef FINE
  if (vN + (clothT.b - 0.5) * 1.7 < 0.42) discard; base *= clamp(0.12 + 1.8 * clothT.b, 0.25, 1.7);
  #else
  if (vN < 0.34) discard; base *= 0.9;
  #endif
} else if (kind == 3) { base *= texture2D(map, vMapUv).rgb * (0.94 + 0.12 * clothT.a); }
else if (kind == 4) {   // a face: whose it is comes from their row (hair, lips, age, and so on)
  vec4 a = texture(uFace, vec3(vDet, 0.0)), b = texture(uFace, vec3(vDet, 1.0)); skinK = 1.0; base *= 0.9 + 0.2 * clothT.a;
  base = mix(base, base * vec3(1.05, 0.6, 0.56), b.r * vP2.y * 0.62); base = mix(base, base * vec3(0.62, 0.44, 0.36), b.b * vP2.w * 0.62);
  base = mix(base, base * vec3(0.55, 0.38, 0.34), a.b * vP2.x * 0.75); base = mix(base, mix(base * 0.42, vP0.rgb * 0.5 + base * 0.18, 0.5), a.a * vP0.w * 0.75 * (0.55 + 0.9 * clothT.b));
  base = mix(base, vP1.rgb, a.r * vP1.w); gloss = 1.0 - 0.35 * a.r; base = mix(base, vP3.rgb * (0.6 + 0.8 * clothT.b), min(1.0, a.g * vP2.z)); base = mix(base, base * vec3(0.2, 0.11, 0.1), b.g * 0.85); 
  #ifdef FINE
  ageN = (texture(uFace, vec3(vDet, 2.0)).rg * 2.0 - 1.0) * vP2.x;
  #endif
} else {   // an eye. vP0.xy: where it's looking, vP1.rgb: its colour
  vec2 e = vec2(vDet.x * 1.3 - vP0.x, vDet.y - vP0.y); float r = length(e) / 0.47; base = mix(vec3(0.62, 0.57, 0.53), vec3(0.62, 0.36, 0.32), smoothstep(0.55, 1.0, abs(vDet.x)) * 0.6);
  vec3 ir = vP1.rgb * (0.75 + 1.1 * smoothstep(0.3, 0.85, r)) * (0.85 + 0.3 * fract(sin(floor(atan(e.y, e.x) * 9.0) * 12.9) * 43.7)); ir = mix(vec3(0.004), ir, smoothstep(0.36, 0.44, r)); ir *= 1.0 - 0.75 * smoothstep(0.8, 1.0, r); base = mix(ir, base, smoothstep(0.94, 1.06, r));
  base *= 1.0 - 0.6 * smoothstep(0.05, 0.62, vDet.y); base += vec3(1.1) * (1.0 - smoothstep(0.05, 0.11, length(e - vec2(0.17, 0.2)))); }
diffuseColor.rgb = base;
`;
const FNRM = `
#ifdef FINE
{ vec2 bp = (clothT.rg * 2.0 - 1.0) * BUMPS[lay] * (kind == 4 || kind == 1 ? 0.55 : 1.0) + foldN * 2.0; normal = tipped(normal, -vViewPosition, vDet, bp, faceDirection); if (kind == 4) normal = tipped(normal, -vViewPosition, vDet, ageN * 0.75, faceDirection); }
#endif
`;
// skin glows a bit where the light runs out, cloth has a bloom at the edges, hair a streak across it, and corners and folds stay dark
const FLIT = `
{ float ao = vCol.a, nv = saturate(dot(normal, normalize(vViewPosition))), rim = pow(1.0 - nv, 3.0);
  reflectedLight.indirectDiffuse *= ao * uFill; reflectedLight.directDiffuse *= 0.45 + 0.55 * ao; reflectedLight.indirectSpecular *= ao * (0.35 + 0.65 * step(2.5, float(kind)));
  #if NUM_DIR_LIGHTS > 0
  vec3 sl = directionalLights[0].color * RECIPROCAL_PI; float nl = dot(normal, directionalLights[0].direction);
  if (skinK > 0.5) { float w = smoothstep(-0.35, 0.1, nl) * (1.0 - smoothstep(0.05, 0.45, nl)); reflectedLight.directDiffuse += diffuseColor.rgb * sl * w * vec3(0.22, 0.075, 0.045) * ao; reflectedLight.indirectDiffuse *= vec3(1.06, 0.98, 0.95); }
  else if (kind == 2) { vec3 hv = normalize(normalize(vViewPosition) + directionalLights[0].direction), hd = normalize(cross(normal, vec3(0.0, 0.0, 1.0)) + vec3(1e-4)); float s = dot(normalize(normal + (clothT.b - 0.5) * 0.5), hv); reflectedLight.directDiffuse += (diffuseColor.rgb * 1.6 + 0.02) * sl * pow(saturate(s), 26.0) * 0.8 * ao * step(0.0, nl); }
  #endif
  reflectedLight.indirectDiffuse += diffuseColor.rgb * rim * clothK * 0.35 * ao * reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(0.02)) ; }
`;

// ---------------------------------------------------------------- the lot
const TIERS = [   // low, medium, high, ultra: how many places there are at each distance, and how far out each goes (units)
  { n: [2, 10, 60], d: [90, 420], fine: false }, { n: [6, 24, 80], d: [190, 760], fine: true }, { n: [12, 40, 100], d: [270, 1000], fine: true }, { n: [22, 60, 110], d: [480, 1700], fine: true }];
const ROOM = [[13500, 69999], [4300, 21000], [1150, 5199]];   // (points and corners a person, at each distance)

export function makePeople({ THREE, hash, groundH, sunDir, anisotropy = 4, maxDist = 3000, old, tier = () => 2, inside = 50000, puff = null }) {
  // the painted clothes come from the same sheet as before, drawn at twice the size
  const sheet = document.createElement("canvas"); drawSheet(hash, { createElement() { const W = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "width"), H = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "height"); let X = null; Object.defineProperty(sheet, "width", { configurable: true, set(v) { W.set.call(sheet, v * 2); }, get() { return W.get.call(sheet); } }); Object.defineProperty(sheet, "height", { configurable: true, set(v) { H.set.call(sheet, v * 2); }, get() { return H.get.call(sheet); } });
    sheet.getContext = k => { if (!X) { X = HTMLCanvasElement.prototype.getContext.call(sheet, k); X.scale(2, 2); } return X; }; return sheet; } }); delete sheet.width; delete sheet.height; delete sheet.getContext;
  const art = new THREE.CanvasTexture(sheet); art.colorSpace = THREE.SRGBColorSpace; art.anisotropy = anisotropy;
  const cloth = clothStack(THREE, anisotropy), face = facePaint(THREE), group = new THREE.Group(); group.name = 'creatures'; group.add(old.group);
  const uBones = { value: null }, U = { uBones, uSunDir: { value: sunDir }, uCloth: { value: cloth }, uFace: { value: face }, uFill: { value: 1.12 } }, sPos = 'vec3(dot(bR0, vec4(position, 1.0)), dot(bR1, vec4(position, 1.0)), dot(bR2, vec4(position, 1.0)))', sNor = 'normalize(vec3(dot(bR0.xyz, normal), dot(bR1.xyz, normal), dot(bR2.xyz, normal)))';
  const skinned = (s, col) => { Object.assign(s.uniforms, U); s.vertexShader = VP + (col ? VPC : '') + s.vertexShader.replace('#include <uv_vertex>', VM + '#include <uv_vertex>\n' + (col ? VMC : '')).replace('#include <beginnormal_vertex>', `vec3 objectNormal = ${sNor};`).replace('#include <begin_vertex>', `vec3 transformed = ${sPos};`).replace('#include <shadowmap_vertex>', SHADOW); };
  SEATS.on = true; const mat = new THREE.MeshStandardMaterial({ map: art, roughness: 1, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 1 }); mat.defines = { ...mat.defines, FINE: '' };
  mat.onBeforeCompile = s => { skinned(s, true); s.fragmentShader = (FP + 'uniform float uFill;\n' + s.fragmentShader).replace('#include <map_fragment>', FMAP).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vMt.z * gloss + (kind == 0 ? 0.0 : (0.5 - clothT.b) * 0.2), 0.06, 1.0);').replace('#include <normal_fragment_maps>', FNRM).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + FLIT); }; bloody(mat, U, { at: HURT_AT, look: true }); mat.customProgramCacheKey = () => 'people3' + ('FINE' in mat.defines);
  const dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); dmat.onBeforeCompile = s => { skinned(s, false); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `transformed += ${sNor} * 0.3;\n#include <project_vertex>\ngl_Position.z -= 4.2 * abs(projectionMatrix[2][2]) * gl_Position.w;`); }; dmat.customProgramCacheKey = () => 'people3d';

  // ---- the three crowds
  const cast = new Cast(), stats = { people: 0, drawnPeople: 0, near: 0, mid: 0, far: 0, builds: 0, buildMs: 0, worst: 0, tris: [0, 0, 0], verts: [0, 0, 0], get sheep() { return old.stats; } }, pools = []; let data = null, rows = 0, T = null, tierNow = -1;
  function pool(q, n, base) {
    const [V, I] = ROOM[q], g = new THREE.BufferGeometry(), a = {}, at = (name, A, size, norm) => { const b = a[name] = new THREE.BufferAttribute(A, size, norm); g.setAttribute(name, b); };
    at('position', new Float32Array(V * n * 3), 3); at('normal', new Int8Array(V * n * 4), 4, true); at('uv', new Float32Array(V * n * 2), 2); at('aCol', new Uint8Array(V * n * 4), 4, true); at('aDet', new Float32Array(V * n * 2), 2); at('aBi', new Uint8Array(V * n * 4), 4); at('aBw', new Uint8Array(V * n * 4), 4, true); at('aMt', new Uint8Array(V * n * 4), 4);
    const W = new Uint16Array(V * n); for (let k = 0; k < n; k++) W.fill(base + k, k * V, (k + 1) * V); at('aWho', W, 1); const ix = new THREE.BufferAttribute(new Uint32Array(I * n), 1); g.setIndex(ix);
    const mesh = new THREE.Mesh(g, mat); mesh.customDepthMaterial = dmat; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.name = 'people-' + ['near', 'mid', 'far'][q]; mesh.visible = false; group.add(mesh);
    return { q, n, base, V, I, g, a, ix, mesh, who: new Array(n).fill(null), ver: new Int32Array(n), used: new Float64Array(n).fill(-1), len: new Int32Array(n) };
  }
  function setTier(k) {
    if (k === tierNow) return; tierNow = k; T = TIERS[k]; for (const P of pools) { group.remove(P.mesh); P.g.dispose(); } pools.length = 0; let b = 0; for (let q = 0; q < 3; q++) { pools.push(pool(q, T.n[q], b)); b += T.n[q]; } rows = b;
    data = new Float32Array(TW * 4 * rows); if (uBones.value) uBones.value.dispose(); uBones.value = new THREE.DataTexture(data, TW, rows, THREE.RGBAFormat, THREE.FloatType); uBones.value.needsUpdate = true; for (const o of rig) o.at[0] = o.at[1] = o.at[2] = -1; const fine = 'FINE' in mat.defines; if (fine !== T.fine) { if (T.fine) mat.defines.FINE = ''; else delete mat.defines.FINE; mat.needsUpdate = true; }
  }
  // somebody into a place at that distance
  function build(o, q) {
    const P = pools[q]; let k = o.at[q], best = 1e18; if (k < 0) for (let i = 0; i < P.n; i++) { if (!P.who[i]) { k = i; break; } if (P.used[i] < best && P.used[i] < frame) { best = P.used[i]; k = i; } } if (k < 0) return false;
    const t0 = performance.now(), was = P.who[k]; if (was && was.at[q] === k) was.at[q] = -1; castPerson(cast, o.K, q, o.pv); const nv = Math.min(cast.nv, P.V), ni = cast.nv > P.V || cast.ni > P.I ? 0 : cast.ni, v = k * P.V, i0 = k * P.I, a = P.a; if (!ni) console.warn('people: no room for', o.kind, q, cast.nv, cast.ni);
    const put = (n, src, s) => { const b = a[n]; b.array.set(src.subarray(0, nv * s), v * s); b.addUpdateRange(v * s, nv * s); b.needsUpdate = true; }; put('position', cast.p, 3); put('normal', cast.n, 4); put('uv', cast.t, 2); put('aCol', cast.c, 4); put('aDet', cast.d, 2); put('aBi', cast.bi, 4); put('aBw', cast.bw, 4); put('aMt', cast.m, 4);
    const X = P.ix.array, S = cast.i; for (let i = 0; i < ni; i++) X[i0 + i] = S[i] + v; const old1 = P.len[k]; if (old1 > ni) X.fill(v, i0 + ni, i0 + old1); P.ix.addUpdateRange(i0, Math.max(ni, old1)); P.ix.needsUpdate = true; P.len[k] = ni; P.who[k] = o; P.ver[k] = o.ver; o.at[q] = k; P.used[k] = frame; const ms = performance.now() - t0; stats.builds++; stats.buildMs += ms; if (ms > stats.worst) stats.worst = ms; stats.tris[q] = ni / 3; stats.verts[q] = nv; return true;
  }
  const has = (o, q) => o.at[q] >= 0 && pools[q].ver[o.at[q]] === o.ver;

  // ---- everybody
  let rig = [], who = [], lastNow = 0, frame = 0, checkAt = 0, fresh = 0; const rigOf = new Map();
  function wear(o, p) { /* o.lid: a hat of worldprops.js's, so the hair's flat under it */ o.kind = p.kind; o.outfit = p.outfit; o.gang = p.gang; o.unit = p.unit; o.lid = p.w?.hat || null; o.K = dress(p, o.i, hash); if (o.lid) o.K.hat = 'over'; o.s = o.K.H / 1.754 * SCALE; o.pv = pivots(o.K); o.old = sm(.55, .95, o.K.f.age); o.ver++; }
  function reset(peds, cows = []) {
    who = peds; rigOf.clear(); for (const P of pools) { P.who.fill(null); P.used.fill(-1); } if (data) data.fill(0);
    rig = peds.map((p, i) => { const o = { i, p, ver: i * 100000, at: [-1, -1, -1], seed: hash(i, 77), row: -1, q: -1, d: 0, x: p.x, y: p.y, v: 0, ph: hash(i, 77), r: 0, rel: 0, hop: 0, roll: 0, lean: 0, dt: 0, last: 0, yaw: hash(i, 77) * 6.28, yv: 0, tl: 0, hh: .95, hl: .95, lat: 0, latf: 0, latw: 0, step: 0, key: '', k: 1, T: .2, cur: new Float32Array(NB * 3), from: new Float32Array(NB * 3), qt: new THREE.Quaternion(), qf: new THREE.Quaternion(), h: .95, hf: .95, idle: i % 3, look: 0, lookP: 0, gx: 0, gy: 0, mouth: 0, S: new Float32Array(NB * 12), S9: -1,
      grip: { x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, dx: 0, dy: -1, dz: 0, ux: 1, uy: 0, uz: 0, a: 0, seen: -9 } }; wear(o, p); rigOf.set(p, o); return o; }); stats.people = peds.length; lastNow = 0; fresh = 3; old.reset([], cows);
  }

  // ---- posing
  const V = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), Zx = new THREE.Vector3(0, 0, 1), nrm = new THREE.Vector3(), RM = new Float32Array(9);
  const A = new Float32Array(NB * 3), C = new Float32Array(NB * 3);   // the pose wanted, and what's shown: x, y, z turns for each bone
  const set = (b, x, y, z) => { A[b * 3] = x; A[b * 3 + 1] = y; A[b * 3 + 2] = z; };
  // limbs in plain terms. s: -1 left, 1 right. fwd: swung forward, out: away from the body, elbow bent, turn: the forearm across the chest
  const arm = (s, fwd, out, elbow, turn = 0) => { set(s < 0 ? B.ARL : B.ARR, fwd > 1.8 ? s * out : -s * out, 0, fwd); set(s < 0 ? B.FOL : B.FOR, 0, s * turn, elbow); };
  const leg = (s, fwd, knee, out = 0, foot = 0) => { set(s < 0 ? B.THL : B.THR, -s * out, 0, fwd); set(s < 0 ? B.SHL : B.SHR, 0, 0, -knee); set(s < 0 ? B.FTL : B.FTR, 0, 0, foot); };
  const fist = (s, c, thumb = c) => { const i = s < 0 ? 0 : 1; A[(B.FIL + i) * 3] = s * c * .85; A[(B.FJL + i) * 3] = s * c * 1.15; A[(B.TML + i) * 3] = s * thumb * .5; A[(B.TML + i) * 3 + 2] = -thumb * .25; }, wrist = (s, flex, twist = 0, up = 0) => { const i = (s < 0 ? B.HAL : B.HAR) * 3; A[i] = s * flex; A[i + 1] = s * twist; A[i + 2] = up; };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = t => t * t * (3 - 2 * t), clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
  const tiltTo = (x, y, d) => Q3.setFromUnitVectors(Y, nrm.set(groundH(x - d, y) - groundH(x + d, y), 2 * d, groundH(x, y - d) - groundH(x, y + d)).normalize());

  // ---- what somebody's doing with themselves (p.pose, see docs/ROAM-API.md). WHOLE: takes the legs too. The rest go over the top of standing, walking or running
  const LONG = { shotgun: 1, rifle: 1, carbine: 1, spud: 1 }, WHOLE = { sit: 1, lean: 1, swim: 1, climb: 1, lie: 1, cower: 1, dance: 1, roll: 1, winded: 1, crawl: 1, beg: 1 }, HANDS = { clutch: 1, aim: 1, hold: 1, carry: 1, drink: 1, phone: 1, cuffed: 1, cap: 1, watch: 1, back: 1, scratch: 1, stretch: 1, play: 1, wave: 1, point: 1, haul: 1, door: 1 }, BARE = { swim: 1, climb: 1, roll: 1, crawl: 1, beg: 1, clutch: 1, cuffed: 1, carry: 1, aim: 1, hold: 1, drink: 1, phone: 1, play: 1, haul: 1 };
  const bump01 = (t, a, b) => t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * Math.PI);

  // hands and arms, over whatever the legs are at. sw: the swing of the walk (0 standing). t in seconds; T: how far through it is (0-1), when it's something with an end
  function handsOn(pose, p, K, t, sd, sw, run) {
    const T = p.body ? p.bodyT : p.poseT, st = K.stoop || 0, bob = run ? .1 * sw : .04 * sw, pitch = p.aimPitch || 0; if (pose === 'clutch') { HURT.clutch({ arm, set, p, t, sd, sw, st }); return; }
    if (pose === 'aim') {
      if (p.grip === 1) { arm(1, 1.5 + pitch + bob * .4, .02, .06); arm(-1, .15 - bob, .3, .9, .5); set(B.CHEST, 0, .28, -.05 - st * .5); set(B.HEAD, 0, -.24, st * .4 + pitch * .3); }
      else if (LONG[p.item]) { arm(1, .98 + pitch * .85 + bob * .2, .1, 1.2 + pitch * .15, .05); arm(-1, 1.32 + pitch * .85 + bob * .2, -.42, .3 + pitch * .1, .75); set(B.CHEST, 0, .3, -.06 - st * .5); set(B.HEAD, -.16, -.3, st * .3 - .1 + pitch * .3); }   // (the butt to his shoulder and the other hand out along it)
      else { arm(1, .72 + pitch * .8 + bob * .4, .16, .84 + pitch * .2, .12); arm(-1, 1.12 + pitch * .8 + bob * .4, -.12, .42 + pitch * .2, .62); set(B.CHEST, 0, .22, -.1 - st * .5); set(B.HEAD, -.08, -.2, st * .3 - .06 + pitch * .3); }
    } else if (pose === 'hold') { arm(1, .12 + bob * 2, .2, .98 + Math.abs(bob), .1); if (p.grip !== 1) arm(-1, .62 + bob, -.02, .95, .75); }
    else if (pose === 'carry') { arm(1, .5 + bob, .1, 1.02, .02); arm(-1, .5 + bob, .1, 1.02, .02); set(B.CHEST, 0, 0, .1 - st * .5); }
    else if (pose === 'drink') { const u = T !== undefined ? T : clamp((Math.sin(t * .55 + sd) - .55) * 3.4, 0, 1); arm(1, .3 + .62 * u, .16 + .1 * u, 1.35 + .85 * u, .3 + .35 * u); set(B.HEAD, 0, 0, st * .6 + .3 * u); }
    else if (pose === 'phone') { arm(1, .78, .42, 2.3, .55); set(B.HEAD, .16, -.12 + .1 * Math.sin(t * .8 + sd), st * .5); if (!sw) arm(-1, .2 + .35 * Math.max(0, Math.sin(t * 1.9 + sd)), .2, .7 + .8 * Math.max(0, Math.sin(t * 1.9 + sd)), .2); }
    else if (pose === 'cuffed') { arm(1, -.5, -.06, .42, .75); arm(-1, -.5, -.06, .42, .75); set(B.CHEST, 0, 0, -.2 - st); set(B.HEAD, 0, .12 * Math.sin(t * .9), -.34 + st * .5); }
    else if (pose === 'cap') { const u = bump01(T ?? .5, 0, 1), k = Math.min(1, u * 1.8); arm(1, 1.5 * k, .3 * k, 1.95 * k + .2, .35 * k); set(B.HEAD, 0, .1 * k * Math.sin(t * 12), st * .6 - .22 * k); }   // settles his cap (or what hair he has)
    else if (pose === 'watch') { const k = Math.min(1, bump01(T ?? .5, 0, 1) * 1.8), tap = (T ?? 0) > .55 ? .12 * Math.max(0, Math.sin(t * 16)) : 0; arm(-1, .62 * k, .1, .2 + 1.45 * k, .85 * k); arm(1, (.72 + tap) * k, .05, .2 + (1.35 - tap) * k, .6 * k * ((T ?? 0) > .55 ? 1 : .2)); set(B.HEAD, 0, .22 * k, st * .5 - .42 * k); }
    else if (pose === 'back') { const k = Math.min(1, bump01(T ?? .5, 0, 1) * 1.8); arm(1, -.5 * k, .34 * k, .2 + 1.25 * k, .5 * k); arm(-1, -.5 * k, .34 * k, .2 + 1.25 * k, .5 * k); set(B.CHEST, 0, .08 * Math.sin(t * 5) * k, .26 * k - st); set(B.HEAD, 0, 0, st * .6 + .24 * k); }   // the oul' back
    else if (pose === 'scratch') { const k = Math.min(1, bump01(T ?? .5, 0, 1) * 1.8); arm(-1, -.42 * k, .16, .25 + .5 * k, .35 * k * (1 + .4 * Math.sin(t * 19))); set(B.CHEST, .05 * k * Math.sin(t * 19), 0, -st); set(B.HEAD, 0, .5 * k * Math.sin(t * 1.7), st * .6); }
    else if (pose === 'stretch') { const k = Math.min(1, bump01(T ?? .5, 0, 1) * 1.6); arm(1, 2.9 * k, .35 * k, .3); arm(-1, 2.9 * k, .35 * k, .3); set(B.CHEST, 0, 0, .2 * k - st); set(B.HEAD, 0, 0, .4 * k + st * .5); }
    else if (pose === 'play') { if (K.instr === 'accordion') { const q = Math.sin(t * 4.2 + sd); arm(1, .42, .34 + .1 * q, 1.42, .3); arm(-1, .42, .34 + .1 * q, 1.42, .3); set(B.CHEST, .05 * q, .06 * q, -st); set(B.HEAD, .08 * Math.sin(t * 4.2 + sd + .6), .12 * Math.sin(t * .7 + sd), st * .5 - .06); }
      else { arm(1, .28, .3, 1.5 + .16 * Math.sin(t * 13), .72); arm(-1, .66, .5, 1.1, -.12 + .1 * Math.sin(t * 2.2)); set(B.CHEST, 0, 0, -st); set(B.HEAD, .06 * Math.sin(t * 6.5 + sd), -.14, st * .5 - .12); } }
    else if (pose === 'wave') { arm(1, 2.65, .35 + .3 * Math.sin(t * 8), .35); }
    else if (pose === 'point') { arm(1, 1.5 + pitch, .03, .05); set(B.CHEST, 0, .2, -.04 - st * .5); }
    else if (pose === 'haul') { const k = .5 + .5 * Math.sin(t * 11); arm(1, 1.25 - .35 * k, .05, .15 + .7 * k); arm(-1, 1.15 - .35 * k, .05, .2 + .7 * k); set(B.CHEST, 0, .1 * k, .12 - .4 * (1 - k)); set(B.HEAD, 0, 0, .1); }
    else if (pose === 'door') { arm(1, 1.15, .1, .35); set(B.CHEST, 0, .25, -.16); }
  }
  // the whole of them. Returns how high the hips are (metres), or 0 to work it out from the legs
  function wholePose(pose, p, o, K, t, sd) {
    const T = p.body ? p.bodyT : p.poseT, st = K.stoop || 0; if (HURT[pose]) return HURT[pose]({ arm, leg, set, p, o, t, sd });
    if (pose === 'sit') { const k = T === undefined ? 1 : ease(clamp(T, 0, 1)); leg(1, 1.5 * k, 1.5 * k, .1 * k, .02); leg(-1, 1.5 * k, 1.44 * k, .1 * k, .02); arm(1, .42 * k, .1, .25 + .72 * k, .2 * k); arm(-1, .42 * k, .1, .25 + .72 * k, .2 * k); set(B.CHEST, 0, .05 * Math.sin(t * .4 + sd), -.05 - st * .6); set(B.HEAD, 0, .35 * Math.sin(t * .37 + sd) * Math.max(0, Math.sin(t * .21 + sd)), st * .5); return .95 - .41 * k; }
    if (pose === 'lean') {   // his back to a wall and one heel up on it. What the hands are at depends who it is
      const c = clamp(o.seed * 3 - 1, -1, 1), s = o.seed < .5 ? 1 : -1, up = o.seed > .3, q = Math.sin(t * .31 + sd), prop = K.prop; leg(-s, .27, .02, .05, -.25); if (up) leg(s, .72, 1.42, .06, .2); else leg(s, .3, .1, .1, -.18); set(B.PEL, 0, 0, .05); set(B.CHEST, 0, .05 * c, .02 - st * .8); set(B.HEAD, 0, .4 * q * Math.max(0, Math.sin(t * .17 + sd)), st * .8 - .02 + (q > .9 ? .1 : 0));
      if (prop === 'cig') idles('smoke', o, K, t, sd); else if (prop === 'phone') { arm(1, .5, .06, 1.82, .4); arm(-1, .3, .06, 1.2, .8); set(B.HEAD, 0, 0, st * .5 - .36); } else if (prop === 'cup') { const u = Math.max(0, Math.sin(t * .4 + sd) - .8); arm(1, .25 + u * 2.4, .1, 1.45 + u * 3, .3); arm(-1, -.1, .2, .5, .5); } else if (prop) { arm(1, .1, .16, .12); arm(-1, .3, .05, 1.2, .9); } else if (o.seed < .55) idles('fold', o, K, t, sd); else idles('pocket', o, K, t, sd); return .925; }
    if (pose === 'swim') {   // a doggy paddle: only the head out. Flailing about when he's done for (p.flail)
      const go = clamp(o.v / 22, 0, 1), lean = .22 + .86 * go; o.ph += (1.9 + 3.4 * go) * o.dt * (p.flail ? 2.2 : 1); const f = o.ph, a = Math.sin(f), b = Math.cos(f); o.lean = lean;
      if (p.flail) { arm(1, 2.5 + .45 * a, .5 + .3 * b, .4); arm(-1, 2.5 - .45 * a, .5 - .3 * b, .4); set(B.HEAD, .2 * a, .3 * b, .45); }
      else { arm(1, 1.25 + lean * .5 + .5 * a, .12, .95 + .55 * b); arm(-1, 1.25 + lean * .5 - .5 * a, .12, .95 - .55 * b); set(B.HEAD, .05 * a, .1 * a, .2 + .72 * go); }
      leg(1, .35 + .45 * b, .7 - .45 * a, .16, -.8); leg(-1, .35 - .45 * b, .7 + .45 * a, .16, -.8); set(B.CHEST, 0, .16 * a, .08 * go); o.roll = .1 * a; return -.42 + .19 * go + .035 * Math.sin(f * 2) + (p.flail ? .1 * Math.sin(t * 5) - .06 : 0);
    }
    if (pose === 'climb') {   // hands up, a long shuddering heave, one leg over, and up. T: 0 to 1
      const k = clamp(T ?? .5, 0, 1), up = ease(clamp(k / .16, 0, 1)), pull = ease(clamp((k - .16) / .5, 0, 1)), over = ease(clamp((k - .56) / .26, 0, 1)), done = ease(clamp((k - .84) / .16, 0, 1)), sh = pull < 1 && k > .16 ? .05 * Math.sin(t * 38) : 0, scr = pull > 0 && over < 1 ? Math.sin(t * 17) * (1 - over) : 0;
      const am = 2.95 * up - 2.2 * pull - .6 * done; arm(1, am + sh, .16 + .5 * pull * (1 - done), .15 + 1.5 * bump01(k, .16, .84)); arm(-1, am - sh, .16 + .5 * pull * (1 - done), .15 + 1.5 * bump01(k, .16, .84));
      leg(1, .3 * scr + 1.75 * over * (1 - done), .5 + .5 * Math.max(0, scr) + 1.2 * over * (1 - done) - .4 * done, .5 * over * (1 - done), -.3 * (1 - done)); leg(-1, -.3 * scr - .15 * over * (1 - done) + .9 * done * (1 - done), .5 + .5 * Math.max(0, -scr) + .9 * done * (1 - done) - .4 * done, .05, -.5 * (1 - done));
      set(B.CHEST, sh, sh, -.95 * over * (1 - done) - .12 * pull - st * done); set(B.HEAD, 0, sh * 2, .45 * (1 - done) + st * done); return .95 - .16 * over * (1 - done);
    }
    if (pose === 'lie') { const w = Math.sin(t * 1.3 + sd) * .03; arm(1, .06, .22, .75 + w, 1.05); arm(-1, .04, .22, .7 + w, 1.05); leg(1, .02, .05, .07, -.35); leg(-1, .05, .12, .08, -.35); set(B.HEAD, 0, .12, -.1); set(B.CHEST, 0, 0, w); return .15; }
    if (pose === 'cower') { const q = .03 * Math.sin(t * 31 + sd); leg(1, 1.5, 2.15, .14, .45); leg(-1, 1.32, 2.2, .14, .6); arm(1, 2.35 + q, .1, 1.75, .5); arm(-1, 2.35 - q, .1, 1.75, .5); set(B.CHEST, q, 0, -.72); set(B.HEAD, q, 0, -.42); return 0; }
    if (pose === 'winded') { const h = Math.sin(t * 6.4); leg(1, .42, .52, .12, .08); leg(-1, .42, .52, .12, .08); arm(1, .6, .14, .3); arm(-1, .6, .14, .3); set(B.CHEST, 0, 0, -.74 + .07 * h); set(B.HEAD, 0, 0, .34 - .08 * h); return 0; }   // hands on his knees
    if (pose === 'roll') { leg(1, 2.0, 2.1, .1, .2); leg(-1, 1.8, 2.0, .12, .2); arm(1, 1.3, .15, 1.6, .5); arm(-1, 1.3, .15, 1.6, .5); set(B.CHEST, 0, 0, -.6); set(B.HEAD, 0, 0, -.55); return .42; }
    // dancing: each to their own. A jig (arms by his sides, face like a funeral), a disco point, or a sway with the elbows going
    const kind = p.dance ?? (p.me ? 0 : Math.floor(o.seed * 3)), b = t * 8.4 + sd, s1 = Math.sin(b), c1 = Math.abs(Math.sin(b)), bar = Math.floor(b / Math.PI) % 8;
    if (kind === 0) { const L = bar % 2 ? 1 : -1, k = Math.sin((b % Math.PI)); leg(L, 1.25 * k, bar % 4 > 1 ? .15 : 1.25 * k, .05, -.5 * k); leg(-L, .02, .08 + .1 * c1, .02, -.2 * c1); arm(1, .02, .07, .06); arm(-1, .02, .07, .06); set(B.CHEST, 0, 0, .02); set(B.HEAD, 0, 0, .04); o.hop = .09 * c1; return 0; }
    if (kind === 1) { const L = bar < 4 ? 1 : -1; leg(1, .12 + .16 * c1, .25 + .3 * c1, .14, .05); leg(-1, .12 + .1 * c1, .25 + .2 * c1, .14, .05); arm(L, 1.3 + 1.35 * c1, .2, .12); arm(-L, -.25, .55, 1.35, .3); set(B.PEL, .1 * s1, .2 * s1, 0); set(B.CHEST, -.1 * s1, -.3 * L * c1, -.04); set(B.HEAD, 0, .25 * L, .1 * c1); return 0; }
    leg(1, .1 + .1 * s1, .24 + .16 * c1, .1, .03); leg(-1, .1 - .1 * s1, .24 + .16 * c1, .1, .03); arm(1, .55 + .3 * s1, .35, 1.6 + .2 * c1, .2); arm(-1, .55 - .3 * s1, .35, 1.6 + .2 * c1, .2); set(B.PEL, .12 * s1, .24 * s1, 0); set(B.CHEST, -.14 * s1, -.3 * s1, -.03); set(B.HEAD, .1 * s1, .1 * s1, .03); return 0;
  }

  // ---- walking and running. A foot's on the ground for part of each stride, going back exactly as fast as he's going forward, and in the air
  // for the rest of it; the knees are worked out from where the feet are, and the hips ride over whichever leg's holding him up
  const FT = { x: 0, up: 0, tip: 0 };
  function foot(f, D, hs, run, old) {   // f: 0 heel down, D toe off
    if (f < D) { const t = f / D; FT.x = hs * (1 - 2 * t); FT.tip = t < .16 ? mix(run ? .12 : .34 * (1 - .5 * old), 0, t / .16) : t > .55 ? -ease((t - .55) / .45) * (run ? .95 : .62 * (1 - .45 * old)) : 0; FT.up = FT.tip > 0 ? .03 * FT.tip : .115 * Math.sin(-FT.tip); }
    else { const g = (f - D) / (1 - D), e = g * g * (3 - 2 * g), t0 = run ? -.95 : -.62 * (1 - .45 * old), u = Math.sin(Math.pow(g, run ? .75 : .8) * Math.PI); FT.x = mix(-hs, hs, mix(g, e, .75)) + .05 * u; FT.tip = g < .5 ? mix(t0, run ? -.35 : -.08, ease(g * 2)) : mix(run ? -.35 : -.08, run ? .12 : .34 * (1 - .5 * old), ease(g * 2 - 1)); FT.up = mix(.115 * Math.sin(-t0), .01, ease(g)) + u * (run ? .3 : .055 - .025 * old); }
    return FT;
  }
  // a leg that reaches a spot: x ahead of the hip and y below it, the foot tipped by tip (toes up is more)
  function reach(s, x, y, out, tip, hipX, tw) {
    const L1 = .415, L2 = .418, d = clamp(Math.hypot(x, y), .3, LEG - .003), kn = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)), th = Math.atan2(x, y) + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    set(s < 0 ? B.THL : B.THR, -s * out - hipX, tw || 0, th); set(s < 0 ? B.SHL : B.SHR, 0, 0, -kn); set(s < 0 ? B.FTL : B.FTR, hipX + s * out, 0, tip - (th - kn)); set(s < 0 ? B.TOL : B.TOR, 0, 0, tip < 0 ? -tip * .85 : 0); return d;
  }
  const slope = (o, p, s, x, F, gy) => { const z = s * .1, c = Math.cos(F), n = Math.sin(F); return clamp((groundH(p.x + (x * c - z * n) * o.s, p.y + (x * n + z * c) * o.s) - gy) / o.s, -.3, .3); };
  function go(p, o, K, t, dt, moved, dir, jump, full) {
    const v = o.v / o.s, r = o.r, age = o.old, low = p.crouch ? 1 - r : 0, L = mix(clamp(.52 + .62 * v, .5, 2.05) * (1 - .14 * age) * (K.f.male ? 1 : .94), clamp(.95 + .5 * v, 1.5, 3.7), r) * (1 - .3 * low), D = mix(clamp(.67 - .055 * v, .5, .66), .33, r), hs = Math.min(L * D / 2, .46);
    if (!jump) o.ph += moved / (L * o.s) * dir; const f = o.ph - Math.floor(o.ph), run = r > .5, F = o.yaw + o.rel, onG = full && !(p.z > 2) && p.x < inside, gy = groundH(p.x, p.y); let top = 9, dl = 0;
    const mid = Math.cos(6.2832 * (f - D / 2)), fwd = Math.cos(6.2832 * f), lat = mix(.026, .01, r) * mid * (1 + .5 * age), roll = -mix(K.f.male ? .045 : .08, .05, r) * mid, yaw = mix(K.f.male ? .1 : .14, .18, r) * fwd;
    // how high the hips are: no further off the ground than the leg that's holding him will go
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, g = (f + (i ? 0 : .5)) % 1, a = foot(g, D, hs, run, age); let dh = 0; if (onG) { dh = slope(o, p, s, a.x, F, gy); if (dh < dl) dl = dh; } o['dh' + i] = dh; if (g < D) { const h = Math.sqrt(LEG * LEG * .99 - a.x * a.x) + .082 + a.up + dh; if (h < top) top = h; } }
    if (top > 2) top = .86; let hip = Math.min(top, .912) - .003 - .012 * age; if (r > 0) { const u = Math.cos(12.5664 * (f - D / 2)); hip = mix(hip, .855 - .045 * u, r); } hip -= .17 * low; o.hh += (hip - o.hh) * Math.min(1, dt * 22); const hj = o.hh;
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, g = (f + (i ? 0 : .5)) % 1, a = foot(g, D, hs, run, age), lm = p.limp && i ? .55 : 1, hz = s * .088 * yaw; reach(s, (a.x + (run ? -.02 : 0)) * lm - hz * .6, hj + s * .088 * -roll - (.082 + a.up * lm + o['dh' + i]), .0 - s * lat * .9 + (K.f.male ? .012 : -.02) + (age > .3 ? .02 : 0), a.tip * lm, roll, -yaw * .8 - s * (K.f.male ? .1 : .04)); }
    o.lat = lat; o.stepH = o.hh + .035;
    // the rest of him: shoulders against hips, arms from the shoulder, elbows after them, the head as level as he can keep it
    const am = mix(clamp(.1 + .17 * v, .1, .62), .82, r) * (K.f.male ? 1 : .85) * (1 - .35 * age), sw = -Math.cos(6.2832 * (f - .03)), lag = -Math.cos(6.2832 * (f - .1)), hold = p.puffed > .7 ? .2 : 0;
    for (const s of [-1, 1]) { const w = sw * s, l = lag * s; arm(s, am * w + mix(.05 + .07 * age, -.02, r), mix(.1, .16, r) + (K.sh > 1.05 ? .05 : 0), mix(.16 + .16 * age + .3 * Math.max(0, l) * am * 1.6, 1.5 + .3 * l, r), mix(.12, .42 + .2 * l, r)); fist(s, mix(.42, 1.2, r)); set(s < 0 ? B.CLL : B.CLR, 0, -s * .1 * w * (.4 + r), 0); }
    if (low) { arm(1, .5 - .2 * sw, .2, 1.3); arm(-1, .5 + .2 * sw, .2, 1.3); }
    const lb = p.limp ? .12 * Math.max(0, mid) : 0, st = K.stoop || 0, tr = clamp(o.yv * v * .035, -.22, .22); set(B.PEL, roll + tr, yaw - o.rel, -.03 - .05 * r); set(B.CHEST, lb - roll * 1.3 + tr * .4, -yaw * 2.1 + o.rel, -mix(.03 + .02 * v, .24, r) - st - .5 * low - lb); set(B.HEAD, -roll * .3 - tr, yaw * 1.05 + clamp(o.yv * .1, -.35, .35), mix(.03, .16, r) + st * .85 + .42 * low + .018 * Math.cos(12.5664 * (f - .1)) + hold); return sw;
  }
  // standing about: his weight on one leg and then the other, feet where he left them, shuffling round when he turns
  function stand(p, o, K, t, dt, sd, full) {
    const st = K.stoop || 0, br = Math.sin(t * 1.7 + sd), age = o.old, slow = Math.sin(t * .19 + sd * 3) + .5 * Math.sin(t * .43 + sd), w = clamp(slow * 2.2, -1, 1), wd = (K.f.male ? .104 : .082) + .02 * age, F = o.yaw, onG = full && !(p.z > 2) && p.x < inside, gy = onG ? groundH(p.x, p.y) : 0; o.latw += (w - o.latw) * Math.min(1, dt * 2.5); const W = o.latw;
    const turn = Math.min(1, Math.abs(o.yv) / 1.6); if (turn > .12) o.step += dt * 2.1; else o.step = 0; const lat = .038 * W, roll = -.055 * W; let lo = 9; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; o['dh' + i] = onG ? slope(o, p, s, .0, F, gy) : 0; lo = Math.min(lo, o['dh' + i]); }
    const hj = .912 - .006 * Math.abs(W) - .02 * age + lo + (p.crouch ? -.33 : 0); o.hh = hj; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, free = Math.max(0, -W * s), lift = turn * .07 * Math.max(0, Math.sin(o.step * 6.2832 + i * Math.PI)), x = p.crouch ? (i ? .14 : -.2) : (i ? .02 : -.025) + free * .05; reach(s, x, hj + s * .088 * -roll - .082 - lift - o['dh' + i] - (p.crouch && !i ? .1 : 0), Math.atan((wd - .088 - s * lat) / .83), p.crouch && !i ? -.75 : -lift * 2, roll, -s * (.16 + free * .2)); }
    o.lat = lat; o.stepH = hj + .035; set(B.PEL, roll, .04 * W, 0); set(B.CHEST, -roll * 1.5, .07 * Math.sin(t * .35 + sd) - .05 * W, -.015 + br * .012 - st - (p.crouch ? .5 : 0)); set(B.HEAD, -roll * .4, 0, st * .8 + .02 * Math.sin(t * .31 + sd) + (p.crouch ? .42 : 0));
    for (const s of [-1, 1]) { arm(s, .03 + br * .012 + .05 * age, .09 + .035 * Math.max(0, W * s), .2 + .06 * Math.sin(t * .27 + sd + s) + .12 * age, .14); fist(s, .4 + .08 * Math.sin(t * .5 + s)); set(s < 0 ? B.CLL : B.CLR, -s * .012 * br, 0, 0); } if (p.crouch) for (const s of [-1, 1]) arm(s, .55, .12, 1.15, .25);
  }
  // what they do with their hands when nobody's asked them to do anything. Which one it is changes every so often
  const IDLES = ['', 'fold', 'hips', 'pocket', 'clasp', 'behind', 'chin', 'neck'];
  function idles(kind, o, K, t, sd) {
    const q = Math.sin(t * .7 + sd), bel = K.belly || 0;
    if (kind === 'fold') { arm(1, .52 + bel, .02, 1.62, 1.12); arm(-1, .44 + bel, .02, 1.74, 1.05); fist(1, .5); fist(-1, .9); wrist(1, .2); A[B.CHEST * 3 + 2] += .03; }
    else if (kind === 'hips') { for (const s of [-1, 1]) { arm(s, -.32, .72, 1.42, .98); wrist(s, -.55, .5); fist(s, .55); } A[B.CHEST * 3 + 2] += .05; }
    else if (kind === 'pocket') for (const s of [-1, 1]) { arm(s, -.2, .24, .62, .42); fist(s, .5); }
    else if (kind === 'clasp') { arm(1, .26 + bel, .02, .72, .98); arm(-1, .24 + bel, .02, .74, 1.0); fist(1, .7); fist(-1, .6); }
    else if (kind === 'behind') { arm(1, -.52, .1, .55, -.85); arm(-1, -.52, .1, .6, -.85); A[B.CHEST * 3 + 2] += .04; }
    else if (kind === 'chin') { arm(1, .74, .02, 2.15, .52); fist(1, 1.0, .3); arm(-1, .42 + bel, .02, 1.5, 1.15); A[B.HEAD * 3 + 2] -= .06; A[B.HEAD * 3] += .08 * q; }
    else if (kind === 'neck') { const u = Math.sin(t * 6) * .05; arm(1, 2.2, .85, 2.25 + u, .3); fist(1, .8); A[B.HEAD * 3 + 2] -= .16; A[B.HEAD * 3] += .12; }
    else if (kind === 'smoke') { const u = clamp((Math.sin(t * .62 + sd) - .45) * 4, 0, 1), e = ease(u); arm(1, .22 + .52 * e, .14 + .1 * e, 1.0 + 1.22 * e, .2 + .42 * e); fist(1, .55, .8); wrist(1, .1, 0, .2 * e); arm(-1, .2, .02, 1.3, 1.0); A[B.HEAD * 3 + 2] += .04 * e + (Math.sin(t * .62 + sd - .9) > .8 ? .14 : 0); o.puffOut = !u && Math.sin(t * .62 + sd - .9) > .8 ? 1 : 0; }
  }
  // talking with his hands: a few beats of this and a few of that, bigger if he's shouting
  function talk(p, o, K, t, sd, hot, one) {
    const b = t * 1.05 + sd * 5, n = Math.floor(b), u = b - n, j = hash(n * 13 + o.i, 5), m = ease(Math.min(1, Math.min(u, 1 - u) * 3.4)), g = (.75 + .5 * hot) * m, f = Math.sin(t * (6 + 3 * hot) + sd), f2 = Math.sin(t * 4.1 + sd * 2), side = j < .5 ? 1 : -1;
    for (const s of [-1, 1]) { if (one && s > 0) continue; const k = s === side || j > .62 ? 1 : .3; if (j < .3 || j > .86) { arm(s, .1 + .48 * g * k + .06 * f * g, .1 + .16 * g * k, .32 + 1.12 * g * k + .16 * f * g, .2 - .5 * g * k); wrist(s, -.55 * g * k, -.9 * g * k); fist(s, .3); } else if (j < .55) { arm(s, .1 + .66 * g * k, .1, .35 + 1.18 * g * k + .24 * f * g * k, .3 * g); fist(s, k > .5 ? 1.15 : .4, .3); A[(s < 0 ? B.FIL : B.FIR) * 3] *= .55; } else if (hot > .4) { arm(s, .1 + 2.0 * g * k, .12 + .38 * g * k + .1 * f * g, .4 + .55 * g, .1); fist(s, .2); wrist(s, .25 * f * g); } else { arm(s, .1 + .4 * g * k, .12 + .3 * g * k, .35 + 1.0 * g * k, .1 + .3 * f2 * g); wrist(s, -.4 * g * f2, -.5 * g); fist(s, .25); } }
    A[B.HEAD * 3] += .05 * f2; A[B.HEAD * 3 + 1] += .1 * Math.sin(t * 1.3 + sd); A[B.HEAD * 3 + 2] += .05 * f * (.5 + hot) + .03; A[B.CHEST * 3 + 2] -= .05 * hot; A[B.CHEST * 3 + 1] += .08 * g * side;
  }

  // gone limp (game/gore-rag.js has him): the back, the head and the limbs are where it says, and the hands, the face and the coat go with them
  const LIMP = new Uint8Array(NB); for (const b of [B.PEL, B.ABD, B.CHEST, B.NECK, B.HEAD, B.CLL, B.CLR, B.ARL, B.ARR, B.FOL, B.FOR, B.THL, B.THR, B.SHL, B.SHR, B.FTL, B.FTR]) LIMP[b] = 1;
  function limp(p, o, row, t, dt, q) {
    const r = p.rag, m = r.m, dead = p.dead, out = dead || p.gore && p.gore.life < 50 || !r.on, f = r.on && !dead ? Math.sin(t * 9 + o.seed * 6) * .3 : 0, P = B.PEL * 12; A.fill(0); fist(1, .34 + f + .1 * o.seed); fist(-1, .5 - f - .2 * o.seed); wrist(1, .25, .3); wrist(-1, .35, -.2); set(B.TOL, 0, 0, .12); set(B.TOR, 0, 0, .12);
    const th = b => { const w = b * 12, x = -(m[w + 1] * m[P] + m[w + 5] * m[P + 4] + m[w + 9] * m[P + 8]), y = m[w + 1] * m[P + 1] + m[w + 5] * m[P + 5] + m[w + 9] * m[P + 9]; return Math.atan2(x, y); }, a = th(B.THL), b = th(B.THR), hi = Math.max(a, b), lo = Math.min(a, b); set(B.SKF, 0, 0, hi > 0 ? hi * (hi > 1 ? .97 : .8) : hi * .5); set(B.SKB, 0, 0, lo < 0 ? lo * .8 : lo > .6 ? (lo - .6) * .9 : 0);
    o.shut = (o.shut || 0) + ((out ? 1 : 0) - (o.shut || 0)) * Math.min(1, dt * (dead ? 5 : 9)); o.mouth += ((dead ? .16 + .22 * o.seed : out ? .2 : r.on ? .9 : .3) - o.mouth) * Math.min(1, dt * 7); set(B.JAW, 0, 0, -.3 * o.mouth); set(B.LDL, 0, 0, -.68 * o.shut + (out ? 0 : .06)); A.copyWithin(B.LDR * 3, B.LDL * 3, B.LDL * 3 + 3); set(B.BROW, 0, out ? 0 : .0045, 0); o.cur.set(A); o.gx = o.gy = 0; o.look = o.lookP = 0;
    { const X = r.x, dx = X[0] + X[3] - X[33] - X[36], dy = X[2] + X[5] - X[35] - X[38], s = m[P + 4] > 0 ? 1 : -1; if (Math.abs(dx) + Math.abs(dy) > 4) o.yaw = Math.atan2(-dy * s, -dx * s); }   // (which way he'll be facing when he sits up)
    o.x = p.x; o.y = p.y; o.v = 0; o.yv = 0; o.key = ''; o.h = .95; o.latc = 0; o.puffOut = 0; bones(p, o, o.K, row, q, t, PV, m); o.grip.seen = -9;
  }
  function person(p, o, row, t, dt, player, q) {
    if (p.rag && p.rag.pv) return limp(p, o, row, t, dt, q);
    const K = o.K, dx = p.x - o.x, dy = p.y - o.y, moved = Math.hypot(dx, dy), jump = moved > 60 + dt * 500, near = q === 0, full = q < 2; o.x = p.x; o.y = p.y; o.dt = dt;
    if (dt > 0) o.v += ((jump ? 0 : moved / dt) - o.v) * Math.min(1, dt * 10);
    const down = p.state === 'down', fly = p.state === 'fly', free = !down && !fly, pose = p.body || p.pose, whole = free && WHOLE[pose] ? pose : null, hands = free && !whole && (HANDS[pose] ? pose : K.instr && !pose && !(p.up > 0) && o.v < 30 ? 'play' : null), walking = free && !whole && p.wait <= 0, running = walking && o.v > 62 * (K.H / 1.75), angry = p.angry > 0, say = !!p.say, hop = p.jump > 0, up = down && p.downT < .5, sd = o.seed * 6.28;
    const base = fly ? 'fly' : up ? 'up' : down ? 'down' : whole || (p.air ? 'air' : hop ? 'hop' : angry ? 'angry' : walking ? 'go' : say ? 'say' : 'stand'); o.r += ((running ? 1 : 0) - o.r) * Math.min(1, dt * 7); if (base !== 'go') o.r *= .8;
    let idle = ''; if (base === 'stand' && !hands && !p.crouch && !(p.up > 0) && !p.item && !p.me && !p.umb) { const n = Math.floor(t / 9 + o.seed * 40), k = hash(n * 7 + o.i, 91); idle = K.prop === 'cig' ? 'smoke' : K.prop ? '' : K.face === 'priest' ? (k < .5 ? 'clasp' : 'behind') : K.idle ? (k < .7 ? IDLES[K.idle] : k < .85 ? 'chin' : '') : k < .45 ? '' : IDLES[1 + Math.floor((k - .45) / .55 * 7)]; }
    const key = base, now1 = (hands ? base + hands : base) + idle + (p.crouch && free ? 'c' : '');
    if (now1 !== o.key) { o.from.set(o.cur); o.qf.copy(o.qt); o.hf = o.h; o.latf = o.latc || 0; o.T = { fly: .12, down: .22, up: .4, angry: .35, hop: .1, air: .12, climb: .1, roll: .09, swim: .3, sit: .35, go: .24, lie: .4 }[base] || (idle ? .7 : .3); o.k = o.key === '' ? 1 : 0; o.key = now1; o.hop = 0; o.roll = 0; o.lean = 0; }
    o.k = Math.min(1, o.k + dt / o.T); const e = ease(o.k);
    // which way they face: where they're going, or at whoever's to blame
    let want = o.yaw; const blame = (angry || say || hop) && !walking ? p.hitBy || p.fleeC || player : null, goes = Math.atan2(dy, dx), going = walking && moved > .02 && !jump, y0 = o.yaw;
    if (p.face !== undefined && !fly) want = p.face; else if ((walking || fly) && moved > .02 && !jump) want = goes; else if (blame && blame !== p) want = Math.atan2(blame.y - p.y, blame.x - p.x);
    o.yaw += wrap(want - o.yaw) * Math.min(1, dt * (fly ? 20 : p.me ? 14 : 7)); if (dt > 0) o.yv += (clamp(wrap(o.yaw - y0) / dt, -6, 6) - o.yv) * Math.min(1, dt * 9);
    let rel = going && p.face !== undefined ? wrap(goes - p.face) : 0, dir = 1; if (Math.abs(rel) > 1.75) { rel = wrap(rel + Math.PI); dir = -1; } o.rel += (clamp(rel, -1.3, 1.3) - o.rel) * Math.min(1, dt * 9);
    // ---- the pose
    A.fill(0); const br = Math.sin(t * 1.7 + sd), st = K.stoop || 0; let shout = 0, lie = 0, hop0 = 0, tall = 0, lat = 0, shut = 0, sw = 0, brow = 0;
    const bagR = K.prop && K.prop !== 'phone' && K.prop !== 'cig', bagOut = K.prop === 'board' ? .34 : .16, busy = p.item || hands;
    if (whole) { tall = wholePose(whole, p, o, K, t, sd); if (whole === 'lie') { lie = 1; shut = 1; } if (whole === 'swim' && p.flail) shout = 1; for (const s of [-1, 1]) if (whole !== 'lean') fist(s, whole === 'climb' || whole === 'roll' ? 1.1 : whole === 'cower' ? .3 : whole === 'dance' ? .7 : .35); if (whole === 'cower') { shut = .8; brow = 1; } if (HURT[whole]) { brow = 1; shout = say ? -1 : .25; if (whole === 'beg') { fist(1, .12); fist(-1, .12); } } if (whole === 'sit') { const k = p.body ? p.bodyT ?? 1 : p.poseT ?? 1; for (const s of [-1, 1]) { arm(s, .5 * k, .06, .2 + .62 * k, .26 * k); wrist(s, .1, .5); } } if (whole === 'lean') { fist(1, K.prop ? K.prop === 'cig' ? .55 : 1 : .5); if (say) shout = -1; } if (say && whole === 'sit') shout = -1; if (whole === 'winded') shout = .5 + .4 * Math.sin(t * 6.4); if (whole === 'climb' && !tall) tall = .95; }
    else if (key === 'go') {
      sw = go(p, o, K, t, dt, moved, dir, jump, full); tall = o.stepH; lat = o.lat; const run = o.r > .5;
      if (run && o.idle === 0 && !p.roam && !hands) { arm(1, 2.6 + .3 * Math.sin(t * 17), .35 + .3 * Math.sin(t * 13 + 1), .5); arm(-1, 2.6 + .3 * Math.sin(t * 15 + 2), .35 + .3 * Math.sin(t * 14), .5); fist(1, .1); fist(-1, .1); }   // run, arms in the air
      if (!run && K.prop === 'cup') { arm(1, .25, .1, 1.45, .2); fist(1, 1.0); } else if (!run && K.prop === 'stick') { arm(1, .22 + .22 * sw, .14, .4); fist(1, 1.3); } else if (!run && K.prop === 'phone') { arm(1, .5, .06, 1.7, .35); fist(1, .9); A[B.HEAD * 3 + 2] -= .3; } else if (!run && bagR) { arm(1, .05 * sw, bagOut, .12); fist(1, 1.4); }
      if (run) { shout = p.me ? (p.puffed > .7 ? .7 : .12) : hands ? .2 : .8; brow = p.me ? 0 : 1; } if (say && !run && !hands && !p.crouch) { talk(p, o, K, t, sd, .3, bagR || K.prop); shout = -1; }
    } else if (key === 'stand' || key === 'say') {
      stand(p, o, K, t, dt, sd, full); tall = o.stepH; lat = o.lat; const u = Math.max(0, Math.sin(t * .4 + sd) - .8);
      if (K.prop === 'phone') { arm(1, .5, .06, 1.82, .4); arm(-1, .3, .06, 1.2, .8); fist(1, .95); A[B.HEAD * 3 + 2] -= .36; } else if (K.prop === 'cup') { arm(1, .25 + u * 2.4, .1, 1.45 + u * 3, .3); fist(1, 1.0); } else if (K.prop === 'stick') { arm(1, .3, .2, .3); fist(1, 1.35); } else if (bagR) { arm(1, .05, bagOut, .1); fist(1, 1.4); }
      if (idle) idles(idle, o, K, t, sd); if (key === 'say' && !p.crouch) { const hot = p.flee > 0 || /!/.test(p.say.text || '') ? 1 : .15; if (!busy) talk(p, o, K, t, sd, hot, K.prop); shout = -1; brow = hot > .5 ? -.6 : .3; } else if (say) shout = -1;
    } else if (key === 'angry') {
      stand(p, o, K, t, dt, sd, full); tall = o.stepH; lat = o.lat; set(B.CHEST, 0, .12 * Math.sin(t * 8), -.14 - st * .5); set(B.HEAD, .06 * Math.sin(t * 15), 0, .1 + st * .4); shout = -1; brow = -1;
      const f = Math.sin(t * 13), g = .5 + .5 * Math.sin(t * 2.1 + sd); arm(1, 1.75 + .5 * g + .12 * f, .3 + .2 * g, .95 + .4 * f, .1); fist(1, 1.4); if (o.idle === 1) { arm(-1, 1.35, .35, .55 + .3 * Math.sin(t * 9), .1); fist(-1, .2); wrist(-1, -.5, -.8); } else { arm(-1, -.32, .72, 1.42, .98); wrist(-1, -.5, .5); fist(-1, .6); }   // shaking a fist, the other on the hip
    } else if (key === 'air') {   // off the ground: knees up on the way up, reaching for it on the way down
      const dn = clamp(.5 - (p.vz || 0) / 380, 0, 1), f = Math.sin(t * 15); leg(1, .95 - .75 * dn, 1.15 - .85 * dn, .08, -.35); leg(-1, .1 + .2 * dn, .85 - .55 * dn, .1, -.35); arm(1, 1.0 - .4 * dn, .5 + .65 * dn + .1 * f, .6 - .2 * dn); arm(-1, .5 - .1 * dn, .5 + .65 * dn - .1 * f, .7 - .3 * dn); fist(1, .3); fist(-1, .3); set(B.CHEST, 0, 0, -.14 - st); set(B.HEAD, 0, 0, st * .6 + .1 - .35 * dn); if (p.vz < -330) { shout = 1; arm(1, 2.2, .7 + .4 * f, .4); arm(-1, 2.2, .7 - .4 * f, .4); }
    } else if (key === 'hop') { shout = 1; brow = 1; arm(1, 2.3, .8, .5); arm(-1, 2.3, .8, .5); leg(1, .35, .7, .15, -.2); leg(-1, .1, .5, .15, -.2); set(B.HEAD, 0, 0, .15); hop0 = Math.sin(clamp(p.jump / .6, 0, 1) * Math.PI) * .7; }
    else if (key === 'fly') { shout = 1; brow = 1; const f = t * 12 + sd;
      arm(1, .5 * Math.sin(f), 1.75 + .5 * Math.sin(f * 1.1), .35); arm(-1, .5 * Math.sin(f + 2), 1.75 + .5 * Math.sin(f * .9 + 1), .35); leg(1, .7 * Math.sin(f * .9), .5 + .4 * Math.sin(f), .4, -.4); leg(-1, .7 * Math.sin(f * .9 + 2.6), .5 + .4 * Math.sin(f + 2), .4, -.4); set(B.HEAD, 0, .2 * Math.sin(f), .2); set(B.CHEST, .1 * Math.sin(f * .7), .2 * Math.sin(f * .8), .1);
    } else if (key === 'down') { lie = p.lieA > 0 ? 1 : -1; shut = 1; shout = .25; const w = Math.sin(t * 3 + sd) * .06, j = o.seed * .5;   // (no two in the same heap)
      if (lie > 0) { arm(1, .15, 1.35 - j, .5 + w); arm(-1, .1, .8 + j, 1.2, .2); leg(1, .75 + w - j, 1.25 - j, .12, .2); leg(-1, .0, .06 + j * .5, .28, -.5); set(B.HEAD, 0, .35 + w * 2 - j, .05); set(B.CHEST, 0, .12 * (j - .2), .04); }
      else { arm(1, -.05, 2.3 - j, .4); arm(-1, -.05, 1.1 + j, .7, 1); leg(1, .02, .1 + j, .2, -.9); leg(-1, .1, .7 + w * 3 - j, .3, -.9); set(B.HEAD, 0, 1.1, .1); set(B.CHEST, 0, 0, .05); }
    } else { leg(1, 1.75, 2.2, .18, .35); leg(-1, 1.5, 2.25, .18, .5); arm(1, .75, .2, .25); arm(-1, .9, .25, .4); set(B.CHEST, 0, 0, -.55); set(B.HEAD, .25 * Math.sin(t * 9), 0, .3); }   // getting up: a crouch, shaking the head
    if (hands) { handsOn(hands, p, K, t, sd, key === 'go' ? sw : 0, key === 'go' && o.r > .5); fist(1, hands === 'aim' || hands === 'hold' || hands === 'haul' ? 1.35 : hands === 'drink' ? 1.05 : hands === 'phone' ? .9 : hands === 'point' ? .15 : hands === 'wave' ? .05 : .5); fist(-1, hands === 'aim' || hands === 'hold' ? (p.grip === 1 ? .5 : 1.1) : hands === 'haul' ? 1.35 : .5); if (hands === 'point') { A[B.FIR * 3] = .1; A[B.FJR * 3] = .1; A[B.TMR * 3] = .6; } } else if (p.item && p.item !== 'fists') fist(1, 1.35);
    if (p.puffed > .15 && !whole && !fly && !lie) { const h = p.puffed * Math.sin(t * (4 + 4 * p.puffed)); A[B.CHEST * 3 + 2] += -.07 * p.puffed + .055 * h; A[B.HEAD * 3 + 2] += .05 * p.puffed - .04 * h; shout = Math.max(shout, .3 + .3 * h); }   // out of breath
    const sg = p.stagAt !== undefined && !fly && !lie ? 1 - (t * 1000 - p.stagAt) / 520 : 0;
    if (sg > 0 && sg <= 1) { const u = sg * Math.sin(sg * 9 + 1); A[B.CHEST * 3] += .4 * u; A[B.CHEST * 3 + 2] += .5 * sg; A[B.HEAD * 3] -= .3 * u; if (!hands) { arm(1, .7 * sg, 1.5 * sg, .5); arm(-1, .4 * sg, 1.3 * sg, .7); } o.k = 1; shout = 1; }   // knocked off his stride
    if (p.umb && !hands && !fly && !lie && !whole) { arm(1, .42 + .03 * Math.sin(t * 1.3 + sd), .1, 1.95, .1); fist(1, 1.35); }   // an umbrella (game/world.js draws it, in his hand)
    if (p.swing > 0 && p.item && p.item !== 'fists' && !fly && !lie) { const j = ease(Math.min(1, (.34 - p.swing) / .34)), b = Math.sin(j * Math.PI); arm(1, 2.55 - 2.0 * j, .3 - .35 * j, .75 - .6 * j, .25); arm(-1, 2.35 - 1.75 * j, -.05, .95 - .55 * j, .6); fist(1, 1.35); fist(-1, 1.2); set(B.CHEST, 0, .6 - 1.15 * j, .16 - .45 * j); set(B.HEAD, 0, -.3 + .5 * j, 0); A[B.PEL * 3 + 1] += .15 * b; o.k = Math.max(o.k, .8); brow = -1; }   // two hands on it, and down
    else if (p.swing > 0 && !fly && !lie) { const j = Math.sin(Math.min(1, (.34 - p.swing) / .34) * Math.PI), s = p.hand || 1; arm(s, .5 + 1.1 * j, .08, 1.7 * (1 - j)); arm(-s, .55, .1, 1.8); fist(s, 1.5); fist(-s, 1.4); set(B.CHEST, 0, s * .45 * j, -.1 - .12 * j); set(s < 0 ? B.CLL : B.CLR, 0, s * .3 * j, 0); o.k = 1; brow = -1; }   // a dig
    if (p.up > 0 && !fly && !lie) { for (const s of [-1, 1]) { arm(s, 2.9, .25, .25 + .1 * Math.sin(t * 3 + s)); fist(s, .1); } brow = 1; }   // hands up
    // shoulders go up with the arms, and the skirt of a coat goes with the legs
    for (const s of [-1, 1]) { const a = (s < 0 ? B.ARL : B.ARR) * 3, f = Math.abs(A[a + 2]), u = sm(1.3, 2.9, f) * .34 + sm(.5, 1.8, Math.abs(A[a])) * .22; A[(s < 0 ? B.CLL : B.CLR) * 3] -= s * u; }
    { const l = A[B.THL * 3 + 2], r = A[B.THR * 3 + 2], a = Math.max(l, r), b = Math.min(l, r); set(B.SKF, 0, 0, a > 0 ? a * (a > 1 ? .97 : .8) : a * .5); set(B.SKB, 0, 0, b < 0 ? b * .8 : b > .6 ? (b - .6) * .9 : 0); }
    // ---- the face
    if (q < 2) {
      const at = p.lookAt || (!p.me && player && player !== p ? player : null); let ly = 0, lp = 0, on = 0; if (at && !lie && !fly) { const ax = at.x - p.x, ay = at.y - p.y, d = Math.hypot(ax, ay), a = wrap(Math.atan2(ay, ax) - o.yaw); if (d < (p.lookAt || say || angry ? 400 : 150 + 60 * Math.sin(t * .3 + sd)) && Math.abs(a) < 1.6) { on = 1; ly = -clamp(a, -1.05, 1.05); lp = clamp((groundH(at.x, at.y) - groundH(p.x, p.y)) / Math.max(30, d), -.4, .4); } }
      if (!on && base === 'stand' && !(K.prop === 'phone')) { const n = Math.floor(t * .28 + sd), h = hash(n * 5 + o.i, 17); ly = h < .45 ? 0 : (h - .72) * 2.6; } if (hands === 'aim' || whole && whole !== 'sit' && whole !== 'lean' || key === 'go' && o.r > .5) ly = 0; const g = Math.min(1, dt * 5); o.look += (ly - o.look) * g; o.lookP += (lp - o.lookP) * g;
      A[B.HEAD * 3 + 1] += o.look * .72; A[B.CHEST * 3 + 1] += o.look * .12; A[B.HEAD * 3 + 2] += o.lookP; const bt = t * (.19 + .1 * o.seed) + o.seed * 9, bl = bt - Math.floor(bt), sac = hash(Math.floor(t * 1.7 + sd * 4), o.i); o.gx = clamp((ly - o.look) * -.6 + (sac - .5) * (on ? .08 : .3), -.4, .4); o.gy = (hash(Math.floor(t * 1.3 + sd), o.i + 9) - .55) * .14 + (K.prop === 'phone' && !walking ? -.25 : 0);
      if (shout < 0) { const a = Math.sin(t * 13 + sd), b = Math.sin(t * 7.3 + sd * 2), c = Math.sin(t * 2.1 + sd); shout = clamp(.32 + .34 * a + .22 * b + .16 * c, 0, 1) * (/!/.test(p.say?.text || '') || angry ? 1 : .62); } if (p.mouth !== undefined && p.mouth !== null) shout = p.mouth; o.mouth += (Math.max(0, shout) - o.mouth) * Math.min(1, dt * 22);
      const lid = Math.max(shut, p.shutEyes ? 1 : 0, bl < .035 ? Math.sin(bl / .035 * Math.PI) : 0, o.gy < -.2 ? .4 : 0); set(B.JAW, 0, 0, -.3 * o.mouth); set(B.LDL, 0, 0, -.68 * lid - (brow < 0 ? .1 : brow > 0 ? -.08 : 0) + o.gy * .35); A.copyWithin(B.LDR * 3, B.LDL * 3, B.LDL * 3 + 3); set(B.BROW, 0, brow > 0 ? .0045 * brow : .0035 * brow, 0);
    }
    const E1 = o.cur, F0 = o.from, nn = FACE0 * 3; if (e < 1) for (let k = 0; k < NB * 3; k++) E1[k] = k >= nn && k < nn + 12 ? A[k] : F0[k] + (A[k] - F0[k]) * e; else E1.set(A);
    // ---- the hips: how high (so the lower foot is on the ground), and which way up
    const rc = (h, s) => .415 * Math.cos(E1[h * 3 + 2]) + .418 * Math.cos(E1[h * 3 + 2] + E1[s * 3 + 2]);
    if (fly) { Q.setFromAxisAngle(Y, -o.yaw).multiply(Q2.setFromAxisAngle(Zx, -p.rot)).multiply(Q2.setFromAxisAngle(Y, sd + p.rot * .3)); }
    else { Q.setFromAxisAngle(Y, -o.yaw); if (lie) { Q.multiply(Q2.setFromAxisAngle(Zx, lie * Math.PI / 2)); if (!(p.z > 2)) Q.premultiply(tiltTo(p.x, p.y, 7)); }
      else if (whole === 'swim' || whole === 'crawl') Q.multiply(Q2.setFromAxisAngle(Zx, -o.lean)).multiply(Q2.setFromAxisAngle(Y, o.roll)); else if (whole === 'roll') Q.multiply(Q2.setFromAxisAngle(Zx, -(p.bodyT ?? p.poseT ?? 0) * 12.566)); }
    const hgt = fly ? .95 : tall ? tall : lie ? .13 + (K.belly || 0) * (lie < 0) : Math.max(rc(B.THL, B.SHL), rc(B.THR, B.SHR)) + .117 + hop0 + (o.hop || 0);
    if (e < 1) { o.qt.copy(o.qf).slerp(Q, e); o.h = o.hf + (hgt - o.hf) * e; o.latc = o.latf + (lat - o.latf) * e; } else { o.qt.copy(Q); o.h = hgt; o.latc = lat; }
    bones(p, o, K, row, q, t, { key, walking, lie, fly, pose, whole });
    if (o.puffOut && puff && o.d < 420 && t > (o.puffT || 0)) { o.puffT = t + .16; const S = o.S, w = B.HEAD * 12, X = .11, Y = 1.565; puff(S[w] * X + S[w + 1] * Y + S[w + 3], S[w + 8] * X + S[w + 9] * Y + S[w + 11], S[w + 4] * X + S[w + 5] * Y + S[w + 7] - groundH(p.x, p.y)); } if (idle !== 'smoke' && whole !== 'lean') o.puffOut = 0;
  }
  const PV = { key: '', walking: false };
  // ---- on a bike (or a quad): Dezzie himself, in whatever he has on, where the racing game's rider would be. v: the bike's model, from buildCar
  // (its rider says where the seat, the pegs and the grips are: real/bikes.js). Null, or anything with a roof: he's not out there to be seen
  const RD = { x: 0, y: 0, z: 0, me: true, body: null }, hipW = new THREE.Vector3(), sclW = new THREE.Vector3(), hd = new THREE.Vector3();
  function ride(p, v, c) {
    const o = rigOf.get(p); if (!o) return; const r = v && c && (v.rider && v.rider.seat ? v.rider : c.parts && c.parts.sat), m = r && r.seat && c && c.driver === 'dezzie' ? r.mesh : null; if (!m) { if (o.bike) { o.bike = null; o.key = ''; } return; } if (o.bike !== v) { o.bike = v; o.sat = r; o.car = c; o.key = ''; } m.visible = false;
  }
  // an arm whose fist goes to a spot (metres from the shoulder, in the chest's own frame)
  function grab(s, x, y, z) { const a = .28, b = .335, D = clamp(Math.hypot(x, y, z), .2, a + b - .004), f = Math.asin(clamp(x / D, -1, 1)), be = Math.acos(clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1)), el = Math.PI - Math.acos(clamp((a * a + b * b - D * D) / (2 * a * b), -1, 1)); set(s < 0 ? B.ARL : B.ARR, Math.atan2(-z, -y), 0, f - be); set(s < 0 ? B.FOL : B.FOR, 0, 0, el); fist(s, 1.4); }
  function riding(p, o, row, t, dt, q) {
    const m = o.sat.mesh, c = o.car, S = o.sat.seat, K = o.K, s = o.s; m.updateWorldMatrix(true, false); m.matrixWorld.decompose(hipW, o.qt, sclW); const u = sclW.x / s, go = Math.min(1, Math.abs(c.speed || 0) / 500), tk = o.tuck = (o.tuck || 0) + ((c.boosting ? 1 : 0) - (o.tuck || 0)) * Math.min(1, dt * 4), ln = (S.a0 + S.a1) * .62 + .1 * go + .4 * tk + (p.slump ? .42 : 0); hipW.set(S.hip[0], S.hip[1], S.hip[2]).applyMatrix4(m.matrixWorld);
    A.fill(0); const st = K.stoop || 0, bump = .012 * go * Math.sin(t * 21); set(B.CHEST, 0, 0, -ln + bump); set(B.HEAD, 0, clamp(-(c.steer || 0) * .3, -.4, .4), ln * .75 + .06 - bump);
    // where the shoulders have got to, leaning like that: up the back in two bends, the same ones as in bones()
    const P = o.pv, a1 = -ln * .5, c1 = Math.cos(a1), s1 = Math.sin(a1), c2 = Math.cos(-ln), s2 = Math.sin(-ln), ax = P[B.ABD][0], ay = P[B.ABD][1] - .95, bx = P[B.CHEST][0] - P[B.ABD][0], by = P[B.CHEST][1] - P[B.ABD][1], dx = P[B.ARR][0] - P[B.CHEST][0], dy = P[B.ARR][1] - P[B.CHEST][1], sx = ax + bx * c1 - by * s1 + dx * c2 - dy * s2, sy = ay + bx * s1 + by * c1 + dx * s2 + dy * c2, tn = -(c.steer || 0) * (c.bike ? .4 - .3 * Math.min(1, Math.abs(c.speed || 0) / 300) : .45) * S.turn, ct = Math.cos(tn), sn = Math.sin(tn);
    for (const k of [-1, 1]) {
      const H = k < 0 && S.handL || S.hand, hz = k < 0 && S.handL ? H[2] : H[2] * k, gx = S.piv[0] + (H[0] - S.piv[0]) * ct + hz * sn, gz = -(H[0] - S.piv[0]) * sn + hz * ct, X = (gx - S.hip[0]) * u - sx, Yy = (H[1] - S.hip[1]) * u + .015 - sy, Zz = (gz - S.hip[2]) * u - k * P[B.ARR][2]; grab(k, X * c2 + Yy * s2, -X * s2 + Yy * c2, Zz);
      const F = k < 0 && S.footL || S.foot, fz = ((k < 0 && S.footL ? F[2] : F[2] * k) - S.hip[2]) * u; reach(k, (F[0] - S.hip[0]) * u - .05, (S.hip[1] - F[1]) * u - .06, Math.atan((Math.abs(fz) - .088) / .5) + (S.knee || 0) * .25, -.1, 0, -k * .15);
    }
    { const l = A[B.THR * 3 + 2]; set(B.SKF, 0, 0, l * .9); set(B.SKB, 0, 0, l * .3); } const bt = t * .23, bl = bt - Math.floor(bt); set(B.LDL, 0, 0, -.68 * (bl < .035 ? Math.sin(bl / .035 * Math.PI) : .2)); A.copyWithin(B.LDR * 3, B.LDL * 3, B.LDL * 3 + 3);
    if (p.slump) { for (const k of [-1, 1]) { arm(k, .5 + ln, .12, .25); fist(k, .5); } set(B.HEAD, .2, .3, -.5); set(B.LDL, 0, 0, -.68); set(B.LDR, 0, 0, -.68); }
    else if (p.up > 0 || c.arm > 0) { arm(-1, 2.5, .5, .4 + .3 * Math.sin(t * 14)); fist(-1, .1); }
    o.cur.set(A); o.latc = 0; o.gx = clamp((c.steer || 0) * .25, -.3, .3); o.gy = 0; RD.x = hipW.x; RD.y = hipW.z; RD.z = 0; RD.item = p.item; RD.lost = p.lost; RD.gore = p.gore; o.h = (hipW.y - groundH(RD.x, RD.y)) / s; bones(RD, o, K, row, q, t, PV);
  }
  // ---- bones to matrices. Each one's S takes a point of the body at rest straight to where it is in the world
  function bones(p, o, K, row, q, t, W, held = null) {
    const S = o.S, E1 = o.cur, pv = o.pv, s = o.s, gy = groundH(p.x, p.y) + p.z, z = o.qt, xx = z.x * 2, yy = z.y * 2, zz = z.z * 2, lost = p.lost, far = q === 2, g0 = p.gore, mx = !held && g0 && g0.mix > 0 && g0.from2 ? g0.mix * g0.mix * (3 - 2 * g0.mix) : 0, F0 = mx ? g0.from : null;
    RM[0] = (1 - yy * z.y - zz * z.z) * s; RM[1] = (xx * z.y - zz * z.w) * s; RM[2] = (xx * z.z + yy * z.w) * s; RM[3] = (xx * z.y + zz * z.w) * s; RM[4] = (1 - xx * z.x - zz * z.z) * s; RM[5] = (yy * z.z - xx * z.w) * s; RM[6] = (xx * z.z - yy * z.w) * s; RM[7] = (yy * z.z + xx * z.w) * s; RM[8] = (1 - xx * z.x - yy * z.y) * s;
    const RX = p.x, RY = gy + o.h * s, RZ = p.y, l = o.latc;
    for (let n = 0; n < NB; n++) {
      const b = ORDER[n], i = b * 3, w = b * 12, P = pv[b], px = P[0], py = P[1], pz = P[2]; let ex = E1[i], ey = E1[i + 1], ez = E1[i + 2], sc = 1, ty = 0, a0, a1, a2, a3, a4, a5, a6, a7, a8, tx, tyy, tz;
      if (far && n >= 30 || q === 1 && b === B.BROW) { S.copyWithin(w, B.HEAD * 12, B.HEAD * 12 + 12); continue; }
      if (b === B.ABD) { ex += E1[3] * .45; ey += E1[4] * .4; ez += E1[5] * .5; } else if (b === B.CHEST) { ex *= .55; ey *= .6; ez *= .5; } else if (b === B.NECK) { ex += E1[6] * .4; ey += E1[7] * .4; ez += E1[8] * .45; } else if (b === B.HEAD) { ex *= .6; ey *= .6; ez *= .55; sc = K.head || 1.07; } else if (b === B.BROW) { ty = ey; ey = 0; }
      if (b === 0) { a0 = RM[0]; a1 = RM[1]; a2 = RM[2]; a3 = RM[3]; a4 = RM[4]; a5 = RM[5]; a6 = RM[6]; a7 = RM[7]; a8 = RM[8]; tx = RX - a1 * .95 + a2 * l; tyy = RY - a4 * .95 + a5 * l; tz = RZ - a7 * .95 + a8 * l; }
      else { const u = PARENT[b] * 12; a0 = S[u]; a1 = S[u + 1]; a2 = S[u + 2]; tx = S[u + 3]; a3 = S[u + 4]; a4 = S[u + 5]; a5 = S[u + 6]; tyy = S[u + 7]; a6 = S[u + 8]; a7 = S[u + 9]; a8 = S[u + 10]; tz = S[u + 11]; }
      let jx = a0 * px + a1 * py + a2 * pz + tx, jy = a3 * px + a4 * py + a5 * pz + tyy, jz = a6 * px + a7 * py + a8 * pz + tz;   // the joint, in the world
      if (F0 && b === 0) { jx += (F0[0] * px + F0[1] * py + F0[2] * pz + F0[3] - jx) * mx; jy += (F0[4] * px + F0[5] * py + F0[6] * pz + F0[7] - jy) * mx; jz += (F0[8] * px + F0[9] * py + F0[10] * pz + F0[11] - jz) * mx; }
      CUT[b] = lost && lost[NAME[b]] || b && CUT[PARENT[b]] ? 1 : 0; if (held && LIMP[b] && !CUT[b]) { for (let k = 0; k < 12; k++) S[w + k] = held[w + k]; continue; }
      if (CUT[b]) { S[w] = S[w + 1] = S[w + 2] = S[w + 4] = S[w + 5] = S[w + 6] = S[w + 8] = S[w + 9] = S[w + 10] = 0; S[w + 3] = jx; S[w + 7] = jy; S[w + 11] = jz; continue; }
      let c0, c1, c2, c3, c4, c5, c6, c7, c8; { const c = Math.cos(ex), d = Math.sin(ex), e = Math.cos(ey), f = Math.sin(ey), g = Math.cos(ez), h = Math.sin(ez); c0 = e * g * sc; c1 = -e * h * sc; c2 = f * sc; c3 = (c * h + d * f * g) * sc; c4 = (c * g - d * f * h) * sc; c5 = -d * e * sc; c6 = (d * h - c * f * g) * sc; c7 = (d * g + c * f * h) * sc; c8 = c * e * sc; }
      let r0 = a0 * c0 + a1 * c3 + a2 * c6, r1 = a0 * c1 + a1 * c4 + a2 * c7, r2 = a0 * c2 + a1 * c5 + a2 * c8, r3 = a3 * c0 + a4 * c3 + a5 * c6, r4 = a3 * c1 + a4 * c4 + a5 * c7, r5 = a3 * c2 + a4 * c5 + a5 * c8, r6 = a6 * c0 + a7 * c3 + a8 * c6, r7 = a6 * c1 + a7 * c4 + a8 * c7, r8 = a6 * c2 + a7 * c5 + a8 * c8; const Pq = py - ty;
      if (F0 && LIMP[b] && F0[w + 1] ** 2 + F0[w + 5] ** 2 + F0[w + 9] ** 2 > 1) {   // getting up from wherever he was lying: turned from the one way to the other, and no shorter in between
        const z = Math.hypot(r1, r4, r7), k = mx * z / Math.hypot(F0[w + 1], F0[w + 5], F0[w + 9]), j = 1 - mx; let x0 = r0 * j + F0[w] * k, x1 = r3 * j + F0[w + 4] * k, x2 = r6 * j + F0[w + 8] * k, y0 = r1 * j + F0[w + 1] * k, y1 = r4 * j + F0[w + 5] * k, y2 = r7 * j + F0[w + 9] * k, l = Math.hypot(y0, y1, y2) || 1; y0 /= l; y1 /= l; y2 /= l; const d = x0 * y0 + x1 * y1 + x2 * y2; x0 -= y0 * d; x1 -= y1 * d; x2 -= y2 * d; l = Math.hypot(x0, x1, x2) || 1; x0 /= l; x1 /= l; x2 /= l;
        r0 = x0 * z; r3 = x1 * z; r6 = x2 * z; r1 = y0 * z; r4 = y1 * z; r7 = y2 * z; r2 = (x1 * y2 - x2 * y1) * z; r5 = (x2 * y0 - x0 * y2) * z; r8 = (x0 * y1 - x1 * y0) * z; }
      S[w] = r0; S[w + 1] = r1; S[w + 2] = r2; S[w + 3] = jx - r0 * px - r1 * Pq - r2 * pz; S[w + 4] = r3; S[w + 5] = r4; S[w + 6] = r5; S[w + 7] = jy - r3 * px - r4 * Pq - r5 * pz; S[w + 8] = r6; S[w + 9] = r7; S[w + 10] = r8; S[w + 11] = jz - r6 * px - r7 * Pq - r8 * pz;
    }
    // what's in his right hand: put away if there's something else in it; and bags, cups and sticks hang or stand upright
    if (K.prop || K.instr) { const w = B.PROP * 12, P = pv[B.PROP], jx = S[w] * P[0] + S[w + 1] * P[1] + S[w + 2] * P[2] + S[w + 3], jy = S[w + 4] * P[0] + S[w + 5] * P[1] + S[w + 6] * P[2] + S[w + 7], jz = S[w + 8] * P[0] + S[w + 9] * P[1] + S[w + 10] * P[2] + S[w + 11];
      if (p.item || held || CUT[B.PROP] || BARE[W.pose]) { for (let k = 0; k < 12; k++) S[w + k] = 0; S[w + 3] = jx; S[w + 7] = jy; S[w + 11] = jz; }
      else if (K.prop && K.prop !== 'phone' && K.prop !== 'cig' && !W.fly && !W.lie && W.key !== 'hop' && !(K.prop === 'stick' && (W.key === 'angry' || o.r > .5))) { const sw = K.prop === 'stick' ? (W.walking ? .3 * Math.cos(o.ph * 6.2832) : .06) : K.prop === 'cup' ? 0 : W.walking ? .14 * Math.cos(o.ph * 6.2832 + .8) : .02 * Math.sin(t), c = Math.cos(o.yaw), d = Math.sin(o.yaw), g = Math.cos(sw), h = Math.sin(sw); S[w] = c * g * s; S[w + 1] = -c * h * s; S[w + 2] = -d * s; S[w + 4] = h * s; S[w + 5] = g * s; S[w + 6] = 0; S[w + 8] = d * g * s; S[w + 9] = -d * h * s; S[w + 10] = c * s; S[w + 3] = jx - S[w] * P[0] - S[w + 1] * P[1] - S[w + 2] * P[2]; S[w + 7] = jy - S[w + 4] * P[0] - S[w + 5] * P[1]; S[w + 11] = jz - S[w + 8] * P[0] - S[w + 9] * P[1] - S[w + 10] * P[2]; } }
    // where his hands are, and which way the right one's pointing (out along the fingers): for what he's holding
    { const g = o.grip, w = B.HAR * 12, u = B.HAL * 12, P = pv[B.HAR], O = pv[B.HAL], x = P[0] + .018, y = P[1] - .078, z1 = P[2] - .014, z2 = O[2] + .014; g.x = S[w] * x + S[w + 1] * y + S[w + 2] * z1 + S[w + 3]; g.y = S[w + 4] * x + S[w + 5] * y + S[w + 6] * z1 + S[w + 7]; g.z = S[w + 8] * x + S[w + 9] * y + S[w + 10] * z1 + S[w + 11]; g.lx = S[u] * x + S[u + 1] * y + S[u + 2] * z2 + S[u + 3]; g.ly = S[u + 4] * x + S[u + 5] * y + S[u + 6] * z2 + S[u + 7]; g.lz = S[u + 8] * x + S[u + 9] * y + S[u + 10] * z2 + S[u + 11];
      const f = B.FOR * 12; if (S[f + 5] || S[f + 1] || S[f + 9]) { g.dx = -S[f + 1] / s; g.dy = -S[f + 5] / s; g.dz = -S[f + 9] / s; g.ux = S[f] / s; g.uy = S[f + 4] / s; g.uz = S[f + 8] / s; } g.a = o.yaw; g.seen = CUT[B.FOR] ? -9 : t; } o.seen = t;
    const d0 = row * TW * 4; data.set(S, d0); const g = d0 + (NB * 3 + 4) * 4; data[g] = o.gx; data[g + 1] = o.gy; data[d0 + (NB * 3 + 3) * 4 + 3] = p.sick || g0 && g0.pale || 0; if (g0) g0.marks(data, d0 + HURT_AT * 4);
  }
  const NAME = Object.keys(B), CUT = new Uint8Array(NB);
  function paint(o, row) {   // the colours of whoever's in that row
    const K = o.K, d = (row * TW + NB * 3) * 4, w = (k, c, a) => { data[d + k * 4] = c[0]; data[d + k * 4 + 1] = c[1]; data[d + k * 4 + 2] = c[2]; data[d + k * 4 + 3] = a; }; w(0, K.hair.col, K.stubble); w(1, K.lipC, K.lipK); w(2, [K.f.age, K.blush, K.browK], K.freckle); w(3, K.browC, 0); w(5, IRIS[K.iris], 0); data.fill(0, (row * TW + HURT_AT) * 4, (row + 1) * TW * 4);
  }

  // ---- once a frame
  const L = []; let shown = [];
  function sync(now, peds, sheep, cows, { cams = [], player = null } = {}) {
    if (peds.length !== rig.length || peds !== who && rigOf.get(peds[0]) !== rig[0]) reset(peds, cows); setTier(clamp(tier() | 0, 0, 3)); old.sync(now, NOBODY, sheep, cows, { cams, player });
    const t = now / 1000, dt = lastNow ? clamp((now - lastNow) / 1000, 0, .1) : 0; lastNow = now; frame++; if (frame > 1e15) frame = 1;
    for (let c = 0; c < Math.min(40, rig.length); c++) { const k = checkAt++ % rig.length, p = peds[k], o = rig[k]; if (p.kind !== o.kind || p.outfit !== o.outfit || p.gang !== o.gang || p.unit !== o.unit || p.w && (p.w.hat || null) !== o.lid) wear(o, p); }   // (somebody's changed: a few looked at each frame)
    L.length = 0; for (let i = 0; i < rig.length; i++) { const p = peds[i], o = rig[i]; let best = 1e9; if (o.bike) best = 1; else if (!p.gone) { if (!cams.length) best = 100; for (const c of cams) { const e = c.matrixWorld.elements, ax = p.x - e[12], az = p.y - e[14], d = Math.hypot(ax, az), h = Math.hypot(e[8], e[10]) || 1; if (d < 130 || d < maxDist && (ax * -e[8] + az * -e[10]) / h > .42 * d) { const f = d * (c.fov || 60) / 62; if (f < best) best = f; } } } if (best < 1e8) { o.d = p.me ? 0 : best; L.push(o); } else { o.x = p.x; o.y = p.y; o.key = ''; o.last = t; } }
    L.sort((a, b) => a.d - b.d); let nN = T.n[0], nM = T.n[1], bN = 1, bM = 2, bF = 7; if (fresh > 0) { fresh--; bN = 3; bM = 12; bF = 200; } for (const P of pools) P.top = 0; stats.near = stats.mid = stats.far = 0;
    // who's drawn how. (somebody who has a place at one distance keeps it a bit longer than somebody who'd have to be built)
    for (let i = 0; i < L.length; i++) { const o = L[i]; o.q = -1; let q = 2; if (nN > 0 && (o.d < T.d[0] || has(o, 0) && o.d < T.d[0] * 1.12)) { q = 0; nN--; } else if (nM > 0 && (o.d < T.d[1] || has(o, 1) && o.d < T.d[1] * 1.1)) { q = 1; nM--; } o.want = q; if (has(o, q)) { o.q = q; pools[q].used[o.at[q]] = frame; } }
    for (let i = 0; i < L.length; i++) { const o = L[i]; if (o.q >= 0) continue; const q = o.want, any = has(o, 2) ? 2 : has(o, 1) ? 1 : has(o, 0) ? 0 : -1; let ok = false; if (q === 0 && (bN > 0 || o.i === 0 && any < 0)) { bN--; ok = build(o, 0); } else if (q === 1 && bM > 0) { bM--; ok = build(o, 1); } else if (q === 2 && (bF > 0 || any < 0)) { bF--; ok = build(o, 2); } if (ok) o.q = q; else if (any >= 0) { o.q = any; pools[any].used[o.at[any]] = frame; } else if (build(o, 2)) o.q = 2; }
    let n = 0; const seen = shown, gone = spare; gone.fill(0); for (let i = 0; i < L.length; i++) { const o = L[i]; if (o.q < 0) continue; const P = pools[o.q], k = o.at[o.q], row = P.base + k; if (k + 1 > P.top) P.top = k + 1; gone[row] = 1; n++; stats[o.q ? o.q === 1 ? 'mid' : 'far' : 'near']++; if (seen[row] !== o) { paint(o, row); seen[row] = o; o.fresh = 1; } if (o.q === 2 && !o.fresh && o.d > 1300 && (frame + o.i) & 1 && dt < .05) continue; const step = o.last && t - o.last < .5 ? Math.min(.1, t - o.last) : dt; o.last = t; o.fresh = 0; if (o.bike) { riding(o.p = peds[o.i], o, row, t, step, o.q); continue; } person(o.p = peds[o.i], o, row, t, step, player, o.q); }
    for (let r = 0; r < rows; r++) if (!gone[r] && seen[r]) { data.fill(0, r * TW * 4, (r * TW + NB * 3) * 4); seen[r] = null; }
    for (const P of pools) { P.mesh.visible = P.top > 0; P.g.setDrawRange(0, P.top * P.I); } uBones.value.needsUpdate = true; stats.drawnPeople = n;
  }
  const NOBODY = [], spare = new Uint8Array(400);
  const M9 = b => { const i = B[b]; return i === undefined ? -1 : i; };
  function boneOf(p, name, M) { const o = rigOf.get(p), b = M9(name); if (!o || b < 0 || !(o.seen >= lastNow / 1000 - .2)) return null; const S = o.S, w = b * 12, P = o.pv[b], e = M.elements; for (let r = 0; r < 3; r++) { e[r] = S[w + r * 4]; e[4 + r] = S[w + r * 4 + 1]; e[8 + r] = S[w + r * 4 + 2]; e[12 + r] = S[w + r * 4] * P[0] + S[w + r * 4 + 1] * P[1] + S[w + r * 4 + 2] * P[2] + S[w + r * 4 + 3]; } e[3] = e[7] = e[11] = 0; e[15] = 1; return M; }
  // for game/gore*.js: somebody's own measurements, his bones as they were last drawn (null if he hasn't been, lately), and the points and corners he's made of
  function bodyOf(p) { const o = rigOf.get(p); if (!o) return null; const q = o.at[0] >= 0 && pools[0].ver[o.at[0]] === o.ver ? 0 : has(o, 1) ? 1 : has(o, 2) ? 2 : -1, Pq = q < 0 ? null : pools[q], k = q < 0 ? 0 : o.at[q]; return { o, s: o.s, K: o.K, pv: o.pv, parent: PARENT, data: o.seen >= lastNow / 1000 - .4 ? o.S : null, at: 0, a: Pq && Pq.a, Ix: Pq && Pq.ix.array, i0: k * (Pq ? Pq.I : 0), i1: Pq ? k * Pq.I + Pq.len[k] : 0 }; }
  function dispose() { for (const P of pools)
 P.g.dispose(); if (uBones.value) uBones.value.dispose(); mat.dispose(); dmat.dispose(); art.dispose(); cloth.dispose(); face.dispose(); old.dispose(); }
  return { group, reset, sync, ride, gripOf: p => rigOf.get(p)?.grip, wardrobeOf: p => rigOf.get(p)?.K, boneOf, bodyOf, jointOf: (p, name) => rigOf.get(p)?.pv[M9(name)], dispose, stats, texture: art, rigOf, material: mat };
}
