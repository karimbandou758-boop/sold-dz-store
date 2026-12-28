(() => {
  const CATALOG = window.STORE_CATALOG;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  let ordersCache = [];
  let configCache = {};

  function formatDzd(n) {
    return `${Number(n || 0).toLocaleString('en-US')} دج`;
  }

  // Tabs
  $$('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.dataset.tab;
      $('#tabOrders').hidden = target !== 'orders';
      $('#tabSettings').hidden = target !== 'settings';
    });
  });

  async function loadOrders() {
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      ordersCache = data.orders || [];
      renderStats();
      renderOrdersTable();
    } catch (err) {
      $('#ordersTableBody').innerHTML = `<tr><td colspan="7">تعذر تحميل الطلبات: ${err.message}</td></tr>`;
    }
  }

  function renderStats() {
    $('#statTotal').textContent = ordersCache.length;
    $('#statNew').textContent = ordersCache.filter((o) => o.status === 'new').length;
    $('#statActive').textContent = ordersCache.filter((o) => o.status === 'confirmed' || o.status === 'shipping').length;
    const rev = ordersCache
      .filter((o) => o.status !== 'cancelled')
      .reduce((s, o) => s + Number(o.total || 0), 0);
    $('#statRevenue').textContent = formatDzd(rev);
  }

  function renderOrdersTable() {
    const q = $('#searchOrderInput').value.trim().toLowerCase();
    const st = $('#statusFilterSelect').value;

    const filtered = ordersCache.filter((o) => {
      if (st !== 'all' && o.status !== st) return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        o.fullName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.wilayaName.toLowerCase().includes(q)
      );
    });

    const tbody = $('#ordersTableBody');
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:2rem;">لا توجد طلبات مطابقة حالياً.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map((o) => {
        const dt = new Date(o.createdAt).toLocaleString('ar-DZ', { dateStyle: 'short', timeStyle: 'short' });
        const waPhone = String(o.phone || '').replace(/^0/, '213').replace(/\D/g, '');
        const waConfirm = encodeURIComponent(`مرحباً ${o.fullName}، نؤكد معك طلبك رقم ${o.orderId} من متجرنا. هل المعلومات صحيحة للتوصيل إلى ${o.wilayaName} (${o.commune})؟`);
        const itemsHtml = (o.items || [])
          .map((it) => `<div>• ${it.productName} (${it.colorName} | ${it.size}) × ${it.qty}</div>`)
          .join('');

        return `
        <tr>
          <td>
            <strong dir="ltr">${o.orderId}</strong><br />
            <small style="color:var(--muted);">${dt}</small>
          </td>
          <td>
            <strong>${o.fullName}</strong><br />
            <a href="tel:${o.phone}" dir="ltr">${o.phone}</a><br />
            <a href="https://wa.me/${waPhone}?text=${waConfirm}" target="_blank" class="wa-mini">تأكيد واتساب</a>
          </td>
          <td>
            <strong>${o.wilayaCode} - ${o.wilayaName}</strong><br />
            <span>${o.commune}</span><br />
            <small style="color:var(--emerald);font-weight:700;">${o.deliveryType === 'desk' ? 'للمكتب (Stop Desk)' : 'للمنزل'}</small>
          </td>
          <td>
            ${itemsHtml}
            ${o.notes ? `<small style="color:var(--muted);">ملاحظة: ${o.notes}</small>` : ''}
          </td>
          <td>
            <strong>${formatDzd(o.total)}</strong><br />
            <small style="color:var(--muted);">توصيل: ${o.shippingFee === 0 ? 'مجاني' : formatDzd(o.shippingFee)}</small>
          </td>
          <td>
            <select class="status-select" data-id="${o.orderId}">
              <option value="new" ${o.status === 'new' ? 'selected' : ''}>جديد</option>
              <option value="confirmed" ${o.status === 'confirmed' ? 'selected' : ''}>مؤكد</option>
              <option value="shipping" ${o.status === 'shipping' ? 'selected' : ''}>قيد التوصيل</option>
              <option value="delivered" ${o.status === 'delivered' ? 'selected' : ''}>تم التسليم</option>
              <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>ملغى</option>
            </select>
          </td>
          <td>
            <button type="button" class="del-btn" data-del="${o.orderId}">حذف</button>
          </td>
        </tr>`;
      })
      .join('');
  }

  async function loadConfig() {
    const res = await fetch('/api/merchant/config');
    configCache = await res.json();

    $('#cfgStoreName').value = configCache.storeName || '';
    $('#cfgStoreEn').value = configCache.storeBrandEn || '';
    $('#cfgWhatsapp').value = configCache.whatsappNumber || '';
    $('#cfgAnnouncement').value = configCache.announcement || '';
    $('#cfgDisc2').value = configCache.bundleDiscounts?.twoItemsPercent ?? 10;
    $('#cfgDisc3').value = configCache.bundleDiscounts?.threePlusPercent ?? 15;
    $('#cfgSheetWebhook').value = configCache.integrations?.googleSheetWebhook || '';
    $('#cfgMetaPixel').value = configCache.integrations?.metaPixelId || '';
    $('#cfgTgToken').value = configCache.integrations?.telegramBotToken || '';
    $('#cfgTgChat').value = configCache.integrations?.telegramChatId || '';

    const grid = $('#priceEditGrid');
    grid.innerHTML = CATALOG.products
      .map((p) => {
        const cur = configCache.productPrices?.[p.id] || { price: p.price, oldPrice: p.oldPrice };
        return `
        <div class="price-box">
          <h4>${p.name}</h4>
          <div class="field">
            <label>السعر الحالي (دج)</label>
            <input type="number" data-price-id="${p.id}" value="${cur.price}" />
          </div>
          <div class="field" style="margin-bottom:0;">
            <label>السعر قبل التخفيض (دج)</label>
            <input type="number" data-oldprice-id="${p.id}" value="${cur.oldPrice}" />
          </div>
        </div>`;
      })
      .join('');
  }

  $('#ordersTableBody').addEventListener('change', async (e) => {
    const sel = e.target.closest('.status-select');
    if (!sel) return;
    const id = sel.dataset.id;
    await fetch(`/api/orders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: sel.value })
    });
    await loadOrders();
  });

  $('#ordersTableBody').addEventListener('click', async (e) => {
    const btn = e.target.closest('.del-btn');
    if (!btn) return;
    const id = btn.dataset.del;
    await fetch(`/api/orders/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await loadOrders();
  });

  $('#searchOrderInput').addEventListener('input', renderOrdersTable);
  $('#statusFilterSelect').addEventListener('change', renderOrdersTable);
  $('#refreshOrdersBtn').addEventListener('click', loadOrders);

  $('#merchantConfigForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const productPrices = {};
    CATALOG.products.forEach((p) => {
      const priceEl = document.querySelector(`[data-price-id="${p.id}"]`);
      const oldEl = document.querySelector(`[data-oldprice-id="${p.id}"]`);
      productPrices[p.id] = {
        price: Number(priceEl.value) || p.price,
        oldPrice: Number(oldEl.value) || p.oldPrice,
        inStock: true
      };
    });

    const payload = {
      storeName: $('#cfgStoreName').value.trim(),
      storeBrandEn: $('#cfgStoreEn').value.trim(),
      whatsappNumber: $('#cfgWhatsapp').value.trim(),
      announcement: $('#cfgAnnouncement').value.trim(),
      bundleDiscounts: {
        twoItemsPercent: Number($('#cfgDisc2').value) || 10,
        threePlusPercent: Number($('#cfgDisc3').value) || 15
      },
      productPrices,
      integrations: {
        googleSheetWebhook: $('#cfgSheetWebhook').value.trim(),
        metaPixelId: $('#cfgMetaPixel').value.trim(),
        telegramBotToken: $('#cfgTgToken').value.trim(),
        telegramChatId: $('#cfgTgChat').value.trim()
      }
    };

    const res = await fetch('/api/merchant/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      $('#settingsSavedBanner').hidden = false;
      setTimeout(() => ($('#settingsSavedBanner').hidden = true), 3500);
    }
  });

  loadOrders();
  loadConfig();
})();
