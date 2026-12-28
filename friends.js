// Fictional presence data. Opening the demo never connects to Bigscreen.
export function mount(stage) {
  stage.innerHTML = `
    <div class="phone-demo">
      <div class="phone-screen">
        <div class="phone-switch" role="group" aria-label="Bigscreen Friends demo">
          <button type="button" aria-pressed="true">Friends</button>
          <button type="button" aria-pressed="false">Rooms</button>
        </div>
        <ul aria-label="Friends">
          <li><span class="avatar">J</span>Jules <small>Watching a film</small></li>
          <li><span class="avatar">K</span>Kit <small>In the lobby</small></li>
          <li class="offline"><span class="avatar">S</span>Sam <small>Offline</small></li>
        </ul>
        <ul aria-label="Rooms" hidden>
          <li><span class="avatar">★</span>Sci-fi night <small>4 / 8</small></li>
          <li><span class="avatar">♫</span>Vinyl club <small>3 / 6</small></li>
          <li><span class="avatar">☾</span>Late show <small>6 / 10</small></li>
        </ul>
      </div>
      <div class="phone-status" role="status">Demo · Sample activity</div>
    </div>`;

  const buttons = stage.querySelectorAll('button');
  const lists = stage.querySelectorAll('ul');
  for (const [index, button] of buttons.entries()) {
    button.addEventListener('click', () => {
      lists.forEach((list, i) => {
        list.hidden = i !== index;
        buttons[i].setAttribute('aria-pressed', String(i === index));
      });
    });
  }

  const timer = setTimeout(() => {
    const sam = stage.querySelector('.offline');
    sam.classList.remove('offline');
    sam.querySelector('small').textContent = 'In Sci-fi night';
    lists[1].querySelector('small').textContent = '5 / 8';
    stage.querySelector('.phone-status').textContent = 'Demo · Sam came online';
  }, 1800);

  return () => clearTimeout(timer);
}
