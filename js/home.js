// Homepage: New Arrivals filter + budget slider, and the "See It Worn" section.
// app-v3.js calls window.renderHome() once products and live prices are loaded.
(function () {
    // Which product files each New Arrivals button covers
    const KINDS = {
        neck: ['necklaces', 'long-necklaces', 'kladas', 'chokers'],
        wrist: ['bracelets', 'bangles', 'bangle-sets'],
        ear: ['earrings'],
        pend: ['pendants']
    };
    const ALL = [].concat(...Object.values(KINDS), ['anklets', 'hand-chains', 'belts']);

    // Shown first under "All". If one sells out, the lightest-priced piece from that group replaces it.
    const FIRST = [
        { id: 'P84', from: ['pendants'] },
        { id: 'A7', from: ['anklets'] },
        { id: 'LN44', from: ['long-necklaces'] },
        { id: 'E79', from: ['earrings'] }
    ];

    // "See It Worn" pieces, lightest first. Out-of-stock or deleted pieces are skipped.
    const SPOTS = {
        neck: { ids: ['LN44', 'LN45', 'LN31', 'LN46', 'Ck7'], start: 'LN31', pos: '50% 60%' },
        hand: { ids: ['HC12', 'HC11', 'HC10', 'HC6', 'HC7'], start: 'HC12', pos: '50% 50%' },
        wrist: { ids: ['B68', 'B59', 'B64', 'B50', 'B75'], start: 'B59', pos: '50% 70%' },
        waist: { ids: ['Bt3', 'Bt2', 'Bt1'], start: 'Bt3', pos: '50% 60%' }
    };

    const $ = (sel) => document.querySelector(sel);
    const usd = (n) => '$' + n.toLocaleString('en-US');
    const sized = (src, w) => src.startsWith('/.netlify/images') ? src + '&w=' + w : src;

    window.renderHome = function (products) {
        const stock = products.filter(p => !p.outOfStock && p.price > 0 && p.image);
        setUpArrivals(stock);
        setUpWorn(stock);
    };

    function setUpArrivals(stock) {
        const grid = $('#featured-products-grid');
        const slider = $('#home-budget');
        const label = $('#home-budget-label');
        const buttons = document.querySelectorAll('[data-kind]');
        let kind = 'all';

        const from = (files) => stock.filter(p => files.includes(p._sourceCategory)).sort((a, b) => a.price - b.price);

        function firstPicks() {
            return FIRST.map(f => stock.find(p => p.id === f.id) || from(f.from)[0]).filter(Boolean);
        }

        function draw() {
            const slide = Number(slider.value);
            const lightest = slide <= 0;
            const raw = 300 * Math.pow(100, slide / 100); // $300 to $30,000
            const step = raw < 2000 ? 50 : raw < 10000 ? 100 : 500;
            const cap = Math.round(raw / step) * step;
            const pool = from(kind === 'all' ? ALL : KINDS[kind]);

            let list;
            if (lightest) list = kind === 'all' ? firstPicks() : pool.slice(0, 4);
            else list = pool.filter(p => p.price <= cap).slice(-4).reverse(); // closest to the budget

            label.textContent = lightest ? 'lightest pieces first' : 'up to ' + usd(cap);
            slider.setAttribute('aria-valuetext', label.textContent);
            grid.innerHTML = list.length
                ? list.map(createProductCard).join('')
                : '<p class="home-none">Nothing here at this budget yet. Slide up to see more.</p>';
            grid.querySelectorAll('.product-meta').forEach((el, i) => {
                const p = list[i];
                if (p.karat && parseFloat(p.weight) > 0) el.textContent = `${p.karat}k Gold | ${p.weight} g | ${p.id}`;
            });
        }

        buttons.forEach(b => b.addEventListener('click', () => {
            kind = b.dataset.kind;
            buttons.forEach(x => {
                x.classList.toggle('on', x === b);
                x.setAttribute('aria-pressed', x === b);
            });
            draw();
        }));
        slider.addEventListener('input', draw);
        draw();
    }

    function setUpWorn(stock) {
        const section = $('#see-it-worn');
        const tabs = [...section.querySelectorAll('[data-spot]')];
        const pieces = {}, worn = {};
        Object.entries(SPOTS).forEach(([spot, s]) => {
            pieces[spot] = s.ids.map(id => stock.find(p => p.id === id)).filter(Boolean);
            worn[spot] = pieces[spot].find(p => p.id === s.start) || pieces[spot][0];
        });
        const open = tabs.filter(t => {
            t.hidden = !worn[t.dataset.spot];
            return !t.hidden;
        });
        if (!open.length) return; // section stays hidden
        let spot = open[0].dataset.spot;

        const stage = $('#worn-stage'), thumbs = $('#worn-thumbs');

        function draw() {
            const p = worn[spot];
            tabs.forEach(t => {
                t.classList.toggle('on', t.dataset.spot === spot);
                t.setAttribute('aria-pressed', t.dataset.spot === spot);
            });

            // Fade the new photo in over the old one
            const img = new Image();
            img.alt = `${p.name} shown on the ${spot}`;
            img.style.objectPosition = SPOTS[spot].pos;
            img.onload = () => {
                if (worn[spot] !== p) return;
                stage.appendChild(img);
                requestAnimationFrame(() => requestAnimationFrame(() => img.classList.add('on')));
                setTimeout(() => { while (stage.children.length > 1 && stage.lastChild === img) stage.firstChild.remove(); }, 600);
            };
            img.src = sized(p.image, 1000);

            thumbs.replaceChildren(...pieces[spot].map(x => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = x === p ? 'on' : '';
                b.setAttribute('aria-pressed', x === p);
                b.setAttribute('aria-label', `Show ${x.name}, ${x.weight} grams`);
                const t = new Image();
                t.alt = '';
                t.src = sized(x.image, 240);
                b.appendChild(t);
                b.addEventListener('click', () => {
                    worn[spot] = x;
                    draw();
                    thumbs.children[pieces[spot].indexOf(x)].focus({ preventScroll: true });
                });
                return b;
            }));

            $('#worn-meta').textContent = `${p.karat}k Gold | ${p.id} | ${p.weight} g`;
            $('#worn-name').textContent = p.name;
            $('#worn-name').href = `/product/${encodeURIComponent(p.id)}/`;
            $('#worn-price').textContent = usd(p.price);
            $('#worn-add').onclick = () => addToCart(p.id);
            $('#worn-ask').href = 'https://wa.me/17089855310?text=' +
                encodeURIComponent(`Hi, is ${p.name.trim()} (${p.id}, ${p.weight} g) available?`);
        }

        tabs.forEach(t => t.addEventListener('click', () => { spot = t.dataset.spot; draw(); }));
        section.hidden = false;
        draw();
        window.dispatchEvent(new Event('scroll')); // let the scroll-reveal check see it
    }
})();
