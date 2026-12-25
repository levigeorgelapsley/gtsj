// The ambulance and the fire engine, made the way the garage's cars are (see the top of real/garage-cars.js): curves, drawings and extras.
// makeService(tools) returns { ambulance, fireengine }: (B, addWheelObj, c) => { arm, tail }. The blue lamps are game/worldprops.js's.
import { sign, write, mud, matt } from './garage-cars.js';

export const BLUES = { ambulance: [[17, 43.4, 8, 0], [17, 43.4, -8, 1], [-37, 43, 12, 1], [-37, 43, -12, 0]], fireengine: [[42, 46.4, 10, 0], [42, 46.4, -10, 1]] };
const YEL = '#f0e012', GRN = '#0b7a3c', RED = '#c4141a', LIME = '#e8f01c', SIL = '#c3c8cc';
// (as garage-cars.js's cells, for something wider)
const cells = (y0, y1, half) => (cell, s) => { const X = s.x0 + 1, k = Math.min(1020 / (2 * X), 350 / (y1 - y0)), w = (half + 0.6) * k; return { side: cell(0, 0, k, -X, X, y0, y1), front: cell(0, 360, k, -0.6, half, y0, y1), rear: cell(w + 4, 360, k, -0.6, half, y0, y1) }; };
const plate = (T, txt) => { T.P.plate = T.px(770, 740, 224, 48); T.P.plate.raw((c, w, h) => { c.fillStyle = '#f3f3ee'; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4); c.fillStyle = '#0b3fa8'; c.fillRect(4, 4, 26, h - 8); write(c, 'IRL', 17, h - 12, 12, '#fff', 'sans-serif'); write(c, txt, 126, h / 2 + 2, 36, '#111', 'bold 35px ' + T.F1, 184); }); };
const plates = (T, K, xf, yf, xr, yr) => { T.card(K, T.P.plate, 8.6, 1.84, xf, yf, 0, Math.PI / 2); T.card(K, T.P.plate, 8.6, 1.84, xr, yr, 0, -Math.PI / 2); };
const chevrons = (p, y0, y1, half, a, b, gap = 0) => { const st = 3.4; for (let k = -3; k < 12; k++) for (let j = 0; j < 1; j++) { const x = gap + k * st; p.fill([[x, y0], [x + st, y0], [x + st - (y1 - y0) * 0.62, y1], [x - (y1 - y0) * 0.62, y1]], k & 1 ? a : b, 0); } };

const CARS = {
  // ---------------------------------------------------------------- the ambulance: a tall yellow van in green squares
  ambulance: {
    folk: ['medic'],
    shape: {
      paint: YEL, metal: 0, x0: 40, wheel: { f: 25, r: -24, R: 7.4, z: 14 }, AR: 8.5, sill: 4.6, HW: 16.8,
      F: [[4, 37.6], [6, 39.4], [9, 40], [14, 39.8], [17, 38.8], [20, 36.4]], R: [[4, 39.4], [6, 40], [20, 39.8]], nF: 2.9, nR: 6, LF: 11, LR: 3,
      W: [[4, -0.9], [7, -0.2], [12, 0], [18, 0.1], [22, 0]], shoulder: 0.05, cr: [[-40, 21], [18, 20.6], [40, 17]], T: [[-40, 24], [18, 24], [25, 23.4], [31, 22], [36, 19.8], [40, 17.6]], roll: 0.3, crown: 1, flare: 0.5,
      GF: [[19, 37], [22, 34], [30, 26], [38, 17]], GR: [[19, 39.8], [30, 39.5], [40, 38.2]], GW: [[19, 16.85], [24, 16.8], [32, 16.2], [40.5, 14.9]], nG: 3.4, LGF: 7, LGR: 2.6,
      roof: [[-39, 39.6], [-10, 40.4], [6, 40.4], [17, 38.6]], rcrown: 0.9, crownX: 37, cowl: 30.4, boot: -60,
    },
    cells: cells(4, 42, 18.6), tyre: 5, rim: 'rx', wheel: { lip: '#9aa0a5', dish: 0.8, dish2: 1 }, armAt: [17, 24, 16.6],
    paint(T) {
      const { s, C, base, mesh, screen, pillarX } = T, c = C.ambulance;
      T.rim('rx', 0, g => { T.disc(g, 60, T.metal(g, '#c4c9ce', '#8f959b')); T.nuts(g, 10, 44, 5.4, '#17181a'); T.lipRing(g, 58, 5, '#d9dde0'); T.disc(g, 22, '#a4aab0'); T.nuts(g, 6, 14, 2.8, '#44484d'); T.disc(g, 8, '#777d83'); });
      c.side.draw(p => {
        base(p, s, 9);
        for (let r = 0; r < 2; r++) for (let k = 0; k < 11; k++) if ((k + r) % 2 === 0) { const x = 18.6 - k * 5.4; p.rect(x, 12.6 + r * 5, x - 5.4, 17.6 + r * 5, GRN); }   // the squares
        p.fill([[40, 11], [34, 11], [22, 22.6], [18.6, 22.6], [18.6, 12.6], [34, 8.6], [40, 8.6]], GRN); p.rect(20, 7, 41, 8.8, '#26272a');
        p.fill([[42, 2], [33.4, 2], [33.6, 7.6], [35, 10.2], [42, 10.4]], '#2a2c30', 0.6); p.fill([[-33.4, 2], [-42, 2], [-42, 9], [-33.4, 9]], '#2a2c30', 0.4); p.rect(-15.4, 7.6, 16, 9, '#2a2c30');
        p.gap([[16.4, 38.6], [16.2, 21], [15.6, 9.4]]); p.gap([[4.6, 39], [4.6, 9.4]]); p.gap([[15.6, 9.3], [4.6, 9.3]]); p.gap([[3.6, 39], [3.6, 9.4]]); p.gap([[-15, 39], [-15, 9.4]]); p.gap([[3.6, 9.3], [-15, 9.3]]); p.rect(-38, 24.1, -15, 24.9, '#2a2c30');
        p.gap([[33.6, 7.6], [35, 10.2], [41, 10.4]]); p.oval(7, 20, 2, 0.8, 'rgba(0,0,0,.45)'); p.oval(1, 20, 2, 0.8, 'rgba(0,0,0,.45)');
        const F = y => pillarX(s, y, 0.6); p.fill([[F(23.6) + 0.6, 23.4, 0.6], [F(36) + 0.4, 36.4, 1], [4.8, 36.8, 0.6], [4.8, 23.4, 0.6]], '#101013'); p.glass([[F(24.2) - 0.6, 24.2, 0.6], [F(35.4) - 0.7, 35.6, 1.4], [6, 36, 0.7], [6, 24.2, 0.6]], 0.6, 0.5);
        p.fill([[-12.6, 27.4], [1.4, 27.4], [1.4, 36.4], [-12.6, 36.4]], '#0e0f11', 1); p.fill([[-12, 28], [0.8, 28], [0.8, 35.8], [-12, 35.8]], '#dfe5e6', 0.8); p.rect(-12, 31.6, 0.8, 32, '#aab2b4');   // (frosted: nobody wants a look)
        p.tail([[-38.3, 23.4, 0.4], [-42, 23.4], [-42, 13.6], [-38.3, 13.6, 0.4]], 0.4, () => p.rect(-42, 19.6, -38, 21.6, '#d98018'));
        p.fill([[31.4, 19.4, 0.6], [42, 17], [42, 12.6], [35, 12.8, 1.4]], '#17191c', 0.4); p.lens([[32.8, 18.6, 0.4], [42, 16.4], [42, 13.3], [35.4, 13.5, 1]], '#aeb8c0', 0.3); p.lens([[32.3, 18.8, 0.3], [34.4, 18.3], [36, 13.5, 0.3], [35, 13.5, 0.3]], '#e58a1c', 0.2);
        for (const x of [-36, -26, -17]) p.lens([[x, 9.4], [x + 1.8, 9.4], [x + 1.8, 10.4], [x, 10.4]], '#e58a1c', 0.1);
      });
      c.front.draw(p => {
        base(p, s, 9); p.fill([[-9, 2], [20, 2], [20, 9], [13, 10], [-9, 10]], '#2a2c30', 0.6); mesh(p, -1, 5, 10, 8); p.lamp(14, 6.8, 0.9); p.fill([[-9, 11], [8.6, 11, 0.8], [9.6, 16.6, 0.8], [-9, 16.6]], '#121316', 0.4); mesh(p, -1, 11.4, 9, 16.2, 1); p.oval(0, 13.9, 1.9, 1.9, SIL); p.oval(0, 13.9, 1.3, 1.3, '#17191c'); p.fill([[-0.4, 12.9], [0.9, 13.9], [-0.4, 14.9]], SIL);
        p.fill([[10.4, 12.6, 0.4], [11, 17.4, 0.6], [20, 19.4], [20, 12.4]], '#17191c', 0.4); p.lens([[11.2, 13.2, 0.4], [11.7, 16.7, 0.5], [20, 18.6], [20, 13]], '#aeb8c0', 0.3); p.lamp(13.4, 15.1, 1.15); p.gap([[-1, 17.5], [8, 17.6], [15, 19]]);
        p.rect(-1, 21, 20, 23.8, '#101113'); p.glass(screen(s, 23.6, 35.8, 0.88), 1.2, 0.9); p.line([[-1, 24], [7, 24.5], [12.4, 25.6]], '#08080a', 0.45);
      });
      c.rear.draw(p => {
        base(p, s, 9); chevrons(p, 9, 22.8, 19, RED, LIME); p.rect(-1, 2, 20, 8.6, '#2a2c30'); p.rect(-1, 7.8, 20, 8.6, '#55585c'); p.gap([[0, 9], [0, 39]]); p.gap([[13.6, 9.4], [13.6, 38]]); p.gap([[0, 38.4], [13.6, 38.2]]); p.gap([[0, 9.2], [13.6, 9.2]]);
        p.glass([[1.6, 25, 0.8], [12, 25, 0.8], [12, 35, 0.8], [1.6, 35, 0.8]], 0.8, 0.8); p.fill([[1, 20], [2.2, 20], [2.2, 23.6], [1, 23.6]], '#141517', 0.3);
        p.tail([[14.3, 13.6, 0.4], [14.3, 23.4, 0.4], [20, 23.4], [20, 13.6]], 0.4, () => { p.rect(14, 19.4, 20, 21.6, '#d98018'); p.rect(14, 13.4, 20, 15.8, '#d9cfca'); }); mud(T, 7, '96,84,62', 13, 0);
      });
      sign(T, 'name', 'a', (g, w, h) => { g.fillStyle = YEL; g.fillRect(0, 0, w, h); write(g, 'AMBULANCE', w / 2, 40, 58, GRN, 'bold 58px Arial', w - 16); write(g, 'otharcharr', w / 2, 92, 34, GRN, 'italic bold 34px Arial'); });
      sign(T, 'back', 'b', (g, w, h) => { g.fillStyle = YEL; g.fillRect(0, 0, w, h); g.translate(w, 0); g.scale(-1, 1); write(g, 'AMBULANCE', w / 2, h / 2 + 3, 62, GRN, 'bold 62px Arial', w - 12); });
      sign(T, 'motto', 'c', (g, w, h) => { g.fillStyle = YEL; g.fillRect(0, 0, w, h); write(g, 'LAGGAN DISTRICT', w / 2, 38, 34, '#17191c', 'bold 34px Arial', w - 16); write(g, 'We\'ll get there. Sit still.', w / 2, 84, 26, GRN, 'italic 26px Georgia, serif', w - 16); });
      T.P.star = T.px(770, 364, 160, 160); T.P.star.raw((g, w, h) => { g.fillStyle = YEL; g.fillRect(0, 0, w, h); g.fillStyle = GRN; g.beginPath(); g.arc(80, 80, 74, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); g.moveTo(16, 84); g.lineTo(52, 84); g.lineTo(66, 44); g.lineTo(88, 122); g.lineTo(102, 84); g.lineTo(144, 84); g.stroke(); });   // (a heartbeat, going)
      plate(T, '09-DL-999');
    },
    make(K, lo, T) {
      const { s, tub, house, place, box, rbox, tube, bar, card, P, PI } = T, S = matt(T, K), Rb = (a, b, c, r) => lo ? box(a, b, c) : rbox(a, b, c, r); tub(K, s, lo); house(K, s, lo);
      if (!lo) { T.mirrorPod(K, 27, 27, 19, '#1b1c1f', 1.45); for (const x of [7, 1]) T.handle(K, x, 20.2, s.HW + 0.1, '#1b1c1f', 0); S(bar([-13, 39.6, 14.8], [15, 39.6, 14.8], 0.3), '#c9ced3', { g: 1 }); } K.mirror();
      S(place(Rb(6.4, 1.8, 28, 0.7), 17, 41.4, 0), '#e9ecee', { g: 0.7 }); S(place(Rb(5.4, 2.4, 33, 0.8), -36.6, 40.7, 0), YEL, { g: 0.9 }); S(place(Rb(9, 2.6, 12, 1), -8, 41.6, 0), '#dfe3e5', { g: 0.5 }); S(place(Rb(3, 1.2, 26, 0.4), -41.2, 6.8, 0), '#33363b');   // the light bars' feet, the air con, the step
      for (const k of [-1, 1]) { const a = k > 0 ? 0 : PI; card(K, P.name, 21, 7.4, -26.6, 31.6, k * 17.15, a, -0.045, 0.5); card(K, P.star, 7, 7, 33.4 - 23, 15.6, k * 17.25, a, 0, 0.5); }
      card(K, P.back, 17, 3.1, 38.6, 18.5, 0, PI / 2, -0.62, 0.6); card(K, P.motto, 15, 3.2, -39.75, 37, 0, -PI / 2, 0, 0.4); plates(T, K, 40.3, 8.4, -40.35, 16.4); if (lo) return true;
      S(place(tube(0.8, 0.8, 2.4, 10).rotateZ(PI / 2), -39.4, 3.8, -10), '#6b5a4a', { g: 0.2 }); K.put(bar([12, 40.4, 10], [8, 48, 10], 0.15, 0.08, 5), '#111113');
      T.cabin(K, s, { seat: 21, x: 11, z: 7, dash: 24.6, back: 4, cloth: '#26343c', nohead: true, who: T.people.medic }); S(place(box(0.8, 26, 32), 3.6, 25, 0), '#dfe3e2');
      return true;
    },
  },
  // ---------------------------------------------------------------- the fire engine: older than most of the fires
  fireengine: {
    folk: ['fireman'],
    shape: {
      paint: RED, metal: 0, x0: 53.5, wheel: { f: 33, r: -31, R: 8.8, z: 14.6 }, AR: 10, sill: 6, HW: 18.2,
      F: [[5, 52], [8, 53.4], [14, 53.5], [22, 53.3], [26, 52.8]], R: [[5, 53], [8, 53.5], [26, 53.4]], nF: 5, nR: 9, LF: 5, LR: 2,
      W: [[5, -0.5], [8, 0], [24, 0], [27, 0]], shoulder: 0, cr: [[-54, 22], [54, 22]], T: [[-54, 25], [54, 25]], roll: 0, crown: 0.4, flare: 0.5,
      GF: [[20, 53.2], [26, 52.7], [34, 51.6], [43, 49.4]], GR: [[20, 53.4], [43, 53.2]], GW: [[20, 18.2], [26, 18.1], [34, 17.7], [43, 16.8]], nG: 5, LGF: 4.4, LGR: 2,
      roof: [[-53, 41.4], [18, 41.4], [21, 42.4], [46, 42.4]], rcrown: 0.6, crownX: 53, cowl: 80, boot: -80,
    },
    cells: cells(5, 43.6, 19), tyre: 6, rim: 'rx', wheel: { lip: '#c9ced3', dish: 0.5, dish2: 0.75, rim: 0.66 }, armAt: [41, 28, 18],
    paint(T) {
      const { s, C, base, mesh, screen, lerp } = T, c = C.fireengine;
      T.rim('rx', 0, g => { T.disc(g, 60, '#b3151a'); T.nuts(g, 8, 43, 7, '#17181a'); T.lipRing(g, 58, 5, '#d9dde0'); T.disc(g, 26, T.metal(g, '#e6e9ec', '#a4aab0')); T.nuts(g, 10, 19, 2.6, '#5a5f64'); T.disc(g, 9, '#c4141a'); });
      const band = (p, x0, x1) => { p.rect(x0, 18.2, x1, 21.8, LIME); p.rect(x0, 17.4, x1, 18, '#f3f3ee'); };
      c.side.draw(p => {
        base(p, s, 11); band(p, -60, 60); p.rect(-60, 5, 60, 7.6, '#1c1d20');
        for (const [a, b, y] of [[-51.6, -42.4, 9.4], [-41, -20.6, 20], [-19.2, -1.2, 22.6], [0.2, 18.6, 9.4]]) {   // the lockers, behind their roller shutters
          const y0 = Math.max(y, 9.4), y1 = 38.6; p.fill([[a, y0], [b, y0], [b, y1], [a, y1]], '#8e9398', 0.5); p.fill([[a + 0.7, y0 + 0.7], [b - 0.7, y0 + 0.7], [b - 0.7, y1 - 0.7], [a + 0.7, y1 - 0.7]], SIL, 0.3); for (let q = y0 + 1.6; q < y1 - 1; q += 1.25) { p.rect(a + 0.7, q, b - 0.7, q + 0.24, '#82888d'); p.rect(a + 0.7, q + 0.24, b - 0.7, q + 0.44, '#e6eaec'); } p.edge([[a, y0], [b, y0], [b, y1], [a, y1]], 'rgba(10,6,8,.8)', 0.3, 0.5); p.rect((a + b) / 2 - 2, y0 + 1.2, (a + b) / 2 + 2, y0 + 2, '#33363a');
        }
        p.gap([[20.4, 42], [20.4, 6]]);
        for (const [a, b] of [[22, 33.6], [35, 48.4]]) { p.gap([[a, 41], [a, 9.2]]); p.gap([[b, 41], [b, a > 30 ? 21 : 9.2]]); p.gap([[a, 41], [b, 41]]); p.gap([[a, 9.2], [b, 9.2]]); p.oval(a + 2.4, 23.6, 1.7, 0.7, 'rgba(0,0,0,.6)'); } p.gap([[48.4, 21], [44.6, 19.6]]);
        p.glass([[23.2, 26.4, 0.8], [32.4, 26.4, 0.8], [32.4, 39.2, 0.8], [23.2, 39.2, 0.8]], 0.8, 0.9); p.glass([[36.2, 25, 0.8], [47.4, 26.6, 0.8], [46.8, 39.2, 0.8], [36.2, 39.2, 0.8]], 0.8, 0.9);
        p.tail([[-52.2, 16, 0.3], [-55, 16], [-55, 9.8], [-52.2, 9.8, 0.3]], 0.3); p.lens([[51.8, 16.4], [55, 16.4], [55, 12], [51.8, 12]], '#e58a1c', 0.2); for (const x of [-46, -10, 10]) p.lens([[x, 8], [x + 1.8, 8], [x + 1.8, 9], [x, 9]], '#e58a1c', 0.1);
      });
      c.front.draw(p => {
        base(p, s, 9); p.rect(-1, 18.4, 20, 21.8, LIME); p.fill([[-9, 11.6], [8.6, 11.6, 0.5], [8.6, 17.6, 0.5], [-9, 17.6]], '#101113', 0.3); mesh(p, -1, 11.9, 8.2, 17.4, 1.1); p.rect(-1, 14.2, 8.4, 14.9, SIL); p.edge([[-9, 11.6], [8.6, 11.6, 0.5], [8.6, 17.6, 0.5], [-9, 17.6]], SIL, 0.4, 0.4);
        p.fill([[9.8, 11.4], [18, 11.4], [18, 17], [9.8, 17]], '#1a1b1e', 0.6); p.lamp(12.4, 14.3, 1.9); p.lens([[15, 12], [17.4, 12], [17.4, 16.4], [15, 16.4]], '#e58a1c', 0.3); p.rect(-1, 23, 20, 25, '#101113'); p.glass(screen(s, 24.6, 40, 0.9), 1.2, 1); p.rect(-0.25, 24.6, 0.25, 40, '#101113'); p.line([[1, 25], [6, 27], [10, 32]], '#08080a', 0.5); p.line([[11, 25], [14, 27.6], [15.4, 31]], '#08080a', 0.5);
      });
      c.rear.draw(p => {
        base(p, s, 9); chevrons(p, 9, 25, 20, RED, LIME); p.rect(-1, 5, 20, 8.6, '#1c1d20'); p.fill([[-9, 13], [12, 13], [12, 38], [-9, 38]], '#8e9398', 0.4); p.fill([[-9, 13.7], [11.3, 13.7], [11.3, 37.3], [-9, 37.3]], SIL, 0.3); for (let q = 14.6; q < 37; q += 1.25) { p.rect(-1, q, 11.3, q + 0.24, '#82888d'); p.rect(-1, q + 0.24, 11.3, q + 0.44, '#e6eaec'); } p.rect(-1, 14.4, 2.4, 15.2, '#33363a');
        p.tail([[14, 9.6, 0.4], [14, 17.4, 0.4], [18.4, 17.4, 0.4], [18.4, 9.6, 0.4]], 0.4, () => { p.rect(14, 14.6, 19, 16.2, '#d98018'); p.rect(14, 9.4, 19, 11.2, '#d9cfca'); });
      });
      sign(T, 'fire', 'a', (g, w, h) => { g.fillStyle = RED; g.fillRect(0, 0, w, h); g.lineWidth = 8; g.strokeStyle = '#5a0a0c'; g.font = 'bold 60px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; write(g, 'FIRE BRIGADE', w / 2 + 2, 48, 54, '#5a0a0c', 'bold 54px Georgia, serif', w - 14); write(g, 'FIRE BRIGADE', w / 2, 45, 54, '#f7d21c', 'bold 54px Georgia, serif', w - 14); write(g, 'briogáid dóiteáin', w / 2, 94, 30, '#f7d21c', 'italic bold 30px Georgia, serif'); });
      sign(T, 'head', 'b', (g, w, h) => { g.fillStyle = RED; g.fillRect(0, 0, w, h); g.translate(w, 0); g.scale(-1, 1); write(g, 'FIRE', w / 2, h / 2 + 4, 100, '#f7f4e8', 'bold 100px Arial', w - 30); });
      sign(T, 'motto', 'c', (g, w, h) => { g.fillStyle = RED; g.fillRect(0, 0, w, h); write(g, 'KEEP BACK 50 FEET', w / 2, 38, 34, '#f7f4e8', 'bold 34px Arial', w - 16); write(g, '(we\'re not sure of the brakes)', w / 2, 82, 25, '#f7d21c', 'italic 25px Georgia, serif', w - 16); });
      plate(T, '84-DL-112');
    },
    make(K, lo, T) {
      const { s, tub, house, place, box, rbox, tube, bar, card, P, PI, THREE } = T, S = matt(T, K), Rb = (a, b, c, r) => lo ? box(a, b, c) : rbox(a, b, c, r), alu = '#c3c8cc', n = lo ? 6 : 14; tub(K, s, lo); house(K, s, lo);
      if (!lo) { S(place(rbox(1.6, 7, 3.8, 0.7), 52.6, 33, 21.6), '#17181a', { g: 0.4 }); S(bar([51, 38.6, 17.4], [52.6, 36.6, 21.2], 0.45), '#17181a'); S(bar([51.6, 28, 18], [52.6, 30, 21.2], 0.45), '#17181a'); for (const x of [24.4, 37.4]) { S(bar([x, 22.6, 18.7], [x, 25, 18.7], 0.34), alu, { g: 1 }); } S(place(tube(1.5, 1.5, 1.4, 12).rotateX(PI / 2), 10, 8.4, 18.2), alu, { g: 1, m: 0.5 }); S(place(rbox(16, 0.8, 2.4, 0.3), 10, 6.4, 18), '#33363a'); }
      K.mirror(); S(place(Rb(4, 5, 37, 1), 54.2, 8.4, 0), '#d8dcdf', { g: 1.1, m: 0.5 }); S(place(Rb(5, 1.6, 34, 0.6), -55, 7, 0), '#33363a'); S(place(Rb(7, 2.2, 32, 0.8), 42, 43.9, 0), '#e6e9eb', { g: 0.7 });
      // up top: the ladder on its gallows, the monitor, the hard hoses, the reel
      for (const k of [-1, 1]) { S(place(box(82, 1.8, 0.9), -10, 48.4, 6 + k * 4.4), alu, { g: 0.9, m: 0.3 }); if (!lo) S(place(box(66, 1.6, 0.8), -20, 46.4, 6 + k * 3.4), alu, { g: 0.9, m: 0.3 }); S(place(box(70, 2.2, 0.8), -17, 43.4, k * 16.4), alu, { g: 0.8, m: 0.3 }); }
      for (let i = 0; i < n * 1.6; i++) S(bar([-49 + i * 78 / (n * 1.6), 48.4, 1.6], [-49 + i * 78 / (n * 1.6), 48.4, 10.4], 0.36, 0.36, lo ? 3 : 6), alu, { g: 0.9 }); for (const x of [-46, 16]) S(place(box(1.6, 4.4, 14), x, 45, 6), '#33363a');
      for (const k of [0, 1]) S(place(tube(1.7, 1.7, 56, lo ? 5 : 10).rotateZ(PI / 2), -16, 44.4, -7 - k * 4.4), k ? '#22252a' : '#2c2f35'); if (!lo) for (const x of [-44, 12]) for (const k of [0, 1]) S(place(tube(2, 2, 2.4, 10).rotateZ(PI / 2), x, 44.4, -7 - k * 4.4), '#c79a3a', { g: 1, m: 0.5 });
      S(place(tube(2, 2.8, 4, lo ? 6 : 12), 24, 44.4, 0), '#8f1014', { g: 0.8 }); S(bar([24, 47, 0], [36, 50, 0], 1.3, 0.9, lo ? 5 : 10), '#c79a3a', { g: 1.1, m: 0.6 });
      for (const k of [-1, 1]) { const a = k > 0 ? 0 : PI; card(K, P.fire, 17.6, 6.2, -10.2, 13.2, k * 18.5, a, 0, 0.6); }
      card(K, P.head, 15, 2.5, 50.6, 41.3, 0, PI / 2, -0.24, 0.5); card(K, P.motto, 17, 4.4, -53.75, 40.4, 0, -PI / 2, 0, 0.4); plates(T, K, 56.3, 8.6, -54.2, 10.6); if (lo) return true;
      for (const k of [-1, 1]) S(place(tube(1.5, 1.5, 1, 12).rotateZ(PI / 2), 56.4, 9, k * 13), '#dfe6ea', { lens: true });
      K.put(bar([30, 43, -14], [27, 54, -14], 0.15, 0.08, 5), '#111113'); S(place(box(0.8, 32, 34), 20.6, 25, 0), '#2a2c30');
      T.cabin(K, s, { seat: 22, x: 40, z: 7.6, dash: 49, dashW: 31, back: 21, cloth: '#23262b', nohead: true, who: T.people.fireman }); S(place(rbox(4, 9, 30, 1.2), 24, 24, 0), '#23262b');
      return true;
    },
  },
};

export function makeService(tools) {
  const out = {}, made = {}; for (const name in CARS) out[name] = (B, add, c) => (made[name] ||= tools.more(Object.assign({ name }, CARS[name])))[name](B, add, c);
  return out;
}
