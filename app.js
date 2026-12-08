// WERSJA 1 (strona /cennik/od-budzetu/): kalkulator "od budżetu". Liczby z 00_decyzje/CENNIK-SZCZEGOLOWY.md.
// Cena zależy od zakresu, nie od długości kursu. Tryb 96 h / 24 h = mniejszy zakres za tę samą kwotę.
(function () {
  var suwak = document.getElementById('kwota');
  var wartosc = document.getElementById('kwota-wartosc');
  var wynik = document.getElementById('wynik');
  if (!suwak || !wynik) return;

  var OPRACOWANIE = 4000, RABAT_EDU = 0.85;
  var POZIOMY = [
    { od: 0, tytul: 'Kurs w podstawowej formie', termin: 'ok. 2 tygodni',
      lista: ['ekrany z interakcjami i quiz z informacją zwrotną', 'lektor do całego kursu', 'grafiki przygotowane do kursu', '1 format, 1 runda poprawek'],
      dodatki: [] },
    { od: 10000, tytul: 'Kurs z lektorem i grą', termin: 'ok. 2 tygodni',
      lista: ['ekrany z interakcjami i quiz z informacją zwrotną', 'lektor do całego kursu, grafiki przygotowane do kursu', 'jedna gra edukacyjna', '1 format, 1 runda poprawek'],
      dodatki: [['druga gra', 1500], ['scenariusz decyzyjny', 1500], ['film z lektorem i napisami, ok. 3 minut', 1200], ['wdrożenie w Twoim Moodle', 1500], ['trzecia gra', 1500], ['dodatkowy format', 500]] },
    { od: 20000, tytul: 'Kurs z wideo', termin: '3–4 tygodnie',
      lista: ['treść z Twoich materiałów albo opracowana przez nas od zera', 'do 3 gier i scenariusze decyzyjne', 'filmy z lektorem i napisami, do 3 minut', '2 formaty, 2 rundy poprawek'],
      dodatki: [['wdrożenie w Twoim Moodle', 1500], ['kolejne 3 minuty filmu', 1200], ['czwarta gra', 1500], ['audyt ekspercki dostępności', 4000], ['piąta gra', 1500], ['kolejne 3 minuty filmu', 1200]] },
    { od: 35000, tytul: 'Kurs premium', termin: '4–6 tygodni',
      lista: ['do 5 rozbudowanych gier, filmy do 6 minut', 'jedna wersja językowa w cenie', 'wdrożenie w Twoim Moodle', '2 rundy poprawek i mała poprawka końcowa'],
      dodatki: [['audyt ekspercki dostępności', 4000], ['opieka nad kursem przez rok', 24000], ['kolejne 3 minuty filmu', 1200], ['druga wersja językowa', 8000]] },
    { od: 55000, tytul: 'Projekt kompleksowy', termin: 'według harmonogramu',
      lista: ['seria kursów albo przejęcie projektu po innym wykonawcy (budujemy od nowa)', 'Moodle od zera albo dopasowany do firmy', 'liczba gier i filmów według projektu', 'harmonogram prac'],
      dodatki: [] }
  ];
  var TRYBY = {
    spokojnie: { nazwa: 'tryb spokojny', mnoznik: 1 },
    '96': { nazwa: 'tryb pilny: 96 godzin', mnoznik: 0.7 },
    '24': { nazwa: 'ekspres: 24 godziny', mnoznik: 0.4 }
  };

  function zl(n) { return n.toLocaleString('pl-PL', { useGrouping: 'always' }) + ' zł'; }
  function wybrane(nazwa, dom) { return (document.querySelector('input[name="' + nazwa + '"]:checked') || {}).value || dom; }
  function poziomDla(k) { var p = POZIOMY[0]; for (var i = 0; i < POZIOMY.length; i++) if (k >= POZIOMY[i].od) p = POZIOMY[i]; return p; }
  function zaokr(n) { return Math.round(n / 500) * 500; }

  function licz() {
    var kwota = parseInt(suwak.value, 10);
    wartosc.textContent = zl(kwota);
    suwak.setAttribute('aria-valuetext', zl(kwota));
    var trybKey = wybrane('tryb', 'spokojnie'), material = wybrane('material', 'materialy'), klient = wybrane('klient', 'firma');
    var uwagi = [];
    if (material === 'temat' && trybKey === '24') { trybKey = '96'; uwagi.push('W 24 godziny potrzebujemy choć szkicu materiałów. Z samego tematu zrobimy kurs w 96 godzin, wynik poniżej.'); }
    var tryb = TRYBY[trybKey];

    var wart = klient === 'edukacja' ? zaokr(kwota / RABAT_EDU) : kwota;
    if (klient === 'edukacja') uwagi.push('Z rabatem 15% Twój budżet odpowiada zakresowi za ' + zl(wart) + '.');

    if (material === 'temat') {
      if (wart < 20000) { wart -= OPRACOWANIE; uwagi.push('Opracowanie treści od zera (od ' + zl(OPRACOWANIE) + ') mieści się w tym budżecie.'); }
      else uwagi.push('Opracowanie treści od zera jest w cenie tego poziomu.');
    }

    var zakres = wart * tryb.mnoznik, czesciowo = false;
    if (trybKey === '96' && zakres > 20000) { czesciowo = true; zakres = wart; uwagi.push('W 96 godzin oddamy pierwszą część kursu, resztę według harmonogramu.'); }
    if (trybKey === '24' && zakres > 10000) { zakres = 10000; uwagi.push('W 24 godziny oddamy pierwszy kurs albo moduł. Resztę budżetu przeznaczymy na rozbudowę według harmonogramu.'); }

    var p = poziomDla(zakres);
    var lista = p.lista.slice();
    if (trybKey === '24' && p.od === 0) lista = ['ekrany z interakcjami i quiz z informacją zwrotną', 'grafiki z Twoich materiałów', 'lektor, jeśli zaakceptujesz tekst w ciągu 2 godzin', '1 format, 1 runda poprawek'];

    var dodane = [];
    if (trybKey === 'spokojnie') {
      var reszta = zakres - p.od;
      p.dodatki.forEach(function (d) { if (reszta >= d[1]) { dodane.push(d[0]); reszta -= d[1]; } });
    }

    var termin = trybKey === '96' ? (czesciowo ? 'pierwsza część w 4 dni robocze' : '4 dni robocze')
      : trybKey === '24' ? '24 godziny w zarezerwowanym terminie' : p.termin;
    var platnosc = trybKey === '24' ? '100% z góry'
      : kwota >= 35000 ? 'w transzach według harmonogramu'
      : klient === 'edukacja' ? 'instytucje publiczne: faktura po odbiorze; pozostali: zaliczka 50%' : 'zaliczka 50%, reszta po odbiorze';

    var html = '<h3>' + p.tytul + '</h3>' +
      '<p class="meta">budżet ' + zl(kwota) + ' · ' + tryb.nazwa + '</p>' +
      '<ul>' + lista.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
      (dodane.length ? '<p><strong>Z reszty budżetu:</strong> ' + dodane.join(', ') + '.</p>' : '') +
      '<dl class="wynik-dane"><dt>Termin</dt><dd>' + termin + '</dd></dd></dl>' +
      (uwagi.length ? '<ul class="wynik-uwagi">' + uwagi.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : '') +
      '<a class="btn btn-glowny" href="mailto:maciek@pfim.pl?subject=' +
      encodeURIComponent('Pogotowie e-learningowe: budżet ' + zl(kwota) + ', ' + tryb.nazwa) +
      '&body=' + encodeURIComponent('Budżet netto: ' + zl(kwota) + '\nTermin: ' + tryb.nazwa + '\nMateriały: ' + (material === 'temat' ? 'tylko temat' : 'mam materiały') + '\nZamawia: ' + (klient === 'edukacja' ? 'edukacja / NGO' : 'firma') + '\nTemat kursu: ') +
      '">Zapytaj o ten zakres</a>';
    wynik.innerHTML = html;
  }

  suwak.addEventListener('input', licz);
  document.querySelectorAll('#budzet input[type="radio"]').forEach(function (r) { r.addEventListener('change', licz); });
  licz();
})();

// Kalkulator "zaznacz, co chcesz" (od 04.12 wieczór). Liczby z 00_decyzje/CENNIK-SZCZEGOLOWY.md, sekcja "Kalkulator wyboru".
// Każdy element ma widełki [od, do]. Wynik = suma widełek, zaokrąglona do 500 zł. Wynik nie jest ofertą.
(function () {
  var form = document.getElementById('konfigurator');
  var wynik = document.getElementById('wynik');
  if (!form || !wynik) return;

  // Od 05.12 (Maciek): podstawa od czasu nauki uczestnika, skalibrowana do realnych kursów i obniżona o ok. 20%.
  var PODSTAWA = { h1: [12500, 15000], h3: [20000, 32500], h6: [35000, 60000], h10: [60000, 100000], h15: [100000, 150000], niewiem: [20000, 60000] };   // 08.12: +25%
  var SKALA = { h1: 1, h3: 1.5, h6: 2.5, h10: 4, h15: 6, niewiem: 2 };          // opracowanie treści rośnie z ilością
  var MATERIAL = { gotowe: [0, 0], szkic: [1000, 3000], temat: [4000, 6000] };
  var GRA = [2000, 2500], MINUTA = [500, 600], JEZYK = [0.4, 0.4], RABAT_EDU = 0.85;
  var EXTRA = {
    scenariusz: ['scenariusz decyzyjny', [1500, 3000]],
    test: ['test końcowy z zaliczeniem', [800, 1500]],
    certyfikat: ['zaświadczenie o ukończeniu', [300, 600]],
    pdf: ['materiały do pobrania', [500, 1000]]
  };
  var WDROZENIE = [1500, 2000], STRONA = [1000, 2000];   // STRONA: kurs na stronie klienta, bez platformy [P]
  var NAZWY = {
    material: { gotowe: 'gotowe materiały', szkic: 'notatki albo szkic', temat: 'tylko temat' },
    ilosc: { h1: 'do 1 godziny nauki', h3: '1–3 godziny nauki', h6: '3–6 godzin nauki', h10: '6–10 godzin nauki', h15: '10–15 godzin nauki', niewiem: 'czas nauki: nie wiem' },
    platforma: { sam: 'wgram kurs sam', wdrozenie: 'wdrożenie w moim Moodle', strona: 'kurs na mojej stronie, bez platformy', brak: 'chcę własną platformę Moodle', niewiem: 'platforma: nie wiem' },
    tryb: { spokojnie: 'termin spokojny', '96': 'termin 96 godzin', '24': 'termin 24 godziny' },
    klient: { firma: 'firma', edukacja: 'edukacja / NGO' },
    jezyk: { '1': 'po polsku', '2': 'polski + 1 język', '3': 'więcej języków' }
  };

  function zl(n) { return n.toLocaleString('pl-PL', { useGrouping: 'always' }) + ' zł'; }
  function wyb(n) { return (form.querySelector('input[name="' + n + '"]:checked') || {}).value; }
  function liczba(n) { return n.toLocaleString('pl-PL', { useGrouping: 'always' }); }
  function widelki(a) { return a[0] === a[1] ? zl(a[0]) : liczba(a[0]) + '–' + zl(a[1]); }
  function dodaj(s, a, k) { k = k || 1; s[0] += a[0] * k; s[1] += a[1] * k; }
  function li(x) { return '<li>' + x + '</li>'; }

  // Od 07.12: warianty zamiast liczenia gier i minut. Laik wybiera prosty / standard / bogaty; „dobiorę sam” odsłania szczegóły.
  // Skład wariantu rośnie z czasem nauki (gry mniej więcej co godzinę nauki w standardzie). Kwoty [P].
  var WARIANTY = {
    prosty:   { nazwa: 'Prosty', gry: {}, film: {}, extra: [] },
    standard: { nazwa: 'Standard', gry: { h1: 1, h3: 2, h6: 3, h10: 4, h15: 6, niewiem: 2 }, film: {}, extra: ['test', 'certyfikat'] },
    bogaty:   { nazwa: 'Bogaty', gry: { h1: 2, h3: 3, h6: 5, h10: 8, h15: 10, niewiem: 3 }, film: { h1: 3, h3: 3, h6: 6, h10: 6, h15: 10, niewiem: 3 }, extra: ['test', 'certyfikat', 'scenariusz', 'pdf'] }
  };
  var wlasne = document.getElementById('wlasne');

  function wycen(p) {
    var material = p.material, ilosc = p.ilosc, gry = p.gry, film = p.film, extra = p.extra,
      jezyk = p.jezyk, platforma = p.platforma, tryb = p.tryb, klient = p.klient;
    var suma = [0, 0], pozycje = [], osobno = [], uwagi = [];
    var tempTemat = (tryb === '24' && material === 'temat');   // z samego tematu najkrócej 96 h: liczymy jak 96 h
    if (tempTemat) tryb = '96';

    dodaj(suma, PODSTAWA[ilosc]);
    pozycje.push(['Kurs: ekrany z ćwiczeniami, quiz, lektor, ilustracje (' + NAZWY.ilosc[ilosc] + ')', PODSTAWA[ilosc]]);
    if (material !== 'gotowe') {
      var m = [Math.round(MATERIAL[material][0] * SKALA[ilosc]), Math.round(MATERIAL[material][1] * SKALA[ilosc])];
      dodaj(suma, m);
      pozycje.push([material === 'temat' ? 'Opracowanie treści od zera' : 'Uporządkowanie i uzupełnienie materiałów', m]);
    }
    if (gry) { var g = [GRA[0] * gry, GRA[1] * gry]; dodaj(suma, g); pozycje.push(['Gry edukacyjne: ' + gry, g]); }
    if (film) { var f = [MINUTA[0] * film, MINUTA[1] * film]; dodaj(suma, f); pozycje.push(['Film z lektorem i napisami: ' + film + ' min', f]); }
    extra.forEach(function (e) {
      var k = (e === 'scenariusz' && p.scenariusze) ? p.scenariusze : 1;
      var w = [EXTRA[e][1][0] * k, EXTRA[e][1][1] * k];
      dodaj(suma, w); pozycje.push([(k > 1 ? 'Scenariusze decyzyjne: ' + k : EXTRA[e][0].charAt(0).toUpperCase() + EXTRA[e][0].slice(1)), w]);
    });
    if (jezyk === '2') {
      var j = [Math.round(suma[0] * JEZYK[0]), Math.round(suma[1] * JEZYK[1])];
      dodaj(suma, j); pozycje.push(['Druga wersja językowa', j]);
    }
    if (jezyk === '3') osobno.push('kolejne wersje językowe');
    if (platforma === 'wdrozenie') { dodaj(suma, WDROZENIE); pozycje.push(['Wgranie i ustawienie w Twoim Moodle', WDROZENIE]); }
    if (platforma === 'strona') {
      dodaj(suma, STRONA); pozycje.push(['Przygotowanie kursu do działania na Twojej stronie', STRONA]);
      uwagi.push('Bez platformy kurs działa na Twojej stronie, ale wyniki uczestników nigdzie się nie zapisują. Jeśli musisz rozliczyć, kto ukończył kurs, potrzebujesz Moodle.');
      if (extra.indexOf('test') > -1 || extra.indexOf('certyfikat') > -1) uwagi.push('Test z zaliczeniem i zaświadczenie zadziałają na stronie, ale bez zapisu wyników. Pełną ewidencję daje dopiero platforma.');
    }
    if (platforma === 'brak') osobno.push('przygotowanie platformy Moodle');
    if (platforma === 'niewiem') uwagi.push('Platformę dobierzemy w wycenie. Jeśli jej nie masz, przygotowanie Moodle wycenimy osobno.');
    if (ilosc === 'niewiem') uwagi.push('Nie znamy długości kursu, więc widełki są szersze. Zawęzimy je, kiedy zobaczymy materiały.');
    if (ilosc === 'h10' || ilosc === 'h15') uwagi.push('Przy długim kursie cenę podamy dokładnie po obejrzeniu materiałów.');

    // Dopłata za pilny termin (decyzja Maćka 04.12): 96 h +30%, 24 h +50%. Kwoty [P].
    var baza = suma.slice();   // bez dopłaty i rabatu: od niej zależy termin
    var DOPLATA = { '96': [0.3, '96 godzin, +30%'], '24': [0.5, '24 godziny, +50%'] };
    if (DOPLATA[tryb]) {
      var dp = [Math.round(suma[0] * DOPLATA[tryb][0]), Math.round(suma[1] * DOPLATA[tryb][0])];
      dodaj(suma, dp); pozycje.push(['Dopłata za pilny termin (' + DOPLATA[tryb][1] + ')', dp]);
    }
    if (suma[0] < 10000) { suma[1] = Math.max(suma[1], 10000); suma[0] = 10000; }   // minimum 10 tys. przed rabatem
    if (klient === 'edukacja') { suma = [suma[0] * RABAT_EDU, suma[1] * RABAT_EDU]; uwagi.push('Cena uwzględnia rabat 15% dla edukacji i organizacji pozarządowych.'); }
    var od = Math.floor(suma[0] / 500) * 500, dok = Math.max(od, Math.ceil(suma[1] / 500) * 500);
    var bdok = Math.ceil(baza[1] / 500) * 500;
    if (tempTemat) uwagi.push('Z samego tematu nie zdążymy w 24 godziny. Najkrótszy możliwy termin to 96 godzin i dla niego podajemy cenę.');

    var termin;
    if (tryb === 'spokojnie') termin = bdok <= 15000 ? 'ok. 2 tygodni' : bdok <= 30000 ? '3–4 tygodnie' : bdok <= 50000 ? '4–6 tygodni' : 'według harmonogramu';
    else if (tryb === '96') {
      termin = '4 dni robocze od startu';
      if (bdok > 20000 || film >= 6 || gry >= 3) uwagi.push('W 96 godzin oddamy najważniejszą część kursu. Resztę dokończymy w zwykłym terminie.');
    } else {
      termin = '24 godziny w zarezerwowanym terminie';
      uwagi.push('W 24 godziny zrobimy wersję podstawową: ekrany, quiz i lektor. Gry, filmy i dodatki dokończymy później.');
    }
    if (bdok > 60000) uwagi.push('To duży projekt. Przygotujemy dla niego harmonogram i indywidualną wycenę.');
    return { od: od, dok: dok, pozycje: pozycje, osobno: osobno, uwagi: uwagi, termin: termin };
  }

  function parametry(wariant) {
    var p = { material: wyb('material'), ilosc: wyb('ilosc'), jezyk: wyb('jezyk'), platforma: wyb('platforma'), tryb: wyb('tryb'), klient: wyb('klient') };
    if (wariant === 'wlasny') {
      p.gry = +wyb('gry'); p.film = +wyb('film');
      p.extra = [].map.call(form.querySelectorAll('input[name="extra"]:checked'), function (e) { return e.value; });
    } else {
      var w = WARIANTY[wariant];
      p.gry = w.gry[p.ilosc] || 0; p.film = w.film[p.ilosc] || 0; p.extra = w.extra.slice();
      p.scenariusze = (p.ilosc === 'h10' || p.ilosc === 'h15') ? 2 : 1;
    }
    return p;
  }

  function licz() {
    var wariant = wyb('wariant') || 'standard';
    if (wlasne) wlasne.hidden = wariant !== 'wlasny';
    // ceny przy każdym wariancie, żeby było widać różnicę bez klikania
    Object.keys(WARIANTY).forEach(function (k) {
      var el = document.getElementById('cena-' + k);
      if (el) { var r = wycen(parametry(k)); el.textContent = widelki([r.od, r.dok]); }
    });
    var p = parametry(wariant), r = wycen(p);
    var nazwaW = wariant === 'wlasny' ? 'własny wybór' : 'wariant ' + WARIANTY[wariant].nazwa.toLowerCase();
    var podsumowanie = [nazwaW, NAZWY.material[p.material], NAZWY.ilosc[p.ilosc], 'gry: ' + p.gry, 'film: ' + (p.film ? p.film + ' min' : 'bez'),
      p.extra.map(function (e) { return EXTRA[e][0]; }).join(', ') || 'bez dodatków', NAZWY.jezyk[p.jezyk], NAZWY.platforma[p.platforma], NAZWY.tryb[p.tryb], NAZWY.klient[p.klient]];

    wynik.innerHTML = '<h3>Orientacyjnie: ' + widelki([r.od, r.dok]) + ' netto</h3>' +
      '<p class="meta">' + nazwaW + ' · orientacyjnie, nie jest to oferta</p>' +
      '<ul class="wynik-pozycje">' + r.pozycje.map(function (x) { return '<li><span>' + x[0] + '</span> <span class="kw">' + widelki(x[1]) + '</span></li>'; }).join('') + '</ul>' +
      (r.osobno.length ? '<p><strong>Wycenimy osobno:</strong> ' + r.osobno.join(', ') + '.</p>' : '') +
      '<dl class="wynik-dane"><dt>Termin</dt><dd>' + r.termin + '</dd></dl>' +
      (r.uwagi.length ? '<ul class="wynik-uwagi">' + r.uwagi.map(li).join('') + '</ul>' : '') +
      '<p class="wynik-zastrz">Dokładną cenę podamy w pisemnej wycenie, po obejrzeniu materiałów.</p>' +
      '<a class="btn btn-glowny" href="mailto:maciek@pfim.pl?subject=' + encodeURIComponent('Pogotowie e-learningowe: zapytanie o wycenę') +
      '&body=' + encodeURIComponent('Wybrałem/am w kalkulatorze:\n- ' + podsumowanie.join('\n- ') + '\n\nCena z kalkulatora: ' + widelki([r.od, r.dok]) + ' netto\n\nTemat kursu:\nDla kogo:\nMateriały (link albo załącznik):\n') +
      '">Poproś o dokładną wycenę</a>';
  }
  form.addEventListener('change', licz);
  licz();
})();

// Formularz kontaktowy: składa wiadomość mailto, nic nie wysyła ani nie zapisuje.
(function () {
  var f = document.getElementById('zgloszenie');
  if (!f) return;
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var blad = document.getElementById('f-blad'), temat = f.temat.value.trim();
    if (!temat) { blad.hidden = false; f.temat.setAttribute('aria-invalid', 'true'); f.temat.focus(); return; }
    blad.hidden = true; f.temat.removeAttribute('aria-invalid');
    var tresc = 'Temat kursu: ' + temat + '\nBudżet netto: ' + (f.budzet.value || 'do ustalenia') +
      '\nNa kiedy: ' + (f.termin.value || 'do ustalenia') + '\nGdzie ma działać: ' + f.gdzie.value +
      '\nCo już mam: ' + f.co.value + (f.uwagi.value ? '\n\nUwagi: ' + f.uwagi.value : '');
    window.location.href = 'mailto:maciek@pfim.pl?subject=' + encodeURIComponent('Pogotowie e-learningowe: ' + temat) +
      '&body=' + encodeURIComponent(tresc);
  });
})();

// Test „Czy Twój kurs przejdzie odbiór?” — próbka interakcji na stronie głównej.
(function () {
  var f = document.getElementById('test-odbioru'), box = document.getElementById('test-pytania');
  if (!f || !box) return;
  var P = [
    ['Czy kurs zapisuje, kto go ukończył i z jakim wynikiem?', 'Grantodawca zwykle chce raportu z postępów. Bez niego trudno wykazać wskaźnik.', 'Raport postępów'],
    ['Czy cały kurs da się przejść samą klawiaturą, bez myszy?', 'To jeden z podstawowych warunków dostępności. Osoby niewidome i z niepełnosprawnością ruchową nie używają myszy.', 'Klawiatura'],
    ['Czy filmy i nagrania mają napisy albo transkrypcję?', 'Bez napisów kurs jest niedostępny dla osób niesłyszących, a to częsty powód uwag przy odbiorze.', 'Napisy'],
    ['Czy masz prawa do kursu i wiesz, kto go poprawi?', 'Bez praw nie udzielisz licencji, której wymaga projekt. Bez wykonawcy, który zna kurs, każda poprawka zaczyna się od zera.', 'Prawa i poprawki'],
    ['Czy kurs wygodnie działa na telefonie?', 'Duża część uczestników uczy się na telefonie. Jeśli kurs się na nim rozsypuje, część z nich go porzuci.', 'Telefon']
  ];
  box.innerHTML = P.map(function (p, i) {
    var n = 'q' + i;
    return '<fieldset class="test-pyt"><legend>' + (i + 1) + '. ' + p[0] + '</legend><div class="test-opcje">' +
      ['tak', 'nie', 'nie wiem'].map(function (o) {
        return '<label><input type="radio" name="' + n + '" value="' + o + '"> ' + o + '</label>';
      }).join('') + '</div></fieldset>';
  }).join('');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = 0, braki = [], puste = 0;
    P.forEach(function (p, i) {
      var z = f.querySelector('input[name="q' + i + '"]:checked');
      if (!z) { puste++; return; }
      if (z.value === 'tak') ok++; else braki.push('<strong>' + p[2] + ':</strong> ' + p[1]);
    });
    var w = document.getElementById('test-wynik');
    if (puste) { w.innerHTML = '<p><strong>Odpowiedz na wszystkie pytania</strong> (brakuje: ' + puste + ').</p>'; return; }
    var html = '<p class="test-ocena">Wynik: ' + ok + ' z 5</p>';
    if (ok === 5) html += '<p>Twój kurs jest na dobrej drodze. Jeśli chcesz mieć pewność, zrobimy test dostępności z raportem.</p>';
    else html += '<p>Do poprawy przed odbiorem:</p><ul>' + braki.map(function (b) { return '<li>' + b + '</li>'; }).join('') + '</ul>' +
      '<p>Każdą z tych rzeczy zapewniamy w kursach, które robimy.</p>';
    html += '<a class="btn btn-drugi" href="/kontakt/">Porozmawiajmy o Twoim kursie</a>';
    w.innerHTML = html;
  });
})();

// WERSJA 3 (strona /cennik/prosty/, od 07.12): czas nauki × wariant. Ceny "od" = dolne widełki wersji 2 (gotowe materiały). Kwoty [P].
(function () {
  var f = document.getElementById('prosty-kalk');
  if (!f) return;
  var CENY = [[12500, 15500, 21000], [20000, 25000, 30500], [35000, 42000, 51000], [60000, 69000, 84000], [100000, 112500, 129500]];  // 08.12: +25% (Maciek: podnosimy ceny; cofnięta obniżka −20%)
  function w(n) { return +(f.querySelector('input[name="' + n + '"]:checked') || {}).value; }
  function licz() {
    var h = w('pk-czas'), m = w('pk-tryb');
    for (var i = 0; i < 3; i++) {
      var v = Math.round(CENY[h][i] * m / 500) * 500;
      document.getElementById('pk-' + i).textContent = 'od ' + v.toLocaleString('pl-PL', { useGrouping: 'always' }) + ' zł';
    }
  }
  f.addEventListener('change', licz);
  licz();
})();
