// world.js — the run itself: hay bales to hide behind, corn and
// pie to grab, falling knives from the sky, the farmer's thrown
// knives, and the oven glowing at the kitchen door. Everything
// here is placed from the seeded RNG, so a seed builds the same
// run every time.
import { KNIFE, OVEN, SCORE, STAGES, WORLD } from './config.js';
import { range, chance } from './random.js';

export class World {
  constructor(seed, rng) {
    this.seed = seed;
    this.rng = rng;
    this.bales = [];
    this.pickups = [];
    this.knives = [];
    this.knifeTimer = 1.2;
    this.ovenHurtTimer = 0;
    this.build();
  }

  build() {
    const rng = this.rng;
    const totalPx = WORLD.lengthMetres * WORLD.pxPerMetre;
    // Hay bales: cover from the farmer's sight, spaced along the run.
    for (let x = 500; x < totalPx - 600; x += range(rng, 420, 700)) {
      this.bales.push({
        x,
        y: range(rng, 260, WORLD.groundY - 60),
        r: range(rng, 34, 52),
      });
    }
    // Corn trails: a line of corn is worth chasing, and it leads
    // the turkey forward through the dangerous parts.
    for (let i = 0; i < 46; i++) {
      const x = range(rng, 300, totalPx - 400);
      this.pickups.push({
        kind: 'corn',
        x,
        y: range(rng, 220, WORLD.groundY - 60),
        taken: false,
        bob: rng() * Math.PI * 2,
      });
    }
    // Pie slices: rare, worth more, usually near danger.
    for (let i = 0; i < 8; i++) {
      this.pickups.push({
        kind: 'pie',
        x: range(rng, 500, totalPx - 500),
        y: range(rng, 240, WORLD.groundY - 80),
        taken: false,
        bob: rng() * Math.PI * 2,
      });
    }
    // Feathers: a quick dash recharge.
    for (let i = 0; i < 14; i++) {
      this.pickups.push({
        kind: 'feather',
        x: range(rng, 400, totalPx - 400),
        y: range(rng, 220, WORLD.groundY - 60),
        taken: false,
        bob: rng() * Math.PI * 2,
      });
    }
  }

  stageAt(metres) {
    for (const s of STAGES) {
      if (metres >= s.from && metres < s.to) return s;
    }
    return STAGES[STAGES.length - 1];
  }

  inOven(x) {
    const px = x / WORLD.pxPerMetre;
    return px >= OVEN.fromMetre && px <= OVEN.toMetre;
  }

  // Drop a knife from the sky above a random spot near the turkey.
  spawnFallingKnife(turkeyX) {
    this.knives.push({
      kind: 'fall',
      x: turkeyX + range(this.rng, -260, 260),
      y: -30,
      vx: 0,
      vy: KNIFE.fallSpeed * range(this.rng, 0.9, 1.25),
      angle: 0,
      spin: 0,
      radius: KNIFE.radius,
      stuck: false,
      stuckTimer: 0,
    });
  }

  // The farmer throws a knife at where the turkey is now.
  spawnThrownKnife(fromX, fromY, toX, toY) {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const len = Math.hypot(dx, dy) || 1;
    this.knives.push({
      kind: 'thrown',
      x: fromX,
      y: fromY - 20,
      vx: (dx / len) * KNIFE.throwSpeed,
      vy: (dy / len) * KNIFE.throwSpeed,
      angle: Math.atan2(dy, dx),
      spin: 9,
      radius: KNIFE.radius,
      stuck: false,
      stuckTimer: 0,
    });
  }

  update(dt, turkey, stage, onKnifeLand) {
    // Falling knives rain faster as the stages get harder.
    this.knifeTimer -= dt;
    if (this.knifeTimer <= 0) {
      this.knifeTimer = stage.knifeEverySec * range(this.rng, 0.8, 1.2);
      this.spawnFallingKnife(turkey.x);
    }

    for (const k of this.knives) {
      if (k.stuck) {
        k.stuckTimer -= dt;
        continue;
      }
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      if (k.kind === 'fall') {
        k.vy += 500 * dt; // gravity pulls a falling knife faster
        k.angle += 2.2 * dt;
      } else {
        k.angle += k.spin * dt;
      }
      // A knife that hits the ground sticks there, quivering, and
      // stays dangerous for a moment before it fades.
      if (k.y >= WORLD.groundY - 6) {
        k.y = WORLD.groundY - 6;
        k.stuck = true;
        k.stuckTimer = 1.0;
        if (onKnifeLand) onKnifeLand(k.x, k.y);
      }
      if (k.x < 0 || k.x > WORLD.lengthMetres * WORLD.pxPerMetre + 100) {
        k.stuck = true;
        k.stuckTimer = 0;
      }
    }
    this.knives = this.knives.filter((k) => !k.stuck || k.stuckTimer > 0);

    // The oven hurts a turkey standing in its glow, once a second.
    if (this.inOven(turkey.x) && turkey.y > WORLD.groundY - 170) {
      this.ovenHurtTimer -= dt;
      if (this.ovenHurtTimer <= 0) {
        this.ovenHurtTimer = OVEN.hurtEverySec;
        return 'oven';
      }
    } else {
      this.ovenHurtTimer = 0;
    }
    return null;
  }

  // Pickups the turkey just touched. Returns the score they are worth.
  collect(turkey, onCollect) {
    let gained = 0;
    for (const p of this.pickups) {
      if (p.taken) continue;
      const d = Math.hypot(p.x - turkey.x, p.y - turkey.y);
      if (d < turkey.radius + 22) {
        p.taken = true;
        if (p.kind === 'corn') gained += SCORE.corn;
        if (p.kind === 'pie') {
          // Pie is the only way to win a life back: worth the risk.
          gained += SCORE.pie;
          turkey.lives = Math.min(3, turkey.lives + 1);
        }
        if (p.kind === 'feather') {
          gained += SCORE.feather;
          turkey.dashCooldown = 0;
        }
        if (onCollect) onCollect(p.kind);
      }
    }
    return gained;
  }

  // Knives touching the turkey right now.
  touchingKnife(turkey) {
    for (const k of this.knives) {
      if (Math.hypot(k.x - turkey.x, k.y - turkey.y) < k.radius + turkey.radius - 8) {
        return k;
      }
    }
    return null;
  }

  drawBale(ctx, sx, sy, bale, time) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(0, 0, bale.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b07f2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, bale.r * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, bale.r * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    // A few straw strands on top.
    ctx.strokeStyle = '#e8c268';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const a = -0.6 + i * 0.3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * bale.r * 0.3, Math.sin(a) * bale.r * 0.3 - bale.r * 0.5);
      ctx.lineTo(Math.cos(a) * bale.r * 0.5, Math.sin(a) * bale.r * 0.5 - bale.r * 0.85);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawPickup(ctx, sx, sy, p, time) {
    const bob = Math.sin(time * 3 + p.bob) * 4;
    ctx.save();
    ctx.translate(sx, sy + bob);
    if (p.kind === 'corn') {
      ctx.fillStyle = '#f1c40f';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d4a017';
      for (let i = -1; i <= 1; i++) {
        ctx.fillRect(i * 5 - 1, -12, 2, 24);
      }
      ctx.fillStyle = '#7da05c';
      ctx.beginPath();
      ctx.ellipse(0, 16, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'pie') {
      ctx.fillStyle = '#e67e22';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 16, -0.5, Math.PI - 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f5d76e';
      ctx.beginPath();
      ctx.arc(0, 0, 10, -0.5, Math.PI - 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c0392b';
      ctx.beginPath();
      ctx.arc(2, -2, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Feather: a soft white plume that recharges the dash.
      ctx.fillStyle = '#f5f0e1';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 16, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9bfa5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, 16);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawKnife(ctx, sx, sy, k) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(k.angle + (k.kind === 'fall' ? Math.PI / 2 : 0));
    // Blade.
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(6, -6);
    ctx.lineTo(6, 6);
    ctx.lineTo(-6, 6);
    ctx.lineTo(-6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b8c4cc';
    ctx.fillRect(-6, 4, 12, 3);
    // Handle.
    ctx.fillStyle = '#4a2c14';
    ctx.fillRect(-5, 7, 10, 12);
    ctx.restore();
    // A glint so a falling knife is easy to spot.
    if (!k.stuck) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(sx, sy - 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
