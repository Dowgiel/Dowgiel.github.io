// Kalkulator "od budżetu". Liczby z 00_decyzje/CENNIK-SZCZEGOLOWY.md.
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
      dodatki: [['audyt ekspercki dostępności', 4000], ['opieka nad kursem przez rok', 4800], ['kolejne 3 minuty filmu', 1200], ['druga wersja językowa', 8000]] },
    { od: 55000, tytul: 'Projekt kompleksowy', termin: 'według harmonogramu',
      lista: ['seria kursów albo przejęcie projektu po innym wykonawcy (budujemy od nowa)', 'Moodle od zera albo dopasowany do firmy', 'liczba gier i filmów według projektu', 'harmonogram i płatność w transzach'],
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

    // 1. Rabat: ten sam budżet = większy zakres.
    var wart = klient === 'edukacja' ? zaokr(kwota / RABAT_EDU) : kwota;
    if (klient === 'edukacja') uwagi.push('Z rabatem 15% Twój budżet odpowiada zakresowi za ' + zl(wart) + '.');

    // 2. Tylko temat: poniżej 20 tys. opracowanie treści zjada część budżetu.
    if (material === 'temat') {
      if (wart < 20000) { wart -= OPRACOWANIE; uwagi.push('Opracowanie treści od zera (od ' + zl(OPRACOWANIE) + ') mieści się w tym budżecie.'); }
      else uwagi.push('Opracowanie treści od zera jest w cenie tego poziomu.');
    }

    // 3. Tryb: mniejszy zakres za tę samą kwotę.
    var zakres = wart * tryb.mnoznik, czesciowo = false;
    if (trybKey === '96' && zakres > 20000) { czesciowo = true; zakres = wart; uwagi.push('W 96 godzin oddamy pierwszą część kursu, resztę według harmonogramu.'); }
    if (trybKey === '24' && zakres > 10000) { zakres = 10000; uwagi.push('W 24 godziny oddamy pierwszy kurs albo moduł. Resztę budżetu przeznaczymy na rozbudowę według harmonogramu.'); }

    var p = poziomDla(zakres);
    var lista = p.lista.slice();
    if (trybKey === '24' && p.od === 0) lista = ['ekrany z interakcjami i quiz z informacją zwrotną', 'grafiki z Twoich materiałów', 'lektor, jeśli zaakceptujesz tekst w ciągu 2 godzin', '1 format, 1 runda poprawek'];

    // 4. Reszta budżetu ponad próg poziomu idzie w dodatki (tylko tryb spokojny).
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
      '<dl class="wynik-dane"><dt>Termin</dt><dd>' + termin + '</dd><dt>Płatność</dt><dd>' + platnosc + '</dd><dt>Zawsze w cenie</dt><dd>test w Moodle, raport dostępności, gwarancja 12 miesięcy</dd></dl>' +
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
    ['Czy masz pliki źródłowe i prawa do kursu?', 'Bez nich nie poprawisz kursu po odejściu wykonawcy i nie udzielisz licencji, której wymaga projekt.', 'Pliki i prawa'],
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
