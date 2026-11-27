// The screenshot scenes behind ?shot=title|play|caught|escaped. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (jump the fences and ovens, slide under the knives, hide in the
// haystacks when the farmer closes in, dash when he is near), so the frame is what
// a short game really looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, KIND_HAYSTACK, KIND_KNIFE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const ESCAPED_START_DISTANCE = 1420;
const END_LIMIT_SECONDS = 600;
/**
 * Reaction factor: the play scene's pilot times its jumps right; the caught scene's
 * reacts late, so it clips obstacles once they speed up, as a hurried player is.
 */
const REACTION_PLAY = 1.0;
const REACTION_CAUGHT = 0.45;
const SAMPLE = 1 / 30;

/** The nearest threat ahead of the turkey, if any, and how far away it is (px). */
function nearestThreat(state) {
  const turkey = state.turkey;
  let best = null;
  let bestDistance = Infinity;
  for (const item of state.obstacles) {
    if (!item.active) continue;
    const distance = item.x - (turkey.x + 64);
    if (distance < -20 || distance > 420) continue;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = item;
    }
  }
  return { threat: best, distance: bestDistance };
}

/** The nearest haystack ahead the turkey could hide in. */
function nearestHaystack(state) {
  const turkey = state.turkey;
  for (const hay of state.haystacks) {
    if (!hay.active) continue;
    const distance = hay.x - turkey.x;
    if (distance > -10 && distance < 200) return hay;
  }
  return null;
}

/** Steer one step: jump, slide or dash, from what is ahead and how close the farmer is. */
function autopilot(state, reaction) {
  const turkey = state.turkey;
  const action = { jump: false, slideHeld: false, dash: false };
  const { threat, distance } = nearestThreat(state);
  // Jump timing from the jump arc: the arc's peak is ~0.45 s out, so jump when the
  // obstacle is about speed * 0.45 - 68 px ahead, landing just past it. Jumping
  // earlier clips the obstacle on the way down; the old fixed distance did that.
  // A slow reaction (the caught scene) jumps late and clips the obstacle instead.
  const jumpDistance = (state.speed * 0.45 - 68) * reaction;
  // A carving knife anywhere near ahead forbids jumping: the turkey would land on it.
  let knifeNear = false;
  for (const item of state.obstacles) {
    if (!item.active || item.kind !== KIND_KNIFE) continue;
    const d = item.x - (turkey.x + 64);
    if (d > -20 && d < 420) knifeNear = true;
  }
  if (threat) {
    if (threat.kind === KIND_KNIFE) {
      // Slide early enough that the slide still covers the knife's whole width.
      if (distance < jumpDistance + 30) action.slideHeld = true;
    } else if (!knifeNear && distance < jumpDistance && turkey.onGround) {
      action.jump = true;
    } else if (knifeNear && turkey.onGround) {
      action.slideHeld = true;
    }
  }
  // Hide when the farmer is breathing down the turkey's neck and a haystack is near.
  if (state.farmerGap < 75 && turkey.onGround && !threat) {
    const hay = nearestHaystack(state);
    if (hay) action.slideHeld = true;
  }
  // Dash for daylight when the farmer is close and stamina allows.
  if (state.farmerGap < 60 && state.stamina > 0.4) action.dash = true;
  return action;
}

/**
 * Set `world` to the named scene (title, play, caught or escaped; any other name is
 * title) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'caught' && name !== 'escaped') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { jump: false, slideHeld: false, dash: false });
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'escaped') {
    // Start the final stretch so the frame shows the escape itself. The score
    // reflects the 1420 m already run, not just the last few metres.
    world.state.distance = ESCAPED_START_DISTANCE;
    world.state.score = 1180;
    world.state.farmerGap = 120;
  }
  const reaction = name === 'caught' ? REACTION_CAUGHT : REACTION_PLAY;
  const limit = name === 'caught' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    const events = world.step(STEP, autopilot(world.state, reaction));
    if (events & EVENT_OVER) break;
  }
  const over = world.state.over;
  // Screenshot scenes never claim a best score, so no "New best" badge is drawn.
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: 0 };
}
