// Gobble Run's renderer: every sprite is drawn with canvas paths — the turkey, the
// farmer, the farm and the kitchen are all original art, no images, no fonts to load.
// Screens: title, play (with HUD), caught and escaped, plus pause.
import { FIELD, FONT, PALETTE, STAGES, TURKEY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSED = 'paused';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.shake = 0;
  }

  addShake(amount) {
    this.shake = Math.max(this.shake, amount);
  }

  draw(state, screen, best, muted) {
    const ctx = this.ctx;
    const W = FIELD.width;
    const H = FIELD.height;
    ctx.save();
    if (this.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.shake *= 0.82;
    }
    this.drawBackground(ctx, state);
    this.drawGround(ctx, state);
    for (const hay of state.haystacks) if (hay.active) this.drawHaystack(ctx, hay);
    for (const item of state.pickups) if (item.active) this.drawPickup(ctx, item, state.time);
    for (const item of state.obstacles) if (item.active) this.drawObstacle(ctx, item, state.time);
    this.drawFarmer(ctx, state);
    if (!state.turkey.hidden) this.drawTurkey(ctx, state);
    else this.drawHiddenTurkey(ctx, state);
    this.drawParticles(ctx, state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) this.drawHud(ctx, state, muted);
    if (screen === SCREEN_TITLE) this.drawTitle(ctx, state, best);
    if (screen === SCREEN_OVER) this.drawEnd(ctx, state, best);
    if (screen === SCREEN_PAUSED) this.drawPaused(ctx);
    ctx.restore();
  }

  // ---------- scenery ----------

  drawBackground(ctx, state) {
    const W = FIELD.width;
    const H = FIELD.height;
    const kitchen = state.stage === 2;
    if (kitchen) {
      ctx.fillStyle = PALETTE.kitchenWall;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#d9b47e';
      for (let x = 0; x < W; x += 160) ctx.fillRect(x, 0, 4, H);
      // A window with the farm outside, and hanging pans.
      ctx.fillStyle = '#7a4a21';
      ctx.fillRect(880, 90, 300, 240);
      ctx.fillStyle = '#f7b267';
      ctx.fillRect(896, 106, 268, 208);
      ctx.fillStyle = '#fff3e0';
      ctx.beginPath();
      ctx.arc(1080, 170, 42, 0, 6.29);
      ctx.fill();
      ctx.fillStyle = '#a86b35';
      ctx.fillRect(1024, 96, 12, 228);
      ctx.fillRect(886, 200, 288, 12);
      ctx.fillStyle = '#3a3f4a';
      for (let i = 0; i < 4; i += 1) {
        // A hanging pan: ring with a handle sticking up.
        ctx.fillRect(172 + i * 130, 62, 8, 34);
        ctx.beginPath();
        ctx.arc(176 + i * 130, 122, 34, 0, 6.29);
        ctx.fill();
        ctx.fillStyle = '#c9ced6';
        ctx.beginPath();
        ctx.arc(176 + i * 130, 122, 22, 0, 6.29);
        ctx.fill();
        ctx.fillStyle = '#3a3f4a';
      }
      return;
    }
    const sky = ctx.createLinearGradient(0, 0, 0, 520);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.6, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 560);
    // Sun and drifting clouds.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1080, 110, 52, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 217, 125, 0.35)';
    ctx.beginPath();
    ctx.arc(1080, 110, 74, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = PALETTE.cloud;
    const cloudX = (state.distance * 8) % (W + 300) - 150;
    for (const [cx, cy, s] of [[cloudX, 90, 1], [cloudX + 420, 150, 0.7], [cloudX + 800, 70, 0.85]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70 * s, 22 * s, 0, 0, 6.29);
      ctx.ellipse(cx + 40 * s, cy + 6, 50 * s, 18 * s, 0, 0, 6.29);
      ctx.fill();
    }
    // Far hills, a red barn and a windmill silhouette.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 470 + Math.sin((x + state.distance * 4) * 0.004) * 26);
    ctx.lineTo(W, 560);
    ctx.lineTo(0, 560);
    ctx.fill();
    this.drawBarn(ctx, 150 - ((state.distance * 24) % 1600), 400);
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, 560);
    for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 540 + Math.sin((x + state.distance * 8) * 0.006) * 18);
    ctx.lineTo(W, FIELD.groundY);
    ctx.lineTo(0, FIELD.groundY);
    ctx.fill();
    // The stage name lives in the HUD (top right); the sky stays clean.
  }

  drawBarn(ctx, x, y) {
    if (x < -220 || x > FIELD.width + 40) return;
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(x, y, 190, 130);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x + 95, y - 62);
    ctx.lineTo(x + 202, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3e0';
    ctx.fillRect(x + 72, y + 58, 46, 72);
    ctx.strokeStyle = '#6e2a20';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 72, y + 58);
    ctx.lineTo(x + 118, y + 130);
    ctx.moveTo(x + 118, y + 58);
    ctx.lineTo(x + 72, y + 130);
    ctx.stroke();
  }

  drawGround(ctx, state) {
    const W = FIELD.width;
    const kitchen = state.stage === 2;
    ctx.fillStyle = kitchen ? PALETTE.kitchenFloor : PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, W, FIELD.height - FIELD.groundY);
    ctx.fillStyle = kitchen ? '#a86b35' : PALETTE.groundTop;
    ctx.fillRect(0, FIELD.groundY, W, 10);
    if (!kitchen) {
      // Fence posts scrolling past, and tufts of grass.
      ctx.fillStyle = PALETTE.fence;
      const offset = (state.distance * 24) % 120;
      for (let x = -offset; x < W; x += 120) {
        ctx.fillRect(x, FIELD.groundY - 44, 10, 44);
        ctx.fillRect(x + 10, FIELD.groundY - 30, 110, 8);
      }
      ctx.fillStyle = PALETTE.grass;
      for (let x = -((state.distance * 24) % 90); x < W; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, FIELD.groundY + 30);
        ctx.lineTo(x + 8, FIELD.groundY + 14);
        ctx.lineTo(x + 16, FIELD.groundY + 30);
        ctx.fill();
      }
    }
  }

  // ---------- actors ----------

  drawTurkey(ctx, state) {
    const t = state.turkey;
    const x = t.x;
    const y = t.y;
    const blink = t.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.45;
    const legSwing = t.onGround ? Math.sin(t.runCycle) * 12 : 4;
    const bodyY = t.onGround ? y + 6 + Math.abs(Math.sin(t.runCycle)) * -3 : y + 6;
    ctx.save();
    ctx.translate(x, bodyY);
    if (t.sliding) ctx.scale(1.25, 0.62);
    // Tail fan.
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = PALETTE.tail[i];
      ctx.save();
      ctx.translate(6, 26);
      ctx.rotate(-0.9 + i * 0.45);
      ctx.beginPath();
      ctx.ellipse(-16, -22, 10, 26, 0, 0, 6.29);
      ctx.fill();
      ctx.restore();
    }
    // Legs.
    ctx.strokeStyle = PALETTE.leg;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(26, 50);
    ctx.lineTo(26 + legSwing, 58);
    ctx.moveTo(40, 50);
    ctx.lineTo(40 - legSwing, 58);
    ctx.stroke();
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(32, 32, 34, 26, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyBelly;
    ctx.beginPath();
    ctx.ellipse(38, 40, 20, 14, 0, 0, 6.29);
    ctx.fill();
    // Wing, flapping while airborne.
    const flap = t.onGround ? Math.sin(t.runCycle * 1.4) * 0.15 : -0.9;
    ctx.fillStyle = '#6e3a1e';
    ctx.save();
    ctx.translate(28, 30);
    ctx.rotate(flap);
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 11, 0, 0, 6.29);
    ctx.fill();
    ctx.restore();
    // Head, beak, wattle, eye.
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.arc(62, 8, 13, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(72, 4);
    ctx.lineTo(88, 9);
    ctx.lineTo(72, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(66, 20, 5, 9, 0.3, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(66, 5, 2.6, 0, 6.29);
    ctx.fill();
    // Panic sweat drop when the farmer is close.
    if (state.farmerGap < 70) {
      ctx.fillStyle = '#bfe6ff';
      ctx.beginPath();
      ctx.arc(48, -14, 5, 0, 6.29);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawHiddenTurkey(ctx, state) {
    // Only the turkey's eyes peek out of the haystack.
    const hay = state.haystacks.find((h) => h.active && Math.abs(h.x - state.turkey.x) < 120);
    if (!hay) return;
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(hay.x + 34, hay.y + 16, 3.5, 0, 6.29);
    ctx.arc(hay.x + 50, hay.y + 16, 3.5, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(hay.x + 40, hay.y + 22);
    ctx.lineTo(hay.x + 48, hay.y + 22);
    ctx.lineTo(hay.x + 44, hay.y + 28);
    ctx.closePath();
    ctx.fill();
  }

  drawFarmer(ctx, state) {
    const gap = state.farmerGap;
    const x = state.turkey.x - gap - 56;
    if (x < -120) return;
    const t = state.turkey;
    const y = FIELD.groundY - 118;
    const searching = state.farmerSearching > 0;
    const swing = Math.sin(state.time * 11) * 10;
    ctx.save();
    ctx.translate(x, y);
    // Legs and overalls.
    ctx.strokeStyle = '#2e4a7a';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(24, 78);
    ctx.lineTo(24 + swing, 116);
    ctx.moveTo(40, 78);
    ctx.lineTo(40 - swing, 116);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(14, 44, 44, 40);
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(12, 34, 48, 26);
    // Pitchfork arm, reaching for the turkey.
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(56, 44);
    ctx.lineTo(78, 18);
    ctx.stroke();
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(78, 18);
      ctx.lineTo(78 + i * 7, 2);
      ctx.stroke();
    }
    // Head with straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(36, 20, 15, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(36, 10, 26, 7, 0, 0, 6.29);
    ctx.fill();
    ctx.fillRect(22, -6, 28, 14);
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(42, 18, 2.5, 0, 6.29);
    ctx.fill();
    // Angry brow, or a puzzled look while searching the haystacks.
    ctx.strokeStyle = '#1d1d1d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (searching) {
      ctx.arc(42, 12, 6, 0.3, 2.6);
    } else {
      ctx.moveTo(38, 12);
      ctx.lineTo(48, 15);
    }
    ctx.stroke();
    ctx.restore();
    if (searching) {
      ctx.fillStyle = '#fff3e0';
      ctx.font = `bold 22px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText('Where did that bird go?!', x + 10, y - 12);
    }
  }

  // ---------- obstacles, haystacks, pickups ----------

  drawObstacle(ctx, item, time) {
    if (item.kind === 'fence') {
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(item.x, item.y + 8, 8, item.height - 8);
      ctx.fillRect(item.x + item.width - 8, item.y + 8, 8, item.height - 8);
      ctx.fillRect(item.x, item.y + 18, item.width, 8);
      ctx.fillRect(item.x, item.y + 40, item.width, 8);
      ctx.fillStyle = '#e8c33c';
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText('JUMP!', item.x - 2, item.y - 6);
    } else if (item.kind === 'oven') {
      ctx.fillStyle = PALETTE.ovenBody;
      roundRect(ctx, item.x, item.y, item.width, item.height, 8);
      ctx.fill();
      ctx.fillStyle = '#20242e';
      roundRect(ctx, item.x + 12, item.y + 14, item.width - 24, 44, 6);
      ctx.fill();
      // Flames licking out of the oven door.
      ctx.fillStyle = PALETTE.ovenFire;
      const flicker = Math.sin(time * 14 + item.x) * 5;
      ctx.beginPath();
      ctx.moveTo(item.x + 22, item.y + 56);
      ctx.quadraticCurveTo(item.x + 32, item.y + 30 + flicker, item.x + 46, item.y + 56);
      ctx.quadraticCurveTo(item.x + 60, item.y + 34 + flicker, item.x + 70, item.y + 56);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff3e0';
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText('HOT OVEN — JUMP!', item.x - 14, item.y - 6);
    } else if (item.kind === 'pumpkin') {
      ctx.fillStyle = '#e07840';
      ctx.beginPath();
      ctx.ellipse(item.x + item.width / 2, item.y + item.height / 2 + 6, 30, 24, 0, 0, 6.29);
      ctx.fill();
      ctx.strokeStyle = '#b5541e';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.ellipse(item.x + item.width / 2 + i * 12, item.y + item.height / 2 + 6, 8, 24, 0, 0, 6.29);
        ctx.stroke();
      }
      ctx.fillStyle = '#4a7a2e';
      ctx.fillRect(item.x + item.width / 2 - 3, item.y - 4, 6, 12);
    } else if (item.kind === 'knife') {
      // A carving knife swinging at head height: slide under it!
      const swing = Math.sin(time * 6 + item.x * 0.05) * 0.25;
      ctx.save();
      ctx.translate(item.x + item.width / 2, item.y + 10);
      ctx.rotate(swing);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(-34, -8);
      ctx.lineTo(26, -8);
      ctx.lineTo(40, 0);
      ctx.lineTo(26, 8);
      ctx.lineTo(-34, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      roundRect(ctx, -52, -9, 20, 18, 5);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#fff3e0';
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText('DUCK! SLIDE!', item.x - 6, item.y - 6);
    }
  }

  drawHaystack(ctx, hay) {
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.moveTo(hay.x, hay.y + hay.height);
    ctx.quadraticCurveTo(hay.x + hay.width / 2, hay.y - 26, hay.x + hay.width, hay.y + hay.height);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b5892a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(hay.x + 12 + i * 14, hay.y + hay.height - 6);
      ctx.lineTo(hay.x + 18 + i * 14, hay.y + 14);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff3e0';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('HIDE! (hold ↓)', hay.x - 6, hay.y - 8);
  }

  drawPickup(ctx, item, time) {
    const bob = Math.sin(time * 4 + item.bob) * 4;
    const y = item.y + bob;
    if (item.kind === 'corn') {
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(item.x + 15, y + 15, 9, 15, 0.2, 0, 6.29);
      ctx.fill();
      ctx.strokeStyle = '#b5892a';
      ctx.lineWidth = 1.5;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(item.x + 15 + i * 5, y + 4);
        ctx.lineTo(item.x + 15 + i * 5, y + 26);
        ctx.stroke();
      }
      ctx.fillStyle = '#4a7a2e';
      ctx.fillRect(item.x + 12, y + 26, 6, 8);
    } else if (item.kind === 'feather') {
      ctx.fillStyle = PALETTE.feather;
      ctx.beginPath();
      ctx.ellipse(item.x + 17, y + 17, 8, 18, 0.5, 0, 6.29);
      ctx.fill();
      ctx.fillStyle = '#fff3e0';
      ctx.beginPath();
      ctx.ellipse(item.x + 17, y + 12, 3, 8, 0.5, 0, 6.29);
      ctx.fill();
    } else if (item.kind === 'pie') {
      ctx.fillStyle = PALETTE.pie;
      ctx.beginPath();
      ctx.moveTo(item.x, y + 26);
      ctx.lineTo(item.x + 32, y + 26);
      ctx.lineTo(item.x + 26, y + 8);
      ctx.lineTo(item.x + 6, y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e8a33c';
      ctx.beginPath();
      ctx.ellipse(item.x + 16, y + 10, 12, 5, 0, 0, 6.29);
      ctx.fill();
    }
  }

  drawParticles(ctx, state) {
    for (const p of state.particles) {
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.colour;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- HUD and screens ----------

  drawHud(ctx, state, muted) {
    const W = FIELD.width;
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, 16, 12, 560, 86, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.textAlign = 'left';
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 34, 48);
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillStyle = PALETTE.hudAccent;
    ctx.fillText(`DISTANCE ${Math.floor(state.distance)} m / 1500 m`, 34, 80);
    // Lives as hearts.
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < state.lives ? '#ff5340' : 'rgba(255,255,255,0.25)';
      const hx = 600 + i * 44;
      const hy = 52;
      ctx.beginPath();
      ctx.moveTo(hx + 10, hy + 10);
      ctx.bezierCurveTo(hx - 8, hy - 6, hx - 2, hy - 16, hx + 10, hy - 4);
      ctx.bezierCurveTo(hx + 22, hy - 16, hx + 28, hy - 6, hx + 10, hy + 10);
      ctx.closePath();
      ctx.fill();
    }
    // Farmer proximity meter: label row on top, bar below, so text never sits on the bar.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, 16, 108, 300, 56, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('FARMER', 26, 130);
    ctx.fillStyle = state.farmerGap < 70 ? '#ffb3a7' : PALETTE.muted;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(state.farmerGap < 70 ? 'RIGHT BEHIND YOU!' : 'Keep running!', 306, 130);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ff5340';
    const gapWidth = Math.max(8, (state.farmerGap / 150) * 280);
    roundRect(ctx, 26, 138, gapWidth, 16, 6);
    ctx.fill();
    // Dash stamina bar: same two-row layout.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, 330, 108, 246, 56, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillText('DASH (Shift)', 340, 130);
    ctx.fillStyle = '#7dd8ff';
    roundRect(ctx, 340, 138, Math.max(8, state.stamina * 200), 16, 6);
    ctx.fill();
    // Stage + mute, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText(STAGES[state.stage].name, W - 24, 48);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(muted ? 'M: sound OFF' : 'M: sound ON  ·  P: pause', W - 24, 76);
    ctx.textAlign = 'left';
  }

  drawTitle(ctx, state, best) {
    const W = FIELD.width;
    const H = FIELD.height;
    ctx.fillStyle = 'rgba(46, 26, 10, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.title;
    ctx.font = `bold 84px ${FONT}`;
    ctx.fillText('GOBBLE RUN', W / 2, 170);
    ctx.fillStyle = PALETTE.hudAccent;
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText('The Great Turkey Escape', W / 2, 220);
    ctx.fillStyle = PALETTE.title;
    ctx.font = `24px ${FONT}`;
    ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', W / 2, 268);
    ctx.fillText('Run 1500 m to the forest — jump the fences and ovens,', W / 2, 302);
    ctx.fillText('slide under the carving knives, and hide in the haystacks!', W / 2, 336);
    // Controls card.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, W / 2 - 330, 380, 660, 118, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('SPACE / ↑ / CLICK — jump        ↓ — slide / hide in hay', W / 2, 420);
    ctx.fillText('SHIFT — dash        M — sound        P — pause', W / 2, 458);
    ctx.fillStyle = '#7dd8ff';
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText('▶  PRESS SPACE OR CLICK TO RUN', W / 2, 560);
    if (best > 0) {
      ctx.fillStyle = PALETTE.hudAccent;
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillText(`Best score: ${best}`, W / 2, 606);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT}`;
    ctx.fillText('An original game — no turkeys were harmed in the making of this escape.', W / 2, 668);
    ctx.textAlign = 'left';
  }

  drawEnd(ctx, state, best) {
    const W = FIELD.width;
    const H = FIELD.height;
    ctx.fillStyle = state.escaped ? 'rgba(20, 60, 30, 0.6)' : 'rgba(60, 16, 10, 0.62)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    if (state.escaped) {
      ctx.fillStyle = '#b8ff9e';
      ctx.font = `bold 80px ${FONT}`;
      ctx.fillText('ESCAPED!', W / 2, 210);
      ctx.fillStyle = PALETTE.title;
      ctx.font = `30px ${FONT}`;
      ctx.fillText('You made it to the forest. No Thanksgiving dinner for you —', W / 2, 272);
      ctx.fillText('just pine cones, freedom, and all the corn you can eat.', W / 2, 312);
    } else {
      ctx.fillStyle = '#ff8a75';
      ctx.font = `bold 80px ${FONT}`;
      ctx.fillText('CAUGHT!', W / 2, 210);
      ctx.fillStyle = PALETTE.title;
      ctx.font = `30px ${FONT}`;
      ctx.fillText('The farmer got you. The oven was already warm…', W / 2, 272);
      ctx.fillText('But every turkey deserves a second chance.', W / 2, 312);
    }
    ctx.fillStyle = PALETTE.hudAccent;
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText(`Score ${Math.floor(state.score)}   ·   Distance ${Math.floor(state.distance)} m`, W / 2, 392);
    if (best > 0 && state.score >= best && state.score > 0) {
      ctx.fillStyle = '#7dd8ff';
      ctx.font = `bold 24px ${FONT}`;
      ctx.fillText('★ New best score! ★', W / 2, 436);
    }
    ctx.fillStyle = '#7dd8ff';
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText('▶  PRESS SPACE OR CLICK TO RUN AGAIN', W / 2, 520);
    ctx.textAlign = 'left';
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(20, 20, 30, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.title;
    ctx.font = `bold 56px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 340);
    ctx.font = `24px ${FONT}`;
    ctx.fillText('Press P to keep running', FIELD.width / 2, 390);
    ctx.textAlign = 'left';
  }
}
