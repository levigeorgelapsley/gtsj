// The Foyle, the Mourne, the Finn and every lough, on every tier but ultra (which has water of its own: real/ultra.js). The same flat sheets, at whatever level, with another material on them:
// ripples in three sizes sliding down the tide, brown and see-through at the edges and near black in the channel, the sky with its clouds, the
// banks and the village standing in it, the sun's or the moon's path, lamps drawn out into streaks, and froth where it meets land and the pier.
// low leaves out the banks' reflections and the smallest ripples.
export function makeRiver({ THREE, water, ATM }) {   // water: the sheets of it
  const old = water[0].material, m = new THREE.MeshLambertMaterial({ color: '#1a2a28', side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  for (const k of ['stencilWrite', 'stencilRef', 'stencilFunc', 'stencilZPass']) m[k] = old[k]; m.userData.order = old.userData.order;
  m.onBeforeCompile = sh => {
    sh.uniforms.tWave = { value: ATM.tWave };
    sh.vertexShader = 'varying vec3 vWW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWW = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vWW; uniform sampler2D tWave;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `
      vec2 p = vWW.xz; float zD = length(vViewPosition), T = uWet.y, bed = textureLod(tLand, (p - uGx[0].xy) * uGx[0].zw, 0.0).r, dep = max(vWW.y - bed, 0.0), fine = 1.0 - smoothstep(300.0, 1500.0, zD);
      vec3 w0 = texture2D(tWave, p / 1310.0 + T * vec2(0.004, 0.012)).xyz, w1 = texture2D(tWave, p.yx / 417.0 - T * vec2(0.021, 0.013)).xyz, w2 = texture2D(tWave, p / 139.0 + T * vec2(-0.045, 0.05)).xyz, w3 = uGx[11].x > 0.5 ? texture2D(tWave, p.yx / 47.0 + T * vec2(0.1, 0.07)).xyz : vec3(0.5);
      float gust = 0.55 + 0.9 * smoothstep(0.35, 0.65, texture2D(tNoise, p / 2600.0 + T * 0.004).r);   // cat's paws: rougher here, glassy there
      vec2 sl = ((w0.xy - 0.5) * 0.24 + (w1.yx - 0.5) * 0.36 + (w2.xy - 0.5) * 0.5 * (1.0 - smoothstep(900.0, 3600.0, zD)) + (w3.yx - 0.5) * 0.55 * fine) * gust * (0.55 + 0.5 * uAir[5].w + 0.3 * smoothstep(0.0, 18.0, dep));
      if (uAir[5].w > 0.01 && zD < 500.0) { vec2 q = p / 10.0, i = floor(q); float r = wxH(i + 3.0), t = T * 1.6 + r * 7.0, a = fract(t); vec2 d = fract(q) - 0.5 - (vec2(wxH(i + floor(t)), wxH(i + 9.0)) - 0.5) * 0.4; float l = length(d), w = l - a * 0.4; sl += d / max(l, 0.01) * sin(w * 44.0) * exp(-w * w * 240.0) * (1.0 - a) * 0.3 * uAir[5].w * (1.0 - zD / 500.0); }
      vec3 nW = normalize(vec3(-sl.x, 1.0, -sl.y)); normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
      // turf water: clear and brown over the sand, darker and greener as it deepens
      vec3 deep = vec3(0.012, 0.03, 0.03), mid = vec3(0.06, 0.07, 0.038), sand = vec3(0.34, 0.27, 0.16); diffuseColor.rgb = mix(mix(sand, mid, smoothstep(0.0, 7.0, dep)), deep, 1.0 - exp(-dep * 0.05));
      vec4 near = gxWin(tMap, p); float lace = texture2D(tNoise, p / 58.0 + vec2(T * 0.013, -T * 0.01)).b * 0.55 + texture2D(tNoise, p / 21.0 - T * 0.02).b * 0.45, wash = 1.6 + 1.4 * sin(T * 0.7 + (w1.z + lace) * 9.0);
      float foam = smoothstep(3.4 + wash, 0.3, dep) * smoothstep(0.42, 0.6, lace + 0.06); foam = max(foam, smoothstep(0.12, 0.3, near.a) * smoothstep(0.62, 0.42, near.a) * smoothstep(0.5, 0.66, lace) * 0.75);
      foam = max(foam, smoothstep(0.6, 0.75, w1.z * 0.5 + w0.z * 0.5) * smoothstep(0.55, 0.7, lace) * uAir[5].w * 0.8 * fine); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75, 0.77, 0.74), foam * 0.85);`)
      .replace('#include <opaque_fragment>', `
      vec3 V = normalize(cameraPosition - wxP), R = reflect(-V, nW); R.y = abs(R.y) + 0.01; R = normalize(R); float fr = 0.03 + 0.97 * pow(1.0 - clamp(dot(nW, V), 0.0, 1.0), 5.0); fr = mix(fr, fr * 0.72, smoothstep(500.0, 3500.0, zD)) * (1.0 - foam * 0.9);
      vec3 sky = gxSky(R);
      if (uGx[11].x > 0.5 && fr > 0.05) { float t = 26.0; vec3 r = normalize(vec3(R.x, max(R.y, 0.02), R.z)); for (int k = 0; k < 11; k++) { vec3 q = wxP + r * t; vec2 u = (q.xz - uGx[0].xy) * uGx[0].zw; vec2 ob = gxWin(tTop, q.xz).rg * 306.0; float ld = textureLod(tLand, u, 0.0).r, top = ld + ob.r; if (ob.g > 0.0 && q.y > ld + ob.g - 26.0 && q.y < ld + ob.g + 9.0) top = q.y + 15.0; if (top > q.y + 1.0) {   // (ob.g: a bridge, with the air under it)
          vec4 b = gxWin(tMap, q.xz); float g = smoothstep(1.0, 14.0, top - q.y); vec3 c = mix(vec3(0.075, 0.1, 0.045), vec3(0.34, 0.32, 0.29), smoothstep(0.55, 0.9, b.a)) * (0.2 + 1.1 * uAir[1].w) * (0.35 + 0.65 * uAir[2].rgb) + vec3(1.0, 0.6, 0.3) * (b.g * uGx[3].z + b.b * uGx[3].w + b.r * b.r * uGx[1].y); sky = mix(sky, mix(c, uWSky[0], smoothstep(600.0, 3800.0, t)), g); break; } t *= 1.5; } }
      #if NUM_DIR_LIGHTS > 0
      vec3 sunC = directionalLights[0].color * gxSun; float sd = max(dot(R, uAir[5].xyz), 0.0), sp = smoothstep(0.52, 0.8, texture2D(tNoise, p / 33.0 + T * vec2(0.05, -0.04)).b * 0.6 + texture2D(tNoise, p.yx / 13.0 - T * 0.06).b * 0.4), rough = smoothstep(200.0, 2600.0, zD);
      sky += sunC * (pow(sd, mix(520.0, 160.0, rough)) * mix(sp * 5.0, 0.9, rough) + pow(sd, 46.0) * 0.07 * (0.35 + sp)) / max(fr, 0.12) * 0.6;
      #endif
      outgoingLight = mix(outgoingLight, sky, min(fr, 0.95)); if (uWet.z > 0.0) { vec3 ws = wxStreaks(wxP, R, V) * (0.25 + 1.4 * fr); outgoingLight += ws / (1.0 + ws.r); }
      #include <opaque_fragment>`);
  };
  for (const w of water) { w.material = m; w.receiveShadow = true; } return m;
}
