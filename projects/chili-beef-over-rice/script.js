// Chili-Style Beef Over Rice: the page's behavior (ingredient checks, step accordion, progress bar).
// Setup: nothing to install. index.html loads this file with "defer", so the HTML exists before this runs.
// Run: open index.html in a browser (or run `python3 -m http.server` in this folder, then visit http://localhost:8000).

const TOTAL = document.querySelectorAll('.step').length; // counts the steps on the page (7), so this number can never drift out of sync with the HTML
let doneCount = 0; // how many steps are marked done right now; starts at zero

// Ingredient checklist: runs when an ingredient button is clicked, or pressed with Enter or Space.
function toggleIng(el) { // el is the ingredient button that was activated
  const nowChecked = el.classList.toggle('checked'); // adds the "checked" class if missing, removes it if present, and returns true when it was added
  el.setAttribute('aria-pressed', String(nowChecked)); // tells screen readers whether the item is checked ("true" or "false")
} // end of toggleIng

// Keeps every step header's aria-expanded attribute matching whether its step is open.
function syncExpanded() { // takes no input; it just reads the page and updates it
  document.querySelectorAll('.step').forEach(step => { // loops over all the steps one at a time
    const header = step.querySelector('.step-header'); // finds the clickable header bar inside this step
    header.setAttribute('aria-expanded', String(step.classList.contains('open'))); // "true" if the step is open, "false" if it is closed
  }); // end of the loop
} // end of syncExpanded

// Step accordion: runs when a step header is clicked, or pressed with Enter or Space.
function toggleStep(header) { // header is the button that was activated
  const step = header.closest('.step'); // walks up from the button to the step box that contains it
  const isOpen = step.classList.contains('open'); // remembers whether this step was already open
  document.querySelectorAll('.step').forEach(s => s.classList.remove('open')); // closes every step, so only one is open at a time
  if (!isOpen) step.classList.add('open'); // opens this step, unless it was open (then the click closes it)
  syncExpanded(); // updates the aria-expanded attributes to match
} // end of toggleStep

// Mark Done button: runs when "Mark Done" or "Undo" is clicked inside a step.
function markDone(btn) { // btn is the button that was clicked
  const step = btn.closest('.step'); // finds the step this button belongs to
  const wasDone = step.classList.contains('done'); // remembers whether the step was already done
  if (wasDone) { // the step was done, so this click is an undo
    step.classList.remove('done'); // removes the green "done" look
    btn.textContent = '✓ Mark Done'; // puts the button label back
    doneCount = Math.max(0, doneCount - 1); // lowers the count by one, but never below zero
  } else { // the step was not done, so this click finishes it
    step.classList.add('done'); // adds the green "done" look
    btn.textContent = '↩ Undo'; // changes the label so the same button can undo
    doneCount++; // raises the count by one
    // auto-open the next step
    const allSteps = Array.from(document.querySelectorAll('.step')); // turns the steps into a real array so indexOf works
    const idx = allSteps.indexOf(step); // finds this step's position in the list
    document.querySelectorAll('.step').forEach(s => s.classList.remove('open')); // closes every step first
    if (allSteps[idx + 1]) allSteps[idx + 1].classList.add('open'); // opens the next step, if there is one
  } // end of the done / undo choice
  syncExpanded(); // updates the aria-expanded attributes to match the new open step
  updateProgress(); // refreshes the progress bar, the text and the win card
} // end of markDone

// Progress bar: redraws the bar, the "x of 7" text and the win card from doneCount.
function updateProgress() { // takes no input; it reads doneCount
  const pct = Math.round((doneCount / TOTAL) * 100); // turns the count into a whole-number percentage
  document.getElementById('prog-fill').style.width = pct + '%'; // sets how wide the colored bar is
  document.getElementById('prog-text').textContent = doneCount + ' of ' + TOTAL + ' steps done'; // rewrites the text above the bar
  document.getElementById('win-card').style.display = doneCount === TOTAL ? 'block' : 'none'; // shows the win card only when every step is done
} // end of updateProgress

syncExpanded(); // runs once on load so the aria-expanded attributes start out correct
