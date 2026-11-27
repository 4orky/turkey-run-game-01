// Gobble Run — the game loop and screens. Wires input, world, renderer and sounds
// together; the world itself lives in world.js and knows nothing of the browser.
// A ?shot=title|play|caught|escaped URL draws one deterministic screenshot scene
// instead of starting the interactive game.
import { FIELD, STEP } from './config.js';
import { GobbleWorld, EVENT_ESCAPED, EVENT_HIDE, EVENT_HIT, EVENT_OVER, EVENT_PICKUP } from './world.js';
import { Renderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1) || 1;

const world = new GobbleWorld(seed);
const renderer = new Renderer(canvas);
const sounds = new SoundBank();
const input = new Input(canvas);

let screen = SCREEN_TITLE;
let best = 0;
let wasSliding = false;
try {
  best = Number(window.localStorage.getItem('gobble-run.best') || 0) || 0;
} catch {
  best = 0;
}

function saveBest() {
  const score = Math.floor(world.state.score);
  if (score > best) {
    best = score;
    try {
      window.localStorage.setItem('gobble-run.best', String(best));
    } catch {
      // Private browsing may refuse storage; the game plays on regardless.
    }
  }
}

function startGame() {
  world.reset();
  world.state.best = best;
  screen = SCREEN_PLAY;
  sounds.ensure();
  sounds.gobble();
  setStatus('The turkey is running! Jump the fences, slide under the knives, hide in the haystacks.');
}

function setStatus(text) {
  if (status) status.textContent = text;
}

function handleEvents(events) {
  if (events & EVENT_PICKUP) sounds.pickup();
  if (events & EVENT_HIDE) sounds.hide();
  if (events & EVENT_HIT) {
    sounds.stumble();
    renderer.addShake(12);
  }
  if (events & EVENT_OVER) {
    saveBest();
    screen = SCREEN_OVER;
    if (events & EVENT_ESCAPED) {
      sounds.escaped();
      setStatus('Escaped! The turkey made it to the forest.');
    } else {
      sounds.caught();
      setStatus('Caught! The farmer got the turkey. Press Space to run again.');
    }
  }
}

function stepGame(pressed) {
  if (pressed.mute) {
    const muted = sounds.toggleMute();
    setStatus(muted ? 'Sound off.' : 'Sound on.');
  }
  if (screen === SCREEN_TITLE) {
    if (pressed.start || pressed.jump || pressed.click) startGame();
    return;
  }
  if (screen === SCREEN_OVER) {
    if (pressed.start || pressed.jump || pressed.click) startGame();
    return;
  }
  if (pressed.pause) {
    screen = screen === SCREEN_PAUSED ? SCREEN_PLAY : SCREEN_PAUSED;
    setStatus(screen === SCREEN_PAUSED ? 'Paused.' : 'Running!');
    return;
  }
  if (screen !== SCREEN_PLAY) return;
  const action = { jump: pressed.jump, slideHeld: input.slideHeld, dash: pressed.dash };
  if (pressed.jump) sounds.jump();
  if (pressed.dash) sounds.dash();
  if (input.slideHeld && world.state.turkey.onGround && !wasSliding) sounds.slide();
  wasSliding = input.slideHeld && world.state.turkey.onGround;
  const events = world.step(STEP, action);
  handleEvents(events);
}

// ---------- screenshot mode: one deterministic frame, no loop ----------
if (shotName) {
  const staged = stageShot(shotName, world);
  renderer.draw(world.state, staged.screen, staged.best, true);
  document.title = `Gobble Run — ${shotName}`;
  setStatus(`Gobble Run screenshot scene: ${shotName}.`);
} else {
  // ---------- interactive mode: fixed-step loop ----------
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      stepGame(input.consume());
    }
    renderer.draw(world.state, screen, best, sounds.muted);
    requestAnimationFrame(frame);
  }
  // A gentle idle animation behind the title screen.
  world.reset();
  requestAnimationFrame(frame);
}
