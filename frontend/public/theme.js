try {
  const savedTheme = localStorage.getItem('nivorawatt.theme')
    ?? localStorage.getItem('nevora-watt.theme')
    ?? localStorage.getItem('campuswatt.theme');
  const theme = savedTheme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === 'light' ? '#F4F6F6' : '#0E0F12';
} catch {
  // The HTML starts in dark mode when preferences cannot be read.
}
