// render.js — everything the player sees. The world is drawn in
// layers: sky and sun, distant hills and trees, the stage's own
// scenery (fences and coop in the farmyard, hay and beams in the
// barn, the oven and the kitchen door), then the ground, the
// escape gate, and the HUD on top. All art is drawn with canvas
// paths — no image files, no network.
import { COLORS, OVEN, STAGES, VIEW, WORLD } from './config.js';

export function stageAtMetres(metres) {
  for (const s of STAGES) {
    if (metres >= s.from && metres < s.to) return s;
  }
  return STAGES[STAGES.length - 1];
}

export function drawSky(ctx, stage, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, stage.sky[0]);
  g.addColorStop(0.7, stage.sky[1]);
  g.addColorStop(1, '#8a5a3b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Low autumn sun.
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(1080, 110, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 233, 168, 0.35)';
  ctx.beginPath();
  ctx.arc(1080, 110, 70 + Math.sin(time * 0.8) * 4, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 248, 231, 0.85)';
  for (let i = 0; i < 3; i++) {
    const cx = ((time * 12 + i * 430) % (VIEW.width + 260)) - 130;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 44, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawHills(ctx, cameraX, stage) {
  // Two parallax hill ridges, drawn from a sine curve so they
  // repeat forever along the run.
  for (const [amp, base, color, speed] of [
    [46, 470, 'rgba(93, 122, 68, 0.55)', 0.3],
    [30, 520, 'rgba(76, 98, 56, 0.7)', 0.55],
  ]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, VIEW.height);
    for (let sx = 0; sx <= VIEW.width; sx += 16) {
      const wx = cameraX * speed + sx;
      const y = base + Math.sin(wx * 0.0016) * amp + Math.sin(wx * 0.004) * amp * 0.4;
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(VIEW.width, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  // Trees marching past on the far ridge.
  ctx.fillStyle = 'rgba(58, 84, 44, 0.8)';
  for (let i = 0; i < 9; i++) {
    const wx = Math.floor((cameraX * 0.55) / 240 + i) * 240 - (cameraX * 0.55) % 240;
    const tx = wx - 120;
    ctx.beginPath();
    ctx.moveTo(tx, 500);
    ctx.lineTo(tx + 22, 430);
    ctx.lineTo(tx + 44, 500);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(tx + 18, 500, 8, 16);
  }
}

export function drawGround(ctx, cameraX, stage) {
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, WORLD.groundY, VIEW.width, VIEW.height - WORLD.groundY);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, WORLD.groundY, VIEW.width, 10);
  // Dirt speckles scrolling with the world.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 40; i++) {
    const wx = Math.floor((cameraX + i * 173) / 173) * 173 - cameraX;
    const wy = WORLD.groundY + 24 + ((i * 67) % 80);
    ctx.beginPath();
    ctx.ellipse(wx % VIEW.width, wy, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distance markers: a little sign every 100 metres.
  const firstMark = Math.ceil((cameraX / WORLD.pxPerMetre) / 100) * 100;
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  for (let m = firstMark; m < cameraX / WORLD.pxPerMetre + 220; m += 100) {
    const sx = m * WORLD.pxPerMetre - cameraX;
    if (sx < -40 || sx > VIEW.width + 40) continue;
    ctx.fillStyle = '#6b4a1f';
    ctx.fillRect(sx - 2, WORLD.groundY - 46, 4, 46);
    ctx.fillStyle = '#fff8e7';
    ctx.fillRect(sx - 26, WORLD.groundY - 72, 52, 28);
    ctx.fillStyle = '#6b4a1f';
    ctx.fillText(m + 'm', sx, WORLD.groundY - 53);
  }
}

export function drawOven(ctx, cameraX, time) {
  const sx = (OVEN.fromMetre * WORLD.pxPerMetre) - cameraX;
  const width = (OVEN.toMetre - OVEN.fromMetre) * WORLD.pxPerMetre;
  if (sx + width < -50 || sx > VIEW.width + 50) return;
  // Heat glow on the ground.
  const glow = ctx.createRadialGradient(sx + width / 2, WORLD.groundY - 40, 10, sx + width / 2, WORLD.groundY - 40, width * 0.75);
  glow.addColorStop(0, 'rgba(255, 120, 40, 0.45)');
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 60, WORLD.groundY - 220, width + 120, 220);
  // The oven body.
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(sx, WORLD.groundY - 190, width, 190);
  ctx.fillStyle = '#3d3d3d';
  ctx.fillRect(sx + 12, WORLD.groundY - 178, width - 24, 166);
  // Fire mouth.
  const flick = Math.sin(time * 9) * 6;
  ctx.fillStyle = '#ff7b24';
  ctx.beginPath();
  ctx.ellipse(sx + width / 2, WORLD.groundY - 60, 70 + flick, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.ellipse(sx + width / 2, WORLD.groundY - 48, 44 + flick * 0.6, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Chimney with smoke.
  ctx.fillStyle = '#1f1f1f';
  ctx.fillRect(sx + width - 70, WORLD.groundY - 250, 40, 64);
  ctx.fillStyle = 'rgba(200, 200, 200, 0.5)';
  for (let i = 0; i < 3; i++) {
    const sy = WORLD.groundY - 270 - ((time * 30 + i * 40) % 120);
    ctx.beginPath();
    ctx.arc(sx + width - 50 + Math.sin(time * 2 + i) * 8, sy, 12 + i * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Warning sign.
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT OVEN!', sx + width / 2, WORLD.groundY - 205);
}

export function drawGate(ctx, cameraX) {
  const totalPx = WORLD.lengthMetres * WORLD.pxPerMetre;
  const sx = totalPx - cameraX;
  if (sx < -80 || sx > VIEW.width + 80) return;
  // The forest gate: two posts, a garland, and green beyond.
  ctx.fillStyle = '#2e5d33';
  ctx.fillRect(sx - 10, 180, VIEW.width - sx + 10, WORLD.groundY - 180);
  ctx.fillStyle = '#6b4a1f';
  ctx.fillRect(sx - 14, 300, 16, WORLD.groundY - 300);
  ctx.fillRect(sx + 130, 300, 16, WORLD.groundY - 300);
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(sx - 20, 288, 172, 18);
  ctx.fillStyle = '#e74c3c';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOREST — FREEDOM', sx + 66, 276);
  // Garland of autumn leaves.
  for (let i = 0; i < 8; i++) {
    const lx = sx + i * 20;
    ctx.fillStyle = i % 2 ? '#e67e22' : '#c0392b';
    ctx.beginPath();
    ctx.arc(lx, 300, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawHud(ctx, state) {
  const { score, distance, lives, maxLives, dashFrac, stage, muted } = state;
  // Top bar.
  ctx.fillStyle = 'rgba(30, 20, 10, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE ' + score, 20, 40);
  ctx.fillText(stage.name.toUpperCase(), 300, 40);
  ctx.textAlign = 'center';
  ctx.fillText(Math.floor(distance) + 'm / 1200m', VIEW.width / 2 + 80, 40);
  // Progress bar to the forest.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(VIEW.width / 2 - 40, 50, 240, 8);
  ctx.fillStyle = '#f1c40f';
  ctx.fillRect(VIEW.width / 2 - 40, 50, 240 * Math.min(1, distance / 1200), 8);
  // Lives as hearts.
  ctx.textAlign = 'right';
  let hearts = '';
  for (let i = 0; i < maxLives; i++) hearts += i < lives ? '♥ ' : '♡ ';
  ctx.fillStyle = lives === 1 ? '#ff6b5e' : COLORS.hud;
  ctx.fillText(hearts, VIEW.width - 120, 40);
  // Dash meter.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(VIEW.width - 110, 50, 90, 8);
  ctx.fillStyle = dashFrac >= 1 ? '#2ecc71' : '#f39c12';
  ctx.fillRect(VIEW.width - 110, 50, 90 * dashFrac, 8);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '12px sans-serif';
  ctx.fillText('DASH', VIEW.width - 118, 58);
  if (muted) {
    ctx.textAlign = 'left';
    ctx.font = '14px sans-serif';
    ctx.fillText('MUTED (M)', 20, 88);
  }
}

export function drawCenterPanel(ctx, lines, buttons) {
  // A dark panel in the middle of the screen for menus.
  const w = 640;
  const h = 120 + lines.length * 44 + (buttons.length ? 84 : 0);
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = 'rgba(30, 18, 8, 0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#f1c40f';
  ctx.lineWidth = 3;
  ctx.stroke();
  let cy = y + 58;
  ctx.textAlign = 'center';
  for (const line of lines) {
    ctx.fillStyle = line.color || '#fff8e7';
    ctx.font = line.font || '22px sans-serif';
    ctx.fillText(line.text, VIEW.width / 2, cy);
    cy += 44;
  }
  const drawn = [];
  if (buttons.length) {
    let bx = VIEW.width / 2 - (buttons.length * 220 + (buttons.length - 1) * 16) / 2;
    for (const b of buttons) {
      ctx.fillStyle = b.hot ? '#f1c40f' : '#e67e22';
      ctx.beginPath();
      ctx.roundRect(bx, cy + 6, 220, 52, 12);
      ctx.fill();
      ctx.fillStyle = '#2b1a08';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(b.label, bx + 110, cy + 40);
      drawn.push({ ...b, x: bx, y: cy + 6, w: 220, h: 52 });
      bx += 236;
    }
  }
  return drawn;
}
