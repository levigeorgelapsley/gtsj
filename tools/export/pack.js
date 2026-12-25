// What tools/export's scripts save their work with. One file: gzip of [4 bytes: how long the JSON is][JSON][numbers, end to end].
// In the JSON a run of numbers is { at, n, t } (where it starts, how many, what sort: f32 f16 u32 u16 u8 i8). A picture is { w, h, at, n, t: 'u8' } (RGBA, top row = v 0) or t: 'webp'
window.PACK = function (W) {
  const bits = [], T = W.DZ.ROAM.E.THREE; let size = 0;
  const put = (a, t) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), at = size; bits.push(u.slice()); size += u.length; const pad = (4 - size % 4) % 4; if (pad) { bits.push(new Uint8Array(pad)); size += pad; } return { at, n: a.length, t }; };
  const f32 = a => put(a instanceof Float32Array ? a : Float32Array.from(a), 'f32'), u32 = a => put(Uint32Array.from(a), 'u32'), u8 = a => put(Uint8Array.from(a), 'u8'), i8 = a => put(Int8Array.from(a), 'i8'), u16 = a => put(Uint16Array.from(a), 'u16'), f16 = a => put(Uint16Array.from(a, T.DataUtils.toHalfFloat), 'f16');
  const texs = [], seen = new Map();
  // a texture -> its number in out.tex
  async function tex(t) {
    if (!t) return -1; const im = t.image, key = im.data || im; if (seen.has(key)) return seen.get(key); const id = texs.length; seen.set(key, id); const o = { srgb: t.colorSpace === T.SRGBColorSpace, rep: t.wrapS === T.RepeatWrapping ? 1 : 0, near: t.magFilter === T.NearestFilter ? 1 : 0 }; texs.push(o);
    if (im.data) { o.w = im.width; o.h = im.height; o.d = im.depth || 1; const ch = im.data.length / (o.w * o.h * o.d); o.ch = ch; Object.assign(o, im.data instanceof Float32Array ? f32(im.data) : put(new Uint8Array(im.data.buffer, im.data.byteOffset, im.data.byteLength), 'u8')); return id; }
    const c = document.createElement('canvas'); c.width = o.w = im.naturalWidth || im.width; c.height = o.h = im.naturalHeight || im.height; o.d = 1; o.ch = 4; const x = c.getContext('2d', { willReadFrequently: true }); if (t.flipY) { x.translate(0, o.h); x.scale(1, -1); } x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, o.w, o.h).data; let solid = true; for (let i = 3; i < d.length; i += 4) if (d[i] < 255) { solid = false; break; }
    if (solid && o.w * o.h > 20000) { const b = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/webp', 0.95))).arrayBuffer()); Object.assign(o, put(b, 'webp')); } else Object.assign(o, put(new Uint8Array(d.buffer), 'u8')); return id;
  }
  async function save(name, out) {
    out.tex = texs; const j = new TextEncoder().encode(JSON.stringify(out)), pad = (4 - j.length % 4) % 4, all = new Blob([new Uint32Array([j.length + pad]), j, new Uint8Array(pad).fill(32), ...bits]);
    const z = await new Response(all.stream().pipeThrough(new CompressionStream('gzip'))).blob(); const r = await fetch('/put/' + name, { method: 'PUT', body: z }); if (!r.ok) throw new Error('not saved: ' + name + ' ' + r.status); return { name, mb: +(z.size / 1e6).toFixed(1), raw: +(all.size / 1e6).toFixed(1), tex: texs.length };
  }
  // what a material needs, whatever sort it is
  async function mat(m, o) {
    const sh = { uniforms: {}, vertexShader: '', fragmentShader: '' }; try { m.onBeforeCompile(sh, W.DZ.renderer); } catch (_) {} const u = sh.uniforms, key = String(m.customProgramCacheKey?.() || ''), q = { sort: m.type.replace(/^Mesh|Material$/g, ''), side: m.side, col: m.color ? m.color.toArray() : [1, 1, 1], vc: !!m.vertexColors, clip: m.alphaTest || 0, blend: !!m.transparent, see: m.transparent ? m.opacity : 1, ro: o.renderOrder, once: !!m.stencilWrite, rough: m.roughness, metal: m.metalness, cast: o.castShadow, flat: !!m.flatShading };
    if (m.map) q.map = await tex(m.map); if (m.emissiveMap) q.glowMap = await tex(m.emissiveMap); if (m.emissive) q.glow = m.emissive.clone().multiplyScalar(m.emissiveIntensity ?? 1).toArray();
    let k = key.match(/dress(render|stone|slate|metal)/); if (k) { q.kind = k[1]; q.noise = await tex(u.uDz.value); }
    if (u.uPhoto) { k = key.match(/real(\d+?)(0\.\d+)/) || [0, 34, 0.5]; q.kind = 'ground'; q.photo = await tex(u.uPhoto.value); q.lo = await tex(u.uPhotoLo.value); q.tint = u.uTint.value.toArray(); q.tile = +k[1]; q.vary = +k[2]; }
    if (u.uFLab) { q.kind = /Far/.test(key) ? 'fieldsFar' : 'fields'; q.f = {}; for (const n in u) { const v = u[n].value; if (v && v.isTexture) q.f[n] = await tex(v); else if (v && v.isVector4) q.f[n] = v.toArray(); else if (v && v.isVector2) q.f[n] = v.toArray(); else if (typeof v === 'number') q.f[n] = v; } }
    if ((k = key.match(/^foliage-(\w+?)(true|false)/))) q.kind = k[1]; if (/dezzie-car/.test(key)) { q.kind = 'car'; q.from = u.uFrom.value.toArray(); q.to = u.uTo.value.toArray(); }
    return q;
  }
  return { put, f32, f16, u32, u16, u8, i8, tex, mat, save, T };
};
