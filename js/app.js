/* Viewer en configurator: renderer, licht, sleepcamera, keuzes in het paneel en de animaties (steenwissel, voor en na, opbouw). */
(function () {
  const B = window.B, M = B.M, R = B.ruimtes, U = B.U, UV = B.UV, UL = B.UL;
  B.filmMode = B.P.get('film') === '1';
  if (B.filmMode) document.body.classList.add('film');
  const stage = document.getElementById('stage'), canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: B.filmMode, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.05, 80);

  // achtergrond: warm donker verloop
  (function () {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), gr = g.createRadialGradient(128, 110, 10, 128, 128, 190);
    gr.addColorStop(0, '#3a3029'); gr.addColorStop(0.55, '#1d1814'); gr.addColorStop(1, '#0c0a08'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
  })();
  // omgeving voor de spiegeling in koper en gepolijste steen: een kamer met een paar lichtvlakken
  (function () {
    const es = new THREE.Scene(), bm = (k, s) => new THREE.MeshBasicMaterial({ color: new THREE.Color(k).multiplyScalar(s), side: THREE.DoubleSide });
    es.add(new THREE.Mesh(new THREE.BoxGeometry(12, 8, 12), bm(0x6b5f55, 0.55)));
    const vl = (w, h, x, y, z, rx, ry, k, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), bm(k, s)); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); es.add(m); };
    vl(5, 5, 0, 3.9, 0, Math.PI / 2, 0, 0xfff3e0, 7); vl(3.5, 3, 0, 1, 5.9, 0, Math.PI, 0xffe9cf, 5); vl(1.2, 3, -5.9, 1, 1, 0, Math.PI / 2, 0xffffff, 4); vl(1.2, 3, 5.9, 1, -1, 0, -Math.PI / 2, 0xffd9b0, 3); vl(6, 0.5, 0, -2, -5.9, 0, 0, 0xffffff, 2);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0.03).texture; pm.dispose();
  })();
  const hemi = new THREE.HemisphereLight(0xfff3e4, 0x5a4c40, 1.05); scene.add(hemi);
  const zon = new THREE.DirectionalLight(0xfff0de, 2.0); zon.position.set(1.4, 4.6, 3.6); zon.target.position.set(0, 0.9, -0.2); zon.castShadow = true;
  zon.shadow.mapSize.set(2048, 2048); Object.assign(zon.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 0.5, far: 12 }); zon.shadow.bias = -0.0004; zon.shadow.normalBias = 0.012; zon.shadow.radius = 5;
  scene.add(zon, zon.target);
  const lamp = new THREE.PointLight(0xffe2bd, 3, 7, 2); scene.add(lamp);
  Object.values(R).forEach((r) => scene.add(r.groep));

  /* ---------- toestand ---------- */
  const IDS = ['toilet', 'inloop', 'wand', 'dubbel'];
  const S = (B.S = { ruimte: 'toilet', fase: 'na', cfg: {} });
  IDS.forEach((id) => (S.cfg[id] = Object.assign({}, R[id].standaard)));
  const cfg = () => S.cfg[S.ruimte], nu = () => R[S.ruimte];
  const ease = (t) => t * t * (3 - 2 * t);

  /* ---------- kleine tween-lijst ---------- */
  const tweens = [];
  function tween(duur, fn, klaar) { const tw = { t0: performance.now(), duur, fn, klaar, einde() { const i = tweens.indexOf(tw); if (i >= 0) tweens.splice(i, 1); fn(1); if (klaar) klaar(); } }; tweens.push(tw); return tw; }
  function tik(nu) { for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i], t = (nu - tw.t0) / tw.duur; if (t >= 1) tw.einde(); else tw.fn(Math.max(0, t)); } }

  /* ---------- keuzes toepassen ---------- */
  let ledNu = 1;
  function led(v) { ledNu = v; M.led.color.setRGB(0.5 + 2.1 * v, 0.47 + 1.6 * v, 0.42 + 0.9 * v); Object.values(R).forEach((r) => r.led.forEach((l) => (l.intensity = l.userData.basis * v))); }
  function metaal(naam, direct) {
    const d = B.METAAL[naam], van = M.metaal.color.clone(), naar = new THREE.Color(d.kleur), r0 = M.metaal.roughness, m0 = M.metaal.metalness;
    const zet = (t) => { M.metaal.color.copy(van).lerp(naar, t); M.metaal.roughness = r0 + (d.ruw - r0) * t; M.metaal.metalness = m0 + (d.metaal - m0) * t; };
    if (direct) zet(1); else tween(450, (t) => zet(ease(t)));
  }
  function steen(mats, naam, direct) {
    const tex = B.tex(naam);
    mats.forEach((m) => { if (m._tw) m._tw.einde(); });
    if (direct) { mats.forEach((m) => { m.map = tex; m.userData.u.uWipe.value = -10; }); return; }
    mats.forEach((m) => (m.userData.u.uMap2.value = tex));
    const h = nu().h + 0.2, tw = tween(950, (t) => mats.forEach((m) => (m.userData.u.uWipe.value = ease(t) * h - 0.1)), () => mats.forEach((m) => { m.map = tex; m.userData.u.uWipe.value = -10; m._tw = null; }));
    mats.forEach((m) => (m._tw = tw));
  }
  function kast(naam) { const k = R.toilet.kast; k.visible = naam !== 'geen'; if (naam !== 'geen') M.hout.map = B.tex(naam); R.toilet.lijn = null; }
  function toepassen() {
    const c = cfg(); steen([M.achter], c.achter, true); steen([M.zij, M.vloer], c.zij, true); metaal(c.metaal, true); led(c.nis ? 1 : 0);
    if (S.ruimte === 'toilet') kast(c.kast);
  }
  function toon() {
    const voor = S.ruimte === 'toilet' && S.fase === 'voor';
    Object.values(R).forEach((r) => { r.groep.visible = false; if (r.lijn) r.lijn.visible = false; });
    (voor ? R.toiletVoor : nu()).groep.visible = true;
    U.uFill.value = 1000; U.uBot.value = -10; UV.uFill.value = 1000; UV.uBot.value = -10; UL.uLineA.value = 0;
    const r = nu(); lamp.position.set(0, r.h - 0.95, Math.min(0.6, r.d * 0.25)); lamp.intensity = 0.7 + r.b * 0.7;
  }
  function zetRuimte(id) { tweens.slice().forEach((t) => t.einde()); S.ruimte = id; S.fase = 'na'; toepassen(); toon(); pas(); sync(); }
  let bezig = false;
  function zetFase(f) {
    if (S.ruimte !== 'toilet' || f === S.fase || bezig) return;
    bezig = true; S.fase = f; sync();
    const h = R.toilet.h + 0.15, na = R.toilet.groep, voor = R.toiletVoor.groep; na.visible = voor.visible = true;
    tween(1500, (t) => { const y = (f === 'na' ? ease(t) : 1 - ease(t)) * h - 0.07; U.uFill.value = y; UV.uBot.value = y; }, () => { bezig = false; toon(); });
  }
  function opbouw() {
    if (bezig) return; bezig = true; if (S.fase === 'voor') { S.fase = 'na'; sync(); } toon();
    const r = nu(), h = r.h + 0.15, l = B.lijnen(r); if (!l.parent) scene.add(l); l.visible = true;
    const ledDoel = cfg().nis ? 1 : 0; led(0); U.uFill.value = -1; UL.uLineA.value = 1; UL.uLine.value = 0;
    tween(1900, (t) => (UL.uLine.value = ease(t) * h), () => {
      UL.uLine.value = 1000;
      tween(2300, (t) => { U.uFill.value = ease(t) * h - 0.05; UL.uLineA.value = 1 - ease(Math.min(1, t * 1.15)); }, () => { l.visible = false; U.uFill.value = 1000; tween(600, (t) => led(ledDoel * t), () => (bezig = false)); });
    });
  }

  /* ---------- camera ---------- */
  const cam = { az: -0.38, el: 0.08, zoom: 1, basis: 4, doel: new THREE.Vector3(), vrij: false };
  function pas() {
    const r = nu(), a = camera.aspect, tn = Math.tan((camera.fov * Math.PI) / 360);
    const laag = !B.filmMode && stage.clientHeight < 480; // telefoon: ruimte vrijhouden voor de naam boven het model
    cam.basis = (Math.max((r.h * 0.56) / tn, (r.b * 0.6) / (tn * a)) + r.d / 2) * (laag ? 1.13 : 1); cam.doel.set(0, r.h * (laag ? 0.56 : 0.48), 0); cam.zoom = 1;
  }
  function plaats() {
    const d = cam.basis * cam.zoom, ce = Math.cos(cam.el);
    camera.position.set(cam.doel.x + d * Math.sin(cam.az) * ce, cam.doel.y + d * Math.sin(cam.el), cam.doel.z + d * Math.cos(cam.az) * ce); camera.lookAt(cam.doel);
  }
  function maat() {
    const w = stage.clientWidth || 1, h = stage.clientHeight || 1;
    renderer.setPixelRatio(B.filmMode ? 1 : Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); const z = cam.zoom; pas(); cam.zoom = z;
  }
  window.addEventListener('resize', maat);
  // slepen, knijpen en scrollen
  const vingers = new Map(); let knijp = 0;
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); vingers.set(e.pointerId, [e.clientX, e.clientY]); cam.vrij = true; document.body.classList.add('aangeraakt'); });
  canvas.addEventListener('pointermove', (e) => {
    const v = vingers.get(e.pointerId); if (!v) return; const dx = e.clientX - v[0], dy = e.clientY - v[1]; v[0] = e.clientX; v[1] = e.clientY;
    if (vingers.size === 1) { cam.az = Math.max(-1.25, Math.min(1.25, cam.az - dx * 0.006)); cam.el = Math.max(-0.12, Math.min(0.75, cam.el + dy * 0.005)); }
    else if (vingers.size === 2) { const p = [...vingers.values()], afst = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); if (knijp) cam.zoom = Math.max(0.45, Math.min(1.35, (cam.zoom * knijp) / afst)); knijp = afst; }
  });
  const los = (e) => { vingers.delete(e.pointerId); knijp = 0; };
  canvas.addEventListener('pointerup', los); canvas.addEventListener('pointercancel', los);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); cam.zoom = Math.max(0.45, Math.min(1.35, cam.zoom * (1 + e.deltaY * 0.0012))); cam.vrij = true; }, { passive: false });

  /* ---------- paneel ---------- */
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const paneel = document.getElementById('keuzes'), knoppen = [];
  function sectie(titel, id) { const s = el('section', 'sectie'); s.dataset.id = id; s.appendChild(el('h2', '', titel)); const rij = el('div', 'rij'); s.appendChild(rij); paneel.appendChild(s); return rij; }
  function knop(rij, cls, label, actief, klik, stijl) { const b = el('button', cls, label); b.type = 'button'; if (stijl) b.querySelector('i').style.cssText = stijl; b.addEventListener('click', klik); rij.appendChild(b); knoppen.push([b, actief]); return b; }
  function bouwPaneel() {
    const r1 = sectie('Ruimte', 'ruimte'); r1.classList.add('tabs');
    IDS.forEach((id) => knop(r1, 'tab', R[id].naam, () => S.ruimte === id, () => zetRuimte(id)));
    const r0 = sectie('Voor en na', 'fase'); r0.classList.add('tabs');
    knop(r0, 'tab', 'Voor', () => S.fase === 'voor', () => zetFase('voor')); knop(r0, 'tab', 'Na', () => S.fase === 'na', () => zetFase('na'));
    const staal = (k) => 'background-image:url(' + B.staal(k) + ')';
    const r2 = sectie('Accentwand', 'achter');
    ['onyx', 'calacatta', 'nero', 'carrara', 'grijs'].forEach((k) => knop(r2, 'staal', '<i></i><span>' + B.naam(k) + '</span>', () => cfg().achter === k, () => { if (cfg().achter === k) return; naarNa(); cfg().achter = k; steen([M.achter], k); sync(); }, staal(k)));
    const r3 = sectie('Wanden en vloer', 'zij');
    ['creme', 'carrara', 'zand', 'grijs'].forEach((k) => knop(r3, 'staal', '<i></i><span>' + B.naam(k) + '</span>', () => cfg().zij === k, () => { if (cfg().zij === k) return; naarNa(); cfg().zij = k; steen([M.zij, M.vloer], k); sync(); }, staal(k)));
    const r4 = sectie('Kranen en accessoires', 'metaal');
    Object.keys(B.METAAL).forEach((k) => knop(r4, 'staal rond', '<i></i><span>' + B.naam(k) + '</span>', () => cfg().metaal === k, () => { naarNa(); cfg().metaal = k; metaal(k); sync(); }, 'background:radial-gradient(circle at 32% 28%,#fff8 0,#fff0 38%),#' + B.METAAL[k].kleur.toString(16).padStart(6, '0')));
    const r5 = sectie('Fonteinkastje', 'kast');
    ['noten', 'eiken', 'zwart'].forEach((k) => knop(r5, 'staal', '<i></i><span>' + B.naam(k) + '</span>', () => cfg().kast === k, () => { naarNa(); cfg().kast = k; kast(k); sync(); }, staal(k)));
    knop(r5, 'staal geen', '<i></i><span>Zonder kastje</span>', () => cfg().kast === 'geen', () => { naarNa(); cfg().kast = 'geen'; kast('geen'); sync(); });
    const r6 = sectie('Sfeerverlichting', 'nis'); r6.classList.add('tabs');
    knop(r6, 'tab', 'Aan', () => !!cfg().nis, () => { naarNa(); cfg().nis = true; const v0 = ledNu; tween(400, (t) => led(v0 + (1 - v0) * t)); sync(); });
    knop(r6, 'tab', 'Uit', () => !cfg().nis, () => { naarNa(); cfg().nis = false; const v0 = ledNu; tween(400, (t) => led(v0 * (1 - t))); sync(); });
    document.getElementById('opbouw').addEventListener('click', opbouw);
  }
  function naarNa() { if (S.ruimte === 'toilet' && S.fase === 'voor' && !bezig) { S.fase = 'na'; toon(); } }
  function sync() {
    knoppen.forEach(([b, actief]) => b.classList.toggle('aan', !!actief()));
    const t = S.ruimte === 'toilet';
    paneel.querySelector('[data-id=fase]').hidden = !t; paneel.querySelector('[data-id=kast]').hidden = !t;
    const c = cfg(), delen = [nu().naam, B.naam(c.achter), B.naam(c.zij), B.naam(c.metaal)];
    if (t) delen.push(c.kast === 'geen' ? 'zonder kastje' : 'kastje in ' + B.naam(c.kast).toLowerCase());
    delen.push(c.nis ? 'sfeerverlichting aan' : 'sfeerverlichting uit');
    document.getElementById('samenvatting').textContent = delen.join(', ');
  }

  /* ---------- lus ---------- */
  function render() { renderer.render(scene, camera); }
  function lus(t) {
    tik(t);
    if (!cam.vrij) cam.az = -0.38 + 0.16 * Math.sin(t * 0.00035);
    plaats(); render(); requestAnimationFrame(lus);
  }
  B.api = { renderer, scene, camera, cam, render, plaats, pas, toon, toepassen, led, metaal, steen, zetRuimte, lamp, zon, S, ease };

  document.querySelectorAll('[data-bedrijf]').forEach((e) => (e.textContent = B.BEDRIJF.naam));
  document.querySelectorAll('[data-site]').forEach((e) => { e.textContent = B.BEDRIJF.site; if (e.tagName === 'A') e.href = 'https://' + B.BEDRIJF.site; });
  document.querySelectorAll('[data-site-link]').forEach((e) => (e.href = 'https://' + B.BEDRIJF.site));
  document.title = B.BEDRIJF.naam + ' | 3D-configurator';
  if (!B.filmMode) bouwPaneel();
  maat(); toepassen(); toon(); pas(); plaats();
  if (!B.filmMode) { sync(); requestAnimationFrame(lus); setTimeout(() => document.body.classList.add('aangeraakt'), 6000); }
  B.klaar = true;
})();
