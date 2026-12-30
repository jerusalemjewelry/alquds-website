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

// Dynamic shipping cost now calculated in calculateTotals()

document.addEventListener('DOMContentLoaded', () => {
    let isRedirecting = false;
    console.log("=== CHECKOUT LOADED ===");

    // 1. Get LocalStorage Cart Objects
    let cart = [];
    try {
        const raw = localStorage.getItem('alquds_cart');
        cart = raw ? JSON.parse(raw) : [];
        console.log("Cart Items:", cart);
    } catch (e) {
        console.error("Cart parse error:", e);
        cart = [];
    }

    // 2. Update Header Count
    const count = cart.reduce((acc, item) => acc + (parseInt(item.quantity) || 0), 0);
    const badge = document.getElementById('cart-count');
    if (badge) badge.innerText = count;

    // 3. Render State
    if (cart.length === 0) {
        renderEmptyState();
    } else {
        renderCheckout(cart);
    }
});

function renderEmptyState() {
    const form = document.getElementById('checkout-form');
    if (form) {
        const container = form.closest('.container');
        if (container) {
            container.innerHTML = `
                <div class="text-center" style="padding: 100px 20px;">
                    <i class="fa-solid fa-cart-shopping text-muted" style="font-size: 4rem; margin-bottom: 20px;"></i>
                    <h1 class="text-white mb-4">Your Bag is Empty</h1>
                    <p class="text-muted mb-8">It looks like you haven't added any jewelry to your collection yet.</p>
                    <a href="/" class="btn btn-primary" style="padding: 15px 40px; text-decoration: none;">START SHOPPING</a>
                </div>
            `;
        }
    }
}

function renderCheckout(cart) {
    const itemsContainer = document.getElementById('checkout-items');
    const subtotalEl = document.getElementById('checkout-subtotal');
    const totalEl = document.getElementById('checkout-total');
    // FIX: Select by NAME attribute since ID is missing in HTML
    const stateSelect = document.querySelector('select[name="state"]');
    const taxEl = document.getElementById('checkout-tax');

    if (!itemsContainer) return;

    // --- RENDER ITEMS ---
    let subtotal = 0;

    // Separate Lists Logic you requested:
    // We render ALL items here, but internally track which are exempt
    itemsContainer.innerHTML = cart.map(item => {
        let price = parseFloat(String(item.price).replace(/[^0-9.-]+/g, "")) || 0;
        const qty = parseInt(item.quantity) || 1;
        const itemTotal = price * qty;
        subtotal += itemTotal;

        // Check Exemption for UI Label
        const isExempt = isItemExempt(item);
        const exemptLabel = isExempt ? '<div style="color: #4ade80; font-size: 0.8rem; margin-top: 4px;">Tax Exempt (Bullion)</div>' : '';

        const imageUrl = (item.image && item.image.startsWith('assets/')) ? '/.netlify/images?url=/' + item.image : (item.image || '/.netlify/images?url=/assets/placeholder.png');
        return `
            <div class="flex items-center gap-4 mb-4" style="background: rgba(255,255,255,0.03); padding: 15px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.05);">
                <div style="width: 70px; height: 70px; flex-shrink: 0; background: #000; border: 1px solid #333; overflow: hidden; border-radius: 4px;">
                    <img src="${imageUrl}" alt="${item.name}" style="width: 100%; height: 100%; object-fit: cover;">
                </div>
                <div style="flex: 1;">
                    <div class="text-white" style="font-family: var(--font-heading); font-size: 1rem; line-height: 1.2; margin-bottom: 5px;">
                        ${item.name}
                    </div>
                    <div class="text-muted" style="font-size: 0.8rem;">
                        ${(item.metal === 'Silver' || item.color === 'Silver' || item.category === 'silver') ? 'Silver | ' : (item.karat ? item.karat + 'k Gold | ' : '')}Qty: <span class="text-white">${qty}</span>
                    </div>
                    ${exemptLabel}
                </div>
                <div class="text-gold font-bold" style="font-size: 1.1rem;">
                    $${itemTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
            </div>
        `;
    }).join('');

    // --- TAX CALCULATION LOGIC ---
    function calculateTotals() {
        const state = stateSelect ? stateSelect.value : '';
        const taxRate = (state === 'IL') ? 0.10 : 0;

        let taxableAmount = 0;
        let exemptAmount = 0;

        cart.forEach(item => {
            let price = parseFloat(String(item.price).replace(/[^0-9.-]+/g, "")) || 0;
            const qty = parseInt(item.quantity) || 1;
            const total = price * qty;

            if (isItemExempt(item)) {
                exemptAmount += total;
                console.log(`EXEMPT ITEM: ${item.name} ($${total})`);
            } else {
                taxableAmount += total;
                console.log(`TAXABLE ITEM: ${item.name} ($${total})`);
            }
        });

        // Dynamic Shipping Calculation based on Jewelers Mutual math
        // JM uses a tiered insurance formula. Based on the data ($1k=$35, $5k=$45, $10k=$58):
        // Incremental insurance cost is precisely $2.50 for every $1,000 in value, rounding up.
        // The base cost for FedEx 2nd Day + Adult Signature is exactly $32.50.

        const insuranceRatePerThousand = 2.50;
        const totalThousands = Math.ceil(subtotal / 1000); // 1.1k rounds to 2k for insurance brackets
        // If order is $0, insurance is $0. Otherwise minimum 1 thousand block.
        const insuranceCost = subtotal > 0 ? (Math.max(1, totalThousands) * insuranceRatePerThousand) : 0;

        // --- Weight Calculation ---
        // Since we don't have exact weight values per item in the JSON, we estimate weight by quantity.
        // The base rate covers the first item. We add a small $1.50 fee for every additional item in the cart.
        let totalItemsInCart = 0;
        cart.forEach(item => { totalItemsInCart += (parseInt(item.quantity) || 1); });
        const additionalWeightSurcharge = subtotal > 0 && totalItemsInCart > 1 ? ((totalItemsInCart - 1) * 1.50) : 0;

        // --- Handling Fee (Profit) ---
        const handlingFee = 5.00;

        // Base Rates per speed
        const baseRates = {
            'standard': 26.50, // Approx Ground/Priority
            'express': 32.50,  // Exact 2nd Day Rate
            'overnight': 55.00 // Approx Overnight
        };

        let shippingCost = 0;
        if (subtotal > 0) {
            // Calculate final base rates including weight factor and profit margin
            const finalStandardBase = baseRates.standard + additionalWeightSurcharge + handlingFee;
            const finalExpressBase = baseRates.express + additionalWeightSurcharge + handlingFee;
            const finalOvernightBase = baseRates.overnight + additionalWeightSurcharge + handlingFee;

            // Update UI logic for individual boxes
            if (document.getElementById('cost-standard')) document.getElementById('cost-standard').innerText = '$' + (finalStandardBase + insuranceCost).toFixed(2);
            if (document.getElementById('cost-express')) document.getElementById('cost-express').innerText = '$' + (finalExpressBase + insuranceCost).toFixed(2);
            if (document.getElementById('cost-overnight')) document.getElementById('cost-overnight').innerText = '$' + (finalOvernightBase + insuranceCost).toFixed(2);

            const selectedSpeed = document.querySelector('input[name="shipping"]:checked');
            const speedValue = selectedSpeed ? selectedSpeed.value : 'express'; // Default to express

            // Map the selected speed to the fully calculated final base rate
            let selectedBaseRate = 0;
            if (speedValue === 'standard') selectedBaseRate = finalStandardBase;
            if (speedValue === 'express') selectedBaseRate = finalExpressBase;
            if (speedValue === 'overnight') selectedBaseRate = finalOvernightBase;

            shippingCost = selectedBaseRate + insuranceCost;
        }

        const tax = taxableAmount * taxRate;
        const subAndShippingAndTax = subtotal + shippingCost + tax;
        const serviceFee = subAndShippingAndTax * 0.03;
        const grandTotal = subAndShippingAndTax + serviceFee;

        console.log(`State: ${state}, Rate: ${taxRate}, Taxable: ${taxableAmount}, Tax: ${tax}, Fee: ${serviceFee}`);

        // Update UI
        if (subtotalEl) subtotalEl.innerText = '$' + subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const shippingCostEl = document.getElementById('checkout-shipping-cost');
        if (shippingCostEl) shippingCostEl.innerText = '$' + shippingCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

        const feeAmountEl = document.getElementById('checkout-fee-amount');
        if (feeAmountEl) feeAmountEl.innerText = '$' + serviceFee.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

        const taxLabel = document.getElementById('tax-label');
        const taxAmountEl = document.getElementById('checkout-tax-amount');
        if (taxLabel) taxLabel.innerText = (state === 'IL') ? `Tax (IL ${taxRate * 100}%):` : 'Estimated Tax:';
        if (taxAmountEl) taxAmountEl.innerText = '$' + tax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

        if (totalEl) totalEl.innerText = '$' + grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        // Store the final calculated total for PayPal/Credit Card providers
        window.currentGrandTotal = grandTotal.toFixed(2);

        // Discard any open PayPal wrappers and re-render to ensure inline frames don't cache old prices
        if (typeof window.forcePayPalRefresh === 'function') {
            window.forcePayPalRefresh();
        }
    }

    // Helper: Centralized Exemption Logic
    function isItemExempt(item) {
        // 1. Check ID Prefix 'Cb' (Case Insensitive)
        const idStr = String(item.id || '').toUpperCase();
        if (idStr.startsWith('CB')) return true;

        // 2. Check Category 'coins-bullions'
        const cat = (item.category || '').toLowerCase().trim();
        if (cat === 'coins-bullions') return true;

        // 3. Check specific keywords in Name (excluding jewelry items containing these words, e.g. "Coin Necklace")
        const name = (item.name || '').toUpperCase();
        const hasExemptKeyword = name.includes('BAR') || name.includes('BULLION') || name.includes('COIN') ||
                                 name.includes('SOVEREIGN') || name.includes('OUNCE') || name.includes('1 OZ') ||
                                 name.includes('MKHAMAS');
                                 
        const isJewelry = name.includes('NECKLACE') || name.includes('CHAIN') || name.includes('RING') ||
                          name.includes('BRACELET') || name.includes('EARRING') || name.includes('PENDANT') ||
                          name.includes('ANKLET') || name.includes('SET') || name.includes('HOLDER') ||
                          name.includes('FRAME') || name.includes('KLADA');

        if (hasExemptKeyword && !isJewelry) {
            return true;
        }

        return false;
    }

    // Initial Recalc
    calculateTotals();

    // Listen for State Change
    if (stateSelect) {
        stateSelect.addEventListener('change', calculateTotals);
    }

    // Listen for Shipping Change
    document.querySelectorAll('input[name="shipping"]').forEach(radio => {
        radio.addEventListener('change', calculateTotals);
    });

    // --- PLACE ORDER BUTTON ---
    const placeOrderBtn = document.getElementById('place-order-btn');
    if (placeOrderBtn) {
        placeOrderBtn.replaceWith(placeOrderBtn.cloneNode(true));
        const newBtn = document.getElementById('place-order-btn');

        newBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const form = document.getElementById('checkout-form');
            if (form && !form.checkValidity()) {
                form.reportValidity();
                return;
            }

            const policyAgreement = document.getElementById('policy-agreement');
            if (policyAgreement && !policyAgreement.checked) {
                policyAgreement.reportValidity();
                return;
            }

            newBtn.innerText = 'PROCESSING...';
            newBtn.disabled = true;
            newBtn.style.opacity = '0.7';

            setTimeout(() => {
                const totalText = document.getElementById('checkout-total').innerText.replace(/[^0-9.]/g, '');
                const orderId = Math.floor(100000 + Math.random() * 900000);
                localStorage.removeItem('alquds_cart');
                window.location.href = `order-confirmation.html?id=${orderId}&total=${totalText}&method=Credit+Card`;
            }, 2000);
        });
    }

    // --- HELPER: GET CHECKOUT DATA & CALCULATIONS ---
    function getCheckoutData() {
        let calculatedItemsSum = 0;
        let cart = [];
        try {
            const rawCart = localStorage.getItem('alquds_cart');
            cart = rawCart ? JSON.parse(rawCart) : [];
        } catch (e) {
            cart = [];
        }

        if (!Array.isArray(cart) || cart.length === 0) {
            const domSubtotal = parseFloat(document.getElementById('checkout-subtotal')?.innerText.replace(/[^0-9.-]+/g, '') || '0') || 0;
            cart = [{
                name: 'Alquds Jewelry Purchase',
                itemNo: 'JEWELRY-1',
                price: domSubtotal > 0 ? domSubtotal : 50.00,
                quantity: 1
            }];
        }

        const paypalItems = cart.map((item, idx) => {
            const rawPriceNum = parseFloat(String(item.price).replace(/[^0-9.-]+/g, "")) || 0;
            const unitPriceNum = parseFloat(rawPriceNum.toFixed(2));
            const qty = parseInt(item.quantity) || 1;
            calculatedItemsSum += (unitPriceNum * qty);

            const baseName = (item.name || item.title || 'Jewelry Item').trim();
            const rawSkuCandidate = item.itemNo || item.sku || item.id || item.code;
            const fallbackSku = 'ITEM-' + (idx + 1);
            const cleanSku = (rawSkuCandidate ? String(rawSkuCandidate).replace(/[^a-zA-Z0-9_.-]/g, '').trim() : '') || fallbackSku;

            const specDetails = [];
            if (item.metal === 'Silver' || item.color === 'Silver' || item.category === 'silver') {
                specDetails.push(item.purity || '0.925 Silver');
                if (item.thickness) specDetails.push(String(item.thickness).replace(/mm$/i, '').trim() + 'mm');
            } else {
                if (item.karat) specDetails.push(item.karat + 'k Gold');
                if (item.weight && item.weight !== 'N/A' && item.weight !== 'Varies' && Number(item.weight) > 0) specDetails.push(item.weight + 'g');
            }
            if (item.size) specDetails.push('Size: ' + item.size);
            if (item.length) specDetails.push('Length: ' + item.length);
            if (item.customName) specDetails.push('Custom: ' + item.customName);

            const specStr = specDetails.length > 0 ? ' (' + specDetails.join(', ') + ')' : '';

            let cleanName = (baseName + specStr).replace(/[^\w\s.,&'()-]/gi, '').trim();
            if (!cleanName) cleanName = baseName.replace(/[^\w\s.,&'()-]/gi, '').trim() || 'Jewelry Item';
            cleanName = cleanName.substring(0, 127);

            const descText = (baseName + (specDetails.length > 0 ? ' | ' + specDetails.join(' | ') : '') + ' | SKU: ' + cleanSku).substring(0, 127);

            return {
                name: cleanName,
                sku: cleanSku.substring(0, 60),
                description: descText,
                unit_amount: { currency_code: 'USD', value: unitPriceNum.toFixed(2) },
                quantity: qty.toString(),
                category: 'PHYSICAL_GOODS'
            };
        });

        const domShippingStr = document.getElementById('checkout-shipping-cost')?.innerText || '0';
        const rawShipping = domShippingStr.includes('Free') ? 0 : (parseFloat(domShippingStr.replace(/[^0-9.-]+/g, '') || 0));
        const shippingNum = parseFloat(rawShipping.toFixed(2));

        const rawTax = parseFloat(document.getElementById('checkout-tax-amount')?.innerText.replace(/[^0-9.-]+/g, '') || 0);
        const taxNum = parseFloat(rawTax.toFixed(2));

        const domFeeStr = document.getElementById('checkout-fee-amount')?.innerText || '0';
        const rawFee = parseFloat(domFeeStr.replace(/[^0-9.-]+/g, '') || 0);
        const handlingNum = parseFloat(rawFee.toFixed(2));

        const itemTotalNum = parseFloat(calculatedItemsSum.toFixed(2));
        const exactGrandTotal = (itemTotalNum + shippingNum + taxNum + handlingNum).toFixed(2);

        return {
            cart,
            paypalItems,
            itemTotalNum,
            shippingNum,
            taxNum,
            handlingNum,
            exactGrandTotal
        };
    }

    function saveCustomerInfo() {
        try {
            const formEmail = document.querySelector('input[name="email"]')?.value?.trim() || '';
            const formFirstName = document.querySelector('input[name="firstName"]')?.value?.trim() || '';
            const formLastName = document.querySelector('input[name="lastName"]')?.value?.trim() || '';
            const formAddress = document.querySelector('input[name="address"]')?.value?.trim() || '';
            const formCity = document.querySelector('input[name="city"]')?.value?.trim() || '';
            const formState = document.querySelector('select[name="state"]')?.value?.trim() || '';
            const formZip = document.querySelector('input[name="zip"]')?.value?.trim() || '';
            const formCountry = document.querySelector('select[name="country"]')?.value?.trim() || 'US';
            const formPhone = document.querySelector('input[name="phone"]')?.value?.trim() || '';

            const data = {
                email: formEmail,
                firstName: formFirstName,
                lastName: formLastName,
                address: formAddress,
                city: formCity,
                state: formState,
                zip: formZip,
                country: formCountry,
                phone: formPhone
            };
            if (formEmail || formFirstName || formAddress) {
                localStorage.setItem('alquds_customer_info', JSON.stringify(data));

                // Always auto-generate latest email payload in real time so order-confirmation backup can fire
                try {
                    const checkoutData = getCheckoutData();
                    const finalName = (formFirstName + ' ' + formLastName).trim() || 'Valued Customer';
                    const emailPayload = {
                        customerEmail: formEmail || 'jerusalemjewelry@yahoo.com',
                        customerName: finalName,
                        orderNumber: 'INV-' + Math.floor(100000 + Math.random() * 900000),
                        paymentMethod: 'PayPal / Credit Card',
                        subtotal: checkoutData.itemTotalNum.toFixed(2),
                        shippingCost: checkoutData.shippingNum.toFixed(2),
                        taxAmount: checkoutData.taxNum.toFixed(2),
                        handlingFee: checkoutData.handlingNum.toFixed(2),
                        total: checkoutData.exactGrandTotal,
                        cartItems: checkoutData.cart,
                        shippingAddress: {
                            name: finalName,
                            address: formAddress,
                            city: formCity,
                            state: formState,
                            zip: formZip,
                            country: formCountry,
                            phone: formPhone || 'Not provided'
                        }
                    };
                    localStorage.setItem('alquds_latest_email_payload', JSON.stringify(emailPayload));
                } catch(e) {}
            }
            return data;
        } catch (e) {
            return {};
        }
    }

    // Attach real-time input listeners to auto-save customer details
    document.querySelectorAll('#checkout-form input, #checkout-form select').forEach(input => {
        input.addEventListener('input', saveCustomerInfo);
        input.addEventListener('change', saveCustomerInfo);
    });

    // --- DECLINED PAYMENT ALERT BANNER (Prevents fake confirmation emails & guides customer to check bank SMS) ---
    function clearPaymentDeclinedBanner() {
        const existing = document.getElementById('payment-declined-banner');
        if (existing) existing.remove();
    }

    function showPaymentDeclinedBanner(extraDetail) {
        try { localStorage.removeItem('alquds_latest_email_payload'); } catch (e) {}
        clearPaymentDeclinedBanner();

        const banner = document.createElement('div');
        banner.id = 'payment-declined-banner';
        banner.setAttribute('role', 'alert');
        banner.style.cssText = 'margin: 0 0 22px 0; padding: 20px 22px; border-radius: 10px; background: linear-gradient(135deg, rgba(60, 12, 12, 0.96) 0%, rgba(28, 10, 10, 0.98) 100%); border: 1.5px solid #ef4444; box-shadow: 0 10px 30px rgba(239, 68, 68, 0.22); color: #ffffff; text-align: left; line-height: 1.6;';
        banner.innerHTML = `
            <div style="display: flex; align-items: flex-start; gap: 14px;">
                <div style="font-size: 1.5rem; color: #f87171; flex-shrink: 0; margin-top: 2px;">
                    <i class="fa-solid fa-circle-exclamation"></i>
                </div>
                <div style="flex: 1;">
                    <h4 style="margin: 0 0 8px 0; color: #fca5a5; font-family: var(--font-heading); font-size: 1.15rem; letter-spacing: 0.5px;">
                        Payment Declined by Your Bank — No Charge Was Made
                    </h4>
                    <p style="margin: 0 0 10px 0; color: #f4f4f5; font-size: 0.94rem;">
                        Your card was <strong>not</strong> charged and your order was <strong>not</strong> placed. Because fine gold and jewelry orders are high-value purchases, banks frequently block them automatically for your protection.
                    </p>
                    <div style="background: rgba(0, 0, 0, 0.35); border-left: 3px solid var(--color-gold, #d4af37); padding: 12px 14px; border-radius: 6px; margin-bottom: 10px; font-size: 0.9rem; color: #e4e4e7;">
                        <strong style="color: var(--color-gold, #d4af37); display: block; margin-bottom: 6px;">How to complete your order right now:</strong>
                        1. <strong>Check your phone for a text message or fraud alert from your bank</strong> and reply <strong>YES</strong> (or approve it in your banking app), then click Pay again.<br>
                        2. Or try a different card / PayPal balance.<br>
                        3. Or call us at <a href="tel:+17082339508" style="color: var(--color-gold, #d4af37); font-weight: 700; text-decoration: underline;">(708) 233-9508</a> to pay via <strong>Zelle &amp; save the 3% card fee</strong>.
                    </div>
                    ${extraDetail ? `<p style="margin: 0; font-size: 0.8rem; color: #a1a1aa;">Bank response: ${String(extraDetail).replace(/</g, '&lt;')}</p>` : ''}
                </div>
            </div>
        `;

        const anchor = document.getElementById('applepay-section') || document.getElementById('paypal-button-container');
        if (anchor && anchor.parentNode) {
            anchor.parentNode.insertBefore(banner, anchor);
            banner.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
            alert('Payment Declined by Your Bank: Your card was not charged. Because jewelry purchases are high-value, banks often block them automatically — please check your phone for a text/alert from your bank, approve it, and try again, or call (708) 233-9508 for Zelle.');
        }
    }

    // --- PAYPAL INTEGRATION ---
    window.forcePayPalRefresh = function () {
        if (!window.paypal) {
            console.log("PayPal SDK not loaded yet.");
            return;
        }

        const container = document.getElementById('paypal-button-container');
        if (!container) return;
        container.innerHTML = '';

        const resetBtn = document.getElementById('reset-paypal-container');
        if (resetBtn) resetBtn.style.display = 'none';

        window.paypal.Buttons({
            onClick: function (data, actions) {
                saveCustomerInfo();
                const form = document.getElementById('checkout-form');
                const policyAgreement = document.getElementById('policy-agreement');
                if (form && !form.checkValidity()) {
                    form.reportValidity();
                    return actions.reject();
                }
                if (policyAgreement && !policyAgreement.checked) {
                    policyAgreement.reportValidity();
                    return actions.reject();
                }
                return actions.resolve();
            },
            onCancel: function (data) {
                // Do nothing
            },
            createOrder: function (data, actions) {
                const form = document.getElementById('checkout-form');
                if (form && !form.checkValidity()) return false;

                const checkoutData = getCheckoutData();
                const cust = saveCustomerInfo();

                const firstName = cust.firstName || document.querySelector('input[name="firstName"]')?.value || '';
                const lastName = cust.lastName || document.querySelector('input[name="lastName"]')?.value || '';
                const email = cust.email || document.querySelector('input[name="email"]')?.value || '';
                const address = cust.address || document.querySelector('input[name="address"]')?.value || '';
                const city = cust.city || document.querySelector('input[name="city"]')?.value || '';
                const zip = cust.zip || document.querySelector('input[name="zip"]')?.value || '';
                const stateVal = cust.state || document.querySelector('select[name="state"]')?.value || '';
                const countryVal = cust.country || document.querySelector('select[name="country"]')?.value || 'US';

                const cleanState = (stateVal && stateVal !== 'OTHER' && stateVal.length === 2) ? stateVal.toUpperCase() : 'IL';
                const cleanCountry = (countryVal && countryVal !== 'OTHER' && countryVal.length === 2) ? countryVal.toUpperCase() : 'US';

                const summaryDesc = checkoutData.paypalItems.map(i => i.name + ' (' + i.sku + ')').join(', ').substring(0, 120) || 'Jewelry Purchase';
                const primarySku = checkoutData.paypalItems[0]?.sku || 'JEWELRY-1';
                const generatedInvoiceId = 'INV-' + Math.floor(100000 + Math.random() * 900000);

                return actions.order.create({
                    intent: 'AUTHORIZE',
                    application_context: {
                        shipping_preference: 'SET_PROVIDED_ADDRESS',
                        user_action: 'PAY_NOW'
                    },
                    payer: {
                        name: { given_name: firstName || 'Valued', surname: lastName || 'Customer' },
                        ...(email && email.includes('@') ? { email_address: email.trim() } : {})
                    },
                    purchase_units: [{
                        invoice_id: generatedInvoiceId,
                        custom_id: primarySku,
                        description: summaryDesc,
                        amount: {
                            currency_code: 'USD',
                            value: checkoutData.exactGrandTotal,
                            breakdown: {
                                item_total: { currency_code: 'USD', value: checkoutData.itemTotalNum.toFixed(2) },
                                shipping: { currency_code: 'USD', value: checkoutData.shippingNum.toFixed(2) },
                                tax_total: { currency_code: 'USD', value: checkoutData.taxNum.toFixed(2) },
                                handling: { currency_code: 'USD', value: checkoutData.handlingNum.toFixed(2) }
                            }
                        },
                        items: checkoutData.paypalItems,
                        shipping: {
                            name: { full_name: (firstName + " " + lastName).trim() || 'Customer' },
                            address: {
                                address_line_1: address || '123 Main St',
                                admin_area_2: city || 'Bridgeview',
                                admin_area_1: cleanState,
                                postal_code: zip ? zip.replace(/[^0-9]/g, '') : '60455',
                                country_code: cleanCountry
                            }
                        }
                    }]
                });
            },
            onApprove: function (data, actions) {
                clearPaymentDeclinedBanner();
                return actions.order.authorize().then(function (details) {
                    console.log('PayPal Authorization Response:', details);
                    const authObj = details.purchase_units?.[0]?.payments?.authorizations?.[0];
                    const authStatus = String(authObj?.status || '').toUpperCase();
                    if (!authObj || (authStatus !== 'CREATED' && authStatus !== 'PENDING')) {
                        const reason = authObj?.processor_response?.response_code || authObj?.status_details?.reason || authStatus || 'DECLINED';
                        console.warn('PayPal payment declined / not authorized:', reason, details);
                        showPaymentDeclinedBanner(reason);
                        return;
                    }
                    const orderId = authObj.id || details.id || Math.floor(100000 + Math.random() * 900000);
                    const checkoutData = getCheckoutData();

                    const currentCust = saveCustomerInfo();
                    let savedCust = {};
                    try {
                        savedCust = JSON.parse(localStorage.getItem('alquds_customer_info') || '{}');
                    } catch (e) {}

                    const finalEmail = currentCust.email || savedCust.email || details.payer?.email_address || 'jerusalemjewelry@yahoo.com';
                    const finalFirstName = currentCust.firstName || savedCust.firstName || details.payer?.name?.given_name || 'Valued';
                    const finalLastName = currentCust.lastName || savedCust.lastName || details.payer?.name?.surname || 'Customer';
                    const finalName = (finalFirstName + ' ' + finalLastName).trim();

                    localStorage.setItem('alquds_latest_order', JSON.stringify({
                        id: orderId,
                        orderId: details.id,
                        method: 'PayPal/Credit Card',
                        status: 'Authorized (Pending Capture)',
                        details: details
                    }));

                    const emailPayload = {
                        customerEmail: finalEmail,
                        customerName: finalName,
                        orderNumber: orderId,
                        paymentMethod: 'PayPal / Credit Card',
                        subtotal: checkoutData.itemTotalNum.toFixed(2),
                        shippingCost: checkoutData.shippingNum.toFixed(2),
                        taxAmount: checkoutData.taxNum.toFixed(2),
                        handlingFee: checkoutData.handlingNum.toFixed(2),
                        total: details.purchase_units?.[0]?.amount?.value || checkoutData.exactGrandTotal,
                        cartItems: checkoutData.cart,
                        shippingAddress: {
                            name: finalName,
                            address: currentCust.address || savedCust.address || details.purchase_units?.[0]?.shipping?.address?.address_line_1 || '',
                            city: currentCust.city || savedCust.city || details.purchase_units?.[0]?.shipping?.address?.admin_area_2 || '',
                            state: currentCust.state || savedCust.state || details.purchase_units?.[0]?.shipping?.address?.admin_area_1 || '',
                            zip: currentCust.zip || savedCust.zip || details.purchase_units?.[0]?.shipping?.address?.postal_code || '',
                            country: currentCust.country || savedCust.country || details.purchase_units?.[0]?.shipping?.address?.country_code || 'US',
                            phone: currentCust.phone || savedCust.phone || 'Not provided'
                        }
                    };

                    localStorage.setItem('alquds_latest_email_payload', JSON.stringify(emailPayload));

                    fetch('/.netlify/functions/send-order-email', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        keepalive: true,
                        body: JSON.stringify(emailPayload)
                    }).then(r => {
                        if (!r.ok) throw new Error('HTTP ' + r.status);
                        return r.json();
                    }).then(resData => {
                        console.log('Email Dispatch Success:', resData);
                        if (resData.customerEmailSent || resData.adminEmailSent) {
                            localStorage.setItem('alquds_email_sent_' + orderId, 'true');
                        }
                    }).catch(e => {
                        console.error('Email Dispatch Error:', e);
                    }).finally(() => {
                        localStorage.removeItem('alquds_cart');
                        window.location.href = '/order-confirmation.html?id=' + orderId + '&total=' + emailPayload.total + '&method=PayPal';
                    });
                }).catch(function (err) {
                    console.error('PayPal Authorization Error:', err);
                    showPaymentDeclinedBanner(err?.message || 'Authorization declined by bank');
                });
            },
            onError: function (err) {
                console.error('PayPal Error:', err);
                alert('Payment Processing Error: ' + (err.message || 'There was an issue processing your payment with PayPal. Please check your card details and address, or try again.'));
            }
        }).render('#paypal-button-container');
    };

    // Run the integration on initial load
    window.forcePayPalRefresh();

    // --- PAYPAL APPLE PAY INTEGRATION (Authorize & Capture -> Accept / Void in PayPal) ---
    async function initPayPalApplePay() {
        const section = document.getElementById('applepay-section');
        const btnContainer = document.getElementById('applepay-button-container');
        if (!section || !btnContainer) return;

        if (!window.ApplePaySession || !window.ApplePaySession.canMakePayments()) return;
        if (!window.paypal || typeof window.paypal.Applepay !== 'function') return;

        try {
            const applepay = window.paypal.Applepay();
            const applepayConfig = await applepay.config();
            if (!applepayConfig || !applepayConfig.isEligible) return;

            btnContainer.innerHTML = '<apple-pay-button id="alquds-apple-pay-btn" buttonstyle="black" type="buy" locale="en" style="--apple-pay-button-width: 100%; --apple-pay-button-height: 48px; --apple-pay-button-border-radius: 6px; display: block; cursor: pointer;"></apple-pay-button>';
            section.style.display = 'block';

            const applePayBtn = document.getElementById('alquds-apple-pay-btn');
            if (!applePayBtn) return;

            applePayBtn.addEventListener('click', function () {
                saveCustomerInfo();
                const form = document.getElementById('checkout-form');
                const policyAgreement = document.getElementById('policy-agreement');
                if (form && !form.checkValidity()) {
                    form.reportValidity();
                    return;
                }
                if (policyAgreement && !policyAgreement.checked) {
                    policyAgreement.reportValidity();
                    return;
                }

                const checkoutData = getCheckoutData();
                const cust = saveCustomerInfo();

                const paymentRequest = {
                    countryCode: applepayConfig.countryCode || 'US',
                    currencyCode: applepayConfig.currencyCode || 'USD',
                    merchantCapabilities: applepayConfig.merchantCapabilities || ['supports3DS'],
                    supportedNetworks: applepayConfig.supportedNetworks || ['visa', 'masterCard', 'amex', 'discover'],
                    requiredBillingContactFields: ['name', 'postalAddress'],
                    total: {
                        label: 'Alquds Jewelry',
                        amount: checkoutData.exactGrandTotal,
                        type: 'final'
                    }
                };

                const session = new window.ApplePaySession(4, paymentRequest);

                session.onvalidatemerchant = function (event) {
                    applepay.validateMerchant({
                        validationUrl: event.validationURL,
                        displayName: 'Alquds Jewelry'
                    }).then(function (validateResult) {
                        session.completeMerchantValidation(validateResult.merchantSession);
                    }).catch(function (err) {
                        console.error('Apple Pay merchant validation failed:', err);
                        session.abort();
                    });
                };

                session.onpaymentauthorized = async function (event) {
                    try {
                        const firstName = cust.firstName || document.querySelector('input[name="firstName"]')?.value || '';
                        const lastName = cust.lastName || document.querySelector('input[name="lastName"]')?.value || '';
                        const email = cust.email || document.querySelector('input[name="email"]')?.value || '';
                        const address = cust.address || document.querySelector('input[name="address"]')?.value || '';
                        const city = cust.city || document.querySelector('input[name="city"]')?.value || '';
                        const zip = cust.zip || document.querySelector('input[name="zip"]')?.value || '';
                        const stateVal = cust.state || document.querySelector('select[name="state"]')?.value || '';
                        const countryVal = cust.country || document.querySelector('select[name="country"]')?.value || 'US';

                        const cleanState = (stateVal && stateVal !== 'OTHER' && stateVal.length === 2) ? stateVal.toUpperCase() : 'IL';
                        const cleanCountry = (countryVal && countryVal !== 'OTHER' && countryVal.length === 2) ? countryVal.toUpperCase() : 'US';
                        const summaryDesc = checkoutData.paypalItems.map(i => i.name + ' (' + i.sku + ')').join(', ').substring(0, 120) || 'Jewelry Purchase';
                        const primarySku = checkoutData.paypalItems[0]?.sku || 'JEWELRY-1';
                        const generatedInvoiceId = 'INV-' + Math.floor(100000 + Math.random() * 900000);

                        const createRes = await fetch('/.netlify/functions/paypal-create-order', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                application_context: {
                                    shipping_preference: 'SET_PROVIDED_ADDRESS'
                                },
                                purchase_units: [{
                                    invoice_id: generatedInvoiceId,
                                    custom_id: primarySku,
                                    description: summaryDesc,
                                    amount: {
                                        currency_code: 'USD',
                                        value: checkoutData.exactGrandTotal,
                                        breakdown: {
                                            item_total: { currency_code: 'USD', value: checkoutData.itemTotalNum.toFixed(2) },
                                            shipping: { currency_code: 'USD', value: checkoutData.shippingNum.toFixed(2) },
                                            tax_total: { currency_code: 'USD', value: checkoutData.taxNum.toFixed(2) },
                                            handling: { currency_code: 'USD', value: checkoutData.handlingNum.toFixed(2) }
                                        }
                                    },
                                    items: checkoutData.paypalItems,
                                    shipping: {
                                        name: { full_name: (firstName + ' ' + lastName).trim() || 'Customer' },
                                        address: {
                                            address_line_1: address || '123 Main St',
                                            admin_area_2: city || 'Bridgeview',
                                            admin_area_1: cleanState,
                                            postal_code: zip ? zip.replace(/[^0-9]/g, '') : '60455',
                                            country_code: cleanCountry
                                        }
                                    }
                                }]
                            })
                        });

                        const createdOrder = await createRes.json();
                        if (!createRes.ok || !createdOrder.id) {
                            throw new Error(createdOrder.error || 'Could not create Apple Pay order.');
                        }

                        await applepay.confirmOrder({
                            orderId: createdOrder.id,
                            token: event.payment.token,
                            billingContact: event.payment.billingContact
                        });

                        const authRes = await fetch('/.netlify/functions/paypal-authorize-order', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ orderId: createdOrder.id })
                        });
                        const authData = await authRes.json();
                        const authStatus = String(authData.status || '').toUpperCase();
                        if (!authRes.ok || authData.declined || !authData.approved || (authStatus !== 'CREATED' && authStatus !== 'PENDING')) {
                            const declineDetail = authData.processorCode || authData.statusReason || authStatus || 'Card declined by bank';
                            console.warn('Apple Pay authorization declined by bank:', authData);
                            session.completePayment(window.ApplePaySession.STATUS_FAILURE);
                            showPaymentDeclinedBanner(declineDetail);
                            return;
                        }

                        clearPaymentDeclinedBanner();
                        const orderId = authData.authorizationId || createdOrder.id;
                        session.completePayment(window.ApplePaySession.STATUS_SUCCESS);

                        const finalName = (firstName + ' ' + lastName).trim() || 'Valued Customer';
                        const finalEmail = email || 'jerusalemjewelry@yahoo.com';

                        localStorage.setItem('alquds_latest_order', JSON.stringify({
                            id: orderId,
                            orderId: createdOrder.id,
                            method: 'Apple Pay (PayPal)',
                            status: 'Authorized (Pending Capture)',
                            details: authData.details
                        }));

                        const emailPayload = {
                            customerEmail: finalEmail,
                            customerName: finalName,
                            orderNumber: orderId,
                            paymentMethod: 'Apple Pay (PayPal)',
                            subtotal: checkoutData.itemTotalNum.toFixed(2),
                            shippingCost: checkoutData.shippingNum.toFixed(2),
                            taxAmount: checkoutData.taxNum.toFixed(2),
                            handlingFee: checkoutData.handlingNum.toFixed(2),
                            total: checkoutData.exactGrandTotal,
                            cartItems: checkoutData.cart,
                            shippingAddress: {
                                name: finalName,
                                address: address,
                                city: city,
                                state: stateVal,
                                zip: zip,
                                country: countryVal,
                                phone: cust.phone || 'Not provided'
                            }
                        };

                        localStorage.setItem('alquds_latest_email_payload', JSON.stringify(emailPayload));

                        fetch('/.netlify/functions/send-order-email', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            keepalive: true,
                            body: JSON.stringify(emailPayload)
                        }).then(r => r.ok ? r.json() : null).then(resData => {
                            if (resData && (resData.customerEmailSent || resData.adminEmailSent)) {
                                localStorage.setItem('alquds_email_sent_' + orderId, 'true');
                            }
                        }).catch(() => {}).finally(() => {
                            localStorage.removeItem('alquds_cart');
                            window.location.href = '/order-confirmation.html?id=' + encodeURIComponent(orderId) + '&total=' + encodeURIComponent(emailPayload.total) + '&method=Apple%20Pay';
                        });
                    } catch (err) {
                        console.error('Apple Pay authorization failed:', err);
                        session.completePayment(window.ApplePaySession.STATUS_FAILURE);
                        showPaymentDeclinedBanner(err?.message || 'Card declined by bank');
                    }
                };

                session.oncancel = function () {
                    console.log('Apple Pay session cancelled by user.');
                };

                session.begin();
            });
        } catch (err) {
            console.log('Apple Pay not available on this device/domain yet:', err);
        }
    }

    initPayPalApplePay();
}
