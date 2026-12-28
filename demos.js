import { mount as friends } from './friends.js';
import { mount as lap } from './lap.js';
import { mount as sculpt } from './sculpt.js';

const demos = {
  'bigscreen-friends': { mount: friends, label: 'Try the demo', icon: 'M7 2h10v20H7zM11 18h2' },
  athena: { mount: lap, label: 'Play a lap', icon: 'M6 3v18l14-9z' },
  pliant: { mount: sculpt, label: 'Rotate in 3D', icon: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10' },
};

let current;
export function closeDemo() {
  if (!current) return;
  const { art, trigger, stage, close, unmount } = current;
  const restoreFocus = art.contains(document.activeElement);
  current = null;
  unmount();
  stage.remove();
  close.remove();
  trigger.hidden = false;
  art.querySelector('img').hidden = false;
  if (restoreFocus) trigger.focus({ preventScroll: true });
}

export function prepareDemo(project) {
  const art = project.querySelector('.art');
  const { mount, label, icon } = demos[project.dataset.project];
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'demo-trigger';
  trigger.innerHTML = `<span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icon}"/></svg>${label}</span>`;
  art.append(trigger);
  trigger.addEventListener('click', () => {
    closeDemo();
    const stage = document.createElement('div');
    stage.className = 'demo-stage';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'demo-close';
    close.setAttribute('aria-label', 'Close demo');
    close.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>';
    close.addEventListener('click', closeDemo);
    trigger.hidden = true;
    art.querySelector('img').hidden = true;
    art.append(stage, close);
    current = { art, stage, trigger, close, unmount: mount(stage) };
    stage.querySelector('button, [tabindex="0"]').focus({ preventScroll: true });
  });
  art.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeDemo();
  });
}
