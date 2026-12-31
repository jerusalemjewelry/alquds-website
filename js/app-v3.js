// Register Default Trusted Types Policy for DOM Compatibility
if (window.trustedTypes && window.trustedTypes.createPolicy) {
    if (!window.trustedTypes.defaultPolicy) {
        window.trustedTypes.createPolicy('default', {
            createHTML: (string) => string,
            createScript: (string) => string,
            createScriptURL: (string) => string
        });
    }
}

// Dynamic CSS Injection for Ring Sizer Hover Animations
(function() {
    const style = document.createElement('style');
    style.textContent = `
        .ring-sizer-link-integrated, .necklace-sizer-link-integrated {
            color: #ffffff !important;
            font-size: 1.1rem !important;
            font-weight: 600 !important;
            text-decoration: none !important;
            display: inline-flex !important;
            align-items: center !important;
            gap: 8px !important;
            transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1) !important;
            border: none !important;
            background: none !important;
            cursor: pointer !important;
            position: relative !important;
            padding: 4px 0 !important;
        }
        .ring-sizer-link-integrated i, .necklace-sizer-link-integrated i {
            transition: transform 0.3s ease !important;
            color: #ffffff !important;
        }
        .ring-sizer-link-integrated:hover, .necklace-sizer-link-integrated:hover {
            color: var(--color-gold, #DAA520) !important;
            transform: scale(1.04) !important;
            text-shadow: 0 0 8px rgba(212, 175, 55, 0.4) !important;
        }
        .ring-sizer-link-integrated:hover i, .necklace-sizer-link-integrated:hover i {
            transform: rotate(15deg) scale(1.1) !important;
            color: var(--color-gold, #DAA520) !important;
        }
        .ring-sizer-link-integrated::after, .necklace-sizer-link-integrated::after {
            content: '' !important;
            position: absolute !important;
            bottom: -2px !important;
            left: 0 !important;
            width: 100% !important;
            height: 1.5px !important;
            background-color: var(--color-gold, #DAA520) !important;
            transform: scaleX(0) !important;
            transform-origin: right !important;
            transition: transform 0.3s ease !important;
        }
        .ring-sizer-link-integrated:hover::after, .necklace-sizer-link-integrated:hover::after {
            transform: scaleX(1) !important;
            transform-origin: left !important;
        }
        #catalog-sizer-link {
            display: none !important;
        }
        @media (max-width: 768px) {
            #catalog-sizer-link {
                display: flex !important;
            }
        }
        .karat-filter-checkbox {
            -webkit-appearance: none !important;
            -moz-appearance: none !important;
            appearance: none !important;
            width: 8px !important;
            height: 8px !important;
            border: 1px solid #555 !important;
            border-radius: 50% !important;
            outline: none !important;
            cursor: pointer !important;
            transition: all 0.25s ease !important;
            display: inline-block !important;
            position: relative !important;
            background: #111115 !important;
            margin: 0 !important;
            flex-shrink: 0 !important;
            vertical-align: middle !important;
        }
        .karat-filter-checkbox:checked {
            border-color: var(--color-gold, #DAA520) !important;
            background: var(--color-gold, #DAA520) !important;
        }
        .karat-filter-checkbox:checked::after {
            content: '' !important;
            position: absolute !important;
            top: 50% !important;
            left: 50% !important;
            transform: translate(-50%, -50%) !important;
            width: 2px !important;
            height: 2px !important;
            border-radius: 50% !important;
            background: #000000 !important;
        }
        .karat-filter-label {
            transition: color 0.25s ease !important;
        }
        .karat-filter-label:hover {
            color: #ffffff !important;
        }
        .karat-filter-label:hover .karat-filter-checkbox {
            border-color: var(--color-gold, #DAA520) !important;
        }
        .sidebar-category-link {
            display: flex !important;
            align-items: center !important;
            gap: 10px !important;
            color: #94a3b8 !important;
            text-decoration: none !important;
            font-size: 0.95rem !important;
            font-family: var(--font-body) !important;
            transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1) !important;
            padding: 6px 10px !important;
            border-radius: 4px !important;
            border-left: 2px solid transparent !important;
            background: transparent !important;
        }
        .sidebar-category-link:hover {
            color: #ffffff !important;
            padding-left: 15px !important;
            background: rgba(255, 255, 255, 0.02) !important;
            border-left-color: var(--color-gold, #DAA520) !important;
        }
        .sidebar-category-link.active {
            color: var(--color-gold, #DAA520) !important;
            font-weight: 600 !important;
            background: rgba(212, 175, 55, 0.05) !important;
            border-left-color: var(--color-gold, #DAA520) !important;
            padding-left: 15px !important;
        }
        .sidebar-category-link::before {
            content: '•' !important;
            color: var(--color-gold, #DAA520) !important;
            opacity: 0 !important;
            transition: opacity 0.3s ease !important;
            margin-right: -4px !important;
        }
        .sidebar-category-link:hover::before, .sidebar-category-link.active::before {
            opacity: 1 !important;
        }
    `;
    document.head.appendChild(style);
})();

// Cart State
let cart = JSON.parse(localStorage.getItem('alquds_cart')) || [];
let products = [];
let pricingConfig = {};

// Prices from the morning price bot (netlify/functions/live-prices.mjs), asked for once per page.
// If the bot can't be reached, the last prices saved in data/pricing.json are used.
let pricingPromise;
window.loadPricing = () => pricingPromise = pricingPromise || fetch('/data/live-prices.json')
    .then(res => {
        if (!res.ok) throw new Error('Live prices: ' + res.status);
        return res.json();
    })
    .then(data => {
        if (!(data.spotPrice24kOunce > 0)) throw new Error('Live prices: no gold price');
        return data;
    })
    .catch(() => fetch('/data/pricing.json').then(res => res.json()));
let minPriceFilter = 0;
let maxPriceFilter = 100000;

// Helper: Get Random Items from Array
function getRandomItems(array, count) {
    const shuffled = [...array].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(count, array.length));
}

// Utility: Normalize and Optimize Image URLs
function normalizeImageUrl(imgInput) {
    if (!imgInput) return '';
    
    let url = imgInput;
    if (typeof imgInput === 'object') {
        url = imgInput.image_url || imgInput.image || imgInput.url || '';
    }
    
    if (typeof url !== 'string' || !url.trim()) return '';
    url = url.trim();

    // Full external URLs or Data URIs return unchanged
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
        return url;
    }

    // Handle Netlify image proxy URLs
    if (url.startsWith('/.netlify/images') || url.startsWith('.netlify/images')) {
        return url.startsWith('/') ? url : '/' + url;
    }

    // Ensure leading slash if starting with assets/
    if (url.startsWith('assets/')) {
        url = '/' + url;
    }

    // Convert local /assets/ to Netlify image optimization URL
    if (url.startsWith('/assets/')) {
        return '/.netlify/images?url=' + url;
    }

    return url.startsWith('/') ? url : '/' + url;
}



// Ask for a photo at card size instead of full size (cards show at most ~300px, 640 stays sharp on phones)
function cardImage(src) {
    return src && src.startsWith('/.netlify/images?url=') && !src.includes('&w=') ? src + '&w=640' : src;
}

// SEO Helper: Dynamically update title, meta description, Open Graph, and canonical URL
function updatePageSeo({ title, description, url, image }) {
    if (title) {
        document.title = title;
        let ogTitle = document.querySelector('meta[property="og:title"]');
        if (ogTitle) ogTitle.setAttribute('content', title);
    }
    if (description) {
        const cleanDesc = String(description).replace(/\s+/g, ' ').trim().slice(0, 160);
        let metaDesc = document.querySelector('meta[name="description"]');
        if (!metaDesc) {
            metaDesc = document.createElement('meta');
            metaDesc.name = 'description';
            document.head.appendChild(metaDesc);
        }
        metaDesc.setAttribute('content', cleanDesc);
        let ogDesc = document.querySelector('meta[property="og:description"]');
        if (ogDesc) ogDesc.setAttribute('content', cleanDesc);
    }
    if (url) {
        let canonical = document.querySelector('link[rel="canonical"]');
        if (!canonical) {
            canonical = document.createElement('link');
            canonical.rel = 'canonical';
            document.head.appendChild(canonical);
        }
        canonical.setAttribute('href', url);
        let ogUrl = document.querySelector('meta[property="og:url"]');
        if (ogUrl) ogUrl.setAttribute('content', url);
    }
    if (image) {
        let ogImg = document.querySelector('meta[property="og:image"]');
        if (ogImg) ogImg.setAttribute('content', image);
        let twImg = document.querySelector('meta[name="twitter:image"]');
        if (twImg) twImg.setAttribute('content', image);
    }
}

// Config: Map URL 'cat' to Product Data Properties
const MATERIAL_MAP = {
    'yellow-gold': { filterField: 'color', filterValue: 'Yellow Gold', label: 'Yellow Gold' },
    'white-gold': { filterField: 'color', filterValue: 'White Gold', label: 'White Gold' },
    'silver': { filterField: 'color', filterValue: 'Silver', label: 'Silver Jewelry' },
    'diamonds': { filterField: 'color', filterValue: 'Diamonds', label: 'Diamond Jewelry' },
    'coins-bullions': { filterField: 'category', filterValue: 'coins-bullions', label: 'Coins & Bullions' }
};

// Defined Categories for Grid View
const YELLOW_GOLD_CATS = [
    { id: 'necklaces', label: 'Necklace Sets', image: '/.netlify/images?url=/assets/cat_necklaces.png' },
    { id: 'long-necklaces', label: 'Necklaces', image: '/.netlify/images?url=/assets/cat_yg_long_necklaces.png' },
    { id: 'bangles', label: 'Bangles', image: '/.netlify/images?url=/assets/cat_bangles.png' },
    { id: 'bangle-sets', label: 'Bangle Sets', image: '/.netlify/images?url=/assets/cat_bangle_sets.png' },
    { id: 'chains', label: 'Chains', image: '/.netlify/images?url=/assets/cat_chains.png' },
    { id: 'rings', label: 'Rings', image: '/.netlify/images?url=/assets/cat_rings.png' },
    { id: 'earrings', label: 'Earrings', image: '/.netlify/images?url=/assets/cat_earrings.png' },
    { id: 'bracelets', label: 'Bracelets', image: '/.netlify/images?url=/assets/cat_bracelets.png' },
    { id: 'pendants', label: 'Pendants', image: '/.netlify/images?url=/assets/cat_pendants.png' },
    { id: 'frames', label: 'Frames', image: '/.netlify/images?url=/assets/cat_coins_v2.png' },
    { id: 'anklets', label: 'Anklets', image: '/.netlify/images?url=/assets/cat_anklets.png' },
    { id: 'children', label: 'Children', image: '/.netlify/images?url=/assets/cat_children.png' },
    { id: 'kladas', label: 'Kladas', image: '/.netlify/images?url=/assets/cat_kladas.png' },
    { id: 'bands', label: 'Bands', image: '/.netlify/images?url=/assets/cat_mens.png' },
    { id: 'belts', label: 'Belts', image: '/.netlify/images?url=/assets/cat_belts.png' },
    { id: 'name-plates', label: 'Name Plates', image: '/.netlify/images?url=/assets/cat_name_plates.png' },
    { id: 'chokers', label: 'Chokers', image: '/.netlify/images?url=/assets/cat_chokers.png' },
    { id: 'hand-chains', label: 'Hand Chains / Kaffs', image: '/.netlify/images?url=/assets/cat_hand_chains.png' },
    { id: 'pins', label: 'Pins', image: '/.netlify/images?url=/assets/cat_pins.png' },
    { id: 'christian-pendants', label: 'Christian Pendants', image: '/.netlify/images?url=/assets/cat_christian_pendants.png' }
];

const WHITE_GOLD_CATS = [
    { id: 'necklaces', label: 'Necklace Sets', image: '/.netlify/images?url=/assets/cat_wg_necklaces.png' },
    { id: 'bangles', label: 'Bangles', image: '/.netlify/images?url=/assets/cat_wg_bangles.png' },
    { id: 'bangle-sets', label: 'Bangle Sets', image: '/.netlify/images?url=/assets/cat_wg_bangle_sets.png' },
    { id: 'chains', label: 'Chains', image: '/.netlify/images?url=/assets/cat_wg_chains.png' },
    { id: 'rings', label: 'Rings', image: '/.netlify/images?url=/assets/cat_wg_rings.png' },
    { id: 'earrings', label: 'Earrings', image: '/.netlify/images?url=/assets/cat_wg_earrings.png' },
    { id: 'bracelets', label: 'Bracelets', image: '/.netlify/images?url=/assets/cat_wg_bracelets.png' },
    { id: 'pendants', label: 'Pendants', image: '/.netlify/images?url=/assets/cat_wg_pendants.png' }
];

const SILVER_CATS = [
    { id: 'rings', label: 'Rings', image: '/.netlify/images?url=/assets/cat_sv_rings.png' },
    { id: 'bands', label: 'Bands', image: '/.netlify/images?url=/assets/cat_sv_bands.png' },
    { id: 'pendants', label: 'Pendants', image: '/.netlify/images?url=/assets/cat_sv_pendants.png' },
    { id: 'bracelets', label: 'Bracelets', image: '/.netlify/images?url=/assets/cat_sv_bracelets.png' },
    { id: 'chains', label: 'Chains', image: '/.netlify/images?url=/assets/cat_sv_chains.png' },
    { id: 'women', label: 'Women', image: '/.netlify/images?url=/assets/cat_sv_women.png' }
];

const DIAMOND_CATS = [
    { id: 'rings', label: 'Rings', image: '/.netlify/images?url=/assets/cat_dm_rings.jpg' },
    { id: 'necklaces', label: 'Necklaces', image: '/.netlify/images?url=/assets/cat_dm_necklaces.jpg' },
    { id: 'earrings', label: 'Earrings', image: '/.netlify/images?url=/assets/cat_dm_earrings.jpg' },
    { id: 'bracelets', label: 'Bracelets', image: '/.netlify/images?url=/assets/cat_dm_bracelets.jpg' }
];

// Helper: Calculate Price dynamically
function calculatePrice(item, config) {
    if (item.weight === "Varies" || item.weight === "N/A" || !item.isDynamic) {
        return item.fixedPrice || 0;
    }

    // Default to 31.1035 if missing from JSON (Admin might not save it)
    const gramsPerOunce = config.gramsPerOunce || 31.1035;

    // Special Logic for Coins & Bullions
    if (item.category === 'coins-bullions') {
        let spotPrice = config.spotPrice24kOunce;
        let purityFactor = 1;

        if (item.metal === 'Silver') {
            spotPrice = config.silverPriceOunce;
            // Silver is usually .999 fine (investment grade), so factor is 1. 
            // If it's Sterling (.925), we could handle that, but for bullion it's usually fine.
            purityFactor = 1;
        } else if (item.metal === 'Platinum') {
            spotPrice = config.platinumPriceOunce;
            purityFactor = 1;
        } else {
            // Default to Gold
            const karat = item.karat || 24;
            purityFactor = karat / 24;
        }

        const premium = item.premium || 0;

        // Calculate Base Metal Value (Adjusted)
        let baseValue = 0;
        const weightVal = parseFloat(item.weight);

        // Adjusted Spot Price per Ounce
        const adjustedSpot = spotPrice * purityFactor;

        if (item.unit === 'oz') {
            baseValue = adjustedSpot * weightVal;
        } else {
            // Grams
            baseValue = (adjustedSpot / gramsPerOunce) * weightVal;
        }

        // Final Price = Base Metal Value + Flat Premium
        return Math.ceil(baseValue + premium);
    }

    const purityFactor = item.karat / 24;
    const rawPricePerGram = (config.spotPrice24kOunce / gramsPerOunce) * purityFactor;
    const priceWithMargin = rawPricePerGram * (1 + (item.marginPercent / 100));
    const priceWithLabor = priceWithMargin + item.laborPerGram;
    const finalPrice = priceWithLabor * parseFloat(item.weight);

    return Math.ceil(finalPrice);
}

// Update Cart Count UI and Render Mini Cart
function updateCartCount() {
    // Ensure mini cart HTML exists (Injection)
    injectMiniCart();

    const count = cart.reduce((acc, item) => acc + item.quantity, 0);
    const badge = document.getElementById('cart-count');
    if (badge) badge.innerText = count;

    renderMiniCart();
}

// Inject Mini Cart HTML Structure if missing
function injectMiniCart() {
    if (document.getElementById('mini-cart')) return;

    // Locate the Cart Link
    const cartLink = document.querySelector('a[href="/cart.html"], a[href="cart.html"]');
    if (!cartLink) return;

    // Only inject if not already wrapped properly (check parent)
    if (!cartLink.parentElement.classList.contains('cart-wrapper')) {
        // Create Wrapper
        const wrapper = document.createElement('div');
        wrapper.className = 'cart-wrapper';

        // Move Link into Wrapper
        cartLink.parentNode.insertBefore(wrapper, cartLink);
        wrapper.appendChild(cartLink);

        // Create Dropdown
        const dropdown = document.createElement('div');
        dropdown.id = 'mini-cart';
        dropdown.className = 'mini-cart';
        // HTML Structure inside
        dropdown.innerHTML = `
            <div class="mini-cart-header">
                <span>SHOPPING BAG</span>
                <span id="mini-cart-count">0 ITEMS</span>
            </div>
            <div id="mini-cart-items" class="mini-cart-items">
                <!-- Items injected here -->
            </div>
            <div id="mini-cart-footer" class="mini-cart-footer">
                <div class="mini-cart-total">
                    <span>TOTAL:</span>
                    <span id="mini-cart-total">$0.00</span>
                </div>
                <a href="/cart.html" class="btn btn-primary" style="width: 100%; display: block; text-align: center; padding: 10px;">VIEW CART & CHECKOUT</a>
            </div>
        `;
        wrapper.appendChild(dropdown);
    }
}

// Render Mini Cart Contents
function renderMiniCart() {
    const list = document.getElementById('mini-cart-items');
    const totalEl = document.getElementById('mini-cart-total');
    const countEl = document.getElementById('mini-cart-count');

    if (!list) return;

    if (cart.length === 0) {
        list.innerHTML = '<p class="text-muted text-center py-4">Your bag is empty.</p>';
        if (totalEl) totalEl.innerText = '$0.00';
        if (countEl) countEl.innerText = '0 ITEMS';
        document.getElementById('mini-cart-footer').style.display = 'none';
        return;
    }

    document.getElementById('mini-cart-footer').style.display = 'block';

    let total = 0;
    let totalQty = 0;

    const itemsHTML = cart.map(item => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        totalQty += item.quantity;
        return `
            <div class="mini-cart-item">
                <a href="/product/${item.id}/">
                    <img src="${item.image}" class="mini-cart-img" alt="${item.name}">
                </a>
                <div class="mini-cart-details">
                    <div class="mini-cart-title"><a href="/product/${item.id}/" class="hover-gold">${item.name}</a></div>
                    <div class="text-muted" style="font-size: 0.8rem;">${item.quantity} x $${item.price.toLocaleString()}</div>
                </div>
                <!-- Remove via mini cart? maybe later. Just show summary for now -->
            </div>
        `;
    }).join('');

    list.innerHTML = itemsHTML;
    if (totalEl) totalEl.innerText = '$' + total.toLocaleString();
    if (countEl) countEl.innerText = totalQty + (totalQty === 1 ? ' ITEM' : ' ITEMS');
}

// Inject Mini Cart/Sidebar Drawer HTML Structure if missing
function injectCartDrawer() {
    if (document.getElementById('cart-drawer')) return;

    // Create Drawer CSS Styles
    const styleId = 'cart-drawer-styles';
    if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.innerHTML = `
            /* Drawer Overlay/Backdrop */
            .cart-drawer-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.7);
                backdrop-filter: blur(4px);
                z-index: 99998;
                opacity: 0;
                visibility: hidden;
                transition: opacity 0.4s ease, visibility 0.4s ease;
            }
            .cart-drawer-overlay.open {
                opacity: 1;
                visibility: visible;
            }

            /* Drawer Panel */
            .cart-drawer {
                position: fixed;
                top: 0;
                right: -460px; /* Hidden initially offscreen */
                width: 460px;
                max-width: 100%;
                height: 100%;
                background: #111;
                border-left: 1px solid #222;
                box-shadow: -10px 0 30px rgba(0, 0, 0, 0.9);
                z-index: 99999;
                display: flex;
                flex-direction: column;
                transition: right 0.4s cubic-bezier(0.25, 0.8, 0.25, 1);
                color: white;
                font-family: var(--font-body);
            }
            .cart-drawer.open {
                right: 0;
            }

            /* Header */
            .cart-drawer-header {
                padding: 20px;
                border-bottom: 1px solid #222;
                display: flex;
                justify-content: space-between;
                align-items: center;
                background: #090909;
            }
            .cart-drawer-header h3 {
                margin: 0;
                font-size: 1.1rem;
                font-weight: 500;
                letter-spacing: 2px;
                color: var(--color-gold);
            }
            .cart-drawer-close {
                background: none;
                border: none;
                color: #aaa;
                font-size: 1.5rem;
                cursor: pointer;
                transition: color 0.2s;
            }
            .cart-drawer-close:hover {
                color: white;
            }

            /* Body/Items Container */
            .cart-drawer-body {
                flex: 1;
                overflow-y: auto;
                padding: 20px;
                display: flex;
                flex-direction: column;
                gap: 20px;
            }

            /* Item Card */
            .cart-drawer-item {
                display: flex;
                gap: 15px;
                padding-bottom: 20px;
                border-bottom: 1px solid #222;
                position: relative;
            }
            .cart-drawer-img {
                width: 80px;
                height: 80px;
                object-fit: cover;
                border-radius: 4px;
                border: 1px solid #333;
                background: #000;
            }
            .cart-drawer-details {
                flex: 1;
                display: flex;
                flex-direction: column;
                gap: 5px;
            }
            .cart-drawer-title {
                font-size: 0.95rem;
                font-weight: 500;
                color: white;
                text-decoration: none;
                line-height: 1.4;
            }
            .cart-drawer-title:hover {
                color: var(--color-gold);
            }
            .cart-drawer-meta {
                font-size: 0.8rem;
                color: #888;
            }
            .cart-drawer-price-qty {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-top: 5px;
            }
            .cart-drawer-qty-controls {
                display: flex;
                align-items: center;
                border: 1px solid #333;
                border-radius: 4px;
                overflow: hidden;
                background: #1a1a1a;
            }
            .cart-drawer-qty-btn {
                background: none;
                border: none;
                color: #aaa;
                width: 25px;
                height: 25px;
                cursor: pointer;
                font-size: 0.9rem;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: background 0.2s, color 0.2s;
            }
            .cart-drawer-qty-btn:hover {
                background: #2a2a2a;
                color: white;
            }
            .cart-drawer-qty-val {
                width: 30px;
                text-align: center;
                font-size: 0.85rem;
                color: white;
            }
            .cart-drawer-remove {
                background: none;
                border: none;
                color: #888;
                cursor: pointer;
                font-size: 0.85rem;
                transition: color 0.2s;
                padding: 0;
                width: fit-content;
                margin-top: 5px;
                text-align: left;
            }
            .cart-drawer-remove:hover {
                color: #ff4d4d;
            }

            /* Footer */
            .cart-drawer-footer {
                padding: 20px;
                border-top: 1px solid #222;
                background: #090909;
                display: flex;
                flex-direction: column;
                gap: 15px;
            }
            .cart-drawer-subtotal {
                display: flex;
                justify-content: space-between;
                align-items: center;
                font-size: 1.05rem;
                font-weight: 500;
            }
            .cart-drawer-subtotal-val {
                color: var(--color-gold);
                font-size: 1.15rem;
                font-weight: 600;
            }

            /* Actions */
            .cart-drawer-actions {
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
            .cart-drawer-btn {
                width: 100%;
                padding: 14px;
                border-radius: 4px;
                font-size: 0.9rem;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 1px;
                cursor: pointer;
                transition: all 0.2s;
                text-align: center;
                text-decoration: none;
                display: block;
            }
            .cart-drawer-btn-checkout {
                background: var(--color-gold);
                color: black;
                border: 1px solid var(--color-gold);
            }
            .cart-drawer-btn-checkout:hover {
                background: white;
                border-color: white;
            }
            .cart-drawer-btn-continue {
                background: transparent;
                color: white;
                border: 1px solid #333;
            }
            .cart-drawer-btn-continue:hover {
                border-color: white;
                background: rgba(255, 255, 255, 0.05);
            }
        `;
        document.head.appendChild(style);
    }

    // Create Drawer Element
    const drawer = document.createElement('div');
    drawer.id = 'cart-drawer';
    drawer.className = 'cart-drawer';
    drawer.innerHTML = `
        <div class="cart-drawer-header">
            <h3>SHOPPING BAG</h3>
            <button class="cart-drawer-close" onclick="closeCartDrawer()">&times;</button>
        </div>
        <div id="cart-drawer-body" class="cart-drawer-body">
            <!-- Items injected here -->
        </div>
        <div class="cart-drawer-footer">
            <div class="cart-drawer-subtotal">
                <span>SUBTOTAL:</span>
                <span id="cart-drawer-subtotal-val">$0.00</span>
            </div>
            <div class="cart-drawer-actions">
                <a href="/checkout.html" class="cart-drawer-btn cart-drawer-btn-checkout">PROCEED TO CHECKOUT</a>
                <button class="cart-drawer-btn cart-drawer-btn-continue" onclick="closeCartDrawer()">CONTINUE SHOPPING</button>
            </div>
        </div>
    `;

    // Create Overlay Element
    const overlay = document.createElement('div');
    overlay.id = 'cart-drawer-overlay';
    overlay.className = 'cart-drawer-overlay';
    overlay.onclick = closeCartDrawer;

    // Append to body
    document.body.appendChild(overlay);
    document.body.appendChild(drawer);

    // Redirect header cart link to open drawer on click
    document.querySelectorAll('a[href="/cart.html"], a[href="cart.html"]').forEach(link => {
        link.addEventListener('click', (e) => {
            if (!window.location.pathname.includes('cart.html')) {
                e.preventDefault();
                openCartDrawer();
            }
        });
    });
}

window.openCartDrawer = function() {
    injectCartDrawer();
    renderCartDrawer();
    document.getElementById('cart-drawer').classList.add('open');
    document.getElementById('cart-drawer-overlay').classList.add('open');
    document.body.style.overflow = 'hidden'; // Disable background scrolling
};

window.closeCartDrawer = function() {
    const drawer = document.getElementById('cart-drawer');
    const overlay = document.getElementById('cart-drawer-overlay');
    if (drawer) drawer.classList.remove('open');
    if (overlay) overlay.classList.remove('open');
    document.body.style.overflow = ''; // Re-enable background scrolling
};

function renderCartDrawer() {
    const body = document.getElementById('cart-drawer-body');
    const subtotalVal = document.getElementById('cart-drawer-subtotal-val');
    if (!body) return;

    if (cart.length === 0) {
        body.innerHTML = `
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; text-align: center; gap: 15px; color: #888;">
                <i class="fa-solid fa-shopping-bag" style="font-size: 3rem; color: #333;"></i>
                <p>Your bag is empty.</p>
            </div>
        `;
        if (subtotalVal) subtotalVal.innerText = '$0.00';
        return;
    }

    let subtotal = 0;
    const itemsHTML = cart.map(item => {
        const itemTotal = item.price * item.quantity;
        subtotal += itemTotal;
        
        let metaDetails = item.karat ? `${item.karat}k` : 'Fine Jewelry';
        if (item.metal === 'Silver' || item.color === 'Silver' || item.category === 'silver') metaDetails = 'Silver';
        else if (item.color === 'Diamonds' || item.category === 'diamonds' || item._sourceCategory === 'diamonds') metaDetails = item.karat ? `${item.karat}k Diamond` : 'Diamond';
        if (item.weight && item.weight !== 'Varies' && item.weight !== 'N/A' && Number(item.weight) > 0) {
            metaDetails += ` • ${item.weight}g`;
        }

        return `
            <div class="cart-drawer-item">
                <img src="${item.image}" class="cart-drawer-img" alt="${item.name}">
                <div class="cart-drawer-details">
                    <a href="/product/${item.id}/" class="cart-drawer-title">${item.name}</a>
                    <div class="cart-drawer-meta">${metaDetails}</div>
                    <div class="cart-drawer-price-qty">
                        <div class="cart-drawer-qty-controls">
                            <button class="cart-drawer-qty-btn" onclick="updateDrawerQty('${item.id}', -1)">-</button>
                            <span class="cart-drawer-qty-val">${item.quantity}</span>
                            <button class="cart-drawer-qty-btn" onclick="updateDrawerQty('${item.id}', 1)">+</button>
                        </div>
                        <div style="font-weight: 500; font-size: 0.95rem;">$${itemTotal.toLocaleString()}</div>
                    </div>
                    <button class="cart-drawer-remove" onclick="removeDrawerItem('${item.id}')">Remove</button>
                </div>
            </div>
        `;
    }).join('');

    body.innerHTML = itemsHTML;
    if (subtotalVal) subtotalVal.innerText = '$' + subtotal.toLocaleString();
}

window.updateDrawerQty = function(id, offset) {
    const item = cart.find(i => i.id === id);
    if (!item) return;
    
    item.quantity += offset;
    if (item.quantity <= 0) {
        cart = cart.filter(i => i.id !== id);
    }
    
    localStorage.setItem('alquds_cart', JSON.stringify(cart));
    updateCartCount();
    renderCartDrawer();
    
    // Sync main cart page render if open
    if (typeof renderCart === 'function') renderCart();
};

window.removeDrawerItem = function(id) {
    cart = cart.filter(i => i.id !== id);
    localStorage.setItem('alquds_cart', JSON.stringify(cart));
    updateCartCount();
    renderCartDrawer();
    
    // Sync main cart page render if open
    if (typeof renderCart === 'function') renderCart();
};

// Add to Cart Function
function addToCart(id) {
    const product = products.find(p => p.id == id);
    if (!product) return;

    // Check if out of stock
    if (product.outOfStock) {
        showToast("Sorry, this item is out of stock.");
        return;
    }

    // Check for quantity input (Product Detail Page)
    const qtyInput = document.getElementById(`quantity-${id}`);
    const quantity = qtyInput ? parseInt(qtyInput.value) : 1;

    const existingItem = cart.find(item => item.id === id);
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        // Ensure we save the calculated price if dynamic
        cart.push({
            ...product,
            price: product.price || 0, // Ensure price is saved
            quantity: quantity
        });
    }

    localStorage.setItem('alquds_cart', JSON.stringify(cart));
    console.log("Cart Updated:", cart); // Debug
    updateCartCount();
    
    // Open the Slide-out Cart Drawer sidebar immediately
    openCartDrawer();

    // Meta Pixel AddToCart event (no-ops cleanly if Pixel ID not configured yet)
    if (typeof window.alqudsTrack === 'function') {
        window.alqudsTrack('AddToCart', {
            content_ids: [String(product.id)],
            content_name: product.name,
            content_type: 'product',
            value: (product.price || 0) * quantity,
            currency: 'USD'
        });
    }
}

// Toast Notification Helper
function showToast(message) {
    // Remove existing toast if any
    const existing = document.getElementById('cart-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'cart-toast';
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: rgba(5, 5, 5, 0.95);
        color: var(--color-gold);
        padding: 15px 25px;
        border: 1px solid var(--color-gold);
        border-radius: 4px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.5);
        z-index: 10000;
        font-family: var(--font-heading);
        font-size: 1rem;
        transform: translateY(-20px);
        opacity: 0;
        transition: all 0.3s ease;
        display: flex;
        align-items: center;
        gap: 10px;
    `;

    toast.innerHTML = `<i class="fa-solid fa-check-circle" style="color: #4CAF50;"></i> ${message}`;
    document.body.appendChild(toast);

    // Animate In
    requestAnimationFrame(() => {
        toast.style.transform = 'translateY(0)';
        toast.style.opacity = '1';
    });

    // Animate Out
    setTimeout(() => {
        toast.style.transform = 'translateY(-20px)';
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Pagination State
let currentPage = 1;
let currentFilteredProducts = [];
let activeFrameFilter = null; // 'coin' or 'ounce'
let activeBangleSizeFilter = null; // 'small', 'medium', 'large', or 'xlarge'
let activeRingSizeFilter = null; // '5', '5.5', ..., '11'
let activePendantFilter = null; // 'evil-eye', 'maps', 'islamic'
let currentSortOption = 'featured'; // 'featured', 'price-asc', 'price-desc', 'id-asc', 'name-asc'

// Style injection for animated oval filters on frames page
(function() {
    const styleId = 'frames-filter-styles';
    if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.innerHTML = `
            .frames-filter-container {
                display: flex;
                justify-content: center;
                gap: 20px;
                margin: 20px 0 30px 0;
                width: 100%;
                grid-column: 1 / -1;
            }
            .frames-filter-btn {
                background: rgba(0, 0, 0, 0.4);
                border: 2px solid #8e703f;
                color: #d4af37;
                padding: 12px 30px;
                font-size: 0.95rem;
                font-weight: 500;
                text-transform: uppercase;
                letter-spacing: 1px;
                border-radius: 50px;
                cursor: pointer;
                transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
                position: relative;
                overflow: hidden;
                box-shadow: 0 0 10px rgba(0, 0, 0, 0.5);
                display: inline-flex;
                align-items: center;
                justify-content: center;
            }
            .frames-filter-btn::after {
                content: '';
                position: absolute;
                top: 50%;
                left: 50%;
                width: 150%;
                height: 150%;
                background: rgba(212, 175, 55, 0.1);
                transform: translate(-50%, -50%) scale(0);
                border-radius: 50%;
                transition: transform 0.6s ease;
            }
            .frames-filter-btn:hover {
                transform: translateY(-3px) scale(1.05);
                border-color: #d4af37;
                color: white;
                box-shadow: 0 5px 15px rgba(212, 175, 55, 0.25);
            }
            .frames-filter-btn:hover::after {
                transform: translate(-50%, -50%) scale(1);
            }
            .frames-filter-btn.active {
                background: #d4af37;
                border-color: #d4af37;
                color: black;
                font-weight: bold;
                box-shadow: 0 0 20px rgba(212, 175, 55, 0.5);
                animation: pulse-active 2s infinite alternate;
            }
            @keyframes pulse-active {
                0% {
                    box-shadow: 0 0 15px rgba(212, 175, 55, 0.4);
                }
                100% {
                    box-shadow: 0 0 25px rgba(212, 175, 55, 0.7);
                }
            }

            /* Sleek Luxury Ring Size Filter Bar */
            .ring-size-filter-bar {
                width: 100%;
                grid-column: 1 / -1;
                margin: 12px 0 28px 0;
                padding: 18px 22px;
                border-radius: 14px;
                background: linear-gradient(135deg, rgba(10, 10, 12, 0.92) 0%, rgba(24, 19, 8, 0.85) 55%, rgba(10, 10, 12, 0.92) 100%);
                border: 1px solid rgba(212, 175, 55, 0.38);
                box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55), 0 0 18px rgba(212, 175, 55, 0.08);
            }
            .ring-size-bar-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 10px;
                margin-bottom: 14px;
                padding-bottom: 10px;
                border-bottom: 1px solid rgba(212, 175, 55, 0.16);
            }
            .ring-size-bar-title {
                font-family: var(--font-heading);
                color: var(--color-gold, #d4af37);
                font-size: 0.92rem;
                letter-spacing: 2px;
                text-transform: uppercase;
                display: inline-flex;
                align-items: center;
                gap: 8px;
            }
            .ring-size-guide-mini {
                color: #d4d4d8;
                font-size: 0.82rem;
                text-decoration: none;
                display: inline-flex;
                align-items: center;
                gap: 6px;
                transition: color 0.2s ease;
            }
            .ring-size-guide-mini:hover {
                color: var(--color-gold, #d4af37);
            }
            .ring-size-pills {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: center;
                gap: 8px;
            }
            .ring-size-pill {
                min-width: 46px;
                height: 36px;
                padding: 0 12px;
                border-radius: 999px;
                background: rgba(18, 18, 20, 0.9);
                border: 1px solid rgba(212, 175, 55, 0.35);
                color: #e4e4e7;
                font-family: var(--font-body);
                font-size: 0.85rem;
                font-weight: 500;
                letter-spacing: 0.4px;
                cursor: pointer;
                transition: all 0.22s cubic-bezier(0.25, 0.8, 0.25, 1);
                display: inline-flex;
                align-items: center;
                justify-content: center;
            }
            .ring-size-pill:hover {
                border-color: var(--color-gold, #d4af37);
                color: #ffffff;
                background: rgba(212, 175, 55, 0.14);
                transform: translateY(-2px);
                box-shadow: 0 4px 12px rgba(212, 175, 55, 0.2);
            }
            .ring-size-pill.active {
                background: linear-gradient(135deg, #e5c458 0%, #d4af37 100%);
                border-color: #e5c458;
                color: #080808;
                font-weight: 700;
                box-shadow: 0 0 16px rgba(212, 175, 55, 0.48);
                transform: translateY(-1px);
            }
            .ring-size-pill-all {
                padding: 0 16px;
                text-transform: uppercase;
                font-size: 0.76rem;
                letter-spacing: 1px;
            }
            @media (max-width: 768px) {
                .ring-size-filter-bar {
                    padding: 14px 12px;
                }
                .ring-size-bar-header {
                    justify-content: center;
                    text-align: center;
                }
                .ring-size-pill {
                    min-width: 42px;
                    height: 34px;
                    padding: 0 10px;
                    font-size: 0.8rem;
                }
            }
        `;
        document.head.appendChild(style);
    }
})();

window.toggleFrameFilter = function(type) {
    if (activeFrameFilter === type) {
        activeFrameFilter = null;
    } else {
        activeFrameFilter = type;
    }
    renderCatalog(true);
};

window.togglePendantFilter = function(type) {
    if (activePendantFilter === type) {
        activePendantFilter = null;
    } else {
        activePendantFilter = type;
    }
    renderCatalog(true);
};

window.toggleBangleSizeFilter = function(size) {
    if (activeBangleSizeFilter === size) {
        activeBangleSizeFilter = null;
    } else {
        activeBangleSizeFilter = size;
    }
    renderCatalog(true);
};

window.toggleRingSizeFilter = function(size) {
    if (!size || activeRingSizeFilter === size) {
        activeRingSizeFilter = null;
    } else {
        activeRingSizeFilter = size;
    }
    renderCatalog(true);
};

window.handleSortChange = function(sortValue) {
    currentSortOption = sortValue;
    renderCatalog(true);
};

function createProductCard(product) {
    const isOutOfStock = product.outOfStock === true;
    const cardClass = isOutOfStock ? 'product-card out-of-stock' : 'product-card';
    const overlayHTML = isOutOfStock ?
        `<div class="out-of-stock-overlay"><span class="badge-out-of-stock">Out of Stock</span></div>` : '';

    // Disable button if out of stock
    const btnAction = isOutOfStock ? 'disabled' : `onclick="addToCart('${product.id}')"`;
    // Use Class for Styling
    const btnClass = isOutOfStock ? 'add-to-cart-btn btn-disabled' : 'add-to-cart-btn';
    const iconClass = isOutOfStock ? 'fa-solid fa-ban' : 'fa-solid fa-plus';

    // Image list for slider
    const mainImg = normalizeImageUrl(product.image);
    let images = mainImg ? [mainImg] : [];
    const addArr = Array.isArray(product.additionalImages) ? product.additionalImages : (product.additionalImages ? [product.additionalImages] : []);
    addArr.forEach(img => {
        const src = normalizeImageUrl(img);
        if (src && !images.includes(src)) {
            images.push(src);
        }
    });

    let sliderControlsHTML = '';
    let containerAttrs = '';
    if (images.length > 1) {
        containerAttrs = `data-images="${encodeURIComponent(JSON.stringify(images))}" data-current-index="0"`;
        sliderControlsHTML = `
            <button class="prod-slider-btn prod-slider-prev" onclick="window.flipProductImage(this, 'prev', event)" aria-label="Previous Image">
                <i class="fa-solid fa-chevron-left"></i>
            </button>
            <button class="prod-slider-btn prod-slider-next" onclick="window.flipProductImage(this, 'next', event)" aria-label="Next Image">
                <i class="fa-solid fa-chevron-right"></i>
            </button>
            <div class="prod-slider-dots">
                ${images.map((_, i) => `<span class="prod-slider-dot ${i === 0 ? 'active' : ''}" onclick="window.goToProductImage(this, ${i}, event)"></span>`).join('')}
            </div>
        `;
    }

    return `
        <div class="${cardClass}">
            <div class="product-card-image-container" ${containerAttrs} style="position: relative; overflow: hidden;">
                <a href="/product/${encodeURIComponent(product.id)}/" style="display: block;">
                    ${overlayHTML}
                    <img src="${cardImage(mainImg)}" alt="${product.name}" class="product-image" loading="lazy" onerror="if (this.src.includes('/.netlify/images?url=')) { this.src = decodeURIComponent(this.src.split('?url=')[1].split('&')[0]); }">
                </a>
                ${sliderControlsHTML}
                <button ${btnAction} class="${btnClass}">
                    <i class="${iconClass}"></i>
                </button>
            </div>
            <div class="product-info">
                <div class="product-meta">
                    ${(product.metal === 'Silver' || product.color === 'Silver' || product.category === 'silver') ? 'Silver' : (product.metal === 'Platinum' ? 'Platinum' : ((product.color === 'Diamonds' || product._sourceCategory === 'diamonds' || product.category === 'diamonds') ? (product.karat ? product.karat + 'k Diamond' : 'Diamonds') : (product.karat ? product.karat + 'k Gold' : 'Gold')))} 
                    | ${product.id}
                </div>
                <h3 class="product-title"><a href="/product/${encodeURIComponent(product.id)}/">${product.name}</a></h3>
                <div class="product-price">$${product.price ? product.price.toLocaleString() : 'N/A'}</div>
            </div>
        </div>
    `;
}

// Create Category Card HTML
function createCategoryCard(categoryName, image, parentCat, labelOverride) {
    const display = labelOverride || (categoryName.charAt(0).toUpperCase() + categoryName.slice(1));
    const link = `/product-category/${parentCat}-${categoryName}/`;

    return `
        <div class="category-card-container" onclick="window.location.href='${link}'">
            <img src="${cardImage(image)}" alt="${display}" class="category-card-image" onerror="this.src='/.netlify/images?url=/assets/placeholder.png'">
            <div class="category-card-label">${display}</div>
        </div>
    `;
}

// URL Parser for native WooCommerce URL format
function parseWooUrl() {
    const urlParams = new URLSearchParams(window.location.search);
    let cat = urlParams.get('cat');
    let sub = urlParams.get('sub');
    let search = urlParams.get('search');
    let id = urlParams.get('id');

    const path = window.location.pathname.replace(/\/$/, '').toLowerCase();
    
    if (path === '/yellow-gold-jewelry') cat = 'yellow-gold';
    else if (path === '/white-gold-jewelry') cat = 'white-gold';
    else if (path === '/silver-jewelry') cat = 'silver';
    else if (path === '/diamonds' || path === '/diamond-jewelry') cat = 'diamonds';
    else if (path === '/coins-bullions') cat = 'coins-bullions';
    else if (path.startsWith('/product-category/')) {
        const slug = path.split('/product-category/')[1];
        if (slug.startsWith('yellow-gold-')) {
            cat = 'yellow-gold';
            sub = slug.substring(12);
        } else if (slug.startsWith('white-gold-')) {
            cat = 'white-gold';
            sub = slug.substring(11);
        } else if (slug.startsWith('silver-')) {
            cat = 'silver';
            sub = slug.substring(7);
        } else if (slug.startsWith('diamonds-')) {
            cat = 'diamonds';
            sub = slug.substring(9);
        } else if (slug.startsWith('diamond-')) {
            cat = 'diamonds';
            sub = slug.substring(8);
        } else {
            search = slug;
        }
    } else if (path.startsWith('/product/')) {
        id = path.split('/product/')[1];
    }
    
    return { cat, sub, search, id };
}

function setActiveNavLink() {
    const currentPath = window.location.pathname.toLowerCase();
    const { cat: category } = parseWooUrl();
    const navLinks = document.querySelectorAll('.nav-link');

    const catHrefMap = {
        'yellow-gold': '/yellow-gold-jewelry/',
        'white-gold': '/white-gold-jewelry/',
        'silver': '/silver-jewelry/',
        'diamonds': '/diamond-jewelry/',
        'coins-bullions': '/coins-bullions/'
    };

    navLinks.forEach(link => {
        link.classList.remove('active');
        const href = (link.getAttribute('href') || '').toLowerCase();
        if (category && (href.includes(`cat=${category}`) || href === catHrefMap[category])) {
            link.classList.add('active');
        } else if ((currentPath.endsWith('index.html') || currentPath === '/') && (href === 'index.html' || href === '/')) {
            link.classList.add('active');
        } else if (href && href !== 'index.html' && href !== '/' && currentPath.startsWith(href.replace(/\/$/, ''))) {
            link.classList.add('active');
        }
    });
}

// Main Initialization
async function initApp() {
    setActiveNavLink();
    updateCartCount();
    injectCartDrawer();

    try {
        // 1. Fetch Data
        // 1. Fetch Data
        pricingConfig = await window.loadPricing();

        // Fetch all category files dynamically
        const categoryFiles = [
            'bangles', 'bangle-sets', 'chains', 'earrings', 'rings', 'name-plates', 'white-gold',
            'bands', 'coins', 'kladas', 'necklaces', 'children',
            'anklets', 'bracelets', 'pendants', 'belts', 'chokers', 'frames',
            'diamonds', 'coins-bullions', 'silver', 'long-necklaces', 'hand-chains', 'pins', 'christian-pendants'
        ];

        // One combined file, rebuilt from data/products/*.json on every publish (scripts/build-products.js).
        // Saves 24 requests per page. If it is missing or lacks a category, that category's own file is used.
        const bundle = await fetch('/data/products-all.json')
            .then(res => res.ok ? res.json() : {})
            .catch(() => ({}));

        const productPromises = categoryFiles.map(cat =>
            (bundle[cat] ? Promise.resolve(bundle[cat]) : fetch(`/data/products/${cat}.json`)
                .then(res => {
                    if (!res.ok) return { products_list: [] };
                    return res.json();
                }))
                .then(data => (data.products_list || []).map(item => ({ ...item, _sourceCategory: cat })))
                .catch(e => [])
        );

        const productsResults = await Promise.all(productPromises);
        const rawProducts = productsResults.flat();


        // 2. Calculate Prices and Normalize Images
        products = rawProducts.map(p => {
            const calculatedPrice = calculatePrice(p, pricingConfig);
            const mainImg = normalizeImageUrl(p.image);
            const addArr = Array.isArray(p.additionalImages) ? p.additionalImages : (p.additionalImages ? [p.additionalImages] : []);
            const addImages = addArr
                .map(img => normalizeImageUrl(img))
                .filter(img => img && img !== mainImg);

            return { 
                ...p, 
                image: mainImg,
                additionalImages: addImages,
                price: calculatedPrice 
            };
        });

        // 3. Render Homepage (js/home.js), or 4 random featured items if it isn't loaded
        const featuredGrid = document.getElementById('featured-products-grid');
        if (featuredGrid && typeof window.renderHome === 'function') {
            window.renderHome(products);
        } else if (featuredGrid) {
            const featured = products.filter(p => p.featured);
            // Get 4 random featured items
            const randomFeatured = getRandomItems(featured, 4);
            featuredGrid.innerHTML = randomFeatured.map(createProductCard).join('');
        }

        // 4. Render Catalog
        const catalogGrid = document.getElementById('product-grid');
        if (catalogGrid) {
            const savedStateStr = sessionStorage.getItem('catalogState_' + window.location.pathname);
            let targetPage = 1;
            let targetScrollY = 0;
            if (savedStateStr) {
                const state = JSON.parse(savedStateStr);
                targetPage = state.currentPage || 1;
                targetScrollY = state.scrollY || 0;
                sessionStorage.removeItem('catalogState_' + window.location.pathname);
            }

            renderCatalog(true);

            if (targetPage > 1) {
                for (let i = 2; i <= targetPage; i++) {
                    currentPage = i;
                    renderCatalog(false);
                }
            }

            if (targetScrollY > 0) {
                setTimeout(() => {
                    window.scrollTo({ top: targetScrollY, behavior: 'instant' });
                }, 100);
            }

            // Save state when clicking a product
            if (!window.scrollListenerAttached) {
                document.addEventListener('click', (e) => {
                    const productLink = e.target.closest('a[href^="/product/"]');
                    if (productLink) {
                        sessionStorage.setItem('catalogState_' + window.location.pathname, JSON.stringify({
                            currentPage: currentPage,
                            scrollY: window.scrollY
                        }));
                    }
                });
                window.scrollListenerAttached = true;
            }
        }

        // 5. Render Product Detail
        renderProductDetail();

    } catch (error) {
        console.error("Error loading data:", error);
        // Fallback error UI
        const ids = ['featured-products-grid', 'product-grid', 'product-detail-container'];
        ids.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = '<p class="text-white text-center">Unable to load data. Please refresh.</p>';
        });
    }
}

const ITEMS_PER_PAGE = 12;

// ... (other code)

function renderCatalog(reset = true) {
    const grid = document.getElementById('product-grid');
    const title = document.getElementById('page-title');

    if (!grid) return;

    // Enforce 4 Columns Layout for all views as requested
    // Responsive Grid: 2 columns on mobile, 4 on desktop
    // Responsive Grid: Force 2 columns on mobile for Product Grid (Catalog)
    // This allows the catalog to keep the 2-column layout the user wants
    if (window.innerWidth < 768) {
        grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
    } else {
        grid.style.gridTemplateColumns = 'repeat(4, 1fr)';
    }

    if (reset) {
        currentPage = 1;
        grid.innerHTML = '';
    }

    const sortSelect = document.getElementById('catalog-sort-select');
    if (sortSelect) {
        sortSelect.value = currentSortOption;
    }

    const { cat: catParam, sub: subParam, search: searchParam } = parseWooUrl();

    const sidebar = document.querySelector('aside');
    if (sidebar && catParam === 'silver') {
        const existingKarat = document.getElementById('sidebar-karat-filter');
        if (existingKarat) existingKarat.remove();
    }
    if (sidebar && catParam !== 'silver' && !document.getElementById('sidebar-karat-filter')) {
        const priceContainer = sidebar.querySelector('.price-filter-container');
        if (priceContainer) {
            const karatOptionsHTML = catParam === 'diamonds'
                ? `
                        <label class="karat-filter-label" style="display: flex; align-items: center; gap: 10px; color: #ccc; cursor: pointer; font-size: 0.95rem; font-family: var(--font-body);">
                            <input type="checkbox" value="21" class="karat-filter-checkbox">
                            21K Gold
                        </label>
                        <label class="karat-filter-label" style="display: flex; align-items: center; gap: 10px; color: #ccc; cursor: pointer; font-size: 0.95rem; font-family: var(--font-body);">
                            <input type="checkbox" value="18" class="karat-filter-checkbox">
                            18K Gold
                        </label>
                        <label class="karat-filter-label" style="display: flex; align-items: center; gap: 10px; color: #ccc; cursor: pointer; font-size: 0.95rem; font-family: var(--font-body);">
                            <input type="checkbox" value="14" class="karat-filter-checkbox">
                            14K Gold
                        </label>
                `
                : `
                        <label class="karat-filter-label" style="display: flex; align-items: center; gap: 10px; color: #ccc; cursor: pointer; font-size: 0.95rem; font-family: var(--font-body);">
                            <input type="checkbox" value="22" class="karat-filter-checkbox">
                            22K Gold
                        </label>
                        <label class="karat-filter-label" style="display: flex; align-items: center; gap: 10px; color: #ccc; cursor: pointer; font-size: 0.95rem; font-family: var(--font-body);">
                            <input type="checkbox" value="21" class="karat-filter-checkbox">
                            21K Gold
                        </label>
                        <label class="karat-filter-label" style="display: flex; align-items: center; gap: 10px; color: #ccc; cursor: pointer; font-size: 0.95rem; font-family: var(--font-body);">
                            <input type="checkbox" value="18" class="karat-filter-checkbox">
                            18K Gold
                        </label>
                `;
            priceContainer.insertAdjacentHTML('afterend', `
                <div id="sidebar-karat-filter" style="margin-top: 30px; border-top: 1px solid #333; padding-top: 20px;">
                    <h3 style="color: var(--color-gold); font-size: 1rem; margin-bottom: 20px; font-weight: normal; border-bottom: 1px solid #333; padding-bottom: 10px;">Filter by Karat</h3>
                    <div style="display: flex; flex-direction: column; gap: 12px; padding: 5px 0;">
                        ${karatOptionsHTML}
                    </div>
                </div>
            `);
            
            // Add change listener to checkboxes to trigger re-render on toggle
            document.querySelectorAll('.karat-filter-checkbox').forEach(cb => {
                cb.addEventListener('change', () => {
                    renderCatalog(true); // Re-render the catalog grid
                });
            });
        }
    }

    // Name Plates Modal Logic
    if (reset && (catParam === 'name-plates' || subParam === 'name-plates')) {
        // Show once per session
        if (!sessionStorage.getItem('seenNPModal')) {
            setTimeout(showNamePlatesModal, 500); // Slight delay for effect
            sessionStorage.setItem('seenNPModal', 'true');
        }
    }

    let scopeProducts = products;
    let pageLabel = 'Catalog';
    let materialConfig = null;
    let isMaterialRoot = false;

    if (searchParam) {
        const term = searchParam.trim().toLowerCase();

        // Check for an exact ID or Item No match first (case-insensitive)
        const exactMatches = products.filter(p => 
            (p.id && String(p.id).trim().toLowerCase() === term) || 
            (p.itemNo && String(p.itemNo).trim().toLowerCase() === term)
        );

        if (exactMatches.length > 0) {
            scopeProducts = exactMatches;
        } else {
            // Keyword Mapping for Smarter Search
            const keywordMap = {
                'oz': 'ounce',
                'ounce': 'oz',
                'g': 'gram',
                'gms': 'grams',
                'gram': 'g',
                'k': 'karat',
                'karat': 'k',
                'wht': 'white',
                'yel': 'yellow',
                'chn': 'chain',
                'brac': 'bracelet'
            };

            scopeProducts = products.filter(p => {
                // Tokenize search term
                let searchTerms = term.split(/\s+/).filter(t => t.length > 0);

                // Expand search terms with mapped keywords
                let expandedTerms = [];
                searchTerms.forEach(t => {
                    expandedTerms.push(t);
                    if (keywordMap[t]) expandedTerms.push(keywordMap[t]);
                });

                // searchable string combining all relevant fields
                const productText = [
                    p.name,
                    String(p.id),
                    String(p.itemNo),
                    p.category,
                    p.description,
                    p.color,
                    p.weight, // Added weight to searchable fields
                    p.unit    // Added unit to searchable fields
                ].join(' ').toLowerCase();

                // Check if ANY of the expanded terms for EACH original term is present
                // e.g. if user types "1 oz", we check:
                // "1" is in text AND ("oz" OR "ounce") is in text
                return searchTerms.every(originalTerm => {
                    const variants = [originalTerm];
                    if (keywordMap[originalTerm]) variants.push(keywordMap[originalTerm]);
                    return variants.some(v => productText.includes(v));
                });
            });
        }
        pageLabel = `Search Results: "${searchParam}"`;
        currentFilteredProducts = scopeProducts;
        if (title) title.innerText = pageLabel;
    } else {
        materialConfig = MATERIAL_MAP[catParam];
        if (materialConfig) {
            scopeProducts = products.filter(p => {
                if (catParam === 'diamonds') {
                    return p.color === 'Diamonds' || p.category === 'diamonds' || p._sourceCategory === 'diamonds';
                }
                if (materialConfig.filterField === 'color') {
                    if (p._sourceCategory === 'diamonds' || p.color === 'Diamonds') return false;
                    const prodColor = p.color || 'Yellow Gold';
                    return prodColor === materialConfig.filterValue;
                }
                if (materialConfig.filterField === 'category') return p.category === materialConfig.filterValue;
                return true;
            });
            pageLabel = materialConfig.label;
        } else if (catParam) {
            scopeProducts = products.filter(p => p.category === catParam);
            pageLabel = catParam.charAt(0).toUpperCase() + catParam.slice(1);
        }

        isMaterialRoot = (materialConfig && materialConfig.filterField === 'color' && !subParam);

        if (isMaterialRoot) {
            if (title) title.innerText = pageLabel + ' Collections';
            updatePageSeo({
                title: `${pageLabel} Collections | Alquds Jewelry Bridgeview, IL`,
                description: `Shop authentic ${pageLabel} collections at Alquds Jewelry in Bridgeview, IL with live spot pricing and insured US shipping.`,
                url: `https://alqudsjewelry.com${window.location.pathname}`
            });
            let catHTML = '';

            if (catParam === 'yellow-gold' || catParam === 'white-gold' || catParam === 'silver' || catParam === 'diamonds') {
                // Hide Filter Sidebar for Material Root Pages
                const sidebar = document.querySelector('aside');
                if (sidebar) sidebar.style.display = 'none';

                let catsList = YELLOW_GOLD_CATS;
                if (catParam === 'white-gold') catsList = WHITE_GOLD_CATS;
                if (catParam === 'silver') catsList = SILVER_CATS;
                if (catParam === 'diamonds') catsList = DIAMOND_CATS;

                catHTML = catsList.map(cat => {
                    // Use the predefined category image to ensure consistency
                    return createCategoryCard(cat.id, cat.image, catParam, cat.label);
                }).join('');
                grid.innerHTML = catHTML;
                removeLoadMore();
                return;
            }

            // Show Sidebar for other pages (if hidden previously)
            const sidebar = document.querySelector('aside');
            if (sidebar) sidebar.style.display = 'block';

            const categoriesInScope = [...new Set(scopeProducts.map(p => p.category))];
            if (categoriesInScope.length === 0) {
                grid.innerHTML = '<div class="col-span-4 flex flex-col items-center justify-center py-20 text-center"><h2 style="font-family: \\\'Playfair Display\\\', serif; color: var(--gold); margin-bottom: 15px; font-style: italic; letter-spacing: 2px; font-size: 2.5rem; width: 100%;">Coming Soon</h2><p class="text-muted text-lg" style="max-width: 500px; margin: 0 auto; width: 100%;">We are currently curating a stunning collection for this category. Check back soon for exclusive new arrivals.</p></div>';
                return;
            }

            catHTML = categoriesInScope.map(cat => {
                const sample = scopeProducts.find(p => p.category === cat);
                return createCategoryCard(cat, sample ? sample.image : '/.netlify/images?url=/assets/placeholder.png', catParam);
            }).join('');

            grid.innerHTML = catHTML;
            removeLoadMore();
            return;
        }

        if (subParam) {
            currentFilteredProducts = scopeProducts.filter(p => p.category === subParam);
            let activeCatsList = YELLOW_GOLD_CATS;
            if (catParam === 'white-gold') activeCatsList = WHITE_GOLD_CATS;
            else if (catParam === 'silver') activeCatsList = SILVER_CATS;
            else if (catParam === 'diamonds') activeCatsList = DIAMOND_CATS;

            let catObj = activeCatsList.find(c => c.id === subParam) ||
                         YELLOW_GOLD_CATS.find(c => c.id === subParam) || 
                         WHITE_GOLD_CATS.find(c => c.id === subParam) ||
                         SILVER_CATS.find(c => c.id === subParam) ||
                         DIAMOND_CATS.find(c => c.id === subParam);
            const subLabel = catObj ? catObj.label : (subParam.charAt(0).toUpperCase() + subParam.slice(1));
            pageLabel += ' - ' + subLabel;
        } else {
            currentFilteredProducts = scopeProducts;
        }

        if (title) title.innerText = pageLabel;
    }

    // Dynamic SEO & Search tracking for catalog / subcategory views
    updatePageSeo({
        title: `${pageLabel} | Alquds Jewelry Bridgeview, IL`,
        description: searchParam
            ? `Browse search results for ${searchParam} at Alquds Jewelry in Bridgeview, IL.`
            : `Explore authentic ${pageLabel} with live spot pricing and insured nationwide shipping from Alquds Jewelry in Bridgeview, IL.`,
        url: `https://alqudsjewelry.com${window.location.pathname}`
    });
    if (reset && searchParam && typeof window.alqudsTrack === 'function') {
        window.alqudsTrack('Search', { search_string: searchParam });
    }

    // Inject Ring Sizer, Necklace Sizer or Wrist Sizer link under catalog title (for mobile) and under price filter in the sidebar (for desktop)
    const existingCatalogSizer = document.getElementById('catalog-sizer-link');
    if (existingCatalogSizer) existingCatalogSizer.remove();
    
    const existingSidebarSizer = document.getElementById('sidebar-sizer-link');
    if (existingSidebarSizer) existingSidebarSizer.remove();

    const existingCats = document.getElementById('sidebar-categories-filter');
    if (existingCats) existingCats.remove();
    
    if (title && title.parentNode) {
        title.parentNode.style.flexDirection = 'row'; // Restore default
    }

    const isCatalogRingOrBand = (catParam === 'rings' || catParam === 'bands' || subParam === 'rings' || subParam === 'bands') ||
                                (searchParam && (searchParam.toLowerCase().includes('ring') || searchParam.toLowerCase().includes('band')));
                                
    const isCatalogNecklaceOrChain = (catParam === 'necklaces' || catParam === 'chains' || catParam === 'chokers' || catParam === 'pendants' || subParam === 'necklaces' || subParam === 'chains' || subParam === 'chokers' || subParam === 'pendants') ||
                                     (searchParam && (searchParam.toLowerCase().includes('necklace') || searchParam.toLowerCase().includes('chain') || searchParam.toLowerCase().includes('pendant') || searchParam.toLowerCase().includes('choker')));

    const isCatalogWristwear = (catParam === 'bangles' || catParam === 'bangle-sets' || catParam === 'bracelets' || catParam === 'anklets' || subParam === 'bangles' || subParam === 'bangle-sets' || subParam === 'bracelets' || subParam === 'anklets') ||
                               (searchParam && (searchParam.toLowerCase().includes('bangle') || searchParam.toLowerCase().includes('bracelet') || searchParam.toLowerCase().includes('anklet')));

    if (isCatalogRingOrBand) {
        // 1. Mobile placement (under page title, styled to hide on desktop)
        if (title && title.parentNode) {
            title.parentNode.style.flexDirection = 'column';
            title.insertAdjacentHTML('afterend', `
                <div id="catalog-sizer-link" style="text-align: center; margin-top: 12px; margin-bottom: 12px; display: flex; justify-content: center; width: 100%;">
                    <a href="/ring-sizer/index.html" target="_blank" class="ring-sizer-link-integrated">
                        <i class="fa-solid fa-ruler-horizontal"></i> Ring Sizing Guide
                    </a>
                </div>
            `);
        }
        
        // 2. Desktop placement (under price filter in the sidebar)
        const sidebar = document.querySelector('aside');
        if (sidebar) {
            sidebar.insertAdjacentHTML('beforeend', `
                <div id="sidebar-sizer-link" style="margin-top: 30px; border-top: 1px solid #333; padding-top: 20px; text-align: left; width: 100%;">
                    <a href="/ring-sizer/index.html" target="_blank" class="ring-sizer-link-integrated" style="font-size: 1rem !important;">
                        <i class="fa-solid fa-ruler-horizontal"></i> Ring Sizing Guide
                    </a>
                </div>
            `);
        }
    } else if (isCatalogNecklaceOrChain) {
        // 1. Mobile placement (under page title, styled to hide on desktop)
        if (title && title.parentNode) {
            title.parentNode.style.flexDirection = 'column';
            title.insertAdjacentHTML('afterend', `
                <div id="catalog-sizer-link" style="text-align: center; margin-top: 12px; margin-bottom: 12px; display: flex; justify-content: center; width: 100%;">
                    <a href="/necklace-sizer/index.html" target="_blank" class="necklace-sizer-link-integrated">
                        <i class="fa-solid fa-ruler-horizontal"></i> Necklace Sizing Guide
                    </a>
                </div>
            `);
        }
        
        // 2. Desktop placement (under price filter in the sidebar)
        const sidebar = document.querySelector('aside');
        if (sidebar) {
            sidebar.insertAdjacentHTML('beforeend', `
                <div id="sidebar-sizer-link" style="margin-top: 30px; border-top: 1px solid #333; padding-top: 20px; text-align: left; width: 100%;">
                    <a href="/necklace-sizer/index.html" target="_blank" class="necklace-sizer-link-integrated" style="font-size: 1rem !important;">
                        <i class="fa-solid fa-ruler-horizontal"></i> Necklace Sizing Guide
                    </a>
                </div>
            `);
        }
    } else if (isCatalogWristwear) {
        // 1. Mobile placement (under page title, styled to hide on desktop)
        if (title && title.parentNode) {
            title.parentNode.style.flexDirection = 'column';
            title.insertAdjacentHTML('afterend', `
                <div id="catalog-sizer-link" style="text-align: center; margin-top: 12px; margin-bottom: 12px; display: flex; justify-content: center; width: 100%;">
                    <a href="/wrist-sizer/index.html" target="_blank" class="necklace-sizer-link-integrated">
                        <i class="fa-solid fa-ruler-horizontal"></i> Wrist Sizing Guide
                    </a>
                </div>
            `);
        }
        
        // 2. Desktop placement (under price filter in the sidebar)
        const sidebar = document.querySelector('aside');
        if (sidebar) {
            sidebar.insertAdjacentHTML('beforeend', `
                <div id="sidebar-sizer-link" style="margin-top: 30px; border-top: 1px solid #333; padding-top: 20px; text-align: left; width: 100%;">
                    <a href="/wrist-sizer/index.html" target="_blank" class="necklace-sizer-link-integrated" style="font-size: 1rem !important;">
                        <i class="fa-solid fa-ruler-horizontal"></i> Wrist Sizing Guide
                    </a>
                </div>
            `);
        }
    }

    // Inject Collections Switcher in the sidebar last (so it sits at the bottom)
    if (sidebar && subParam) {
        sidebar.insertAdjacentHTML('beforeend', `
            <div id="sidebar-categories-filter" style="margin-top: 30px; border-top: 1px solid #333; padding-top: 20px; text-align: left; width: 100%;">
                <h3 style="color: white; font-size: 1rem; margin-bottom: 20px; font-weight: normal; border-bottom: 1px solid #333; padding-bottom: 10px;">Collections</h3>
                <ul class="sidebar-category-list" style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px;">
                </ul>
            </div>
        `);
        
        const categoryListContainer = document.querySelector('.sidebar-category-list');
        if (categoryListContainer) {
            const parent = catParam || 'yellow-gold';
            let catsList = YELLOW_GOLD_CATS;
            if (parent === 'white-gold') catsList = WHITE_GOLD_CATS;
            if (parent === 'silver') catsList = SILVER_CATS;
            if (parent === 'diamonds') catsList = DIAMOND_CATS;

            const html = catsList.map(cat => {
                const isActive = (cat.id === subParam) ? 'active' : '';
                return `
                    <li>
                        <a href="/product-category/${parent}-${cat.id}/" class="sidebar-category-link ${isActive}">
                            ${cat.label}
                        </a>
                    </li>
                `;
            }).join('');
            categoryListContainer.innerHTML = html;
        }
    }

    if (materialConfig && materialConfig.filterField === 'color') {
        const categoriesInScope = [...new Set(products.filter(p => p.color === materialConfig.filterValue).map(p => p.category))];
        updateSidebar(categoriesInScope, catParam, subParam);
    }

    // Apply Price Filter
    if (!isMaterialRoot) { // Don't filter category cards
        currentFilteredProducts = currentFilteredProducts.filter(p => {
            const price = p.price || 0;
            return price >= minPriceFilter && price <= maxPriceFilter;
        });
    }

    // Apply Karat Filter
    if (!isMaterialRoot) { // Don't filter category cards
        const activeKarats = Array.from(document.querySelectorAll('.karat-filter-checkbox:checked')).map(cb => parseInt(cb.value));
        if (activeKarats.length > 0) {
            currentFilteredProducts = currentFilteredProducts.filter(p => {
                const k = p.karat ? parseInt(p.karat) : null;
                return k && activeKarats.includes(k);
            });
        }
    }

    // Frames page custom filters
    const isFramesPage = subParam === 'frames';
    let filterContainer = document.getElementById('frames-filter-container');
    if (isFramesPage) {
        if (!filterContainer) {
            filterContainer = document.createElement('div');
            filterContainer.id = 'frames-filter-container';
            filterContainer.className = 'frames-filter-container';
            filterContainer.innerHTML = `
                <button class="frames-filter-btn ${activeFrameFilter === 'coin' ? 'active' : ''}" onclick="toggleFrameFilter('coin')">Coin Frames</button>
                <button class="frames-filter-btn ${activeFrameFilter === 'ounce' ? 'active' : ''}" onclick="toggleFrameFilter('ounce')">Ounce Frames</button>
            `;
            grid.parentNode.insertBefore(filterContainer, grid);
        } else {
            const btns = filterContainer.querySelectorAll('.frames-filter-btn');
            if (btns.length === 2) {
                btns[0].className = `frames-filter-btn ${activeFrameFilter === 'coin' ? 'active' : ''}`;
                btns[1].className = `frames-filter-btn ${activeFrameFilter === 'ounce' ? 'active' : ''}`;
            }
        }
        
        // Filter products based on selected tab
        if (activeFrameFilter === 'ounce') {
            currentFilteredProducts = currentFilteredProducts.filter(p => 
                String(p.name || '').toLowerCase().includes('ounce')
            );
        } else if (activeFrameFilter === 'coin') {
            currentFilteredProducts = currentFilteredProducts.filter(p => 
                !String(p.name || '').toLowerCase().includes('ounce')
            );
        }
    } else {
        if (filterContainer) filterContainer.remove();
    }

    // Bangle Sets page custom filters (by size in the title)
    const isBangleSetsPage = subParam === 'bangle-sets';
    let bangleFilterContainer = document.getElementById('bangle-size-filter-container');
    if (isBangleSetsPage) {
        if (!bangleFilterContainer) {
            bangleFilterContainer = document.createElement('div');
            bangleFilterContainer.id = 'bangle-size-filter-container';
            bangleFilterContainer.className = 'frames-filter-container'; // Reuse the beautiful layout styling
            bangleFilterContainer.innerHTML = `
                <button class="frames-filter-btn ${activeBangleSizeFilter === 'small' ? 'active' : ''}" onclick="toggleBangleSizeFilter('small')">Small</button>
                <button class="frames-filter-btn ${activeBangleSizeFilter === 'medium' ? 'active' : ''}" onclick="toggleBangleSizeFilter('medium')">Medium</button>
                <button class="frames-filter-btn ${activeBangleSizeFilter === 'large' ? 'active' : ''}" onclick="toggleBangleSizeFilter('large')">Large</button>
                <button class="frames-filter-btn ${activeBangleSizeFilter === 'xlarge' ? 'active' : ''}" onclick="toggleBangleSizeFilter('xlarge')">X-Large</button>
            `;
            grid.parentNode.insertBefore(bangleFilterContainer, grid);
        } else {
            const btns = bangleFilterContainer.querySelectorAll('.frames-filter-btn');
            if (btns.length === 4) {
                btns[0].className = `frames-filter-btn ${activeBangleSizeFilter === 'small' ? 'active' : ''}`;
                btns[1].className = `frames-filter-btn ${activeBangleSizeFilter === 'medium' ? 'active' : ''}`;
                btns[2].className = `frames-filter-btn ${activeBangleSizeFilter === 'large' ? 'active' : ''}`;
                btns[3].className = `frames-filter-btn ${activeBangleSizeFilter === 'xlarge' ? 'active' : ''}`;
            }
        }
        
        // Filter products based on selected size (searching in the item title/name)
        if (activeBangleSizeFilter) {
            currentFilteredProducts = currentFilteredProducts.filter(p => {
                const name = String(p.name || '').toLowerCase();
                
                if (activeBangleSizeFilter === 'xlarge') {
                    return name.includes('xlarge') || name.includes('x-large') || name.includes('x large');
                }
                if (activeBangleSizeFilter === 'large') {
                    const isXLarge = name.includes('xlarge') || name.includes('x-large') || name.includes('x large');
                    return name.includes('large') && !isXLarge;
                }
                if (activeBangleSizeFilter === 'medium') {
                    return name.includes('medium');
                }
                if (activeBangleSizeFilter === 'small') {
                    return name.includes('small');
                }
                return true;
            });
        }
    } else {
        if (bangleFilterContainer) bangleFilterContainer.remove();
    }

    // Pendants page custom filters
    const isPendantsPage = (subParam === 'pendants' || catParam === 'pendants');
    let pendantFilterContainer = document.getElementById('pendant-filter-container');
    if (isPendantsPage) {
        if (!pendantFilterContainer) {
            pendantFilterContainer = document.createElement('div');
            pendantFilterContainer.id = 'pendant-filter-container';
            pendantFilterContainer.className = 'frames-filter-container';
            pendantFilterContainer.innerHTML = `
                <button class="frames-filter-btn ${activePendantFilter === 'evil-eye' ? 'active' : ''}" onclick="togglePendantFilter('evil-eye')">Evil Eye</button>
                <button class="frames-filter-btn ${activePendantFilter === 'maps' ? 'active' : ''}" onclick="togglePendantFilter('maps')">Maps</button>
                <button class="frames-filter-btn ${activePendantFilter === 'islamic' ? 'active' : ''}" onclick="togglePendantFilter('islamic')">Islamic</button>
            `;
            grid.parentNode.insertBefore(pendantFilterContainer, grid);
        } else {
            const btns = pendantFilterContainer.querySelectorAll('.frames-filter-btn');
            if (btns.length === 3) {
                btns[0].className = `frames-filter-btn ${activePendantFilter === 'evil-eye' ? 'active' : ''}`;
                btns[1].className = `frames-filter-btn ${activePendantFilter === 'maps' ? 'active' : ''}`;
                btns[2].className = `frames-filter-btn ${activePendantFilter === 'islamic' ? 'active' : ''}`;
            }
        }
        
        if (activePendantFilter) {
            currentFilteredProducts = currentFilteredProducts.filter(p => {
                const name = String(p.name || '').toLowerCase();
                if (activePendantFilter === 'evil-eye') {
                    return name.includes('evil eye') || name.includes('evileye');
                }
                if (activePendantFilter === 'maps') {
                    const countries = ['palestine', 'lebanon', 'syria', 'iraq', 'yemen', 'jordan', 'egypt', 'morocco', 'algeria', 'tunisia', 'libya', 'sudan', 'somalia', 'djibouti', 'mauritania', 'oman', 'saudi', 'kuwait', 'qatar', 'bahrain', 'emirates', 'uae', 'map'];
                    return countries.some(country => name.includes(country));
                }
                if (activePendantFilter === 'islamic') {
                    return name.includes('islamic') || name.includes('allah') || name.includes('ayat') || name.includes('quran') || name.includes('mosque') || name.includes('mashallah') || name.includes('bismillah');
                }
                return true;
            });
        }
    } else {
        if (pendantFilterContainer) pendantFilterContainer.remove();
    }

    // Rings & Bands page sleek Ring Size filter bar (Sizes 5 - 11 with half sizes)
    const isRingsPage = (subParam === 'rings' || catParam === 'rings' || subParam === 'bands' || catParam === 'bands');
    let ringSizeFilterContainer = document.getElementById('ring-size-filter-container');
    if (isRingsPage) {
        const ringSizes = ['5', '5.5', '6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11'];
        if (!ringSizeFilterContainer) {
            ringSizeFilterContainer = document.createElement('div');
            ringSizeFilterContainer.id = 'ring-size-filter-container';
            ringSizeFilterContainer.className = 'ring-size-filter-bar';
            grid.parentNode.insertBefore(ringSizeFilterContainer, grid);
        }

        const sizeButtonsHTML = ringSizes.map(sz => {
            const isActive = activeRingSizeFilter === sz ? 'active' : '';
            return `<button type="button" class="ring-size-pill ${isActive}" onclick="toggleRingSizeFilter('${sz}')">${sz}</button>`;
        }).join('');

        ringSizeFilterContainer.innerHTML = `
            <div class="ring-size-bar-header">
                <span class="ring-size-bar-title">
                    <i class="fa-regular fa-gem"></i> Filter by Ring Size
                </span>
                <a href="/ring-sizer/index.html" target="_blank" class="ring-size-guide-mini">
                    <i class="fa-solid fa-ruler-horizontal"></i> Find Your Size &rarr;
                </a>
            </div>
            <div class="ring-size-pills" role="group" aria-label="Filter rings by US size">
                <button type="button" class="ring-size-pill ring-size-pill-all ${!activeRingSizeFilter ? 'active' : ''}" onclick="toggleRingSizeFilter(null)">All</button>
                ${sizeButtonsHTML}
            </div>
        `;

        if (activeRingSizeFilter) {
            const targetSize = parseFloat(activeRingSizeFilter);
            currentFilteredProducts = currentFilteredProducts.filter(p => {
                const nameText = String(p.name || '');
                const descText = String(p.description || '');
                const nameMatch = nameText.match(/(?:size|sz)\s*[:\-]?\s*(\d+(?:\.\d+)?)/i);
                if (nameMatch) {
                    return parseFloat(nameMatch[1]) === targetSize;
                }
                const descMatch = descText.match(/(?:us\s*ring\s*size|ring\s*size|size|sz)\s*[:\-]?\s*(\d+(?:\.\d+)?)/i);
                if (descMatch) {
                    return parseFloat(descMatch[1]) === targetSize;
                }
                return false;
            });
        }
    } else {
        if (ringSizeFilterContainer) ringSizeFilterContainer.remove();
        activeRingSizeFilter = null;
    }

    // Apply Sorting Options
    if (currentSortOption && currentSortOption !== 'featured') {
        currentFilteredProducts.sort((a, b) => {
            if (currentSortOption === 'price-asc') {
                return (a.price || 0) - (b.price || 0);
            }
            if (currentSortOption === 'price-desc') {
                return (b.price || 0) - (a.price || 0);
            }
            if (currentSortOption === 'id-asc') {
                return String(a.id || '').localeCompare(String(b.id || ''), undefined, { numeric: true, sensitivity: 'base' });
            }
            if (currentSortOption === 'name-asc') {
                return String(a.name || '').localeCompare(String(b.name || ''));
            }
            return 0;
        });
    }

    const start = 0;
    const end = currentPage * ITEMS_PER_PAGE;
    const itemsToShow = currentFilteredProducts.slice(start, end);

    if (itemsToShow.length === 0) {
        if (isRingsPage && activeRingSizeFilter) {
            grid.innerHTML = `<div class="col-span-4 flex flex-col items-center justify-center py-20 text-center" style="grid-column: 1 / -1;">
                <h2 style="font-family: 'Playfair Display', serif; color: var(--color-gold, #d4af37); margin-bottom: 12px; font-size: 2rem; width: 100%;">No Size ${activeRingSizeFilter} Rings Currently Listed</h2>
                <p class="text-muted text-lg" style="max-width: 520px; margin: 0 auto 22px; width: 100%;">Most of our rings can be custom-sized in our Bridgeview showroom — call <a href="tel:+17082339508" style="color: var(--color-gold, #d4af37); font-weight: 600;">(708) 233-9508</a> or view all available sizes below.</p>
                <button type="button" class="btn btn-primary" onclick="toggleRingSizeFilter(null)" style="padding: 10px 26px;">Show All Ring Sizes</button>
            </div>`;
        } else {
            grid.innerHTML = '<div class="col-span-4 flex flex-col items-center justify-center py-20 text-center"><h2 style="font-family: \\\'Playfair Display\\\', serif; color: var(--gold); margin-bottom: 15px; font-style: italic; letter-spacing: 2px; font-size: 2.5rem; width: 100%;">Coming Soon</h2><p class="text-muted text-lg" style="max-width: 500px; margin: 0 auto; width: 100%;">We are currently curating a stunning collection for this category. Check back soon for exclusive new arrivals.</p></div>';
        }
        removeLoadMore();
        return;
    }

    if (reset) {
        grid.innerHTML = itemsToShow.map(createProductCard).join('');
    } else {
        const newStart = (currentPage - 1) * ITEMS_PER_PAGE;
        const newItems = currentFilteredProducts.slice(newStart, end);
        grid.insertAdjacentHTML('beforeend', newItems.map(createProductCard).join(''));
    }

    if (end < currentFilteredProducts.length) {
        if (!document.getElementById('load-more-btn')) createLoadMoreButton();
    } else {
        removeLoadMore();
    }
}

function updateSidebar(categories, parentCat, activeSub) {
    const list = document.querySelector('.category-list');
    if (!list) return;

    // Use the predefined categories to ensure specific order and labels
    // This restores the full list similar to the hardcoded version the user prefers
    let catsList = YELLOW_GOLD_CATS;
    if (parentCat === 'white-gold') catsList = WHITE_GOLD_CATS;
    if (parentCat === 'silver') catsList = SILVER_CATS;
    if (parentCat === 'diamonds') catsList = DIAMOND_CATS;

    const html = catsList.map(cat => {
        const isActive = (cat.id === activeSub) ? 'text-gold' : 'text-muted';
        return `
            <li>
                <a href="/product-category/${parentCat}-${cat.id}/" class="${isActive} hover:text-white transition-colors">
                    ${cat.label}
                </a>
            </li>
        `;
    }).join('');

    list.innerHTML = html;
}

function createLoadMoreButton() {
    if (document.getElementById('load-more-btn')) return;
    const grid = document.getElementById('product-grid');
    const btnContainer = document.createElement('div');
    btnContainer.id = 'load-more-container';
    btnContainer.className = 'col-span-4 text-center mt-4';
    btnContainer.style.width = '100%';
    btnContainer.style.gridColumn = '1 / -1';
    btnContainer.innerHTML = `<button id="load-more-btn" class="btn btn-primary" style="padding: 10px 30px;">Load More</button>`;
    grid.parentNode.appendChild(btnContainer);
    document.getElementById('load-more-btn').addEventListener('click', () => { currentPage++; renderCatalog(false); });
}

function removeLoadMore() {
    const container = document.getElementById('load-more-container');
    if (container) container.remove();
}

function renderProductDetail() {
    const container = document.getElementById('product-detail-container');
    if (!container) return;

    const { id } = parseWooUrl();

    if (!id) { container.innerHTML = '<h2 class="text-white">Product not found (No ID provided).</h2>'; return; }

    // Normalize ID for comparison
    const searchId = id.trim();

    // Find product - Robust comparison (Case Insensitive)
    let product = products.find(p => String(p.id).trim().toLowerCase() === searchId);

    // Fallback: Try finding by Item No if ID lookup fails
    if (!product) {
        product = products.find(p => String(p.itemNo).trim().toLowerCase() === searchId);
    }

    // WooCommerce Slug Fallback (e.g. "21k-gold-bangle-9171" -> tries to match 9171 or exact name)
    if (!product && searchId.includes('-')) {
        // Match by Item No at the end of the slug
        product = products.find(p => p.itemNo && searchId.endsWith(`-${String(p.itemNo).trim().toLowerCase()}`));
        
        // Deep Fallback: Match by slugified name
        if (!product) {
            product = products.find(p => {
                if (!p.name) return false;
                const nameSlug = String(p.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                return searchId === nameSlug || searchId.startsWith(nameSlug);
            });
        }
    }

    if (!product) {
        console.error(`Product not found. Searched for ID: "${searchId}" in ${products.length} products.`);
        container.innerHTML = `<h2 class="text-white">Product not found. (ID: ${searchId})</h2><p class="text-muted">Please check if the product exists in the database.</p>`;
        return;
    }

    document.title = `${product.name} | Alquds Jewelry`;
    const breadCat = document.getElementById('breadcrumb-category');
    const breadProd = document.getElementById('breadcrumb-product');
    if (breadCat) {
        const isDiamondProd = product.color === 'Diamonds' || product._sourceCategory === 'diamonds' || product.category === 'diamonds';
        let catObj = (isDiamondProd ? DIAMOND_CATS.find(c => c.id === product.category) : null) ||
                     YELLOW_GOLD_CATS.find(c => c.id === product.category) || 
                     WHITE_GOLD_CATS.find(c => c.id === product.category) ||
                     SILVER_CATS.find(c => c.id === product.category) ||
                     DIAMOND_CATS.find(c => c.id === product.category);
        breadCat.innerText = catObj ? catObj.label : (product.category.charAt(0).toUpperCase() + product.category.slice(1));
    }
    if (breadProd) breadProd.innerText = product.name;

    const isRingOrBand = product.category === 'rings' || 
                         product.category === 'bands' || 
                         String(product.category || '').toLowerCase().includes('ring') ||
                         String(product.category || '').toLowerCase().includes('band') ||
                         String(product.name || '').toLowerCase().includes('ring') ||
                         String(product.name || '').toLowerCase().includes('band');

    const isNecklaceOrChain = product.category === 'necklaces' || 
                              product.category === 'chains' || 
                              product.category === 'chokers' || 
                              product.category === 'pendants' ||
                              product.category === 'kladas' ||
                              product.category === 'name-plates' ||
                              String(product.category || '').toLowerCase().includes('necklace') ||
                              String(product.category || '').toLowerCase().includes('chain') ||
                              String(product.category || '').toLowerCase().includes('pendant') ||
                              String(product.category || '').toLowerCase().includes('choker') ||
                              String(product.name || '').toLowerCase().includes('necklace') ||
                              String(product.name || '').toLowerCase().includes('chain') ||
                              String(product.name || '').toLowerCase().includes('pendant') ||
                              String(product.name || '').toLowerCase().includes('choker');

    const isWristwear = product.category === 'bangles' || 
                        product.category === 'bangle-sets' || 
                        product.category === 'bracelets' || 
                        product.category === 'anklets' ||
                        String(product.category || '').toLowerCase().includes('bangle') ||
                        String(product.category || '').toLowerCase().includes('bracelet') ||
                        String(product.category || '').toLowerCase().includes('anklet') ||
                        String(product.name || '').toLowerCase().includes('bangle') ||
                        String(product.name || '').toLowerCase().includes('bracelet') ||
                        String(product.name || '').toLowerCase().includes('anklet');

    let sizerLinkHTML = '';
    if (isRingOrBand) {
        sizerLinkHTML = `
            <div style="margin-top: -10px; margin-bottom: 25px; text-align: right; display: flex; justify-content: flex-end; width: 100%;">
                <a href="/ring-sizer/index.html" target="_blank" class="ring-sizer-link-integrated">
                    <i class="fa-solid fa-ruler-horizontal"></i> Ring Sizing Guide
                </a>
            </div>
        `;
    } else if (isNecklaceOrChain) {
        sizerLinkHTML = `
            <div style="margin-top: -10px; margin-bottom: 25px; text-align: right; display: flex; justify-content: flex-end; width: 100%;">
                <a href="/necklace-sizer/index.html" target="_blank" class="necklace-sizer-link-integrated">
                    <i class="fa-solid fa-ruler-horizontal"></i> Necklace Sizing Guide
                </a>
            </div>
        `;
    } else if (isWristwear) {
        sizerLinkHTML = `
            <div style="margin-top: -10px; margin-bottom: 25px; text-align: right; display: flex; justify-content: flex-end; width: 100%;">
                <a href="/wrist-sizer/index.html" target="_blank" class="necklace-sizer-link-integrated">
                    <i class="fa-solid fa-ruler-horizontal"></i> Wrist Sizing Guide
                </a>
            </div>
        `;
    }

    const isOutOfStock = product.outOfStock === true;
    const btnHTML = isOutOfStock
        ? `<button disabled class="btn btn-primary btn-disabled" style="width: 100%; padding: 18px; font-size: 1rem; margin-bottom: 20px;"><i class="fa-solid fa-ban" style="margin-right: 8px;"></i> OUT OF STOCK</button>`
        : `<button onclick="addToCart('${product.id}')" class="btn btn-primary" style="width: 100%; padding: 18px; font-size: 1rem; margin-bottom: 20px;"><i class="fa-solid fa-shopping-bag" style="margin-right: 8px;"></i> ADD TO CART</button>`;

    // Image Gallery Logic
    const mainImg = normalizeImageUrl(product.image);
    const allImages = mainImg ? [mainImg] : [];
    const addArr = Array.isArray(product.additionalImages) ? product.additionalImages : (product.additionalImages ? [product.additionalImages] : []);
    addArr.forEach(img => {
        const src = normalizeImageUrl(img);
        if (src && !allImages.includes(src)) {
            allImages.push(src);
        }
    });

    // Store state for navigation
    window.currentProductImages = allImages;
    window.currentImageIndex = 0;

    // Navigation Function
    window.changeImage = function (offset) {
        window.currentImageIndex += offset;
        if (window.currentImageIndex >= window.currentProductImages.length) window.currentImageIndex = 0;
        if (window.currentImageIndex < 0) window.currentImageIndex = window.currentProductImages.length - 1;

        const img = document.getElementById('main-product-img');
        if (img) {
            img.src = window.currentProductImages[window.currentImageIndex];
        }
    };

    let thumbnailsHTML = '';
    let arrowsHTML = '';

    if (allImages.length > 1) {
        // Arrows
        arrowsHTML = `
            <button onclick="changeImage(-1)" style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); background: rgba(0,0,0,0.6); border: 1px solid var(--color-gold); color: var(--color-gold); font-size: 1.2rem; cursor: pointer; width: 40px; height: 40px; border-radius: 50%; z-index: 10; display: flex; align-items: center; justify-content: center; transition: all 0.2s;" onmouseover="this.style.background='var(--color-gold)'; this.style.color='black'" onmouseout="this.style.background='rgba(0,0,0,0.6)'; this.style.color='var(--color-gold)'">
                <i class="fa-solid fa-chevron-left"></i>
            </button>
            <button onclick="changeImage(1)" style="position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: rgba(0,0,0,0.6); border: 1px solid var(--color-gold); color: var(--color-gold); font-size: 1.2rem; cursor: pointer; width: 40px; height: 40px; border-radius: 50%; z-index: 10; display: flex; align-items: center; justify-content: center; transition: all 0.2s;" onmouseover="this.style.background='var(--color-gold)'; this.style.color='black'" onmouseout="this.style.background='rgba(0,0,0,0.6)'; this.style.color='var(--color-gold)'">
                <i class="fa-solid fa-chevron-right"></i>
            </button>
        `;

        // Thumbnails
        thumbnailsHTML = `<div style="display: flex; gap: 10px; margin-top: 15px; overflow-x: auto; padding-bottom: 5px;">
            ${allImages.map((img, index) => `
                <img src="${img}" 
                     onclick="window.currentImageIndex = ${index}; document.getElementById('main-product-img').src = '${img}'" 
                     style="width: 80px; height: 80px; object-fit: cover; border: 1px solid #444; cursor: pointer; border-radius: 4px; transition: border-color 0.2s;"
                     onmouseover="this.style.borderColor='var(--color-gold)'"
                     onmouseout="this.style.borderColor='#444'"
                     onerror="if (this.src.includes('/.netlify/images?url=')) { this.src = decodeURIComponent(this.src.split('?url=')[1]); }"
                >
            `).join('')}
        </div>`;
    }

    // Back to Category Link
    let backUrl = '/';
    let catSlug = String(product.category || '').toLowerCase();

    // Determine the most appropriate parent link
    const isDiamondProduct = product.color === 'Diamonds' || product._sourceCategory === 'diamonds' || catSlug === 'diamonds';
    if (product.category === 'coins-bullions') {
        backUrl = '/coins-bullions/';
    } else if (isDiamondProduct) {
        backUrl = (catSlug && catSlug !== 'diamonds') ? `/product-category/diamonds-${catSlug}/` : '/diamond-jewelry/';
    } else if (product.metal === 'Silver' || product.color === 'Silver' || product.category === 'silver') {
        backUrl = `/product-category/silver-${catSlug}/`;
    } else if (product.color === 'White Gold') {
        backUrl = `/product-category/white-gold-${catSlug}/`;
    } else {
        // Default to Yellow Gold
        backUrl = `/product-category/yellow-gold-${catSlug}/`;
    }

    let catObj = (isDiamondProduct ? DIAMOND_CATS.find(c => c.id === catSlug) : null) ||
                 YELLOW_GOLD_CATS.find(c => c.id === catSlug) || 
                 WHITE_GOLD_CATS.find(c => c.id === catSlug) ||
                 SILVER_CATS.find(c => c.id === catSlug) ||
                 DIAMOND_CATS.find(c => c.id === catSlug);
    const catName = catObj ? catObj.label : catSlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

    container.innerHTML = `
        <div style="width: 100%; max-width: 900px; margin-bottom: 20px;">
             <a href="${backUrl}" class="text-white hover-gold" style="display: inline-flex; align-items: center; gap: 8px; font-size: 0.9rem; text-decoration: none;">
                <i class="fa-solid fa-arrow-left"></i> Back to ${catName}
            </a>
        </div>
        <div class="pd-image-col">
            <div style="position: relative;">
                ${isOutOfStock ? `<div class="out-of-stock-overlay" style="border-radius: 4px;"><span class="badge-out-of-stock" style="font-size: 1.2rem; padding: 10px 20px;">Out of Stock</span></div>` : ''}
                ${arrowsHTML}
                <img id="main-product-img" src="${product.image}" alt="${product.name}" class="pd-main-image" onclick="openLightbox(this.src)">
            </div>
            ${thumbnailsHTML}
        </div>
        <div class="pd-info-col">
            <h1 class="pd-title">${product.name}</h1>
            <div class="pd-price">$${product.price ? product.price.toLocaleString() : 'N/A'}</div>
            <div style="background: #1a1a1a; padding: 20px; border: 1px solid #333; margin-bottom: 25px;">
                <table style="width: 100%; border-collapse: collapse;">
                    ${product.category === 'coins-bullions' ?
            (() => {
                // Determine Purity Display
                let purityDisplay = `${product.karat}k`;
                if (product.metal === 'Silver') purityDisplay = 'Silver (.999)';
                else if (product.metal === 'Platinum') purityDisplay = 'Platinum (.9995)';

                return `
                    <tr style="border-bottom: 1px solid #333;"><td style="padding: 12px 0; color: var(--color-text-muted); font-size: 0.9rem;">Purity:</td><td style="padding: 12px 0; color: white; text-align: right; font-weight: 500;">${purityDisplay}</td></tr>
                    <tr style="border-bottom: 1px solid #333;"><td style="padding: 12px 0; color: var(--color-text-muted); font-size: 0.9rem;">Weight:</td><td style="padding: 12px 0; color: white; text-align: right; font-weight: 500;">${product.weight} ${product.unit}</td></tr>
                    <tr><td style="padding: 12px 0; color: var(--color-text-muted); font-size: 0.9rem;">Item No.:</td><td style="padding: 12px 0; color: var(--color-gold); text-align: right; font-weight: 500;">${product.itemNo || product.id || 'N/A'}</td></tr>
                `;
            })()
            : (product.color === 'Silver' || product.category === 'silver') ?
            (() => {
                // Silver: show Purity + Thickness (mm) instead of Karats / Weight
                const purityDisplay = product.purity || '0.925 Sterling Silver';
                let thicknessDisplay = 'N/A';
                if (product.thickness !== undefined && product.thickness !== null && String(product.thickness).trim() !== '') {
                    const t = String(product.thickness).trim();
                    thicknessDisplay = /mm$/i.test(t) ? t : `${t} mm`;
                } else {
                    const m = String(product.name || '').match(/(\d+(?:\.\d+)?)\s*mm/i);
                    if (m) thicknessDisplay = `${m[1]} mm`;
                }
                return `
                    <tr style="border-bottom: 1px solid #333;"><td style="padding: 12px 0; color: var(--color-text-muted); font-size: 0.9rem;">Purity:</td><td style="padding: 12px 0; color: white; text-align: right; font-weight: 500;">${purityDisplay}</td></tr>
                    <tr style="border-bottom: 1px solid #333;"><td style="padding: 12px 0; color: var(--color-text-muted); font-size: 0.9rem;">Thickness:</td><td style="padding: 12px 0; color: white; text-align: right; font-weight: 500;">${thicknessDisplay}</td></tr>
                    <tr><td style="padding: 12px 0; color: var(--color-text-muted); font-size: 0.9rem;">Item No.:</td><td style="padding: 12px 0; color: var(--color-gold); text-align: right; font-weight: 500;">${product.itemNo || product.id || 'N/A'}</td></tr>
                `;
            })()
            : isDiamondProduct ?
            (() => {
                let rows = '';
                if (product.karat) {
                    rows += `<tr style="border-bottom: 1px solid #333;"><td style="padding: 12px 0; color: var(--color-text-muted); font-size: 0.9rem;">Purity:</td><td style="padding: 12px 0; color: white; text-align: right; font-weight: 500;">${product.karat} Karats</td></tr>`;
                }
                if (product.caratWeight && String(product.caratWeight).trim() !== '') {
                    rows += `<tr style="border-bottom: 1px solid #333;"><td style="padding: 12px 0; color: var(--color-text-muted); font-size: 0.9rem;">Carat Weight:</td><td style="padding: 12px 0; color: white; text-align: right; font-weight: 500;">${product.caratWeight}</td></tr>`;
                }
                if (product.weight && String(product.weight).trim() !== '' && product.weight !== 'N/A') {
                    rows += `<tr style="border-bottom: 1px solid #333;"><td style="padding: 12px 0; color: var(--color-text-muted); font-size: 0.9rem;">Weight:</td><td style="padding: 12px 0; color: white; text-align: right; font-weight: 500;">${product.weight} ${product.weight === 'Varies' ? '' : 'Gms'}</td></tr>`;
                }
                rows += `<tr><td style="padding: 12px 0; color: var(--color-text-muted); font-size: 0.9rem;">Item No.:</td><td style="padding: 12px 0; color: var(--color-gold); text-align: right; font-weight: 500;">${product.itemNo || product.id || 'N/A'}</td></tr>`;
                return rows;
            })()
            :
            `<tr style="border-bottom: 1px solid #333;"><td style="padding: 12px 0; color: var(--color-text-muted); font-size: 0.9rem;">Purity:</td><td style="padding: 12px 0; color: white; text-align: right; font-weight: 500;">${product.karat} Karats</td></tr>
                         <tr style="border-bottom: 1px solid #333;"><td style="padding: 12px 0; color: var(--color-text-muted); font-size: 0.9rem;">Weight:</td><td style="padding: 12px 0; color: white; text-align: right; font-weight: 500;">${product.weight} ${product.weight === 'Varies' ? '' : 'Gms'}</td></tr>
                         <tr><td style="padding: 12px 0; color: var(--color-text-muted); font-size: 0.9rem;">Item No.:</td><td style="padding: 12px 0; color: var(--color-gold); text-align: right; font-weight: 500;">${product.itemNo || product.id || 'N/A'}</td></tr>`
        }
                </table>
            </div>
            ${sizerLinkHTML}
            <div class="flex items-center gap-4" style="margin-bottom: 25px;">
                <label class="text-muted" style="font-size: 0.9rem;">Quantity:</label>
                <input type="number" value="1" min="1" id="quantity-${product.id}" ${isOutOfStock ? 'disabled' : ''} style="width: 80px; padding: 10px; background: #222; border: 1px solid #333; color: white; text-align: center; ${isOutOfStock ? 'opacity: 0.5; cursor: not-allowed;' : ''}">
            </div>
            ${btnHTML}
            <div style="margin-top: 40px;">
                <h3 class="text-gold" style="border-bottom: 1px solid #333; padding-bottom: 10px; margin-bottom: 20px;">Description</h3>
                <p class="text-muted" style="line-height: 1.8;">
                    ${(() => {
                        let desc = product.description || '';
                        const isFrame = product.category === 'frames' || String(product.name || '').toLowerCase().includes('frame');
                        if (isFrame) {
                            if (!desc) {
                                return `This premium gold bezel frame is specifically crafted to encase and secure a standard 1 oz PAMP Suisse minted gold bar, transforming your investment bullion into a stunning piece of fine jewelry.<br><br><strong>Compatible Bar Dimensions:</strong> 41.0 mm (Length) x 24.0 mm (Width) x 1.7 mm (Thickness).`;
                            } else if (!desc.includes('41mm') && !desc.includes('41 mm') && !desc.includes('41.0')) {
                                return desc + `<br><br><strong>Fits Standard 1 oz PAMP Suisse Bar:</strong> 41.0 mm (Length) x 24.0 mm (Width) x 1.7 mm (Thickness).`;
                            }
                        }
                        return desc || 'No description available.';
                    })()}
                </p>
            </div>
        </div>
    `;

    // Inject JSON-LD Structured Data for Google Shopping & AI SEO
    const scriptId = 'product-json-ld';
    let oldScript = document.getElementById(scriptId);
    if (oldScript) oldScript.remove();
    
    const isDynamic = product.isDynamic !== false;
    
    const rawCleanPath = product.image ? String(product.image).replace('/.netlify/images?url=', '') : '/assets/og-preview.png';
    const cleanImgUrl = rawCleanPath.startsWith('http')
        ? rawCleanPath
        : 'https://alqudsjewelry.com' + (rawCleanPath.startsWith('/') ? rawCleanPath : '/' + rawCleanPath);
    const schemaPrice = (product.price && product.price > 0) ? product.price : (pricingConfig ? calculatePrice(product, pricingConfig) : 0);
    const canonicalProductUrl = `https://alqudsjewelry.com/product/${encodeURIComponent(product.id)}/`;
    const seoDesc = product.description
        ? `${product.name} (Item ${product.id}) — ${product.description}`
        : `Shop ${product.name} (Item ${product.id}) at Alquds Jewelry in Bridgeview, IL. Authentic fine jewelry with live pricing and insured US shipping.`;

    updatePageSeo({
        title: `${product.name} | Alquds Jewelry`,
        description: seoDesc,
        url: canonicalProductUrl,
        image: cleanImgUrl
    });

    if (typeof window.alqudsTrack === 'function') {
        window.alqudsTrack('ViewContent', {
            content_ids: [String(product.id)],
            content_name: product.name,
            content_type: 'product',
            value: schemaPrice,
            currency: 'USD'
        });
    }

    const jsonLd = {
        "@context": "https://schema.org/",
        "@type": "Product",
        "name": product.name,
        "sku": String(product.id),
        "brand": {
            "@type": "Brand",
            "name": "Alquds Jewelry"
        },
        "image": cleanImgUrl,
        "description": String(product.description || "Premium Middle Eastern Gold Jewelry at Alquds Jewelry in Bridgeview, IL.").replace(/\s+/g, ' ').trim(),
        "offers": {
            "@type": "Offer",
            "url": canonicalProductUrl,
            "priceCurrency": "USD",
            "price": schemaPrice,
            "itemCondition": "https://schema.org/NewCondition",
            "availability": isOutOfStock ? "https://schema.org/OutOfStock" : "https://schema.org/InStock"
        }
    };
    
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = scriptId;
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);
}

// Name Plates Modal Functions
function showNamePlatesModal() {
    // Check if modal already exists
    if (document.getElementById('np-modal')) return;

    const modalHTML = `
        <div id="np-modal" class="np-modal-overlay">
            <div class="np-modal-content">
                <h2 class="np-modal-title">Custom Designs Available</h2>
                
                <p class="np-modal-text">
                    These are not our only designs! We have many more custom styles to choose from. 
                    Before placing your order, please contact us at 
                    <a href="tel:7082339508" class="np-phone-link">708-233-9508</a> 
                    for inquiries and to see full options.
                </p>

                <div class="np-modal-arabic">
                    <p style="margin-bottom: 10px; font-weight: bold;">تصاميم مخصصة متاحة</p>
                    <p>هذه ليست التصاميم الوحيدة المتوفرة لدينا! لدينا العديد من الأنماط المخصصة للاختيار من بينها. قبل الطلب، يرجى الاتصال بنا على <span dir="ltr" style="display:inline-block;"><a href="tel:7082339508" class="np-phone-link">708-233-9508</a></span> للاستفسار والاطلاع على كامل الخيارات.</p>
                </div>

                <button class="np-btn-ok" onclick="closeNamePlatesModal()">Okay / حسناً</button>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);

    // Trigger animation
    requestAnimationFrame(() => {
        document.getElementById('np-modal').classList.add('active');
    });
}

function closeNamePlatesModal() {
    const modal = document.getElementById('np-modal');
    if (modal) {
        modal.classList.remove('active');
        setTimeout(() => {
            modal.remove();
        }, 500);
    }
}


function setupPriceFilter() {
    const rangeMin = document.getElementById('range-min');
    const rangeMax = document.getElementById('range-max');
    const displayMin = document.getElementById('price-min-val');
    const displayMax = document.getElementById('price-max-val');
    const activeTrack = document.getElementById('slider-track-active');

    if (!rangeMin || !rangeMax) return;

    // Cubic scale mapping: val (0-100) -> price ($0 - $100,000)
    // This gives massive precision at the lower range ($0-$15k) and curves upwards.
    function sliderToPrice(val) {
        return Math.round(Math.pow(val / 100, 3) * 100000);
    }

    // Round price values to make them user-friendly and aesthetically clean
    function roundPrice(p) {
        if (p === 0) return 0;
        if (p < 2000) return Math.round(p / 10) * 10;
        if (p < 10000) return Math.round(p / 50) * 50;
        return Math.round(p / 100) * 100;
    }

    const minGap = 2; // minimum gap of 2% of the slider track width

    function updateSlider() {
        let val1 = parseFloat(rangeMin.value);
        let val2 = parseFloat(rangeMax.value);

        if (val2 - val1 < minGap) {
            if (this === rangeMin) {
                rangeMin.value = val2 - minGap;
                val1 = val2 - minGap;
            } else {
                rangeMax.value = val1 + minGap;
                val2 = val1 + minGap;
            }
        }

        const price1 = roundPrice(sliderToPrice(val1));
        const price2 = roundPrice(sliderToPrice(val2));

        displayMin.textContent = price1.toLocaleString();
        displayMax.textContent = price2.toLocaleString();

        activeTrack.style.left = val1 + "%";
        activeTrack.style.right = (100 - val2) + "%";
    }

    function handleFilterRelease() {
        const val1 = parseFloat(rangeMin.value);
        const val2 = parseFloat(rangeMax.value);
        
        minPriceFilter = roundPrice(sliderToPrice(val1));
        maxPriceFilter = roundPrice(sliderToPrice(val2));
        
        // Add a premium golden pulse animation to the price text readout
        const priceValues = document.querySelector('.price-values');
        if (priceValues) {
            priceValues.classList.remove('filtering');
            // Trigger reflow to restart animation
            void priceValues.offsetWidth;
            priceValues.classList.add('filtering');
        }
        
        renderCatalog(); // Re-render with new filter
    }

    rangeMin.addEventListener('input', updateSlider);
    rangeMax.addEventListener('input', updateSlider);
    
    rangeMin.addEventListener('change', handleFilterRelease);
    rangeMax.addEventListener('change', handleFilterRelease);

    updateSlider(); // Init visuals
}

document.addEventListener('DOMContentLoaded', () => {
    initApp();
    setupPriceFilter();
});

// Lightbox Logic
function openLightbox(src) {
    let overlay = document.getElementById('lightbox-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'lightbox-overlay';
        overlay.className = 'lightbox-overlay';
        overlay.innerHTML = `
            <button class="lightbox-close" onclick="closeLightbox()">&times;</button>
            <img src="" class="lightbox-image" id="lightbox-img" alt="Enlarged view" onerror="if (this.src.includes('/.netlify/images?url=')) { this.src = decodeURIComponent(this.src.split('?url=')[1]); }">
        `;
        document.body.appendChild(overlay);

        // Close on click outside
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeLightbox();
        });

        // Close on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeLightbox();
        });
    }

    const img = document.getElementById('lightbox-img');
    if (img) {
        img.src = normalizeImageUrl(src) || src;
    }

    // Slight delay for animation
    setTimeout(() => {
        overlay.classList.add('active');
    }, 10);
}

function closeLightbox() {
    const overlay = document.getElementById('lightbox-overlay');
    if (overlay) {
        overlay.classList.remove('active');
    }
}

// Expose globally
window.openLightbox = openLightbox;
window.closeLightbox = closeLightbox;

// Card Image Slider flip handler
window.flipProductImage = function(btn, dir, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const container = btn.closest('.product-card-image-container');
    if (!container) return;
    const img = container.querySelector('.product-image');
    if (!img) return;
    
    const imagesStr = container.getAttribute('data-images');
    if (!imagesStr) return;
    const images = JSON.parse(decodeURIComponent(imagesStr));
    
    let currentIndex = parseInt(container.getAttribute('data-current-index') || '0', 10);
    
    if (dir === 'next') {
        currentIndex = (currentIndex + 1) % images.length;
    } else {
        currentIndex = (currentIndex - 1 + images.length) % images.length;
    }
    
    // Update image src
    img.src = cardImage(images[currentIndex]);
    // Update current index attribute
    container.setAttribute('data-current-index', currentIndex);
    
    // Update active dot indicator
    const dots = container.querySelectorAll('.prod-slider-dot');
    dots.forEach((dot, idx) => {
        if (idx === currentIndex) {
            dot.classList.add('active');
        } else {
            dot.classList.remove('active');
        }
    });
};

window.goToProductImage = function(dotEl, targetIndex, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const container = dotEl.closest('.product-card-image-container');
    if (!container) return;
    const img = container.querySelector('.product-image');
    if (!img) return;
    
    const imagesStr = container.getAttribute('data-images');
    if (!imagesStr) return;
    const images = JSON.parse(decodeURIComponent(imagesStr));
    
    if (targetIndex >= 0 && targetIndex < images.length) {
        img.src = cardImage(images[targetIndex]);
        container.setAttribute('data-current-index', targetIndex);
        
        const dots = container.querySelectorAll('.prod-slider-dot');
        dots.forEach((dot, idx) => {
            if (idx === targetIndex) {
                dot.classList.add('active');
            } else {
                dot.classList.remove('active');
            }
        });
    }
};

// Inject Styles for Card Image Slider
(function() {
    const styleId = 'product-card-slider-styles';
    if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.innerHTML = `
            .product-card-image-container:hover .prod-slider-btn {
                opacity: 1;
            }
            .prod-slider-btn {
                position: absolute;
                top: 50%;
                transform: translateY(-50%);
                background: rgba(0, 0, 0, 0.7);
                border: 1px solid rgba(212, 175, 55, 0.4);
                color: #d4af37;
                width: 30px;
                height: 30px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                z-index: 5;
                opacity: 0;
                transition: opacity 0.25s ease, background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
                font-size: 0.85rem;
                padding: 0;
                box-shadow: 0 4px 10px rgba(0,0,0,0.3);
            }
            .prod-slider-btn:hover {
                background: #d4af37;
                color: black;
                border-color: #d4af37;
                transform: translateY(-50%) scale(1.1);
            }
            .prod-slider-btn:active {
                transform: translateY(-50%) scale(0.95);
            }
            .prod-slider-prev {
                left: 10px;
            }
            .prod-slider-next {
                right: 10px;
            }
            .prod-slider-dots {
                position: absolute;
                bottom: 12px;
                left: 50%;
                transform: translateX(-50%);
                display: flex;
                gap: 5px;
                z-index: 5;
                pointer-events: none;
                background: rgba(0,0,0,0.4);
                padding: 3px 6px;
                border-radius: 10px;
            }
            .prod-slider-dot {
                width: 6px;
                height: 6px;
                border-radius: 50%;
                background: rgba(255, 255, 255, 0.4);
                transition: background 0.25s ease, transform 0.25s ease;
            }
            .prod-slider-dot.active {
                background: #d4af37;
                transform: scale(1.2);
            }
            @media (max-width: 768px) {
                .prod-slider-btn {
                    opacity: 0.8;
                    width: 26px;
                    height: 26px;
                    font-size: 0.75rem;
                }
                .prod-slider-prev {
                    left: 6px;
                }
                .prod-slider-next {
                    right: 6px;
                }
            }
        `;
        document.head.appendChild(style);
    }
})();

// Register Service Worker for Offline Capabilities
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('Service Worker registered with scope:', reg.scope))
            .catch(err => console.error('Service Worker registration failed:', err));
    });
}

