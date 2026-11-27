// Gobble Run's world: the turkey, the chasing farmer, the obstacles, the pickups
// and the three stages of the escape. Pure simulation — no drawing, no sound —
// stepped at a fixed 1/60 s so a seeded run is perfectly repeatable.
import {
  DASH,
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  LIVES,
  OBSTACLE,
  PICKUP,
  POOL_SIZE,
  PX_PER_METRE,
  STAGES,
  STEP,
  TURKEY,
} from './config.js';
import { createRandom } from './random.js';

export const EVENT_OVER = 1;
export const EVENT_HIT = 2;
export const EVENT_PICKUP = 4;
export const EVENT_HIDE = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_STAGE = 32;

export const KIND_FENCE = 'fence';
export const KIND_OVEN = 'oven';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_KNIFE = 'knife';
export const KIND_HAYSTACK = 'haystack';
export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';
export const KIND_PIE = 'pie';

export class GobbleWorld {
  constructor(seed = 1) {
    this.seed = seed;
    this.random = createRandom(seed);
    this.state = null;
    this.reset();
  }

  reset() {
    this.random = createRandom(this.seed);
    this.lastSpawnKind = null;
    this.state = {
      time: 0,
      distance: 0,
      score: 0,
      lives: LIVES,
      stage: 0,
      speed: TURKEY.runSpeed,
      turkey: {
        x: TURKEY.x,
        y: FIELD.groundY - TURKEY.height,
        vy: 0,
        onGround: true,
        sliding: false,
        slideTimer: 0,
        hidden: false,
        hideTimer: 0,
        invulnerable: 0,
        stumbleTimer: 0,
        runCycle: 0,
      },
      farmerGap: FARMER.startGap,
      farmerSearching: 0,
      stamina: 1,
      dashing: false,
      dashTimer: 0,
      spawnTimer: 1.2,
      obstacles: [],
      pickups: [],
      haystacks: [],
      particles: [],
      over: false,
      escaped: false,
      cause: '',
      best: 0,
    };
  }

  get stageDef() {
    return STAGES[this.state.stage];
  }

  /** Current scroll speed, with stage bonus, dash boost and stumble slow. */
  currentSpeed() {
    const stage = this.stageDef;
    let speed = TURKEY.runSpeed + stage.speedBonus;
    if (this.state.dashing) speed += DASH.boost;
    if (this.state.turkey.stumbleTimer > 0) speed *= TURKEY.stumbleSlow;
    return speed;
  }

  spawn() {
    const s = this.state;
    const roll = this.random();
    const x = FIELD.width + 40 + this.random() * 160;
    if (roll < 0.52) {
      // An obstacle to jump over — or, for the knife, to slide under.
      const kinds = [KIND_FENCE, KIND_OVEN, KIND_PUMPKIN, KIND_KNIFE];
      let kind = kinds[Math.floor(this.random() * kinds.length)];
      // Fairness: never put a carving knife right behind a jumpable obstacle —
      // the turkey would land from its jump straight onto the blade. Give corn instead.
      const jumpables = [KIND_FENCE, KIND_OVEN, KIND_PUMPKIN];
      if (kind === KIND_KNIFE && jumpables.includes(this.lastSpawnKind)) {
        kind = KIND_CORN;
      }
      if (kind === KIND_CORN) {
        s.pickups.push({
          kind, x, y: FIELD.groundY - PICKUP.corn.size - 6,
          width: PICKUP.corn.size, height: PICKUP.corn.size, active: true, bob: this.random() * 6.28,
        });
        this.lastSpawnKind = KIND_CORN;
        return;
      }
      const def = OBSTACLE[kind];
      s.obstacles.push({
        kind, x, y: FIELD.groundY - def.height,
        width: def.width, height: def.height, active: true, passed: false,
      });
      this.lastSpawnKind = kind;
    } else if (roll < 0.68) {
      // A haystack to hide in when the farmer closes in.
      s.haystacks.push({ kind: KIND_HAYSTACK, x, y: FIELD.groundY - 58, width: 86, height: 58, active: true });
    } else {
      // A pickup: corn on the ground, or floating where a jump earns it.
      const kinds = [KIND_CORN, KIND_CORN, KIND_CORN, KIND_FEATHER, KIND_PIE];
      const kind = kinds[Math.floor(this.random() * kinds.length)];
      const def = PICKUP[kind];
      const high = this.random() < 0.4;
      s.pickups.push({
        kind, x, y: high ? FIELD.groundY - 150 : FIELD.groundY - def.size - 6,
        width: def.size, height: def.size, active: true, bob: this.random() * 6.28,
      });
    }
    if (s.obstacles.length + s.pickups.length + s.haystacks.length > POOL_SIZE) {
      s.obstacles = s.obstacles.slice(-POOL_SIZE);
    }
  }

  burst(x, y, colour, count) {
    const s = this.state;
    for (let i = 0; i < count; i += 1) {
      s.particles.push({
        x, y, colour,
        vx: (this.random() - 0.5) * 320, vy: -60 - this.random() * 220,
        life: 0.5 + this.random() * 0.4, age: 0, size: 3 + this.random() * 4,
      });
    }
  }

  turkeyBox() {
    const t = this.state.turkey;
    const height = t.sliding ? 30 : TURKEY.height;
    return { x: t.x + 6, y: t.y + (TURKEY.height - height), width: TURKEY.width - 12, height };
  }

  overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  /** One fixed step. `action` is { jump, slideHeld, dash }. Returns an event bitmask. */
  step(dt, action) {
    const s = this.state;
    if (s.over) return EVENT_OVER;
    let events = 0;
    s.time += dt;
    const t = s.turkey;

    // --- dash and stamina ---
    if (action.dash && s.stamina > 0.25 && !s.dashing) {
      s.dashing = true;
      s.dashTimer = DASH.duration;
    }
    if (s.dashing) {
      s.dashTimer -= dt;
      s.stamina = Math.max(0, s.stamina - dt / DASH.duration);
      if (s.dashTimer <= 0) s.dashing = false;
    } else {
      s.stamina = Math.min(1, s.stamina + dt / DASH.refill);
    }

    // --- jump / slide / hide ---
    if (action.jump && t.onGround && !t.sliding && !t.hidden) {
      t.vy = -TURKEY.jumpVelocity;
      t.onGround = false;
    }
    if (action.slideHeld && t.onGround && !t.hidden) {
      if (!t.sliding) t.slideTimer = TURKEY.slideTime;
      t.sliding = true;
    }
    if (t.sliding) {
      t.slideTimer -= dt;
      if (t.slideTimer <= 0 || !t.onGround) t.sliding = false;
    }
    t.vy += TURKEY.gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= FIELD.groundY - TURKEY.height) {
      t.y = FIELD.groundY - TURKEY.height;
      t.vy = 0;
      t.onGround = true;
    }
    if (t.invulnerable > 0) t.invulnerable -= dt;
    if (t.stumbleTimer > 0) t.stumbleTimer -= dt;
    if (t.hideTimer > 0) {
      t.hideTimer -= dt;
      if (t.hideTimer <= 0) t.hidden = false;
    }

    // --- scroll, distance, stage ---
    const speed = this.currentSpeed();
    s.speed = speed;
    s.distance += (speed * dt) / PX_PER_METRE;
    s.score += (speed * dt) / PX_PER_METRE * 0.2;
    const stageIndex = s.distance < STAGES[0].until ? 0 : s.distance < STAGES[1].until ? 1 : 2;
    if (stageIndex !== s.stage) {
      s.stage = stageIndex;
      events |= EVENT_STAGE;
    }
    t.runCycle += dt * (speed / 28);

    // --- the farmer: closes in on every stumble, falls back while the turkey runs clean ---
    if (s.farmerSearching > 0) {
      s.farmerSearching -= dt;
      s.farmerGap = Math.min(FARMER.maxGap, s.farmerGap + FARMER.pullAway * dt * 2);
    } else if (!t.hidden) {
      s.farmerGap = Math.min(FARMER.maxGap, s.farmerGap + FARMER.pullAway * dt);
      if (s.dashing) s.farmerGap = Math.min(FARMER.maxGap, s.farmerGap + 60 * dt);
    }
    if (s.farmerGap <= 0) {
      s.over = true;
      s.escaped = false;
      s.cause = 'caught';
      return events | EVENT_OVER;
    }

    // --- spawning ---
    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0) {
      this.spawn();
      s.spawnTimer = this.stageDef.spawnEvery * (0.85 + this.random() * 0.3);
    }

    // --- move everything left, cull what passed ---
    const move = (list) => {
      for (const item of list) item.x -= speed * dt;
      return list.filter((item) => item.active && item.x + item.width > -40);
    };
    s.obstacles = move(s.obstacles);
    s.pickups = move(s.pickups);
    s.haystacks = move(s.haystacks);
    for (const p of s.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
    }
    s.particles = s.particles.filter((p) => p.age < p.life);

    // --- hiding in a haystack ---
    const box = this.turkeyBox();
    if (!t.hidden && action.slideHeld && t.onGround) {
      for (const hay of s.haystacks) {
        if (hay.active && this.overlaps(box, hay)) {
          t.hidden = true;
          t.hideTimer = 1.5;
          s.farmerSearching = 1.2;
          s.farmerGap = Math.min(FARMER.maxGap, s.farmerGap + FARMER.hideRestore);
          events |= EVENT_HIDE;
          this.burst(hay.x + hay.width / 2, hay.y, '#e8c33c', 10);
          break;
        }
      }
    }

    // --- pickups ---
    for (const item of s.pickups) {
      if (!item.active || t.hidden) continue;
      if (this.overlaps(box, item)) {
        item.active = false;
        const def = PICKUP[item.kind];
        s.score += def.points;
        events |= EVENT_PICKUP;
        if (item.kind === KIND_FEATHER) {
          t.invulnerable = Math.max(t.invulnerable, def.invincibleSeconds);
          this.burst(item.x, item.y, '#ffd94a', 14);
        } else if (item.kind === KIND_PIE) {
          s.lives = Math.min(LIVES, s.lives + 1);
          this.burst(item.x, item.y, '#c96a2e', 10);
        } else {
          this.burst(item.x, item.y, '#f2c94c', 8);
        }
      }
    }

    // --- obstacles ---
    for (const item of s.obstacles) {
      if (!item.active || t.hidden) continue;
      if (item.kind === KIND_KNIFE) {
        // The blade swings at head height: only a slide passes under it.
        if (!t.sliding && this.overlaps(box, item)) {
          if (this.hitObstacle(item)) events |= EVENT_HIT;
        } else if (item.x + item.width < t.x && !item.passed) {
          item.passed = true;
          s.score += OBSTACLE.knife.points;
        }
        continue;
      }
      if (this.overlaps(box, item)) {
        if (this.hitObstacle(item)) events |= EVENT_HIT;
      } else if (item.x + item.width < t.x && !item.passed) {
        item.passed = true;
        s.score += OBSTACLE[item.kind].points;
      }
    }
    if (s.over) return events | EVENT_OVER;

    // --- escape! ---
    if (s.distance >= ESCAPE_DISTANCE) {
      s.over = true;
      s.escaped = true;
      s.cause = 'escaped';
      return events | EVENT_OVER | EVENT_ESCAPED;
    }
    return events;
  }

  /** Returns true when the hit actually cost a life (false while invincible). */
  hitObstacle(item) {
    const s = this.state;
    const t = s.turkey;
    item.active = false;
    if (t.invulnerable > 0) return false;
    s.lives -= 1;
    s.farmerGap -= FARMER.stumbleLoss;
    t.invulnerable = TURKEY.invulnerable;
    t.stumbleTimer = TURKEY.stumbleSlow;
    this.burst(t.x + TURKEY.width / 2, t.y + 20, '#e8a33c', 16);
    if (s.lives <= 0) {
      s.over = true;
      s.escaped = false;
      s.cause = 'caught';
    }
    return true;
  }
}
