/* Reels van 15 seconden, 1080 bij 1920. Alles hangt af van de tijd t, zodat de opname beeld voor beeld kan.
   index.html?film=1&reel=1  opbouw van het toilet      index.html?film=1&reel=2  voor en na
   index.html?film=1&reel=3  kies je steen              index.html?film=1&reel=4  douchewand en dubbele douche */
(function () {
  const B = window.B; if (!B.filmMode) return;
  const A = B.api, R = B.ruimtes, U = B.U, UV = B.UV, UL = B.UL, M = B.M, S = B.S;
  const reel = +(B.P.get('reel') || 1), FPS = 30, END = 15;
  const film = document.getElementById('film');
  const maak = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html || ''; film.appendChild(e); return e; };
  maak('kap'); const regel = maak('regel'), label = maak('label', '<span></span>'), zwart = maak('zwart'), eind = maak('eind', '<b></b><u></u><em></em>');
  eind.querySelector('b').textContent = B.BEDRIJF.naam; eind.querySelector('em').textContent = B.BEDRIJF.site;
  const cl = (x) => Math.max(0, Math.min(1, x)), seg = (t, a, b) => cl((t - a) / (b - a)), e = (x) => x * x * (3 - 2 * x);

  // teksten: [van, tot, tekst]
  function schrijf(el, doel, t, lijst) {
    let o = 0, s = '';
    for (const [a, b, tx] of lijst) if (t >= a && t <= b) { o = Math.min(e(seg(t, a, a + 0.4)), 1 - e(seg(t, b - 0.4, b))); s = tx; }
    if (doel.textContent !== s && s) doel.textContent = s;
    el.style.opacity = o; el.style.transform = 'translateY(' + (1 - o) * 14 + 'px)';
  }
  let actief = '';
  function stel(id, cfg) {
    if (actief === id) return; actief = id; S.ruimte = id; S.fase = 'na'; if (cfg) Object.assign(S.cfg[id], cfg);
    A.toepassen(); A.toon(); A.pas(); A.cam.doel.y += R[id].h * (id === 'toilet' ? 0.1 : 0.15);
    Object.values(R).forEach((r) => { if (r.lijn) r.lijn.visible = false; });
  }
  function lijn(id, aan) { const l = B.lijnen(R[id]); if (!l.parent) A.scene.add(l); l.visible = aan; }
  // opbouw: eerst het lijnmodel van onder naar boven, dan de afwerking erachteraan
  function opbouw(id, t, a, b, c) {
    const h = R[id].h + 0.15;
    lijn(id, t < c + 0.2); UL.uLine.value = t >= b ? 1000 : e(seg(t, a, b)) * h;
    U.uFill.value = t < b ? -1 : t < c ? e(seg(t, b, c)) * h - 0.05 : 1000; UL.uLineA.value = 1 - e(seg(t, b + 0.1, c));
  }
  function camera(az, el, zoom) { A.cam.az = az; A.cam.el = el; A.cam.zoom = zoom; A.plaats(); }
  const mix = (a, b, p) => a + (b - a) * p;

  const REELS = {
    1(t) {
      stel('toilet'); opbouw('toilet', t, 0.4, 3.4, 6.9); A.led(e(seg(t, 7.5, 8.6)));
      camera(mix(-0.5, 0.36, e(seg(t, 0, 14))), 0.07, mix(1.22, 1.1, e(seg(t, 0, 12.5))));
      schrijf(regel, regel, t, [[0.6, 3.3, 'Eerst de tekening'], [4.0, 7.3, 'Dan de badkamer'], [8.3, 11.9, 'Zo zie je hem voordat hij er staat']]); label.style.opacity = 0;
    },
    2(t) {
      stel('toilet'); const h = R.toilet.h + 0.15, y = e(seg(t, 4.4, 7.4)) * h - 0.07, wis = t > 4.4 && t < 7.4;
      R.toilet.groep.visible = t > 4.4; R.toiletVoor.groep.visible = t < 7.4;
      U.uFill.value = wis ? y : 1000; UV.uBot.value = wis ? y : -10; A.led(1);
      camera(mix(-0.4, 0.34, e(seg(t, 0, 14))), 0.07, mix(1.22, 1.1, e(seg(t, 0, 12.5))));
      schrijf(label, label.firstChild, t, [[0.5, 5.4, 'Voor'], [6.3, 11.9, 'Na']]);
      schrijf(regel, regel, t, [[0.6, 4.0, 'Dit was het'], [8.2, 11.9, 'Zelfde ruimte, nieuwe badkamer']]);
    },
    3(t) {
      stel('inloop'); const stenen = ['onyx', 'calacatta', 'nero', 'onyx'], kranen = ['koper', 'goud', 'staal', 'koper'], start = [2.9, 5.9, 8.9], duur = 1.3, h = R.inloop.h + 0.2;
      let k = 0, p = -1; start.forEach((s, i) => { if (t >= s + duur) k = i + 1; else if (t >= s) { k = i; p = e((t - s) / duur); } });
      const u = M.achter.userData.u; M.achter.map = B.tex(stenen[k]);
      if (p >= 0) { u.uMap2.value = B.tex(stenen[k + 1]); u.uWipe.value = p * h - 0.1; } else u.uWipe.value = -10;
      const m0 = B.METAAL[kranen[k]], m1 = B.METAAL[kranen[Math.min(3, k + 1)]], q = Math.max(0, p);
      M.metaal.color.set(m0.kleur).lerp(new THREE.Color(m1.kleur), q); M.metaal.roughness = mix(m0.ruw, m1.ruw, q); M.metaal.metalness = mix(m0.metaal, m1.metaal, q); A.led(1);
      camera(mix(-0.46, 0.4, e(seg(t, 0, 14))), 0.08, mix(1.14, 1.02, e(seg(t, 0, 12.5))));
      schrijf(regel, regel, t, [[0.6, 11.9, 'Kies je steen']]);
      schrijf(label, label.firstChild, t, [[0.8, 3.4, 'Bruin onyx, koper'], [3.9, 6.4, 'Calacatta, goud'], [6.9, 9.4, 'Nero, staal'], [9.9, 11.9, 'Bruin onyx, koper']]);
    },
    4(t) {
      const tweede = t >= 6.2, id = tweede ? 'dubbel' : 'wand', tt = tweede ? t - 6.2 : t; stel(id);
      opbouw(id, tt, 0.3, 1.9, 3.7); A.led(e(seg(tt, 3.8, 4.5)));
      camera(tweede ? mix(0.5, -0.3, e(seg(tt, 0, 8.5))) : mix(-0.62, 0.05, e(seg(tt, 0, 6.4))), tweede ? 0.08 : 0.16, mix(1.12, 1.0, e(seg(tt, 0, 6.3))));
      schrijf(label, label.firstChild, t, [[0.9, 5.8, 'Vrijstaande douchewand'], [7.0, 11.9, 'Dubbele douche']]);
      schrijf(regel, regel, t, [[0.6, 5.8, 'Elke badkamer op maat'], [9.4, 11.9, 'Van eerste lijn tot laatste tegel']]);
      zwart.style.opacity = Math.max(1 - e(seg(t, 0, 0.4)), cl(1 - Math.abs(t - 6.2) / 0.28));
    },
  };
  function toestand(t) {
    zwart.style.opacity = 1 - e(seg(t, 0, 0.4));
    (REELS[reel] || REELS[1])(t);
    eind.style.opacity = e(seg(t, 12.4, 13.1));
  }
  // texturen vooraf maken, zodat geen enkel beeld hoeft te wachten
  ['onyx', 'calacatta', 'nero', 'creme', 'zand', 'grijs', 'stuc', 'noten'].forEach((n) => B.tex(n));
  B.film = { fps: FPS, duration: END, frames: END * FPS, isReady: false, frame(i) { toestand(i / FPS); A.render(); } };
  B.film.frame(0); B.film.isReady = true;
  if (B.P.get('rec') !== '1') { const s = performance.now(); (function lus() { let t = ((performance.now() - s) / 1000) % (END + 1); if (B.P.get('t')) t = +B.P.get('t'); B.film.frame(Math.min(B.film.frames - 1, Math.round(t * FPS))); requestAnimationFrame(lus); })(); }
})();
