// Morning price bot: 8 AM Chicago time. The hours are UTC, so 13 is 8 AM in summer and 14 is 8 AM in winter.
// The extra runs do nothing unless the morning update hasn't happened or failed.
import { currentPrices } from '../lib/prices.mjs';

export default async (req, context) => {
  const { prices } = await currentPrices(context);
  console.log('Prices now:', JSON.stringify(prices));
};

export const config = { schedule: '0 13-17 * * *' };
