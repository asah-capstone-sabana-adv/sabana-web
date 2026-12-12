(function () {
  try {
    var validStyles = [
      'apple-ios',
      'apple-ios-dark',
    ];
    var darkMigrated = localStorage.getItem('sabana_default_dark_v1') === '1';
    var rawStyle = localStorage.getItem('sabana_style_preset');
    var stylePreset = 'apple-ios-dark';
    if (!darkMigrated) {
      localStorage.setItem('sabana_style_preset', 'apple-ios-dark');
      localStorage.setItem('sabana_theme', 'dark');
      localStorage.setItem('sabana_default_dark_v1', '1');
    } else if (rawStyle && validStyles.indexOf(rawStyle) !== -1) {
      stylePreset = rawStyle;
    } else if (rawStyle === 'mountain-glass') {
      stylePreset = 'apple-ios';
    } else if (rawStyle === 'mountain-glass-dark') {
      stylePreset = 'apple-ios-dark';
    }
    document.documentElement.dataset.style = stylePreset;

    var isDark =
      stylePreset === 'apple-ios-dark' ||
      stylePreset === 'mountain-glass-dark';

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
