// Menu na telefonie: przycisk z aria-expanded. Bez JS menu jest zawsze widoczne.
document.documentElement.classList.add('js');
(function () {
  var b = document.querySelector('.menu-przycisk'), m = document.getElementById('menu-glowne');
  if (!b || !m) return;
  b.addEventListener('click', function () {
    var o = b.getAttribute('aria-expanded') === 'true';
    b.setAttribute('aria-expanded', String(!o)); m.classList.toggle('otwarte', !o);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && b.getAttribute('aria-expanded') === 'true') { b.click(); b.focus(); }
  });
})();
