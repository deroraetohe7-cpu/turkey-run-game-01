// turkey.js — the player. A turkey that runs, dodges and dashes.
// Position is in world pixels; the camera follows it. The turkey
// faces the way it moves, flaps when it dashes, and flashes while
// invulnerable after a hit.
import { TURKEY, WORLD } from './config.js';

export class Turkey {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = TURKEY.radius;
    this.facing = 1; // 1 = right, -1 = left
    this.lives = TURKEY.maxLives;
    this.dashTime = 0; // seconds of dash left
    this.dashCooldown = 0;
    this.invuln = 0; // seconds of post-hit invulnerability left
    this.stun = 0; // seconds of hit stun left
    this.wobble = 0; // walk-cycle phase for the legs
    this.moving = false;
    this.distanceMetres = 0;
  }

  get dashing() {
    return this.dashTime > 0;
  }

  get dashReady() {
    return this.dashCooldown <= 0;
  }

  startDash() {
    if (this.dashCooldown > 0 || this.stun > 0) return false;
    this.dashTime = TURKEY.dashTimeSec;
    this.dashCooldown = TURKEY.dashCooldownSec;
    this.invuln = Math.max(this.invuln, TURKEY.dashInvulnSec);
    return true;
  }

  // A hit costs a life and knocks the turkey away from the danger.
  // Returns false when the turkey has no lives left.
  takeHit(fromX, fromY) {
    if (this.invuln > 0 || this.stun > 0) return this.lives > 0;
    this.lives -= 1;
    this.stun = TURKEY.hitStunSec;
    this.invuln = TURKEY.hitInvulnSec;
    const dx = this.x - fromX;
    const dy = this.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    this.vx = (dx / len) * 420;
    this.vy = (dy / len) * 420;
    return this.lives > 0;
  }

  update(dt, move, mouseSteer) {
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.stun = Math.max(0, this.stun - dt);

    // Stunned turkeys slide on their knockback and steer nothing.
    if (this.stun > 0) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vx *= 0.86;
      this.vy *= 0.86;
      return;
    }

    let mx = move.x;
    let my = move.y;
    if (mx === 0 && my === 0 && mouseSteer) {
      mx = mouseSteer.x;
      my = mouseSteer.y;
    }
    this.moving = mx !== 0 || my !== 0;
    if (mx !== 0) this.facing = mx > 0 ? 1 : -1;

    const speed = this.dashing ? TURKEY.dashSpeed : TURKEY.walkSpeed;
    this.vx = mx * speed;
    this.vy = my * speed;
    if (this.dashing) this.dashTime -= dt;

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // The run is a corridor: the turkey stays between the fence
    // at the top and the ground at the bottom, and never runs
    // backwards past the coop or past the forest gate.
    this.x = Math.max(60, Math.min(WORLD.lengthMetres * WORLD.pxPerMetre - 40, this.x));
    this.y = Math.max(150, Math.min(WORLD.groundY - this.radius, this.y));
    if (this.moving) this.wobble += dt * 14;

    const metres = this.x / WORLD.pxPerMetre;
    if (metres > this.distanceMetres) this.distanceMetres = metres;
  }

  // Draw the turkey at screen coordinates (sx, sy), centred.
  draw(ctx, sx, sy, time) {
    ctx.save();
    ctx.translate(sx, sy);
    // Flash while invulnerable so the player can see the grace period.
    if (this.invuln > 0 && Math.floor(time * 12) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }
    const flap = this.dashing ? Math.sin(time * 40) * 0.5 : Math.sin(this.wobble) * 0.12;

    // Fanned tail feathers.
    ctx.fillStyle = '#a06a2e';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.42 + flap * 0.3);
      ctx.beginPath();
      ctx.ellipse(-this.radius * 0.9, 0, 9, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d3413';
      ctx.beginPath();
      ctx.ellipse(-this.radius * 0.9, -14, 4, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a06a2e';
      ctx.restore();
    }

    // Body.
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.ellipse(0, 4, this.radius, this.radius * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d3413';
    ctx.beginPath();
    ctx.ellipse(0, 10, this.radius * 0.7, this.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing, flapping on a dash.
    ctx.save();
    ctx.translate(-4, 0);
    ctx.rotate(flap);
    ctx.fillStyle = '#8a5a28';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 10, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Head and beak, facing the direction of travel.
    const hx = this.facing * 20;
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.arc(hx, -this.radius * 0.75, 12, 0, Math.PI * 2);
    ctx.fill();
    // Red wattle.
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(hx + this.facing * 6, -this.radius * 0.55, 4, 7, 0.3 * this.facing, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.moveTo(hx + this.facing * 8, -this.radius * 0.8);
    ctx.lineTo(hx + this.facing * 22, -this.radius * 0.68);
    ctx.lineTo(hx + this.facing * 8, -this.radius * 0.55);
    ctx.closePath();
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(hx + this.facing * 3, -this.radius * 0.82, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(hx + this.facing * 4, -this.radius * 0.82, 2, 0, Math.PI * 2);
    ctx.fill();

    // Legs, stepping with the walk cycle.
    ctx.strokeStyle = '#e67e22';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const step = Math.sin(this.wobble) * 8;
    ctx.beginPath();
    ctx.moveTo(-6, this.radius * 0.75);
    ctx.lineTo(-6 + step, this.radius + 10);
    ctx.moveTo(6, this.radius * 0.75);
    ctx.lineTo(6 - step, this.radius + 10);
    ctx.stroke();

    ctx.restore();
  }
}
