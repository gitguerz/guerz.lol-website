/* splat.js: the soft peach/lavender field behind the top of the page, plus the click burst.
   Two looks to compare: "blobs" (big soft glows) and "particles" (small soft dots).
   The field drifts for a few seconds, then settles; a click wakes it and pops a burst. */
(function () {                                              // wrapper, so these names don't leak onto the page
  var field = document.getElementById('splat-field');       // the canvas behind the top of the page
  var pop = document.getElementById('splat-burst');         // the full-screen canvas the bursts are drawn on
  if (!field || !pop) return;                               // not on this page: nothing to do

  var fx = field.getContext('2d');                          // drawing tools for the field
  var px = pop.getContext('2d');                            // drawing tools for the bursts
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; // true when the visitor turned motion off
  var params = new URLSearchParams(location.search);        // reads ?mode= from the address bar
  var mode = params.get('mode') === 'blobs' ? 'blobs' : 'particles'; // which look to show (particles unless asked)
  var COLORS = ['#F4AD7D', '#b3a8cc', '#f7c9a6', '#cfc6e4']; // peach, lavender, light peach, light lavender
  var BURST = ['#F4AD7D', '#b3a8cc', '#f7c9a6', '#ffffff']; // burst dots: peach, lavender, light peach and white, so they glow like the field
  var dots = [];                                            // the field's shapes (blobs or particles)
  var bits = [];                                            // the live burst pieces
  var energy = 1;                                           // how lively the field is: 1 = its normal drift, higher = stirred up by a click
  var paused = false;                                       // true when the visitor pressed Pause motion
  try { paused = localStorage.getItem('guerz-motion') === 'off'; } catch (e) {} // remember their choice from last visit (storage can be blocked)
  var running = false;                                      // whether the draw loop is going
  var dpr = Math.min(window.devicePixelRatio || 1, 2);      // screen sharpness, capped at 2 so phones don't overwork

  function size() {                                         // matches each canvas to its box on screen
    [field, pop].forEach(function (c) {                     // both canvases
      var r = c.getBoundingClientRect();                    // its size on the page
      c.width = Math.round(r.width * dpr);                  // real pixels wide
      c.height = Math.round(r.height * dpr);                // real pixels tall
      c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); // so drawing uses CSS pixels
    });
  }

  function seed() {                                         // makes the field's shapes for the current look
    var w = field.clientWidth, h = field.clientHeight;      // the field's size in CSS pixels
    var n = mode === 'blobs' ? 8 : 190;                     // a few big blobs, or lots of small dots (190, up from 140)
    dots = [];                                              // start fresh
    for (var i = 0; i < n; i++) {                           // one shape at a time
      dots.push({                                           // a shape:
        x: Math.random() * w, y: Math.random() * h,         // where it starts
        r: mode === 'blobs' ? 140 + Math.random() * 200 : 2 + Math.random() * 6, // how big it is
        vx: (Math.random() - 0.5) * (mode === 'blobs' ? 0.35 : 0.6), // sideways drift
        vy: (Math.random() - 0.5) * (mode === 'blobs' ? 0.35 : 0.6) - (mode === 'particles' ? 0.3 : 0), // up-down drift (dots float up a little)
        c: COLORS[i % COLORS.length]                        // its color, cycling through the four
      });
    }
  }

  function night() { return document.documentElement.dataset.theme === 'night'; } // true in NIGHT mode

  function drawField() {                                    // paints every field shape once
    var w = field.clientWidth, h = field.clientHeight;      // the field's size
    fx.clearRect(0, 0, w, h);                               // wipe the last frame
    var a = night() ? 0.22 : 0.38;                          // softer at night so it doesn't glare
    dots.forEach(function (d) {                             // each shape
      var g = fx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r); // a glow that fades from its center out
      g.addColorStop(0, d.c);                               // full color in the middle
      g.addColorStop(1, d.c + '00');                        // the same color at zero strength: 'transparent' would fade through gray
      fx.globalAlpha = mode === 'blobs' ? a : a + 0.3;      // dots are small, so they get a bit more strength
      fx.fillStyle = g;                                     // paint with that glow
      fx.beginPath(); fx.arc(d.x, d.y, d.r, 0, Math.PI * 2); fx.fill(); // draw the circle
    });
    fx.globalAlpha = 1;                                     // reset for the next frame
  }

  function moveField() {                                    // nudges every shape along, by how lively the field is
    var w = field.clientWidth, h = field.clientHeight;      // the field's size
    dots.forEach(function (d) {                             // each shape
      d.x += d.vx * energy; d.y += d.vy * energy;           // drift, slower as energy drops
      if (d.x < -d.r) d.x = w + d.r; if (d.x > w + d.r) d.x = -d.r; // wrap around left and right
      if (d.y < -d.r) d.y = h + d.r; if (d.y > h + d.r) d.y = -d.r; // wrap around top and bottom
    });
    energy = Math.max(1, energy - 0.01);                    // a click's stir fades back to the normal drift over a couple of seconds
  }

  function burst(x, y) {                                    // the party popper: pieces fly out from where you clicked
    for (var i = 0; i < 30; i++) {                          // 30 dots per click
      var ang = Math.random() * Math.PI * 2;                // a random direction
      var sp = 2 + Math.random() * 6;                       // a random speed
      bits.push({                                           // one piece:
        x: x, y: y,                                         // starts right at the click
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 2.5, // flies outward, with an upward kick
        r: 3 + Math.random() * 7,                           // a soft dot, like the field's particles
        life: 1, c: BURST[i % BURST.length]                 // fully visible to start, and its color
      });
    }
  }

  function drawBurst() {                                    // moves and paints every burst piece
    px.clearRect(0, 0, pop.clientWidth, pop.clientHeight);  // wipe the last frame
    for (var i = bits.length - 1; i >= 0; i--) {            // go backwards so removing a piece is safe
      var b = bits[i];                                      // this piece
      b.vy += 0.05; b.vx *= 0.96; b.vy *= 0.96;             // a light pull down, and air slows it, so it drifts like the field
      b.x += b.vx; b.y += b.vy;                             // move
      b.life -= 0.018;                                      // fade out over about a second
      if (b.life <= 0) { bits.splice(i, 1); continue; }     // gone: drop it
      var g = px.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r); // a glow that fades from its center
      g.addColorStop(0, b.c); g.addColorStop(1, b.c + '00'); // full color in the middle, the same color at zero at the edge
      px.globalAlpha = b.life; px.fillStyle = g;            // fade with its life, paint with the glow
      px.beginPath(); px.arc(b.x, b.y, b.r, 0, Math.PI * 2); px.fill(); // draw the dot
      px.globalAlpha = 1;                                   // back to full for the next piece
    }
  }

  function frame() {                                        // one animation frame
    moveField(); drawField(); drawBurst();                  // update and draw everything
    if (!paused) requestAnimationFrame(frame);              // keep drifting until the visitor pauses it
    else running = false;                                   // paused: stop, so it costs nothing at rest
  }

  function wake() {                                         // starts the loop if it's stopped
    if (calm || paused || running) return;                  // motion off, paused, or already running
    running = true; requestAnimationFrame(frame);           // go
  }

  document.addEventListener('pointerdown', function (e) {   // any click or tap on the page
    if (calm || paused) return;                             // motion off or paused: no burst
    if (e.target.closest('input, select, textarea')) return; // not while picking a form box (the builder)
    burst(e.clientX, e.clientY);                            // pop at the pointer
    energy = 2.5;                                           // stir the field up: it speeds up, then eases back
    wake();                                                 // make sure it's animating
  }, { passive: true });

  document.querySelectorAll('[data-splat-mode]').forEach(function (btn) { // the Blobs / Particles test buttons
    btn.setAttribute('aria-pressed', btn.dataset.splatMode === mode ? 'true' : 'false'); // shows which one is on
    btn.addEventListener('click', function () {             // switching looks
      mode = btn.dataset.splatMode;                         // remember the choice
      history.replaceState(null, '', '?mode=' + mode);      // keep it in the address, so a refresh keeps it
      document.querySelectorAll('[data-splat-mode]').forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); }); // update both buttons
      seed(); energy = 1; drawField(); wake();              // new shapes, lively again
    });
  });

  var toggle = document.getElementById('motion-toggle');   // the Pause motion button in the top bar
  if (toggle) {                                             // only on pages that have it
    if (calm) toggle.hidden = true;                         // motion is already off for this visitor: no button needed
    function label() {                                      // keeps the button's words and state in sync
      toggle.setAttribute('aria-pressed', paused ? 'true' : 'false'); // tells screen readers whether it's paused
      toggle.querySelector('.motion-icon').textContent = paused ? '\u25B6' : '\u275A\u275A'; // play sign when paused, pause sign when moving
    }
    label();                                                // set it on load
    toggle.addEventListener('click', function () {          // pressed
      paused = !paused;                                     // flip it
      try { localStorage.setItem('guerz-motion', paused ? 'off' : 'on'); } catch (e) {} // remember for next visit
      label();                                              // update the button
      if (!paused) wake();                                  // unpaused: start drifting again
    });
  }

  window.addEventListener('resize', function () { size(); seed(); drawField(); }); // keep sharp and filled when the window changes
  size(); seed(); drawField(); wake();                      // first paint, then drift (or stay still if motion is off)
})();
