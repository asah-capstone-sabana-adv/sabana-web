(function () {
  try {
    var validStyles = [
      'apple-ios',
      'apple-ios-dark',
      'mountain-glass',
      'mountain-glass-dark',
    ];
    var rawStyle = localStorage.getItem('sabana_style_preset');
    var stylePreset = 'mountain-glass';
    if (rawStyle && validStyles.indexOf(rawStyle) !== -1) {
      stylePreset = rawStyle;
    } else if (rawStyle === 'cardy-dark' || rawStyle === 'hiking-dark') {
      stylePreset = 'apple-ios-dark';
    } else if (rawStyle === 'cardy-light' || rawStyle === 'forest-light') {
      stylePreset = 'apple-ios';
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
  } catch (e) {
    // Ignore storage access errors in restricted contexts
  }
})();
