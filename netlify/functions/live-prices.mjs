// GET /data/live-prices.json: same fields as data/pricing.json, with this morning's prices
import { currentPrices } from '../lib/prices.mjs';

export default async (req, context) => {
  const { prices, error } = await currentPrices(context);
  return Response.json(prices, {
    headers: {
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Netlify-CDN-Cache-Control': 'public, durable, max-age=300',
      ...(error && { 'X-Price-Update': error })
    }
  });
};

export const config = { path: '/data/live-prices.json' };
