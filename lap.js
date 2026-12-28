// Schematic of the primary HPV circuit, Energy Breakthrough handbook p.11.
// https://www.eb.org.au/download/12070/#page=12
const circuit = `M542 1171 L414 1167 Q398 1167 399 1152
  L404 1101 Q406 1084 390 1082 Q350 1075 326 1079
  C305 1082 309 1128 316 1141 L376 1204 Q383 1211 381 1222
  L368 1294 Q366 1308 376 1316 L405 1339 Q412 1344 422 1345
  L731 1373 Q752 1375 752 1356 L746 1308 Q745 1297 757 1289
  Q816 1249 823 1222 C828 1198 847 1147 800 1148
  Q772 1147 767 1160 L755 1189 Q751 1201 737 1199 Z`;
const lapKm = 1.11;
const playbackRate = 10;

// Synthetic speeds in km/h. Ease off into corners, accelerate on the straights.
const profile = [
  [0, 35], [.06, 37], [.09, 21], [.16, 25], [.2, 19], [.26, 29],
  [.3, 23], [.35, 30], [.39, 25], [.56, 42], [.62, 19], [.72, 32],
  [.79, 21], [.84, 24], [.86, 20], [1, 35]
];

function speedAt(progress) {
  const i = profile.findIndex(([at]) => at >= progress);
  if (i === 0) return profile[0][1];
  const [start, from] = profile[i - 1];
  const [end, to] = profile[i];
  return from + (to - from) * (progress - start) / (end - start);
}

export function mount(stage) {
  stage.innerHTML = `
    <div class="athena-lap">
      <div class="lap-heading">Demo lap <span>${playbackRate}×</span></div>
      <svg class="lap-map" viewBox="264 1015 612 390" role="img"
        aria-label="Simulated GPS lap on a schematic of the Maryborough primary circuit">
        <g stroke="#13172b" stroke-linejoin="round">
          <path d="${circuit}" fill="#a9baff" stroke-width="27" transform="translate(3 7)"/>
          <path class="lap-course" d="${circuit}" fill="#fff2ce" stroke-width="27"/>
          <g fill="none">
            <path d="${circuit}" stroke="#fffdfa" stroke-width="19"/>
            <path d="${circuit}" stroke-width="3" stroke-dasharray="9 10"/>
            <path class="lap-trail" d="${circuit}" pathLength="1" stroke="var(--blue)" stroke-width="13"/>
          </g>
          <g transform="translate(542 1156) rotate(7)">
            <path d="M0 0V-63H56V-21H0" stroke-width="5" fill="white"/>
            <path fill="#13172b" d="M0-63h14v14H0zm28 0h14v14H28zM14-49h14v14H14zm28 0h14v14H42zM0-35h14v14H0zm28 0h14v14H28z"/>
          </g>
        </g>
        <text x="570" y="1287" text-anchor="middle" font-size="89" font-weight="900" letter-spacing="-4" fill="#13172b">
          <tspan class="lap-speed"></tspan><tspan dx="7" font-size="39" letter-spacing="-2">km/h</tspan>
        </text>
        <g class="lap-pin" fill="#13172b">
          <ellipse rx="13" ry="5"/>
          <path d="M0 0Q-22-22-22-34a22 22 0 1 1 44 0Q22-22 0 0Z"
            fill="#ffdf77" stroke="#13172b" stroke-width="5" stroke-linejoin="round"/>
          <circle cy="-34" r="9"/>
        </g>
      </svg>
      <div class="lap-distance"><strong>0.00</strong> / ${lapKm} km</div>
      <button class="lap-toggle" type="button"></button>
    </div>`;

  const course = stage.querySelector('.lap-course');
  const length = course.getTotalLength();
  const pin = stage.querySelector('.lap-pin');
  const trail = stage.querySelector('.lap-trail');
  const speed = stage.querySelector('.lap-speed');
  const distance = stage.querySelector('.lap-distance strong');
  const toggle = stage.querySelector('.lap-toggle');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let progress = 0;
  let playing = !reducedMotion.matches;
  let previousTime;
  let frame;

  function draw() {
    const { x, y } = course.getPointAtLength(progress * length);
    pin.setAttribute('transform', `translate(${x} ${y})`);
    trail.setAttribute('stroke-dasharray', `${progress} 1`);
    const kmh = String(Math.round(speedAt(progress)));
    const km = (lapKm * progress).toFixed(2);
    if (speed.textContent !== kmh) speed.textContent = kmh;
    if (distance.textContent !== km) distance.textContent = km;
  }

  function tick(time) {
    const elapsed = Math.min(time - (previousTime ?? time), 100);
    previousTime = time;
    progress = Math.min(1, progress + speedAt(progress) * playbackRate * elapsed / (3600000 * lapKm));
    draw();
    if (progress === 1) {
      playing = false;
      update();
    } else {
      frame = requestAnimationFrame(tick);
    }
  }

  function update() {
    cancelAnimationFrame(frame);
    previousTime = undefined;
    toggle.textContent = playing ? 'Pause' : progress === 1 ? 'Replay' : progress ? 'Resume' : 'Play';
    if (playing && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function onToggle() {
    if (progress === 1) progress = 0;
    playing = !playing;
    update();
  }

  function onMotionChange() {
    if (reducedMotion.matches && playing) onToggle();
  }

  draw();
  update();
  toggle.addEventListener('click', onToggle);
  reducedMotion.addEventListener('change', onMotionChange);
  document.addEventListener('visibilitychange', update);
  return () => {
    cancelAnimationFrame(frame);
    toggle.removeEventListener('click', onToggle);
    reducedMotion.removeEventListener('change', onMotionChange);
    document.removeEventListener('visibilitychange', update);
  };
}
