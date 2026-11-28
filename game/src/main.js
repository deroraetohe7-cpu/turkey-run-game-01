// main.js — Turkey Run. The game loop, the states (title, play,
// pause, caught, escaped), collisions, the camera and the menus.
// The turkey runs from the coop at 0m to the forest gate at
// 1200m while the farmer chases it and knives fall. Three lives.
// Reach the gate and you are Thanksgiving's one that got away.
import { COLORS, FARMER, SCORE, STAGES, TURKEY, VIEW, WORLD } from './config.js';
import { makeRng } from './random.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { World } from './world.js';
import { drawSky, drawHills, drawGround, drawOven, drawGate, drawHud, drawCenterPanel, stageAtMetres } from './render.js';
import { parseShot, setupPlayShot, setupEndShot } from './shots.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.seed = 1;
    this.state = 'title'; // title | playing | paused | caught | escaped
    this.time = 0;
    this.runTimeSec = 0;
    this.score = 0;
    this.cameraX = 0;
    this.buttons = [];
    this.confetti = [];
    this.shake = 0;
    this.flashRed = 0;
    this.bestScore = 0;
    this.shotMode = null;
    this.reset(this.seed);
  }

  reset(seed) {
    this.seed = seed;
    const rng = makeRng(seed);
    this.rng = rng;
    this.turkey = new Turkey(260, WORLD.groundY - TURKEY.radius);
    // The farmer starts behind the turkey, by the coop: he chases
    // from behind, so running right is always running away.
    this.farmer = new Farmer(40, WORLD.groundY - FARMER.radius, STAGES[0].farmerSpeed);
    this.world = new World(seed, rng);
    this.score = 0;
    this.runTimeSec = 0;
    this.cameraX = 0;
    this.confetti = [];
    this.shake = 0;
    this.flashRed = 0;
    this.farmer.speed = STAGES[0].farmerSpeed;
  }

  startRun() {
    this.reset(this.seed);
    this.state = 'playing';
    this.sounds.unlock();
    this.sounds.gobble();
  }

  // The farmer's speed and the knife rain follow the stage the
  // turkey has reached.
  currentStage() {
    return stageAtMetres(this.turkey.distanceMetres);
  }

  update(dt) {
    this.time += dt;
    if (this.state === 'playing') {
      this.runTimeSec += dt;
      const stage = this.currentStage();
      this.farmer.speed = stage.farmerSpeed;

      if (this.input.wantsDash()) {
        if (this.turkey.startDash()) this.sounds.whoosh();
      }
      // Mouse steering: hold the button and the turkey runs
      // toward the pointer (screen space -> world space).
      let mouseSteer = null;
      if (this.input.mouse.down) {
        const wx = this.input.mouse.x + this.cameraX;
        const wy = this.input.mouse.y;
        const dx = wx - this.turkey.x;
        const dy = wy - this.turkey.y;
        const len = Math.hypot(dx, dy);
        if (len > 24) mouseSteer = { x: dx / len, y: dy / len };
      }
      this.turkey.update(dt, this.input.moveVector(), mouseSteer);

      this.farmer.update(dt, this.turkey, this.world.bales, this.rng, (fx, fy, tx, ty) => {
        this.world.spawnThrownKnife(fx, fy, tx, ty);
        this.sounds.whoosh();
      });

      const ovenHit = this.world.update(dt, this.turkey, stage, () => this.sounds.whoosh());
      if (ovenHit === 'oven') {
        this.hurtTurkey(this.turkey.x, this.turkey.y - 40, true);
        this.sounds.sizzle();
      }

      // Pickups.
      const gained = this.world.collect(this.turkey, (kind) => this.sounds.pickup());
      this.score += gained;
      // Distance itself scores: one point a metre, counted live.
      this.score += Math.max(0, Math.floor(this.turkey.distanceMetres) - Math.floor((this.turkey.distanceMetres - this.turkey.vx * dt / WORLD.pxPerMetre)));

      // Knives.
      const knife = this.world.touchingKnife(this.turkey);
      if (knife) {
        this.hurtTurkey(knife.x, knife.y, false);
        knife.stuck = true;
        knife.stuckTimer = 0;
      }

      // The farmer's grab.
      if (this.farmer.touching(this.turkey) && this.farmer.grabCooldown <= 0) {
        this.farmer.grabCooldown = 1.2;
        this.hurtTurkey(this.farmer.x, this.farmer.y, false, true);
      }

      // Escaped! The forest gate. (The gate stands at 1200m; the
      // turkey is through it once it is 10m out, inside the clamp
      // on its position.)
      if (this.turkey.distanceMetres >= WORLD.lengthMetres - 10) {
        this.escape();
      }

      // Camera follows the turkey, clamped to the world.
      const targetCam = this.turkey.x - VIEW.width * 0.35;
      this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 5);
      this.cameraX = Math.max(0, Math.min(WORLD.lengthMetres * WORLD.pxPerMetre - VIEW.width, this.cameraX));

      if (this.input.pressed('p') || this.input.pressed('escape')) {
        this.state = 'paused';
      }
    } else if (this.state === 'caught' || this.state === 'escaped') {
      // Confetti drifts on the escape screen.
      for (const c of this.confetti) {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        if (c.y > VIEW.height + 10) {
          c.y = -10;
          c.x = Math.random() * VIEW.width;
        }
      }
    }

    if (this.input.pressed('m')) {
      const muted = this.sounds.toggleMute();
      this.muted = muted;
    }
    if (this.input.pressed('r') && (this.state === 'caught' || this.state === 'escaped' || this.state === 'paused')) {
      this.startRun();
    }
    if (this.input.pressed('enter') && (this.state === 'title' || this.state === 'caught' || this.state === 'escaped')) {
      this.startRun();
    }

    this.shake = Math.max(0, this.shake - dt * 2.2);
    this.flashRed = Math.max(0, this.flashRed - dt * 1.8);
    this.input.endFrame();
  }

  hurtTurkey(fromX, fromY, isOven, isGrab) {
    if (this.turkey.invuln > 0) return;
    const alive = this.turkey.takeHit(fromX, fromY);
    this.sounds.hurt();
    this.shake = 0.6;
    this.flashRed = 0.8;
    // A grab scares the turkey into a fresh dash: the squawk that
    // gets it free is also its way out, if the player uses it.
    if (isGrab) this.turkey.dashCooldown = 0;
    if (!alive) {
      this.state = 'caught';
      this.sounds.caught();
      this.bestScore = Math.max(this.bestScore, this.score);
    }
  }

  escape() {
    this.state = 'escaped';
    this.score += SCORE.escapeBonus;
    if (this.turkey.lives === 1) this.score += SCORE.lastLifeBonus;
    this.sounds.escape();
    this.bestScore = Math.max(this.bestScore, this.score);
    this.confetti = [];
    for (let i = 0; i < 120; i++) {
      this.confetti.push({
        x: Math.random() * VIEW.width,
        y: Math.random() * VIEW.height * 0.5 - 40,
        vx: (Math.random() - 0.5) * 40,
        vy: 50 + Math.random() * 70,
        color: ['#e74c3c', '#f1c40f', '#2ecc71', '#e67e22', '#9b59b6'][i % 5],
        size: 6 + (i % 4) * 2,
      });
    }
  }

  // Which menu button, if any, is under the mouse right now.
  hoveredButton() {
    for (const b of this.buttons) {
      if (this.input.mouse.x >= b.x && this.input.mouse.x <= b.x + b.w &&
          this.input.mouse.y >= b.y && this.input.mouse.y <= b.y + b.h) {
        return b;
      }
    }
    return null;
  }

  handleClicks() {
    if (!this.input.mouse.clicked) return;
    this.sounds.unlock();
    const b = this.hoveredButton();
    if (!b) return;
    this.sounds.click();
    if (b.action === 'start') this.startRun();
    if (b.action === 'again') this.startRun();
    if (b.action === 'resume') this.state = 'playing';
    if (b.action === 'title') {
      this.reset(this.seed);
      this.state = 'title';
    }
    if (b.action === 'mute') {
      this.muted = this.sounds.toggleMute();
    }
  }

  render() {
    const ctx = this.ctx;
    const stage = this.state === 'title' ? STAGES[0] : this.currentStage();
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake * 14, (Math.random() - 0.5) * this.shake * 14);
    }
    drawSky(ctx, stage, this.time);
    drawHills(ctx, this.cameraX, stage);
    drawGround(ctx, this.cameraX, stage);
    if (stage.name === 'The Kitchen' || this.turkey.distanceMetres > 850) {
      drawOven(ctx, this.cameraX, this.time);
    }
    drawGate(ctx, this.cameraX);

    // World objects, back to front.
    const toScreenX = (wx) => wx - this.cameraX;
    for (const bale of this.world.bales) {
      const sx = toScreenX(bale.x);
      if (sx < -80 || sx > VIEW.width + 80) continue;
      this.world.drawBale(ctx, sx, bale.y, bale, this.time);
    }
    for (const p of this.world.pickups) {
      if (p.taken) continue;
      const sx = toScreenX(p.x);
      if (sx < -40 || sx > VIEW.width + 40) continue;
      this.world.drawPickup(ctx, sx, p.y, p, this.time);
    }
    for (const k of this.world.knives) {
      const sx = toScreenX(k.x);
      if (sx < -40 || sx > VIEW.width + 40) continue;
      this.world.drawKnife(ctx, sx, k.y, k);
    }
    this.farmer.draw(ctx, toScreenX(this.farmer.x), this.farmer.y, this.time);
    this.turkey.draw(ctx, toScreenX(this.turkey.x), this.turkey.y, this.time);

    // Escape confetti.
    for (const c of this.confetti) {
      ctx.fillStyle = c.color;
      ctx.fillRect(c.x, c.y, c.size, c.size * 0.6);
    }

    // Red flash on a hit.
    if (this.flashRed > 0) {
      ctx.fillStyle = `rgba(231, 76, 60, ${this.flashRed * 0.28})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }

    if (this.state === 'playing' || this.state === 'paused') {
      drawHud(ctx, {
        score: this.score,
        distance: this.turkey.distanceMetres,
        lives: this.turkey.lives,
        maxLives: TURKEY.maxLives,
        dashFrac: 1 - this.turkey.dashCooldown / TURKEY.dashCooldownSec,
        stage,
        muted: this.muted,
      });
      // Stage hint, fading in when the stage changes.
      ctx.fillStyle = 'rgba(255, 248, 231, 0.9)';
      ctx.font = 'italic 17px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(stage.hint, VIEW.width / 2, 92);
    }
    ctx.restore();

    // Menus on top of the world.
    this.buttons = [];
    if (this.state === 'title') {
      this.buttons = drawCenterPanel(ctx, [
        { text: '🦃  TURKEY RUN', font: 'bold 44px sans-serif', color: '#f1c40f' },
        { text: 'Thanksgiving is coming. The farmer is coming faster.', font: '20px sans-serif' },
        { text: 'Run 1200m to the forest gate. Dodge knives, dodge the oven,', font: '20px sans-serif' },
        { text: 'hide behind hay bales — and do not let the farmer catch you.', font: '20px sans-serif' },
        { text: 'Move: WASD / arrows / hold mouse  •  Dash: Space  •  Pause: P  •  Mute: M', font: '17px sans-serif', color: '#f5d76e' },
      ], [{ label: '▶  START THE RUN', action: 'start', hot: true }]);
    } else if (this.state === 'paused') {
      this.buttons = drawCenterPanel(ctx, [
        { text: 'PAUSED', font: 'bold 38px sans-serif', color: '#f1c40f' },
        { text: 'Score ' + this.score + '  •  ' + Math.floor(this.turkey.distanceMetres) + 'm run', font: '20px sans-serif' },
      ], [
        { label: 'RESUME', action: 'resume', hot: true },
        { label: 'RESTART', action: 'again' },
      ]);
    } else if (this.state === 'caught') {
      this.buttons = drawCenterPanel(ctx, [
        { text: 'CAUGHT!', font: 'bold 44px sans-serif', color: '#e74c3c' },
        { text: 'The farmer has you. Thanksgiving dinner it is.', font: '22px sans-serif' },
        { text: 'Score ' + this.score + '  •  Distance ' + Math.floor(this.turkey.distanceMetres) + 'm  •  Best ' + this.bestScore, font: '20px sans-serif' },
        { text: 'Tip: dash through the farmer, hide behind hay bales.', font: '17px sans-serif', color: '#f5d76e' },
      ], [
        { label: '↻  RUN AGAIN', action: 'again', hot: true },
        { label: 'TITLE', action: 'title' },
      ]);
    } else if (this.state === 'escaped') {
      this.buttons = drawCenterPanel(ctx, [
        { text: 'ESCAPED!', font: 'bold 44px sans-serif', color: '#2ecc71' },
        { text: 'You made it to the forest. Thanksgiving is cancelled.', font: '22px sans-serif' },
        { text: 'Score ' + this.score + '  •  Time ' + this.runTimeSec.toFixed(1) + 's  •  Lives left ' + this.turkey.lives + '  •  Best ' + this.bestScore, font: '20px sans-serif' },
        { text: 'The one turkey that got away.', font: '17px sans-serif', color: '#f5d76e' },
      ], [
        { label: '↻  RUN AGAIN', action: 'again', hot: true },
        { label: 'TITLE', action: 'title' },
      ]);
    }
    // Hover highlight for the button under the mouse.
    const hot = this.hoveredButton();
    if (hot) {
      ctx.strokeStyle = '#fff8e7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(hot.x - 3, hot.y - 3, hot.w + 6, hot.h + 6, 14);
      ctx.stroke();
      this.canvas.style.cursor = 'pointer';
    } else {
      this.canvas.style.cursor = 'default';
    }
  }

  frame(now) {
    const dt = Math.min(0.05, (now - (this._last || now)) / 1000 || 0.016);
    this._last = now;
    this.handleClicks();
    this.update(dt);
    this.render();
  }

  // Enter a screenshot mode: the game renders one frozen scene
  // and never advances it (the loop still runs, but the shot
  // setup is re-applied each frame so the picture stays put).
  applyShot(shot) {
    if (!shot) return;
    this.shotMode = shot.shot;
    if (shot.shot === 'play') setupPlayShot(this);
    if (shot.shot === 'end') setupEndShot(this);
    if (shot.shot === 'start') {
      this.state = 'title';
      this.cameraX = 0;
      this.time = 2.0;
    }
  }
}

// Boot: wire the canvas, read the shot from the URL, and run.
const canvas = document.getElementById('game');
const game = new Game(canvas);
const shot = parseShot(window.location.search);
if (shot) {
  game.applyShot(shot);
  // In shot mode the scene is frozen: render once per frame from
  // the fixed setup, with no input and no time passing.
  game.render();
  // Keep re-rendering so the canvas stays painted if the page
  // repaints, but never advance the simulation.
  setInterval(() => game.render(), 100);
} else {
  let last = performance.now();
  function loop(now) {
    game.frame(now);
    last = now;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
