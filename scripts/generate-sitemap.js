const fs = require('fs');
const path = require('path');

const DOMAIN = 'https://alqudsjewelry.com';
const ROOT_DIR = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data', 'products');
const PRICING_FILE = path.join(ROOT_DIR, 'data', 'pricing.json');

const YELLOW_GOLD_CATS = [
    'necklaces', 'long-necklaces', 'bangles', 'bangle-sets', 'chains', 'rings',
    'earrings', 'bracelets', 'pendants', 'frames', 'anklets', 'children',
    'kladas', 'bands', 'belts', 'name-plates', 'chokers', 'hand-chains',
    'pins', 'christian-pendants'
];

const WHITE_GOLD_CATS = [
    'necklaces', 'bangles', 'bangle-sets', 'chains', 'rings', 'earrings',
    'bracelets', 'pendants'
];

const SILVER_CATS = [
    'rings', 'bands', 'pendants', 'bracelets', 'chains', 'women'
];

const DIAMOND_CATS = [
    'rings', 'necklaces', 'earrings', 'bracelets'
];

function escapeXml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function cleanImageUrl(rawUrl) {
    if (rawUrl && typeof rawUrl === 'object') {
        rawUrl = rawUrl.image_url || rawUrl.image || rawUrl.url || '';
    }
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    let url = rawUrl.trim();
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    url = url.replace(/^\/?\.netlify\/images\?url=/, '');
    if (!url.startsWith('/')) url = '/' + url;
    const encodedPath = url.split('/').map(seg => {
        try {
            return encodeURIComponent(decodeURIComponent(seg));
        } catch (e) {
            return encodeURIComponent(seg);
        }
    }).join('/');
    return `${DOMAIN}${encodedPath}`;
}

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

// Load live pricing config
let pricingConfig = { spotPrice24kOunce: 4000, silverPriceOunce: 50, platinumPriceOunce: 1600, gramsPerOunce: 31.104 };
if (fs.existsSync(PRICING_FILE)) {
    try {
        pricingConfig = JSON.parse(fs.readFileSync(PRICING_FILE, 'utf8'));
    } catch (e) {
        console.error('Warning: Could not parse data/pricing.json, using fallback:', e.message);
    }
}

const today = new Date().toISOString().split('T')[0];

// 1. Build clean, deduplicated sitemap URLs
const urls = [
    {
        loc: `${DOMAIN}/`,
        changefreq: 'daily',
        priority: '1.0',
        images: [{ loc: `${DOMAIN}/assets/og-preview.png`, title: 'Alquds Jewelry (Jerusalem Jewelry) — 21K & 18K Middle Eastern Gold in Bridgeview, IL' }]
    },
    { loc: `${DOMAIN}/yellow-gold-jewelry/`, changefreq: 'daily', priority: '0.9' },
    { loc: `${DOMAIN}/white-gold-jewelry/`, changefreq: 'daily', priority: '0.9' },
    { loc: `${DOMAIN}/silver-jewelry/`, changefreq: 'daily', priority: '0.9' },
    { loc: `${DOMAIN}/diamond-jewelry/`, changefreq: 'daily', priority: '0.9' },
    { loc: `${DOMAIN}/coins-bullions/`, changefreq: 'daily', priority: '0.9' },
    { loc: `${DOMAIN}/about-us/`, changefreq: 'monthly', priority: '0.6' },
    { loc: `${DOMAIN}/contact/`, changefreq: 'monthly', priority: '0.6' },
    { loc: `${DOMAIN}/shipping-procedures/`, changefreq: 'monthly', priority: '0.5' },
    { loc: `${DOMAIN}/faq/`, changefreq: 'monthly', priority: '0.6' },
    { loc: `${DOMAIN}/21k-gold-guide/`, changefreq: 'monthly', priority: '0.8' },
    { loc: `${DOMAIN}/ring-sizer/index.html`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${DOMAIN}/necklace-sizer/index.html`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${DOMAIN}/wrist-sizer/index.html`, changefreq: 'monthly', priority: '0.7' }
];

YELLOW_GOLD_CATS.forEach(cat => {
    urls.push({ loc: `${DOMAIN}/product-category/yellow-gold-${cat}/`, changefreq: 'daily', priority: '0.8' });
});
WHITE_GOLD_CATS.forEach(cat => {
    urls.push({ loc: `${DOMAIN}/product-category/white-gold-${cat}/`, changefreq: 'daily', priority: '0.8' });
});
SILVER_CATS.forEach(cat => {
    urls.push({ loc: `${DOMAIN}/product-category/silver-${cat}/`, changefreq: 'daily', priority: '0.8' });
});
DIAMOND_CATS.forEach(cat => {
    const label = cat.charAt(0).toUpperCase() + cat.slice(1);
    urls.push({
        loc: `${DOMAIN}/product-category/diamonds-${cat}/`,
        changefreq: 'daily',
        priority: '0.8',
        images: [{ loc: `${DOMAIN}/assets/cat_dm_${cat}.jpg`, title: `Diamond ${label} — Alquds Jewelry` }]
    });
});

// Read all products (read-only) and deduplicate by ID
const seenProductIds = new Set();
const feedItems = [];

if (fs.existsSync(DATA_DIR)) {
    const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json')).sort();
    files.forEach(file => {
        try {
            const content = fs.readFileSync(path.join(DATA_DIR, file), 'utf8');
            const data = JSON.parse(content);
            if (!Array.isArray(data.products_list)) return;

            data.products_list.forEach(product => {
                if (!product || !product.id) return;
                const cleanId = String(product.id).trim();
                const idKey = cleanId.toLowerCase();
                if (!cleanId || seenProductIds.has(idKey)) return;
                seenProductIds.add(idKey);

                const productUrl = `${DOMAIN}/product/${encodeURIComponent(cleanId)}/`;
                const price = calculatePrice(product, pricingConfig);
                const mainImg = cleanImageUrl(product.image);

                const addArr = Array.isArray(product.additionalImages)
                    ? product.additionalImages
                    : (product.additionalImages ? [product.additionalImages] : []);
                const additionalImgs = addArr
                    .map(cleanImageUrl)
                    .filter(img => img && img !== mainImg)
                    .slice(0, 10);

                const sitemapImages = [];
                if (mainImg) {
                    const imgTitle = product.name ? `${String(product.name).trim()} — Alquds Jewelry` : `Alquds Jewelry Item ${cleanId}`;
                    sitemapImages.push({ loc: mainImg, title: imgTitle });
                    additionalImgs.slice(0, 3).forEach(img => {
                        sitemapImages.push({ loc: img, title: imgTitle });
                    });
                }

                urls.push({
                    loc: productUrl,
                    changefreq: 'weekly',
                    priority: '0.7',
                    images: sitemapImages
                });

                if (!product.name || !mainImg || !price || price <= 0) return;

                const rawDesc = product.description
                    ? String(product.description).replace(/\s+/g, ' ').trim()
                    : `Authentic ${product.name} from Alquds Jewelry in Bridgeview, IL. Fine Middle Eastern gold and heritage jewelry with insured US shipping.`;

                const productType = `${product.color || product.metal || 'Fine Jewelry'} > ${product.category || 'Jewelry'}`;

                feedItems.push({
                    id: cleanId,
                    title: String(product.name).trim(),
                    description: rawDesc.slice(0, 4900),
                    link: productUrl,
                    imageLink: mainImg,
                    additionalImgs,
                    availability: product.outOfStock === true ? 'out_of_stock' : 'in_stock',
                    price: `${price.toFixed(2)} USD`,
                    productType
                });
            });
        } catch (e) {
            console.error(`Error reading ${file}:`, e.message);
        }
    });
}

// Write sitemap.xml (with official Image Sitemap tags for Google Images & Bing/ChatGPT Image Search)
let totalSitemapImages = 0;
let sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
sitemapXml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`;
urls.forEach(u => {
    sitemapXml += `  <url>\n`;
    sitemapXml += `    <loc>${escapeXml(u.loc)}</loc>\n`;
    sitemapXml += `    <lastmod>${today}</lastmod>\n`;
    sitemapXml += `    <changefreq>${u.changefreq}</changefreq>\n`;
    sitemapXml += `    <priority>${u.priority}</priority>\n`;
    if (Array.isArray(u.images) && u.images.length > 0) {
        u.images.forEach(img => {
            totalSitemapImages++;
            sitemapXml += `    <image:image>\n`;
            sitemapXml += `      <image:loc>${escapeXml(img.loc)}</image:loc>\n`;
            if (img.title) {
                sitemapXml += `      <image:title>${escapeXml(img.title)}</image:title>\n`;
            }
            sitemapXml += `    </image:image>\n`;
        });
    }
    sitemapXml += `  </url>\n`;
});
sitemapXml += `</urlset>\n`;

fs.writeFileSync(path.join(ROOT_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

// Write google-shopping.xml (compatible with BOTH Google Merchant Center & Meta Commerce Manager)
let feedXml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
feedXml += `<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">\n`;
feedXml += `  <channel>\n`;
feedXml += `    <title>Alquds Jewelry Product Catalog</title>\n`;
feedXml += `    <link>${DOMAIN}</link>\n`;
feedXml += `    <description>Authentic 22k, 21k, and 18k Gold Jewelry, Sterling Silver, and Bullion from Alquds Jewelry in Bridgeview, IL.</description>\n`;

feedItems.forEach(item => {
    feedXml += `    <item>\n`;
    feedXml += `      <g:id>${escapeXml(item.id)}</g:id>\n`;
    feedXml += `      <g:title>${escapeXml(item.title)}</g:title>\n`;
    feedXml += `      <g:description>${escapeXml(item.description)}</g:description>\n`;
    feedXml += `      <g:link>${escapeXml(item.link)}</g:link>\n`;
    feedXml += `      <g:image_link>${escapeXml(item.imageLink)}</g:image_link>\n`;
    item.additionalImgs.forEach(img => {
        feedXml += `      <g:additional_image_link>${escapeXml(img)}</g:additional_image_link>\n`;
    });
    feedXml += `      <g:availability>${item.availability}</g:availability>\n`;
    feedXml += `      <g:price>${escapeXml(item.price)}</g:price>\n`;
    feedXml += `      <g:brand>Alquds Jewelry</g:brand>\n`;
    feedXml += `      <g:condition>new</g:condition>\n`;
    feedXml += `      <g:mpn>${escapeXml(item.id)}</g:mpn>\n`;
    feedXml += `      <g:identifier_exists>no</g:identifier_exists>\n`;
    feedXml += `      <g:google_product_category>Apparel &amp; Accessories &gt; Jewelry</g:google_product_category>\n`;
    feedXml += `      <g:product_type>${escapeXml(item.productType)}</g:product_type>\n`;
    feedXml += `    </item>\n`;
});

feedXml += `  </channel>\n`;
feedXml += `</rss>\n`;

fs.writeFileSync(path.join(ROOT_DIR, 'google-shopping.xml'), feedXml, 'utf8');

console.log(`Generated sitemap.xml (${urls.length} URLs, ${totalSitemapImages} images) and google-shopping.xml (${feedItems.length} products)!`);
