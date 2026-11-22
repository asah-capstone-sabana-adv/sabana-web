(function () {
  try {
    var pref = localStorage.getItem('sabana_theme') || 'dark';
    var isDark =
      pref === 'dark' ||
      (pref === 'system' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    var resolved = isDark ? 'dark' : 'light';
    document.documentElement.dataset.theme = resolved;
    if (isDark) document.documentElement.classList.add('dark');
    document.documentElement.style.colorScheme = resolved;
  } catch (e) {
    // Ignore storage access errors in restricted contexts
  }
})();
