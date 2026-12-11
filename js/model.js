/* Het 3D-model: materialen, bouwhulpjes en de vier ruimtes van Royaal Badkamers.
   Maten in meters. x = breedte, y = hoogte, z = diepte (achterwand op -d/2, de open kant naar de kijker). */
(function () {
  const B = window.B, PI = Math.PI;

  /* ---------- gedeelde uniforms ---------- */
  // uFill: alles boven deze hoogte is nog niet gebouwd. uBot: alles onder deze hoogte is al weg (de oude situatie bij voor en na).
  const GLOED = new THREE.Color(1.0, 0.86, 0.66);
  B.U = { uFill: { value: 1000 }, uBot: { value: -10 }, uGlow: { value: GLOED } };
  B.UV = { uFill: { value: 1000 }, uBot: { value: -10 }, uGlow: { value: GLOED } };
  B.UL = { uLine: { value: 0 }, uLineA: { value: 0 } };

  /* ---------- materialen ---------- */
  const M = (B.M = {});
  function patch(m, o) {
    o = o || {}; const U = o.U || B.U;
    m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1;
    if (o.wereld) m.userData.u = { uMap2: { value: m.map }, uWipe: { value: -10 }, uSchaal: { value: o.schaal || 4.8 }, uVoeg: { value: new THREE.Vector3(o.voeg ? o.voeg[0] : 1, o.voeg ? o.voeg[1] : 1, o.voeg ? o.voeg[2] : 0) }, uVoegOff: { value: new THREE.Vector2(o.voegOff ? o.voegOff[0] : 0, o.voegOff ? o.voegOff[1] : 0) }, uOff: { value: new THREE.Vector2(o.off ? o.off[0] : 0, o.off ? o.off[1] : 0) } };
    m.customProgramCacheKey = () => 'bad' + (o.wereld ? 'W' : 'N');
    m.onBeforeCompile = (s) => {
      s.uniforms.uFill = U.uFill; s.uniforms.uBot = U.uBot; s.uniforms.uGlow = U.uGlow;
      if (o.wereld) Object.assign(s.uniforms, m.userData.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.0)).xyz; vWn=normalize(mat3(modelMatrix)*normal);');
      let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn; uniform float uFill; uniform float uBot; uniform vec3 uGlow;' + (o.wereld ? ' uniform sampler2D uMap2; uniform float uWipe; uniform float uSchaal; uniform vec3 uVoeg; uniform vec2 uVoegOff; uniform vec2 uOff;' : ''));
      if (o.wereld) f = f.replace('#include <map_fragment>', [
        'vec3 an=abs(vWn); vec2 wuv = an.y>0.5 ? vWp.xz : (an.x>0.5 ? vec2(vWp.z,vWp.y) : vWp.xy);',
        'vec2 tuv=(wuv+uOff)/uSchaal; vec4 sd=texture2D(map,tuv); if(vWp.y<uWipe) sd=texture2D(uMap2,tuv);',
        'if(uVoeg.z>0.0){ vec2 gv=abs(fract((wuv+uVoegOff)/uVoeg.xy+0.5)-0.5)*uVoeg.xy; sd.rgb*=mix(1.0-uVoeg.z,1.0,smoothstep(0.0,0.0035,min(gv.x,gv.y))); }',
        'diffuseColor*=sd; float wband=smoothstep(0.07,0.0,abs(vWp.y-uWipe));'].join('\n'));
      s.fragmentShader = f.replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif(vWp.y>uFill||vWp.y<uBot) discard;\ngl_FragColor.rgb+=uGlow*(smoothstep(uFill-0.1,uFill,vWp.y)*step(uFill,900.0)+smoothstep(uBot+0.1,uBot,vWp.y)*step(-5.0,uBot))*0.9;' + (o.wereld ? '\ngl_FragColor.rgb+=uGlow*wband*0.8;' : ''));
    };
    return m;
  }
  const std = (o, p) => patch(new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.6, metalness: 0 }, o)), p);
  const steenMat = (naam, ruw, p) => std({ map: B.tex(naam), roughness: ruw, envMapIntensity: 0.9 }, Object.assign({ wereld: true }, p));

  M.achter = steenMat('onyx', 0.22, { voeg: [1.2, 1.2, 0.3], voegOff: [0.6, 0], off: [2.0, 0.5] });
  M.zij = steenMat('creme', 0.2, { voeg: [1.2, 1.2, 0.22], voegOff: [0.25, 0], off: [2.3, 1.2] });
  M.vloer = steenMat('creme', 0.3, { voeg: [0.6, 0.6, 0.25], off: [2.2, 2.6] });
  M.vloer.color.set(0xe6ddd0);
  M.hout = steenMat('noten', 0.5, { schaal: 1.1 });
  M.metaal = std({ color: 0xb46a3c, roughness: 0.3, metalness: 1 });
  M.wit = std({ color: 0xf3f2ee, roughness: 0.14 });
  M.witin = std({ color: 0xdedcd6, roughness: 0.2 });
  M.kuip = std({ color: 0xf3f2ee, roughness: 0.14, side: THREE.DoubleSide });
  M.plafond = std({ color: 0xf0eee9, roughness: 0.95 });
  M.zwart = std({ color: 0x141414, roughness: 0.5 });
  M.papier = std({ color: 0xf7f6f2, roughness: 0.95 });
  M.groen = std({ color: 0x4d6b3c, roughness: 0.8 });
  M.bruin = std({ color: 0x5a3320, roughness: 0.35 });
  M.riet = std({ color: 0xb59a6c, roughness: 0.9 });
  M.glas = std({ color: 0xcfe2e6, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  M.spot = patch(new THREE.MeshBasicMaterial({ color: 0xfff1d8 }));
  M.led = patch(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  // de oude situatie (foto van het toilet voor de verbouwing) heeft eigen materialen met de omgekeerde wisser
  const V = { U: B.UV };
  M.vTegel = steenMat('grijs', 0.45, Object.assign({ voeg: [0.6, 1.2, 0.45], voegOff: [0.3, 0], off: [2.1, 0.9] }, V));
  M.vVloer = steenMat('zand', 0.5, Object.assign({ voeg: [0.6, 0.6, 0.4], off: [2.4, 2.4] }, V));
  M.vStuc = steenMat('stuc', 0.95, Object.assign({ off: [2.4, 1] }, V));
  M.vWit = std({ color: 0xeceae4, roughness: 0.2 }, V);
  M.vChroom = std({ color: 0xc8ccd0, roughness: 0.18, metalness: 1 }, V);
  M.vSpiegel = std({ color: 0xdfe6ea, roughness: 0.04, metalness: 1 }, V);
  M.vRand = std({ color: 0xb9b3a8, roughness: 0.6 }, V);

  /* ---------- bouwhulpjes ---------- */
  let G = null;
  function mesh(geo, mat, x, y, z, o) {
    o = o || {}; const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
    if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
    m.castShadow = !o.noCast && !mat.transparent; m.receiveShadow = true; if (o.geenLijn) m.userData.geenLijn = true; if (o.rond) m.userData.rond = o.rond;
    G.add(m); return m;
  }
  // doos: x,z = midden, y = onderkant
  const box = (w, h, d, x, y, z, mat, o) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z, o);
  // cilinder: staand met y = onderkant, of liggend/gekanteld met o.c (dan is x,y,z het midden)
  const cyl = (r, h, x, y, z, mat, o) => { o = o || {}; return mesh(new THREE.CylinderGeometry(o.r2 == null ? r : o.r2, r, h, o.seg || 20), mat, x, o.c ? y : y + h / 2, z, o); };
  // vlak dat naar de ruimte kijkt; van buitenaf is het onzichtbaar, zo kijk je altijd naar binnen
  const wand = (w, h, x, y, z, ry, mat, o) => mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, Object.assign({ ry: ry, noCast: true }, o));
  function buis(pts, r, mat) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]))); return mesh(new THREE.TubeGeometry(c, 28, r, 6), mat, 0, 0, 0, { geenLijn: true }); }
  function groep(naam) { const g = new THREE.Group(); g.name = naam || ''; G.add(g); const oud = G; G = g; return () => { G = oud; return g; }; }

  function schil(b, h, d, o) {
    o = o || {};
    box(b, 0.06, d, 0, -0.06, 0, o.vloer || M.vloer, { noCast: true });
    wand(b, h, 0, h / 2, -d / 2, 0, o.achter || M.zij);
    wand(d, h, -b / 2, h / 2, 0, PI / 2, o.zij || M.zij);
    wand(d, h, b / 2, h / 2, 0, -PI / 2, o.zij || M.zij);
    mesh(new THREE.PlaneGeometry(b, d), o.plafond || M.plafond, 0, h, 0, { rx: PI / 2, noCast: true });
  }
  function spots(lijst, h, mat) { lijst.forEach((p) => cyl(0.035, 0.006, p[0], h - 0.006, p[1], mat || M.spot, { geenLijn: true, noCast: true })); }

  // voorzetwand met een uitgespaarde nis: vier blokken om het gat en een vlak achterin
  function wandMetNis(b, h, zb, dik, n, mat) {
    const x0 = -b / 2, x1 = n.x - n.w / 2, x2 = n.x + n.w / 2, x3 = b / 2, zc = zb + dik / 2;
    if (x1 - x0 > 0.001) box(x1 - x0, h, dik, (x0 + x1) / 2, 0, zc, mat);
    if (x3 - x2 > 0.001) box(x3 - x2, h, dik, (x2 + x3) / 2, 0, zc, mat);
    box(n.w, n.y, dik, n.x, 0, zc, mat);
    if (h - n.y - n.h > 0.001) box(n.w, h - n.y - n.h, dik, n.x, n.y + n.h, zc, mat);
    wand(n.w, n.h, n.x, n.y + n.h / 2, zb + 0.003, 0, mat);
  }
  const led = (w, h, d, x, y, z) => box(w, h, d, x, y, z, M.led, { geenLijn: true, noCast: true });
  function licht(x, y, z, sterkte, bereik) { const l = new THREE.PointLight(0xffd9a8, sterkte, bereik || 2.5, 2); l.position.set(x, y, z); l.userData.basis = sterkte; G.add(l); return l; }

  // hangtoilet: D-vorm in het platte vlak, omhoog getrokken en naar onderen toe smaller gemaakt
  function dVorm(br, len) { const s = new THREE.Shape(), r = br / 2; s.moveTo(-r, 0); s.lineTo(-r, -(len - r)); s.absarc(0, -(len - r), r, PI, 2 * PI, false); s.lineTo(r, 0); s.lineTo(-r, 0); return s; }
  function pot(x, y, z, mat, o) {
    o = o || {};
    const g = new THREE.ExtrudeGeometry(dVorm(0.36, 0.53), { depth: 0.25, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 20 });
    g.rotateX(-PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, p.getY(i) / 0.25)), fx = 0.66 + 0.34 * t, fz = 0.8 + 0.2 * t; p.setX(i, p.getX(i) * fx); p.setZ(i, p.getZ(i) * fz); }
    g.computeVertexNormals(); mesh(g, mat, x, y, z, { rond: 1 });
    const bril = new THREE.ExtrudeGeometry(dVorm(0.37, 0.535), { depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 20 });
    bril.rotateX(-PI / 2);
    if (o.open) { mesh(bril, mat, x, y + 0.3, z + 0.02, { rx: -1.42, rond: 1 }); const gat = new THREE.ShapeGeometry(dVorm(0.26, 0.4), 16); gat.rotateX(-PI / 2); mesh(gat, M.witin, x, y + 0.292, z + 0.075, { geenLijn: true, noCast: true }); }
    else mesh(bril, mat, x, y + 0.275, z, { rond: 1 });
  }

  // regendouche: arm uit de wand, knik naar beneden en de kop
  function regendouche(x, y, z, as, len, vierkant) {
    const dx = as === 'x+' ? 1 : as === 'x-' ? -1 : 0, dz = as === 'z+' ? 1 : 0, ex = x + dx * len, ez = z + dz * len;
    cyl(0.03, 0.012, x + dx * 0.006, y, z + dz * 0.006, M.metaal, { c: true, rz: dx ? PI / 2 : 0, rx: dz ? PI / 2 : 0 });
    if (vierkant) box(dx ? len : 0.022, 0.022, dz ? len : 0.022, (x + ex) / 2, y - 0.011, (z + ez) / 2, M.metaal);
    else cyl(0.011, len, (x + ex) / 2, y, (z + ez) / 2, M.metaal, { c: true, rz: dx ? PI / 2 : 0, rx: dz ? PI / 2 : 0 });
    cyl(0.011, 0.06, ex, y - 0.06, ez, M.metaal);
    if (vierkant) box(0.27, 0.014, 0.27, ex, y - 0.074, ez, M.metaal); else cyl(0.15, 0.014, ex, y - 0.074, ez, M.metaal, { seg: 40 });
  }
  // thermostaat, handdouche en slang op een zijwand. s = +1 op de linkerwand, -1 op de rechterwand
  function garnituur(xw, s, y, z, vierkant) {
    if (vierkant) { box(0.016, 0.15, 0.15, xw + s * 0.008, y - 0.075, z, M.metaal); box(0.05, 0.03, 0.03, xw + s * 0.04, y - 0.015, z, M.metaal); box(0.022, 0.022, 0.1, xw + s * 0.06, y - 0.011, z + 0.035, M.metaal); }
    else [-0.1, 0, 0.1].forEach((dz) => { cyl(0.03, 0.008, xw + s * 0.004, y, z + dz, M.metaal, { c: true, rz: PI / 2 }); cyl(0.022, 0.055, xw + s * 0.03, y, z + dz, M.metaal, { c: true, rz: PI / 2 }); });
    const hz = z + (vierkant ? 0.2 : 0.25);
    cyl(0.013, 0.05, xw + s * 0.025, y + 0.13, hz, M.metaal, { c: true, rz: PI / 2 });
    if (vierkant) box(0.02, 0.2, 0.02, xw + s * 0.05, y + 0.07, hz, M.metaal); else cyl(0.011, 0.2, xw + s * 0.05, y + 0.07, hz, M.metaal);
    buis([[xw + s * 0.05, y + 0.07, hz], [xw + s * 0.065, y - 0.2, hz + 0.01], [xw + s * 0.07, y - 0.5, hz - 0.07], [xw + s * 0.06, y - 0.33, hz - 0.17], [xw + s * 0.022, y - 0.12, hz - 0.14]], 0.007, M.metaal);
    cyl(0.017, 0.03, xw + s * 0.015, y - 0.12, hz - 0.14, M.metaal, { c: true, rz: PI / 2 });
  }
  function goot(x, z, lang, langsZ) {
    const w = langsZ ? 0.075 : lang, d = langsZ ? lang : 0.075;
    box(w, 0.004, d, x, 0, z, M.zwart, { noCast: true }); box(w - (langsZ ? 0.024 : 0.03), 0.006, d - (langsZ ? 0.03 : 0.024), x, 0, z, M.vloer, { noCast: true, geenLijn: true });
  }
  function handdoekrek(x, y, z, lang) { // op een wand die naar +x kijkt
    cyl(0.009, lang, x + 0.075, y, z, M.metaal, { c: true, rx: PI / 2 });
    [-1, 1].forEach((k) => { cyl(0.008, 0.075, x + 0.037, y, z + k * (lang / 2 - 0.03), M.metaal, { c: true, rz: PI / 2 }); cyl(0.018, 0.006, x + 0.003, y, z + k * (lang / 2 - 0.03), M.metaal, { c: true, rz: PI / 2 }); });
  }
  function haak(x, y, z, as) { // as: 'x+', 'x-' of 'z' = de kant waar de haak naartoe steekt
    const ax = as[0] === 'x', k = as[1] === '-' ? -1 : 1, o = { c: true, rz: ax ? PI / 2 : 0, rx: ax ? 0 : PI / 2 };
    cyl(0.022, 0.008, x + (ax ? k * 0.004 : 0), y, z + (ax ? 0 : 0.004), M.metaal, o); cyl(0.012, 0.045, x + (ax ? k * 0.028 : 0), y, z + (ax ? 0 : 0.028), M.metaal, o);
  }

  /* ---------- de ruimtes ---------- */
  const R = (B.ruimtes = {});
  function ruimte(id, naam, b, h, d, std, bouw, extra) {
    const g = new THREE.Group(); g.name = id; g.visible = false; G = g;
    const r = (R[id] = Object.assign({ id, naam, b, h, d, groep: g, standaard: std, led: [] }, extra || {}));
    bouw(r); g.traverse((o) => { if (o.isPointLight) r.led.push(o); });
    return r;
  }

  // 1. Toilet (na de verbouwing)
  ruimte('toilet', 'Toilet', 1.2, 2.6, 1.7, { achter: 'onyx', zij: 'creme', metaal: 'koper', nis: true, kast: 'noten' }, (r) => {
    const b = r.b, h = r.h, d = r.d, zb = -d / 2, dik = 0.2, zv = zb + dik;
    schil(b, h, d, { achter: M.achter });
    box(b, 1.2, dik, 0, 0, zb + dik / 2, M.achter);                                   // inbouwreservoir
    box(0.17, h - 1.2, dik, -b / 2 + 0.085, 1.2, zb + dik / 2, M.achter);              // twee penanten naast de nis
    box(0.17, h - 1.2, dik, b / 2 - 0.085, 1.2, zb + dik / 2, M.achter);
    led(0.012, h - 1.24, 0.012, -b / 2 + 0.176, 1.22, zb + 0.012); led(0.012, h - 1.24, 0.012, b / 2 - 0.176, 1.22, zb + 0.012);
    licht(0, 1.8, zb + 0.5, 0.55, 2.4);
    pot(0, 0.16, zv, M.wit);
    box(0.25, 0.165, 0.012, 0, 0.93, zv + 0.006, M.wit); box(0.003, 0.14, 0.004, 0.005, 0.943, zv + 0.013, M.witin, { geenLijn: true, noCast: true });
    // nis: orchidee, flesje en geurstokjes
    cyl(0.028, 0.075, -0.2, 1.2, zb + 0.1, M.zwart); cyl(0.003, 0.2, -0.2, 1.27, zb + 0.1, M.groen, { rz: -0.18, geenLijn: true });
    [[0, 0.2, 0], [0.035, 0.215, 0.01], [-0.02, 0.235, -0.01], [0.05, 0.19, -0.015], [0.015, 0.25, 0.012]].forEach((p) => mesh(new THREE.SphereGeometry(0.026, 10, 8), M.papier, -0.17 + p[0], 1.27 + p[1], zb + 0.1 + p[2], { geenLijn: true }).scale.set(1, 0.55, 1));
    box(0.035, 0.085, 0.035, -0.13, 1.2, zb + 0.07, M.glas, { geenLijn: true });
    box(0.06, 0.075, 0.06, 0.2, 1.2, zb + 0.1, M.bruin); [-0.25, -0.08, 0.1, 0.24].forEach((a, i) => cyl(0.002, 0.19, 0.2 + a * 0.06, 1.36, zb + 0.1 + (i % 2 ? 0.01 : -0.01), M.riet, { c: true, rz: -a, geenLijn: true }));
    // borstel, rolhouder en reserverol
    cyl(0.04, 0.3, -0.34, 0.2, zv + 0.05, M.metaal); cyl(0.008, 0.14, -0.34, 0.5, zv + 0.05, M.metaal);
    cyl(0.01, 0.08, 0.37, 0.36, zv + 0.04, M.metaal, { c: true, rx: PI / 2 }); cyl(0.055, 0.1, 0.37, 0.25, zv + 0.06, M.papier, { rond: 1 }); cyl(0.012, 0.07, 0.37, 0.3, zv + 0.06, M.metaal);
    cyl(0.012, 0.03, b / 2 - 0.015, 0.92, 0.05, M.metaal, { c: true, rz: PI / 2 }); cyl(0.007, 0.13, b / 2 - 0.04, 0.86, 0.11, M.metaal, { c: true, rx: PI / 2 });
    cyl(0.05, 0.1, b / 2 - 0.085, 0.86, 0.11, M.papier, { c: true, rx: PI / 2, rond: 1 }); box(0.004, 0.16, 0.1, b / 2 - 0.035, 0.66, 0.11, M.papier, { geenLijn: true });
    // fonteinkastje links
    const klaar = groep('kast'); const kx = -b / 2 + 0.12, kz = 0.4;
    box(0.24, 0.5, 0.42, kx, 0.36, kz, M.hout); box(0.004, 0.012, 0.42, kx + 0.121, 0.74, kz, M.zwart, { geenLijn: true, noCast: true });
    box(0.26, 0.1, 0.44, kx + 0.01, 0.86, kz, M.wit); box(0.17, 0.004, 0.33, kx + 0.035, 0.957, kz, M.witin, { geenLijn: true, noCast: true });
    cyl(0.016, 0.004, kx + 0.035, 0.959, kz, M.metaal, { geenLijn: true });
    cyl(0.013, 0.14, kx - 0.075, 0.96, kz - 0.14, M.metaal); cyl(0.01, 0.085, kx - 0.04, 1.075, kz - 0.14, M.metaal, { c: true, rz: PI / 2 }); cyl(0.004, 0.035, kx - 0.075, 1.1, kz - 0.14, M.metaal);
    r.kast = klaar();
    spots([[0, 0.1]], h); cyl(0.07, 0.008, 0, h - 0.008, -0.45, M.plafond, { geenLijn: true, noCast: true });
  }, { voorNa: true });

  // 1b. Toilet voor de verbouwing: grijze tegels, stucwerk en een spiegel
  ruimte('toiletVoor', 'Toilet (voor)', 1.2, 2.6, 1.7, {}, (r) => {
    const b = r.b, h = r.h, d = r.d, zb = -d / 2;
    schil(b, h, d, { achter: M.vTegel, zij: M.vStuc, vloer: M.vVloer, plafond: M.vStuc });
    [-1, 1].forEach((k) => { box(0.015, 1.25, d, k * (b / 2 - 0.0075), 0, 0, M.vTegel, { noCast: true }); box(0.022, 0.02, d, k * (b / 2 - 0.011), 1.25, 0, M.vRand, { noCast: true }); });
    wand(d - 0.25, 1.1, -b / 2 + 0.004, 1.84, -0.1, PI / 2, M.vSpiegel);
    pot(0, 0.16, zb, M.vWit, { open: true });
    box(0.25, 0.165, 0.012, 0, 0.95, zb + 0.006, M.vWit); cyl(0.045, 0.006, -0.045, 1.033, zb + 0.015, M.vWit, { c: true, rx: PI / 2 }); cyl(0.028, 0.006, 0.065, 1.033, zb + 0.015, M.vWit, { c: true, rx: PI / 2 });
    cyl(0.012, 0.05, -b / 2 + 0.04, 0.7, 0.25, M.vChroom, { c: true, rz: PI / 2 }); cyl(0.007, 0.12, -b / 2 + 0.07, 0.7, 0.19, M.vChroom, { c: true, rx: PI / 2 });
    box(0.012, 0.08, 0.08, b / 2 - 0.006, 1.25, 0.55, M.vWit);
    spots([[0, 0.1]], h, M.spot);
  });

  // 2. Inloopdouche met zitbank en verlichte nis
  ruimte('inloop', 'Inloopdouche', 1.5, 2.5, 1.35, { achter: 'onyx', zij: 'creme', metaal: 'koper', nis: true }, (r) => {
    const b = r.b, h = r.h, d = r.d, zb = -d / 2, dik = 0.1, zv = zb + dik, n = { x: 0.08, y: 1.2, w: 0.3, h: 0.42 };
    schil(b, h, d, { achter: M.achter });
    wandMetNis(b, h, zb, dik, n, M.achter);
    box(b, 0.46, 0.36, 0, 0, zv + 0.18, M.achter);                                     // zitbank in dezelfde steen
    led(n.w, 0.008, 0.008, n.x, n.y + n.h - 0.01, zb + 0.008); led(n.w, 0.008, 0.008, n.x, n.y + 0.002, zb + 0.008);
    led(0.008, n.h, 0.008, n.x - n.w / 2 + 0.005, n.y, zb + 0.008); led(0.008, n.h, 0.008, n.x + n.w / 2 - 0.005, n.y, zb + 0.008);
    licht(n.x, n.y + n.h / 2, zb + 0.42, 0.3, 1.8);
    regendouche(-b / 2, 2.2, -0.05, 'x+', 0.42, false);
    garnituur(-b / 2, 1, 1.12, -0.05, false);
    goot(0.1, d / 2 - 0.16, 0.85, false);
    box(0.62, 2.1, 0.01, -b / 2 + 0.31, 0, d / 2 - 0.03, M.glas);
    haak(b / 2, 1.75, 0.35, 'x-');
    spots([[-0.3, 0.05], [0.35, 0.05]], h);
  });

  // 3. Vrijstaande douchewand met handdoekrekken, douche erachter en een vrijstaand bad
  ruimte('wand', 'Vrijstaande douchewand', 3.3, 2.5, 2.7, { achter: 'onyx', zij: 'creme', metaal: 'koper', nis: false }, (r) => {
    const b = r.b, h = r.h, d = r.d, zb = -d / 2, wx = -0.25, wl = 1.55, wh = 2.1, wd = 0.3;
    schil(b, h, d);
    box(wd, wh, wl, wx, 0, zb + wl / 2, M.zij);                                        // de wand zelf, kopse kant licht
    box(0.014, wh, wl, wx + wd / 2 + 0.007, 0, zb + wl / 2, M.achter);                 // donkere zijkant
    handdoekrek(wx + wd / 2 + 0.014, 1.6, zb + wl - 0.5, 0.6); handdoekrek(wx + wd / 2 + 0.014, 0.95, zb + wl - 0.5, 0.6);
    [-0.07, 0.07].forEach((k) => haak(wx + k, 1.7, zb + wl, 'z'));
    regendouche(-1.0, 2.2, zb, 'z+', 0.42, false);
    garnituur(-b / 2, 1, 1.12, zb + 0.75, false);
    goot(-b / 2 + 0.12, zb + 0.75, 1.1, true);
    // vrijstaand bad
    const pr = [[0, 0.02], [0.4, 0.02], [0.47, 0.1], [0.5, 0.56], [0.485, 0.575], [0.465, 0.56], [0.43, 0.16], [0.3, 0.1], [0, 0.1]].map((p) => new THREE.Vector2(p[0], p[1]));
    const bad = mesh(new THREE.LatheGeometry(pr, 48), M.kuip, 0.95, 0, zb + 1.05, { rond: 1 }); bad.scale.set(0.8, 1, 1.7);
    cyl(0.016, 0.95, 0.35, 0, zb + 0.5, M.metaal); cyl(0.012, 0.2, 0.44, 0.94, zb + 0.5, M.metaal, { c: true, rz: PI / 2 }); cyl(0.012, 0.05, 0.54, 0.89, zb + 0.5, M.metaal);
    spots([[-1.0, -0.6], [0.2, -0.3], [1.0, -0.3], [0.2, 0.8]], h);
    led(1.1, 0.006, 0.012, 0.95, h - 0.008, zb + 0.02); licht(0.95, h - 0.5, zb + 0.45, 0.9, 3);
  });

  // 4. Dubbele douche: twee vierkante regendouches, brede verlichte nis en een ledlijn in het plafond
  ruimte('dubbel', 'Dubbele douche', 2.0, 2.5, 1.6, { achter: 'calacatta', zij: 'zand', metaal: 'staal', nis: true }, (r) => {
    const b = r.b, h = r.h, d = r.d, zb = -d / 2, dik = 0.12, n = { x: 0, y: 1.15, w: 1.7, h: 0.26 };
    schil(b, h, d, { achter: M.achter });
    wandMetNis(b, h, zb, dik, n, M.achter);
    led(n.w - 0.02, 0.008, 0.01, n.x, n.y + n.h - 0.01, zb + dik - 0.03); licht(-0.45, n.y + 0.14, zb + 0.5, 0.3, 1.8); licht(0.45, n.y + 0.14, zb + 0.5, 0.3, 1.8);
    led(b - 0.04, 0.006, 0.014, 0, h - 0.008, zb + dik + 0.02); licht(0, h - 0.5, zb + dik + 0.4, 1.0, 3);
    regendouche(-b / 2, 2.2, -0.2, 'x+', 0.48, true); regendouche(b / 2, 2.2, -0.2, 'x-', 0.48, true);
    garnituur(-b / 2, 1, 1.1, -0.15, true); garnituur(b / 2, -1, 1.1, -0.15, true);
    goot(-b / 2 + 0.3, 0.05, 0.9, true); goot(b / 2 - 0.3, 0.05, 0.9, true);
    spots([[0, 0.35]], h);
  });

  /* ---------- lijnmodel voor de opbouw ---------- */
  B.lijnMat = new THREE.ShaderMaterial({
    uniforms: B.UL, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: 'varying vec3 vWp; void main(){ vWp=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vWp; uniform float uLine; uniform float uLineA; void main(){ if(vWp.y>uLine) discard; float kop=smoothstep(uLine-0.25,uLine,vWp.y)*step(uLine,900.0); gl_FragColor=vec4(vec3(1.0,0.97,0.92)*(0.75+kop*1.6),uLineA); }',
  });
  B.lijnen = function (r) {
    if (r.lijn) return r.lijn;
    const g = r.groep, was = g.visible, arr = [], v = new THREE.Vector3(); g.visible = true; g.updateMatrixWorld(true);
    g.traverse((m) => {
      if (!m.isMesh || m.userData.geenLijn || !m.parent.visible) return;
      const e = new THREE.EdgesGeometry(m.geometry, m.userData.rond ? 50 : 25), p = e.attributes.position;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); arr.push(v.x, v.y, v.z); }
      if (B.filmMode) for (const o of [[0.004, 0, 0], [0, 0.004, 0], [0, 0, 0.004]]) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); arr.push(v.x + o[0], v.y + o[1], v.z + o[2]); } // dikkere lijn in de video
      e.dispose();
    });
    g.visible = was;
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const l = new THREE.LineSegments(lg, B.lijnMat); l.frustumCulled = false; l.visible = false; l.renderOrder = 10;
    return (r.lijn = l);
  };
})();
