// guerz.lol - theme-init.js
// load in <head> with NO defer/async, before the stylesheet, so the saved theme is on <html> before first paint
(function () {                                        // IIFE keeps variables out of global scope
  try {                                               // localStorage can throw (private mode, blocked storage)
    var saved = localStorage.getItem('guerz-theme');  // read the choice theme.js saved last visit
    if (saved === 'night' || saved === 'day') {       // trust only the two known values
      document.documentElement.setAttribute('data-theme', saved); // set it on <html> before anything paints
    }
  } catch (e) {}                                      // storage blocked: fall back to the day default in the HTML
})();                                                 // run immediately
