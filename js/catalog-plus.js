// Interactive category pages. Sits on top of app-v3.js: the filters, sorting, prices and
// product data all still come from there. Without this file the pages work as before.
(function () {
    if (typeof renderCatalog !== 'function' || !document.getElementById('product-grid')) return;

    const $ = (s) => document.querySelector(s);
    const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
    const plural = (n) => n.toLocaleString('en-US') + (n === 1 ? ' piece' : ' pieces');
    const grid = $('#product-grid');
    const COLORS = { 'yellow-gold': 'Yellow Gold', 'white-gold': 'White Gold', 'silver': 'Silver' };
    const LISTS = { 'yellow-gold': YELLOW_GOLD_CATS, 'white-gold': WHITE_GOLD_CATS, 'silver': SILVER_CATS, 'diamonds': DIAMOND_CATS };
    const ROOTS = { 'yellow-gold': '/yellow-gold-jewelry/', 'white-gold': '/white-gold-jewelry/', 'silver': '/silver-jewelry/', 'diamonds': '/diamond-jewelry/' };
    const NAMES = { 'yellow-gold': 'Yellow Gold', 'white-gold': 'White Gold', 'silver': 'Silver', 'diamonds': 'Diamonds' };
    let pageKey = null;

    // Everything in one collection, before any filter (same rules as app-v3.js)
    function inCollection(cat, sub) {
        return products.filter(p => {
            const diamond = p._sourceCategory === 'diamonds' || p.color === 'Diamonds';
            if (cat === 'diamonds' ? !diamond : diamond || (p.color || 'Yellow Gold') !== COLORS[cat]) return false;
            return !sub || p.category === sub;
        });
    }
    function priceNote(list) {
        const prices = list.filter(p => !p.outOfStock && p.price > 0).map(p => p.price);
        return plural(list.length) + (prices.length ? ' from ' + usd(Math.min(...prices)) : '');
    }

    // ---------- Cards rise in as they come on screen ----------
    const seen = new IntersectionObserver((entries) => {
        let i = 0;
        entries.forEach(e => {
            if (!e.isIntersecting) return;
            seen.unobserve(e.target);
            e.target.style.animationDelay = Math.min(i++ * 70, 420) + 'ms';
            e.target.classList.replace('cp-wait', 'cp-in');
        });
    }, { rootMargin: '0px 0px -30px 0px' });

    function dressCards() {
        grid.querySelectorAll('.product-card:not([data-cp]), .category-card-container:not([data-cp])').forEach(card => {
            card.dataset.cp = '1';
            card.classList.add('cp-wait');
            seen.observe(card);
        });
        grid.querySelectorAll('.product-card').forEach((card, i) => {
            const p = currentFilteredProducts[i];
            if (!p || card.querySelector('.cp-look')) return;
            const meta = card.querySelector('.product-meta');
            if (p.karat && parseFloat(p.weight) > 0 && p.category !== 'coins-bullions' && p.color !== 'Silver' && p._sourceCategory !== 'diamonds') {
                meta.textContent = `${p.karat}k Gold | ${p.weight} g | ${p.id}`;
            }
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'cp-look';
            b.setAttribute('aria-label', 'Quick look at ' + p.name);
            b.innerHTML = '<i class="fa-solid fa-magnifying-glass-plus"></i>';
            b.addEventListener('click', () => openLook(i));
            card.querySelector('.product-card-image-container').appendChild(b);
        });
    }

    function dressRoot(cat) {
        const byLabel = Object.fromEntries(LISTS[cat].map(c => [c.label, c]));
        grid.querySelectorAll('.category-card-container').forEach(card => {
            const label = card.querySelector('.category-card-label');
            const c = byLabel[label.textContent.trim()];
            if (!c || label.querySelector('small')) return;
            const list = inCollection(cat, c.id);
            if (list.length) {
                const s = document.createElement('small');
                s.textContent = priceNote(list);
                label.appendChild(s);
            }
            card.tabIndex = 0;
            card.setAttribute('role', 'link');
            card.setAttribute('aria-label', c.label);
            card.addEventListener('keydown', e => { if (e.key === 'Enter') card.click(); });
        });
    }

    // ---------- Banner, collection ovals, phone filters ----------
    function setUpPage() {
        const { cat, sub, search } = parseWooUrl();
        const key = [cat, sub, search].join('|');
        const root = LISTS[cat] && !sub && !search;
        if (key !== pageKey) {
            pageKey = key;
            document.body.classList.add('cp-on');
            const raw = $('#page-title').textContent.trim();
            const title = raw.includes(' - ') ? raw.split(' - ').slice(1).join(' - ') : raw;
            $('#cp-title').textContent = cat === 'coins-bullions' ? 'Coins & Bullions' : title;

            const crumb = $('#cp-crumb');
            crumb.replaceChildren();
            if (sub && ROOTS[cat]) {
                const a = document.createElement('a');
                a.href = ROOTS[cat];
                a.textContent = '← All ' + NAMES[cat];
                crumb.appendChild(a);
            }

            const all = root ? inCollection(cat) : currentFilteredProducts.slice();
            $('#cp-count').textContent = all.length ? priceNote(all) : '';

            const row = $('#cp-collections');
            row.hidden = !(sub && LISTS[cat]);
            if (!row.hidden) {
                row.replaceChildren(...LISTS[cat].map(c => {
                    const a = document.createElement('a');
                    a.className = 'cp-pill' + (c.id === sub ? ' on' : '');
                    a.href = `/product-category/${cat}-${c.id}/`;
                    a.textContent = c.label;
                    if (c.id === sub) a.setAttribute('aria-current', 'page');
                    return a;
                }));
                const on = row.querySelector('.on');
                if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
            }
            setUpPhoneFilters(root ? [] : all);
        }
        const total = currentFilteredProducts.length;
        const shown = grid.querySelectorAll('.product-card').length;
        $('#cp-showing').textContent = root || !total ? '' : `Showing ${shown} of ${total}`;
    }

    function setUpPhoneFilters(all) {
        const box = $('#cp-phone'), slider = $('#cp-budget'), label = $('#cp-budget-label'), karats = $('#cp-karats');
        const prices = all.map(p => p.price).filter(n => n > 0);
        const lo = Math.min(...prices), hi = Math.max(...prices);
        box.hidden = prices.length < 5 || hi < lo * 1.3;
        if (box.hidden) return;

        const cap = (v) => {
            const raw = lo * Math.pow(hi / lo, v / 100);
            const step = raw < 2000 ? 10 : raw < 10000 ? 50 : 500;
            return Math.ceil(raw / step) * step;
        };
        const read = () => Number(slider.value) >= 100 ? 'any budget' : 'up to ' + usd(cap(Number(slider.value)));
        let wait;
        slider.value = 100;
        label.textContent = read();
        slider.oninput = () => {
            label.textContent = read();
            slider.setAttribute('aria-valuetext', read());
            clearTimeout(wait);
            wait = setTimeout(() => {
                maxPriceFilter = Number(slider.value) >= 100 ? 100000 : cap(Number(slider.value));
                renderCatalog(true);
            }, 120);
        };

        // These tick the same boxes as the side filter on a computer
        const has = new Set(all.map(p => parseInt(p.karat)));
        const boxes = [...document.querySelectorAll('.karat-filter-checkbox')].filter(c => has.has(Number(c.value)));
        karats.replaceChildren(...(boxes.length > 1 ? boxes : []).map(c => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'cp-pill';
            b.textContent = c.value + 'K';
            const sync = () => { b.classList.toggle('on', c.checked); b.setAttribute('aria-pressed', c.checked); };
            b.addEventListener('click', () => c.click());
            c.addEventListener('change', sync);
            sync();
            return b;
        }));
    }

    // On a computer, the side price filter updates while you drag instead of after you let go
    ['#range-min', '#range-max'].forEach(id => {
        const el = $(id);
        let wait;
        if (el) el.addEventListener('input', () => {
            clearTimeout(wait);
            wait = setTimeout(() => el.dispatchEvent(new Event('change')), 180);
        });
    });

    // ---------- Quick look ----------
    const dialog = document.createElement('dialog');
    dialog.id = 'cp-dialog';
    dialog.setAttribute('aria-labelledby', 'cp-name');
    dialog.innerHTML = `
        <button type="button" class="cp-round cp-x" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
        <div class="cp-grid">
            <div class="cp-photo"></div>
            <div class="cp-info">
                <div class="text-muted" id="cp-meta"></div>
                <h2 id="cp-name"></h2>
                <div class="cp-price" id="cp-cost"></div>
                <button type="button" class="btn btn-primary" id="cp-add">Add to Bag</button>
                <a class="btn" id="cp-ask" target="_blank" rel="noopener">Ask on WhatsApp</a>
                <a class="text-gold" id="cp-more">See full details</a>
                <div class="cp-step">
                    <button type="button" class="cp-round" id="cp-prev" aria-label="Previous piece"><i class="fa-solid fa-chevron-left"></i></button>
                    <span id="cp-pos"></span>
                    <button type="button" class="cp-round" id="cp-next" aria-label="Next piece"><i class="fa-solid fa-chevron-right"></i></button>
                </div>
            </div>
        </div>`;
    document.body.appendChild(dialog);
    let at = 0;

    function drawLook() {
        const list = currentFilteredProducts, p = list[at];
        const img = new Image();
        img.alt = p.name;
        img.src = cardImage(p.image); // same file the card uses, so nothing extra to download
        dialog.querySelector('.cp-photo').replaceChildren(img);
        const card = grid.querySelectorAll('.product-card')[at];
        $('#cp-meta').textContent = card ? card.querySelector('.product-meta').textContent.replace(/\s+/g, ' ').trim() : p.id;
        $('#cp-name').textContent = p.name;
        $('#cp-cost').textContent = p.price ? '$' + p.price.toLocaleString() : 'N/A';
        $('#cp-add').disabled = !!p.outOfStock;
        $('#cp-add').textContent = p.outOfStock ? 'Out of Stock' : 'Add to Bag';
        $('#cp-ask').href = 'https://wa.me/17089855310?text=' + encodeURIComponent(`Hi, is ${p.name.trim()} (${p.id}) available?`);
        $('#cp-more').href = `/product/${encodeURIComponent(p.id)}/`;
        $('#cp-pos').textContent = `${at + 1} of ${list.length}`;
    }
    function openLook(i) { at = i; drawLook(); dialog.showModal(); }
    function step(d) {
        const n = grid.querySelectorAll('.product-card').length;
        at = (at + d + n) % n;
        drawLook();
    }
    dialog.querySelector('.cp-x').addEventListener('click', () => dialog.close());
    $('#cp-prev').addEventListener('click', () => step(-1));
    $('#cp-next').addEventListener('click', () => step(1));
    $('#cp-add').addEventListener('click', () => { const p = currentFilteredProducts[at]; dialog.close(); addToCart(p.id); });
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
    });

    // The + turns into a check for a moment after adding
    grid.addEventListener('click', e => {
        const b = e.target.closest('.add-to-cart-btn');
        if (!b || b.disabled) return;
        const i = b.querySelector('i');
        b.classList.add('cp-added');
        i.className = 'fa-solid fa-check';
        setTimeout(() => { b.classList.remove('cp-added'); i.className = 'fa-solid fa-plus'; }, 1600);
    });

    // ---------- Run after every catalog draw ----------
    const draw = renderCatalog;
    window.renderCatalog = function (reset = true) {
        draw(reset);
        try {
            const { cat, sub, search } = parseWooUrl();
            if (LISTS[cat] && !sub && !search) dressRoot(cat);
            dressCards();
            setUpPage();
        } catch (e) {
            console.error('Category page extras:', e);
            grid.querySelectorAll('.cp-wait').forEach(c => c.classList.remove('cp-wait'));
        }
    };
})();
