/* Steen en hout als textuur in code: ruis met vervorming voor de wolken, richels in de ruis voor de aders. Geen foto's. */
(function () {
  const B = (window.B = { P: new URLSearchParams(location.search) });

  function ruisMaker(s) {
    let seed = s; const N = 256, p = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) { seed = (seed * 16807) % 2147483647; p[i] = (seed - 1) / 2147483646; }
    return function (x, y) {
      const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      const x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) * N, y1 = ((yi + 1) & 255) * N;
      const a = p[y0 + x0], b = p[y0 + x1], c = p[y1 + x0], d = p[y1 + x1];
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    };
  }
  function fbm(n, x, y, o) { let a = 0.5, s = 0, t = 0; for (let i = 0; i < o; i++) { s += a * n(x, y); t += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / t; }
  const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  function maakRamp(stops) {
    const lut = new Uint8Array(256 * 3), st = stops.map((s) => [s[0], rgb(s[1])]);
    for (let i = 0; i < 256; i++) {
      const t = i / 255; let k = 0; while (k < st.length - 2 && t > st[k + 1][0]) k++;
      const a = st[k], b = st[k + 1], f = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0] || 1)));
      for (let c = 0; c < 3; c++) lut[i * 3 + c] = a[1][c] + (b[1][c] - a[1][c]) * f;
    }
    return lut;
  }
  const stap = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  B.STEEN = {
    onyx: { naam: 'Bruin onyx', seed: 11, freq: 7.5, warp: 2.2, contrast: 2.1, detail: 0.3, ramp: [[0, 0x15100c], [0.25, 0x2b2018], [0.45, 0x453425], [0.62, 0x5f4b37], [0.8, 0x7f6a53], [1, 0xa3927c]], aders: [{ k: 0xe9dfd0, f: 1.5, d: 0.975, s: 0.75 }, { k: 0x0b0806, f: 2.9, d: 0.965, s: 0.55 }, { k: 0xa87a48, f: 2.3, d: 0.975, s: 0.45 }] },
    calacatta: { naam: 'Calacatta goud', seed: 23, freq: 4.2, warp: 1.3, contrast: 1.6, ramp: [[0, 0xe3ddd1], [0.55, 0xf1ede5], [1, 0xfbfaf6]], aders: [{ k: 0x9c7646, f: 0.9, d: 0.966, s: 0.9 }, { k: 0xc09a68, f: 2.1, d: 0.97, s: 0.6 }, { k: 0x9d9993, f: 3.3, d: 0.975, s: 0.35 }] },
    creme: { naam: 'Crème marmer', seed: 31, freq: 5.0, warp: 1.4, contrast: 1.5, ramp: [[0, 0xd9d0c0], [0.5, 0xe7e0d3], [1, 0xf1ece2]], aders: [{ k: 0xb39a72, f: 1.3, d: 0.976, s: 0.55 }, { k: 0xc9b594, f: 2.6, d: 0.982, s: 0.4 }] },
    carrara: { naam: 'Wit marmer', seed: 41, freq: 5.5, warp: 1.6, contrast: 1.6, ramp: [[0, 0xd9d9d7], [0.5, 0xeaeae8], [1, 0xf8f8f6]], aders: [{ k: 0x7c8087, f: 1.5, d: 0.955, s: 0.55 }, { k: 0x999ca1, f: 3.6, d: 0.97, s: 0.3 }] },
    nero: { naam: 'Nero zwart', seed: 53, freq: 5.5, warp: 1.8, contrast: 1.8, ramp: [[0, 0x08080a], [0.6, 0x131315], [1, 0x242427]], aders: [{ k: 0xf3f1eb, f: 1.2, d: 0.962, s: 0.95 }, { k: 0xbab7b1, f: 3.2, d: 0.978, s: 0.5 }] },
    grijs: { naam: 'Grijs natuursteen', seed: 61, freq: 6.5, warp: 1.2, contrast: 1.6, ramp: [[0, 0x6c6963], [0.5, 0x86827b], [1, 0xa39f97]], aders: [{ k: 0xe0ddd6, f: 1.4, d: 0.955, s: 0.45 }] },
    zand: { naam: 'Zandbeige effen', seed: 71, freq: 4.0, warp: 0.8, contrast: 1.2, ramp: [[0, 0xd3c8b5], [1, 0xe2d9c8]], aders: [] },
    stuc: { naam: 'Wit stucwerk', seed: 81, freq: 16, warp: 0.5, contrast: 1, ramp: [[0, 0xe9e7e2], [1, 0xf3f1ec]], aders: [] },
  };
  B.HOUT = {
    noten: { naam: 'Notenhout', seed: 5, ramp: [[0, 0x2a180e], [0.45, 0x4d301c], [0.75, 0x6b4629], [1, 0x8a5f3a]] },
    eiken: { naam: 'Eikenhout', seed: 6, ramp: [[0, 0x96703f], [0.5, 0xb89060], [1, 0xd6b380]] },
    zwart: { naam: 'Mat zwart', seed: 7, ramp: [[0, 0x111111], [1, 0x222222]] },
  };
  B.METAAL = {
    koper: { naam: 'Koper', kleur: 0xb46a3c, ruw: 0.3, metaal: 1 },
    staal: { naam: 'Geborsteld staal', kleur: 0xb4b7bb, ruw: 0.4, metaal: 1 },
    zwart: { naam: 'Mat zwart', kleur: 0x1a1a1b, ruw: 0.5, metaal: 0.6 },
    goud: { naam: 'Geborsteld goud', kleur: 0xc59d55, ruw: 0.34, metaal: 1 },
  };

  function steen(def, S, deel) {
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data;
    const n = ruisMaker(def.seed), n2 = ruisMaker(def.seed * 7 + 3), lut = maakRamp(def.ramp), ad = def.aders.map((a) => ({ k: rgb(a.k), f: a.f, d: a.d, s: a.s }));
    const fr = def.freq * (deel || 1), wp = def.warp, ct = def.contrast, fijn = S >= 512;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = (x / S) * fr, v = (y / S) * fr;
      const w1 = fbm(n, u + 5.2, v + 1.3, 3), w2 = fbm(n, u + 1.7, v + 9.2, 3);
      let f = fbm(n, u + wp * w1, v + wp * w2, 5); if (def.detail) f += def.detail * (fbm(n2, u * 4.3 + 9, v * 4.3 + 4, 3) - 0.5);
      f = Math.min(1, Math.max(0, (f - 0.5) * ct + 0.5));
      const i = (y * S + x) * 4, li = ((f * 255) | 0) * 3; let r = lut[li], gg = lut[li + 1], b = lut[li + 2];
      for (let k = 0; k < ad.length; k++) {
        const a = ad[k], au = u * a.f + 31 * k, av = v * a.f + 17 * k;
        const rr = 1 - Math.abs(2 * fbm(n2, au + 1.1 * w1, av + 1.1 * w2, 4) - 1);
        let m = stap(a.d, 1, rr); if (m <= 0) continue;
        m *= a.s * stap(0.38, 0.6, fbm(n2, au * 0.7 + 50, av * 0.7 + 80, 2));
        r += (a.k[0] - r) * m; gg += (a.k[1] - gg) * m; b += (a.k[2] - b) * m;
      }
      if (fijn) { const kr = (n(x * 0.9, y * 0.9) - 0.5) * 9; r += kr; gg += kr; b += kr; }
      d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }
  function hout(def, S) {
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data;
    const n = ruisMaker(def.seed * 13), lut = maakRamp(def.ramp);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S, bocht = fbm(n, u * 2.2, v * 1.6, 2);
      let f = fbm(n, u * 26 + bocht * 5, v * 1.3, 4); f = Math.min(1, Math.max(0, (f - 0.5) * 2.4 + 0.5));
      f = f * 0.8 + 0.2 * n(u * 150, v * 3);
      const i = (y * S + x) * 4, li = ((f * 255) | 0) * 3; d[i] = lut[li]; d[i + 1] = lut[li + 1]; d[i + 2] = lut[li + 2]; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  }

  const cache = {};
  B.canvas = function (naam, S, deel) { return B.STEEN[naam] ? steen(B.STEEN[naam], S, deel) : hout(B.HOUT[naam], S); };
  // steen: een textuur van 4,8 bij 4,8 meter, groter dan elke wand, dus nergens een herhaling of naad
  B.tex = function (naam) {
    if (cache[naam]) return cache[naam];
    const t = new THREE.CanvasTexture(B.canvas(naam, B.STEEN[naam] ? 1024 : 512));
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 8;
    return (cache[naam] = t);
  };
  B.staal = function (naam) { return B.canvas(naam, 120, 0.22).toDataURL('image/jpeg', 0.85); };
  B.naam = function (k) { return (B.STEEN[k] || B.HOUT[k] || B.METAAL[k] || { naam: k }).naam; };
})();
