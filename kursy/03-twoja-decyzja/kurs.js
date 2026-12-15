/* Kurs pokazowy PFIM 3: „Twoja decyzja” — logika ekranów, scenariusza, filmów, powtórek i testu */
(function () {
  'use strict';
  var KLUCZ = 'pfim-k3';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ruchOk = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LITERY = 'ABCDEF';
  var SVGNS = 'http://www.w3.org/2000/svg';

  /* ——— stan ——— */
  var stan = { e: 0, max: 0, odp: {}, anat: [], scen: { wyb: [], krok: 0, proby: [] }, rozg: {}, kino: {}, lat: null,
    mont: { wyb: {}, spr: false }, rower: { etap: 1, op: [], opOk: false, bledyOp: 0, sk: {}, skSpr: false },
    test: { wynik: null, zal: false, naj: 0, data: '' }, imie: '', ostatnio: 0 };
  try { var z = JSON.parse(localStorage.getItem(KLUCZ)); if (z && typeof z === 'object') { for (var k in z) stan[k] = z[k]; } } catch (e) {}
  function zapisz() { try { localStorage.setItem(KLUCZ, JSON.stringify(stan)); } catch (e) {} }

  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function btn(cls, txt) { var b = el('button', cls, txt); b.type = 'button'; return b; }
  function dane(id) { var t = $('#' + id); return t ? Array.prototype.slice.call(t.content.children) : []; }
  function fbBox(ok, tekst, werdykt) {
    var fb = el('div', 'fb ' + (ok === true ? 'ok' : ok === false ? 'zle' : ''));
    fb.setAttribute('role', 'status');
    if (werdykt !== '') fb.appendChild(el('span', 'werdykt', werdykt || (ok ? 'Dobrze.' : 'Nie tym razem.')));
    fb.appendChild(el('p', null, tekst));
    return fb;
  }
  function odmiana(n, a, b, c) { var j = n % 10, d = n % 100; return n === 1 ? a : (j >= 2 && j <= 4 && (d < 12 || d > 14)) ? b : c; }
  function restart(n, cls) { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }

  /* ═════════ nawigacja ═════════ */
  var ekrany = $$('section.ekran');
  var N = ekrany.length;
  var mapa = $('#mapa'), licznik = $('#licznik'), wstecz = $('#wstecz'), dalej = $('#dalej'), podp = $('#podp-dalej');
  var kina = [];
  var mapaBtn = ekrany.map(function (s, i) {
    var li = el('li'), b = btn();
    b.setAttribute('aria-label', 'Ekran ' + (i + 1) + ': ' + s.dataset.tytul);
    b.title = (i + 1) + '. ' + s.dataset.tytul;
    b.addEventListener('click', function () { pokaz(i, true); });
    li.appendChild(b); mapa.appendChild(li);
    return b;
  });
  function idx(id) { return ekrany.map(function (s) { return s.id; }).indexOf(id); }

  function pokaz(i, fokus) {
    i = Math.max(0, Math.min(N - 1, i));
    stan.e = i; if (i > stan.max) stan.max = i; zapisz();
    kina.forEach(function (k) { k.pauza(); });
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
    if (ekrany[i].id === 'e13') dyplomStan();
    if (ekrany[i].id === 'e7') latRysuj();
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
  function podepnijObraz(img, fig) {
    function ok() { fig.classList.add('ma-obraz'); }
    function brak() { img.remove(); }
    if (img.complete) { if (img.naturalWidth > 0) ok(); else brak(); }
    else { img.addEventListener('load', ok); img.addEventListener('error', brak); }
  }
  $$('figure.ilu img').forEach(function (img) { podepnijObraz(img, img.parentNode); });

  /* ═════════ e3: anatomia scenariusza ═════════ */
  var swCzesci = ['.sw-syt', '.sw-dec', '.sw-sk', '.sw-om'].map(function (s) { return $(s); });
  var czesciBtn = $$('#anatomia .czesc');
  function anatOtworz(i, odtw) {
    czesciBtn.forEach(function (b, j) {
      var otw = j === i;
      b.setAttribute('aria-expanded', otw ? 'true' : 'false');
      $('#' + b.getAttribute('aria-controls')).hidden = !otw;
      swCzesci[j].classList.toggle('on', otw || stan.anat.indexOf(j) >= 0);
      if (stan.anat.indexOf(j) >= 0 || otw) b.classList.add('byl');
    });
    if (stan.anat.indexOf(i) < 0) { stan.anat.push(i); if (!odtw) zapisz(); }
    swCzesci[i].classList.add('on');
  }
  czesciBtn.forEach(function (b, i) { b.addEventListener('click', function () { anatOtworz(i, false); }); });

  /* ═════════ e4: scenariusz decyzyjny ═════════ */
  var DEC = dane('scen-dane').map(function (d) {
    return {
      pyt: d.dataset.pyt,
      aside: $('aside', d).textContent,
      op: $$('p', d).map(function (p) {
        return { txt: p.textContent, p: +(p.dataset.p || 0), t: +(p.dataset.t || 0), r: p.dataset.r ? +p.dataset.r : null, min: +p.dataset.min, sk: p.dataset.sk };
      })
    };
  });
  var LUDZIE = ['Ania', 'Bartek', 'Celina', 'Dawid', 'Ewa'], PROGI = [0.25, 0.4, 0.55, 0.7, 0.85];
  var zespol = $('#zespol'), panel = $('#scen-panel');
  var osoby = LUDZIE.map(function (imie, i) {
    var o = el('div', 'os');
    o.innerHTML = '<svg viewBox="0 0 100 110" aria-hidden="true"><circle class="aura" cx="58" cy="44" r="8" opacity=".75"/>' +
      '<circle class="ring-tlo" cx="50" cy="50" r="44"/><circle class="ring" cx="50" cy="50" r="44" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" transform="rotate(-90 50 50)"/>' +
      '<circle class="glowa" cx="50" cy="38" r="13"/><path class="tulow" d="M27 80c0-15 10-24 23-24s23 9 23 24z"/></svg>';
    o.appendChild(el('span', 'imie', imie));
    var los = el('span', 'los', ''); o.appendChild(los);
    zespol.appendChild(o);
    return { el: o, los: los, ring: $('.ring', o), aura: $('.aura', o), prog: PROGI[i] };
  });
  function scenMiary(wyb) {
    var p = 0, t = 0, min = 0, r = 0.55;
    wyb.forEach(function (v, k) {
      var o = DEC[k].op[v]; min += o.min;
      if (o.r != null) r = o.r; else { p += o.p; t += o.t; }
    });
    return { p: p, t: t, r: r, min: min, q: (p + t) * r, pam: Math.min(100, Math.round(p / 0.4 * r * 100)), tr: Math.min(100, Math.round(t / 0.6 * r * 100)) };
  }
  function scenWskazniki() {
    var m = scenMiary(stan.scen.wyb);
    $('#w-czas').textContent = m.min + ' min';
    $('#w-pam').style.width = m.pam + '%'; $('#w-pam-t').textContent = m.pam + ' na 100';
    $('#w-tr').style.width = m.tr + '%'; $('#w-tr-t').textContent = m.tr + ' na 100';
    osoby.forEach(function (o) {
      var f = Math.min(1, m.q / o.prog);
      o.ring.setAttribute('stroke-dashoffset', String(1 - f));
      o.aura.setAttribute('r', String(8 + 32 * Math.min(1, m.q)));
    });
    $$('#kroki li').forEach(function (li, j) {
      li.classList.toggle('byl', j < stan.scen.krok);
      li.classList.toggle('teraz', j === stan.scen.krok);
    });
    return m;
  }
  function scenRysuj(fokus) {
    var w = stan.scen.wyb, n = w.length, k = stan.scen.krok;
    panel.textContent = '';
    osoby.forEach(function (o) { o.el.classList.remove('tak', 'nie', 'dzwoni'); o.los.textContent = ''; });
    scenWskazniki();
    if (n > k) {
      var d = DEC[n - 1], o = d.op[w[n - 1]];
      panel.appendChild(el('h3', null, 'Decyzja ' + n + ' z 4. ' + d.pyt));
      panel.appendChild(el('p', 'twoj', 'Twój wybór: ' + o.txt));
      var s = el('div', 'skutek'); s.appendChild(el('span', 'co', 'Skutek')); s.appendChild(el('p', null, o.sk));
      panel.appendChild(s);
      var b = btn('btn', n < 4 ? 'Następna decyzja' : 'Miesiąc później');
      b.addEventListener('click', function () { stan.scen.krok = n; zapisz(); scenRysuj(true); });
      panel.appendChild(b);
      if (fokus) s.setAttribute('tabindex', '-1'), s.focus();
    } else if (n < 4) {
      var dd = DEC[n];
      var h = el('h3', null, 'Decyzja ' + (n + 1) + ' z 4. ' + dd.pyt); h.id = 'scen-h'; h.tabIndex = -1;
      panel.appendChild(h);
      var g = el('div', 'wybor'); g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', 'scen-h');
      dd.op.forEach(function (op, i) {
        var b2 = btn('opcja', op.txt); b2.setAttribute('data-l', LITERY[i]);
        b2.addEventListener('click', function () { stan.scen.wyb.push(i); zapisz(); scenRysuj(true); });
        g.appendChild(b2);
      });
      panel.appendChild(g);
      if (fokus) h.focus();
    } else {
      scenFinal(fokus);
    }
  }
  function scenFinal(fokus) {
    var m = scenWskazniki(), ile = 0;
    var swiezo = !stan.scen.pokazano;
    panel.appendChild(el('h3', null, 'Miesiąc później'));
    panel.appendChild(el('p', null, 'Do każdej z pięciu osób dzwoni ten sam rozmówca. Zna imię klienta i adres dostawy. Prosi o zmianę adresu e-mail na koncie, bo „stary przestał działać”.'));
    var wyn = el('div', 'final'); wyn.hidden = swiezo && ruchOk; panel.appendChild(wyn);
    osoby.forEach(function (o, i) {
      var tak = m.q >= o.prog; if (tak) ile++;
      function pokazLos() {
        o.el.classList.add(tak ? 'tak' : 'nie');
        o.los.innerHTML = tak ? 'prosi o kod z <span class="nw">SMS-a</span>' : 'zmienia adres <span class="nw">e-mail</span>';
      }
      if (swiezo && ruchOk) {
        setTimeout(function () { o.el.classList.add('dzwoni'); }, 500 + i * 700);
        setTimeout(pokazLos, 1100 + i * 700);
      } else pokazLos();
    });
    wyn.appendChild(el('p', 'wynik-duzy', ile + ' z 5'));
    wyn.appendChild(el('p', 'lead', odmiana(ile, 'osoba rozpoznała oszusta i nie oddała mu konta klienta.', 'osoby rozpoznały oszusta i nie oddały mu konta klienta.', 'osób rozpoznało oszusta i nie oddało mu konta klienta.')));
    if (swiezo) { stan.scen.proby.push(ile); stan.scen.pokazano = true; zapisz(); }
    if (stan.scen.proby.length > 1) {
      var por = el('div', 'porown'); por.appendChild(el('span', null, 'Twoje projekty:'));
      stan.scen.proby.forEach(function (x, j) { por.appendChild(el('span', j === stan.scen.proby.length - 1 ? 'teraz' : '', (j + 1) + '. wersja: ' + x + ' z 5')); });
      wyn.appendChild(por);
    }
    var om = el('div', 'omow');
    DEC.forEach(function (d, k) {
      var r = el('div'); r.appendChild(el('span', 'n', String(k + 1)));
      var t = el('div'); t.appendChild(el('p', 'twoj', d.op[stan.scen.wyb[k]].txt)); t.appendChild(el('p', null, d.aside));
      r.appendChild(t); om.appendChild(r);
    });
    var omH = el('h3', null, 'Omówienie'); wyn.appendChild(omH); wyn.appendChild(om);
    var b = btn('btn jasny', 'Zaprojektuj kurs jeszcze raz');
    b.addEventListener('click', function () { stan.scen.wyb = []; stan.scen.krok = 0; stan.scen.pokazano = false; zapisz(); scenRysuj(true); });
    wyn.appendChild(b);
    if (swiezo && ruchOk) setTimeout(function () { wyn.hidden = false; }, 1100 + 5 * 700);
    if (fokus) { var h = $('h3', panel); h.tabIndex = -1; h.focus(); }
  }

  /* ═════════ e5: prawdziwe czy pozorne ═════════ */
  var ROZG = dane('rozg-dane'), rozgBox = $('#rozg');
  ROZG.forEach(function (d, i) {
    var w = el('div', 'sort-poz');
    w.appendChild(el('p', 'co', d.textContent)); w.firstChild.style.margin = '0';
    var bs = el('div', 'sort-btns'); bs.setAttribute('role', 'group'); bs.setAttribute('aria-label', 'Fragment ' + (i + 1));
    [['p', 'Prawdziwe'], ['z', 'Pozorne']].forEach(function (x) {
      var b = btn(null, x[1]); b.dataset.v = x[0];
      b.addEventListener('click', function () { ocenRozg(i, x[0], false); });
      bs.appendChild(b);
    });
    w.appendChild(bs); rozgBox.appendChild(w);
  });
  function ocenRozg(i, v, odtw) {
    var w = rozgBox.children[i], d = ROZG[i], ok = d.dataset.ok === v;
    if (w.dataset.gotowe) return; w.dataset.gotowe = '1';
    $$('button', w).forEach(function (b) { b.disabled = true; if (b.dataset.v === v) b.classList.add(ok ? 'dobra' : 'zla'); else if (!ok) b.classList.add('dobra'); });
    w.appendChild(fbBox(ok, d.dataset.fb, ok ? 'Dobrze.' : (d.dataset.ok === 'p' ? 'To rozgałęzienie jest prawdziwe.' : 'To rozgałęzienie jest pozorne.')));
    stan.rozg[i] = v; if (!odtw) zapisz();
    var n = Object.keys(stan.rozg).length;
    if (n === ROZG.length) {
      var dobre = Object.keys(stan.rozg).filter(function (j) { return ROZG[j].dataset.ok === stan.rozg[j]; }).length;
      $('#rozg-wynik').textContent = 'Trafnie: ' + dobre + ' z ' + ROZG.length + '. ' + (dobre >= 7 ? 'Rozpoznajesz scenariusz, który tylko udaje decyzje.' : 'Sprawdzian prosty: czy dalszy ciąg zależy od wyboru?');
    }
  }

  /* ═════════ odtwarzacz filmów z pytaniami ═════════ */
  var WIZ = {
    sylaby: function () {
      var s = ['WID', 'ZOF', 'KEB', 'DAX', 'MUR', 'LIK', 'POV', 'RAS', 'TEG'], o = '<circle class="r m" cx="250" cy="110" r="95" opacity=".45"/><circle class="z m" cx="140" cy="165" r="70" opacity=".22"/>';
      s.forEach(function (x, i) { o += '<text class="stempel ' + (i % 2 ? 't-r' : 't-z') + '" x="' + (95 + (i % 3) * 105) + '" y="' + (80 + Math.floor(i / 3) * 70) + '" font-size="46" text-anchor="middle" style="animation-delay:' + (i * 0.4) + 's">' + x + '</text>'; });
      return o;
    },
    zegar: function () {
      var o = '<circle class="r m" cx="240" cy="110" r="70" opacity=".55"/><circle class="zs" cx="200" cy="130" r="105"/>';
      for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; o += '<line x1="' + (200 + 88 * Math.sin(a)) + '" y1="' + (130 - 88 * Math.cos(a)) + '" x2="' + (200 + 98 * Math.sin(a)) + '" y2="' + (130 - 98 * Math.cos(a)) + '" stroke="#14291f" stroke-width="4"/>'; }
      return o + '<line class="wskaz" x1="200" y1="130" x2="200" y2="52" stroke="#14291f" stroke-width="8" stroke-linecap="round"/><circle cx="200" cy="130" r="10" fill="#14291f"/>';
    },
    krzywa: function () {
      return '<path class="os-l" d="M50 25V222H375"/><text x="58" y="20" font-size="16">pamięć</text><text x="372" y="246" font-size="16" text-anchor="end">czas</text>' +
        '<circle class="r m" cx="80" cy="70" r="40" opacity=".25"/><path class="rs ryso" pathLength="1" d="M54 36C72 150 110 182 170 192S300 204 372 207"/>';
    },
    powtorzenie: function () {
      return '<path class="os-l" d="M50 25V222H375"/><path class="zs ryso" pathLength="1" d="M54 36C72 150 110 182 170 192S300 204 372 207"/>' +
        '<path class="rs ryso d2" pathLength="1" d="M54 40C76 140 112 176 170 188S300 200 372 202"/>' +
        '<text class="t-z" x="300" y="70" font-size="30">1885</text><text class="t-r" x="300" y="108" font-size="30">2015</text>';
    },
    schodki: function () {
      var o = '<path class="os-l" d="M50 25V222H375"/><path class="rs ryso" pathLength="1" d="M55 40C70 120 92 150 120 160L120 40C140 100 170 122 200 130L200 40C228 80 262 96 290 102L290 40C320 60 350 70 375 74"/>';
      [120, 200, 290].forEach(function (x, i) { o += '<circle class="z stempel" cx="' + x + '" cy="40" r="11" style="animation-delay:' + (1 + i * 0.8) + 's"/>'; });
      return o;
    },
    pytanie: function () {
      return '<line x1="70" y1="220" x2="330" y2="220" stroke="#14291f" stroke-width="3"/><rect class="z rosnie" x="105" y="150" width="75" height="70" rx="4" opacity=".85"/>' +
        '<rect class="r m rosnie" x="220" y="45" width="75" height="175" rx="4" style="animation-delay:.6s"/><text x="142" y="248" font-size="18" text-anchor="middle">czytanie</text><text x="257" y="248" font-size="18" text-anchor="middle">przypominanie</text>';
    },
    przerwa: function () {
      var o = '';
      [30, 125, 220, 315].forEach(function (x) { o += '<rect class="z" x="' + x + '" y="100" width="62" height="60" rx="6" opacity=".85"/>'; });
      [108, 203, 298].forEach(function (x, i) { o += '<g class="stempel" style="animation-delay:' + (0.6 + i * 0.7) + 's"><circle class="r" cx="' + x + '" cy="130" r="22"/><text x="' + x + '" y="141" font-size="30" text-anchor="middle">?</text></g>'; });
      return o;
    },
    koniec: function () {
      return '<circle class="z m stempel" cx="160" cy="125" r="85" opacity=".85"/><circle class="r m stempel" cx="245" cy="125" r="85" style="animation-delay:.4s"/>' +
        '<text class="stempel" x="200" y="140" font-size="40" text-anchor="middle" style="animation-delay:.9s;fill:#fffaf0">rozstrzygnij</text>';
    },
    osoba: function () {
      return '<circle class="r m" cx="255" cy="105" r="85" opacity=".55"/><g class="oddech"><path class="z" d="M108 262C110 192 150 168 200 168S290 192 292 262Z"/><circle class="z" cx="200" cy="110" r="46"/></g>';
    },
    ruch: function () {
      return '<path class="zs" stroke-dasharray="2 16" d="M70 205C140 120 250 230 330 130"/><circle class="r m plyw" cx="85" cy="190" r="30"/><text class="t-z" x="200" y="60" font-size="44" text-anchor="middle">ruch</text>';
    },
    tekst: function () {
      var o = '';
      for (var i = 0; i < 7; i++) o += '<rect class="z" x="70" y="' + (38 + i * 28) + '" width="' + (260 - (i % 3) * 45) + '" height="11" rx="5" opacity=".5"/>';
      return o + '<g class="lupa"><circle cx="110" cy="78" r="36" class="rs" style="stroke-width:8"/><line x1="136" y1="104" x2="166" y2="134" stroke="#ff3d8b" stroke-width="12" stroke-linecap="round"/></g>';
    },
    szesc: function () {
      return '<text class="t-r stempel" x="200" y="140" font-size="96" text-anchor="middle">6 min</text><rect class="z pas6" x="60" y="178" width="280" height="14" rx="7"/>';
    }
  };
  function czas(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  function Kino(root) {
    var klucz = root.dataset.klucz;
    var st = stan.kino[klucz] || (stan.kino[klucz] = { odp: {}, kon: false });
    var sceny = [], stopy = [], T = 0;
    dane(root.dataset.dane).forEach(function (d) {
      if (d.dataset.stop) {
        stopy.push({ t: T, id: d.dataset.stop, pyt: d.dataset.pyt, op: $$('p', d) });
      } else {
        var tekst = d.textContent.trim(), slowa = tekst.split(/\s+/).length;
        var dur = Math.max(3.5, slowa * 0.33 + 0.9);
        sceny.push({ t0: T, dur: dur, wiz: d.dataset.wiz, tekst: tekst, rozdz: d.dataset.rozdz });
        T += dur;
      }
    });
    var t = 0, gra = false, last = 0, cur = -1, raf = 0;
    var ekran = el('div', 'kino-ekran');
    var scEl = sceny.map(function (s) {
      var d = el('div', 'scena'); d.setAttribute('aria-hidden', 'true');
      var svg = document.createElementNS(SVGNS, 'svg'); svg.setAttribute('class', 'wiz'); svg.setAttribute('viewBox', '0 0 400 260');
      svg.innerHTML = (WIZ[s.wiz] || WIZ.koniec)();
      d.appendChild(svg);
      if (s.wiz === 'osoba') { var bl = el('div', 'belka'); bl.innerHTML = '<b>Prowadząca</b>Pracownia PFIM'; d.appendChild(bl); }
      ekran.appendChild(d); return d;
    });
    var napisy = el('div', 'napisy'); napisy.setAttribute('aria-hidden', 'true'); var napSpan = el('span'); napisy.appendChild(napSpan); ekran.appendChild(napisy);
    var plakat = btn('kino-plakat'); plakat.setAttribute('aria-label', 'Odtwórz film: ' + root.getAttribute('aria-label').replace(/^Film: /, ''));
    var pimg = document.createElement('img'); pimg.src = root.dataset.plakat; pimg.alt = '';
    var pz = el('div', 'zast'); pz.innerHTML = '<i></i><i></i>';
    plakat.appendChild(pimg); plakat.appendChild(pz);
    var graj0 = el('span', 'graj'); graj0.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4l14 8-14 8z" fill="currentColor"/></svg>'; plakat.appendChild(graj0);
    plakat.appendChild(el('span', 'tyt', czas(T) + ' · ' + stopy.length + ' ' + odmiana(stopy.length, 'pytanie', 'pytania', 'pytań')));
    podepnijObraz(pimg, plakat);
    ekran.appendChild(plakat);
    root.setAttribute('role', 'region');
    root.appendChild(ekran);

    var ster = el('div', 'kino-ster');
    var gb = btn('graj-b'); ster.appendChild(gb);
    var osC = el('div', 'os-czasu'); osC.tabIndex = 0; osC.setAttribute('role', 'slider'); osC.setAttribute('aria-label', 'Postęp filmu');
    osC.setAttribute('aria-valuemin', '0'); osC.setAttribute('aria-valuemax', String(Math.round(T)));
    var wyp = el('i', 'w'); osC.appendChild(wyp);
    var znaczniki = stopy.map(function (s) { var b = el('b', 'stop'); b.style.left = (s.t / T * 100) + '%'; osC.appendChild(b); return b; });
    ster.appendChild(osC);
    var cz = el('span', 'kino-czas', '0:00 / ' + czas(T)); ster.appendChild(cz);
    root.appendChild(ster);

    var rozdz = sceny.filter(function (s) { return s.rozdz; });
    var rozBtn = [];
    if (rozdz.length) {
      var ol = el('ol', 'rozdzialy'); ol.setAttribute('aria-label', 'Rozdziały filmu');
      rozdz.forEach(function (s) {
        var li = el('li'), b = btn(null, s.rozdz);
        b.addEventListener('click', function () { if (!plakat.hidden) plakat.hidden = true; skok(s.t0 + 0.01, true); });
        li.appendChild(b); ol.appendChild(li); rozBtn.push({ b: b, s: s });
      });
      root.appendChild(ol);
    }
    var pytBox = el('div', 'kino-pyt'); pytBox.hidden = true; root.appendChild(pytBox);

    /* tekst filmu */
    var tekst = $('#' + root.id + '-tekst');
    var items = sceny.map(function (s) { return { t: s.t0, p: s.tekst }; }).concat(stopy.map(function (s) { return { t: s.t - 0.001, q: s }; }));
    items.sort(function (a, b) { return a.t - b.t; }).forEach(function (it) {
      if (it.p) tekst.appendChild(el('p', null, it.p));
      else { var p = el('p'); p.appendChild(el('span', 'tp', 'Pytanie w filmie: ')); p.appendChild(document.createTextNode(it.q.pyt)); tekst.appendChild(p); }
    });

    function ikona() {
      gb.innerHTML = gra ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>'
        : (t >= T - 0.01 ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
          : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4l14 8-14 8z" fill="currentColor"/></svg>');
      gb.setAttribute('aria-label', gra ? 'Pauza' : (t >= T - 0.01 ? 'Obejrzyj jeszcze raz' : 'Odtwórz'));
      root.classList.toggle('pauza', !gra);
    }
    function scenaDla(x) { for (var i = sceny.length - 1; i >= 0; i--) if (x >= sceny[i].t0 - 1e-6) return i; return 0; }
    function rysuj() {
      var i = scenaDla(Math.min(t, T - 0.001));
      if (i !== cur) {
        if (cur >= 0) scEl[cur].classList.remove('on', 'gra');
        cur = i; scEl[i].classList.add('on');
        if (gra && ruchOk) restart(scEl[i], 'gra'); else if (!ruchOk) scEl[i].classList.add('gra');
        napSpan.textContent = sceny[i].tekst;
      }
      wyp.style.width = (t / T * 100) + '%';
      cz.textContent = czas(t) + ' / ' + czas(T);
      osC.setAttribute('aria-valuenow', String(Math.round(t)));
      osC.setAttribute('aria-valuetext', czas(t) + ' z ' + czas(T));
      znaczniki.forEach(function (b, j) { b.classList.toggle('byl', st.odp[stopy[j].id] != null); });
      var akt = null; rozBtn.forEach(function (r) { if (t >= r.s.t0 - 0.01) akt = r; });
      rozBtn.forEach(function (r) { r.b.setAttribute('aria-current', r === akt ? 'true' : 'false'); });
    }
    function stopNa(x0, x1) {
      for (var j = 0; j < stopy.length; j++) { var s = stopy[j]; if (st.odp[s.id] == null && s.t > x0 && s.t <= x1 + 1e-6) return s; }
      return null;
    }
    function petla(ts) {
      if (!gra) return;
      var dt = Math.min(0.25, (ts - last) / 1000); last = ts;
      var nt = t + dt, s = stopNa(t, nt);
      if (s) { t = s.t - 0.001; pauza(); rysuj(); pytanie(s); return; }
      t = nt;
      if (t >= T) { t = T; pauza(); st.kon = true; zapisz(); rysuj(); ikona(); return; }
      rysuj();
      raf = requestAnimationFrame(petla);
    }
    function graj() {
      if (gra) return;
      plakat.hidden = true;
      if (t >= T - 0.01) { t = 0; cur = -1; }
      var s = stopNa(t - 0.01, t + 0.01); if (s) { pytanie(s); return; }
      pytBox.hidden = true; root.classList.remove('stoi');
      gra = true; ikona();
      if (cur >= 0 && ruchOk) { scEl[cur].classList.add('gra'); }
      last = performance.now(); raf = requestAnimationFrame(petla);
      rysuj();
    }
    function pauza() { if (!gra) return; gra = false; cancelAnimationFrame(raf); ikona(); }
    function skok(x, auto) {
      x = Math.max(0, Math.min(T, x));
      var s = stopNa(t, x);
      var bylo = gra; pauza();
      if (s) { t = s.t - 0.001; rysuj(); pytanie(s); return; }
      t = x; cur = -1; pytBox.hidden = true; root.classList.remove('stoi'); rysuj();
      if (t >= T - 0.01) { st.kon = true; zapisz(); ikona(); return; }
      if (bylo || auto) graj(); else ikona();
    }
    function pytanie(s) {
      root.classList.add('stoi'); pytBox.hidden = false; pytBox.textContent = '';
      var h = el('h3', null, s.pyt); h.id = root.id + '-q' + s.id; h.tabIndex = -1; pytBox.appendChild(h);
      var g = el('div', 'wybor'); g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', h.id);
      s.op.forEach(function (p, i) {
        var b = btn('opcja', p.textContent); b.setAttribute('data-l', LITERY[i]);
        b.addEventListener('click', function () { odpowiedz(s, i, g); });
        g.appendChild(b);
      });
      pytBox.appendChild(g);
      h.focus({ preventScroll: true });
      pytBox.scrollIntoView({ block: 'nearest', behavior: ruchOk ? 'smooth' : 'auto' });
    }
    function odpowiedz(s, i, g) {
      st.odp[s.id] = i; zapisz();
      var opcje = $$('.opcja', g), b = opcje[i], ok = s.op[i].dataset.ok === '1';
      opcje.forEach(function (o, j) { o.disabled = true; if (s.op[j].dataset.ok === '1') o.classList.add('dobra'); });
      if (!ok) b.classList.add('zla');
      g.insertAdjacentElement('afterend', fbBox(ok, s.op[i].dataset.fb));
      var d = btn('btn', 'Dalej w filmie'); d.style.marginTop = '.2rem';
      d.addEventListener('click', function () { t = s.t; pytBox.hidden = true; root.classList.remove('stoi'); graj(); gb.focus(); });
      pytBox.appendChild(d);
      rysuj();
    }
    gb.addEventListener('click', function () { if (gra) pauza(); else graj(); });
    plakat.addEventListener('click', function () { graj(); gb.focus({ preventScroll: true }); var r = root.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 80) root.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); });
    osC.addEventListener('click', function (ev) {
      var r = osC.getBoundingClientRect(); plakat.hidden = true;
      skok((ev.clientX - r.left) / r.width * T);
    });
    osC.addEventListener('keydown', function (ev) {
      var m = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 };
      if (m[ev.key] != null) { ev.preventDefault(); plakat.hidden = true; skok(t + m[ev.key]); }
      else if (ev.key === 'Home') { ev.preventDefault(); skok(0); }
      else if (ev.key === 'End') { ev.preventDefault(); skok(T); }
    });
    ikona(); rysuj();
    var api = { pauza: pauza, root: root };
    kina.push(api);
    return api;
  }
  $$('.kino').forEach(function (k) { Kino(k); });

  /* ═════════ e7: latarnie — model powtórek ═════════ */
  var S0 = 1.5, G = 5, DNO = 0.08;
  function pamiec(dni, x) {
    var S = S0, ost = 0;
    dni.slice().sort(function (a, b) { return a - b; }).forEach(function (d) {
      if (d > x) return;
      var R = DNO + (1 - DNO) * Math.exp(-(d - ost) / S);
      S = S * (1 + G * (1 - R)); ost = d;
    });
    return DNO + (1 - DNO) * Math.exp(-(x - ost) / S);
  }
  var latIn = [$('#lat1'), $('#lat2'), $('#lat3')], wykres = $('#lat-wykres');
  var X0 = 50, X1 = 625, Y0 = 20, Y1 = 220;
  function px(d) { return X0 + (X1 - X0) * d / 60; }
  function py(r) { return Y1 - (Y1 - Y0) * r; }
  function svgEl(tag, at, txt) { var n = document.createElementNS(SVGNS, tag); for (var a in at) n.setAttribute(a, at[a]); if (txt) n.textContent = txt; return n; }
  (function siatka() {
    [0, 0.5, 1].forEach(function (r) {
      wykres.appendChild(svgEl('line', { 'class': 'siatka', x1: X0, x2: X1, y1: py(r), y2: py(r) }));
      wykres.appendChild(svgEl('text', { x: X0 - 8, y: py(r) + 4, 'text-anchor': 'end' }, r === 1 ? '100%' : r === 0.5 ? '50%' : '0'));
    });
    [0, 10, 20, 30, 40, 50, 60].forEach(function (d) { wykres.appendChild(svgEl('text', { x: px(d), y: 244, 'text-anchor': 'middle' }, d === 0 ? 'dzień 0' : String(d))); });
    wykres.appendChild(svgEl('line', { 'class': 'egz', x1: px(30), x2: px(30), y1: Y0 - 6, y2: Y1 }));
    wykres.appendChild(svgEl('text', { x: px(30) + 6, y: Y0 + 6 }, 'egzamin'));
  })();
  var gPole = svgEl('path', { 'class': 'pole-k' }), gKrz = svgEl('path', { 'class': 'krzywa' }), gLat = svgEl('g');
  wykres.appendChild(gPole); wykres.appendChild(gKrz); wykres.appendChild(gLat);
  function latDni() { return latIn.map(function (i) { return +i.value; }); }
  function latRysuj() {
    var dni = latDni(), d = '', x;
    for (x = 0; x <= 60.001; x += 0.2) {
      var xr = Math.round(x * 10) / 10, r = pamiec(dni, xr);
      if (dni.some(function (q) { return Math.abs(q - xr) < 0.1; })) {
        var q = dni.filter(function (q) { return Math.abs(q - xr) < 0.1; })[0];
        d += (d ? 'L' : 'M') + px(q) + ' ' + py(pamiec(dni, q - 0.001)) + 'L' + px(q) + ' ' + py(1);
      } else d += (d ? 'L' : 'M') + px(xr).toFixed(1) + ' ' + py(r).toFixed(1);
    }
    gKrz.setAttribute('d', d);
    gPole.setAttribute('d', d + 'L' + px(60) + ' ' + py(0) + 'L' + px(0) + ' ' + py(0) + 'Z');
    gLat.textContent = '';
    dni.forEach(function (q) {
      var g = svgEl('g', { 'class': 'latarnia' });
      g.appendChild(svgEl('circle', { 'class': 'swiatlo', cx: px(q), cy: py(1), r: 14 }));
      g.appendChild(svgEl('circle', { 'class': 'rdzen', cx: px(q), cy: py(1), r: 6 }));
      gLat.appendChild(g);
    });
    var egz = Math.round(pamiec(dni, 30) * 100), po = Math.round(pamiec(dni, 60) * 100);
    $('#lat-egz').textContent = egz + '%'; $('#lat-po').textContent = po + '%';
    latIn.forEach(function (i) { $('#' + i.id + '-o').textContent = i.value; i.style.setProperty('--p', ((i.value - 1) / 28 * 100) + '%'); });
    wykres.setAttribute('aria-label', 'Powtórki w dniach ' + dni.slice().sort(function (a, b) { return a - b; }).join(', ') + '. Pamięć w dniu egzaminu ' + egz + '%, miesiąc po egzaminie ' + po + '%.');
    $$('.lat-gotowe .pigulka').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.plan === dni.join(',') ? 'true' : 'false'); });
    var fb = $('#lat-fb');
    if (!stan.lat) { fb.hidden = true; return; }
    var s = dni.slice().sort(function (a, b) { return a - b; }), txt, ok = null;
    if (po >= 60) { ok = true; txt = 'Ten plan działa długo. Przerwy rosną, a ostatnia powtórka wypada blisko egzaminu, więc wiedza jest świeża w dniu egzaminu i zostaje na długo po nim.'; }
    else if (egz >= 90 && s[0] >= 20) { ok = false; txt = 'W dniu egzaminu dużo, miesiąc później niewiele. Tak działa wkuwanie: wystarcza na egzamin, ale nie do pracy.'; }
    else if (s[2] <= 10) { ok = false; txt = 'Powtórki zaraz po nauce przychodzą, gdy jeszcze wszystko pamiętasz, więc dają mało. Potem przez trzy tygodnie nic.'; }
    else if (s[1] - s[0] <= 2 && s[2] - s[1] <= 2) { ok = false; txt = 'Trzy powtórki dzień po dniu działają prawie jak jedna długa. Rozsuń je.'; }
    else { txt = 'Nieźle. Spróbuj, żeby każda kolejna przerwa była dłuższa od poprzedniej, a ostatnia powtórka wypadła kilka dni przed egzaminem.'; }
    fb.hidden = false; fb.className = 'fb' + (ok === true ? ' ok' : ok === false ? ' zle' : ''); fb.textContent = '';
    fb.appendChild(el('p', null, txt));
  }
  latIn.forEach(function (i) { i.addEventListener('input', function () { stan.lat = latDni(); zapisz(); latRysuj(); }); });
  $$('.lat-gotowe .pigulka').forEach(function (b) {
    b.addEventListener('click', function () {
      b.dataset.plan.split(',').forEach(function (v, j) { latIn[j].value = v; });
      stan.lat = latDni(); zapisz(); latRysuj();
    });
  });
  if (stan.lat) stan.lat.forEach(function (v, j) { latIn[j].value = v; });

  /* ═════════ e9: stół montażowy ═════════ */
  var FRAG = dane('frag-dane'), fragOl = $('#fragmenty'), DEC3 = [['film', 'Film'], ['tekst', 'Tekst'], ['wytnij', 'Wytnij']];
  function tasma(box, tryb) {
    box.textContent = '';
    FRAG.forEach(function (d, i) {
      var m = +d.dataset.min, w = stan.mont.wyb[i];
      if (tryb === 'po' && w === 'wytnij') return;
      var b = el('div', tryb === 'po' ? w : 'nagr');
      b.style.flex = tryb === 'po' && w === 'tekst' ? '0 0 2.6rem' : String(m);
      b.textContent = tryb === 'po' && w === 'tekst' ? 'Aa' : m + ' min';
      box.appendChild(b);
    });
  }
  FRAG.forEach(function (d, i) {
    var li = el('li'), t = el('div');
    t.appendChild(el('span', 'min', d.dataset.min + ' min')); t.appendChild(document.createTextNode(d.textContent));
    li.appendChild(t);
    var g = el('div', 'decyzja3'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Fragment ' + (i + 1));
    DEC3.forEach(function (x) {
      var b = btn(null, x[1]); b.dataset.v = x[0]; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { if (stan.mont.spr) return; stan.mont.wyb[i] = x[0]; zapisz(); montStan(); });
      g.appendChild(b);
    });
    li.appendChild(g); fragOl.appendChild(li);
  });
  function montStan() {
    var n = 0;
    $$('#fragmenty > li').forEach(function (li, i) {
      var w = stan.mont.wyb[i]; if (w) n++;
      $$('.decyzja3 button', li).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === w ? 'true' : 'false'); });
    });
    $('#montaz-stan').textContent = 'Zdecydowano: ' + n + ' z 6.';
    $('#montaz-sprawdz').disabled = n < 6 || stan.mont.spr;
  }
  function montSprawdz(odtw) {
    stan.mont.spr = true; if (!odtw) zapisz();
    var dobre = 0, film = 0, klipy = 0, tekst = 0, wyc = 0;
    $$('#fragmenty > li').forEach(function (li, i) {
      var d = FRAG[i], w = stan.mont.wyb[i], ok = d.dataset.ok === w, m = +d.dataset.min;
      if (ok) dobre++;
      if (w === 'film') { film += m; klipy++; } else if (w === 'tekst') tekst++; else wyc += m;
      $$('.decyzja3 button', li).forEach(function (b) {
        b.disabled = true;
        if (b.dataset.v === w) b.classList.add(ok ? 'dobra' : 'zla');
        else if (!ok && b.dataset.v === d.dataset.ok) b.classList.add('dobra');
      });
      li.appendChild(fbBox(ok, d.dataset.fb, ok ? 'Dobrze.' : 'Lepiej: ' + { film: 'film', tekst: 'tekst', wytnij: 'wytnij' }[d.dataset.ok] + '.'));
    });
    $('#montaz-sprawdz').disabled = true;
    var wyn = $('#montaz-wynik'); wyn.hidden = false;
    tasma($('#tasma-po'), 'po');
    var p = $('#montaz-podsum'); p.textContent = '';
    p.appendChild(document.createTextNode('Trafne decyzje: ' + dobre + ' z 6. Zostało ' + film + ' min filmu w ' + klipy + ' ' + odmiana(klipy, 'fragmencie', 'fragmentach', 'fragmentach') +
      (tekst ? ', ' + tekst + ' ' + odmiana(tekst, 'fragment poszedł', 'fragmenty poszły', 'fragmentów poszło') + ' do tekstu' : '') + ', wycięto ' + wyc + ' min. Między fragmentami filmu wstaw pytania, a po ostatnim zadanie do wykonania.'));
    if (!$('#montaz-od-nowa')) {
      var b = btn('btn jasny', 'Zmontuj jeszcze raz'); b.id = 'montaz-od-nowa';
      b.addEventListener('click', function () {
        stan.mont = { wyb: {}, spr: false }; zapisz();
        $$('#fragmenty .fb').forEach(function (f) { f.remove(); });
        $$('#fragmenty .decyzja3 button').forEach(function (x) { x.disabled = false; x.classList.remove('dobra', 'zla'); });
        wyn.hidden = true; montStan(); $('#fragmenty button').focus();
      });
      wyn.appendChild(b);
    }
    if (!odtw) p.setAttribute('tabindex', '-1'), p.focus();
  }
  $('#montaz-sprawdz').addEventListener('click', function () { montSprawdz(false); });
  tasma($('#tasma-przed'), 'przed');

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
      b.dataset.v = String(i);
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
    if (tryb === 'przewid' && g.dataset.po) $('#' + g.dataset.po).hidden = false;
    if (q === 's1') latWczesniej();
    if (q === 'l1' || q === 'l2') lukiStan();
    if (/^p\d$/.test(q)) powtStan();
  }
  function odznacz(q) {
    var g = grupy[q]; delete g.dataset.zablokowane; delete stan.odp[q];
    $$('.opcja', g).forEach(function (o) { o.disabled = false; o.classList.remove('dobra', 'zla'); o.setAttribute('aria-pressed', 'false'); });
    var fb = g.nextElementSibling; if (fb && fb.classList.contains('fb')) fb.remove();
  }
  function latWczesniej() {
    var v = stan.odp.s1; if (v == null) return;
    var p = $('#lat-wczesniej'); p.hidden = false;
    p.textContent = 'Na początku kursu Twój plan na trzy godziny brzmiał: „' + $$('.opcja', grupy.s1)[+v].textContent + '”. Sprawdź go na wykresie.';
  }

  /* ═════════ e10: rower — przykład, luki, samodzielnie ═════════ */
  var etapyLi = $$('#etapy li');
  function rowerEtap(e, fokus) {
    stan.rower.etap = Math.max(stan.rower.etap, e); zapisz();
    var m = stan.rower.etap;
    $('#et2').hidden = m < 2; $('#et3').hidden = m < 3;
    $('#et1-dalej').hidden = m >= 2;
    etapyLi.forEach(function (li, j) { li.classList.toggle('byl', j + 1 < m); li.classList.toggle('teraz', j + 1 === m); });
    if (fokus) { var h = $('#et' + m + ' h3'); h.tabIndex = -1; h.focus(); }
  }
  $('#et1-dalej').addEventListener('click', function () { rowerEtap(2, true); });
  $('#et2-dalej').addEventListener('click', function () { rowerEtap(3, true); $('#et2-dalej').hidden = true; });
  function lukiStan() {
    [['l1', '#l2-sk'], ['l2', '#l1-op']].forEach(function (x) {
      var v = stan.odp[x[0]]; if (v == null) return;
      var ok = $$('.opcja', grupy[x[0]]).filter(function (o) { return o.dataset.ok === '1'; })[0];
      var l = $(x[1]); l.textContent = ok.textContent; l.classList.add('wyp');
    });
    var oba = stan.odp.l1 != null && stan.odp.l2 != null;
    $('#et2-dalej').disabled = !oba;
    if (stan.rower.etap >= 3) $('#et2-dalej').hidden = true;
  }
  var OPD = dane('op-dane'), opBox = $('#op-wyb');
  var opBtn = OPD.map(function (d, i) {
    var b = btn(null, d.textContent); b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () {
      if (stan.rower.opOk) return;
      var a = stan.rower.op, j = a.indexOf(i);
      if (j >= 0) a.splice(j, 1); else if (a.length < 3) a.push(i); else return;
      zapisz(); opStan();
    });
    opBox.appendChild(b); return b;
  });
  var opSpr = $('#et3-sprawdz');
  function opStan() {
    var a = stan.rower.op;
    opBtn.forEach(function (b, i) {
      b.setAttribute('aria-pressed', a.indexOf(i) >= 0 ? 'true' : 'false');
      if (!stan.rower.opOk) b.classList.remove('dobra');
    });
    if (!stan.rower.opOk) { opSpr.textContent = 'Sprawdź opcje'; opSpr.disabled = a.length !== 3; return; }
    opSpr.textContent = 'Sprawdź skutki';
    opSpr.disabled = stan.rower.skSpr || a.some(function (i) { return !stan.rower.sk[i]; });
  }
  opSpr.addEventListener('click', function () {
    if (!stan.rower.opOk) sprawdzOpcje(false); else sprawdzSkutki(false);
  });
  function sprawdzOpcje(odtw) {
    var a = stan.rower.op, zle = a.filter(function (i) { return OPD[i].dataset.ok !== '1'; });
    $$('#op-wyb + .fb, #op-wyb ~ .fb-op').forEach(function (f) { f.remove(); });
    if (zle.length) {
      stan.rower.bledyOp += zle.length;
      var fb = el('div', 'fb zle fb-op'); fb.setAttribute('role', 'status');
      fb.appendChild(el('span', 'werdykt', zle.length === 1 ? 'Jedna opcja nie pasuje.' : 'Dwie opcje nie pasują.'));
      zle.forEach(function (i) { fb.appendChild(el('p', null, '„' + OPD[i].textContent + '” ' + OPD[i].dataset.fb)); });
      fb.appendChild(el('p', null, 'Odznaczyliśmy ją. Wybierz inną.'));
      if (zle.length > 1) fb.lastChild.textContent = 'Odznaczyliśmy je. Wybierz inne.';
      opBox.insertAdjacentElement('afterend', fb);
      stan.rower.op = a.filter(function (i) { return zle.indexOf(i) < 0; });
      zapisz(); opStan(); return;
    }
    stan.rower.opOk = true; zapisz();
    $$('.fb-op').forEach(function (f) { f.remove(); });
    opBtn.forEach(function (b, i) { b.disabled = true; if (a.indexOf(i) >= 0) b.classList.add('dobra'); });
    var lista = $('#sk-lista'); lista.textContent = '';
    a.forEach(function (i, k) {
      var d = OPD[i], box = el('div', 'sk-op');
      var lab = el('p', null, d.textContent); lab.id = 'sk-h' + i; box.appendChild(lab);
      var g = el('div', 'wybor'); g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', lab.id);
      var pary = [['n', d.dataset.n.slice(3)], ['o', d.dataset.o.slice(3)]]; if (k % 2) pary.reverse();
      pary.forEach(function (p, j) {
        var b = btn('opcja', p[1]); b.dataset.v = p[0]; b.setAttribute('data-l', LITERY[j]); b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          if (stan.rower.skSpr) return;
          stan.rower.sk[i] = p[0]; zapisz();
          $$('.opcja', g).forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
          opStan();
        });
        if (stan.rower.sk[i] === p[0]) b.setAttribute('aria-pressed', 'true');
        g.appendChild(b);
      });
      box.appendChild(g); lista.appendChild(box);
    });
    $('#sk-wyb').hidden = false;
    opStan();
    if (!odtw) { var pol = $('#sk-wyb .polecenie'); pol.tabIndex = -1; pol.focus(); }
  }
  function sprawdzSkutki(odtw) {
    stan.rower.skSpr = true; zapisz();
    var a = stan.rower.op, dobre = 0;
    $$('#sk-lista .sk-op').forEach(function (box, k) {
      var i = a[k], v = stan.rower.sk[i], g = $('.wybor', box), ok = v === 'n'; if (ok) dobre++;
      $$('.opcja', g).forEach(function (o) {
        o.disabled = true;
        if (o.dataset.v === 'n') o.classList.add('dobra'); else if (o.dataset.v === v) o.classList.add('zla');
      });
      g.insertAdjacentElement('afterend', fbBox(ok, ok ? 'Skutek pokazuje zdarzenie i zostawia wniosek uczestnikowi.' : 'To ocena, a nie skutek. Uczestnik dowie się, co myśli autor, ale nie zobaczy, co się stało.'));
    });
    var w = $('#et3-wynik'); w.hidden = false; w.textContent = '';
    var bl = stan.rower.bledyOp;
    w.appendChild(el('p', 'haslo', dobre === 3 && bl === 0 ? 'Punkt decyzji gotowy. Bez jednej podpowiedzi.' : 'Punkt decyzji gotowy.'));
    w.appendChild(el('p', null, 'Skutki bez oceny: ' + dobre + ' z 3. Opcje odrzucone przy sprawdzaniu: ' + bl + '. Tak wygląda nauka przez działanie: najpierw cudzy przykład, potem luki, a na końcu własna robota z informacją zwrotną.'));
    var b = btn('btn jasny', 'Zbuduj jeszcze raz');
    b.addEventListener('click', function () {
      stan.rower.op = []; stan.rower.opOk = false; stan.rower.bledyOp = 0; stan.rower.sk = {}; stan.rower.skSpr = false; zapisz();
      opBtn.forEach(function (x) { x.disabled = false; x.classList.remove('dobra'); });
      $('#sk-wyb').hidden = true; w.hidden = true; opStan(); opBtn[0].focus();
    });
    w.appendChild(b);
    opSpr.disabled = true;
    if (!odtw) { w.tabIndex = -1; w.focus(); }
  }

  /* ═════════ e11: powtórka ═════════ */
  var POWT = ['p1', 'p2', 'p3'];
  function powtStan() {
    var n = POWT.filter(function (q) { return stan.odp[q] != null; }).length, w = $('#powt-wynik');
    w.textContent = '';
    if (n < 3) return;
    var dobre = POWT.filter(function (q) { return $$('.opcja', grupy[q])[+stan.odp[q]].dataset.ok === '1'; }).length;
    w.appendChild(document.createTextNode('Dobre odpowiedzi: ' + dobre + ' z 3. Wróć tu za kilka dni i odpowiedz jeszcze raz, zanim zajrzysz do wyjaśnień. '));
    var b = btn('btn jasny', 'Powtórz od nowa'); b.style.marginTop = '.6rem';
    b.addEventListener('click', function () { powtReset(); $('#p1-h').setAttribute('tabindex', '-1'); $('#p1-h').focus(); });
    w.appendChild(el('br')); w.appendChild(b);
  }
  function powtReset() { POWT.forEach(odznacz); zapisz(); powtStan(); }

  /* ═════════ e12: test ═════════ */
  var TEST = ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8'], PROG = 6, IDX_DYPL = idx('e13'), IDX_TEST = idx('e12'), IDX_POWT = idx('e11');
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
      var b1 = btn('btn', 'Odbierz zaświadczenie');
      b1.addEventListener('click', function () { pokaz(IDX_DYPL, true); });
      w.appendChild(b1);
    } else {
      var brak = PROG - pkt;
      w.appendChild(el('p', 'lead', 'Do zaświadczenia brakuje ' + brak + ' ' + odmiana(brak, 'dobrej odpowiedzi', 'dobrych odpowiedzi', 'dobrych odpowiedzi') + '. Przeczytaj wyjaśnienia przy pytaniach i spróbuj jeszcze raz.'));
    }
    var b2 = btn('btn jasny', 'Rozwiąż test od nowa'); b2.style.marginLeft = '.4rem';
    b2.addEventListener('click', resetTestu);
    w.appendChild(b2);
    if (!odtw) w.focus();
  }
  function resetTestu() {
    TEST.forEach(odznacz);
    stan.test.wynik = null; zapisz();
    $('#test-wynik').hidden = true;
    testStan();
    window.scrollTo(0, 0);
    $('#t1-h').setAttribute('tabindex', '-1'); $('#t1-h').focus();
  }

  /* ═════════ e13: zaświadczenie i kalendarz powtórek ═════════ */
  var imie = $('#dypl-imie');
  function dyplomStan() {
    var zal = stan.test.zal;
    $('#dypl-zablok').hidden = zal;
    ['#dypl-pole', '#dyplom', '#dypl-druk', '#dypl-uwaga'].forEach(function (s) { $(s).hidden = !zal; });
    if (!zal) return;
    imie.value = stan.imie || '';
    $('#dypl-kto').textContent = stan.imie || ' ';
    $('#dypl-wynik').textContent = stan.test.naj + ' z 8';
    $('#dypl-data').textContent = stan.test.data || '–';
  }
  imie.addEventListener('input', function () {
    stan.imie = imie.value.trim(); zapisz();
    $('#dypl-kto').textContent = stan.imie || ' ';
  });
  $('#do-testu').addEventListener('click', function () { pokaz(IDX_TEST, true); });
  $('#drukuj').addEventListener('click', function () {
    if (!stan.imie) { imie.focus(); imie.setAttribute('aria-describedby', 'dypl-uwaga'); }
    document.body.classList.add('drukuj');
    window.print();
  });
  window.addEventListener('afterprint', function () { document.body.classList.remove('drukuj'); });

  $('#kalendarz').addEventListener('click', function () {
    function d8(n) { var d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2); }
    var url = location.href.split('#')[0] + '#e11', teraz = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pracownia PFIM//Kurs pokazowy//PL', 'CALSCALE:GREGORIAN'];
    [[2, 'za dwa dni'], [7, 'za tydzień'], [30, 'za miesiąc']].forEach(function (x, i) {
      L.push('BEGIN:VEVENT', 'UID:pfim-k3-' + Date.now() + '-' + i + '@pfim', 'DTSTAMP:' + teraz, 'DTSTART;VALUE=DATE:' + d8(x[0]), 'DTEND;VALUE=DATE:' + d8(x[0] + 1),
        'SUMMARY:Powtórka: Twoja decyzja (5 minut)', 'DESCRIPTION:Trzy pytania na nowych przykładach. ' + url, 'URL:' + url, 'END:VEVENT');
    });
    L.push('END:VCALENDAR');
    var blob = new Blob([L.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'powtorki-twoja-decyzja.ics';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  });

  /* ═════════ baner powrotu po przerwie ═════════ */
  var teraz = Date.now(), przerwa = stan.ostatnio ? teraz - stan.ostatnio : 0;
  if (stan.max >= 4 && przerwa >= 20 * 3600 * 1000 && location.hash !== '#e11') {
    var dni = Math.max(1, Math.round(przerwa / 86400000));
    $('#powrot-ile').textContent = dni === 1 ? 'Minął dzień.' : 'Minęło ' + dni + ' ' + odmiana(dni, 'dzień', 'dni', 'dni') + '.';
    $('#powrot').hidden = false;
  }
  $('#powrot-idz').addEventListener('click', function () { $('#powrot').hidden = true; powtReset(); pokaz(IDX_POWT, true); });
  $('#powrot-nie').addEventListener('click', function () { $('#powrot').hidden = true; });
  stan.ostatnio = teraz;

  /* ═════════ odtworzenie stanu ═════════ */
  Object.keys(stan.odp).forEach(function (q) { if (TEST.indexOf(q) < 0) wybierz(q, stan.odp[q], true); });
  stan.anat.slice().forEach(function (i) { czesciBtn[i].classList.add('byl'); swCzesci[i].classList.add('on'); });
  scenRysuj(false);
  Object.keys(stan.rozg).forEach(function (i) { ocenRozg(+i, stan.rozg[i], true); });
  montStan(); if (stan.mont.spr) montSprawdz(true);
  rowerEtap(stan.rower.etap, false); lukiStan(); opStan();
  if (stan.rower.opOk) { sprawdzOpcje(true); if (stan.rower.skSpr) sprawdzSkutki(true); }
  powtStan();
  TEST.forEach(function (q) { if (stan.odp[q] != null) wybierz(q, stan.odp[q], true); });
  if (stan.test.wynik != null && TEST.every(function (q) { return stan.odp[q] != null; })) oceniajTest(true); else testStan();
  dyplomStan();
  latRysuj();

  var m0 = /^#e(\d+)$/.exec(location.hash), start = stan.e;
  if (m0) { var h0 = +m0[1] - 1; if (h0 <= stan.max) start = h0; }
  pokaz(start, false);
})();
