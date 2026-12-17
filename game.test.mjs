import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { accrue, buy, earn, extensions, maxed, newGame, price, restore } from './game.mjs';

test('clicks earn Cats and milestone rewards are granted once', () => {
  const first = earn(newGame(), 100);
  assert.equal(first.cats, 110);
  assert.equal(first.total, 100);
  assert.equal(earn(first).cats, 111);
});

test('shop enforces cost and preserves fractional passive earnings', () => {
  const fresh = newGame();
  assert.equal(buy(fresh, 0), fresh);
  assert.equal(buy(fresh, -1), fresh);
  const bought = buy(earn(fresh, 25), 0);
  assert.equal(bought.rate, 1);
  assert.equal(bought.cats, 25);
  assert.equal(price(bought, 0), 50);
  const half = accrue(bought, 500);
  assert.equal(half.cats, 25);
  assert.equal(accrue(half, 500).cats, 26);
});

test('next cat doubles rates and the last cat cannot be exceeded', () => {
  const game = { ...newGame(), cats: 400, rate: 2 };
  const next = buy(game, 2);
  assert.equal(next.cat, 1);
  assert.equal(next.click, 2);
  assert.equal(next.rate, 4);
  assert.equal(price(next, 2), 800);
  const last = { ...next, cat: extensions.length - 1 };
  assert.equal(maxed(last, 2), true);
  assert.equal(buy(last, 2), last);
});

test('desktop saves round-trip and invalid saves are rejected', () => {
  const game = { ...buy(earn(newGame(), 25), 0), muted: true };
  assert.deepEqual(restore(JSON.parse(JSON.stringify(game))), game);
  for (const invalid of [null, { ...game, cat: 20 }, { ...game, cats: -1 }, { ...game, prices: [] }]) {
    assert.throws(() => restore(invalid), /Invalid desktop save/);
  }
});

test('all 20 photos, sounds and the icon ship locally', async () => {
  const photos = extensions.map((ext, i) => `images/cat${i + 1}.${ext}`);
  const sounds = ['Click', 'Buy1', 'Buy2', 'Buy3'].map(name => `sounds/${name}.mp3`);
  await Promise.all([...photos, ...sounds, 'icon.png'].map(file => access(new URL(`./assets/${file}`, import.meta.url))));
});
