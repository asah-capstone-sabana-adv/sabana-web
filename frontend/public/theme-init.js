(function () {
  try {
    var validStyles = [
      'cardy-light',
      'cardy-dark',
      'mountain-glass',
      'mountain-glass-dark',
      'forest-light',
      'hiking-dark',
    ];
    var rawStyle = localStorage.getItem('sabana_style_preset');
    var hasValidStyle = rawStyle && validStyles.indexOf(rawStyle) !== -1;
    var stylePreset = hasValidStyle ? rawStyle : 'cardy-light';
    document.documentElement.dataset.style = stylePreset;

    var isDark;
    if (hasValidStyle) {
      isDark =
        stylePreset === 'cardy-dark' ||
        stylePreset === 'mountain-glass-dark' ||
        stylePreset === 'hiking-dark';
    } else {
      var pref = localStorage.getItem('sabana_theme') || 'dark';
      isDark =
        pref === 'dark' ||
        (pref === 'system' &&
          window.matchMedia('(prefers-color-scheme: dark)').matches);
    }

    var resolved = isDark ? 'dark' : 'light';
    document.documentElement.dataset.theme = resolved;
    if (isDark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    document.documentElement.style.colorScheme = resolved;
  } catch (e) {
    // Ignore storage access errors in restricted contexts
  }
})();
