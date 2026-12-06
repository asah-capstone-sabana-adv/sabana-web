(function () {
  try {
    var validStyles = [
      'apple-ios',
      'apple-ios-dark',
      'cardy-light',
      'cardy-dark',
      'mountain-glass',
      'mountain-glass-dark',
      'forest-light',
      'hiking-dark',
    ];
    var rawStyle = localStorage.getItem('sabana_style_preset');
    var hasValidStyle = rawStyle && validStyles.indexOf(rawStyle) !== -1;
    var stylePreset = hasValidStyle ? rawStyle : 'apple-ios';
    document.documentElement.dataset.style = stylePreset;

    var isDark =
      stylePreset === 'apple-ios-dark' ||
      stylePreset === 'cardy-dark' ||
      stylePreset === 'mountain-glass-dark' ||
      stylePreset === 'hiking-dark';

    var resolved = isDark ? 'dark' : 'light';
    document.documentElement.dataset.theme = resolved;
    if (isDark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    document.documentElement.style.colorScheme = resolved;
  } catch (e) {
    // Ignore storage access errors in restricted contexts
  }
})();
