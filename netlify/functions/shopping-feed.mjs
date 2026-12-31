// GET /google-shopping.xml: the feed made by scripts/generate-sitemap.js, with today's prices filled in
import { currentPrices } from '../lib/prices.mjs';
import priceCalc from '../../scripts/price-calc.js';
import parts from '../../data/feed-parts.json';

export default async (req, context) => {
  const { prices } = await currentPrices(context);
  const xml = parts.map((p) => (typeof p === 'string' ? p : `${priceCalc.calculatePrice(p, prices).toFixed(2)} USD`)).join('');
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Netlify-CDN-Cache-Control': 'public, durable, max-age=3600'
    }
  });
};

export const config = { path: '/google-shopping.xml' };
