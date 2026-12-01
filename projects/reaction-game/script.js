const game = document.getElementById('game');
const bestScoreEl = document.getElementById('best-score');
const avgScoreEl = document.getElementById('avg-score');
const triesEl = document.getElementById('tries');
const modeBtn = document.getElementById('mode-btn');
const resetBtn = document.getElementById('reset-btn');
const muteBtn = document.getElementById('mute-btn');

const CHALLENGE_ROUNDS = 5;

let mode = 'endless'; // 'endless' or 'challenge'
let state = 'idle';   // 'idle', 'waiting', or 'ready'
let startTime = 0;
let timeoutId = null;
let scores = [];
let audioCtx = null;
let isMuted = localStorage.getItem('reactionMuted') === 'true';

muteBtn.textContent = isMuted ? 'Sound: Off' : 'Sound: On';

// Load saved personal best from the browser if one exists
let bestScore = localStorage.getItem('reactionBestScore');
if (bestScore !== null) {
  bestScore = Number(bestScore);
  bestScoreEl.textContent = `${bestScore} ms`;
}

function getRank(ms) {
  if (ms < 180) return 'Lightning';
  if (ms < 240) return 'Sharp';
  if (ms < 320) return 'Solid';
  if (ms < 420) return 'Warming up';
  return 'Sleepy';
}

function updateTriesDisplay() {
  triesEl.textContent =
    mode === 'challenge'
      ? `${scores.length} / ${CHALLENGE_ROUNDS}`
      : `${scores.length}`;
}

// Synthesize a short tone using the Web Audio API
function playTone(frequency, duration, type = 'sine', volume = 0.15, delay = 0) {
  if (isMuted) return;

  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  const now = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(now);
  osc.stop(now + duration);
}

function handleAction() {
  if (state === 'idle') {
    // If a 5-round challenge just finished, clear scores for a fresh run
    if (mode === 'challenge' && scores.length >= CHALLENGE_ROUNDS) {
      scores = [];
      avgScoreEl.textContent = '--';
      updateTriesDisplay();
    }

    state = 'waiting';
    game.className = 'waiting';
    game.textContent =
      mode === 'challenge'
        ? `Round ${scores.length + 1}/${CHALLENGE_ROUNDS}\nWait for green...`
        : 'Wait for green...';

    const delay = Math.random() * 3000 + 2000;

    timeoutId = setTimeout(() => {
      state = 'ready';
      game.className = 'ready';
      game.textContent = 'CLICK NOW!';
      startTime = performance.now();
      playTone(880, 0.08, 'sine', 0.12);
    }, delay);

  } else if (state === 'waiting') {
    clearTimeout(timeoutId);
    state = 'idle';
    game.className = 'too-soon';
    game.textContent = 'Too soon!\nTry again.';
    playTone(180, 0.22, 'sawtooth', 0.1);

  } else if (state === 'ready') {
    const reactionTime = Math.round(performance.now() - startTime);
    const rank = getRank(reactionTime);
    const isNewBest = bestScore === null || reactionTime < bestScore;

    state = 'idle';
    game.className = 'idle';

    // Update session stats
    scores.push(reactionTime);
    const avg = Math.round(
      scores.reduce((sum, time) => sum + time, 0) / scores.length
    );
    avgScoreEl.textContent = `${avg} ms`;
    updateTriesDisplay();

    // Update all-time personal best if beaten
    if (isNewBest) {
      bestScore = reactionTime;
      localStorage.setItem('reactionBestScore', bestScore);
      bestScoreEl.textContent = `${bestScore} ms`;
    }

    // Check if a 5-round challenge just completed
    if (mode === 'challenge' && scores.length === CHALLENGE_ROUNDS) {
      const finalRank = getRank(avg);
      game.textContent = `5-Round Avg:\n${avg} ms\n${finalRank}!`;

      // Three-note finish fanfare
      playTone(523, 0.1, 'triangle', 0.15, 0);
      playTone(659, 0.1, 'triangle', 0.15, 0.1);
      playTone(784, 0.22, 'triangle', 0.16, 0.2);
    } else {
      game.textContent = isNewBest
        ? `${reactionTime} ms\n${rank}! (New Best)`
        : `${reactionTime} ms\n${rank}!`;

      if (isNewBest) {
        playTone(523, 0.1, 'triangle', 0.15, 0);
        playTone(784, 0.18, 'triangle', 0.15, 0.1);
      } else {
        playTone(520, 0.09, 'triangle', 0.12);
      }
    }
  }
}

// Mouse click support
game.addEventListener('click', handleAction);

// Spacebar support
document.addEventListener('keydown', (event) => {
  if (event.code === 'Space' && !event.repeat) {
    event.preventDefault();
    handleAction();
  }
});

// Mode toggle support (Endless vs 5-Round Challenge)
modeBtn.addEventListener('click', () => {
  clearTimeout(timeoutId);
  mode = mode === 'endless' ? 'challenge' : 'endless';
  scores = [];
  state = 'idle';

  modeBtn.textContent = mode === 'challenge' ? 'Mode: 5-Round' : 'Mode: Endless';
  modeBtn.classList.toggle('challenge-active', mode === 'challenge');

  game.className = 'idle';
  game.textContent =
    mode === 'challenge'
      ? '5-Round Challenge\nClick or Space'
      : 'Click or press Space';
  avgScoreEl.textContent = '--';
  updateTriesDisplay();

  modeBtn.blur();
});

// Reset button support
resetBtn.addEventListener('click', () => {
  clearTimeout(timeoutId);
  localStorage.removeItem('reactionBestScore');
  bestScore = null;
  scores = [];
  state = 'idle';

  game.className = 'idle';
  game.textContent =
    mode === 'challenge'
      ? '5-Round Challenge\nClick or Space'
      : 'Click or press Space';
  bestScoreEl.textContent = '--';
  avgScoreEl.textContent = '--';
  updateTriesDisplay();

  resetBtn.blur();
});

// Mute toggle support
muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  localStorage.setItem('reactionMuted', isMuted);
  muteBtn.textContent = isMuted ? 'Sound: Off' : 'Sound: On';
  muteBtn.blur();
});

// Background particle animation
const particlesContainer = document.getElementById('particles');
const particleCount = 30;

for (let i = 0; i < particleCount; i++) {
  const particle = document.createElement('span');
  particle.className = 'particle';

  const size = Math.random() * 6 + 4;           // 4px to 10px
  const duration = Math.random() * 8 + 6;       // 6s to 14s fall time
  const drift = (Math.random() - 0.5) * 80;     // -40px to +40px sway

  particle.style.width = `${size}px`;
  particle.style.height = `${size}px`;
  particle.style.left = `${Math.random() * 100}%`;
  particle.style.opacity = Math.random() * 0.5 + 0.25;
  particle.style.animationDuration = `${duration}s`;
  particle.style.animationDelay = `-${Math.random() * duration}s`;
  particle.style.setProperty('--drift', `${drift}px`);

  particlesContainer.appendChild(particle);
}
