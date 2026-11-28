// farmer.js — the farmer. He chases the turkey when he can see
// it, searches where he last saw it when he cannot, and throws a
// carving knife when the turkey is far enough away to be worth
// throwing at. He is a little slower than a dashing turkey and a
// little faster than a walking one, so a dash is the way out of a
// corner — but the dash meter runs dry.
import { FARMER, WORLD } from './config.js';

export class Farmer {
  constructor(x, y, speed) {
    this.x = x;
    this.y = y;
    this.radius = FARMER.radius;
    this.speed = speed;
    this.state = 'search'; // 'search' | 'chase'
    this.lastSeen = { x, y };
    this.seenTimer = 0;
    this.throwTimer = 2.5;
    this.wanderTarget = { x, y };
    this.wobble = 0;
    this.facing = -1;
    this.grabCooldown = 0;
    this.windup = 0; // seconds of throw wind-up left
    this.windupTarget = null;
  }

  // Can the farmer see the turkey? Close enough, and not hidden
  // behind a hay bale (the bales are the only cover).
  canSee(turkey, bales) {
    const dx = turkey.x - this.x;
    const dy = turkey.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > FARMER.sightRange) return false;
    for (const b of bales) {
      if (this._segmentBlocked(this.x, this.y, turkey.x, turkey.y, b)) return false;
    }
    return true;
  }

  _segmentBlocked(x1, y1, x2, y2, bale) {
    // A cheap test: does the segment pass within the bale's radius
    // of its centre?
    const bx = bale.x;
    const by = bale.y;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy || 1;
    let t = ((bx - x1) * dx + (by - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const px = x1 + t * dx;
    const py = y1 + t * dy;
    return Math.hypot(bx - px, by - py) < bale.r + 10;
  }

  update(dt, turkey, bales, rng, onThrow) {
    this.grabCooldown = Math.max(0, this.grabCooldown - dt);
    const sees = this.canSee(turkey, bales);
    if (sees) {
      this.state = 'chase';
      this.lastSeen = { x: turkey.x, y: turkey.y };
      this.seenTimer = 0;
    } else {
      this.seenTimer += dt;
      if (this.seenTimer > 2.5) this.state = 'search';
    }

    let target;
    let speed = this.speed;
    if (this.state === 'chase') {
      target = { x: turkey.x, y: turkey.y };
    } else if (turkey.x - this.x > 500) {
      // The turkey is far ahead and the farmer heard it: he runs
      // to catch up, so outrunning him once never ends the chase.
      target = { x: turkey.x, y: turkey.y };
      speed = FARMER.catchUpSpeed;
      this.state = 'chase';
    } else {
      // Walk to the last seen spot, then pick a new place to look.
      const dx = this.lastSeen.x - this.x;
      const dy = this.lastSeen.y - this.y;
      if (Math.hypot(dx, dy) < 40) {
        if (Math.hypot(this.wanderTarget.x - this.x, this.wanderTarget.y - this.y) < 40) {
          this.wanderTarget = {
            x: Math.max(80, Math.min(WORLD.lengthMetres * WORLD.pxPerMetre - 80, this.x + (rng() - 0.5) * 700)),
            y: Math.max(180, Math.min(WORLD.groundY - 40, this.y + (rng() - 0.5) * 300)),
          };
        }
        target = this.wanderTarget;
      } else {
        target = this.lastSeen;
      }
      speed = FARMER.searchSpeed;
    }

    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) {
      this.x += (dx / dist) * speed * dt;
      this.y += (dy / dist) * speed * dt;
      this.facing = dx > 0 ? 1 : -1;
      this.wobble += dt * 10;
    }
    this.y = Math.max(150, Math.min(WORLD.groundY - this.radius, this.y));
    this.x = Math.max(40, Math.min(WORLD.lengthMetres * WORLD.pxPerMetre - 40, this.x));

    // A throw is telegraphed: the farmer winds up for a beat —
    // his arm goes back and the "!" stays up — and only then lets
    // the knife fly, at where the turkey was, with his aim
    // wandering, so a sidestep dodges it.
    if (this.windup > 0) {
      this.windup -= dt;
      if (this.windup <= 0 && this.windupTarget) {
        const t = this.windupTarget;
        this.windupTarget = null;
        onThrow(this.x, this.y, t.x, t.y + (rng() - 0.5) * 2 * FARMER.throwSpreadPx);
      }
      return;
    }
    this.throwTimer -= dt;
    if (this.state === 'chase' && this.throwTimer <= 0) {
      const d = Math.hypot(turkey.x - this.x, turkey.y - this.y);
      if (d > 140 && d < FARMER.throwRange) {
        this.throwTimer = FARMER.throwEverySec;
        this.windup = FARMER.throwWindupSec;
        this.windupTarget = { x: turkey.x, y: turkey.y };
      } else {
        this.throwTimer = 0.8;
      }
    }
  }

  // True when the farmer's hands are on the turkey.
  touching(turkey) {
    return Math.hypot(turkey.x - this.x, turkey.y - this.y) < FARMER.grabRange;
  }

  draw(ctx, sx, sy, time) {
    ctx.save();
    ctx.translate(sx, sy);
    const step = Math.sin(this.wobble) * 6;
    // Legs.
    ctx.strokeStyle = '#2c4a6e';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, 10);
    ctx.lineTo(-8 + step, 34);
    ctx.moveTo(8, 10);
    ctx.lineTo(8 - step, 34);
    ctx.stroke();
    // Overalls.
    ctx.fillStyle = '#2c4a6e';
    ctx.fillRect(-16, -12, 32, 26);
    // Shirt.
    ctx.fillStyle = '#3e6fb0';
    ctx.fillRect(-17, -26, 34, 16);
    // Arms, one holding the pitchfork.
    ctx.strokeStyle = '#3e6fb0';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-14, -20);
    ctx.lineTo(-24, 2);
    ctx.moveTo(14, -20);
    ctx.lineTo(26, -6);
    ctx.stroke();
    // Pitchfork.
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(26, -6);
    ctx.lineTo(38, -52);
    ctx.stroke();
    ctx.strokeStyle = '#dfe6ea';
    ctx.lineWidth = 2.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(38 + i * 6, -52);
      ctx.lineTo(38 + i * 6, -64);
      ctx.stroke();
    }
    // Head.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(0, -36, 13, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = '#d9b36c';
    ctx.beginPath();
    ctx.ellipse(0, -44, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -46, 11, Math.PI, 0);
    ctx.fill();
    // Angry eyes.
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(-5, -38, 2, 0, Math.PI * 2);
    ctx.arc(5, -38, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -43);
    ctx.lineTo(-2, -41);
    ctx.moveTo(8, -43);
    ctx.lineTo(2, -41);
    ctx.stroke();
    // Moustache.
    ctx.strokeStyle = '#7a5a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, -30);
    ctx.quadraticCurveTo(0, -26, 8, -30);
    ctx.stroke();
    // A red "!" when chasing, so the player always knows.
    if (this.state === 'chase') {
      ctx.fillStyle = '#e74c3c';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -78 + Math.sin(time * 6) * 3);
    }
    ctx.restore();
  }
}
