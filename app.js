// Kalkulator "od budżetu". Cena zależy od pracy i wartości, nie od długości kursu
// (decyzja Maćka 17.11.2026: krótki kurs bywa droższy niż długi; przejęcie = budowa od nowa).
(function () {
  var suwak = document.getElementById('kwota');
  var wartosc = document.getElementById('kwota-wartosc');
  var wynik = document.getElementById('wynik');
  if (!suwak || !wynik) return;

  var PROGI = [
    { od: 3000, tytul: 'Pojedynczy element',
      lista: ['film z lektorem i napisami albo gra edukacyjna albo nagrania lektora', 'albo mikrolekcja z gotowego, krótkiego materiału', 'gotowe do wstawienia w Twój kurs'] },
    { od: 5000, tytul: 'Prosty kurs z Twoich materiałów',
      lista: ['ekrany z interakcjami i quiz z informacją zwrotną', 'na platformę e-learningową albo na Twoją stronę', 'raport z automatycznego testu dostępności'] },
    { od: 10000, tytul: 'Kurs z lektorem i grą',
      lista: ['lektor, grafiki, gra edukacyjna', 'sprawdzony na platformie', 'raport z automatycznego testu dostępności i pakiet do odbioru'] },
    { od: 20000, tytul: 'Kurs z wideo',
      lista: ['filmy, scenariusze decyzyjne, kilka gier', 'nagrania lektora i napisy', 'treść od zera po naszej stronie: Ty podajesz temat'] },
    { od: 35000, tytul: 'Kurs premium',
      lista: ['wideo, wersje językowe, rozbudowane gry', 'audyt ekspercki dostępności jako opcja', 'wdrożenie w Moodle'] },
    { od: 55000, tytul: 'Projekt kompleksowy',
      lista: ['seria kursów albo przejęcie projektu po wykonawcy (budujemy od nowa)', 'Moodle od zera albo dopasowany do firmy', 'harmonogram i zakres ustalamy indywidualnie'] }
  ];
  var TRYBY = {
    spokojnie: { nazwa: 'tryb spokojny' },
    '96': { nazwa: 'tryb pilny: 96 godzin' },
    '24': { nazwa: 'ekspres: 24 godziny' }
  };

  function zl(n) { return n.toLocaleString('pl-PL', { useGrouping: 'always' }) + ' zł'; }

  function licz() {
    var kwota = parseInt(suwak.value, 10);
    var trybKey = (document.querySelector('input[name="tryb"]:checked') || {}).value || 'spokojnie';
    var tryb = TRYBY[trybKey];
    var prog = PROGI[0];
    for (var i = 0; i < PROGI.length; i++) if (kwota >= PROGI[i].od) prog = PROGI[i];

    wartosc.textContent = zl(kwota);
    suwak.setAttribute('aria-valuetext', zl(kwota));

    var lista = prog.lista.slice();
    if (trybKey === '96') {
      lista = ['ten sam budżet, prostsza forma: mniej elementów niż w trybie spokojnym', lista[0], 'brakujące materiały i treść przygotujemy sami'];
    } else if (trybKey === '24') {
      lista = ['ten sam budżet, forma, którą da się dobrze zrobić w dobę', 'termin rezerwujemy z wyprzedzeniem', 'braki w materiałach uzupełnimy, potrzebujemy tylko szybkich decyzji'];
    }
    var html = '<h3>' + prog.tytul + '</h3>' +
      '<p class="meta">budżet ' + zl(kwota) + ' · ' + tryb.nazwa + '</p>' +
      '<ul>' + lista.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
      '<a class="btn btn-glowny" href="mailto:maciek@pfim.pl?subject=' +
      encodeURIComponent('Pogotowie e-learningowe: budżet ' + zl(kwota) + ', ' + tryb.nazwa) +
      '">Zapytaj o ten zakres</a>';
    wynik.innerHTML = html;
  }

  suwak.addEventListener('input', licz);
  document.querySelectorAll('input[name="tryb"]').forEach(function (r) { r.addEventListener('change', licz); });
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
