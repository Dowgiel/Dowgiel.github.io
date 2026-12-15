/* Kurs pokazowy PFIM 1: „Po co klikać?” — logika ekranów i ćwiczeń */
(function () {
  'use strict';
  var KLUCZ = 'pfim-k1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var NS = 'http://www.w3.org/2000/svg';
  var ruchOk = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ——— stan ——— */
  var stan = { e: 0, max: 0, odp: {}, zgad: null, sort: {}, dni: [], decyzja: null };
  try { var z = JSON.parse(localStorage.getItem(KLUCZ)); if (z && typeof z === 'object') { for (var k in z) stan[k] = z[k]; } } catch (e) {}
  function zapisz() { try { localStorage.setItem(KLUCZ, JSON.stringify(stan)); } catch (e) {} }

  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function svg(tag, at, rodzic) { var n = document.createElementNS(NS, tag); for (var a in at) n.setAttribute(a, at[a]); if (rodzic) rodzic.appendChild(n); return n; }
  function pkt(n) { var j = n % 10, d = n % 100; return n + (n === 1 ? ' punkt procentowy' : (j >= 2 && j <= 4 && (d < 12 || d > 14)) ? ' punkty procentowe' : ' punktów procentowych'); }
  function pct(x) { return String(Math.round(x * 10) / 10).replace('.', ',') + '%'; }

  /* ——— nawigacja ——— */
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
    if (ekrany[i].id === 'e8') rysujModel(false);
    if (ekrany[i].id === 'e3' && !$('#krzywa-wynik').hidden) rysujKrzywa();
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

  /* ——— wybory: pretest, przewidywanie, quiz ——— */
  var LITERY = 'ABCDEF';
  $$('.wybor .opcja, #decyzje .opcja').forEach(function (b) {
    var grupa = b.parentNode, i = $$('.opcja', grupa).indexOf(b);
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

  function wybierz(q, v, odtwarzanie) {
    var g = grupy[q]; if (!g) return;
    var tryb = g.dataset.tryb, opcje = $$('.opcja', g);
    var b = opcje.filter(function (o) { return o.dataset.v === v; })[0]; if (!b) return;
    if (tryb !== 'pretest' && g.dataset.zablokowane) return;
    opcje.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
    stan.odp[q] = v; zapisz();
    if (tryb === 'pretest') { pretestStan(); return; }
    g.dataset.zablokowane = '1';
    opcje.forEach(function (o) { if (o !== b) o.disabled = true; });
    if (tryb === 'przewid') { odslon(q, v, odtwarzanie); return; }
    /* quiz */
    var dobra = b.dataset.ok === '1';
    b.classList.add(dobra ? 'dobra' : 'zla');
    if (!dobra) opcje.forEach(function (o) { if (o.dataset.ok === '1') o.classList.add('dobra'); });
    var fb = el('div', 'fb ' + (dobra ? 'ok' : 'zle'));
    fb.setAttribute('role', 'status');
    fb.appendChild(el('span', 'werdykt', dobra ? 'Dobrze.' : 'Nie tym razem.'));
    fb.appendChild(el('p', null, b.dataset.fb || ''));
    g.insertAdjacentElement('afterend', fb);
    if (/^k\d$/.test(q)) quizKoniec();
  }

  function pretestStan() {
    var n = ['p1', 'p2', 'p3'].filter(function (q) { return stan.odp[q]; }).length;
    $('#pretest-stan').textContent = n === 3 ? 'Zapisane. Te odpowiedzi wrócą na końcu kursu.' : (n ? 'Zapisane: ' + n + ' z 3 odpowiedzi.' : '');
  }

  /* ——— e4: słupki ——— */
  var WYNIKI = { t5: { id: 'slupki-5', w: [83, 78, 71], wygr: 1 }, t7: { id: 'slupki-7', w: [40, 56, 61], wygr: 3 } };
  function slupki(q) {
    var d = WYNIKI[q], box = $('#' + d.id);
    box.textContent = '';
    var s = d.w.map(function (v, i) {
      var sl = el('div', 'slupek' + (i + 1 === d.wygr ? ' wygrany' : ''));
      sl.appendChild(el('span', 'w', v + '%'));
      var sup = el('div', 's'); sl.appendChild(sup); box.appendChild(sl);
      return sup;
    });
    box.offsetHeight; // reflow, żeby animacja wysokości ruszyła od zera
    requestAnimationFrame(function () {
      s.forEach(function (sup, i) { sup.style.height = d.w[i] + '%'; });
      box.classList.add('pokaz');
    });
  }
  function odslon(q, v, odtwarzanie) {
    var wyn = $('#' + q + '-wynik'); if (wyn) wyn.hidden = false;
    if (q === 't5') {
      slupki('t5');
      $('#t5-fb').innerHTML = v === '1'
        ? '<span class="werdykt" style="color:var(--ok)">Dobrze przewidziane.</span><p>Pięć minut po nauce wygrywa czytanie: grupa 1 zapamiętała 83% tekstu, grupa 3 tylko 71%. Ale to dopiero pierwszy test.</p>'
        : '<span class="werdykt">Pięć minut po nauce wygrywa grupa 1.</span><p>Cztery czytania dały 83%, a trzy próby przypomnienia 71%. Tekst przeczytany przed chwilą wciąż jest świeży. Ale to dopiero pierwszy test.</p>';
    } else if (q === 't7') {
      slupki('t7');
      $('#t7-fb').innerHTML = v === '3'
        ? '<span class="werdykt" style="color:var(--ok)">Tak, kolejność się odwraca.</span><p>Po tygodniu grupa 3 pamiętała 61% tekstu, a grupa 1, zwycięzca pierwszego testu, tylko 40%.</p>'
        : '<span class="werdykt">Po tygodniu kolejność się odwraca.</span><p>Najwięcej pamiętała grupa 3: 61% tekstu. Grupa 1, która po pięciu minutach wygrywała, zeszła do 40%.</p>';
    } else if (q === 'wen') {
      var dobrze = v === 'w';
      var b = $('#wen-b'), c = $('#wen-c');
      b.textContent = dobrze ? 'Dobrze.' : 'Źle.';
      var dodatek = v === 'j' ? ' Jowisz jest na drugim końcu: obraca się w niecałe 10 godzin, najszybciej ze wszystkich planet.'
        : v === 'n' ? ' Neptun obraca się w około 16 godzin.' : '';
      c.textContent = (dobrze ? 'Dobrze. ' : 'Źle. Najdłuższą dobę ma Wenus. ') +
        'Wenus obraca się wokół własnej osi przez 243 dni ziemskie, czyli dłużej, niż okrąża Słońce (225 dni).' + dodatek;
    }
    if (!odtwarzanie && wyn) wyn.scrollIntoView({ behavior: ruchOk ? 'smooth' : 'auto', block: 'start' });
  }

  /* ——— e3: krzywa zapominania ——— */
  var zgad = $('#zgad-doba'), zgadW = $('#zgad-doba-w');
  function zgadUstaw() { zgad.style.setProperty('--p', zgad.value + '%'); zgadW.textContent = zgad.value + '%'; }
  zgad.addEventListener('input', zgadUstaw);
  if (stan.zgad != null) zgad.value = stan.zgad;
  zgadUstaw();
  var EBB = [[0, 100, 'nauka'], [20, 58.2, '20 min'], [60, 44.2, '1 h'], [540, 35.8, '9 h'], [1440, 33.7, '1 doba'], [2880, 27.8, '2 dni'], [8640, 25.4, '6 dni'], [44640, 21.1, '31 dni']];
  function sciezka(p) { // Catmull-Rom → krzywe Béziera
    var d = 'M' + p[0][0] + ',' + p[0][1];
    for (var i = 0; i < p.length - 1; i++) {
      var p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C' + c1x.toFixed(1) + ',' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ',' + c2y.toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    return d;
  }
  function waski(s) { var w = (s.parentNode && s.parentNode.clientWidth) || 760; return w < 560; }
  function animuj(path) {
    if (!ruchOk) return;
    var dl = path.getTotalLength();
    path.style.setProperty('--dl', dl);
    path.classList.add('rysuj');
  }
  function rysujKrzywa() {
    var s = $('#krzywa');
    $$('g', s).forEach(function (g) { g.remove(); });
    var n = waski(s), VW = n ? 380 : 760, VH = n ? 340 : 330;
    s.setAttribute('viewBox', '0 0 ' + VW + ' ' + VH); s.classList.toggle('waski', n);
    var L = n ? 60 : 56, P = VW - (n ? 14 : 20), G = 24, D = VH - 46, W = P - L, H = D - G;
    var X = function (t) { return L + Math.log10(1 + t / 10) / Math.log10(1 + 44640 / 10) * W; };
    var Y = function (v) { return D - v / 100 * H; };
    var g = svg('g', {}, s);
    [0, 25, 50, 75, 100].forEach(function (v) {
      svg('line', { 'class': v ? 'siatka' : 'os', x1: L, x2: P, y1: Y(v), y2: Y(v) }, g);
      svg('text', { x: L - 10, y: Y(v) + 4, 'text-anchor': 'end' }, g).textContent = v + '%';
    });
    EBB.forEach(function (p, i) {
      if (n && (i === 1 || i === 3 || i === 5 || i === 6)) return;
      var t = svg('text', { x: X(p[0]), y: D + 26, 'text-anchor': i === 0 ? 'start' : i === EBB.length - 1 ? 'end' : 'middle' }, g);
      t.textContent = p[2];
    });
    var pts = EBB.map(function (p) { return [X(p[0]), Y(p[1])]; });
    var d = sciezka(pts);
    svg('path', { 'class': 'pole', d: d + ' L' + P + ',' + D + ' L' + L + ',' + D + ' Z' }, g);
    var k = svg('path', { 'class': 'krzywa', d: d }, g);
    animuj(k);
    EBB.forEach(function (p, i) {
      if (!i || (n && i === 5)) return;
      svg('circle', { 'class': 'pkt', cx: X(p[0]), cy: Y(p[1]), r: 5 }, g);
      var t = svg('text', { x: X(p[0]) + 4, y: Y(p[1]) - 12, 'text-anchor': 'middle' }, g);
      t.textContent = String(Math.round(p[1]));
    });
    var v = +zgad.value, xd = X(1440);
    svg('line', { 'class': 'typ', x1: L, x2: xd, y1: Y(v), y2: Y(v) }, g);
    svg('line', { 'class': 'typ', x1: xd, x2: xd, y1: Y(v), y2: Y(33.7) }, g);
    svg('circle', { 'class': 'typ-pkt', cx: xd, cy: Y(v), r: 8 }, g);
    var et = svg('text', n ? { 'class': 'etyk', x: P, y: Y(v) + (v > 88 ? 18 : -12), 'text-anchor': 'end' } : { 'class': 'etyk', x: xd + 14, y: Y(v) + (v > 88 ? 16 : -10) }, g);
    et.textContent = 'Twoje przewidywanie: ' + v + '%';
  }
  function krzywaFb() {
    var v = +zgad.value, r = Math.round(v - 33.7), fb = $('#krzywa-fb');
    var txt = 'Twoje przewidywanie: ' + v + '%. Wynik Ebbinghausa po dobie: 34%. ';
    if (Math.abs(r) <= 6) txt += 'Bardzo blisko. Mało kto trafia tak dokładnie, większość osób zakłada, że pamięć jest trwalsza.';
    else if (r > 0) txt += 'Przewidywanie było wyższe o ' + pkt(r) + '. Tak ocenia większość osób: pamięć wydaje się trwalsza, niż jest.';
    else txt += 'Przewidywanie było niższe o ' + pkt(-r) + '. Pamięć zachowała więcej, niż zakładasz, ale i tak dwie trzecie zniknęło w ciągu doby.';
    fb.className = 'fb';
    fb.innerHTML = '';
    fb.appendChild(el('p', null, txt));
  }
  function pokazKrzywa(odtwarzanie) {
    stan.zgad = +zgad.value; zapisz();
    $('#krzywa-wynik').hidden = false;
    $('#zgad-doba-ok').textContent = 'Pokaż jeszcze raz';
    rysujKrzywa(); krzywaFb();
    if (!odtwarzanie) $('#krzywa-wynik').scrollIntoView({ behavior: ruchOk ? 'smooth' : 'auto', block: 'start' });
  }
  $('#zgad-doba-ok').addEventListener('click', function () { pokazKrzywa(false); });

  /* ——— e5: sortowanie ——— */
  var CW = 'Ćwiczy pamięć', OD = 'Tylko odsłania';
  var SORT = [
    ['Karta, którą odwracasz, żeby przeczytać definicję', OD, 'Odwracasz kartę i czytasz. Przed kliknięciem nie musisz sobie niczego przypomnieć.'],
    ['Karta, przy której najpierw sam formułujesz definicję, a potem ją odwracasz', CW, 'Zanim zobaczysz odpowiedź, sięgasz do pamięci. Odwrócenie karty staje się sprawdzeniem.'],
    ['Akordeon z rozwijanymi akapitami', OD, 'Rozwijasz kolejne akapity. To czytanie podzielone na kawałki.'],
    ['Pytanie z wyborem odpowiedzi i wyjaśnieniem po odpowiedzi', CW, 'Musisz wybrać, zanim zobaczysz rozwiązanie, a wyjaśnienie poprawia ewentualny błąd.'],
    ['Przeciąganie przykładów do właściwych kategorii', CW, 'Każdy przykład wymaga decyzji, gdzie należy. To praca na pojęciach, a nie czytanie.'],
    ['Oś czasu, na której klikasz daty i czytasz opisy', OD, 'Klikasz datę i czytasz. Oś byłaby ćwiczeniem, gdyby wydarzenia trzeba było ułożyć samodzielnie.'],
    ['Scenariusz, w którym wybierasz, co zrobić, i widzisz skutek', CW, 'Podejmujesz decyzję w konkretnej sytuacji, a skutek pokazuje, co z niej wynika.'],
    ['Film, który trzeba obejrzeć do końca', OD, 'Oglądanie to odbiór treści. Film uczy mocniej, kiedy po nim pada pytanie.']
  ];
  var sortBox = $('#sort'), sortWynik = $('#sort-wynik');
  var sortPoz = SORT.map(function (s, i) {
    var poz = el('div', 'sort-poz');
    var co = el('p', 'co', s[0]); co.id = 'sort-' + i; co.style.margin = '0';
    var btns = el('div', 'sort-btns'); btns.setAttribute('role', 'group'); btns.setAttribute('aria-labelledby', co.id);
    [CW, OD].forEach(function (kat) {
      var b = el('button', null, kat); b.type = 'button'; b.dataset.kat = kat; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { ocen(i, kat); });
      btns.appendChild(b);
    });
    poz.appendChild(co); poz.appendChild(btns); sortBox.appendChild(poz);
    return poz;
  });
  function ocen(i, kat) {
    if (stan.sort[i] && sortPoz[i].dataset.gotowe) return;
    stan.sort[i] = kat; zapisz();
    var poz = sortPoz[i], dobra = kat === SORT[i][1];
    poz.dataset.gotowe = '1';
    $$('button', poz).forEach(function (b) {
      b.disabled = true;
      if (b.dataset.kat === kat) { b.setAttribute('aria-pressed', 'true'); b.classList.add(dobra ? 'dobra' : 'zla'); }
      else if (!dobra) b.classList.add('dobra');
    });
    var fb = el('div', 'fb ' + (dobra ? 'ok' : 'zle'));
    fb.appendChild(el('span', 'werdykt', dobra ? 'Dobrze.' : 'To ' + (SORT[i][1] === CW ? 'ćwiczenie' : 'tylko odsłanianie') + '.'));
    fb.appendChild(el('p', null, SORT[i][2]));
    poz.appendChild(fb);
    var ile = Object.keys(stan.sort).length;
    var traf = Object.keys(stan.sort).filter(function (j) { return stan.sort[j] === SORT[j][1]; }).length;
    sortWynik.textContent = ile < SORT.length ? 'Ocenione: ' + ile + ' z ' + SORT.length + '.'
      : 'Trafione: ' + traf + ' z ' + SORT.length + '. ' + (traf >= 7 ? 'Odróżniasz ćwiczenie od odsłaniania.' : 'Kryterium jest jedno: czy przed zobaczeniem odpowiedzi trzeba sięgnąć do pamięci albo podjąć decyzję.');
  }

  /* ——— e7: decyzje ——— */
  var decyzje = $$('#decyzje .opcja');
  decyzje.forEach(function (b, i) {
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { decyduj(i); });
  });
  function decyduj(i) {
    stan.decyzja = i; zapisz();
    decyzje.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
    var box = $('#decyzja-skutek'); box.innerHTML = '';
    var s = el('div', 'skutek'); s.appendChild(el('p', null, decyzje[i].dataset.skutek));
    s.appendChild(el('p', 'drob', 'Możesz wybrać inną opcję i porównać skutki.'));
    box.appendChild(s);
  }

  /* ——— e8: kalendarz powtórek i model ——— */
  var dniBox = $('#dni'), modelWynik = $('#model-wynik');
  var dniBtn = [];
  for (var d = 0; d <= 14; d++) {
    (function (d) {
      var b = el('button', d === 0 ? 'nauka' : d === 14 ? 'test' : null, String(d));
      b.type = 'button';
      if (d === 0 || d === 14) { b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-label', 'Dzień ' + d + ': ' + (d ? 'test' : 'nauka')); }
      else { b.setAttribute('aria-label', 'Dzień ' + d); b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', function () { przelaczDzien(d); }); }
      dniBox.appendChild(b); dniBtn.push(b);
    })(d);
  }
  function przelaczDzien(d) {
    var i = stan.dni.indexOf(d);
    if (i >= 0) stan.dni.splice(i, 1);
    else if (stan.dni.length >= 3) { modelWynik.textContent = 'Masz już trzy powtórki. Odznacz jeden dzień, żeby wybrać inny.'; return; }
    else stan.dni.push(d);
    stan.dni.sort(function (a, b) { return a - b; }); zapisz();
    rysujModel(true);
  }
  var S0 = 1.5, K = 3, KONIEC = 28;
  function model(powt) { // zwraca funkcję R(t) i punkty powtórek
    var S = S0, tl = 0, kroki = [];
    powt.forEach(function (d) {
      var R = Math.exp(-(d - tl) / S);
      kroki.push({ od: tl, S: S, do: d, R: R });
      S = S * (1 + K * (1 - R)); tl = d;
    });
    kroki.push({ od: tl, S: S, do: Infinity });
    return function (t) {
      for (var i = 0; i < kroki.length; i++) if (t < kroki[i].do || i === kroki.length - 1) return Math.exp(-(t - kroki[i].od) / kroki[i].S);
    };
  }
  function rysujModel(anim) {
    dniBtn.forEach(function (b, d) { if (d && d < 14) b.setAttribute('aria-pressed', stan.dni.indexOf(d) >= 0 ? 'true' : 'false'); });
    var s = $('#model');
    $$('g', s).forEach(function (g) { g.remove(); });
    var n = waski(s), VW = n ? 380 : 760, VH = n ? 300 : 280;
    s.setAttribute('viewBox', '0 0 ' + VW + ' ' + VH); s.classList.toggle('waski', n);
    var L = n ? 58 : 48, P = VW - (n ? 10 : 16), G = 20, D = VH - 44, W = P - L, H = D - G;
    var X = function (t) { return L + t / KONIEC * W; }, Y = function (v) { return D - v * H; };
    var g = svg('g', {}, s);
    svg('rect', { x: X(14), y: G, width: X(KONIEC) - X(14), height: H, fill: 'var(--papier2)' }, g);
    [0, .5, 1].forEach(function (v) {
      svg('line', { 'class': v ? 'siatka' : 'os', x1: L, x2: P, y1: Y(v), y2: Y(v) }, g);
      svg('text', { x: L - 8, y: Y(v) + 4, 'text-anchor': 'end' }, g).textContent = (v * 100) + '%';
    });
    [0, 7, 14, 21, 28].forEach(function (t) {
      svg('text', { x: X(t), y: D + 22, 'text-anchor': t ? (t === KONIEC ? 'end' : 'middle') : 'start' }, g).textContent = t === 14 ? 'test' : (n ? (t === KONIEC ? t + ' dni' : String(t)) : 'dzień ' + t);
    });
    svg('line', { 'class': 'os', x1: X(14), x2: X(14), y1: G, y2: D, 'stroke-dasharray': '5 5' }, g);
    svg('text', { x: X(21), y: G + 18, 'text-anchor': 'middle' }, g).textContent = n ? 'po teście' : 'dwa tygodnie po teście';
    // bez powtórek
    var R0 = model([]), d0 = '';
    for (var t = 0; t <= KONIEC; t += .1) d0 += (t ? ' L' : 'M') + X(t).toFixed(1) + ',' + Y(R0(t)).toFixed(1);
    var p0 = svg('path', { 'class': 'krzywa ind', d: d0, style: 'stroke-width:2;opacity:.45' }, g);
    // z powtórkami
    var R = model(stan.dni), dd = 'M' + X(0) + ',' + Y(1), kropki = [];
    for (t = .05; t <= KONIEC + 1e-9; t += .05) {
      var tt = Math.round(t * 100) / 100;
      if (stan.dni.indexOf(tt) >= 0) { dd += ' L' + X(tt).toFixed(1) + ',' + Y(R(tt - 1e-6)).toFixed(1) + ' L' + X(tt).toFixed(1) + ',' + Y(1).toFixed(1); kropki.push(tt); continue; }
      dd += ' L' + X(tt).toFixed(1) + ',' + Y(R(tt)).toFixed(1);
    }
    var k = svg('path', { 'class': 'krzywa', d: dd, style: 'stroke-width:4' }, g);
    if (anim) animuj(k);
    kropki.forEach(function (t) { svg('circle', { 'class': 'pkt', cx: X(t), cy: Y(1), r: 5 }, g); });
    var r14 = R(14), r28 = R(KONIEC);
    [[14, r14], [KONIEC, r28]].forEach(function (p) {
      svg('circle', { 'class': 'typ-pkt', cx: X(p[0]), cy: Y(p[1]), r: 6 }, g);
      svg('text', { 'class': 'etyk', x: X(p[0]) - 10, y: Y(p[1]) - 12, 'text-anchor': 'end' }, g).textContent = Math.round(p[1] * 100) + '%';
    });
    var opis;
    if (stan.dni.length < 3) {
      opis = stan.dni.length ? 'Wybrane: ' + stan.dni.length + ' z 3. W dniu testu model pokazuje teraz ' + Math.round(r14 * 100) + '%.' : 'Bez powtórek w dniu testu model pokazuje ' + Math.round(r14 * 100) + '%. Wybierz trzy dni.';
    } else {
      opis = 'Powtórki w dniach ' + stan.dni.join(', ') + '. W dniu testu model pokazuje ' + Math.round(r14 * 100) + '%, dwa tygodnie po teście ' + Math.round(r28 * 100) + '%.';
    }
    modelWynik.textContent = opis;
    $('#model-d').textContent = 'Model pamięci w ciągu 28 dni. ' + opis;
  }

  /* ——— e9: wynik quizu i porównanie z początkiem ——— */
  var POPR = { k1: 'b', k2: 'a', k3: 'b' };
  function quizKoniec() {
    var qs = ['k1', 'k2', 'k3', 'k4', 'k5'];
    if (!qs.every(function (q) { return stan.odp[q] != null; })) return;
    var wynik = qs.filter(function (q) { var b = $('.opcja[data-v="' + stan.odp[q] + '"]', grupy[q]); return b && b.dataset.ok === '1'; }).length;
    $('#wynik-quiz').textContent = wynik + '/5';
    var por = $('#porownanie'); por.textContent = '';
    [1, 2, 3].forEach(function (n) {
      var w = el('div');
      w.appendChild(el('span', 'n', String(n)));
      w.appendChild(el('span', null, $('#k' + n + '-h').textContent.replace(/^\d+\.\s*/, '')));
      var p = stan.odp['p' + n], k = stan.odp['k' + n];
      var a = el('span', 'znak ' + (p == null ? 'brak' : p === POPR['k' + n] ? 'ok' : 'zle'), 'Na początku: ' + (p == null ? 'bez odpowiedzi' : p === POPR['k' + n] ? 'dobrze' : 'źle'));
      var b = el('span', 'znak ' + (k === POPR['k' + n] ? 'ok' : 'zle'), 'Teraz: ' + (k === POPR['k' + n] ? 'dobrze' : 'źle'));
      w.appendChild(a); w.appendChild(b); por.appendChild(w);
    });
    $('#porownanie-blok').hidden = false;
  }

  var szerPop = innerWidth, tRes;
  window.addEventListener('resize', function () {
    clearTimeout(tRes);
    tRes = setTimeout(function () {
      if ((szerPop < 700) === (innerWidth < 700) && Math.abs(szerPop - innerWidth) < 200) return;
      szerPop = innerWidth;
      if (!$('#krzywa-wynik').hidden) rysujKrzywa();
      rysujModel(false);
    }, 200);
  });

  /* ——— odtworzenie stanu ——— */
  Object.keys(stan.odp).forEach(function (q) { wybierz(q, stan.odp[q], true); });
  pretestStan();
  if (stan.zgad != null) pokazKrzywa(true);
  Object.keys(stan.sort).forEach(function (i) { var kat = stan.sort[i]; delete stan.sort[i]; ocen(+i, kat); });
  if (stan.decyzja != null) decyduj(stan.decyzja);
  rysujModel(false);

  var start = /^#e(\d+)$/.exec(location.hash);
  pokaz(start && +start[1] - 1 <= stan.max ? +start[1] - 1 : stan.e, false);
})();
