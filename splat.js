/* splat.js: soft peach and lavender particles drifting behind every page, plus a particle burst on click.
   The field is pinned to the screen, so it keeps playing while the page scrolls under it.
   A Pause motion button stops everything (WCAG 2.2.2), and reduced-motion visitors get a still field.
   Speed pass (Dec 29): each glow is painted once into a small "sprite" and stamped after that,
   phones get fewer particles, the field redraws at about 30 frames a second, and it waits for the page to load. */
(function () {                                              // wrapper, so these names don't leak onto the page
  var field = document.getElementById('splat-field');       // the canvas the drifting particles are drawn on
  var pop = document.getElementById('splat-burst');         // the canvas the click bursts are drawn on
  if (!field || !pop) return;                               // not on this page: nothing to do

  var fx = field.getContext('2d');                          // drawing tools for the field
  var px = pop.getContext('2d');                            // drawing tools for the bursts
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; // true when the visitor turned motion off
  var COLORS = ['#F4AD7D', '#b3a8cc', '#f7c9a6', '#cfc6e4']; // field: peach, lavender, light peach, light lavender
  var BURST = ['#F4AD7D', '#b3a8cc', '#f7c9a6', '#ffffff']; // burst: peach, lavender, light peach and white, so it glows
  var MAX = 190;                                            // most particles the field ever gets (big desktop screens)
  var MIN = 60;                                             // fewest it gets (small phones), so it never looks empty
  var AREA = 5000;                                          // one particle per this many square CSS pixels of screen
  var FIELD_MS = 33;                                        // the field redraws about every 33ms (30 a second): slow drift looks the same
  var dots = [];                                            // the field's particles
  var bits = [];                                            // the live burst particles
  var energy = 1;                                           // field speed: 1 = normal drift, higher = stirred up by a click
  var paused = false;                                       // true once the visitor presses Pause motion
  try { paused = localStorage.getItem('guerz-motion') === 'off'; } catch (e) {} // remember their choice (storage can be blocked)
  var running = false;                                      // whether the draw loop is going
  var ready = false;                                        // becomes true once the page has finished loading
  var last = 0;                                             // time of the last field redraw, in ms
  var prev = 0;                                             // time of the last frame, in ms
  var dpr = 1;                                              // draw at 1x even on retina screens: the glows are soft, so extra sharpness is invisible but costs 3-4x the pixels

  var SPRITE = 64;                                          // each sprite is 64px wide: big enough to stay smooth when stretched
  var sprites = {};                                         // one pre-painted glow per color, looked up by its hex code
  function makeSprite(c) {                                  // paints one soft dot into a small off-screen canvas, once
    var s = document.createElement('canvas');               // a canvas that's never added to the page
    s.width = s.height = SPRITE;                            // square
    var g = s.getContext('2d');                             // its drawing tools
    var half = SPRITE / 2;                                  // the center point
    var grad = g.createRadialGradient(half, half, 0, half, half, half); // a glow from the center outward
    grad.addColorStop(0, c);                                // full color at the center
    grad.addColorStop(1, c + '00');                         // same color at zero strength ('transparent' would fade through gray)
    g.fillStyle = grad;                                     // paint with it
    g.fillRect(0, 0, SPRITE, SPRITE);                       // fill the square; the gradient already makes it round
    return s;                                               // hand back the finished sprite
  }
  COLORS.concat(BURST).forEach(function (c) {               // every color the field or the bursts use
    if (!sprites[c]) sprites[c] = makeSprite(c);            // paint its sprite once (skips repeats like peach)
  });

  function glow(ctx, x, y, r, c) {                          // stamps one soft dot: a copy of its color's sprite
    ctx.drawImage(sprites[c], x - r, y - r, r * 2, r * 2);  // sized to the dot's glow, centered on it
  }

  function size() {                                         // matches both canvases to the screen
    [field, pop].forEach(function (c) {                     // each canvas
      c.width = Math.round(c.clientWidth * dpr);            // real pixels wide
      c.height = Math.round(c.clientHeight * dpr);          // real pixels tall
      c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); // draw in CSS pixels
    });
  }

  function seed() {                                         // scatters a fresh set of particles
    var w = field.clientWidth, h = field.clientHeight;      // the screen's size in CSS pixels
    var count = Math.round(Math.min(MAX, Math.max(MIN, (w * h) / AREA))); // fewer on phones, up to 190 on big screens
    dots = [];                                              // start fresh
    for (var i = 0; i < count; i++) {                       // one particle at a time
      dots.push({                                           // a particle:
        x: Math.random() * w, y: Math.random() * h,         // where it starts
        r: 2 + Math.random() * 6,                           // how big its glow is
        vx: (Math.random() - 0.5) * 0.6,                    // sideways drift
        vy: (Math.random() - 0.5) * 0.6 - 0.3,              // up-down drift, floating up a little
        c: COLORS[i % COLORS.length]                        // its color, cycling through the four
      });
    }
  }

  function drawField() {                                    // paints every particle once
    fx.clearRect(0, 0, field.clientWidth, field.clientHeight); // wipe the last frame
    var night = document.documentElement.dataset.theme === 'night'; // which theme is on
    fx.globalAlpha = night ? 0.52 : 0.68;                   // a touch softer at night so it doesn't glare
    for (var i = 0; i < dots.length; i++) glow(fx, dots[i].x, dots[i].y, dots[i].r, dots[i].c); // each particle
    fx.globalAlpha = 1;                                     // reset for the next frame
  }

  function moveField(step) {                                // nudges every particle along; step = how many 60fps frames passed
    var w = field.clientWidth, h = field.clientHeight;      // the screen's size
    for (var i = 0; i < dots.length; i++) {                 // each particle
      var d = dots[i];                                      // this particle
      d.x += d.vx * energy * step; d.y += d.vy * energy * step; // drift, faster while stirred, same speed at any frame rate
      if (d.x < -d.r) d.x = w + d.r; if (d.x > w + d.r) d.x = -d.r; // wrap around left and right
      if (d.y < -d.r) d.y = h + d.r; if (d.y > h + d.r) d.y = -d.r; // wrap around top and bottom
    }
    energy = Math.max(1, energy - 0.01 * step);             // a click's stir eases back to normal over a couple of seconds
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

  function drawBurst() {                                    // moves and paints every burst dot (every frame, so it stays snappy)
    if (!bits.length && !pop.dirty) return;                 // no burst in the air and nothing left to wipe: skip the work
    px.clearRect(0, 0, pop.clientWidth, pop.clientHeight);  // wipe the last frame
    pop.dirty = bits.length > 0;                            // remember whether there's anything to wipe next frame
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

  function frame(t) {                                       // one animation frame; t = time in ms from the browser
    if (!prev) prev = last = t;                             // the first frame: start the clocks here
    if (t - last >= FIELD_MS) {                             // time for a field redraw
      moveField(Math.min(3, (t - last) / 16.67));           // move as far as the time that passed (capped, so a stall doesn't jump)
      drawField();                                          // paint it
      last = t;                                             // remember when
    }
    drawBurst();                                            // bursts update every frame
    prev = t;                                               // remember this frame's time
    if (!paused) requestAnimationFrame(frame);              // keep drifting until the visitor pauses it
    else { running = false; prev = 0; px.clearRect(0, 0, pop.clientWidth, pop.clientHeight); bits = []; } // paused: stop, and clear any burst mid-air
  }

  function wake() {                                         // starts the loop if it's stopped
    if (calm || paused || running || !ready) return;        // motion off, paused, already running, or page still loading
    running = true; prev = 0; requestAnimationFrame(frame); // go (prev = 0 restarts the clocks so there's no jump)
  }

  document.addEventListener('pointerdown', function (e) {   // any click or tap on the page
    if (calm || paused || !ready) return;                   // motion off, paused, or still loading: no burst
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

  window.addEventListener('resize', function () {           // the window changed size
    if (!ready) return;                                     // nothing drawn yet: the load step will size it
    size(); seed(); drawField();                            // stay sharp and filled
  });

  function start() {                                        // runs once the page has finished loading
    ready = true;                                           // from now on the field may draw and move
    size(); seed(); drawField(); wake();                    // first paint, then drift (or stay still)
  }
  if (document.readyState === 'complete') start();          // already loaded (script came late): start now
  else window.addEventListener('load', start, { once: true }); // otherwise wait, so the text and images load first
})();
