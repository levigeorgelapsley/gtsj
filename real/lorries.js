// The lorries that aren't the army's: a box lorry out of a yard in the Laggan and a creamery's milk tanker. Made the way the garage's cars are
// (see the top of real/garage-cars.js); the cab takes any colour. Nobody's yard and nobody's creamery: both made up.
// makeLorries(tools) returns { boxlorry, tanker }: (B, addWheelObj, c) => { arm, tail }
import { sign, write, mud, matt } from './garage-cars.js';

export const LORRY_SPECS = { boxlorry: { len: 110, wid: 40 }, tanker: { len: 110, wid: 40 } };
export const LORRY_PARTS = { boxlorry: { n: 53.5, w: 18.2, d: [34, 48.6], low: 18 }, tanker: { n: 53.5, w: 18.2, d: [34, 48.6], low: 18 } };
const cells = (y0, y1, half) => (cell, s) => { const X = s.x0 + 1, k = Math.min(1020 / (2 * X), 350 / (y1 - y0)), w = (half + 0.6) * k; return { side: cell(0, 0, k, -X, X, y0, y1), front: cell(0, 360, k, -0.6, half, y0, y1), rear: cell(w + 4, 360, k, -0.6, half, y0, y1) }; };
const plate = (T, txt) => { T.P.plate = T.px(770, 740, 224, 48); T.P.plate.raw((c, w, h) => { c.fillStyle = '#f3f3ee'; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4); c.fillStyle = '#0b3fa8'; c.fillRect(4, 4, 26, h - 8); write(c, 'IRL', 17, h - 12, 12, '#fff', 'sans-serif'); write(c, txt, 126, h / 2 + 2, 36, '#111', 'bold 35px ' + T.F1, 184); }); };

const shape = paint => ({
  paint, metal: 0.1, x0: 53.5, wheel: { f: 35, r: -31, R: 8.6, z: 14.4 }, AR: 9.8, sill: 6, HW: 18.2,
  F: [[5, 52], [8, 53.4], [14, 53.5], [22, 53.3], [26, 52.6]], R: [[5, 52.6], [8, 53], [26, 53]], nF: 4, nR: 9, LF: 7, LR: 2,
  W: [[5, -0.5], [8, 0], [24, 0], [27, 0]], shoulder: 0, cr: [[-54, 22], [54, 22]], T: [[-54, 13], [18.6, 13], [20.4, 25], [54, 25]], roll: 0, crown: 0.3, flare: 0.4,
  GF: [[20, 53], [26, 52.5], [34, 50.8], [44, 47.6]], GR: [[20, -20.6], [44, -21.2]], GW: [[20, 18.2], [26, 18.1], [34, 17.6], [44, 16.4]], nG: 4.4, LGF: 6, LGR: 1.6,
  roof: [[19, 42.4], [28, 43.2], [46, 42.6]], rcrown: 0.9, crownX: -23, cowl: 80, boot: -80,
});
function paint(T, name, no) {
  const { s, C, base, mesh, screen } = T, c = C[name], blk = '#17181b', SIL = '#b9bec3';
  T.rim('rx', 0, g => { T.disc(g, 60, T.metal(g, '#c4c9ce', '#8f959b')); T.nuts(g, 10, 45, 6, '#17181a'); T.lipRing(g, 58, 5, '#d9dde0'); T.disc(g, 28, '#7c8288'); T.nuts(g, 10, 21, 2.6, '#d9dde0'); T.disc(g, 11, '#565b60'); });
  c.side.draw(p => {
    base(p, s, 11); p.rect(-60, 4, 19.8, 14, '#24262a');
    for (const [a, b] of [[-19, 18]]) { p.rect(a, 6.4, b, 8.2, SIL); p.rect(a, 9.6, b, 11.4, SIL); for (let x = a + 1; x < b; x += 8.8) p.rect(x, 6.4, x + 1, 13, '#8d9298'); }   // the rails that keep cyclists out from under it
    p.fill([[4, 5.6], [17, 5.6], [17, 12.6], [4, 12.6]], '#3b3f44', 1); p.fill([[4.4, 6], [16.6, 6], [16.6, 12.2], [4.4, 12.2]], T.metal ? '#a9afb5' : SIL, 1); for (const x of [7, 13.6]) p.rect(x, 5.8, x + 0.8, 12.4, '#4a4e53');   // the diesel tank
    p.gap([[21.4, 41.6], [21.4, 7]]); for (const [a, b] of [[34, 48.6]]) { p.gap([[a, 41.4], [a, 21], [a + 0.4, 18]]); p.gap([[b, 41.2], [b, 21], [46.6, 18.6], [a + 0.4, 18]]); p.gap([[a, 41.4], [b, 41.2]]); p.oval(a + 2.6, 23.2, 1.8, 0.7, 'rgba(0,0,0,.65)'); }
    p.glass([[35.6, 26.2, 0.9], [47, 25.6, 0.8], [46.2, 39.4, 0.9], [35.6, 39.8, 0.8]], 0.9, 0.9); p.fill([[23.4, 27.5, 0.8], [32, 27.5, 0.8], [32, 39, 0.8], [23.4, 39, 0.8]], 'rgba(0,0,0,.18)', 0.5);
    p.fill([[60, 4], [44.4, 4], [45, 12], [48, 14.4], [60, 14.4]], blk, 0.5); p.rect(45.6, 15.6, 48.6, 16.6, 'rgba(0,0,0,.5)');
    p.lens([[50.6, 15], [56, 15], [56, 18.4], [51.2, 18.4]], '#e58a1c', 0.3); for (const x of [-48, -14, 19]) p.lens([[x, 9], [x + 1.9, 9], [x + 1.9, 10.2], [x, 10.2]], '#e58a1c', 0.1);
  });
  c.front.draw(p => {
    base(p, s, 9); p.rect(-1, 4, 20, 14.4, blk); p.fill([[-9, 16], [11, 16, 1], [12, 23.4, 1], [-9, 23.4]], '#0f1012', 0.4); mesh(p, -1, 16.4, 11.4, 23, 1); for (const y of [18, 20.2]) p.rect(-1, y, 11.6, y + 0.5, SIL); p.oval(0, 20, 2.1, 2.1, SIL); p.oval(0, 20, 1.5, 1.5, '#17191c'); p.fill([[-1, 19.2], [0, 21.1], [1, 19.2]], SIL);
    p.fill([[10.6, 6.6, 0.6], [18.6, 6.6], [18.6, 13], [10.6, 13, 0.6]], '#26282c', 0.6); p.lens([[11.4, 7.3, 0.4], [16.2, 7.3, 0.4], [16.2, 12.3, 0.4], [11.4, 12.3, 0.4]], '#aeb8c0', 0.3); p.lamp(13.8, 9.8, 1.7); p.lens([[16.6, 7.3], [18.6, 7.3], [18.6, 12.3], [16.6, 12.3]], '#e58a1c', 0.2); mesh(p, -1, 6.4, 9, 9.4, 1); p.rect(-1, 10.4, 5.4, 13, blk);
    p.rect(-1, 24.4, 20, 26, '#101113'); p.glass(screen(s, 25.6, 39.8, 0.9), 1.4, 1); p.line([[1, 26], [7, 27.4], [11, 32]], '#08080a', 0.5); p.rect(-1, 40.4, 17, 41.4, '#101113');
  });
  c.rear.draw(p => { base(p, s, 7); p.rect(-1, 4, 20, 14, '#1c1d20'); p.fill([[-9, 5.4], [18, 5.4], [18, 7.2], [-9, 7.2]], '#c9ced3', 0.2); for (let x = 0; x < 18; x += 3) p.fill([[x, 5.4], [x + 1.5, 5.4], [x + 2.4, 7.2], [x + 0.9, 7.2]], '#c4181c', 0);
    p.tail([[9.6, 8.6, 0.4], [9.6, 12.4, 0.4], [17.4, 12.4, 0.4], [17.4, 8.6, 0.4]], 0.4, () => { p.rect(12, 8, 14.2, 13, '#d98018'); p.rect(9.4, 8, 11.8, 13, '#d9cfca'); }); mud(T, 5, '92,80,60', 12, 0); });
  plate(T, no);
}
// everything the two have the same: the cab's mirrors and the wind deflector, the steps, the frame underneath, mudflaps
function cab(K, lo, T) {
  const { s, tub, house, place, box, rbox, bar } = T, S = matt(T, K), Rb = (a, b, c, r) => lo ? box(a, b, c) : rbox(a, b, c, r); tub(K, s, lo); house(K, s, lo);
  if (!lo) { S(place(rbox(1.8, 9, 4.2, 0.8), 51, 33.4, 22), '#17181a', { g: 0.4 }); S(place(rbox(1.6, 3.6, 4, 0.7), 51, 27, 22), '#17181a', { g: 0.4 }); S(bar([49, 39.4, 16.6], [51, 37, 21.6], 0.45), '#17181a'); S(bar([51, 25.4, 18], [51, 25.4, 21.6], 0.45), '#17181a'); T.handle(K, 36.6, 23.2, s.HW + 0.1, '#1b1c1f', 0); for (const x of [23.4, 32.4]) S(bar([x, 16, 18.8], [x, 26, 18.8], 0.4), '#c9ced3', { g: 1 }); S(place(rbox(12, 0.8, 2.6, 0.3), 44, 7.4, 18), '#33363a'); }
  S(place(box(0.6, 8, 8), -42.4, 7, 13.6), '#141517'); K.mirror(); S(place(Rb(4, 3.2, 37.4, 1.2), 53.2, 5.4, 0), '#1c1e21', { g: 0.5 }); S(place(Rb(5, 1.6, 33, 0.6), -50, 13.4, 0), '#33363b');
  { const g = Rb(17, 9, 31, 2.4), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 2) p.setY(i, Math.min(p.getY(i), -1.5)); else if (p.getX(i) > -6) p.setY(i, Math.min(p.getY(i), 2.4)); g.computeVertexNormals(); K.put(place(g, 30, 47, 0), s.paint, { g: 1, m: s.metal }); }   // the wind deflector: only as tall as it can afford
  if (!lo) { for (const k of [-1, 1]) S(place(rbox(1.2, 1.4, 2.4, 0.4), 45, 44.2, k * 11), '#e58a1c', { g: 0.9 }); K.put(bar([40, 43, 13], [36, 55, 13], 0.16, 0.08, 5), '#111113'); S(place(T.tube(1.6, 1.6, 17, 10), 19.6, 33, 16), '#a4aab0', { g: 1.1, m: 0.6 }); }
}
function inside(K, T) { const { s, place, box, rbox } = T, S = matt(T, K); T.cabin(K, s, { seat: 22, x: 40, z: 7.6, dash: 49, dashW: 31, back: 23, cloth: '#2f3338', nohead: true, who: T.people.driver || T.people.local0 }); S(place(box(0.8, 32, 34), 21.8, 25, 0), '#2a2c30'); S(place(rbox(4, 9, 26, 1.2), 25, 24, 0), '#23262b'); }

const CARS = {
  boxlorry: {
    folk: ['fella', 'local1', 'oulfella'], shape: shape('#1d56a8'), cells: cells(4, 44.6, 19), tyre: 6, rim: 'rx', wheel: { lip: '#a4a9ae', dish: 0.5, dish2: 0.75, rim: 0.66 }, armAt: [41, 28, 18],
    paint(T) {
      paint(T, 'boxlorry', '12-DL-8804');
      sign(T, 'name', 'a', (g, w, h) => { g.fillStyle = '#eceae2'; g.fillRect(0, 0, w, h); write(g, 'LAGGAN HAULAGE', w / 2, 40, 44, '#1b3f7a', 'italic bold 44px Arial', w - 14); g.fillStyle = '#c4581a'; g.fillRect(10, 64, w - 20, 5); write(g, 'If it fell off, it wasn\'t us', w / 2, 92, 25, '#33363b', 'italic 25px Georgia, serif', w - 20); });
      sign(T, 'back', 'b', (g, w, h) => { g.fillStyle = '#eceae2'; g.fillRect(0, 0, w, h); write(g, 'HOW\'S ME DRIVING?', w / 2, 40, 36, '#1b3f7a', 'bold 36px Arial', w - 20); write(g, 'Tell somebody else', w / 2, 86, 28, '#33363b', 'italic 28px Georgia, serif', w - 20); });
      sign(T, 'head', 'e', (g, w, h) => { g.fillStyle = '#1b3f7a'; g.fillRect(0, 0, w, h); write(g, 'LAGGAN', w / 2, h / 2 + 3, 56, '#eceae2', 'bold 56px Arial', w - 20); });
    },
    make(K, lo, T) {
      const { place, box, rbox, card, P, PI, s } = T, S = matt(T, K), W = '#eceae2', AL = '#a9aeb3'; cab(K, lo, T);
      S(place(box(70, 42, 38), -18, 35.4, 0), W, { g: 0.75 }); S(place(box(71, 1.6, 38.8), -18, 14.6, 0), AL, { g: 0.7, m: 0.3 }); S(place(box(71, 1.4, 38.8), -18, 56.2, 0), AL, { g: 0.7, m: 0.3 }); for (const x of [-53, 17]) for (const z of [-1, 1]) S(place(box(1.5, 42, 1.5), x, 35.4, z * 18.8), AL, { g: 0.7, m: 0.3 });
      if (!lo) { for (let i = 1; i < 10; i++) for (const z of [-1, 1]) S(place(box(0.35, 40, 0.3), -53 + i * 7, 35.4, z * 19.05), '#cfcdc4', { g: 0.4 });   // the panels
        for (const z of [-9, 9]) S(place(box(0.4, 38, 17), -53.2, 35, z), '#e2e0d7', { g: 0.6 }); for (const z of [-13, -3, 3, 13]) { S(place(box(0.7, 39, 0.7), -53.6, 35, z), '#8d9298', { g: 0.9, m: 0.4 }); S(place(box(0.9, 1, 3), -53.8, 26, z), '#5a5f64'); } S(place(rbox(5, 9, 30, 1), 19.4, 50, 0), '#d8dadb', { g: 0.5 }); S(place(box(0.6, 6.4, 22), 22, 50, 0), '#2a2d31'); }   // the fridge on the front of it: it sings
      for (const k of [-1, 1]) { const a = k > 0 ? 0 : PI; card(K, P.name, 54, 19, -18, 37, k * 19.35, a, 0, 0.6); for (let i = 0; i < 6; i++) S(place(box(5, 0.8, 0.2), -50 + i * 12.6, 14.8, k * 19.5), i % 2 ? '#c4181c' : '#e8a01a', { g: 1 }); }
      card(K, P.back, 26, 9.2, -53.95, 45.4, 0, -PI / 2, 0, 0.5); card(K, P.plate, 8.8, 1.9, -54.4, 10.6, 0, -PI / 2); card(K, P.plate, 8.8, 1.9, 54.2, 11.6, 0, PI / 2); card(K, P.head, 17, 4.6, 38.7, 47.2, 0, PI / 2, -1.2, 0.6); if (lo) return true; inside(K, T); return true;
    },
  },
  tanker: {
    folk: ['oulfella', 'fella', 'local1'], shape: shape('#1f7a4a'), cells: cells(4, 44.6, 19), tyre: 6, rim: 'rx', wheel: { lip: '#a4a9ae', dish: 0.5, dish2: 0.75, rim: 0.66 }, armAt: [41, 28, 18],
    paint(T) {
      paint(T, 'tanker', '05-DL-4410');
      sign(T, 'name', 'a', (g, w, h) => { g.fillStyle = '#f2f0e6'; g.fillRect(0, 0, w, h); write(g, 'HUNGRY HILL', w / 2, 32, 40, '#14653a', 'bold 40px Georgia, serif', w - 20); write(g, 'CREAMERY', w / 2, 70, 34, '#14653a', 'bold 34px Georgia, serif', w - 60); write(g, 'milk, mostly', w / 2, 102, 23, '#8a5a2a', 'italic 23px Georgia, serif'); });
      sign(T, 'back', 'b', (g, w, h) => { g.fillStyle = '#f7d21c'; g.fillRect(0, 0, w, h); write(g, 'LONG VEHICLE', w / 2, 38, 44, '#111', 'bold 44px Arial', w - 20); write(g, '(it isn\'t really)', w / 2, 86, 26, '#111', 'italic 26px Georgia, serif', w - 20); });
      sign(T, 'head', 'e', (g, w, h) => { g.fillStyle = '#14653a'; g.fillRect(0, 0, w, h); write(g, 'MILK', w / 2, h / 2 + 3, 60, '#f2f0e6', 'bold 60px Arial', w - 20); });
    },
    make(K, lo, T) {
      const { place, box, tube, ball, bar, card, P, PI, THREE } = T, S = matt(T, K), ST = '#c9ced2', o = { g: 1.25, m: 0.72 }, n = lo ? 12 : 26; cab(K, lo, T);
      const X = -18, Y = 32, rz = 18.6, ry = 15.4, st = (g, c, q) => S(g, c, q); st(place(tube(1, 1, 62, n, true).rotateZ(PI / 2), X, Y, 0, 0, 0, 0, 1, ry, rz), ST, o); for (const k of [-1, 1]) st(place(ball(n, lo ? 6 : 12), X + k * 31, Y, 0, 0, 0, 0, 5, ry, rz), ST, o);
      for (const x of lo ? [-47, 11] : [-47, -32.5, -18, -3.5, 11]) st(place(tube(1, 1, 1.2, n, true).rotateZ(PI / 2), x, Y, 0, 0, 0, 0, 1, ry + 0.5, rz + 0.5), '#9aa0a6', { g: 1.1, m: 0.6 }); st(place(box(66, 3, 25), X, 15.4, 0), '#2a2c30'); for (const x of [-44, -18, 8]) st(place(box(3, 7, 31), x, 18, 0), '#33363b');
      st(place(box(58, 0.5, 7), X, Y + ry + 1.2, 0), '#8d9298', { g: 0.5 }); if (!lo) { for (const x of [-34, -18, -2]) { st(place(tube(3.4, 3.4, 2, 16), x, Y + ry + 1.6, 0), '#b9bec3', o); st(place(tube(3.8, 3.8, 0.7, 16), x, Y + ry + 2.8, 0), '#8d9298', o); } for (const z of [-4.4, 4.4]) { st(bar([-46, Y + ry + 6.4, z], [10, Y + ry + 6.4, z], 0.35), '#c9ced3', { g: 1 }); for (const x of [-46, -27, -8, 10]) st(bar([x, Y + ry, z], [x, Y + ry + 6.4, z], 0.35), '#c9ced3', { g: 1 }); }
        for (const z of [-3, 3]) st(bar([-55.2, 14, z], [-54.4, Y + ry + 3, z], 0.4), '#c9ced3', { g: 1 }); for (let i = 0; i < 11; i++) st(bar([-55, 16 + i * 3.1, -3], [-55, 16 + i * 3.1, 3], 0.3), '#c9ced3', { g: 1 }); st(place(tube(2.2, 2.2, 5, 14).rotateZ(PI / 2), -53.6, 17.4, 11), '#8a3b2a', { g: 0.8 }); st(place(new THREE.TorusGeometry(5, 1.1, 6, 18), -53.4, 22, -11, 0, PI / 2), '#1b1c1f'); }   // hatches, the ladder, the hose
      for (const k of [-1, 1]) { const a = k > 0 ? 0 : PI; card(K, P.name, 40, 13.6, X, Y + 1, k * (rz + 0.65), a, 0, 0.6); }
      card(K, P.back, 15, 5.3, -54.4, 32, 0, -PI / 2, 0, 0.5); card(K, P.plate, 8.8, 1.9, -54.4, 10.6, 0, -PI / 2); card(K, P.plate, 8.8, 1.9, 54.2, 11.6, 0, PI / 2); card(K, P.head, 17, 4.6, 38.7, 47.2, 0, PI / 2, -1.2, 0.6); if (lo) return true; inside(K, T); return true;
    },
  },
};

export function makeLorries(tools) {
  const out = {}, made = {}; for (const name in CARS) out[name] = (B, add, c) => (made[name] ||= tools.more(Object.assign({ name, from: CARS[name].shape.paint }, CARS[name])))[name](B, add, c); return out;
}
