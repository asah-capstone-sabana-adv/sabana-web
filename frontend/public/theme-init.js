(function () {
  try {
    var darkMigrated = localStorage.getItem('sabana_default_dark_v1') === '1';
    var rawStyle = localStorage.getItem('sabana_style_preset');
    var stylePreset = 'sabana-dark';
    if (!darkMigrated) {
      localStorage.setItem('sabana_style_preset', 'sabana-dark');
      localStorage.setItem('sabana_theme', 'dark');
      localStorage.setItem('sabana_default_dark_v1', '1');
    } else if (
      rawStyle === 'sabana-light' ||
      rawStyle === 'apple-ios' ||
      rawStyle === 'mountain-glass'
    ) {
      stylePreset = 'sabana-light';
    }
    document.documentElement.dataset.style = stylePreset;

    var isDark = stylePreset === 'sabana-dark';
    var resolved = isDark ? 'dark' : 'light';
    document.documentElement.dataset.theme = resolved;
    if (isDark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    document.documentElement.style.colorScheme = resolved;

    var themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', isDark ? '#09110F' : '#F2F5F2');
    }
  } catch (e) {
    // Ignore storage access errors in restricted contexts
  }
})();
