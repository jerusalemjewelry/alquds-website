// Alquds Jewelry — Meta Pixel (Facebook & Instagram Ads) Tracking Helper
// -----------------------------------------------------------------------
// HOW TO ACTIVATE WHEN YOU START META ADS:
// 1. Go to Meta Events Manager -> Data Sources -> Web -> Create Pixel
// 2. Copy your 15-16 digit Pixel ID (numbers only)
// 3. Paste it between the quotes below, e.g.: const META_PIXEL_ID = '1234567890123456';
// 4. Upload this file to GitHub -> Meta automatically tracks PageView, ViewContent,
//    Search, AddToCart, InitiateCheckout, and Purchase!

(function () {
    const META_PIXEL_ID = ''; // <-- Paste your Meta Pixel ID here when ready

    // Safe no-op helper when Pixel ID is not yet set
    window.alqudsTrack = function (eventName, params) {
        if (!META_PIXEL_ID) return;
        if (typeof window.fbq === 'function') {
            if (params) {
                window.fbq('track', eventName, params);
            } else {
                window.fbq('track', eventName);
            }
        }
    };

    if (!META_PIXEL_ID) return;

    // Standard Meta Pixel Base Code
    !(function (f, b, e, v, n, t, s) {
        if (f.fbq) return;
        n = f.fbq = function () {
            n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        };
        if (!f._fbq) f._fbq = n;
        n.push = n;
        n.loaded = !0;
        n.version = '2.0';
        n.queue = [];
        t = b.createElement(e);
        t.async = !0;
        t.src = v;
        s = b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

    window.fbq('init', META_PIXEL_ID);
    window.fbq('track', 'PageView');

    // Automatically fire InitiateCheckout on checkout.html
    if (window.location.pathname.includes('checkout')) {
        try {
            const cart = JSON.parse(localStorage.getItem('alquds_cart') || '[]');
            if (Array.isArray(cart) && cart.length > 0) {
                const total = cart.reduce((sum, item) => sum + ((Number(item.price) || 0) * (Number(item.quantity) || 1)), 0);
                window.alqudsTrack('InitiateCheckout', {
                    content_ids: cart.map(i => String(i.id)),
                    content_type: 'product',
                    num_items: cart.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0),
                    value: total,
                    currency: 'USD'
                });
            }
        } catch (e) {}
    }
})();
