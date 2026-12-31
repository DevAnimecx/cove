/* Runs synchronously in <head> so the saved or preferred theme is applied before first paint. */
(function () {
  try {
    var stored = localStorage.getItem('cove-site-theme');
    var prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    var theme = stored === 'light' || stored === 'dark' ? stored : prefersLight ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.add('js');
  } catch (error) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
