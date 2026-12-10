// New sale page: cart in the browser, prices re-checked on the server.
(() => {
    const items = new Map();
    document.querySelectorAll('#item-data span').forEach((el) => {
        items.set(el.dataset.id, {
            id: el.dataset.id,
            code: el.dataset.code,
            description: el.dataset.description,
            pack: el.dataset.pack || '',
            price: Number(el.dataset.price),
            stock: Number(el.dataset.stock),
        });
    });

    const cart = new Map(); // itemId -> { item, qty, discount }

    const $ = (id) => document.getElementById(id);
    const search = $('item-search');
    const qtyInput = $('item-qty');
    const discountInput = $('item-discount');
    const addError = $('add-error');
    const hint = $('item-hint');

    const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
    const fmt = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    function findItem(text) {
        const value = text.trim().toLowerCase();
        if (!value) return null;
        const code = value.split(' — ')[0];
        for (const item of items.values()) {
            if (item.code.toLowerCase() === code) return item;
        }
        const byName = [...items.values()].filter((i) => i.description.toLowerCase() === value);
        return byName.length === 1 ? byName[0] : null;
    }

    function lineTotals(line) {
        const gross = round2(line.item.price * line.qty);
        const discount = round2(gross * line.discount / 100);
        return { gross, discount, total: round2(gross - discount) };
    }

    function render() {
        const body = $('cart-body');
        body.innerHTML = '';
        let subtotal = 0, discount = 0, units = 0;

        for (const line of cart.values()) {
            const t = lineTotals(line);
            subtotal += t.gross; discount += t.discount; units += line.qty;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><div class="fw-medium"></div><div class="stock-hint"></div></td>
                <td class="text-end money">${fmt(line.item.price)}</td>
                <td><input type="number" class="form-control form-control-sm" min="1" step="1" data-field="qty"></td>
                <td><input type="number" class="form-control form-control-sm" min="0" max="100" step="0.5" data-field="discount"></td>
                <td class="text-end money fw-semibold">${fmt(t.total)}</td>
                <td class="text-end"><button type="button" class="btn btn-sm btn-outline-danger btn-icon" title="Remove"><i class="bi bi-x-lg"></i></button></td>`;
            // Text goes in via textContent so item names can't inject HTML.
            tr.querySelector('.fw-medium').textContent = line.item.description;
            tr.querySelector('.stock-hint').textContent = `${line.item.code}${line.item.pack ? ' · ' + line.item.pack : ''} · ${line.item.stock} in stock`;
            const qty = tr.querySelector('[data-field=qty]');
            qty.value = line.qty;
            qty.max = line.item.stock;
            const disc = tr.querySelector('[data-field=discount]');
            disc.value = line.discount;

            qty.addEventListener('change', () => {
                const v = Math.floor(Number(qty.value));
                line.qty = Math.min(Math.max(v || 1, 1), line.item.stock);
                render();
            });
            disc.addEventListener('change', () => {
                line.discount = Math.min(Math.max(Number(disc.value) || 0, 0), 100);
                render();
            });
            tr.querySelector('button').addEventListener('click', () => {
                cart.delete(line.item.id);
                render();
            });
            body.appendChild(tr);
        }

        const empty = cart.size === 0;
        $('cart-empty').hidden = !empty;
        $('cart-table').hidden = empty;
        $('place-order').disabled = empty;
        $('cart-count').textContent = empty ? '' : `${units} unit(s)`;
        $('t-subtotal').textContent = fmt(subtotal);
        $('t-discount').textContent = '-' + fmt(discount);
        $('t-total').textContent = fmt(round2(subtotal - discount));
    }

    function addLine(item, qty, discount) {
        const existing = cart.get(item.id);
        const newQty = (existing ? existing.qty : 0) + qty;
        if (newQty > item.stock) {
            return `Only ${item.stock} of ${item.description} in stock` + (existing ? ` (${existing.qty} already in cart).` : '.');
        }
        if (existing) {
            existing.qty = newQty;
            existing.discount = discount;
        } else {
            cart.set(item.id, { item, qty, discount });
        }
        return null;
    }

    function addFromInputs() {
        addError.textContent = '';
        const item = findItem(search.value);
        const qty = Math.floor(Number(qtyInput.value));
        const discount = Number(discountInput.value);

        if (!item) { addError.textContent = 'Pick an item from the list or type its exact code.'; search.focus(); return; }
        if (!(qty >= 1)) { addError.textContent = 'Quantity must be at least 1.'; qtyInput.focus(); return; }
        if (!(discount >= 0 && discount <= 100)) { addError.textContent = 'Discount must be between 0 and 100%.'; discountInput.focus(); return; }

        const problem = addLine(item, qty, discount);
        if (problem) { addError.textContent = problem; return; }

        search.value = ''; qtyInput.value = 1; discountInput.value = 0; hint.innerHTML = '&nbsp;';
        render();
        search.focus();
    }

    search.addEventListener('input', () => {
        const item = findItem(search.value);
        hint.textContent = item
            ? `${item.description}${item.pack ? ' (' + item.pack + ')' : ''} · ${fmt(item.price)} · ${item.stock} in stock`
            : ' ';
    });
    $('add-item').addEventListener('click', addFromInputs);
    [search, qtyInput, discountInput].forEach((el) => el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addFromInputs(); }
    }));

    // Turn the cart into lines[0].itemId=... fields just before submitting.
    $('order-form').addEventListener('submit', (e) => {
        if (cart.size === 0) { e.preventDefault(); return; }
        const holder = $('cart-inputs');
        holder.innerHTML = '';
        let i = 0;
        for (const line of cart.values()) {
            for (const [name, value] of [['itemId', line.item.id], ['quantity', line.qty], ['discountPercent', line.discount]]) {
                const input = document.createElement('input');
                input.type = 'hidden';
                input.name = `lines[${i}].${name}`;
                input.value = value;
                holder.appendChild(input);
            }
            i++;
        }
        $('place-order').disabled = true;
    });

    // Restore the cart after a server-side error.
    document.querySelectorAll('#cart-initial span').forEach((el) => {
        const item = items.get(el.dataset.itemId);
        if (item) {
            cart.set(item.id, {
                item,
                qty: Number(el.dataset.qty) || 1,
                discount: Number(el.dataset.discount) || 0,
            });
        }
    });
    render();
})();
