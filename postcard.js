const card = document.querySelector('.postcard');
const front = card.querySelector('.post-front');
const details = card.querySelector('.post-back');
const back = card.querySelector('.back-to-front');
const stamp = card.querySelector('.stamp img');

export function stampProject(project) {
  stamp.src = project.querySelector('.art > img').src;
}

function flip(open) {
  front.setAttribute('aria-expanded', String(open));
  card.classList.toggle('is-flipped', open);
  front.inert = open;
  details.inert = !open;
  (open ? back : front).focus({ preventScroll: true });
}

front.disabled = false;
front.addEventListener('click', () => flip(true));
back.addEventListener('click', () => flip(false));
card.addEventListener('keydown', event => {
  if (event.key === 'Escape' && front.inert) flip(false);
});
