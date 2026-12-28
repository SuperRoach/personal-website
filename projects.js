import { prepareDemo, closeDemo } from './demos.js';
import { stampProject } from './postcard.js';

const strip = document.querySelector('#projects');
const projects = [...strip.querySelectorAll('[data-project]')];
const controls = document.querySelector('.project-controls');
const count = controls.querySelector('.project-count');
const feedback = document.querySelector('.project-feedback');
const title = project => project.querySelector('h3').textContent.replace(/\.$/, '');
let selected = -1;
let target = null;
let inView = false;

projects.forEach(prepareDemo);
new IntersectionObserver(([entry]) => {
  inView = entry.intersectionRatio >= .35;
  if (inView && selected >= 0) stampProject(projects[selected]);
  if (!entry.isIntersecting) closeDemo();
}, { threshold: [0, .35] }).observe(strip);

// Measure actual slide positions, including the responsive gap.
function position(index) {
  return projects[index].offsetLeft - projects[0].offsetLeft;
}

function update() {
  const index = Math.max(0, Math.min(projects.length - 1,
    Math.round(strip.scrollLeft / position(1)) || 0));
  if (index === selected) return;
  closeDemo();
  selected = index;
  if (inView) stampProject(projects[index]);
  count.textContent = `${index + 1} / ${projects.length}`;
  projects.forEach((project, i) => {
    if (i !== index && project.contains(document.activeElement)) {
      strip.focus({ preventScroll: true });
    }
    project.inert = i !== index;
  });
  feedback.textContent = `${title(projects[index])}, project ${index + 1} of ${projects.length}`;
}

function goTo(index, behavior = 'auto') {
  target = (index + projects.length) % projects.length;
  strip.scrollTo({ left: position(target), behavior });
  update();
}

if (projects.length > 1) {
  controls.hidden = false;
  for (const button of controls.querySelectorAll('button')) {
    button.addEventListener('click', () => goTo((target ?? selected) + Number(button.dataset.step)));
  }
  strip.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.target.closest('.demo-stage') || event.altKey || event.ctrlKey || event.metaKey) return;
    const current = target ?? selected;
    const keys = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: projects.length - 1 };
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    goTo(keys[event.key]);
  });

  // Native scrolling handles touch, trackpads and vertical page gestures.
  strip.addEventListener('scroll', update, { passive: true });
  strip.addEventListener('scrollend', () => { target = null; });
  for (const event of ['pointerdown', 'wheel']) {
    strip.addEventListener(event, () => { target = null; }, { passive: true });
  }
  const requested = location.pathname.match(/^\/projects\/([^/]+)\/?$/)?.[1]
    ?? new URL(location.href).searchParams.get('project');
  const initial = projects.findIndex(project => project.dataset.project === requested);
  goTo(Math.max(0, initial), 'instant');
  target = null;
  if (initial >= 0 && !location.hash) {
    document.querySelector('#workbench').scrollIntoView({ behavior: 'instant' });
  }
  new ResizeObserver(() => goTo(selected, 'instant')).observe(strip);
}

// A link opens the same project, even on a different device.
const template = document.querySelector('#share-project');
for (const project of projects) {
  const url = new URL(`/projects/${project.dataset.project}/`, location.origin);
  const data = { title: `${title(project)} by Brett James`, url: url.href };
  const canShare = navigator.share && (!navigator.canShare || navigator.canShare(data));
  if (!canShare && !navigator.clipboard?.writeText) continue;

  const button = template.content.querySelector('button').cloneNode(true);
  const label = button.querySelector('span');
  const action = canShare ? 'Share' : 'Copy link';
  label.textContent = action;
  button.setAttribute('aria-label', canShare ? `Share ${title(project)}` : `Copy link to ${title(project)}`);
  let reset;
  button.addEventListener('click', async () => {
    if (canShare) {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(data.url);
      label.textContent = 'Copied';
      feedback.textContent = `Link to ${title(project)} copied`;
      clearTimeout(reset);
      reset = setTimeout(() => { label.textContent = action; }, 2200);
    } catch {
      window.prompt('Copy this project link', data.url);
    }
  });
  project.querySelector('.actions').append(button);
}
