// Morning metal prices. The bot keeps its prices in Netlify Blobs, so an update never republishes the site.
// data/pricing.json holds the last prices saved by hand in /admin/. A hand save wins until the next morning update.
import { getStore } from '@netlify/blobs';
import saved from '../../data/pricing.json';

const UPDATE_HOUR = 8; // 8 AM in Chicago, summer and winter
const RETRY_MS = 50 * 60 * 1000; // after a failed update, wait before asking goldapi.io again (free monthly limit)
const NO_KEY = 'GOLD_API_KEY is not set in Netlify';
const MAX_JUMP = 0.25; // refuse a price more than 25% away from the last one

export const METALS = [
  { symbol: 'XAU', price: 'spotPrice24kOunce', open: 'openingPriceGold', change: 'goldChangePercent' },
  { symbol: 'XAG', price: 'silverPriceOunce', open: 'openingPriceSilver', change: 'silverChangePercent' },
  { symbol: 'XPT', price: 'platinumPriceOunce', open: 'openingPricePlatinum', change: 'platinumChangePercent' }
];

export const percent = (price, open) => (open > 0 ? Number((((price - open) / open) * 100).toFixed(2)) : 0);

// Most recent 8 AM Chicago at or before `now`
export function lastUpdateTime(now) {
  const hourIn = (d) => Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' }).format(d));
  const t = new Date(now);
  t.setUTCMinutes(0, 0, 0);
  while (hourIn(t) !== UPDATE_HOUR) t.setTime(t.getTime() - 3600_000);
  return t.getTime();
}

export function isDue(bot, now) {
  if (bot?.updatedAt && Date.parse(bot.updatedAt) >= lastUpdateTime(now)) return false;
  if (bot?.error === NO_KEY) return true; // goldapi.io was never asked, so no need to wait
  return !(bot?.failedAt && now - Date.parse(bot.failedAt) < RETRY_MS);
}

// The bot's prices, with anything changed by hand since its last update on top
export function merge(file, bot) {
  if (!bot?.prices) return file;
  const out = { ...file, lastUpdated: bot.updatedAt };
  for (const m of METALS) {
    const byHand = (key) => file[key] !== bot.savedThen[key];
    out[m.price] = byHand(m.price) ? file[m.price] : bot.prices[m.price];
    out[m.open] = bot.prices[m.open];
    if (byHand(m.change)) out[m.change] = file[m.change];
    else out[m.change] = byHand(m.price) ? percent(out[m.price], out[m.open]) : bot.prices[m.change];
    if (byHand(m.price) || byHand(m.change)) out.lastUpdated = file.lastUpdated;
  }
  return out;
}

export async function fetchPrices(previous, key, get = fetch) {
  if (!key) throw new Error(NO_KEY);
  const prices = {};
  await Promise.all(METALS.map(async (m) => {
    const res = await get(`https://www.goldapi.io/api/${m.symbol}/USD`, {
      headers: { 'x-access-token': key },
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) throw new Error(`${m.symbol}: goldapi.io answered ${res.status}`);
    const { price, open_price: open } = await res.json();
    if (!(price > 0) || !(open > 0)) throw new Error(`${m.symbol}: no usable price`);
    const before = previous[m.price];
    if (before > 0 && Math.abs(price / before - 1) > MAX_JUMP) throw new Error(`${m.symbol}: ${price} is too far from ${before}`);
    Object.assign(prices, { [m.price]: price, [m.open]: open, [m.change]: percent(price, open) });
  }));
  return prices;
}

// Test copies of the site get their own store, so they can't touch the live prices
const store = (context) => getStore({
  name: context.deploy?.context === 'production' ? 'metal-prices' : 'metal-prices-test',
  consistency: 'strong'
});

// Current prices; runs the morning update first if it is due
export async function currentPrices(context, now = Date.now()) {
  const blobs = store(context);
  let bot = await blobs.get('latest', { type: 'json' });
  if (isDue(bot, now)) {
    try {
      const prices = await fetchPrices(merge(saved, bot), Netlify.env.get('GOLD_API_KEY'));
      bot = { updatedAt: new Date(now).toISOString(), prices, savedThen: saved };
      console.log('Metal prices updated:', JSON.stringify(prices));
    } catch (e) {
      console.error('Metal price update failed, keeping the last prices:', e.message);
      bot = { ...bot, failedAt: new Date(now).toISOString(), error: e.message };
    }
    await blobs.setJSON('latest', bot);
  }
  return { prices: merge(saved, bot), error: bot?.error };
}
