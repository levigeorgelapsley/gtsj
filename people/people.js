// 3D people, cows and sheep for Dezzie's Donegal Dash. Looks only: reads the game's ped / sheep / cow objects, never
// writes to them, so the race (and online play) is unchanged.
//
//   import { makeCreatures } from './people/people.js';
//   const CR = makeCreatures({ THREE, hash, groundH, sunDir: SUN_DIR, anisotropy: 4 });  scene.add(CR.group);
//   CR.reset(peds, cows);                                             // each new race
//   CR.sync(now, peds, sheep, cows, { cams: [camera], player });      // each frame, before drawing. now in ms
//
// Two draw calls (and two in the shadow pass) for the lot: everybody and the cows are one mesh, posed by a small texture
// of bone matrices (a row each); the sheep are one instanced mesh whose legs swing in the vertex shader.
import { drawSheet, SHEET_H } from './sheet.js';
import { buildPerson, buildCow, buildSheep, lin, B, PIVOT, PARENT, CB, CPIVOT, CPARENT, SPIVOT } from './bodies.js';
import { bloody, ROW } from './gore-skin.js';   // (wounds: a few more texels to a row, and the paint for them)
import { HURT } from './gore-pose.js';

const NB = 14, TW = ROW, COW_BONES = 12, MAX_SHEEP = 180;
const PEOPLE_SCALE = 17.2, COW_SCALE = 18.5, SHEEP_SCALE = 19;   // units a metre (cars and doors are about 15.5)

// ---------------------------------------------------------------- the wardrobe
const HAIRC = ['#2a1c14', '#3d2a1c', '#54361f', '#6d4a2a', '#8a4a22', '#a86a34', '#c79a5a', '#7a5230'].map(lin), GREY = ['#d8d6d2', '#c2bfba', '#ece9e4', '#a9a6a2'].map(lin);
const SKIN = [[1, 1, 1], [1.02, .97, .94], [.95, .9, .87], [1.04, 1, .98], [1, .95, .92], [.52, .4, .33], [.72, .58, .47]];
const JEANS = ['#3c5478', '#2c3d58', '#5b7391', '#20242c'].map(lin), WAX = ['#4f5236', '#3a4030', '#5b4a34', '#2f3a48'].map(lin);
// what Dezzie can put on (game/moves.js wears them; the names and prices are the shop's). wear: laid over his usual self
const W1 = [1, 1, 1], NAVY = lin('#1b2338'), BLACK = lin('#1d1c1e');
export const OUTFITS = [
  { id: 'cardigan', name: 'HIS GOOD CARDIGAN', note: 'What he always has on', price: 0, wear: {} },
  { id: 'suit', name: 'THE SUNDAY SUIT', note: 'Mass, funerals and court', price: 80, wear: { top: { tile: 't_suit', sleeve: 's_suit', tint: lin('#4a4d5c'), hem: .78, loose: .02 }, legs: { tile: 's_suit', tint: lin('#4a4d5c'), w: 1.04, flare: 1.14 }, shoes: { tile: 'shoe', tint: BLACK } } },
  { id: 'gaa', name: 'THE COUNTY COLOURS', note: 'Corner back, 1974. Once', price: 45, wear: { top: { tile: 't_gaa', sleeve: 's_gaa', tint: W1, loose: .014, hem: .86, short: 1 }, legs: { tile: 'skin', tint: [1.02, .99, .97], w: .84, short: .6, shortTile: 'plain', shortTint: [.86, .86, .84] }, shoes: { tile: 'shoe', tint: BLACK, boot: 'sock' }, hat: null } },
  { id: 'hivis', name: 'HI-VIS AND HARD HAT', note: 'Nobody ever questions a hi-vis', price: 25, wear: { top: { tile: 't_hivis', sleeve: 's_hivis', tint: W1, loose: .024, hem: .8 }, legs: { tile: 's_work', tint: lin('#3a4456'), w: 1.08, flare: 1.1 }, shoes: { tile: 'shoe', tint: lin('#8a5a2c'), boot: 'ankle', size: 1.05 }, hat: 'hard', hatTint: lin('#ffcf1f') } },
  { id: 'boiler', name: 'BOILER SUIT AND WELLIES', note: 'Smells of diesel and heifer', price: 30, wear: { top: { tile: 't_boiler', sleeve: 's_boiler', tint: lin('#5472a8'), loose: .026, hem: .82, collar: 1 }, legs: { tile: 's_boiler', tint: lin('#5472a8'), w: 1.16, flare: 1.1 }, shoes: { tile: 'shoe', tint: lin('#2f4a34'), boot: 'wellie', size: 1.08 } } },
  { id: 'tracksuit', name: 'THE TRACKSUIT', note: 'Belongs to a nephew', price: 60, wear: { top: { tile: 't_shell', sleeve: 's_track', tint: lin('#c23a78'), loose: .024, hem: .83, collar: 1 }, legs: { tile: 's_track', tint: lin('#c23a78'), w: 1.08, flare: 1.0 }, shoes: { tile: 'trainer', tint: [.95, .95, .95], size: 1.06 }, hat: 'band', hatTint: lin('#f2f2f0') } },
  { id: 'garda', name: 'A GUARD\'S UNIFORM', note: 'Fools them till ye do somethin\'', price: 250, wear: { top: { tile: 't_garda', sleeve: 's_garda', tint: W1, hem: .8, loose: .026, collar: 1, collarTint: NAVY }, legs: { tile: 's_suit', tint: NAVY, w: 1.06, flare: 1.12 }, shoes: { tile: 'shoe', tint: BLACK }, hat: 'peak', hatTint: lin('#18223c') } },
  { id: 'santa', name: 'SANTA', note: 'From the parish hall. Not returned', price: 40, wear: { top: { tile: 't_santa', sleeve: 's_santa', tint: W1, hem: .72, loose: .034, flare: 1.08 }, belly: .085, waist: 1.24, legs: { tile: 's_santa', tint: W1, w: 1.14, flare: 1.0 }, shoes: { tile: 'shoe', tint: BLACK, boot: 'wellie', size: 1.08 }, hat: 'santa', hatTint: lin('#c9222a'), beard: [1.32, 1.3, 1.26], glove: [.9, .9, .88] } },
  { id: 'sister', name: 'HIS SISTER ASSUMPTA', note: 'Dress, wig and handbag. No questions', price: 70, wear: { top: { tile: 't_dress', sleeve: 's_dress', tint: W1, hem: .47, loose: .014, flare: 1.32 }, bust: .062, hip: 1.12, waist: .98, belly: .02, legs: { tile: 's_fish', tint: W1, w: .86, flare: .92 }, shoes: { tile: 'shoe', tint: lin('#8a1f34'), boot: 'ankle', size: .95 }, hair: { kind: 'set', col: lin('#d9a441') }, hat: null, prop: 'handbag', propTint: lin('#8a1f34'), face: 'sister' } },
  { id: 'tuxedo', name: 'THE TUXEDO', note: 'Rodgers. Dezzie Rodgers', price: 200, wear: { top: { tile: 't_tux', sleeve: 's_black', tint: W1, hem: .78, loose: .02 }, legs: { tile: 's_suit', tint: lin('#222226'), w: 1.03, flare: 1.15 }, shoes: { tile: 'shoe', tint: BLACK }, hat: null, bow: [.012, .012, .014], waist: 1.02, stoop: .02 } },
  { id: 'country', name: 'COUNTRY AND WESTERN', note: 'For the jiving in the Borderland', price: 90, wear: { top: { tile: 't_check', sleeve: 's_check', tint: lin('#e07a5a'), hem: .85, loose: .014 }, legs: { tile: 's_jeans', tint: lin('#3c5478'), w: 1.02, flare: 1.22, bell: 1.12 }, shoes: { tile: 'shoe', tint: lin('#6b3a1c') }, hat: 'cowboy', hatTint: lin('#cdb084') } },
  { id: 'priest', name: 'A PRIEST\'S COLLAR', note: 'Father Dezzie will hear ye now', price: 120, wear: { top: { tile: 't_priest', sleeve: 's_black', tint: W1, hem: .8, loose: .02 }, legs: { tile: 's_suit', tint: lin('#26262b'), w: 1.05, flare: 1.16 }, shoes: { tile: 'shoe', tint: BLACK }, hat: null } },
  { id: 'pyjamas', name: 'THE PYJAMAS', note: 'He only went out for the milk', price: 15, wear: { top: { tile: 't_pyj', sleeve: 's_pyj', tint: W1, hem: .78, loose: .024 }, legs: { tile: 's_pyj', tint: W1, w: 1.12, flare: 1.16 }, shoes: { tile: 'knithat', tint: lin('#8a4a3a'), size: 1.02 }, hat: null } },
];
// everybody there's clothes for
export const KINDS = ['granny', 'lad', 'farmer', 'priest', 'woman', 'man', 'garda', 'dezzie', 'paramedic', 'busker', 'stj', 'carr', 'footballer', 'soldier', 'barman', 'musician', 'hen'];

export function wardrobe(p, i, hash) {
  const q = Math.round((p.speed || 30) * 977), h = k => hash(i * 31 + k, q), pk = (a, k) => a[Math.floor(h(k) * a.length)], shirt = lin(/^#/.test(p.shirt || '') ? p.shirt : '#6678aa');
  // cloth colours a shade quieter than the old flat drawings' (and never so bright they glow)
  const g = shirt[0] * .3 + shirt[1] * .59 + shirt[2] * .11, cloth = shirt.map(v => (v * .66 + g * .34) * .98 + .02), skin = pk(SKIN, 1), black = lin('#1d1c1e'), brown = lin('#5a3b26'), white = [.92, .92, .92];
  const K = { skin, H: 1.7 + h(2) * .14 };
  switch (p.kind) {
    case 'granny': { const coat = h(3) < .6; Object.assign(K, { face: 'granny', skin: [1, .98, .96], H: 1.55 + h(2) * .08, stoop: .2, sh: .9, hip: 1.08, waist: 1.14, belly: .035, bust: .028, arm: .95,
      top: coat ? { tile: 't_coat', sleeve: 's_wool', tint: cloth, hem: .47, loose: .022, scarf: h(4) < .5 ? lin(pk(['#b8433f', '#3f6f8f', '#c9a13c'], 5)) : null, collar: 1 } : { tile: 't_puffer', sleeve: 's_puffer', tint: cloth, hem: .78, loose: .03, collar: 1 },
      legs: coat ? { tile: 's_tights', tint: lin(pk(['#a9805f', '#5b4a44'], 6)), w: .84, flare: .92 } : { tile: 's_suit', tint: lin(pk(['#4a4a55', '#5a4a3c', '#3a4658'], 6)), w: 1.02, flare: 1.15 },
      shoes: { tile: 'shoe', tint: h(7) < .5 ? black : brown, size: .92 }, hair: { kind: h(8) < .75 ? 'set' : 'bun', col: pk(GREY, 9) }, prop: h(10) < .6 ? 'handbag' : 'shopping', propTint: lin(pk(['#6b2f22', '#1f4f38', '#2b2b30', '#7a5230'], 11)) }); break; }
    case 'lad': { const jersey = h(3) < .6; Object.assign(K, { face: 'lad', H: 1.72 + h(2) * .14, sh: .98, waist: .92, arm: .94,
      top: jersey ? { tile: 't_jersey', sleeve: 's_jersey', tint: [.95, .95, .95], loose: .012, hem: .85 } : { tile: 't_shell', sleeve: 's_shell', tint: lin(pk(['#50555e', '#2f4a7a', '#8d2f33', '#8b8f96'], 4)), hood: 1, loose: .022, hem: .84 },
      legs: { tile: 's_track', tint: lin(pk(['#23262e', '#4b4f57', '#1d2b4a'], 5)), w: 1.0, flare: .95 }, shoes: { tile: 'trainer', tint: white }, hair: { kind: h(6) < .7 ? 'fade' : 'mop', col: pk(HAIRC, 7) }, prop: h(8) < .55 ? 'phone' : null }); break; }
    case 'farmer': Object.assign(K, { face: 'farmer', skin: [1, .96, .93], H: 1.7 + h(2) * .13, sh: 1.08, waist: 1.18, hip: 1.05, belly: .05, arm: 1.1,
      top: h(3) < .7 ? { tile: 't_wax', sleeve: 's_wax', tint: pk(WAX, 4), hem: .77, loose: .03, collar: 1, collarTint: lin('#5a4030') } : { tile: 't_knit', sleeve: 's_knit', tint: cloth, loose: .016, hem: .86 },
      legs: { tile: 's_work', tint: lin(pk(['#4a4a3c', '#3a4456', '#5a4c3a'], 5)), w: 1.12, flare: 1.1 }, shoes: { tile: 'shoe', tint: lin(h(6) < .7 ? '#2f4a34' : '#23221f'), boot: 'wellie', size: 1.06 }, hair: { kind: 'short', col: h(7) < .6 ? pk(GREY, 8) : pk(HAIRC, 8) }, hat: 'cap', hatTint: lin(pk(['#7d6a4f', '#5f5d55', '#6b5236'], 9)), prop: h(10) < .6 ? 'stick' : null }); break;
    // Dezzie himself, and the guards
    case 'dezzie': Object.assign(K, { face: 'farmer', skin: [1, .96, .93], H: 1.74, stoop: .07, waist: 1.1, belly: .035, top: { tile: 't_cardi', sleeve: 's_knit', tint: lin('#7a63a4'), loose: .018, hem: .82 }, legs: { tile: 's_work', tint: lin('#4a4438'), w: 1.05, flare: 1.08 },
      shoes: { tile: 'shoe', tint: brown }, hair: { kind: 'short', col: GREY[0] }, hat: 'cap', hatTint: lin('#7a6850') }, (OUTFITS.find(o => o.id === p.outfit) || OUTFITS[0]).wear); break;
    case 'garda': Object.assign(K, { face: h(4) < .5 ? 'man2' : 'man', skin: [1, .97, .94], H: 1.8 + h(2) * .08, sh: 1.08, waist: 1.08, arm: 1.05, top: { tile: 't_garda', sleeve: 's_garda', tint: W1, hem: .8, loose: .026, collar: 1, collarTint: lin('#1b2a4a') }, legs: { tile: 's_suit', tint: lin('#1b2338'), w: 1.05, flare: 1.1 },
      shoes: { tile: 'shoe', tint: black }, hair: { kind: 'short', col: pk(HAIRC, 9) }, hat: 'peak', hatTint: lin('#18223c') }); break;
    case 'priest': Object.assign(K, { face: 'priest', skin: [1, .98, .96], H: 1.72 + h(2) * .1, waist: 1.12, belly: .04, sh: .98,
      top: { tile: 't_priest', sleeve: 's_black', tint: [1, 1, 1], hem: .8, loose: .02 }, legs: { tile: 's_suit', tint: lin('#26262b'), w: 1.05, flare: 1.18 }, shoes: { tile: 'shoe', tint: black }, hair: { kind: h(3) < .6 ? 'bald' : 'short', col: pk(GREY, 4) } }); break;
    case 'woman': case 'surfer': { const o = h(3); Object.assign(K, { face: 'woman', H: 1.62 + h(2) * .13, sh: .87, hip: 1.05, waist: .88, bust: .04, arm: .84,
      top: o < .45 ? { tile: 't_puffer', sleeve: 's_puffer', tint: cloth, hem: .84, loose: .026, collar: 1 } : o < .75 ? { tile: 't_coat', sleeve: 's_wool', tint: cloth, hem: .52, loose: .016, scarf: lin(pk(['#d8c7a8', '#7a2f3c', '#2f5a5a'], 4)) } : { tile: 't_knit', sleeve: 's_knit', tint: cloth, hem: .85, loose: .012 },
      legs: { tile: 's_jeans', tint: pk(JEANS, 5), w: .88, flare: .92 }, shoes: h(6) < .5 ? { tile: 'trainer', tint: white, size: .9 } : { tile: 'shoe', tint: h(7) < .5 ? black : brown, boot: 'ankle', size: .9 },
      hair: { kind: pk(['long', 'tail', 'bob', 'long'], 8), col: pk(HAIRC, 9) }, tote: h(10) < .45 ? lin(pk(['#8a5a34', '#2a2a2e', '#c9bfa8'], 11)) : null, prop: h(12) < .35 ? 'cup' : null }); break; }
    case 'child': Object.assign(K, { face: 'child', H: 1.14 + h(2) * .16, head: 1.3, sh: .9, waist: 1.05, hip: 1, arm: .98,
      top: { tile: 't_kidcoat', sleeve: 's_kid', tint: cloth.map(v => v * 1.1), hem: .8, loose: .03, hood: 1 }, legs: { tile: 's_school', tint: lin(pk(['#5a5d66', '#26304a', '#3f5a8a'], 3)), w: 1.05, flare: 1.05 },
      shoes: h(4) < .5 ? { tile: 'trainer', tint: white, size: 1.08 } : { tile: 'shoe', tint: lin(pk(['#c22f35', '#e0b02a', '#2b6fb0'], 5)), boot: 'wellie', size: 1.08 }, hair: { kind: h(6) < .5 ? 'mop' : 'tail', col: pk(HAIRC, 7) }, rucksack: h(9) < .65 ? lin(pk(['#d03a5a', '#2f62c8', '#e07a24', '#2c8a4e'], 10)) : null }, h(8) < .45 ? { hat: 'bobble', hatTint: lin(pk(['#c2333c', '#2a5aa8', '#e0a020', '#7a3f9a'], 11)) } : {}); break;
    // ---- and whoever else the open world needs
    case 'paramedic': { const f = h(3) < .5; Object.assign(K, { face: f ? 'woman' : pk(['man', 'man2'], 4), H: (f ? 1.64 : 1.74) + h(2) * .1, sh: f ? .9 : 1.04, bust: f ? .035 : 0, waist: f ? .92 : 1.06, top: { tile: 't_medic', sleeve: 's_medic', tint: W1, hem: .81, loose: .024, collar: 1, collarTint: lin('#d9d42a') }, legs: { tile: 's_work', tint: lin('#1d4a34'), w: f ? .94 : 1.06, flare: 1.08 }, shoes: { tile: 'shoe', tint: black, boot: 'ankle' }, hair: { kind: f ? 'tail' : 'short', col: pk(HAIRC, 5) } }); if (K.face === 'man2') K.hair.col = lin('#54301a'); break; }
    case 'busker': Object.assign(K, { face: pk(['man2', 'man'], 3), H: 1.72 + h(2) * .1, sh: .98, waist: 1, top: { tile: 't_check', sleeve: 's_check', tint: lin(pk(['#7fb0d0', '#d0a060', '#90b880'], 4)), hem: .84, loose: .016 }, legs: { tile: 's_jeans', tint: pk(JEANS, 5), w: .98, flare: 1.0 }, shoes: { tile: 'shoe', tint: brown, boot: 'ankle' }, hair: { kind: 'long', col: lin('#54301a') }, hat: 'beanie', hatTint: lin(pk(['#b05a2a', '#4a6a3a', '#7a3a5a'], 6)), instr: 'guitar' }); break;
    case 'musician': { const n = Math.floor(h(3) * 3); Object.assign(K, { face: pk(['farmer', 'man', 'man2'], 4), H: 1.7 + h(2) * .12, waist: 1.12, belly: .025, top: { tile: 't_waist', sleeve: 's_shirt', tint: W1, hem: .84, loose: .016 }, legs: { tile: 's_suit', tint: lin('#26262b'), w: 1.05, flare: 1.14 }, shoes: { tile: 'shoe', tint: black }, hair: { kind: pk(['short', 'bald'], 5), col: h(6) < .5 ? pk(GREY, 7) : pk(HAIRC, 7) }, hat: n === 1 ? 'cowboy' : n === 2 ? 'cap' : null, hatTint: n === 1 ? lin('#2a2522') : lin('#5f5d55'), instr: h(8) < .6 ? 'accordion' : 'guitar' }); break; }
    // the two villages' football crowds: the Saints (stj) in amber and black, Carrigans in blue. ('footballer' goes by p.gang)
    case 'stj': case 'carr': case 'footballer': { const stj = p.kind === 'stj' || p.kind === 'footballer' && p.gang !== 'carr', play = p.kind === 'footballer', c = stj ? '#ffb521' : '#5ab4f0', f = !play && h(3) < .3;
      Object.assign(K, { face: f ? 'woman' : pk(['lad', 'man', 'man2', 'farmer'], 4), H: (f ? 1.62 : 1.7) + h(2) * .14, sh: f ? .88 : 1.02, bust: f ? .035 : 0, waist: f ? .92 : 1 + h(5) * .2, belly: f || play ? 0 : h(5) * .05, top: { tile: 't_hoops', sleeve: 's_hoops', tint: lin(c), hem: .85, loose: .018, short: play || h(6) < .4, scarf: !play && h(7) < .55 ? lin(c) : null },
        legs: play ? { tile: 'skin', tint: skin, w: .92, short: .6, shortTile: 'plain', shortTint: stj ? lin('#1c1c1f') : lin('#eeeeea') } : { tile: 's_jeans', tint: pk(JEANS, 8), w: f ? .9 : 1.04, flare: 1.02 }, shoes: play ? { tile: 'shoe', tint: black, boot: 'sock' } : { tile: 'trainer', tint: white }, sock: lin(c), hair: { kind: f ? 'tail' : pk(['fade', 'short', 'mop'], 9), col: pk(HAIRC, 10) } }, !play && h(11) < .4 ? { hat: 'bobble', hatTint: lin(c), bobTint: stj ? [.05, .05, .05] : [.95, .95, .95] } : {}); if (K.face === 'man2') K.hair.col = lin('#54301a'); break; }
    case 'soldier': Object.assign(K, { face: pk(['man', 'lad'], 3), H: 1.76 + h(2) * .1, sh: 1.08, waist: 1, top: { tile: 't_camo', sleeve: 's_camo', tint: W1, hem: .8, loose: .024, collar: 1 }, legs: { tile: 's_camo', tint: W1, w: 1.1, flare: 1.0 }, shoes: { tile: 'shoe', tint: black, boot: 'ankle', size: 1.06 }, hair: { kind: 'fade', col: pk(HAIRC, 9) }, hat: 'beret', hatTint: lin('#23402c') }); break;
    case 'barman': Object.assign(K, { face: pk(['man', 'man2', 'farmer'], 3), H: 1.74 + h(2) * .1, waist: 1.12, belly: .03, top: { tile: 't_waist', sleeve: 's_shirt', tint: W1, hem: .7, loose: .018 }, legs: { tile: 's_suit', tint: lin('#1f1f23'), w: 1.04, flare: 1.12 }, shoes: { tile: 'shoe', tint: black }, hair: { kind: pk(['short', 'bald'], 5), col: pk(HAIRC, 6) }, bow: lin('#8a1f2a') }); if (K.face === 'man2') K.hair.col = lin('#54301a'); break;
    case 'hen': { const br = h(3) < .25; Object.assign(K, { face: 'woman', H: 1.6 + h(2) * .14, sh: .87, hip: 1.06, waist: .9, bust: .045, arm: .84, top: { tile: 't_hen', sleeve: 's_kid', tint: W1, sleeveTint: lin('#ff5fae'), hem: .7, loose: .012, flare: 1.16, short: 1 }, legs: { tile: 's_tights', tint: lin(pk(['#b98868', '#2b2830', '#c49a7c'], 4)), w: .86, flare: .92 }, shoes: { tile: 'shoe', tint: lin(pk(['#f4f4f4', '#d23a86', '#2a2a2e'], 5)), boot: 'ankle', size: .9 }, hair: { kind: pk(['long', 'bob', 'tail'], 6), col: pk(HAIRC, 7) }, hat: 'cowboy', hatTint: br ? [.95, .95, .95] : lin('#ff7cc0'), bandTint: [.95, .95, .95], veil: br ? [.95, .95, .97] : null, prop: h(8) < .5 ? 'handbag' : null, propTint: lin('#d9b04a') }); break; }
    default: { const o = h(3); Object.assign(K, { face: h(4) < .45 ? 'man2' : 'man', H: 1.72 + h(2) * .16, sh: 1.04, waist: 1.02 + h(5) * .14, belly: h(5) * .045, arm: 1.04,
      top: o < .55 ? { tile: 't_shell', sleeve: 's_shell', tint: cloth, hem: .82, loose: .024, collar: 1, hood: h(13) < .4 } : { tile: 't_knit', sleeve: 's_knit', tint: cloth, hem: .85, loose: .016 },
      legs: { tile: 's_jeans', tint: pk(JEANS, 6), w: 1.04, flare: 1.1 }, shoes: { tile: h(7) < .5 ? 'trainer' : 'shoe', tint: h(7) < .5 ? white : brown }, hair: { kind: pk(['short', 'fade', 'bald', 'short'], 8), col: pk(HAIRC, 9) }, prop: h(12) < .3 ? 'cup' : h(12) < .5 ? 'shopping' : null, propTint: lin(pk(['#2f6a3a', '#c98a2a', '#2f4f8a'], 11)) }, h(10) < .22 ? { hat: 'beanie', hatTint: lin(pk(['#2f3a4a', '#6a2f34', '#4a5a3a'], 11)) } : {}); if (K.face === 'man2') K.hair.col = lin('#54301a'); }
  }
  // the guards' heavier squads: Armed Support in navy, the Army Reserve in green
  if (p.unit) { const a = p.unit === 'asu'; Object.assign(K, { sh: 1.14, waist: 1.14, top: { ...K.top, tint: lin(a ? '#27304a' : '#66703f'), loose: .034, collarTint: lin(a ? '#11151f' : '#3c4426') }, legs: { ...K.legs, tint: lin(a ? '#1a1f2c' : '#4d5530') }, shoes: { ...K.shoes, boot: 'wellie', size: 1.06 }, hat: a ? 'beanie' : 'cap', hatTint: lin(a ? '#10131a' : '#4a5230') }); }
  // dark skin: hair to match, and no painted beard or freckles from the pale faces
  if (skin[0] < .8 && K.skin === skin) K.hair = { ...K.hair, col: lin('#171210') };
  return K;
}
const BREEDS = [
  { tile: 'cowF', tint: [1, 1, 1], white: lin('#e9e5dc'), neck: lin('#262120'), face: 'cowface', faceTint: [1, 1, 1] },                          // Friesian
  { tile: 'cowP', tint: lin('#f2e6cf'), white: lin('#f2e6cf'), neck: lin('#f2e6cf'), face: 'cowfaceP', faceTint: lin('#f7ecd6') },            // Charolais
  { tile: 'cowP', tint: lin('#a5602f'), white: lin('#b57a48'), neck: lin('#a5602f'), face: 'cowfaceP', faceTint: lin('#b8723c') },            // Limousin
  { tile: 'cowP', tint: lin('#2c2624'), white: lin('#2c2624'), neck: lin('#2c2624'), face: 'cowfaceP', faceTint: lin('#3a3230') },            // Angus
];

// ---------------------------------------------------------------- shaders
// shadows on people: each point is looked up a little nearer the sun, so houses and walls shade them but their own arms
// don't speckle them (the shadow map is about one unit a texel)
const SHADOW = `#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  vDirectionalShadowCoord[ 0 ] = directionalShadowMatrix[ 0 ] * vec4( worldPosition.xyz + uSunDir * 16.0, 1.0 );
#endif`;
const SKIN_PARS = `
attribute vec4 aSkin; attribute float aWho; uniform highp sampler2D uBones; uniform vec3 uSunDir;
vec4 boneRow(int r) { int y = int(aWho + 0.5); return mix(texelFetch(uBones, ivec2(int(aSkin.x + 0.5) * 3 + r, y), 0), texelFetch(uBones, ivec2(int(aSkin.y + 0.5) * 3 + r, y), 0), aSkin.z); }
`, SKIN_MAIN = `
vec4 bR0 = boneRow(0), bR1 = boneRow(1), bR2 = boneRow(2);
`;
const SHEEP_PARS = `
attribute vec4 aSkin; attribute vec4 aAnim; attribute vec4 aMark; uniform vec3 uPiv[6]; uniform vec3 uSunDir;
float sheepTurn() { float k = aSkin.x < 1.5 ? 0.0 : aSkin.x; if (aSkin.y > 0.5 && aSkin.y < 1.5) return aAnim.z * aSkin.z + (aSkin.x > 0.5 ? aAnim.z * (1.0 - aSkin.z) : 0.0);
  if (k < 1.5) return 0.0; float o = (k == 2.0 || k == 5.0) ? 0.0 : 3.1416; return sin(aAnim.x + o) * aAnim.y + sin(aAnim.x * 2.3 + k * 1.9) * aAnim.w; }
`, SHEEP_MAIN = `
float sA = sheepTurn(), sC = cos(sA), sS = sin(sA); vec3 sP = uPiv[int(max(aSkin.x, aSkin.y) + 0.5)];
mat3 sM = mat3(sC, sS, 0.0, -sS, sC, 0.0, 0.0, 0.0, 1.0);
`;
// In the shadow pass (nrm given as the way to fatten) everything is drawn a shade fatter and a little nearer the sun: that
// cancels the game's shadow bias, which would otherwise leave a gap between small feet and their shadow.
// fill: extra sky light, so people on the shaded side of the street can still be picked out at speed
function dress(mat, uniforms, pars, main, pos, nrm, extra = '', fill = 1) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    if (mat.isMeshDepthMaterial) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `transformed += ${nrm} * ${uniforms.uPiv ? '0.015' : '0.3'};
#include <project_vertex>
gl_Position.z -= 4.2 * abs(projectionMatrix[2][2]) * gl_Position.w;`);
    else s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.indirectDiffuse *= ${fill.toFixed(2)};`);
    s.vertexShader = pars + s.vertexShader.replace('#include <uv_vertex>', main + '#include <uv_vertex>\n' + extra)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = ${nrm};`).replace('#include <begin_vertex>', `vec3 transformed = ${pos};`)
      .replace('#include <shadowmap_vertex>', SHADOW).replace('#include <color_vertex>', '#include <color_vertex>\n' + (uniforms.uPiv ? '#ifdef USE_COLOR\n if (aSkin.x < 0.5 && aSkin.w < 0.5) { vColor.rgb *= aMark.w; float mk = 1.0 - smoothstep(0.12, 0.26, distance(position, vec3(-0.3, 0.76, 0.05))); vColor.rgb = mix(vColor.rgb, aMark.rgb, mk * 0.85); }\n#endif' : ''));
  };
  mat.customProgramCacheKey = () => (uniforms.uPiv ? 'sheep' : 'people') + mat.type;
  return mat;
}

// ---------------------------------------------------------------- the lot
// crew: another place's people and animals (Cape Town's are in capetown.js): its own wardrobe, paint for the sheet, extra
// clothes, and a bird and a beast to stand in for the sheep and the cows
export function makeCreatures({ THREE, hash, groundH, sunDir, anisotropy = 4, maxDist = 3000, scale = 1, crew = null }) {
  const sheet = drawSheet(hash); if (crew) crew.paint(sheet, hash);
  const BIRD = crew && crew.bird, BEAST = crew && crew.beast, CPV = BEAST ? BEAST.pivot : CPIVOT, CPR = BEAST ? BEAST.parent : CPARENT, NCB = CPV.length, dressUp = crew ? crew.wardrobe : wardrobe;
  const tex = new THREE.CanvasTexture(sheet); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = anisotropy;
  const group = new THREE.Group(); group.name = 'creatures';
  const uSunDir = { value: sunDir }, lambert = () => new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
  const depth = () => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });

  // ---- people and cows
  const uBones = { value: null };
  const U = { uBones, uSunDir }, sPos = 'vec3(dot(bR0, vec4(position, 1.0)), dot(bR1, vec4(position, 1.0)), dot(bR2, vec4(position, 1.0)))', sNor = 'normalize(vec3(dot(bR0.xyz, normal), dot(bR1.xyz, normal), dot(bR2.xyz, normal)))';
  const shout = `#ifdef USE_MAP\n if (aSkin.w > 0.5) vMapUv.y -= ${(128 / SHEET_H).toFixed(6)} * texelFetch(uBones, ivec2(${NB * 3}, int(aWho + 0.5)), 0).x;\n#endif`;
  const mat = bloody(dress(lambert(), U, SKIN_PARS, SKIN_MAIN, sPos, sNor, shout, 1.6), U), dmat = dress(depth(), U, SKIN_PARS, SKIN_MAIN, sPos, sNor);
  const rigOf = new Map(); let mesh = null, data = null, rig = [], cowRig = [], lastNow = 0, starts = [];

  // everybody goes into one mesh, each with their own stretch of it. Dezzie's is longer than he needs, and so are those of whoever the open
  // world moves about, so they can change their clothes (dressAgain) without everybody being built again
  let P, N, Tx, C, S, Ix, vAt = [], who = [], herd = [];
  const bodyOf = (p, i) => { const K = dressUp(p, i, hash), m = buildPerson(K); if (crew) crew.extras(m, K); return { K, m }; };
  function put(k, m) {   // a body into its stretch (what's left of the triangles all on one spot, so nothing's drawn)
    const v = vAt[k], i0 = starts[k], n = m.p.length / 3; if (n > vAt[k + 1] - v || m.i.length > starts[k + 1] - i0) return false;
    P.set(m.p, v * 3); N.set(m.n, v * 3); Tx.set(m.t, v * 2); C.set(m.c, v * 3); S.set(m.k, v * 4); let i = i0; for (const a of m.i) Ix[i++] = a + v; Ix.fill(v, i, starts[k + 1]); return true;
  }
  function reset(peds, cows = []) {
    if (mesh) { group.remove(mesh); mesh.geometry.dispose(); uBones.value.dispose(); } who = peds; herd = cows; rigOf.clear();
    const bodies = [...peds.map(bodyOf), ...cows.map((w, i) => { if (BEAST) return { m: BEAST.build() }; const P = BREEDS[i % 2 === 0 ? 0 : 1 + Math.floor(hash(i, 5) * 3)]; return { P, m: buildCow(P) }; })];
    let nv = 0, ni = 0; vAt = []; starts = []; bodies.forEach((b, k) => { const p = peds[k], room = p && p.me ? 1.7 : p && p.roam ? 1.2 : 1; vAt.push(nv); starts.push(ni); nv += Math.ceil(b.m.p.length / 3 * room); ni += Math.ceil(b.m.i.length * room / 3) * 3; }); vAt.push(nv); starts.push(ni);
    P = new Float32Array(nv * 3); N = new Float32Array(nv * 3); Tx = new Float32Array(nv * 2); C = new Float32Array(nv * 3); S = new Float32Array(nv * 4); Ix = new Uint32Array(ni); const W = new Uint8Array(nv);
    bodies.forEach((b, k) => { W.fill(k, vAt[k], vAt[k + 1]); put(k, b.m); });
    const g = new THREE.BufferGeometry(), at = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(a, s));
    at('position', P, 3); at('normal', N, 3); at('uv', Tx, 2); at('color', C, 3); at('aSkin', S, 4); at('aWho', W, 1); g.setIndex(new THREE.BufferAttribute(Ix, 1));
    data = new Float32Array(TW * 4 * Math.max(1, bodies.length));
    const bt = uBones.value = new THREE.DataTexture(data, TW, Math.max(1, bodies.length), THREE.RGBAFormat, THREE.FloatType); bt.needsUpdate = true;
    mesh = new THREE.Mesh(g, mat); mesh.customDepthMaterial = dmat; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.name = 'people'; group.add(mesh);
    rig = peds.map((p, k) => { const K = bodies[k].K, seed = hash(k, 77); return { K, seed, row: k, s: K.H / 1.754 * PEOPLE_SCALE * scale, yaw: seed * 6.28, x: p.x, y: p.y, v: 0, ph: seed * 6.28, kind: p.kind, outfit: p.outfit, gang: p.gang, rel: 0, hop: 0, roll: 0, lean: 0, dt: 0, grip: { x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, dx: 0, dy: -1, dz: 0, ux: 1, uy: 0, uz: 0, a: 0, seen: -9 }, key: '', k: 1, T: .2, cur: new Float32Array(NB * 3), from: new Float32Array(NB * 3), q: new THREE.Quaternion(), qf: new THREE.Quaternion(), h: .95, hf: .95, shout: 0, head: 0, idle: k % 3 }; }); peds.forEach((p, k) => rigOf.set(p, rig[k]));
    cowRig = cows.map((w, k) => ({ row: peds.length + k, yaw: null, x: 0, y: 0, ph: k, g: 0, seed: hash(k, 31) }));
    stats.people = peds.length; checkAt = 0; stats.trianglesPeopleAndCows = ni / 3; stats.vertices = nv; lastNow = 0;
  }

  // somebody's changed: their kind, their outfit or whose side they're on. Only their own stretch of the mesh is built again
  function dressAgain(k) {
    const p = who[k], o = rig[k]; o.kind = p.kind; o.outfit = p.outfit; o.gang = p.gang; const b = bodyOf(p, k); if (!put(k, b.m)) { reset(who, herd); return; }
    o.K = b.K; o.s = b.K.H / 1.754 * PEOPLE_SCALE * scale; const g = mesh.geometry, v = vAt[k], n = vAt[k + 1] - v;
    for (const a of ['position', 'normal', 'uv', 'color', 'aSkin']) { const q = g.attributes[a]; q.addUpdateRange(v * q.itemSize, n * q.itemSize); q.needsUpdate = true; } g.index.addUpdateRange(starts[k], starts[k + 1] - starts[k]); g.index.needsUpdate = true;
  }
  let checkAt = 0;

  // ---- posing
  const M = Array.from({ length: NB }, () => new THREE.Matrix4()), L = new THREE.Matrix4(), O = new THREE.Matrix4(), V = new THREE.Vector3(), Sv = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), E = new THREE.Euler(), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), Zx = new THREE.Vector3(0, 0, 1), nrm = new THREE.Vector3();
  const A = new Float32Array(NB * 3);   // the pose wanted: x, y, z turns for each bone
  const set = (b, x, y, z) => { A[b * 3] = x; A[b * 3 + 1] = y; A[b * 3 + 2] = z; };
  // limbs in plain terms. s: -1 left, 1 right. fwd: swung forward, out: away from the body, elbow bent, turn: the forearm across the chest
  const arm = (s, fwd, out, elbow, turn = 0) => { set(s < 0 ? B.ARL : B.ARR, fwd > 1.8 ? s * out : -s * out, 0, fwd); set(s < 0 ? B.FOL : B.FOR, 0, s * turn, elbow); };
  const leg = (s, fwd, knee, out = 0, foot = 0) => { set(s < 0 ? B.THL : B.THR, -s * out, 0, fwd); set(s < 0 ? B.SHL : B.SHR, 0, 0, -knee); set(s < 0 ? B.FTL : B.FTR, 0, 0, foot); };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = t => t * t * (3 - 2 * t), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const tiltTo = (x, y, d) => Q3.setFromUnitVectors(Y, nrm.set(groundH(x - d, y) - groundH(x + d, y), 2 * d, groundH(x, y - d) - groundH(x, y + d)).normalize());
  function write(row, k, m) { const e = m.elements, o = (row * TW + k * 3) * 4; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) data[o + r * 4 + c] = e[c * 4 + r]; }

  // ---- what somebody's doing with themselves (p.pose, see docs/ROAM-API.md). WHOLE: takes the legs too. The rest go over the top of standing, walking or running
  const WHOLE = { sit: 1, swim: 1, climb: 1, lie: 1, cower: 1, dance: 1, roll: 1, winded: 1, crawl: 1, beg: 1 }, HANDS = { aim: 1, hold: 1, carry: 1, drink: 1, phone: 1, cuffed: 1, cap: 1, watch: 1, back: 1, scratch: 1, stretch: 1, play: 1, wave: 1, point: 1, haul: 1, door: 1, clutch: 1 }, BARE = { swim: 1, climb: 1, roll: 1, cuffed: 1, carry: 1, aim: 1, hold: 1, drink: 1, phone: 1, play: 1, haul: 1, crawl: 1, beg: 1, clutch: 1 };
  const bump01 = (t, a, b) => t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * Math.PI);

  // hands and arms, over whatever the legs are at. sw: the swing of the walk (0 standing). t in seconds; T: how far through it is (0-1), when it's something with an end
  function handsOn(pose, p, K, t, sd, sw, run) {
    const T = p.body ? p.bodyT : p.poseT, st = K.stoop || 0, bob = run ? .1 * sw : .04 * sw, pitch = p.aimPitch || 0;
    if (pose === 'clutch') { HURT.clutch({ arm, set, p, t, sd, sw, st }); return; }
    if (pose === 'aim') {
      if (p.grip === 1) { arm(1, 1.5 + pitch + bob * .4, .02, .06); arm(-1, .15 - bob, .3, .9, .5); set(B.CHEST, 0, .28, -.05 - st * .5); set(B.HEAD, 0, -.24, st * .4 + pitch * .3); }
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
    const T = p.body ? p.bodyT : p.poseT, st = K.stoop || 0;
    if (HURT[pose]) return HURT[pose]({ arm, leg, set, p, o, t, sd });
    if (pose === 'sit') { const k = T === undefined ? 1 : ease(clamp(T, 0, 1)); leg(1, 1.5 * k, 1.5 * k, .1 * k, .02); leg(-1, 1.5 * k, 1.44 * k, .1 * k, .02); arm(1, .42 * k, .1, .25 + .72 * k, .2 * k); arm(-1, .42 * k, .1, .25 + .72 * k, .2 * k); set(B.CHEST, 0, .05 * Math.sin(t * .4 + sd), -.05 - st * .6); set(B.HEAD, 0, .35 * Math.sin(t * .37 + sd) * Math.max(0, Math.sin(t * .21 + sd)), st * .5); return .95 - .41 * k; }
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

  function person(p, o, row, t, dt, player) {
    if (p.gore && p.gore.hold(data, row * TW * 4, o, t)) { o.x = p.x; o.y = p.y; o.v = 0; o.key = ''; return; }   // (gone limp: game/gore-rag.js has him)
    const K = o.K, dx = p.x - o.x, dy = p.y - o.y, moved = Math.hypot(dx, dy), jump = moved > 60; o.x = p.x; o.y = p.y; o.dt = dt;
    if (dt > 0) o.v += ((jump ? 0 : moved / dt) - o.v) * Math.min(1, dt * 10);
    const down = p.state === 'down', fly = p.state === 'fly', free = !down && !fly, pose = p.body || p.pose, whole = free && WHOLE[pose] ? pose : null, hands = free && !whole && (HANDS[pose] ? pose : K.instr && !pose && !(p.up > 0) && o.v < 30 ? 'play' : null), walking = free && !whole && p.wait <= 0, running = walking && o.v > 62 * (K.H / 1.75), angry = p.angry > 0, say = !!p.say, hop = p.jump > 0, up = down && p.downT < .5;
    const base = fly ? 'fly' : up ? 'up' : down ? 'down' : whole || (p.air ? 'air' : hop ? 'hop' : angry ? 'angry' : running ? 'run' : walking ? 'walk' : say ? 'say' : 'stand'), key = base, full = (hands ? base + hands : base) + (p.crouch && free ? 'c' : '');
    if (full !== o.key) { o.from.set(o.cur); o.qf.copy(o.q); o.hf = o.h; o.T = { fly: .12, down: .22, up: .4, angry: .4, hop: .1, air: .12, climb: .1, roll: .09, swim: .3, sit: .3 }[base] || .22; o.k = o.key === '' ? 1 : 0; o.key = full; o.hop = 0; o.roll = 0; o.lean = 0; }
    o.k = Math.min(1, o.k + dt / o.T); const e = ease(o.k);
    // which way they face: where they're going, or at whoever's to blame
    let want = o.yaw; const who = (angry || say || hop) && !walking ? p.hitBy || p.fleeC || player : null, goes = Math.atan2(dy, dx), going = walking && moved > .02 && !jump;
    if (p.face !== undefined && !fly) want = p.face; else if ((walking || fly) && moved > .02 && !jump) want = goes; else if (who) want = Math.atan2(who.y - p.y, who.x - p.x);
    o.yaw += wrap(want - o.yaw) * Math.min(1, dt * (fly ? 20 : p.me ? 16 : 8));
    // stepping sideways or backwards while facing something: the hips turn towards where they're going, the chest stays put
    let rel = going && p.face !== undefined ? wrap(goes - p.face) : 0, dir = 1; if (Math.abs(rel) > 1.75) { rel = wrap(rel + Math.PI); dir = -1; } o.rel += (clamp(rel, -1.3, 1.3) - o.rel) * Math.min(1, dt * 9);
    // ---- the pose
    A.fill(0); const sd = o.seed * 6.28, br = Math.sin(t * 1.7 + sd), st = K.stoop || 0; let shout = 0, lie = 0, hop0 = 0;
    const coat = K.top.hem < .7 ? .72 : 1, bagR = K.prop && K.prop !== 'phone', bagOut = K.prop === 'board' ? .34 : .16;
    let tall = 0; if (whole) { tall = wholePose(whole, p, o, K, t, sd); if (whole === 'lie') lie = 1; if (whole === 'swim' && p.flail || whole === 'beg') shout = 1; }
    else if (key === 'walk' || key === 'run') {
      const run = key === 'run', low = p.crouch && !run ? 1 : 0, a = run ? Math.min(.85, .5 + o.v * .0022) * coat : clamp(.2 + o.v / o.s * .125, .2, .56) * coat, stride = 4 * .87 * o.s * Math.sin(a) * (run ? 1.7 : 1);
      if (!jump) o.ph += moved / stride * 6.2832 * dir;
      for (const s of [-1, 1]) { const f = o.ph + (s > 0 ? 0 : Math.PI), sn = Math.sin(f), kn = (run ? .25 : .08) + (run ? 1.6 : .95) * Math.pow(Math.max(0, Math.cos(f + .45)), 1.4), th = a * sn + (run ? .22 : .05) + .62 * low, kd = kn + 1.12 * low, lm = p.limp && s > 0 ? .45 : 1; leg(s, th * lm, kd * lm, .02, clamp((sn > 0 ? .3 * sn : .55 * sn) - (th - kd), -.7, .5)); }
      const sw = Math.sin(o.ph);
      if (run && o.idle !== 1 && !p.roam && !hands) { arm(1, 2.6 + .3 * Math.sin(t * 17), .35 + .3 * Math.sin(t * 13 + 1), .5); arm(-1, 2.6 + .3 * Math.sin(t * 15 + 2), .35 + .3 * Math.sin(t * 14), .5); }   // run, arms in the air
      else { const am = run ? .9 : .5 * a / .5; arm(1, -am * sw + (run ? .1 : .04), .12, (run ? 1.5 : .22) + .15 * Math.max(0, -sw)); arm(-1, am * sw + (run ? .1 : .04), .12, (run ? 1.5 : .22) + .15 * Math.max(0, sw)); }
      if (low) { arm(1, .5 - .2 * sw, .2, 1.3); arm(-1, .5 + .2 * sw, .2, 1.3); }   // creeping about, hands up like a mole
      if (!run && K.prop === 'cup') arm(1, .25, .12, 1.45); else if (!run && K.prop === 'stick') arm(1, .25 - .3 * sw, .16, .35); else if (!run && bagR) arm(1, -.12 * sw, bagOut, .1);
      const lb = p.limp ? .12 * Math.max(0, sw) : 0; set(B.PEL, 0, .1 * sw - o.rel, 0); set(B.CHEST, lb, -.2 * sw + o.rel, -(run ? .22 : .04) - st - .5 * low - lb); set(B.HEAD, 0, .1 * sw, (run ? .1 : 0) + st * .8 + .42 * low); if (run) { shout = p.me ? (p.puffed > .7 ? 1 : 0) : hands ? 0 : 1; hop0 = .05 * Math.abs(Math.cos(o.ph)); }
      if (say && !run && !hands && !low) { shout = 1; arm(-1, 2.6, .3 + .3 * Math.sin(t * 9), .5); }
    } else if (key === 'stand' || key === 'say') {
      const sway = Math.sin(t * .6 + sd) * .03; leg(1, .03, .05, .03 + sway, .02); leg(-1, -.02, .06, .05 - sway, .03); set(B.CHEST, 0, .1 * Math.sin(t * .35 + sd), -.02 + br * .012 - st);
      set(B.HEAD, 0, .55 * Math.sin(t * .5 + sd * 2) * Math.max(0, Math.sin(t * .23 + sd)), st * .7);
      if (p.crouch) { leg(1, 1.05, 1.62, .12, .12); leg(-1, .55, 1.7, .12, .6); set(B.CHEST, 0, .06 * Math.sin(t * .7), -.5); set(B.HEAD, 0, .5 * Math.sin(t * .9), .42); }
      arm(1, .04 + br * .02 + (p.crouch ? .5 : 0), .13, .22 + (p.crouch ? .9 : 0)); arm(-1, .04 - br * .02 + (p.crouch ? .5 : 0), .13, .22 + (p.crouch ? .9 : 0));
      if (K.prop === 'phone') { arm(1, .5, .1, 1.75, .35); arm(-1, .15, .16, .6, .5); set(B.HEAD, 0, .15, -.42); }
      else if (K.prop === 'cup') arm(1, .25 + Math.max(0, Math.sin(t * .4 + sd) - .8) * 2.4, .12, 1.45 + Math.max(0, Math.sin(t * .4 + sd) - .8) * 3, .3);
      else if (K.prop === 'stick') arm(1, .3, .24, .3); else if (bagR) arm(1, .06, bagOut, .1);
      else if (K.face === 'priest') { arm(1, .22, .1, 1.15, .85); arm(-1, .22, .1, 1.1, .85); }
      else if (o.idle === 2) { arm(1, .42, .1, 1.62, 1.1); arm(-1, .36, .1, 1.7, 1.1); }   // arms folded
      if (p.crouch) { if (say) shout = Math.sin(t * 14) > -.4 ? 1 : 0; } else if (key === 'say') { shout = Math.sin(t * 14) > -.4 ? 1 : 0;
        if (p.kind === 'child' && p.grandaCd > 0) { set(B.HEAD, 0, .55 * Math.sin(t * 10), 0); arm(1, .42, .1, 1.62, 1.1); arm(-1, .36, .1, 1.7, 1.1); }   // "No you're not."
        else { arm(-1, 2.45, .4 + .35 * Math.sin(t * 9), .6); set(B.HEAD, 0, 0, .08 + st * .7); } }
    } else if (key === 'angry') {
      leg(1, .12, .1, .1, -.02); leg(-1, -.1, .08, .1, .04); set(B.CHEST, 0, .12 * Math.sin(t * 8), -.14 - st * .5); set(B.HEAD, .06 * Math.sin(t * 15), 0, .1 + st * .4); shout = Math.sin(t * 17) > -.5 ? 1 : 0;
      const f = Math.sin(t * 15); arm(1, 2.25 + .15 * f, .55, .75 + .45 * f); if (o.idle === 1) arm(-1, 1.5, .5, .5 + .3 * Math.sin(t * 9)); else arm(-1, -.35, .75, 1.35, .3);   // shaking a fist, the other on the hip
    } else if (key === 'air') {   // off the ground: knees up on the way up, reaching for it on the way down
      const dn = clamp(.5 - (p.vz || 0) / 380, 0, 1), f = Math.sin(t * 15); leg(1, .95 - .75 * dn, 1.15 - .85 * dn, .08, -.35); leg(-1, .1 + .2 * dn, .85 - .55 * dn, .1, -.35); arm(1, 1.0 - .4 * dn, .5 + .65 * dn + .1 * f, .6 - .2 * dn); arm(-1, .5 - .1 * dn, .5 + .65 * dn - .1 * f, .7 - .3 * dn); set(B.CHEST, 0, 0, -.14 - st); set(B.HEAD, 0, 0, st * .6 + .1 - .35 * dn); if (p.vz < -330) { shout = 1; arm(1, 2.2, .7 + .4 * f, .4); arm(-1, 2.2, .7 - .4 * f, .4); }
    } else if (key === 'hop') { shout = 1; arm(1, 2.3, .8, .5); arm(-1, 2.3, .8, .5); leg(1, .35, .7, .15, -.2); leg(-1, .1, .5, .15, -.2); set(B.HEAD, 0, 0, .15); hop0 = Math.sin(clamp(p.jump / .6, 0, 1) * Math.PI) * .7; }
    else if (key === 'fly') { shout = 1; const f = t * 12 + sd;
      arm(1, .5 * Math.sin(f), 1.75 + .5 * Math.sin(f * 1.1), .35); arm(-1, .5 * Math.sin(f + 2), 1.75 + .5 * Math.sin(f * .9 + 1), .35); leg(1, .7 * Math.sin(f * .9), .5 + .4 * Math.sin(f), .4, -.4); leg(-1, .7 * Math.sin(f * .9 + 2.6), .5 + .4 * Math.sin(f + 2), .4, -.4); set(B.HEAD, 0, .2 * Math.sin(f), .2);
    } else if (key === 'down') { lie = p.lieA > 0 ? 1 : -1; const w = Math.sin(t * 3 + sd) * .06;
      if (lie > 0) { arm(1, .15, 1.35, .5 + w); arm(-1, .1, .8, 1.2, .2); leg(1, .75 + w, 1.25, .12, .2); leg(-1, .0, .06, .28, -.5); set(B.HEAD, 0, .35 + w * 2, .05); }
      else { arm(1, -.05, 2.3, .4); arm(-1, -.05, 1.1, .7, 1); leg(1, .02, .1, .2, -.9); leg(-1, .1, .7 + w * 3, .3, -.9); set(B.HEAD, 0, 1.1, .1); set(B.CHEST, 0, 0, .05); }
    } else { leg(1, 1.75, 2.2, .18, .35); leg(-1, 1.5, 2.25, .18, .5); arm(1, .75, .2, .25); arm(-1, .9, .25, .4); set(B.CHEST, 0, 0, -.55); set(B.HEAD, .25 * Math.sin(t * 9), 0, .3); }   // getting up: a crouch, shaking the head
    if (hands) handsOn(hands, p, K, t, sd, key === 'walk' || key === 'run' ? Math.sin(o.ph) : 0, key === 'run');
    if (p.puffed > .15 && !whole && !fly && !lie) { const h = p.puffed * Math.sin(t * (4 + 4 * p.puffed)); A[B.CHEST * 3 + 2] += -.07 * p.puffed + .055 * h; A[B.HEAD * 3 + 2] += .05 * p.puffed - .04 * h; }   // out of breath
    const sg = p.stagAt !== undefined && !fly && !lie ? 1 - (t * 1000 - p.stagAt) / 520 : 0;
    if (sg > 0 && sg <= 1) { const u = sg * Math.sin(sg * 9 + 1); A[B.CHEST * 3] += .4 * u; A[B.CHEST * 3 + 2] += .5 * sg; A[B.HEAD * 3] -= .3 * u; if (!hands) { arm(1, .7 * sg, 1.5 * sg, .5); arm(-1, .4 * sg, 1.3 * sg, .7); } o.k = 1; }   // knocked off his stride
    if (p.swing > 0 && p.item && p.item !== 'fists' && !fly && !lie) { const j = ease(Math.min(1, (.34 - p.swing) / .34)), b = Math.sin(j * Math.PI); arm(1, 2.55 - 2.0 * j, .3 - .35 * j, .75 - .6 * j, .25); arm(-1, 2.35 - 1.75 * j, -.05, .95 - .55 * j, .6); set(B.CHEST, 0, .6 - 1.15 * j, .16 - .45 * j); set(B.HEAD, 0, -.3 + .5 * j, 0); A[B.PEL * 3 + 1] += .15 * b; o.k = Math.max(o.k, .8); }   // two hands on it, and down
    else if (p.swing > 0 && !fly && !lie) { const j = Math.sin(Math.min(1, (.34 - p.swing) / .34) * Math.PI), s = p.hand || 1; arm(s, .5 + 1.1 * j, .08, 1.7 * (1 - j)); arm(-s, .55, .1, 1.8); set(B.CHEST, 0, s * .45 * j, -.1 - .12 * j); o.k = 1; }   // a dig
    if (p.up > 0 && !fly && !lie) { arm(1, 2.9, .25, .25); arm(-1, 2.9, .25, .25); }   // hands up
    for (let k = 0; k < A.length; k++) o.cur[k] = o.from[k] + (A[k] - o.from[k]) * e;
    // ---- the hips: how high (so the lower foot is on the ground), and which way up
    const C = o.cur, reach = (h, s) => .415 * Math.cos(C[h * 3 + 2]) + .415 * Math.cos(C[h * 3 + 2] + C[s * 3 + 2]);
    if (fly) { Q.setFromAxisAngle(Y, -o.yaw).multiply(Q2.setFromAxisAngle(Zx, -p.rot)).multiply(Q2.setFromAxisAngle(Y, sd + p.rot * .3)); }
    else { Q.setFromAxisAngle(Y, -o.yaw); if (lie) { Q.multiply(Q2.setFromAxisAngle(Zx, lie * Math.PI / 2)); if (!(p.z > 2)) Q.premultiply(tiltTo(p.x, p.y, 7)); }
      else if (whole === 'swim' || whole === 'crawl') Q.multiply(Q2.setFromAxisAngle(Zx, -o.lean)).multiply(Q2.setFromAxisAngle(Y, o.roll)); else if (whole === 'roll') Q.multiply(Q2.setFromAxisAngle(Zx, -(p.bodyT ?? p.poseT ?? 0) * 12.566)); }
    const hgt = fly ? .95 : tall ? tall : lie ? .15 + (K.belly || 0) * (lie < 0) : Math.max(reach(B.THL, B.SHL), reach(B.THR, B.SHR)) + .12 + hop0 + (o.hop || 0);
    o.q.copy(o.qf).slerp(Q, e); o.h = o.hf + (hgt - o.hf) * e;
    // ---- bones to matrices
    const s = o.s, bh = o.h, gy = groundH(p.x, p.y) + p.z;
    L.compose(V.set(p.x, gy + bh * s, p.y), o.q, Sv.set(s, s, s));
    for (let b = 0; b < NB; b++) {
      const pv = PIVOT[b], par = PARENT[b]; E.set(C[b * 3], C[b * 3 + 1], C[b * 3 + 2]); Q.setFromEuler(E);
      if (b === 0) { M[0].copy(L).multiply(O.compose(V.set(0, 0, 0), Q, one)); }
      else { const pp = PIVOT[par], hs = b === B.HEAD ? K.head || 1.13 : 1; O.compose(V.set(pv[0] - pp[0], pv[1] - pp[1], pv[2] - pp[2]), Q, Sv.set(hs, hs, hs)); M[b].multiplyMatrices(M[par], O); }
      if (b === B.PROP && (p.item || BARE[pose])) { const m = M[b].elements; for (let q = 0; q < 11; q++) m[q] *= 1e-4; }   // (put away: there's something else in that hand)
      else if (b === B.PROP && K.prop && K.prop !== 'phone' && !fly && !lie && !(K.prop === 'stick' && (key === 'angry' || key === 'run')) && key !== 'hop') {   // bags, cups and sticks hang or stand upright
        const m = M[b].elements; Q.setFromAxisAngle(Y, -o.yaw).multiply(Q2.setFromAxisAngle(Zx, K.prop === 'stick' ? (walking ? .22 * Math.sin(o.ph) : .06) : K.prop === 'cup' ? 0 : .12 * Math.sin(o.ph + .6))); V.set(m[12], m[13], m[14]); M[b].compose(V, Q, Sv.set(s, s, s)); }
    }
    // where his hands are, and which way the right one's pointing (out along the fingers): for what he's holding
    { const g = o.grip, m = M[B.FOR].elements, l = M[B.FOL].elements; g.x = m[0] * .02 - m[4] * .32 + m[8] * .01 + m[12]; g.y = m[1] * .02 - m[5] * .32 + m[9] * .01 + m[13]; g.z = m[2] * .02 - m[6] * .32 + m[10] * .01 + m[14]; g.lx = l[0] * .02 - l[4] * .32 - l[8] * .01 + l[12]; g.ly = l[1] * .02 - l[5] * .32 - l[9] * .01 + l[13]; g.lz = l[2] * .02 - l[6] * .32 - l[10] * .01 + l[14];
      g.dx = -m[4] / s; g.dy = -m[5] / s; g.dz = -m[6] / s; g.ux = m[0] / s; g.uy = m[1] / s; g.uz = m[2] / s; g.a = o.yaw; g.seen = t; }
    for (let b = 0; b < NB; b++) { const pv = PIVOT[b]; write(row, b, O.copy(M[b]).multiply(L.makeTranslation(-pv[0], -pv[1], -pv[2]))); }
    data[(row * TW + NB * 3) * 4] = shout;
    if (p.gore) p.gore.paint(data, row * TW * 4, o);
  }

  function cow(w, o, t, dt) {
    const want = w.a + (w.dirn > 0 ? Math.PI / 2 : -Math.PI / 2); if (o.yaw === null) { o.yaw = want; o.x = w.x; o.y = w.y; }
    const walking = w.wait <= 0, moved = Math.hypot(w.x - o.x, w.y - o.y); o.x = w.x; o.y = w.y; o.yaw += wrap(want - o.yaw) * Math.min(1, dt * 1.6);
    const s = (BEAST ? BEAST.scale : COW_SCALE) * scale; if (moved < 60) o.ph += moved / (s * 1.05) * 6.2832; o.g += ((walking ? 0 : 1) - o.g) * Math.min(1, dt * 1.5);
    const moo = w.mooT > 0, graze = moo ? 0 : o.g * clamp(Math.sin(t * .3 + o.seed * 9) * 2 + 1, 0, 1); A.fill(0);
    if (BEAST) BEAST.pose(set, o, t, moo, clamp);
    else { set(CB.NECK, 0, moo ? 0 : .25 * Math.sin(t * .5 + o.seed * 5) * (1 - graze), moo ? .35 : -1.05 * graze + .05 * Math.sin(o.ph * 2) * (1 - o.g)); set(CB.HEAD, .04 * Math.sin(t * 5) * graze, 0, moo ? .3 : -.3 * graze);
    for (let k = 0; k < 4; k++) { const f = o.ph + [Math.PI / 2, Math.PI * 1.5, 0, Math.PI][k], g = 1 - o.g, c = Math.pow(Math.max(0, Math.cos(f + .4)), 1.4); set(CB.U0 + k, 0, 0, .3 * Math.sin(f) * g); set(CB.L0 + k, 0, 0, (k > 1 ? .55 : -.8) * c * g); }
    set(CB.TAIL, .35 * Math.sin(t * 1.7 + o.seed * 7) * Math.max(0, Math.sin(t * .6 + o.seed)), 0, -.06); }
    const y = groundH(w.x, w.y); Q.setFromAxisAngle(Y, -o.yaw).premultiply(tiltTo(w.x, w.y, 12)); o.dead = clamp((o.dead || 0) + (w.dead ? dt * 2.4 : -9), 0, 1); if (o.dead > 0) Q.multiply(Q2.setFromAxisAngle(X, 1.48 * o.dead * o.dead)); if (BEAST) Q.multiply(Q2.setFromAxisAngle(X, BEAST.waddle * Math.sin(o.ph) * (1 - o.g)));   // (a roll from foot to foot)
    L.compose(V.set(w.x, y + (CPV[0][1] * (1 - .72 * (o.dead || 0)) - .015 * Math.abs(Math.sin(o.ph)) * (1 - o.g)) * s, w.y), Q, Sv.set(s, s, s)); M[0].copy(L);
    for (let b = 1; b < NCB; b++) { const pv = CPV[b], pp = CPV[CPR[b]]; E.set(A[b * 3], A[b * 3 + 1], A[b * 3 + 2]); O.compose(V.set(pv[0] - pp[0], pv[1] - pp[1], pv[2] - pp[2]), Q.setFromEuler(E), one); M[b].multiplyMatrices(M[CPR[b]], O); }
    for (let b = 0; b < NCB; b++) { const pv = CPV[b]; write(o.row, b, O.copy(M[b]).multiply(L.makeTranslation(-pv[0], -pv[1], -pv[2]))); }
  }

  // ---- sheep
  const S_PARS = BIRD ? BIRD.pars : SHEEP_PARS, S_MAIN = BIRD ? BIRD.main : SHEEP_MAIN, S_SIZE = BIRD ? BIRD.scale : SHEEP_SCALE, S_MID = BIRD ? BIRD.mid : .5, S_STEP = BIRD ? BIRD.step : .62;
  const SU = { uPiv: { value: (BIRD ? BIRD.pivot : SPIVOT).map(p => new THREE.Vector3(...p)) }, uSunDir }, spp = 'sM * (position - sP) + sP', snn = 'sM * normal';
  const sg = (() => { const m = BIRD ? BIRD.build(hash) : buildSheep(hash), g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(m.p, 3)); g.setAttribute('normal', f(m.n, 3)); g.setAttribute('uv', f(m.t, 2)); g.setAttribute('color', f(m.c, 3)); g.setAttribute('aSkin', f(m.k, 4)); g.setIndex(m.i); return g; })();
  const aAnim = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SHEEP * 4), 4), aMark = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SHEEP * 4), 4);
  aAnim.setUsage(THREE.DynamicDrawUsage); aMark.setUsage(THREE.DynamicDrawUsage); sg.setAttribute('aAnim', aAnim); sg.setAttribute('aMark', aMark);
  const flock = new THREE.InstancedMesh(sg, dress(lambert(), SU, S_PARS, S_MAIN, spp, snn, '', 1.25), MAX_SHEEP); flock.customDepthMaterial = dress(depth(), SU, S_PARS, S_MAIN, spp, snn);
  flock.castShadow = flock.receiveShadow = true; flock.frustumCulled = false; flock.count = 0; flock.name = 'sheep'; group.add(flock);
  const stats = { people: 0, trianglesPeopleAndCows: 0, trianglesPerSheep: sg.index.count / 3, vertices: 0 }, MARK = ['#2d5fb8', '#c0353a', '#2f8f55', '#d8742a'].map(lin);
  const sheepRig = new WeakMap();
  function oneSheep(w, i, n, t, dt) {
    let o = sheepRig.get(w); if (!o) sheepRig.set(w, o = { yaw: hash(i, 3) * 6.28, x: w.x, y: w.y, ph: hash(i, 4) * 6, g: 0, k: 0 });
    const s = S_SIZE * scale * (.92 + hash(i, 8) * .16), moved = Math.hypot(w.x - o.x, w.y - o.y), walking = w.state === 'walk' && w.wait <= 0;
    if (walking && moved > .02 && moved < 60) o.yaw += wrap(Math.atan2(w.y - o.y, w.x - o.x) - o.yaw) * Math.min(1, dt * 6); o.x = w.x; o.y = w.y; if (moved < 60) o.ph += moved / (s * S_STEP) * 6.2832;
    const down = w.state === 'down', fly = w.state === 'fly'; o.k += ((down ? 1 : 0) - o.k) * Math.min(1, dt * 14); o.g += ((w.state === 'walk' && !walking && hash(i, 9) < .8 ? 1 : 0) - o.g) * Math.min(1, dt * 3);
    Q.setFromAxisAngle(Y, -o.yaw); let lift = S_MID;
    if (fly) Q.multiply(Q2.setFromAxisAngle(Zx, w.rot)); else { if (o.k > .01) { E.set(Math.PI * o.k, 0, 0); Q.multiply(Q2.setFromEuler(E)); lift = S_MID * (1 - .4 * o.k); } Q.premultiply(tiltTo(w.x, w.y, 6)); }
    // (turned about its middle, half a metre up)
    V.set(0, -S_MID * s, 0).applyQuaternion(Q); V.x += w.x; V.z += w.y; V.y += groundH(w.x, w.y) + w.z + lift * s + (walking ? Math.abs(Math.sin(o.ph)) * .02 * s : 0);
    flock.setMatrixAt(n, L.compose(V, Q, Sv.set(s, s, s)));
    aAnim.setXYZW(n, fly || down ? (w.dead ? i : t * 9 + i) : o.ph, walking ? .45 : 0, fly || down ? .3 : -1.15 * o.g + (walking ? .06 * Math.sin(o.ph * 2) : 0), fly || down ? .7 : 0);
    const c = MARK[Math.floor(i / 3) % MARK.length]; aMark.setXYZW(n, c[0], c[1], c[2], .86 + hash(i, 6) * .2);   // (each trio is one farmer's: the same colour mark)
  }

  // ---- once a frame
  function sync(now, peds, sheep, cows, { cams = [], player = null } = {}) {
    if (!mesh || peds.length !== rig.length) reset(peds, cows);
    const t = now / 1000, dt = lastNow ? clamp((now - lastNow) / 1000, 0, .1) : 0; lastNow = now;
    const seen = (x, y) => { if (!cams.length) return true; for (const c of cams) { const e = c.matrixWorld.elements, ax = x - e[12], az = y - e[14], d = Math.hypot(ax, az); if (d < 500 || (d < maxDist && (ax * -e[8] + az * -e[10]) > -.1 * d)) return true; } return false; };
    for (let c = 0; c < Math.min(40, rig.length); c++) { const k = checkAt++ % rig.length, p = peds[k], o = rig[k]; if (p.kind !== o.kind || p.outfit !== o.outfit || p.gang !== o.gang) { who = peds; dressAgain(k); break; } }   // (a few looked at each frame)
    let n = 0, lo = -1, hi = -1; const mark = r => { if (lo < 0) lo = r; hi = r; };
    peds.forEach((p, i) => { if (seen(p.x, p.y)) { person(p, rig[i], i, t, dt, player); n++; mark(i); } else { rig[i].x = p.x; rig[i].y = p.y; rig[i].key = ''; data.fill(0, i * TW * 4, (i + 1) * TW * 4); } });
    cows.forEach((w, i) => { const o = cowRig[i]; if (seen(w.x, w.y)) { cow(w, o, t, dt); mark(o.row); } else { o.yaw = null; data.fill(0, o.row * TW * 4, (o.row + 1) * TW * 4); } });
    mesh.visible = lo >= 0; if (lo >= 0) mesh.geometry.setDrawRange(starts[lo], starts[hi + 1] - starts[lo]);   // (each village's people come together, so most of the others are skipped)
    uBones.value.needsUpdate = true; stats.drawnPeople = n; n = 0;
    sheep.forEach((w, i) => { if (n < MAX_SHEEP && seen(w.x, w.y)) oneSheep(w, i, n++, t, dt); });
    flock.count = n; flock.visible = n > 0; flock.instanceMatrix.needsUpdate = aAnim.needsUpdate = aMark.needsUpdate = true; stats.drawnSheep = n;
  }
  function dispose() { if (mesh) { mesh.geometry.dispose(); uBones.value.dispose(); } sg.dispose(); flock.dispose(); mat.dispose(); dmat.dispose(); tex.dispose(); }
  return { group, reset, sync, gripOf: p => rigOf.get(p)?.grip, wardrobeOf: p => rigOf.get(p)?.K, bodyOf(p) { const o = rigOf.get(p); return o ? { o, data, at: o.row * TW * 4, s: o.s, K: o.K, P, N, Tx, C, S, Ix, i0: starts[o.row], i1: starts[o.row + 1] } : null; }, dispose, stats, texture: tex };
}
