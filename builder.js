/* builder.js: the "your shop, online in 10 seconds" preview on the homepage.
   A visitor types a business name and picks a trade; the pretend website gets that trade's
   colors, fonts and lines, then its parts snap in one at a time. Nothing is sent anywhere. */
(function () {                                              // wrapper, so these names don't leak onto the page
  var form = document.getElementById('builder-form');       // the name box, trade picker and button
  if (!form) return;                                        // not the homepage: nothing to do

  var site   = document.getElementById('mini-site');        // the pretend website box
  var nameIn = document.getElementById('builder-name');     // the business-name text box
  var trade  = document.getElementById('builder-trade');    // the trade dropdown
  var status = document.getElementById('builder-status');   // the line that tells screen readers what got built
  var parts  = site.querySelectorAll('.mini-part');         // every piece that snaps in, in page order
  var calm   = window.matchMedia('(prefers-reduced-motion: reduce)'); // true when the visitor turned motion off
  var timers = [];                                          // the pending snap-ins, so a new build can cancel the old one

  var TRADES = {                                            // one line and one set of sample hours per trade
    bakery:     { tag: 'Fresh out of the oven, every morning.', hours: '7 AM – 6 PM' },
    restaurant: { tag: 'Come hungry. Leave happy.',             hours: '11 AM – 10 PM' },
    barber:     { tag: 'Fresh fades. Walk right in.',           hours: '9 AM – 7 PM' },
    salon:      { tag: 'Book your chair. Leave glowing.',       hours: '10 AM – 7 PM' },
    auto:       { tag: 'Honest repairs. Straight answers.',     hours: '8 AM – 5 PM' },
    tattoo:     { tag: 'Walk-ins welcome. Ink that lasts.',     hours: '12 PM – 9 PM' }
  };

  function slug(text) {                                     // turns "Rosa's Bakery" into "rosasbakery.com"
    var s = text.toLowerCase().replace(/[^a-z0-9]/g, '');   // lowercase, then drop spaces, apostrophes and anything else
    return (s || 'yourshop').slice(0, 24) + '.com';         // fall back if nothing is left, cap the length, add .com
  }

  function build() {                                        // fills in the pretend site and snaps its parts in
    var name = nameIn.value.trim() || nameIn.placeholder;   // what they typed, or the example name if they left it empty
    var pick = TRADES[trade.value] || TRADES.bakery;        // the chosen trade's lines (bakery if something odd comes in)

    site.dataset.trade = trade.value;                       // CSS reads data-trade to swap colors and fonts
    document.getElementById('mini-name').textContent = name;       // textContent, so typed text can never become HTML
    document.getElementById('mini-tag').textContent = pick.tag;    // the trade's line
    document.getElementById('mini-hours').textContent = pick.hours; // the trade's sample hours
    document.getElementById('mini-url').textContent = slug(name);  // the pretend web address

    timers.forEach(clearTimeout);                           // cancel any snap-ins still waiting from the last build
    timers = [];                                            // and start a fresh list

    if (calm.matches) {                                     // motion turned off...
      site.classList.remove('is-building');                 // ...so everything just appears at once
    } else {                                                // motion allowed...
      site.classList.add('is-building');                    // hide every part (CSS)
      parts.forEach(function (part, i) {                    // then, one part at a time...
        part.classList.remove('is-in');                     // reset it
        timers.push(setTimeout(function () {                // wait a little longer for each part...
          part.classList.add('is-in');                      // ...and snap it in
        }, 200 + i * 220));                                 // 0.2s, then 0.22s apart: about 1.5s for the whole site
      });
      timers.push(setTimeout(function () {                  // after the last part lands...
        site.classList.remove('is-building');               // ...drop the building state so nothing stays half-hidden
        parts.forEach(function (part) { part.classList.remove('is-in'); }); // tidy up the helper classes
      }, 200 + parts.length * 220 + 400));                  // a beat after the last snap-in
    }

    status.textContent = 'Built a preview for ' + name + ': name, tagline, hours, map, reviews and a call button.'; // one announcement per build
  }

  form.addEventListener('submit', function (e) {            // the Build it button (or Enter in the name box)
    e.preventDefault();                                     // stay on the page instead of reloading it
    build();                                                // make the preview
  });
  trade.addEventListener('change', build);                  // picking a new trade rebuilds right away
})();
