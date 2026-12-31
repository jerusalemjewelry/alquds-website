// Item price from metal prices. Shared by the publish step and the live shopping feed.
function calculatePrice(item, config) {
    if (item.weight === 'Varies' || item.weight === 'N/A' || !item.isDynamic) {
        return Number(item.fixedPrice) || 0;
    }

    const gramsPerOunce = config.gramsPerOunce || 31.1035;

    if (item.category === 'coins-bullions') {
        let spotPrice = config.spotPrice24kOunce || 0;
        let purityFactor = 1;

        if (item.metal === 'Silver') {
            spotPrice = config.silverPriceOunce || 0;
        } else if (item.metal === 'Platinum') {
            spotPrice = config.platinumPriceOunce || 0;
        } else {
            const karat = Number(item.karat) || 24;
            purityFactor = karat / 24;
        }

        const premium = Number(item.premium) || 0;
        const weightVal = parseFloat(item.weight) || 0;
        const adjustedSpot = spotPrice * purityFactor;
        const baseValue = item.unit === 'oz'
            ? adjustedSpot * weightVal
            : (adjustedSpot / gramsPerOunce) * weightVal;

        return Math.ceil(baseValue + premium);
    }

    const karat = Number(item.karat) || 21;
    const purityFactor = karat / 24;
    const rawPricePerGram = ((config.spotPrice24kOunce || 0) / gramsPerOunce) * purityFactor;
    const priceWithMargin = rawPricePerGram * (1 + ((Number(item.marginPercent) || 0) / 100));
    const priceWithLabor = priceWithMargin + (Number(item.laborPerGram) || 0);
    const finalPrice = priceWithLabor * (parseFloat(item.weight) || 0);

    return Math.ceil(finalPrice);
}

module.exports = { calculatePrice };
