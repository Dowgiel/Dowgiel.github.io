/* Kurs pokazowy PFIM 2: „Gra czy quiz?” — logika ekranów, gier i testu */
(function () {
  'use strict';
  var KLUCZ = 'pfim-k2';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ruchOk = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LITERY = 'ABCDEF';

  /* ——— stan ——— */
  var stan = { e: 0, max: 0, odp: {}, regal: [], rozp: {}, sk: { gdzie: {}, bledy: 0 }, dom: { kol: null, proby: 0, ok: false },
    mem: { ruchy: 0, pary: [] }, petla: null, dodatki: [], drzwi: {}, prac: {}, test: { wynik: null, zal: false, naj: 0, data: '' }, imie: '' };
  try { var z = JSON.parse(localStorage.getItem(KLUCZ)); if (z && typeof z === 'object') { for (var k in z) stan[k] = z[k]; } } catch (e) {}
  function zapisz() { try { localStorage.setItem(KLUCZ, JSON.stringify(stan)); } catch (e) {} }

  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function dane(id) { var t = $('#' + id); return t ? Array.prototype.slice.call(t.content.children) : []; }
  function fbBox(ok, tekst, werdykt) {
    var fb = el('div', 'fb ' + (ok === true ? 'ok' : ok === false ? 'zle' : ''));
    fb.setAttribute('role', 'status');
    if (werdykt !== '') fb.appendChild(el('span', 'werdykt', werdykt || (ok ? 'Dobrze.' : 'Nie tym razem.')));
    fb.appendChild(el('p', null, tekst));
    return fb;
  }
  function odmiana(n, a, b, c) { var j = n % 10, d = n % 100; return n === 1 ? a : (j >= 2 && j <= 4 && (d < 12 || d > 14)) ? b : c; }

  /* ═════════ nawigacja ═════════ */
  var ekrany = $$('section.ekran');
  var N = ekrany.length;
  var mapa = $('#mapa'), licznik = $('#licznik'), wstecz = $('#wstecz'), dalej = $('#dalej'), podp = $('#podp-dalej');
  var mapaBtn = ekrany.map(function (s, i) {
    var li = el('li'), b = el('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Ekran ' + (i + 1) + ': ' + s.dataset.tytul);
    b.title = (i + 1) + '. ' + s.dataset.tytul;
    b.addEventListener('click', function () { pokaz(i, true); });
    li.appendChild(b); mapa.appendChild(li);
    return b;
  });

  function pokaz(i, fokus) {
    i = Math.max(0, Math.min(N - 1, i));
    stan.e = i; if (i > stan.max) stan.max = i; zapisz();
    ekrany.forEach(function (s, j) { s.hidden = j !== i; });
    mapaBtn.forEach(function (b, j) {
      if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      if (j <= stan.max) b.setAttribute('data-stan', 'odwiedzony'); else b.removeAttribute('data-stan');
      b.disabled = j > stan.max;
    });
    licznik.textContent = 'Ekran ' + (i + 1) + ' z ' + N;
    wstecz.disabled = i === 0;
    podp.textContent = i < N - 1 ? 'Dalej: ' + ekrany[i + 1].dataset.tytul : 'Ostatni ekran';
    if (history.replaceState) history.replaceState(null, '', '#' + ekrany[i].id);
    if (fokus) {
      window.scrollTo(0, 0);
      var h = $('h1[tabindex],h2[tabindex]', ekrany[i]);
      if (h) h.focus({ preventScroll: true });
    }
    if (ekrany[i].id === 'e12') dyplomStan();
  }
  wstecz.addEventListener('click', function () { pokaz(stan.e - 1, true); });
  dalej.addEventListener('click', function () { if (stan.e < N - 1) pokaz(stan.e + 1, true); else otworzKoniec(); });
  $$('[data-dalej]').forEach(function (b) { b.addEventListener('click', function () { pokaz(stan.e + 1, true); }); });
  window.addEventListener('hashchange', function () {
    var m = /^#e(\d+)$/.exec(location.hash);
    if (m) { var i = +m[1] - 1; if (i !== stan.e && i <= stan.max + 1) pokaz(i, true); }
  });

  /* ——— nakładka końcowa ——— */
  var koniec = $('#koniec');
  function otworzKoniec() { koniec.hidden = false; $('#koniec-h').focus(); }
  function zamknijKoniec() { koniec.hidden = true; dalej.focus(); }
  $('#koniec-zamknij').addEventListener('click', zamknijKoniec);
  $('#koniec-od-nowa').addEventListener('click', function () {
    try { localStorage.removeItem(KLUCZ); } catch (e) {}
    if (history.replaceState) history.replaceState(null, '', location.pathname);
    location.reload();
  });
  koniec.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { zamknijKoniec(); return; }
    if (ev.key !== 'Tab') return;
    var f = $$('button', koniec), pierwszy = f[0], ostatni = f[f.length - 1];
    if (ev.shiftKey && (document.activeElement === pierwszy || document.activeElement === $('#koniec-h'))) { ev.preventDefault(); ostatni.focus(); }
    else if (!ev.shiftKey && document.activeElement === ostatni) { ev.preventDefault(); pierwszy.focus(); }
  });

  /* ——— ilustracje: obraz albo zastępczy druk ——— */
  $$('figure.ilu img').forEach(function (img) {
    var fig = img.parentNode;
    function ok() { fig.classList.add('ma-obraz'); }
    function brak() { img.remove(); }
    if (img.complete) { if (img.naturalWidth > 0) ok(); else brak(); }
    else { img.addEventListener('load', ok); img.addEventListener('error', brak); }
  });

  /* ═════════ budowa ekranów z danych (przed podpięciem wyborów) ═════════ */

  /* e10: pracownia — budujemy wybory aktywności, żeby obsłużył je wspólny mechanizm */
  var GRUPY = ['Zapamiętać', 'Rozpoznać', 'Zrozumieć, jak działa', 'Zrobić', 'Rozstrzygnąć', 'Ustosunkować się'];
  var prac = $('#pracownia');
  dane('prac-dane').forEach(function (d, n) {
    var box = el('div', 'przypadek'); box.dataset.n = n;
    box.appendChild(el('p', 'krok-t', 'Fragment ' + (n + 1) + ' z 4'));
    box.appendChild(el('blockquote', null, d.dataset.tekst));
    var k1 = el('p', 'krok-t', 'Krok 1. Co uczestnik ma zrobić z tą treścią?'); k1.id = 'pg' + n + '-h';
    box.appendChild(k1);
    var chipy = el('div', 'chipy'); chipy.setAttribute('role', 'group'); chipy.setAttribute('aria-labelledby', k1.id);
    GRUPY.forEach(function (g, gi) {
      var b = el('button', null, g); b.type = 'button'; b.dataset.g = gi;
      b.addEventListener('click', function () { pracGrupa(n, gi, false); });
      chipy.appendChild(b);
    });
    box.appendChild(chipy);
    var k2 = el('div'); k2.hidden = true; k2.className = 'krok2';
    var k2h = el('p', 'krok-t', 'Krok 2. Które ćwiczenie wybierasz?'); k2h.id = 'pa' + n + '-h';
    k2.appendChild(k2h);
    var w = el('div', 'wybor'); w.dataset.q = 'a' + n; w.dataset.tryb = 'quiz';
    w.setAttribute('role', 'group'); w.setAttribute('aria-labelledby', k2h.id);
    $$(':scope > i', d).forEach(function (i) {
      var b = el('button', 'opcja', i.textContent); b.type = 'button';
      if (i.dataset.ok) b.dataset.ok = '1';
      b.dataset.fb = i.dataset.fb;
      w.appendChild(b);
    });
    k2.appendChild(w);
    box.appendChild(k2);
    box._d = d;
    prac.appendChild(box);
  });

  function pracGrupa(n, gi, odtw) {
    var box = $('.przypadek[data-n="' + n + '"]', prac), d = box._d, dobra = +d.dataset.g;
    var chipy = $$('.chipy button', box);
    if (chipy[0].disabled && !odtw) return;
    chipy.forEach(function (b) { b.disabled = true; });
    chipy[gi].classList.add(gi === dobra ? 'dobra' : 'zla');
    if (gi !== dobra) chipy[dobra].classList.add('dobra');
    $('.chipy', box).insertAdjacentElement('afterend', fbBox(gi === dobra, d.dataset.gfb, gi === dobra ? 'Dobrze.' : 'Tu chodzi o: ' + GRUPY[dobra].toLowerCase() + '.'));
    $('.krok2', box).hidden = false;
    if (!odtw) { stan.prac[n] = gi; zapisz(); }
    pracWynik();
  }
  function pracWynik() {
    var pkt = 0, n = 0;
    dane('prac-dane').forEach(function (d, i) {
      if (stan.prac[i] != null && stan.odp['a' + i] != null) {
        n++;
        if (+stan.prac[i] === +d.dataset.g) pkt++;
        var w = $('.wybor[data-q="a' + i + '"]'), b = $$('.opcja', w)[+stan.odp['a' + i]];
        if (b && b.dataset.ok === '1') pkt++;
      }
    });
    $('#prac-wynik').textContent = n === 4 ? 'Pracownia zamknięta: ' + pkt + ' z 8 trafnych decyzji.' + (pkt >= 7 ? ' Dobieranie masz w ręku.' : ' Wyjaśnienia przy każdym kroku pokazują, gdzie była pułapka.') : '';
  }

  /* ═════════ wybory: przewidywanie, quiz, test ═════════ */
  $$('.wybor .opcja').forEach(function (b) {
    var i = $$('.opcja', b.parentNode).indexOf(b);
    b.setAttribute('data-l', LITERY[i]);
  });
  var grupy = {};
  $$('.wybor[data-q]').forEach(function (g) {
    var q = g.dataset.q;
    grupy[q] = g;
    $$('.opcja', g).forEach(function (b, i) {
      if (!b.dataset.v) b.dataset.v = String(i);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { wybierz(q, b.dataset.v, false); });
    });
  });

  function wybierz(q, v, odtw) {
    var g = grupy[q]; if (!g) return;
    var tryb = g.dataset.tryb, opcje = $$('.opcja', g);
    var b = opcje.filter(function (o) { return o.dataset.v === v; })[0]; if (!b) return;
    if (g.dataset.zablokowane) return;
    opcje.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
    stan.odp[q] = v; if (!odtw) zapisz();
    if (tryb === 'test') { testStan(); return; }
    g.dataset.zablokowane = '1';
    opcje.forEach(function (o) { if (o !== b) o.disabled = true; });
    var dobra = b.dataset.ok === '1';
    b.classList.add(dobra ? 'dobra' : 'zla');
    if (!dobra) opcje.forEach(function (o) { if (o.dataset.ok === '1') o.classList.add('dobra'); });
    g.insertAdjacentElement('afterend', fbBox(dobra, b.dataset.fb || ''));
    if (tryb === 'przewid' && g.dataset.po) {
      var po = $('#' + g.dataset.po); po.hidden = false;
      $$('[data-licz]', po).forEach(function (n) { licz(n, odtw); });
    }
    if (/^a\d$/.test(q)) pracWynik();
  }

  function licz(n, odtw) {
    var cel = +n.dataset.licz;
    if (odtw || !ruchOk) { n.textContent = cel + '%'; return; }
    var t0 = null;
    function krok(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / 1300), e = 1 - Math.pow(1 - p, 3);
      n.textContent = Math.round(cel * e) + '%';
      if (p < 1) requestAnimationFrame(krok);
    }
    setTimeout(function () { requestAnimationFrame(krok); }, 250);
  }

  /* ═════════ e3: regał sześciu grup ═════════ */
  var regal = $('#regal'), regalPanel = $('#regal-panel'), grupyDane = dane('grupy-dane');
  var regalBtn = grupyDane.map(function (d, i) {
    var b = el('button'); b.type = 'button'; b.id = 'rg' + i;
    b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'regal-panel');
    b.appendChild(el('span', 'c', String(i + 1)));
    b.appendChild(el('span', 't', d.dataset.t));
    b.addEventListener('click', function () { regalOtworz(i); });
    regal.appendChild(b);
    if (stan.regal.indexOf(i) > -1) b.classList.add('byl');
    return b;
  });
  function regalOtworz(i) {
    var bylOtwarty = regalBtn[i].getAttribute('aria-expanded') === 'true';
    regalBtn.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    regalPanel.textContent = '';
    if (bylOtwarty) return;
    var d = grupyDane[i];
    regalBtn[i].setAttribute('aria-expanded', 'true');
    regalBtn[i].classList.add('byl');
    if (stan.regal.indexOf(i) < 0) { stan.regal.push(i); zapisz(); }
    var p = el('div', 'panel');
    p.appendChild(el('h3', null, d.dataset.t));
    var dl = el('dl');
    [['Pytanie kontrolne', d.dataset.pyt, ''], ['Na przykład', d.dataset.prz, ''], ['Pierwszy wybór', d.dataset.tak, ''], ['Czego nie robić', d.dataset.nie, 'nie']].forEach(function (r) {
      dl.appendChild(el('dt', null, r[0])); dl.appendChild(el('dd', r[2], r[1]));
    });
    p.appendChild(dl);
    regalPanel.appendChild(p);
    regalStan();
  }
  function regalStan() {
    var n = stan.regal.length;
    $('#regal-stan').textContent = n === 6 ? 'Wszystkie sześć grup przejrzane.' : 'Przejrzane: ' + n + ' z 6.';
  }
  regalStan();

  /* ═════════ e4: ćwiczenie czy opakowanie ═════════ */
  var rozp = $('#rozp'), rozpDane = dane('rozp-dane');
  rozpDane.forEach(function (d, i) {
    var poz = el('div', 'sort-poz');
    var co = el('div', 'co');
    var cel = el('span', 'drob', 'Cel: ' + d.dataset.cel); cel.style.display = 'block'; cel.style.fontWeight = '500';
    co.appendChild(cel); co.appendChild(document.createTextNode(d.dataset.akt));
    co.id = 'rz' + i;
    var btns = el('div', 'sort-btns'); btns.setAttribute('role', 'group'); btns.setAttribute('aria-labelledby', co.id);
    [['cw', 'Ćwiczenie'], ['op', 'Opakowanie']].forEach(function (o) {
      var b = el('button', null, o[1]); b.type = 'button'; b.dataset.v = o[0];
      b.addEventListener('click', function () { ocenRozp(i, o[0], false); });
      btns.appendChild(b);
    });
    poz.appendChild(co); poz.appendChild(btns);
    rozp.appendChild(poz);
  });
  function ocenRozp(i, v, odtw) {
    var poz = rozp.children[i], d = rozpDane[i], btns = $$('.sort-btns button', poz);
    if (btns[0].disabled) return;
    var ok = v === d.dataset.ok;
    btns.forEach(function (b) { b.disabled = true; if (b.dataset.v === v) b.classList.add(ok ? 'dobra' : 'zla'); else if (!ok) b.classList.add('dobra'); });
    poz.appendChild(fbBox(ok, d.dataset.fb, ok ? 'Dobrze.' : (d.dataset.ok === 'cw' ? 'To jednak ćwiczenie.' : 'To jednak opakowanie.')));
    if (!odtw) { stan.rozp[i] = v; zapisz(); }
    var n = Object.keys(stan.rozp).length;
    if (n === rozpDane.length) {
      var dobre = rozpDane.filter(function (dd, j) { return stan.rozp[j] === dd.dataset.ok; }).length;
      $('#rozp-wynik').textContent = 'Rozpoznane trafnie: ' + dobre + ' z ' + rozpDane.length + '. ' + (dobre >= 7 ? 'Masz oko do opakowań.' : 'Opakowanie często wygląda jak ćwiczenie. Pomaga pytanie: co uczestnik tu robi raz za razem?');
    }
  }

  /* ═════════ e5: skrzynki ═════════ */
  var taca = $('#taca'), skFb = $('#sk-fb'), skDane = dane('sk-dane'), wybrana = null, NAZWY_SK = {};
  $$('.skrzynka').forEach(function (s) { NAZWY_SK[s.dataset.k] = $('.skrzynka-btn', s).firstChild.textContent; });
  var kartki = skDane.map(function (d, i) {
    var li = el('li'), b = el('button', 'kartka', d.dataset.t);
    b.type = 'button'; b.dataset.i = i; b.setAttribute('aria-pressed', 'false');
    li.appendChild(b); taca.appendChild(li);
    b.addEventListener('click', function (ev) {
      if (b._poCiagu) { b._poCiagu = false; return; }
      zaznacz(wybrana === i ? null : i);
    });
    przeciaganie(b, i);
    return b;
  });
  function zaznacz(i) {
    wybrana = i;
    kartki.forEach(function (k, j) { k.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
    skFb.textContent = '';
    if (i != null) { var p = el('p', 'drob', 'Wybrana kartka: „' + skDane[i].dataset.t + '”. Teraz naciśnij skrzynkę.'); skFb.appendChild(p); }
  }
  $$('.skrzynka').forEach(function (s) {
    $('.skrzynka-btn', s).addEventListener('click', function () {
      if (wybrana == null) { skFb.textContent = ''; skFb.appendChild(el('p', 'drob', 'Najpierw wybierz kartkę, potem skrzynkę.')); return; }
      wrzuc(wybrana, s.dataset.k, true);
    });
  });
  function wrzuc(i, k, zKlawiatury, odtw) {
    var d = skDane[i], kartka = kartki[i];
    skFb.textContent = '';
    if (d.dataset.k !== k) {
      stan.sk.bledy++; zapisz();
      kartka.classList.remove('wraca'); void kartka.offsetWidth; kartka.classList.add('wraca');
      skFb.appendChild(fbBox(false, d.dataset.pod, 'Nie do skrzynki „' + NAZWY_SK[k] + '”.'));
      return;
    }
    var ul = $('.skrzynka[data-k="' + k + '"] ul');
    ul.appendChild(el('li', null, d.dataset.t));
    var li = kartka.parentNode, nast = null;
    if (zKlawiatury) {
      var poz = kartki.filter(function (kk) { return kk.parentNode && kk.parentNode.parentNode && kk !== kartka; });
      nast = poz[0] || null;
    }
    li.remove();
    if (!odtw) { stan.sk.gdzie[i] = k; zapisz(); skFb.appendChild(fbBox(true, d.dataset.pod, 'Dobrze, „' + NAZWY_SK[k] + '”.')); }
    wybrana = null;
    if (nast) nast.focus();
    skKoniec(!odtw);
  }
  function skKoniec(swiezo) {
    if (Object.keys(stan.sk.gdzie).length < skDane.length) return;
    var b = stan.sk.bledy;
    $('#sk-wynik').textContent = 'Wszystkie kartki na miejscu. ' + (b ? 'Pomyłki: ' + b + '. ' : 'Bez żadnej pomyłki. ') +
      'Zauważ: zdrowie trafiło do dwóch skrzynek. Dawka leku do „zrobić”, objawy niskiego cukru do „rozpoznać”. Zdecydowała czynność, a nie temat.';
  }
  function przeciaganie(b, i) {
    var start = null, klon = null, nad = null;
    b.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      start = { x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 };
      var r = b.getBoundingClientRect(); start.dx = ev.clientX - r.left; start.dy = ev.clientY - r.top; start.w = r.width;
      try { b.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    b.addEventListener('pointermove', function (ev) {
      if (!start) return;
      if (!klon) {
        if (Math.abs(ev.clientX - start.x) + Math.abs(ev.clientY - start.y) < 8) return;
        klon = b.cloneNode(true); klon.classList.add('leci'); klon.removeAttribute('id'); klon.setAttribute('aria-hidden', 'true');
        klon.style.width = start.w + 'px';
        document.body.appendChild(klon); b.classList.add('duch'); zaznacz(null);
      }
      klon.style.left = (ev.clientX - start.dx) + 'px'; klon.style.top = (ev.clientY - start.dy) + 'px';
      var pod = document.elementFromPoint(ev.clientX, ev.clientY), s = pod && pod.closest ? pod.closest('.skrzynka') : null;
      if (s !== nad) { if (nad) nad.classList.remove('nad'); nad = s; if (nad) nad.classList.add('nad'); }
    });
    function koniecCiagu() {
      if (klon) {
        klon.remove(); klon = null; b.classList.remove('duch'); b._poCiagu = true;
        setTimeout(function () { b._poCiagu = false; }, 50);
        if (nad) { nad.classList.remove('nad'); var k = nad.dataset.k; nad = null; wrzuc(i, k, false); }
      }
      start = null;
    }
    b.addEventListener('pointerup', koniecCiagu);
    b.addEventListener('pointercancel', function () { if (nad) nad.classList.remove('nad'); nad = null; if (klon) { klon.remove(); klon = null; b.classList.remove('duch'); } start = null; });
  }

  /* ═════════ e6: domino ═════════ */
  var domino = $('#domino'), domDane = dane('dom-dane').map(function (n) { return n.textContent; });
  if (!stan.dom.kol || stan.dom.kol.length !== domDane.length) stan.dom.kol = [3, 0, 5, 1, 4, 2];
  var STRZ = { g: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    d: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' };
  var domStatus = el('p', 'sr'); domStatus.setAttribute('aria-live', 'polite'); domino.insertAdjacentElement('afterend', domStatus);
  function rysujDomino(fokus) {
    domino.textContent = '';
    stan.dom.kol.forEach(function (krok, poz) {
      var li = el('li', 'kostka'); li.dataset.k = krok; li.style.setProperty('--i', poz);
      var tx = el('span', 'tx', domDane[krok]);
      var str = el('span', 'str');
      ['g', 'd'].forEach(function (kier) {
        var b = el('button'); b.type = 'button'; b.innerHTML = STRZ[kier]; b.dataset.kier = kier;
        b.setAttribute('aria-label', (kier === 'g' ? 'Przesuń wyżej: ' : 'Przesuń niżej: ') + domDane[krok]);
        b.disabled = stan.dom.ok || (kier === 'g' ? poz === 0 : poz === stan.dom.kol.length - 1);
        b.addEventListener('click', function () { przesun(poz, kier === 'g' ? -1 : 1, kier); });
        str.appendChild(b);
      });
      li.appendChild(tx); li.appendChild(str);
      domino.appendChild(li);
      if (!stan.dom.ok) chwytDomino(li, tx);
    });
    if (fokus) {
      var li2 = domino.children[fokus.poz], b2 = li2 && $('button[data-kier="' + fokus.kier + '"]', li2);
      if (b2 && b2.disabled) b2 = $('button:not(:disabled)', li2);
      if (b2) b2.focus();
    }
    if (stan.dom.ok) { $$('.kostka', domino).forEach(function (k) { k.classList.add('ok'); }); $('#dom-sprawdz').disabled = true; }
  }
  function przesun(poz, o, kier) {
    var nowa = poz + o, kol = stan.dom.kol;
    if (nowa < 0 || nowa >= kol.length) return;
    var t = kol[poz]; kol[poz] = kol[nowa]; kol[nowa] = t; zapisz();
    $('#dom-fb').textContent = '';
    rysujDomino({ poz: nowa, kier: kier });
    domStatus.textContent = 'Kostka „' + domDane[t] + '” jest teraz na pozycji ' + (nowa + 1) + '.';
  }
  function chwytDomino(li, uchwyt) {
    var aktywny = false;
    uchwyt.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      aktywny = true; li.classList.add('chwyt');
      try { uchwyt.setPointerCapture(ev.pointerId); } catch (e) {}
      ev.preventDefault();
    });
    uchwyt.addEventListener('pointermove', function (ev) {
      if (!aktywny) return;
      var prev = li.previousElementSibling, next = li.nextElementSibling;
      if (prev) { var rp = prev.getBoundingClientRect(); if (ev.clientY < rp.top + rp.height / 2) { domino.insertBefore(prev, li.nextSibling); return; } }
      if (next) { var rn = next.getBoundingClientRect(); if (ev.clientY > rn.top + rn.height / 2) { domino.insertBefore(next, li); } }
    });
    function pusc() {
      if (!aktywny) return;
      aktywny = false; li.classList.remove('chwyt');
      var nowa = $$('.kostka', domino).map(function (k) { return +k.dataset.k; });
      var zmiana = nowa.join() !== stan.dom.kol.join();
      stan.dom.kol = nowa; zapisz();
      if (zmiana) { $('#dom-fb').textContent = ''; rysujDomino(); domStatus.textContent = 'Kostka „' + domDane[+li.dataset.k] + '” przeniesiona.'; }
    }
    uchwyt.addEventListener('pointerup', pusc);
    uchwyt.addEventListener('pointercancel', pusc);
  }
  $('#dom-sprawdz').addEventListener('click', function () { sprawdzDomino(false); });
  function sprawdzDomino(odtw) {
    if (!odtw) stan.dom.proby++;
    var kostki = $$('.kostka', domino), dobre = 0;
    kostki.forEach(function (k, poz) { var ok = +k.dataset.k === poz; if (ok) dobre++; k.classList.toggle('ok', ok); k.classList.toggle('zle', !ok); });
    var fb = $('#dom-fb'); fb.textContent = '';
    if (dobre === kostki.length) {
      stan.dom.ok = true;
      domino.classList.add('gotowe');
      rysujDomino();
      fb.appendChild(fbBox(true, 'Kolejność się zgadza. Liczba sprawdzeń: ' + stan.dom.proby + '.', 'Domino stoi.'));
      fb.appendChild(fbBox(null, 'Jest jednak haczyk. Znasz kolejność kroków, ale żaden z nich nie został jeszcze wykonany. Samo „ułóż kroki” uczy kolejności nazw, a nie procedury. Procedurę wykonasz w pracowni pod koniec kursu.', 'Haczyk'));
    } else {
      fb.appendChild(fbBox(false, 'Na swoim miejscu: ' + dobre + ' z ' + kostki.length + '. Przesuń kostki oznaczone na czerwono. Podpowiedź: najpierw trzeba wiedzieć, co uczestnik ma robić, dopiero potem czym to ćwiczyć.', 'Jeszcze nie.'));
    }
    zapisz();
  }

  /* ═════════ e7: memory ═════════ */
  var memDane = dane('mem-dane'), memBox = $('#memory'), PERM = [7, 2, 10, 5, 0, 9, 3, 11, 6, 1, 8, 4];
  var memKarty = [], odkryte = [], blokada = false;
  PERM.forEach(function (idx, poz) {
    var d = memDane[idx], b = el('button', 'karta'); b.type = 'button';
    b.dataset.p = d.dataset.p; b.dataset.r = d.dataset.r; b._t = d.textContent;
    var w = el('span', 'w'), f = el('span', 'f'), tyl = el('span', 'b');
    f.setAttribute('aria-hidden', 'true');
    tyl.appendChild(el('small', null, d.dataset.r)); tyl.appendChild(document.createTextNode(d.textContent));
    w.appendChild(f); w.appendChild(tyl); b.appendChild(w);
    b._poz = poz;
    etykietaKarty(b);
    b.addEventListener('click', function () { odwroc(b); });
    memBox.appendChild(b); memKarty.push(b);
  });
  function etykietaKarty(b) {
    var widac = b.classList.contains('odkryta') || b.classList.contains('para');
    b.setAttribute('aria-label', 'Karta ' + (b._poz + 1) + (widac ? ', ' + b.dataset.r + ': ' + b._t + (b.classList.contains('para') ? ', para znaleziona' : '') : ', zakryta'));
    $('.b', b).setAttribute('aria-hidden', 'true');
  }
  function odwroc(b) {
    if (blokada || b.classList.contains('para') || b.classList.contains('odkryta')) return;
    b.classList.add('odkryta'); etykietaKarty(b); odkryte.push(b);
    $('#mem-status').textContent = b.dataset.r + ': ' + b._t;
    if (odkryte.length < 2) return;
    stan.mem.ruchy++;
    var a = odkryte[0], c = odkryte[1];
    if (a.dataset.p === c.dataset.p) {
      [a, c].forEach(function (k) { k.classList.remove('odkryta'); k.classList.add('para'); etykietaKarty(k); });
      stan.mem.pary.push(a.dataset.p); odkryte = [];
      $('#mem-status').textContent = 'Para: ' + a._t + ' i ' + c._t + '.';
      memLicz(); zapisz();
      if (stan.mem.pary.length === 6) memKoniec(true);
    } else {
      blokada = true; memLicz(); zapisz();
      $('#mem-status').textContent = 'To nie para: ' + a._t + ' i ' + c._t + '.';
      setTimeout(function () {
        [a, c].forEach(function (k) { k.classList.remove('odkryta'); etykietaKarty(k); });
        odkryte = []; blokada = false;
      }, ruchOk ? 1150 : 700);
    }
  }
  function memLicz() {
    $('#mem-ruchy').textContent = 'Ruchy: ' + stan.mem.ruchy;
    $('#mem-pary').textContent = 'Pary: ' + stan.mem.pary.length + ' z 6';
  }
  function memKoniec(swiezo) {
    var po = $('#mem-po'); po.hidden = false;
    $('#m1-h').textContent = 'Wszystkie pary znalezione w ' + stan.mem.ruchy + ' ' + odmiana(stan.mem.ruchy, 'ruchu', 'ruchach', 'ruchach') + '. Czy teraz umiesz dobrać ćwiczenie do treści?';
    if (swiezo) setTimeout(function () { $('#m1-h').focus(); }, ruchOk ? 600 : 0);
  }
  memKarty.forEach(function (b) { if (stan.mem.pary.indexOf(b.dataset.p) > -1) { b.classList.add('para'); etykietaKarty(b); } });
  memLicz();
  if (stan.mem.pary.length === 6) memKoniec(false);

  /* ═════════ e8: konstruktor gry ═════════ */
  var PETLA = {
    a: { v: 15, z: 'minus', t: 'Pętla to łapanie kopert. Pytanie jest doklejone i pyta o definicję, a nie o rozpoznanie maila.' },
    b: { v: 65, z: 'plus', t: 'Pętla to decyzja przy prawdziwym mailu, czyli ta sama czynność, co potem w skrzynce.' },
    c: { v: 25, z: 'minus', t: 'Koło losuje pytania, ale to nadal quiz o definicje. Samo kręcenie niczego nie uczy.' },
    d: { v: 5, z: 'minus', t: 'Logo i nazwa firmy to nie phishing. Ta pętla nie ma związku z treścią.' }
  };
  var DOD = {
    wyj: { b: 20, inne: 5, z: 'plus', t: 'Wyjaśnienie, dlaczego mail jest podejrzany, uczy więcej niż samo „dobrze” albo „źle”.' },
    pow: { b: 10, inne: 5, z: 'plus', t: 'Powtórka po przerwie, na nowych mailach, utrwala rozpoznawanie.' },
    zeg: { b: -25, inne: -5, z: 'minus', t: 'Przy podejrzanym mailu warto się zatrzymać. Zegar uczy odwrotnie: klikać szybko i zgadywać.' },
    zyc: { b: -10, inne: -5, z: 'minus', t: 'Po trzech błędach gra się kończy. Najmniej ćwiczy ten, kto potrzebuje tego najbardziej.' },
    ran: { b: -10, inne: -5, z: 'minus', t: 'Rankingi i rywalizacja częściej szkodzą, niż pomagają, zwłaszcza osobom na dole tabeli.' },
    kon: { b: 0, inne: 0, z: 'zero', t: 'Konfetti nie szkodzi i nie pomaga. Ładne, ale na naukę nie wpływa.' }
  };
  var petlaBtn = $$('#petla .opcja');
  petlaBtn.forEach(function (b, i) {
    b.setAttribute('data-l', LITERY[i]); b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { stan.petla = b.dataset.v; zapisz(); miernik(); });
  });
  var przel = $$('#dodatki input');
  przel.forEach(function (inp) {
    inp.checked = stan.dodatki.indexOf(inp.value) > -1;
    inp.addEventListener('change', function () {
      stan.dodatki = przel.filter(function (x) { return x.checked; }).map(function (x) { return x.value; });
      zapisz(); miernik();
      if (inp.value === 'kon' && inp.checked) konfetti();
    });
  });
  function miernik() {
    var m = $('#miernik'), uw = $('#uwagi');
    petlaBtn.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === stan.petla ? 'true' : 'false'); });
    uw.textContent = '';
    if (!stan.petla) { $('#miernik-v').textContent = '–'; m.style.setProperty('--v', '0%'); return; }
    var p = PETLA[stan.petla], b = stan.petla === 'b', v = p.v;
    uw.appendChild(el('li', p.z, p.t));
    var plusy = 0;
    stan.dodatki.forEach(function (k) {
      var d = DOD[k]; v += b ? d.b : d.inne; if (d.z === 'plus') plusy++;
      uw.appendChild(el('li', d.z, d.t));
    });
    if (!b && plusy) { v = Math.min(v, 35); uw.appendChild(el('li', 'zero', 'Dodatki nie naprawią pętli, która nie niesie treści.')); }
    v = Math.max(0, Math.min(100, v));
    $('.miernik-skala i', m).style.setProperty('--v', v + '%');
    $('#miernik-v').textContent = v + '%';
    m.classList.toggle('slabo', v < 60);
    $('#miernik-w').textContent = v < 30 ? 'Opakowanie. Gra przykrywa treść.' : v < 60 ? 'Trochę nauki, dużo dekoracji.' : 'Pętla gry to treść. Ta gra uczy.';
  }
  function konfetti() {
    if (!ruchOk || !Element.prototype.animate) return;
    var m = $('#miernik'), r = m.getBoundingClientRect(), kol = ['#0f6e74', '#e0a526', '#2c5a4a', '#a87400'];
    for (var i = 0; i < 26; i++) {
      var s = el('span'); s.setAttribute('aria-hidden', 'true');
      var w = 6 + Math.random() * 8;
      s.style.cssText = 'position:fixed;z-index:60;pointer-events:none;width:' + w + 'px;height:' + w + 'px;border-radius:' + (i % 3 ? '50%' : '2px') +
        ';background:' + kol[i % 4] + ';left:' + (r.left + 34) + 'px;top:' + (r.top + 60) + 'px;mix-blend-mode:multiply';
      document.body.appendChild(s);
      var kat = Math.random() * Math.PI * 2, dl = 60 + Math.random() * 140;
      s.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 },
        { transform: 'translate(' + Math.cos(kat) * dl + 'px,' + (Math.sin(kat) * dl + 120) + 'px) rotate(' + (Math.random() * 540) + 'deg)', opacity: 0 }],
        { duration: 900 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }).onfinish = (function (x) { return function () { x.remove(); }; })(s);
    }
  }
  miernik();

  /* ═════════ e9: trzy drzwi ═════════ */
  var rundy = $('#rundy'), drzwiDane = dane('drzwi-dane');
  drzwiDane.forEach(function (d, r) {
    var box = el('div', 'runda');
    var cel = el('p', 'cel'); cel.id = 'dr' + r + '-h';
    cel.appendChild(el('span', null, 'Cel ' + (r + 1) + ' z 3')); cel.appendChild(document.createTextNode(d.dataset.cel));
    box.appendChild(cel);
    var dz = el('div', 'drzwi'); dz.setAttribute('role', 'group'); dz.setAttribute('aria-labelledby', cel.id);
    $$(':scope > i', d).forEach(function (i, n) {
      var b = el('button'); b.type = 'button';
      var fut = el('span', 'futryna'), skrz = el('span', 'skrzydlo'); fut.setAttribute('aria-hidden', 'true');
      skrz.appendChild(el('b', null, LITERY[n])); fut.appendChild(skrz);
      b.appendChild(fut);
      var t = el('span', 'pyt-t'); t.appendChild(el('span', 'sr', 'Drzwi ' + LITERY[n] + ': ')); t.appendChild(document.createTextNode(i.textContent));
      b.appendChild(t);
      b._ok = !!i.dataset.ok; b._fb = i.dataset.fb;
      b.addEventListener('click', function () { otworzDrzwi(r, n, false); });
      dz.appendChild(b);
    });
    box.appendChild(dz);
    rundy.appendChild(box);
  });
  function otworzDrzwi(r, n, odtw) {
    var box = rundy.children[r], dz = $$('.drzwi button', box);
    if (dz[0].disabled) return;
    var b = dz[n];
    dz.forEach(function (x) { x.disabled = true; });
    b.classList.add('otwarte', b._ok ? 'dobra' : 'zla');
    var fb = fbBox(b._ok, b._fb, b._ok ? 'Dobre drzwi.' : 'Za tymi drzwiami nie ma dobrego pytania.');
    if (!b._ok) {
      var dobre = dz.filter(function (x) { return x._ok; })[0];
      setTimeout(function () { dobre.classList.add('otwarte', 'dobra'); }, odtw || !ruchOk ? 0 : 700);
      fb.appendChild(el('p', null, 'Dobre pytanie: ' + $('.pyt-t', dobre).textContent.replace(/^Drzwi [A-C]: /, '') + ' ' + dobre._fb));
    }
    box.appendChild(fb);
    if (!odtw) { stan.drzwi[r] = n; zapisz(); }
  }

  /* ═════════ e11: test ═════════ */
  var TEST = ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8'], PROG = 6;
  function testStan() {
    var n = TEST.filter(function (q) { return stan.odp[q] != null; }).length;
    $('#test-stan').textContent = 'Odpowiedzi: ' + n + ' z 8.';
    $('#test-koniec').disabled = n < 8 || stan.test.wynik != null;
  }
  $('#test').addEventListener('submit', function (ev) { ev.preventDefault(); oceniajTest(false); });
  function oceniajTest(odtw) {
    var pkt = 0;
    TEST.forEach(function (q) {
      var g = grupy[q], opcje = $$('.opcja', g), b = opcje[+stan.odp[q]];
      g.dataset.zablokowane = '1';
      opcje.forEach(function (o) { o.disabled = true; });
      var ok = b.dataset.ok === '1'; if (ok) pkt++;
      b.classList.add(ok ? 'dobra' : 'zla');
      if (!ok) opcje.forEach(function (o) { if (o.dataset.ok === '1') o.classList.add('dobra'); });
      var stare = g.nextElementSibling; if (stare && stare.classList.contains('fb')) stare.remove();
      g.insertAdjacentElement('afterend', fbBox(ok, b.dataset.fb));
    });
    stan.test.wynik = pkt;
    if (pkt >= PROG && !stan.test.zal) { stan.test.zal = true; stan.test.data = new Date().toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
    if (pkt > stan.test.naj) stan.test.naj = pkt;
    zapisz();
    $('#test-koniec').disabled = true;
    var w = $('#test-wynik'); w.hidden = false; w.textContent = '';
    w.appendChild(el('p', 'wynik-duzy', pkt + ' z 8'));
    if (pkt >= PROG) {
      w.appendChild(el('p', 'lead', pkt === 8 ? 'Komplet. Zaświadczenie czeka na ostatnim ekranie.' : 'Zaliczone. Zaświadczenie czeka na ostatnim ekranie. Wyjaśnienia przy pytaniach pokazują, co umknęło.'));
      var b1 = el('button', 'btn', 'Odbierz zaświadczenie'); b1.type = 'button';
      b1.addEventListener('click', function () { pokaz(11, true); });
      w.appendChild(b1);
    } else {
      var brak = PROG - pkt;
      w.appendChild(el('p', 'lead', 'Do zaświadczenia brakuje ' + brak + ' ' + odmiana(brak, 'dobrej odpowiedzi', 'dobrych odpowiedzi', 'dobrych odpowiedzi') + '. Przeczytaj wyjaśnienia przy pytaniach i spróbuj jeszcze raz.'));
    }
    var b2 = el('button', 'btn jasny', 'Rozwiąż test od nowa'); b2.type = 'button'; b2.style.marginLeft = '.4rem';
    b2.addEventListener('click', resetTestu);
    w.appendChild(b2);
    if (!odtw) w.focus();
  }
  function resetTestu() {
    TEST.forEach(function (q) {
      var g = grupy[q]; delete g.dataset.zablokowane; delete stan.odp[q];
      $$('.opcja', g).forEach(function (o) { o.disabled = false; o.classList.remove('dobra', 'zla'); o.setAttribute('aria-pressed', 'false'); });
      var fb = g.nextElementSibling; if (fb && fb.classList.contains('fb')) fb.remove();
    });
    stan.test.wynik = null; zapisz();
    $('#test-wynik').hidden = true;
    testStan();
    window.scrollTo(0, 0);
    $('#t1-h').setAttribute('tabindex', '-1'); $('#t1-h').focus();
  }

  /* ═════════ e12: zaświadczenie ═════════ */
  var imie = $('#dypl-imie');
  function dyplomStan() {
    var zal = stan.test.zal;
    $('#dypl-zablok').hidden = zal;
    ['#dypl-pole', '#dyplom', '#dypl-druk', '#dypl-uwaga'].forEach(function (s) { $(s).hidden = !zal; });
    if (!zal) return;
    imie.value = stan.imie || '';
    $('#dypl-kto').textContent = stan.imie || ' ';
    $('#dypl-wynik').textContent = stan.test.naj + ' z 8';
    $('#dypl-data').textContent = stan.test.data || '–';
  }
  imie.addEventListener('input', function () {
    stan.imie = imie.value.trim(); zapisz();
    $('#dypl-kto').textContent = stan.imie || ' ';
  });
  $('#do-testu').addEventListener('click', function () { pokaz(10, true); });
  $('#drukuj').addEventListener('click', function () {
    if (!stan.imie) { imie.focus(); imie.setAttribute('aria-describedby', 'dypl-uwaga'); }
    document.body.classList.add('drukuj');
    window.print();
  });
  window.addEventListener('afterprint', function () { document.body.classList.remove('drukuj'); });

  /* ═════════ odtworzenie stanu ═════════ */
  Object.keys(stan.odp).forEach(function (q) { if (TEST.indexOf(q) < 0 && !/^a\d$/.test(q)) wybierz(q, stan.odp[q], true); });
  Object.keys(stan.prac).forEach(function (n) { pracGrupa(+n, +stan.prac[n], true); });
  Object.keys(stan.odp).forEach(function (q) { if (/^a\d$/.test(q)) wybierz(q, stan.odp[q], true); });
  Object.keys(stan.rozp).forEach(function (i) { ocenRozp(+i, stan.rozp[i], true); });
  Object.keys(stan.sk.gdzie).forEach(function (i) { wrzuc(+i, stan.sk.gdzie[i], false, true); });
  skKoniec(false);
  Object.keys(stan.drzwi).forEach(function (r) { otworzDrzwi(+r, +stan.drzwi[r], true); });
  rysujDomino();
  if (stan.dom.ok) sprawdzDomino(true);
  TEST.forEach(function (q) { if (stan.odp[q] != null) wybierz(q, stan.odp[q], true); });
  if (stan.test.wynik != null && TEST.every(function (q) { return stan.odp[q] != null; })) oceniajTest(true); else testStan();
  dyplomStan();

  var m0 = /^#e(\d+)$/.exec(location.hash), start = stan.e;
  if (m0) { var h0 = +m0[1] - 1; if (h0 <= stan.max) start = h0; }
  pokaz(start, false);
})();
