// shots.js — deterministic setups for the screenshots. The game
// reads ?shot=start|play|end&seed=N from the URL: start shows the
// title screen, play drops the turkey mid-run with the farmer on
// its tail and knives in the air, end shows the escape screen.
// The same seed always builds the same picture, so the screenshots
// are real renders of the game's own code, taken again and again
// the same way.
export function parseShot(search) {
  const q = new URLSearchParams(search || '');
  const shot = q.get('shot');
  if (!shot) return null;
  const seed = Number.parseInt(q.get('seed') || '1', 10) || 1;
  return { shot, seed };
}

// Put the world into a lively mid-run moment for the play shot:
// the turkey is running through the barn stage, the farmer is
// closing in, knives are falling and a corn trail leads on.
export function setupPlayShot(game) {
  const g = game;
  g.state = 'playing';
  g.turkey.x = 650 * 6;
  g.turkey.y = 600 - 26;
  g.turkey.facing = 1;
  g.turkey.distanceMetres = 650;
  g.farmer.x = g.turkey.x - 260;
  g.farmer.y = 600 - 30;
  g.farmer.state = 'chase';
  g.farmer.lastSeen = { x: g.turkey.x, y: g.turkey.y };
  g.score = 1250;
  g.world.knives = [
    { kind: 'fall', x: g.turkey.x - 120, y: 120, vx: 0, vy: 430, angle: 0.4, spin: 0, radius: 14, stuck: false, stuckTimer: 0 },
    { kind: 'fall', x: g.turkey.x + 180, y: 220, vx: 0, vy: 460, angle: -0.3, spin: 0, radius: 14, stuck: false, stuckTimer: 0 },
    { kind: 'thrown', x: g.farmer.x + 60, y: g.farmer.y - 20, vx: 520, vy: -40, angle: 0.1, spin: 9, radius: 14, stuck: false, stuckTimer: 0 },
    { kind: 'fall', x: g.turkey.x + 320, y: 60, vx: 0, vy: 410, angle: 0.2, spin: 0, radius: 14, stuck: false, stuckTimer: 0 },
  ];
  g.cameraX = g.turkey.x - 420;
  g.time = 12.5;
}

// The end shot: the turkey has escaped, confetti in the air.
export function setupEndShot(game) {
  const g = game;
  g.state = 'escaped';
  g.score = 3420;
  g.bestScore = 3420;
  g.runTimeSec = 96.4;
  g.turkey.x = 1200 * 6 - 60;
  g.turkey.y = 600 - 26;
  g.cameraX = g.turkey.x - 640;
  g.time = 4.0;
  g.confetti = [];
  for (let i = 0; i < 90; i++) {
    g.confetti.push({
      x: (i * 97) % 1280,
      y: (i * 61) % 500,
      vx: (i % 5 - 2) * 12,
      vy: 40 + (i % 7) * 10,
      color: ['#e74c3c', '#f1c40f', '#2ecc71', '#e67e22', '#9b59b6'][i % 5],
      size: 6 + (i % 4) * 2,
    });
  }
}
