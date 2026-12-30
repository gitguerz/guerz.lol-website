/* splat.js: soft peach and lavender particles drifting behind every page, plus a particle burst on click.
   The field is pinned to the screen, so it keeps playing while the page scrolls under it.
   A Pause motion button stops everything (WCAG 2.2.2), and reduced-motion visitors get a still field. */
(function () {                                              // wrapper, so these names don't leak onto the page
  var field = document.getElementById('splat-field');       // the canvas the drifting particles are drawn on
  var pop = document.getElementById('splat-burst');         // the canvas the click bursts are drawn on
  if (!field || !pop) return;                               // not on this page: nothing to do

  var fx = field.getContext('2d');                          // drawing tools for the field
  var px = pop.getContext('2d');                            // drawing tools for the bursts
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; // true when the visitor turned motion off
  var COLORS = ['#F4AD7D', '#b3a8cc', '#f7c9a6', '#cfc6e4']; // field: peach, lavender, light peach, light lavender
  var BURST = ['#F4AD7D', '#b3a8cc', '#f7c9a6', '#ffffff']; // burst: peach, lavender, light peach and white, so it glows
  var COUNT = 190;                                          // how many particles drift in the field
  var dots = [];                                            // the field's particles
  var bits = [];                                            // the live burst particles
  var energy = 1;                                           // field speed: 1 = normal drift, higher = stirred up by a click
  var paused = false;                                       // true once the visitor presses Pause motion
  try { paused = localStorage.getItem('guerz-motion') === 'off'; } catch (e) {} // remember their choice (storage can be blocked)
  var running = false;                                      // whether the draw loop is going
  var dpr = Math.min(window.devicePixelRatio || 1, 2);      // screen sharpness, capped at 2 so phones don't overwork

  function size() {                                         // matches both canvases to the screen
    [field, pop].forEach(function (c) {                     // each canvas
      c.width = Math.round(c.clientWidth * dpr);            // real pixels wide
      c.height = Math.round(c.clientHeight * dpr);          // real pixels tall
      c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); // draw in CSS pixels
    });
  }

  function seed() {                                         // scatters a fresh set of particles
    var w = field.clientWidth, h = field.clientHeight;      // the screen's size in CSS pixels
    dots = [];                                              // start fresh
    for (var i = 0; i < COUNT; i++) {                       // one particle at a time
      dots.push({                                           // a particle:
        x: Math.random() * w, y: Math.random() * h,         // where it starts
        r: 2 + Math.random() * 6,                           // how big its glow is
        vx: (Math.random() - 0.5) * 0.6,                    // sideways drift
        vy: (Math.random() - 0.5) * 0.6 - 0.3,              // up-down drift, floating up a little
        c: COLORS[i % COLORS.length]                        // its color, cycling through the four
      });
    }
  }

  function glow(ctx, x, y, r, c) {                          // paints one soft dot: full color in the middle, fading out
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);     // a glow from the center outward
    g.addColorStop(0, c);                                   // full color at the center
    g.addColorStop(1, c + '00');                            // same color at zero strength ('transparent' would fade through gray)
    ctx.fillStyle = g;                                      // paint with it
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); // draw the circle
  }

  function drawField() {                                    // paints every particle once
    fx.clearRect(0, 0, field.clientWidth, field.clientHeight); // wipe the last frame
    var night = document.documentElement.dataset.theme === 'night'; // which theme is on
    fx.globalAlpha = night ? 0.52 : 0.68;                   // a touch softer at night so it doesn't glare
    dots.forEach(function (d) { glow(fx, d.x, d.y, d.r, d.c); }); // each particle
    fx.globalAlpha = 1;                                     // reset for the next frame
  }

  function moveField() {                                    // nudges every particle along
    var w = field.clientWidth, h = field.clientHeight;      // the screen's size
    dots.forEach(function (d) {                             // each particle
      d.x += d.vx * energy; d.y += d.vy * energy;           // drift, faster while stirred
      if (d.x < -d.r) d.x = w + d.r; if (d.x > w + d.r) d.x = -d.r; // wrap around left and right
      if (d.y < -d.r) d.y = h + d.r; if (d.y > h + d.r) d.y = -d.r; // wrap around top and bottom
    });
    energy = Math.max(1, energy - 0.01);                    // a click's stir eases back to normal over a couple of seconds
  }

  function burst(x, y) {                                    // the particle burst: dots puff out from where you clicked
    for (var i = 0; i < 30; i++) {                          // 30 dots per click
      var ang = Math.random() * Math.PI * 2;                // a random direction
      var sp = 2 + Math.random() * 6;                       // a random speed
      bits.push({                                           // one dot:
        x: x, y: y,                                         // starts right at the click
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 2.5, // flies outward, with an upward kick
        r: 3 + Math.random() * 7,                           // its glow size
        life: 1, c: BURST[i % BURST.length]                 // fully visible to start, and its color
      });
    }
  }

  function drawBurst() {                                    // moves and paints every burst dot
    px.clearRect(0, 0, pop.clientWidth, pop.clientHeight);  // wipe the last frame
    for (var i = bits.length - 1; i >= 0; i--) {            // backwards, so removing a dot is safe
      var b = bits[i];                                      // this dot
      b.vy += 0.05; b.vx *= 0.96; b.vy *= 0.96;             // a light pull down, and air slows it, so it drifts like the field
      b.x += b.vx; b.y += b.vy;                             // move
      b.life -= 0.018;                                      // fades out over about a second
      if (b.life <= 0) { bits.splice(i, 1); continue; }     // gone: drop it
      px.globalAlpha = b.life;                              // fade with its life
      glow(px, b.x, b.y, b.r, b.c);                         // draw it
    }
    px.globalAlpha = 1;                                     // reset for the next frame
  }

  function frame() {                                        // one animation frame
    moveField(); drawField(); drawBurst();                  // update and draw everything
    if (!paused) requestAnimationFrame(frame);              // keep drifting until the visitor pauses it
    else { running = false; px.clearRect(0, 0, pop.clientWidth, pop.clientHeight); bits = []; } // paused: stop, and clear any burst mid-air
  }

  function wake() {                                         // starts the loop if it's stopped
    if (calm || paused || running) return;                  // motion off, paused, or already running
    running = true; requestAnimationFrame(frame);           // go
  }

  document.addEventListener('pointerdown', function (e) {   // any click or tap on the page
    if (calm || paused) return;                             // motion off or paused: no burst
    if (e.target.closest('input, select, textarea')) return; // not while using a form box
    burst(e.clientX, e.clientY);                            // puff at the pointer
    energy = 2.5;                                           // stir the field: it speeds up, then eases back
    wake();                                                 // make sure it's animating
  }, { passive: true });

  var toggle = document.getElementById('motion-toggle');    // the Pause motion button in the top bar
  if (toggle) {                                             // only on pages that have it
    if (calm) toggle.hidden = true;                         // motion is already off for this visitor: no button needed
    var icon = toggle.querySelector('.motion-icon');        // the ❚❚ / ▶ sign inside it
    var label = function () {                               // keeps the button in sync with the state
      toggle.setAttribute('aria-pressed', paused ? 'true' : 'false'); // screen readers hear whether it's paused
      icon.textContent = paused ? '\u25B6' : '\u275A\u275A'; // play sign when paused, pause sign while moving
    };
    label();                                                // set it on load
    toggle.addEventListener('click', function () {          // pressed
      paused = !paused;                                     // flip it
      try { localStorage.setItem('guerz-motion', paused ? 'off' : 'on'); } catch (e) {} // remember across pages and visits
      label();                                              // update the button
      if (!paused) wake();                                  // unpaused: start drifting again
    });
  }

  window.addEventListener('resize', function () { size(); seed(); drawField(); }); // stay sharp and filled when the window changes
  size(); seed(); drawField(); wake();                      // first paint, then drift (or stay still)
})();
