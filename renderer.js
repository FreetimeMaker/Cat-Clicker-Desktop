import { extensions, shop, achievements, price, maxed } from './game.mjs';

const $ = id => document.getElementById(id);
const api = window.catClicker;
const number = new Intl.NumberFormat();
const compact = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 });
let game;
const activeSounds = new Set();
function stopSounds() {
  for (const sound of activeSounds) sound.pause();
  activeSounds.clear();
}
function play(name) {
  if (game?.muted || document.hidden) return;
  const audio = new Audio(`assets/sounds/${name}.mp3`);
  activeSounds.add(audio);
  const done = () => activeSounds.delete(audio);
  audio.addEventListener('ended', done, { once: true });
  audio.addEventListener('error', done, { once: true });
  void audio.play().catch(done);
}
function showError(error) {
  console.error(error);
  $('status').textContent = 'Could not communicate with the game. Try restarting the app.';
}
const rows = shop.map(([title, subtitle], index) => {
  const row = document.createElement('div');
  row.className = 'item';
  const text = document.createElement('div');
  const label = document.createElement('strong');
  const description = document.createElement('small');
  label.textContent = title;
  description.textContent = subtitle;
  text.append(label, description);
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Loading…';
  button.disabled = true;
  button.addEventListener('click', async () => {
    try { if (await api.buy(index)) play(`Buy${Math.floor(index / 2) + 1}`); }
    catch (error) { showError(error); }
  });
  row.append(text, button);
  $('items').append(row);
  return button;
});
const achievementsRows = achievements.map(() => {
  const row = document.createElement('li');
  $('achievements').append(row);
  return row;
});
function render({ game: next, warning }) {
  const previous = game;
  game = next;
  $('cats').textContent = compact.format(game.cats);
  $('cats').title = number.format(game.cats);
  $('rates').textContent = `${number.format(game.click)} per click · ${number.format(game.rate)} per second`;
  $('status').textContent = warning;
  $('cat').disabled = false;
  $('mute').disabled = false;
  $('mute').setAttribute('aria-pressed', String(game.muted));
  $('mute').textContent = game.muted ? 'Unmute' : 'Mute';
  if (game.muted) stopSounds();
  if (previous?.cat !== game.cat) {
    const index = game.cat + 1;
    $('photo').src = `assets/images/cat${index}.${extensions[game.cat]}`;
    $('photo').draggable = false;
    $('cat').setAttribute('aria-label', `Click cat ${index}`);
    $('collection').textContent = `Cat ${index} of ${extensions.length}`;
  }
  rows.forEach((button, index) => {
    const cost = price(game, index);
    const soldOut = maxed(game, index);
    button.disabled = soldOut || game.cats < cost;
    button.textContent = soldOut ? 'Maxed out' : `Buy · ${compact.format(cost)}`;
    button.title = soldOut ? '' : `${shop[index][0]}: ${number.format(cost)} Cats`;
    button.setAttribute('aria-label', soldOut ? `${shop[index][0]}: maxed out` : `Buy ${shop[index][0]} for ${number.format(cost)} Cats`);
  });
  $('achievement-summary').textContent = `Achievements · ${game.rewards.filter(Boolean).length}/${achievements.length}`;
  achievements.forEach(([title, target, bonus, progress], index) => {
    const status = game.rewards[index] ? 'Unlocked' : `${number.format(Math.min(target, progress(game)))} / ${number.format(target)}`;
    achievementsRows[index].textContent = `${title} · ${status} · +${number.format(bonus)} Cats`;
  });
}
$('cat').addEventListener('click', () => {
  play('Click');
  void api.click().catch(showError);
});
$('mute').addEventListener('click', () => void api.mute().catch(showError));
document.addEventListener('visibilitychange', () => { if (document.hidden) stopSounds(); });
api.onState(render);
void api.load().then(render).catch(showError);
