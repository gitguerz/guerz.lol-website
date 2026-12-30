// guerz.lol — shared day/night theme toggle
// include on every page after the <body> markup (or defer)
(function () {
  var base = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^\/]*$/, '') : '';
  function applyTheme(mode) {
    document.documentElement.setAttribute('data-theme', mode);
    document.querySelectorAll('[data-theme-btn]').forEach(function (btn) {
      var isActive = btn.getAttribute('data-theme-btn') === mode;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    var favicon = document.getElementById('favicon');
    if (favicon) favicon.setAttribute('href', base + (mode === 'night' ? 'favicon-lavender.png' : 'favicon-peach.png'));
    document.querySelectorAll('.avatar').forEach(function (avatar) {
      avatar.setAttribute('src', base + (mode === 'night' ? 'favicon-lavender.png' : 'favicon-peach.png'));
    });
    try { localStorage.setItem('guerz-theme', mode); } catch (e) {}
  }

  function initTheme() {
    var saved = 'day';
    try {
      var stored = localStorage.getItem('guerz-theme');
      if (stored === 'day' || stored === 'night') saved = stored;
    } catch (e) {}
    applyTheme(saved);

    document.querySelectorAll('[data-theme-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyTheme(btn.getAttribute('data-theme-btn'));
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTheme);
  } else {
    initTheme();
  }
})();

/* {lab} menu: closes on Escape or a click anywhere else (the <details> already opens and closes on its own) */
(function () {                                     // wrapper, so these names don't leak onto the page
  var lab = document.querySelector('.nav-lab');    // the {lab} menu, if this page has one
  if (!lab) return;                                // no menu on this page: nothing to do
  var wide = window.matchMedia('(min-width: 1200px)'); // true when the nav is the bottom-left corner box (same breakpoint as styles.css)
  if (lab.hasAttribute('data-here') && wide.matches) lab.open = true; // on a {lab} page with the corner box: start with the menu open
  document.addEventListener('keydown', function (e) { // listen for key presses anywhere
    if (e.key === 'Escape' && lab.open) {          // Escape while the menu is open...
      lab.open = false;                            // ...closes it
      lab.querySelector('summary').focus();        // and puts keyboard focus back on {lab}
    }
  });
  document.addEventListener('click', function (e) { // listen for clicks anywhere
    if (lab.open && !lab.contains(e.target) && !wide.matches) lab.open = false; // a click outside closes the dropdown (the corner box stays open)
  });
})();
