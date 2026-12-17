// Economy adapted from Cat-Clicker-Web (GPL-3.0); see README.md.
export const extensions = [...Array(10).fill('jpg'), 'png', 'png', 'jpg', 'jpg', 'jpeg', 'webp', 'jpg', 'jpg', 'webp', 'jpg'];
export const shop = [
  ['Autoclicker 1', '+1 Cat/s', 75],
  ['Autoclicker 2', '+2 Cats/s', 300],
  ['Next Cat', 'Double both earning rates', Number.MAX_SAFE_INTEGER],
  ['Autoclicker 3', '+4 Cats/s', 1200],
  ['Click Upgrade', 'Double Cats per click', 21600],
  ['Autoclick Upgrade', 'Double Cats per second', 43200],
];
export const achievements = [
  ['First Autoclicker', 1, 25, game => Number(game.prices[0] > 25)],
  ['First Cats', 100, 10, game => game.total],
  ['Thousand Cats', 1000, 100, game => game.total],
  ['Cat Fortune', 10000, 1000, game => game.total],
  ['Cat Millionaire', 1000000, 100000, game => game.total],
  ['Growing Collection', 5, 500, game => game.cat + 1],
  ['Full Collection', extensions.length, 1000000000, game => game.cat + 1],
];
const max = Number.MAX_SAFE_INTEGER;
const maxRate = Math.floor(max / 1001);
export function newGame() {
  return { version: 1, cats: 0, total: 0, cat: 0, click: 1, rate: 0, remainder: 0,
    prices: [25, 100, 400, 400, 800, 1600], rewards: achievements.map(() => false), muted: false };
}

export function restore(value) {
  const integer = (n, min, limit = max) => Number.isSafeInteger(n) && n >= min && n <= limit;
  if (value?.version !== 1 || !integer(value.cats, 0) || !integer(value.total, 0) ||
      !integer(value.cat, 0, extensions.length - 1) || !integer(value.click, 1) ||
      !integer(value.rate, 0, maxRate) || !integer(value.remainder, 0, 999) ||
      !Array.isArray(value.prices) || value.prices.length !== shop.length ||
      !value.prices.every(n => integer(n, 1)) || !Array.isArray(value.rewards) ||
      value.rewards.length !== achievements.length || !value.rewards.every(n => typeof n === 'boolean') ||
      typeof value.muted !== 'boolean') throw new Error('Invalid desktop save');
  const { version, cats, total, cat, click, rate, remainder, prices, rewards, muted } = value;
  return { version, cats, total, cat, click, rate, remainder, prices, rewards, muted };
}

const add = (balance, amount) => balance + Math.min(max - balance, amount);
function reward(game) {
  let cats = game.cats;
  const rewards = achievements.map(([, target, bonus, progress], i) => {
    if (game.rewards[i]) return true;
    if (progress(game) < target) return false;
    cats = add(cats, bonus);
    return true;
  });
  return { ...game, cats, rewards };
}
export function earn(game, amount = game.click) {
  return reward({ ...game, cats: add(game.cats, amount), total: add(game.total, amount) });
}
export function accrue(game, milliseconds) {
  if (!game.rate || milliseconds <= 0) return game;
  const income = game.remainder + game.rate * Math.min(1000, Math.floor(milliseconds));
  return { ...earn(game, Math.floor(income / 1000)), remainder: income % 1000 };
}

const nextPrice = (price, cat) => Math.min(max, Math.ceil(price * (cat < 5 ? 2 : cat < 10 ? 2.5 : cat < 15 ? 3 : 3.5)));
const scales = [1, 1, 1, 1];
for (let i = scales.length; i < extensions.length; i++) scales.push(nextPrice(scales[i - 1], i));
export const price = (game, i) => i === 2 ? game.prices[i] : Math.min(max, game.prices[i] * scales[game.cat]);
export const maxed = (game, i) => i === 2 ? game.cat === extensions.length - 1 : game.prices[i] > shop[i][2];
export function buy(game, i) {
  if (!Number.isInteger(i) || i < 0 || i >= shop.length || maxed(game, i) || price(game, i) > game.cats) return game;
  const next = { ...game, cats: game.cats - price(game, i), prices: [...game.prices] };
  switch (i) {
    case 0: next.rate++; next.prices[i] += 25; break;
    case 1: next.rate += 2; next.prices[i] += 100; break;
    case 2: next.cat++; next.click *= 2; next.rate *= 2; next.prices[i] = nextPrice(game.prices[i], next.cat); break;
    case 3: next.rate += 4; next.prices[i] += 400; break;
    case 4: next.click *= 2; next.prices[i] *= 3; break;
    case 5: next.rate *= 2; next.prices[i] *= 3; break;
  }
  return Number.isSafeInteger(next.click) && next.rate <= maxRate ? reward(next) : game;
}
