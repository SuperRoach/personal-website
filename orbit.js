const art = document.querySelector('.identity');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

art.insertAdjacentHTML('beforeend', `
  <button type="button" class="orbit-trigger" aria-label="Press the planet three times to play with gravity"></button>
  <span class="orbit-hint" role="status"></span>
  <div class="orbit-game" role="group" aria-label="Orbit playground" hidden>
    <button type="button" class="orbit-field" aria-label="Launch a moon" aria-describedby="orbit-help">
      <canvas aria-hidden="true"></canvas>
    </button>
    <span class="orbit-heading">Orbit</span>
    <div class="orbit-tools">
      <button type="button" class="orbit-pause">Pause</button>
      <button type="button" class="orbit-reset">Reset</button>
      <button type="button" class="orbit-exit">Exit</button>
    </div>
    <span class="orbit-hint orbit-gesture">Tap or drag to launch a moon</span>
    <span id="orbit-help">Use left and right to aim, up and down for speed, and Space to launch. Escape exits.</span>
  </div>
`);

const trigger = art.querySelector('.orbit-trigger');
const countdown = art.querySelector('[role="status"]');
const game = art.querySelector('.orbit-game');
const field = game.querySelector('.orbit-field');
const tip = game.querySelector('.orbit-gesture');
const pause = game.querySelector('.orbit-pause');
const canvas = field.querySelector('canvas');
const ctx = canvas.getContext('2d');

// Distances are fractions of the panel width, with the planet at (0, 0).
// The CSS planet spans 47% of the panel and scales down to 40% during play.
const gravity = .022;
const impactRadius = .47 * .4 / 2 + .014;
const colours = ['#ff926d', '#96e6ff', '#ffe09b', '#b5f8c1', '#dbbfff'];
const moons = [];
const impacts = [];
let launchCount, drag, aim, angle, speed;
let frame, lastTime, paused, onScreen = false;

function launch(body) {
  if (moons.length === 8) moons.shift();
  moons.push({ ...body, colour: colours[launchCount++ % colours.length], trail: [] });
}

function circular(angle, radius, speed = 1) {
  const velocity = speed * Math.sqrt(gravity / radius);
  const x = Math.cos(angle), y = Math.sin(angle);
  return { x: radius * x, y: radius * y, vx: -velocity * y, vy: velocity * x };
}

// Leapfrog integration keeps circular orbits stable even at low frame rates.
function kick(body, dt) {
  const impulse = -gravity * dt / Math.hypot(body.x, body.y) ** 3;
  body.vx += body.x * impulse;
  body.vy += body.y * impulse;
}

function step(body, dt) {
  kick(body, dt / 2);
  body.x += body.vx * dt;
  body.y += body.vy * dt;
  const radius = Math.hypot(body.x, body.y);
  if (radius < impactRadius || radius > .85) return false;
  kick(body, dt / 2);
  return true;
}

function update(dt) {
  for (let i = impacts.length - 1; i >= 0; i--) {
    impacts[i].age += dt;
    if (impacts[i].age > .35) impacts.splice(i, 1);
  }
  for (let i = moons.length - 1; i >= 0; i--) {
    const moon = moons[i];
    if (!step(moon, dt)) {
      if (Math.hypot(moon.x, moon.y) < impactRadius) {
        impacts.push({ x: moon.x, y: moon.y, age: 0, colour: moon.colour });
      }
      moons.splice(i, 1);
      continue;
    }
    const last = moon.trail.at(-1);
    if (!last || Math.hypot(moon.x - last.x, moon.y - last.y) > .009) {
      moon.trail.push({ x: moon.x, y: moon.y });
      if (moon.trail.length > 34) moon.trail.shift();
    }
  }
}

function disc(x, y, radius, colour) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = colour;
  ctx.fill();
}

function draw() {
  const { width, height } = canvas;
  ctx.setTransform(width, 0, 0, width, width / 2, height / 2);
  ctx.clearRect(-.5, -.5, 1, 1);
  for (const { x, y, colour, trail } of moons) {
    trail.forEach((p, i) => {
      ctx.globalAlpha = (i + 1) / trail.length * .7;
      disc(p.x, p.y, .001 + .003 * ctx.globalAlpha, colour);
    });
    ctx.globalAlpha = 1;
    disc(x + .002, y + .004, .016, '#090f35');
    disc(x, y, .016, colour);
    disc(x - .005, y - .005, .005, '#fff9db');
  }
  for (const { x, y, colour, age } of impacts) {
    const spread = age * .18;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      disc(x + spread * Math.cos(a), y + spread * Math.sin(a), .006 * (1 - age / .35), colour);
    }
  }
  if (aim) {
    const path = { ...aim };
    disc(path.x, path.y, .016, colours[launchCount % colours.length]);
    for (let i = 0; i < 180 && step(path, 1 / 90); i++) {
      if (i % 5 === 0) disc(path.x, path.y, .004, '#fff6d5');
    }
  }
}

function tick(now) {
  frame = null;
  const elapsed = Math.min(.05, (now - lastTime) / 1000);
  lastTime = now;
  const steps = Math.ceil(elapsed * 120);
  for (let i = 0; i < steps; i++) update(elapsed / steps);
  draw();
  if (moons.length || impacts.length) frame = requestAnimationFrame(tick);
}

function refresh() {
  if (frame != null) cancelAnimationFrame(frame);
  frame = null;
  if (game.hidden || !onScreen || document.hidden) return;
  draw();
  if (!paused && (moons.length || impacts.length)) {
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  }
}

function resize() {
  if (game.hidden) return;
  const density = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(field.clientWidth * density);
  canvas.height = Math.round(field.clientHeight * density);
  refresh();
}

new ResizeObserver(resize).observe(field);
new IntersectionObserver(([entry]) => {
  onScreen = entry.isIntersecting;
  refresh();
}).observe(art);
document.addEventListener('visibilitychange', refresh);

function setPaused(value) {
  paused = value;
  pause.textContent = paused ? 'Play' : 'Pause';
  refresh();
}

function reset() {
  drag = aim = null;
  angle = Math.PI;
  speed = 1;
  moons.length = impacts.length = launchCount = 0;
  launch(circular(-.55, .24));
  tip.hidden = false;
  refresh();
}

function exit() {
  game.hidden = true;
  art.classList.remove('is-playing');
  trigger.hidden = false;
  trigger.focus({ preventScroll: true });
  refresh();
}

let taps = 0, timeout;
trigger.addEventListener('click', () => {
  clearTimeout(timeout);
  if (++taps < 3) {
    countdown.textContent = taps === 1 ? 'Two more taps' : 'One more tap';
    timeout = setTimeout(() => { taps = 0; countdown.textContent = ''; }, 3000);
    return;
  }
  countdown.textContent = '';
  taps = 0;
  art.classList.add('is-playing');
  trigger.hidden = true;
  game.hidden = false;
  reset();
  resize();
  setPaused(reducedMotion.matches);
  field.focus({ preventScroll: true });
});

game.addEventListener('click', event => event.stopPropagation());
pause.addEventListener('click', () => setPaused(!paused));
game.querySelector('.orbit-reset').addEventListener('click', reset);
game.querySelector('.orbit-exit').addEventListener('click', exit);
game.addEventListener('keydown', event => {
  if (event.key === 'Escape') exit();
});
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) setPaused(true);
});

function release() {
  launch(aim);
  aim = drag = null;
  tip.hidden = true;
  refresh();
}

function point(event) {
  const bounds = field.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left - bounds.width / 2) / bounds.width,
    y: (event.clientY - bounds.top - bounds.height / 2) / bounds.width
  };
}

field.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !event.isPrimary) return;
  field.setPointerCapture(event.pointerId);
  const { x, y } = point(event);
  const radius = Math.max(.14, Math.min(.32, Math.hypot(x, y)));
  aim = circular(Math.atan2(y, x), radius);
  drag = { x, y, id: event.pointerId, start: aim };
  tip.hidden = true;
  draw();
});

function aimAt(event) {
  const { x, y } = point(event);
  const dx = x - drag.x, dy = y - drag.y;
  const distance = Math.hypot(dx, dy);
  // Small taps are circular. Dragging sets the initial velocity vector.
  const scale = Math.min(2.2, .77 / distance);
  aim = distance < .018 ? drag.start : { ...drag.start, vx: dx * scale, vy: dy * scale };
}

field.addEventListener('pointermove', event => {
  if (event.pointerId !== drag?.id) return;
  aimAt(event);
  draw();
});
field.addEventListener('pointerup', event => {
  if (event.pointerId !== drag?.id) return;
  aimAt(event);
  release();
});
field.addEventListener('lostpointercapture', () => {
  if (drag) { drag = aim = null; draw(); }
});

field.addEventListener('keydown', event => {
  if (drag || !event.key.startsWith('Arrow')) return;
  event.preventDefault();
  if (event.key === 'ArrowLeft') angle -= Math.PI / 12;
  if (event.key === 'ArrowRight') angle += Math.PI / 12;
  if (event.key === 'ArrowUp') speed = Math.min(1.6, speed + .1);
  if (event.key === 'ArrowDown') speed = Math.max(.1, speed - .1);
  aim = circular(angle, .2, speed);
  draw();
});
field.addEventListener('click', event => {
  if (event.detail || drag) return;
  aim ??= circular(angle, .2, speed);
  release();
  angle += Math.PI / 3;
});
