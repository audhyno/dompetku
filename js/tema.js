// Terapkan tema sebelum halaman digambar supaya tidak berkedip
(function () {
  try {
    var t = localStorage.getItem('dompetku-tema') || 'auto';
    var gelap = t === 'gelap' || (t === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.tema = gelap ? 'gelap' : 'terang';
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', gelap ? '#0d1117' : '#f5f7f6');
  } catch { /* abaikan */ }
})();
