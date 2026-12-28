// Sweep circular rings along a closed trefoil. The ring frame follows its
// tangent and radius so the last ring joins the first without a twist.
const rings = 144;
const sides = 24;
const turn = Math.PI * 2;
const unit = (x, y, z) => {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
};
const cross = ([a,b,c], [x,y,z]) => [b*z - c*y, c*x - a*z, a*y - b*x];

function trefoil() {
  const { sin, cos } = Math;
  const spine = Array.from({length: rings}, (_, i) => {
    const t = i * turn / rings;
    return [sin(t) + 2*sin(2*t), cos(t) - 2*cos(2*t), -1.25*sin(3*t)];
  });
  const vertices = [];
  const faces = [];
  spine.forEach((center, i) => {
    const previous = spine[(i + rings - 1) % rings];
    const next = spine[(i + 1) % rings];
    const tangent = unit(...next.map((value, k) => value - previous[k]));
    const u = unit(...cross(tangent, center));
    const v = cross(tangent, u);
    for (let j = 0; j < sides; j++) {
      const angle = j * turn / sides;
      const normal = u.map((value, k) => value*cos(angle) + v[k]*sin(angle));
      const point = center.map((value, k) => value + .6*normal[k]);
      // Darken creases near neighbouring strands, independent of orientation.
      let occlusion = 0;
      for (let n = 0; n < rings; n += 3) {
        const dx = spine[n][0] - point[0];
        const dy = spine[n][1] - point[1];
        const dz = spine[n][2] - point[2];
        const facing = normal[0]*dx + normal[1]*dy + normal[2]*dz;
        occlusion = Math.max(occlusion, facing / (dx*dx + dy*dy + dz*dz));
      }
      vertices.push({point, normal, occlusion});
      const a = i*sides + j;
      const b = i*sides + (j + 1) % sides;
      const c = (a + sides) % (rings*sides);
      const d = (b + sides) % (rings*sides);
      // First vertex of each triangle is opposite the internal diagonal.
      faces.push([a,b,c,j%2 === 0,i%2 === 0], [d,c,b,j%2 !== 0,i%2 !== 0]);
    }
  });
  return {vertices, faces};
}

// Small software renderer. Draw only on changes, including on devices with
// WebGL disabled. Both views share the same geometry and depth buffer.
function renderer(canvas) {
  const context = canvas.getContext('2d');
  const {vertices, faces} = trefoil();
  const screen = vertices.map(() => ({}));
  let size, frame, depth;

  function drawFace(a, b, c, gridX, gridY) {
    const bx = b.x - a.x, by = b.y - a.y;
    const cx = c.x - a.x, cy = c.y - a.y;
    const area = bx*cy - cx*by;
    if (area <= 0) return;
    const left = Math.max(0, Math.ceil(Math.min(a.x,b.x,c.x)));
    const right = Math.min(size - 1, Math.max(a.x,b.x,c.x));
    const top = Math.max(0, Math.ceil(Math.min(a.y,b.y,c.y)));
    const bottom = Math.min(size - 1, Math.max(a.y,b.y,c.y));
    const width = Math.max(.65, size * .00175);
    const lineX = gridX ? width * Math.hypot(cx,cy) / area : 0;
    const lineY = gridY ? width * Math.hypot(bx,by) / area : 0;
    const pixels = frame.data;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const u = ((x-a.x)*cy - (y-a.y)*cx) / area;
        const v = ((y-a.y)*bx - (x-a.x)*by) / area;
        const w = 1 - u - v;
        if (u < 0 || v < 0 || w < 0) continue;
        const index = y*size + x;
        const z = w*a.z + u*b.z + v*c.z;
        if (z <= depth[index]) continue;
        depth[index] = z;
        const shade = w*a.light + u*b.light + v*c.light;
        const grid = u < lineX || v < lineY;
        pixels[index*4]     = grid ? 22 : 22 + 202*shade;
        pixels[index*4 + 1] = grid ? 60 : 67 + 183*shade;
        pixels[index*4 + 2] = grid ? 54 : 60 + 110*shade + Math.max(0, shade-.95)*95;
        pixels[index*4 + 3] = 255;
      }
    }
  }

  return function render(basis, wireframe) {
    const resolution = Math.min(720, Math.round(canvas.clientWidth * Math.max(1.5, devicePixelRatio)));
    if (!resolution) return;
    if (size !== resolution) {
      size = canvas.width = canvas.height = resolution;
      frame = context.createImageData(size, size);
      depth = new Float32Array(size * size);
    }
    depth.fill(-Infinity);
    frame.data.fill(0);
    const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
    const [right, down, front] = basis;
    vertices.forEach(({point, normal, occlusion}, i) => {
      const p = screen[i];
      p.x = size * (.5 + dot(point, right)/7.5);
      p.y = size * (.5 + dot(point, down)/7.5);
      p.z = dot(point, front);
      const x = dot(normal, right), y = dot(normal, down), z = dot(normal, front);
      const diffuse = -.43*x - .68*y + .59*z;
      const specular = Math.max(0, -.24*x - .38*y + .89*z) ** 28;
      const rim = Math.max(0, 1 - Math.abs(z)) ** 4;
      p.light = (.51 + .48*diffuse + .38*specular + .18*rim) / (1 + .7*occlusion);
    });
    for (const [a,b,c,x,y] of faces) {
      drawFace(screen[a], screen[b], screen[c], wireframe && x, wireframe && y);
    }
    context.putImageData(frame, 0, 0);
  };
}

export function mount(stage) {
  const panel = document.createElement('div');
  panel.className = 'sculpt-preview';
  panel.innerHTML = `
    <div class="sculpt-view">
      <canvas tabindex="0" role="application" aria-label="3D clay knot. Drag or use the arrow keys to turn it. Home resets the view."></canvas>
    </div>
    <div class="sculpt-tools">
      <span>Drag to rotate</span>
      <button type="button" aria-pressed="false">Wireframe</button>
    </div>`;
  stage.append(panel);
  const canvas = panel.querySelector('canvas');
  const button = panel.querySelector('button');
  const draw = renderer(canvas);
  let basis, drag, frame;
  let wireframe = false;
  function reset() {
    const c = Math.cos(.42), s = Math.sin(.42);
    basis = [[c,s,0], [-s,c,0], [0,0,1]];
    rotate(0, -.2);
    rotate(1, -.1);
  }
  function invalidate() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      draw(basis, wireframe);
    });
  }
  // Rotate around screen axes so each gesture follows the pointer even
  // after a full turn upside down.
  function rotate(axis, angle) {
    const a = basis[axis], b = basis[2];
    const c = Math.cos(angle), s = Math.sin(angle);
    basis[axis] = a.map((value, k) => c*value + s*b[k]);
    basis[2] = b.map((value, k) => c*value - s*a[k]);
    invalidate();
  }
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const speed = Math.PI / canvas.clientWidth;
    rotate(0, (event.clientX - drag.x)*speed);
    rotate(1, (event.clientY - drag.y)*speed);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  panel.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    switch (event.key) {
      case 'ArrowLeft': rotate(0, -.2); break;
      case 'ArrowRight': rotate(0, .2); break;
      case 'ArrowUp': rotate(1, -.2); break;
      case 'ArrowDown': rotate(1, .2); break;
      case 'Home': reset(); break;
      default: return;
    }
    event.stopPropagation();
    event.preventDefault();
  });
  button.addEventListener('click', () => {
    wireframe = !wireframe;
    button.setAttribute('aria-pressed', String(wireframe));
    invalidate();
  });
  const resize = new ResizeObserver(invalidate);
  resize.observe(canvas);
  reset();
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    panel.remove();
  };
}
