const logo = document.querySelector('.aura-wordmark img');
const motionControl = document.querySelector('.logo-motion-control');
const motionLabel = motionControl.querySelector('.motion-control-label');
const pauseIcon = motionControl.querySelector('.motion-pause');
const playIcon = motionControl.querySelector('.motion-play');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const stillSource = logo.getAttribute('src');
let running = false;
let playback = 0;

function setLogoMotion(play) {
  running = play && !reducedMotion.matches;
  logo.src = running ? `assets/images/aura-logo-abertura.svg?ciclo=2&reproducao=${playback++}` : stillSource;
  motionControl.hidden = reducedMotion.matches;
  pauseIcon.toggleAttribute('hidden', !running);
  playIcon.toggleAttribute('hidden', running);
  const label = running ? 'Parar animação do logo' : 'Reproduzir animação do logo';
  motionLabel.textContent = label;
  motionControl.title = label;
}

motionControl.addEventListener('click', () => setLogoMotion(!running));
reducedMotion.addEventListener('change', () => setLogoMotion(!reducedMotion.matches));
setLogoMotion(true);
