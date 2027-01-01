(() => {
  const CATALOG = window.STORE_CATALOG;
  if (!CATALOG) return;

  const STORAGE_CART_KEY = 'maison_elite_cart_v1';
  const STORAGE_LOCAL_ORDERS_KEY = 'maison_elite_local_orders_v1';

  const state = {
    config: {
      storeName: 'SOLD DZ',
      storeBrandEn: 'BOUTIQUE · BOUMERDES',
      whatsappNumber: '213561232801',
      announcement: '',
      freeShippingMinItems: 3,
      bundleDiscounts: { twoItemsPercent: 10, threePlusPercent: 15 },
      productPrices: {}
    },
    activeCategory: 'all',
    cardSelections: {}, // productId -> { variantId, size }
    checkoutMode: 'quick', // 'quick' | 'cart'
    builder: {
      productId: CATALOG.products[0].id,
      variantId: CATALOG.products[0].variants[0].id,
      size: 'L',
      qty: 1
    },
    quickView: {
      productId: null,
      variantId: null,
      size: 'L'
    },
    cart: [],
    recommendedSize: 'L',
    fitPref: 'regular'
  };

  // Helper utilities
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function formatDzd(amount) {
    return `${Number(amount || 0).toLocaleString('en-US')} دج`;
  }

  function getProduct(id) {
    const base = CATALOG.products.find((p) => p.id === id) || CATALOG.products[0];
    const override = state.config.productPrices?.[base.id];
    if (!override) return base;
    return {
      ...base,
      price: Number(override.price) || base.price,
      oldPrice: Number(override.oldPrice) || base.oldPrice,
      inStock: override.inStock !== false
    };
  }

  function getVariant(product, variantId) {
    return product.variants.find((v) => v.id === variantId) || product.variants[0];
  }

  function showToast(message) {
    const el = $('#toastMsg');
    el.textContent = message;
    el.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      el.hidden = true;
    }, 3000);
  }

  function normalizePhone(phone) {
    return String(phone || '').replace(/[\s\-().]/g, '');
  }

  function isValidDzPhone(phone) {
    return /^(0|\+?213)(5|6|7)\d{8}$/.test(normalizePhone(phone));
  }

  function loadCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_CART_KEY) || '[]');
      state.cart = Array.isArray(saved) ? saved : [];
    } catch {
      state.cart = [];
    }
  }

  function saveCart() {
    localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(state.cart));
    updateCartUI();
  }

  function trackPixel(event, data = {}) {
    if (typeof window.fbq === 'function') {
      try {
        window.fbq('track', event, data);
      } catch {
        // ignore ad-blocker errors
      }
    }
  }

  function syncBodyScroll() {
    const anyOpen = ['#quickViewModal', '#cartDrawerBackdrop', '#confirmationModal', '#trackModal'].some((sel) => {
      const el = $(sel);
      return el && !el.hidden;
    });
    document.body.style.overflow = anyOpen ? 'hidden' : '';
  }

  function openModal(sel) {
    const el = $(sel);
    if (!el) return;
    el.hidden = false;
    syncBodyScroll();
  }

  function closeModal(sel) {
    const el = $(sel);
    if (!el) return;
    el.hidden = true;
    syncBodyScroll();
  }

  function closeAllModals() {
    ['#quickViewModal', '#cartDrawerBackdrop', '#confirmationModal', '#trackModal'].forEach((sel) => {
      const el = $(sel);
      if (el) el.hidden = true;
    });
    syncBodyScroll();
  }

  function addToCart(productId, variantId, size, qty = 1) {
    const prod = getProduct(productId);
    const variant = getVariant(prod, variantId);
    const existing = state.cart.find(
      (i) => i.productId === prod.id && i.variantId === variant.id && i.size === size
    );
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        productId: prod.id,
        productName: prod.name,
        variantId: variant.id,
        colorName: variant.name,
        image: variant.image,
        size,
        unitPrice: prod.price,
        qty
      });
    }
    trackPixel('AddToCart', {
      content_ids: [prod.id],
      content_name: prod.name,
      content_type: 'product',
      value: Number(prod.price) * Number(qty),
      currency: 'DZD'
    });
    saveCart();
  }

  function computeDiscountAndShipping(items, wilayaCode, deliveryType) {
    const totalQty = items.reduce((s, it) => s + Number(it.qty || 1), 0);
    const subtotal = items.reduce((s, it) => s + Number(it.unitPrice) * Number(it.qty || 1), 0);

    let discountPct = 0;
    const discCfg = state.config.bundleDiscounts || { twoItemsPercent: 10, threePlusPercent: 15 };
    const freeMin = Number(state.config.freeShippingMinItems) || 3;

    if (totalQty >= freeMin) {
      discountPct = Number(discCfg.threePlusPercent) || 15;
    } else if (totalQty === 2) {
      discountPct = Number(discCfg.twoItemsPercent) || 10;
    }

    const discount = Math.round((subtotal * discountPct) / 100);
    const wilaya = CATALOG.wilayas.find((w) => w.code === wilayaCode);

    let shippingFee = 0;
    let isFreeShipping = totalQty >= freeMin;

    if (wilaya) {
      shippingFee = isFreeShipping ? 0 : deliveryType === 'desk' ? wilaya.desk : wilaya.home;
    }

    const total = Math.max(0, subtotal - discount + shippingFee);
    return {
      totalQty,
      subtotal,
      discountPct,
      discount,
      shippingFee,
      isFreeShipping,
      hasWilaya: Boolean(wilaya),
      wilaya,
      total
    };
  }

  // Load Store Config from Backend (and ensure WhatsApp/links work on static hosts too)
  async function loadStoreConfig() {
    const isLocalBackend = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    const applyWhatsApp = (num) => {
      if (!num) return;
      const cleanWa = String(num).replace(/\D/g, '');
      const url = `https://wa.me/${cleanWa}?text=${encodeURIComponent('مرحباً، أود الاستفسار عن التشكيلة الشتوية — SOLD DZ')}`;
      const link = $('#footerWhatsappLink');
      const floatBtn = $('#floatingWhatsappBtn');
      if (link) link.href = url;
      if (floatBtn) floatBtn.href = url;
    };

    applyWhatsApp(state.config.whatsappNumber || '213561232801');

    if (!isLocalBackend) {
      return;
    }

    try {
      const res = await fetch('/api/store-config');
      if (!res.ok) return;
      const cfg = await res.json();
      state.config = { ...state.config, ...cfg };

      if (cfg.storeName) {
        $('#headerStoreName').textContent = cfg.storeName;
        $('#footerStoreName').textContent = cfg.storeName;
        $('#copyrightStoreName').textContent = cfg.storeName;
        $('#confirmStoreName').textContent = cfg.storeName;
      }
      if (cfg.storeBrandEn) {
        $('#headerStoreEn').textContent = cfg.storeBrandEn;
      }
      if (cfg.announcement) {
        $('#announcementText').textContent = cfg.announcement;
      }
      if (cfg.whatsappNumber) {
        applyWhatsApp(cfg.whatsappNumber);
      }
    } catch {
      // Static fallback works smoothly with defaults
    }
  }

  // Hero Showcase Switcher
  function initHeroShowcase() {
    const thumbs = $$('#heroThumbs .hero-thumb');
    let currentIndex = 0;

    function selectHero(idx) {
      currentIndex = idx;
      thumbs.forEach((t, i) => t.classList.toggle('active', i === idx));
      const btn = thumbs[idx];
      if (!btn) return;
      const prod = getProduct(btn.dataset.product);
      const variant = getVariant(prod, btn.dataset.variant);

      $('#heroShowcaseImg').src = variant.image;
      $('#heroShowcaseImg').alt = `${prod.name} - ${variant.name}`;
      $('#heroShowcaseTag').textContent = btn.dataset.tag || prod.badge;
      $('#heroShowcaseTitle').textContent = prod.name;
      $('#heroShowcaseVariant').textContent = `${variant.name} • ${prod.fabric}`;
      $('#heroShowcasePrice').textContent = formatDzd(prod.price);
      $('#heroQuickSelectBtn').dataset.product = prod.id;
      $('#heroQuickSelectBtn').dataset.variant = variant.id;
    }

    thumbs.forEach((btn, idx) => {
      btn.addEventListener('click', () => selectHero(idx));
    });

    $('#heroQuickSelectBtn').addEventListener('click', (e) => {
      const pid = e.currentTarget.dataset.product || CATALOG.products[0].id;
      const vid = e.currentTarget.dataset.variant || CATALOG.products[0].variants[0].id;
      selectInBuilder(pid, vid);
      document.getElementById('order-now').scrollIntoView({ behavior: 'smooth' });
    });

    selectHero(0);
  }

  // Catalog Filters & Cards
  function initCatalog() {
    CATALOG.products.forEach((p) => {
      state.cardSelections[p.id] = {
        variantId: p.variants[0].id,
        size: 'L'
      };
    });

    const filterWrap = $('#categoryFilters');
    filterWrap.innerHTML = CATALOG.categories
      .map(
        (cat) =>
          `<button type="button" class="filter-pill ${cat.id === state.activeCategory ? 'active' : ''}" data-cat="${cat.id}" role="tab">${cat.label}</button>`
      )
      .join('');

    filterWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      state.activeCategory = btn.dataset.cat;
      $$('#categoryFilters .filter-pill').forEach((el) =>
        el.classList.toggle('active', el.dataset.cat === state.activeCategory)
      );
      renderProductsGrid();
    });

    renderProductsGrid();
  }

  function renderProductsGrid() {
    const grid = $('#productsGrid');
    const list = CATALOG.products
      .map((p) => getProduct(p.id))
      .filter((p) => state.activeCategory === 'all' || p.category === state.activeCategory);

    grid.innerHTML = list
      .map((prod) => {
        const sel = state.cardSelections[prod.id];
        const variant = getVariant(prod, sel.variantId);
        const savePct = Math.round(((prod.oldPrice - prod.price) / prod.oldPrice) * 100);

        const swatchesHtml = prod.variants
          .map(
            (v) =>
              `<button type="button" class="swatch-btn ${v.id === variant.id ? 'active' : ''}" style="background-color:${v.hex};" data-prod="${prod.id}" data-var="${v.id}" aria-label="${v.name}" title="${v.name}"></button>`
          )
          .join('');

        const sizesHtml = CATALOG.sizes
          .map(
            (sz) =>
              `<button type="button" class="card-size-pill ${sz === sel.size ? 'active' : ''}" data-prod="${prod.id}" data-size="${sz}">${sz}</button>`
          )
          .join('');

        const colorCountBadge =
          prod.variants.length > 1
            ? `<span class="color-count-chip">${prod.variants.length} ألوان</span>`
            : '';

        return `
        <article class="product-card" data-product-id="${prod.id}">
          <div class="product-media" data-action="quickview" data-prod="${prod.id}">
            <img src="${variant.image}" alt="${prod.name} - ${variant.name}" loading="lazy" />
            <span class="product-badge ${prod.badgeType}">${prod.badge}</span>
            <span class="discount-chip">-${savePct}%</span>
            ${colorCountBadge}
            <button type="button" class="quick-view-hover" data-action="quickview" data-prod="${prod.id}">معاينة كل الألوان والتفاصيل</button>
          </div>

          <div class="product-body">
            <div class="product-swatches-row">
              <div class="swatch-list">${swatchesHtml}</div>
              <span class="selected-color-text">${variant.name}</span>
            </div>

            <h3 class="product-title">${prod.name}</h3>
            <p class="product-fabric">${prod.fabric}</p>

            <div class="card-size-row">
              <span class="card-size-label">المقاس:</span>
              <div class="card-size-pills">${sizesHtml}</div>
            </div>

            <div class="product-price-row">
              <div class="price-group">
                <strong class="price-current">${formatDzd(prod.price)}</strong>
                <del class="price-old">${formatDzd(prod.oldPrice)}</del>
              </div>
              <div class="rating-inline"><span>★</span> ${prod.rating} (${prod.reviewsCount})</div>
            </div>

            <div class="product-actions">
              <button type="button" class="btn-primary" data-action="order" data-prod="${prod.id}">اطلب الآن</button>
              <button type="button" class="btn-secondary" data-action="addcart" data-prod="${prod.id}">+ للسلة</button>
            </div>
          </div>
        </article>`;
      })
      .join('');
  }

  function bindCatalogEvents() {
    $('#productsGrid').addEventListener('click', (e) => {
      const swatch = e.target.closest('.swatch-btn');
      if (swatch) {
        const pid = swatch.dataset.prod;
        const vid = swatch.dataset.var;
        state.cardSelections[pid].variantId = vid;
        renderProductsGrid();
        return;
      }

      const sizeBtn = e.target.closest('.card-size-pill');
      if (sizeBtn) {
        const pid = sizeBtn.dataset.prod;
        state.cardSelections[pid].size = sizeBtn.dataset.size;
        renderProductsGrid();
        return;
      }

      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;
      const pid = actionEl.dataset.prod;
      const action = actionEl.dataset.action;
      const sel = state.cardSelections[pid];

      if (action === 'quickview') {
        openQuickView(pid, sel.variantId, sel.size);
      } else if (action === 'order') {
        selectInBuilder(pid, sel.variantId, sel.size);
        document.getElementById('order-now').scrollIntoView({ behavior: 'smooth' });
      } else if (action === 'addcart') {
        addToCart(pid, sel.variantId, sel.size, 1);
        showToast('تمت إضافة القطعة إلى السلة بنجاح');
        openCartDrawer();
      }
    });
  }

  // Quick View Modal
  function openQuickView(productId, variantId, size = 'L') {
    state.quickView = { productId, variantId, size };
    renderQuickView();
    const prod = getProduct(productId);
    trackPixel('ViewContent', {
      content_ids: [prod.id],
      content_name: prod.name,
      content_type: 'product',
      value: Number(prod.price),
      currency: 'DZD'
    });
    openModal('#quickViewModal');
  }

  function renderQuickView() {
    const prod = getProduct(state.quickView.productId);
    const variant = getVariant(prod, state.quickView.variantId);
    const savePct = Math.round(((prod.oldPrice - prod.price) / prod.oldPrice) * 100);

    $('#qvMainImg').src = variant.image;
    $('#qvMainImg').alt = `${prod.name} - ${variant.name}`;
    $('#qvBadge').textContent = prod.badge;
    $('#qvTitle').textContent = prod.name;
    $('#qvSubtitle').textContent = prod.subtitle;
    $('#qvPrice').textContent = formatDzd(prod.price);
    $('#qvOldPrice').textContent = formatDzd(prod.oldPrice);
    $('#qvSavePct').textContent = `وفر ${savePct}%`;
    $('#qvDesc').textContent = prod.description;
    $('#qvHighlights').innerHTML = prod.highlights.map((h) => `<li>${h}</li>`).join('');
    $('#qvColorLabel').textContent = variant.name;

    $('#qvThumbs').innerHTML = prod.variants
      .map(
        (v) =>
          `<button type="button" class="qv-thumb ${v.id === variant.id ? 'active' : ''}" data-var="${v.id}"><img src="${v.image}" alt="${v.name}" /></button>`
      )
      .join('');

    $('#qvSwatches').innerHTML = prod.variants
      .map(
        (v) =>
          `<button type="button" class="builder-swatch ${v.id === variant.id ? 'active' : ''}" data-var="${v.id}"><span class="dot" style="background:${v.hex}"></span><span>${v.name}</span></button>`
      )
      .join('');

    $('#qvSizes').innerHTML = CATALOG.sizes
      .map(
        (sz) =>
          `<button type="button" class="size-pill ${sz === state.quickView.size ? 'active' : ''}" data-size="${sz}">${sz}</button>`
      )
      .join('');
  }

  function initQuickViewEvents() {
    $('#closeQuickViewBtn').addEventListener('click', () => closeModal('#quickViewModal'));
    $('#quickViewModal').addEventListener('click', (e) => {
      if (e.target === $('#quickViewModal')) closeModal('#quickViewModal');
    });

    $('#qvThumbs').addEventListener('click', (e) => {
      const btn = e.target.closest('.qv-thumb');
      if (!btn) return;
      state.quickView.variantId = btn.dataset.var;
      renderQuickView();
    });

    $('#qvSwatches').addEventListener('click', (e) => {
      const btn = e.target.closest('.builder-swatch');
      if (!btn) return;
      state.quickView.variantId = btn.dataset.var;
      renderQuickView();
    });

    $('#qvSizes').addEventListener('click', (e) => {
      const btn = e.target.closest('.size-pill');
      if (!btn) return;
      state.quickView.size = btn.dataset.size;
      renderQuickView();
    });

    $('#qvOrderNowBtn').addEventListener('click', () => {
      selectInBuilder(state.quickView.productId, state.quickView.variantId, state.quickView.size);
      closeModal('#quickViewModal');
      document.getElementById('order-now').scrollIntoView({ behavior: 'smooth' });
    });

    $('#qvAddToCartBtn').addEventListener('click', () => {
      addToCart(state.quickView.productId, state.quickView.variantId, state.quickView.size, 1);
      closeModal('#quickViewModal');
      showToast('تمت إضافة القطعة إلى السلة');
      openCartDrawer();
    });
  }

  // Sizing Calculator & Table
  function initSizing() {
    const tbody = $('#sizeTable tbody');
    const weightInput = $('#calcWeight');
    const heightInput = $('#calcHeight');

    function computeRecommended() {
      const w = Number(weightInput.value);
      const h = Number(heightInput.value);
      $('#calcWeightVal').textContent = `${w} كغ`;
      $('#calcHeightVal').textContent = `${h} سم`;

      let score = 0;
      if (w <= 67 && h <= 175) score = 0; // M
      else if (w <= 79 && h <= 182) score = 1; // L
      else if (w <= 93 && h <= 189) score = 2; // XL
      else if (w <= 109 && h <= 195) score = 3; // XXL
      else score = 4; // XXXL

      if (state.fitPref === 'relaxed' && score < 4) score += 1;
      const size = CATALOG.sizes[score] || 'XXXL';
      state.recommendedSize = size;

      $('#recommendedSizeLabel').textContent = size;
      $('#applySizeToOrderBtn').textContent = `اعتماد المقاس ${size} في الطلب`;

      tbody.innerHTML = CATALOG.sizeSpecs
        .map(
          (row) => `
          <tr class="${row.size === size ? 'highlighted' : ''}">
            <td>${row.size}</td>
            <td>${row.weight}</td>
            <td>${row.height}</td>
            <td>${row.chest}</td>
            <td>${row.length}</td>
            <td>${row.sleeve}</td>
          </tr>`
        )
        .join('');
    }

    weightInput.addEventListener('input', computeRecommended);
    heightInput.addEventListener('input', computeRecommended);

    $('#fitPreference').addEventListener('click', (e) => {
      const btn = e.target.closest('.fit-pill');
      if (!btn) return;
      state.fitPref = btn.dataset.fit;
      $$('#fitPreference .fit-pill').forEach((p) => p.classList.toggle('active', p.dataset.fit === state.fitPref));
      computeRecommended();
    });

    $('#applySizeToOrderBtn').addEventListener('click', () => {
      state.builder.size = state.recommendedSize;
      renderBuilder();
      document.getElementById('order-now').scrollIntoView({ behavior: 'smooth' });
      showToast(`تم اختيار المقاس ${state.recommendedSize} في استمارة الطلب`);
    });

    computeRecommended();
  }

  // Cart Drawer UI
  function openCartDrawer() {
    openModal('#cartDrawerBackdrop');
  }

  function closeCartDrawer() {
    closeModal('#cartDrawerBackdrop');
  }

  function updateCartUI() {
    const totalQty = state.cart.reduce((s, it) => s + Number(it.qty || 1), 0);
    $('#cartCountBadge').textContent = totalQty;
    $('#modeCartCount').textContent = totalQty;

    const freeMin = Number(state.config.freeShippingMinItems) || 3;
    if (totalQty === 0) {
      $('#drawerPromoBanner').textContent = `أضف ${freeMin} قطع لتحصل على خصم 15% + توصيل مجاني!`;
    } else if (totalQty === 1) {
      $('#drawerPromoBanner').textContent = 'أضف قطعة أخرى للحصول على خصم 10% فوراً!';
    } else if (totalQty === 2) {
      $('#drawerPromoBanner').textContent = 'خصم 10% مُطبق! أضف قطعة ثالثة للتوصيل المجاني وخصم 15%!';
    } else {
      $('#drawerPromoBanner').textContent = 'مبروك! حصلت على خصم 15% + توصيل مجاني لكامل الطلب 🎉';
    }

    const container = $('#cartItemsContainer');
    if (state.cart.length === 0) {
      container.innerHTML = `<p style="text-align:center;color:var(--ink-muted);margin-top:2rem;">سلة المشتريات فارغة حالياً. تصفح التشكيلة وأضف القطع المفضلة لديك.</p>`;
      $('#cartDrawerFooter').hidden = true;
    } else {
      $('#cartDrawerFooter').hidden = false;
      container.innerHTML = state.cart
        .map(
          (item, idx) => `
          <div class="cart-item-row">
            <img src="${item.image}" alt="${item.productName}" />
            <div class="cart-item-info">
              <strong>${item.productName}</strong>
              <small>اللون: ${item.colorName} | المقاس: ${item.size}</small>
              <div class="cart-item-controls">
                <div class="qty-stepper">
                  <button type="button" data-cart-idx="${idx}" data-delta="-1">-</button>
                  <span>${item.qty}</span>
                  <button type="button" data-cart-idx="${idx}" data-delta="1">+</button>
                </div>
                <strong>${formatDzd(item.unitPrice * item.qty)}</strong>
                <button type="button" class="remove-item-btn" data-remove-idx="${idx}">حذف</button>
              </div>
            </div>
          </div>`
        )
        .join('');

      const calc = computeDiscountAndShipping(state.cart, '', 'home');
      $('#drawerTotalItems').textContent = calc.totalQty;
      if (calc.discount > 0) {
        $('#drawerDiscountRow').hidden = false;
        $('#drawerDiscountAmt').textContent = `- ${formatDzd(calc.discount)} (${calc.discountPct}%)`;
      } else {
        $('#drawerDiscountRow').hidden = true;
      }
      $('#drawerSubtotalAmt').textContent = formatDzd(calc.subtotal - calc.discount);
    }

    renderCheckoutCartView();
    updateInvoice();
  }

  function initCartEvents() {
    $('#openCartBtn').addEventListener('click', openCartDrawer);
    $('#closeCartBtn').addEventListener('click', closeCartDrawer);
    $('#cartDrawerBackdrop').addEventListener('click', (e) => {
      if (e.target === $('#cartDrawerBackdrop')) closeCartDrawer();
    });

    $('#cartItemsContainer').addEventListener('click', (e) => {
      const stepBtn = e.target.closest('[data-cart-idx]');
      if (stepBtn) {
        const idx = Number(stepBtn.dataset.cartIdx);
        const delta = Number(stepBtn.dataset.delta);
        if (!state.cart[idx]) return;
        state.cart[idx].qty += delta;
        if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
        saveCart();
        return;
      }

      const remBtn = e.target.closest('[data-remove-idx]');
      if (remBtn) {
        const idx = Number(remBtn.dataset.removeIdx);
        state.cart.splice(idx, 1);
        saveCart();
      }
    });

    $('#drawerProceedBtn').addEventListener('click', () => {
      closeCartDrawer();
      setCheckoutMode('cart');
      const calc = computeDiscountAndShipping(state.cart, '', 'home');
      trackPixel('InitiateCheckout', {
        value: Number(calc.subtotal - calc.discount),
        currency: 'DZD',
        num_items: Number(calc.totalQty)
      });
      document.getElementById('order-now').scrollIntoView({ behavior: 'smooth' });
    });
  }

  // Express COD Builder & Checkout Form
  function selectInBuilder(productId, variantId, size) {
    const prod = getProduct(productId);
    state.builder.productId = prod.id;
    state.builder.variantId = variantId ? getVariant(prod, variantId).id : prod.variants[0].id;
    if (size) state.builder.size = size;
    setCheckoutMode('quick');
    renderBuilder();
  }

  function setCheckoutMode(mode) {
    state.checkoutMode = mode;
    $('#modeQuickBtn').classList.toggle('active', mode === 'quick');
    $('#modeCartBtn').classList.toggle('active', mode === 'cart');
    $('#quickBuilderBody').hidden = mode !== 'quick';
    $('#cartCheckoutBody').hidden = mode !== 'cart';
    updateInvoice();
  }

  function renderBuilder() {
    const prod = getProduct(state.builder.productId);
    const variant = getVariant(prod, state.builder.variantId);

    $('#builderProductList').innerHTML = CATALOG.products
      .map((raw) => {
        const p = getProduct(raw.id);
        const firstImg = p.variants[0].image;
        return `
        <button type="button" class="mini-prod-btn ${p.id === prod.id ? 'active' : ''}" data-prod="${p.id}">
          <img src="${firstImg}" alt="${p.name}" />
          <strong>${p.name}</strong>
          <span>${formatDzd(p.price)}</span>
        </button>`;
      })
      .join('');

    $('#builderColorName').textContent = variant.name;
    $('#builderSwatches').innerHTML = prod.variants
      .map(
        (v) =>
          `<button type="button" class="builder-swatch ${v.id === variant.id ? 'active' : ''}" data-var="${v.id}">
            <span class="dot" style="background:${v.hex}"></span>
            <span>${v.name}</span>
          </button>`
      )
      .join('');

    $('#builderSizes').innerHTML = CATALOG.sizes
      .map(
        (sz) =>
          `<button type="button" class="size-pill ${sz === state.builder.size ? 'active' : ''}" data-size="${sz}">${sz}</button>`
      )
      .join('');

    const d2 = Number(state.config.bundleDiscounts?.twoItemsPercent) || 10;
    const d3 = Number(state.config.bundleDiscounts?.threePlusPercent) || 15;
    const p2Total = Math.round(prod.price * 2 * (1 - d2 / 100));
    const p3Total = Math.round(prod.price * 3 * (1 - d3 / 100));

    $('#tier1Price').textContent = formatDzd(prod.price);
    $('#tier2Price').textContent = formatDzd(p2Total);
    $('#tier3Price').textContent = formatDzd(p3Total);

    const t1u = $('#tier1Unit');
    const t2u = $('#tier2Unit');
    const t3u = $('#tier3Unit');
    if (t1u) t1u.textContent = `${formatDzd(prod.price)} / قطعة`;
    if (t2u) t2u.textContent = `${formatDzd(Math.round(p2Total / 2))} / قطعة`;
    if (t3u) t3u.textContent = `${formatDzd(Math.round(p3Total / 3))} / قطعة + شحن مجاني`;

    const bp = $('#bundleProgress');
    const bpLabel = $('#bundleProgressLabel');
    const bpBadge = $('#bundleProgressBadge');
    const bpFill = $('#bundleProgressFill');
    if (bp && bpLabel && bpBadge && bpFill) {
      const q = Math.min(3, Number(state.builder.qty) || 1);
      bpBadge.textContent = `${q} / 3`;
      bpFill.style.width = `${Math.round((q / 3) * 100)}%`;
      bp.classList.toggle('vip-unlocked', q >= 3);
      if (q === 1) {
        bpLabel.textContent = `اختر قطعتين لخصم ${d2}% أو 3 قطع لتوصيل مجاني وخصم ${d3}%`;
      } else if (q === 2) {
        bpLabel.textContent = `تم تفعيل خصم ${d2}%! أضف قطعة ثالثة لفتح التوصيل المجاني وخصم ${d3}%`;
      } else {
        bpLabel.textContent = `✓ باقة VIP مفعلة: خصم ${d3}% + توصيل مجاني 100% لجميع الولايات!`;
      }
    }

    $$('#bundleTiers .tier-card').forEach((card) => {
      card.classList.toggle('active', Number(card.dataset.qty) === state.builder.qty);
    });

    $('#builderPreviewImg').src = variant.image;
    $('#builderPreviewTitle').textContent = prod.name;
    $('#builderPreviewMeta').textContent = `اللون: ${variant.name} | المقاس: ${state.builder.size} | الكمية: ${state.builder.qty}`;

    updateInvoice();
  }

  function renderCheckoutCartView() {
    const wrap = $('#checkoutCartItems');
    const tip = $('#checkoutCartTip');
    if (state.cart.length === 0) {
      wrap.innerHTML = `<p style="text-align:center;color:var(--ink-muted);padding:1.5rem 0;">السلة فارغة حالياً. يمكنك اختيار موديل من "طلب قطعة أو باقة مباشرة" أو إضافة موديلات من التشكيلة.</p>`;
      tip.hidden = true;
      return;
    }

    tip.hidden = false;
    wrap.innerHTML = state.cart
      .map(
        (it, idx) => `
        <div class="cart-item-row">
          <img src="${it.image}" alt="${it.productName}" />
          <div class="cart-item-info">
            <strong>${it.productName}</strong>
            <small>اللون: ${it.colorName} | المقاس: ${it.size}</small>
            <div class="cart-item-controls">
              <div class="qty-stepper">
                <button type="button" data-cc-idx="${idx}" data-delta="-1">-</button>
                <span>${it.qty}</span>
                <button type="button" data-cc-idx="${idx}" data-delta="1">+</button>
              </div>
              <strong>${formatDzd(it.unitPrice * it.qty)}</strong>
              <button type="button" class="remove-item-btn" data-cc-rem="${idx}">حذف</button>
            </div>
          </div>
        </div>`
      )
      .join('');

    const totalQty = state.cart.reduce((s, i) => s + i.qty, 0);
    if (totalQty >= 3) {
      tip.textContent = '✓ باقة VIP مفعلة: خصم 15% + توصيل مجاني 100% لكامل الطلب!';
    } else if (totalQty === 2) {
      tip.textContent = '✓ خصم 10% مفعل! أضف قطعة أخرى لفتح التوصيل المجاني وخصم 15%.';
    } else {
      tip.textContent = 'نصيحة: أضف قطعة ثانية للحصول على خصم 10%، أو ثالثة للتوصيل المجاني وخصم 15%.';
    }
  }

  function getActiveCheckoutItems() {
    if (state.checkoutMode === 'cart') {
      return state.cart.map((it) => ({
        ...it,
        lineTotal: it.unitPrice * it.qty
      }));
    }
    const prod = getProduct(state.builder.productId);
    const variant = getVariant(prod, state.builder.variantId);
    return [
      {
        productId: prod.id,
        productName: prod.name,
        variantId: variant.id,
        colorName: variant.name,
        image: variant.image,
        size: state.builder.size,
        unitPrice: prod.price,
        qty: state.builder.qty,
        lineTotal: prod.price * state.builder.qty
      }
    ];
  }

  function updateInvoice() {
    const items = getActiveCheckoutItems();
    const wilayaCode = $('#orderWilaya').value;
    const deliveryType = $('input[name="deliveryType"]:checked')?.value || 'home';
    const calc = computeDiscountAndShipping(items, wilayaCode, deliveryType);

    if (calc.wilaya) {
      $('#homeFeeLabel').textContent = calc.isFreeShipping ? 'مجاني' : formatDzd(calc.wilaya.home);
      $('#deskFeeLabel').textContent = calc.isFreeShipping ? 'مجاني' : formatDzd(calc.wilaya.desk);
    } else {
      $('#homeFeeLabel').textContent = '-- دج';
      $('#deskFeeLabel').textContent = '-- دج';
    }

    $('#sumQty').textContent = `${calc.totalQty} قطعة`;
    $('#sumSubtotal').textContent = formatDzd(calc.subtotal);

    if (calc.discount > 0) {
      $('#sumDiscountRow').hidden = false;
      $('#sumDiscount').textContent = `- ${formatDzd(calc.discount)} (${calc.discountPct}%)`;
    } else {
      $('#sumDiscountRow').hidden = true;
    }

    if (!calc.hasWilaya) {
      $('#sumShipping').textContent = calc.isFreeShipping ? 'مجاني (0 دج)' : 'اختر الولاية';
    } else {
      $('#sumShipping').textContent = calc.isFreeShipping ? 'مجاني (0 دج)' : formatDzd(calc.shippingFee);
    }

    $('#sumTotal').textContent = formatDzd(calc.total);
  }

  function initCheckoutStudio() {
    // Populate 58 Wilayas
    const select = $('#orderWilaya');
    select.innerHTML =
      `<option value="">-- اختر ولايتك (58 ولاية) --</option>` +
      CATALOG.wilayas
        .map((w) => `<option value="${w.code}">${w.code} - ${w.name}</option>`)
        .join('');

    $('#modeQuickBtn').addEventListener('click', () => setCheckoutMode('quick'));
    $('#modeCartBtn').addEventListener('click', () => setCheckoutMode('cart'));

    $('#builderProductList').addEventListener('click', (e) => {
      const btn = e.target.closest('.mini-prod-btn');
      if (!btn) return;
      const prod = getProduct(btn.dataset.prod);
      state.builder.productId = prod.id;
      state.builder.variantId = prod.variants[0].id;
      renderBuilder();
    });

    $('#builderSwatches').addEventListener('click', (e) => {
      const btn = e.target.closest('.builder-swatch');
      if (!btn) return;
      state.builder.variantId = btn.dataset.var;
      renderBuilder();
    });

    $('#builderSizes').addEventListener('click', (e) => {
      const btn = e.target.closest('.size-pill');
      if (!btn) return;
      state.builder.size = btn.dataset.size;
      renderBuilder();
    });

    $('#bundleTiers').addEventListener('click', (e) => {
      const card = e.target.closest('.tier-card');
      if (!card) return;
      state.builder.qty = Number(card.dataset.qty);
      renderBuilder();
    });

    $('#addMixToCartBtn').addEventListener('click', () => {
      addToCart(state.builder.productId, state.builder.variantId, state.builder.size, 1);
      showToast('تمت إضافة القطعة للسلة — يمكنك الآن اختيار موديل أو لون آخر');
    });

    $('#checkoutCartItems').addEventListener('click', (e) => {
      const step = e.target.closest('[data-cc-idx]');
      if (step) {
        const idx = Number(step.dataset.ccIdx);
        state.cart[idx].qty += Number(step.dataset.delta);
        if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
        saveCart();
        return;
      }
      const rem = e.target.closest('[data-cc-rem]');
      if (rem) {
        state.cart.splice(Number(rem.dataset.ccRem), 1);
        saveCart();
      }
    });

    const communeSelect = $('#orderCommuneSelect');
    const communeInput = $('#orderCommune');
    const feePill = $('#wilayaFeePill');

    function populateCommunes(code) {
      if (!code) {
        communeSelect.disabled = true;
        communeSelect.innerHTML = `<option value="">-- اختر الولاية أولاً --</option>`;
        communeInput.value = '';
        communeInput.hidden = true;
        if (feePill) feePill.hidden = true;
        return;
      }
      const w = CATALOG.wilayas.find((x) => x.code === code);
      if (w && feePill) {
        feePill.textContent = `🚚 التوصيل: ${w.home} دج للمنزل · ${w.desk} دج للمكتب`;
        feePill.hidden = false;
      }
      const list = (window.DZ_COMMUNES && window.DZ_COMMUNES[code]) || [];
      if (list.length === 0) {
        communeSelect.disabled = true;
        communeSelect.innerHTML = `<option value="__other__">اكتب بلديتك يدوياً</option>`;
        communeInput.hidden = false;
        communeInput.value = '';
        return;
      }
      communeSelect.disabled = false;
      communeSelect.innerHTML =
        `<option value="">-- اختر بلديتك (${list.length} بلدية) --</option>` +
        list.map((c) => `<option value="${c}">${c}</option>`).join('') +
        `<option value="__other__">أخرى / كتابة العنوان يدوياً...</option>`;
      communeInput.hidden = true;
      communeInput.value = '';
    }

    select.addEventListener('change', () => {
      populateCommunes(select.value);
      updateInvoice();
    });

    communeSelect.addEventListener('change', () => {
      if (communeSelect.value === '__other__') {
        communeInput.hidden = false;
        communeInput.required = true;
        communeInput.value = '';
        communeInput.focus();
      } else {
        communeInput.hidden = true;
        communeInput.required = false;
        communeInput.value = communeSelect.value;
      }
    });

    // Subtle boutique scroll-reveal animation
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (en.isIntersecting) {
              en.target.classList.add('reveal-in');
              obs.unobserve(en.target);
            }
          });
        },
        { threshold: 0.08 }
      );
      $$('.product-card, .craft-card, .review-card, .trust-item, .faq-item').forEach((el) => {
        el.classList.add('reveal');
        obs.observe(el);
      });
    }

    $('#codOrderForm').addEventListener('reset', () => {
      setTimeout(() => populateCommunes(''), 0);
    });
    $$('input[name="deliveryType"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        const val = $('input[name="deliveryType"]:checked').value;
        $('#deliveryHomeOption').classList.toggle('active', val === 'home');
        $('#deliveryDeskOption').classList.toggle('active', val === 'desk');
        updateInvoice();
      });
    });

    $('#orderPhone').addEventListener('input', (e) => {
      const val = e.target.value;
      const hint = $('#phoneHint');
      if (!val.trim()) {
        hint.textContent = 'سيتصل بك فريقنا لتأكيد الطلب قبل الإرسال';
        hint.className = 'field-hint';
      } else if (isValidDzPhone(val)) {
        hint.textContent = '✓ رقم هاتف جزائري صحيح';
        hint.className = 'field-hint valid';
      } else {
        hint.textContent = 'يرجى إدخال 10 أرقام تبدأ بـ 05 أو 06 أو 07';
        hint.className = 'field-hint invalid';
      }
    });

    $('#codOrderForm').addEventListener('submit', handleOrderSubmit);
    renderBuilder();
  }

  async function handleOrderSubmit(e) {
    e.preventDefault();
    const errorBox = $('#orderFormError');
    errorBox.hidden = true;

    const fullName = $('#orderFullName').value.trim();
    const phone = $('#orderPhone').value.trim();
    const wilayaCode = $('#orderWilaya').value;
    const commune = $('#orderCommune').value.trim();
    const deliveryType = $('input[name="deliveryType"]:checked')?.value || 'home';
    const notes = $('#orderNotes').value.trim();
    const items = getActiveCheckoutItems();

    if (items.length === 0) {
      errorBox.textContent = 'سلتك فارغة! يرجى اختيار منتج واحد على الأقل.';
      errorBox.hidden = false;
      return;
    }
    if (fullName.length < 3) {
      errorBox.textContent = 'يرجى إدخال الاسم واللقب الكامل.';
      errorBox.hidden = false;
      return;
    }
    if (!isValidDzPhone(phone)) {
      errorBox.textContent = 'يرجى إدخال رقم هاتف جزائري صحيح يبدأ بـ 05 أو 06 أو 07.';
      errorBox.hidden = false;
      return;
    }
    if (!wilayaCode) {
      errorBox.textContent = 'يرجى اختيار الولاية لحساب سعر التوصيل.';
      errorBox.hidden = false;
      return;
    }
    if (commune.length < 2) {
      errorBox.textContent = 'يرجى إدخال البلدية أو العنوان.';
      errorBox.hidden = false;
      return;
    }

    const calc = computeDiscountAndShipping(items, wilayaCode, deliveryType);
    const payload = {
      fullName,
      phone: normalizePhone(phone),
      wilayaCode,
      wilayaName: calc.wilaya.name,
      commune,
      deliveryType,
      items,
      totalItems: calc.totalQty,
      subtotal: calc.subtotal,
      discount: calc.discount,
      shippingFee: calc.shippingFee,
      total: calc.total,
      notes
    };

    const btn = $('#submitOrderBtn');
    btn.disabled = true;
    btn.querySelector('span').textContent = 'جاري تسجيل طلبك...';

    let createdOrder = null;
    let sheetSent = true;
    const isLocalBackend = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    const sheetUrl = (state.config.integrations && state.config.integrations.googleSheetWebhook) || window.SOLD_DZ_SHEET_WEBHOOK || '';

    async function postToSheetOnce(order) {
      const productsSummary = (order.items || [])
        .map((it) => `${it.productName} [${it.colorName} - ${it.size}] ×${it.qty}`)
        .join(' | ');
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
      try {
        await fetch(sheetUrl, {
          method: 'POST',
          mode: 'no-cors',
          keepalive: true,
          signal: controller ? controller.signal : undefined,
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            ...order,
            createdAtLocal: new Date(order.createdAt).toLocaleString('ar-DZ', { timeZone: 'Africa/Algiers' }),
            productsSummary,
            deliveryTypeLabel: order.deliveryType === 'desk' ? 'للمكتب (Stop Desk)' : 'للمنزل'
          })
        });
        return true;
      } catch {
        return false;
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    async function sendOrderToSheet(order) {
      if (!sheetUrl) return false;
      if (navigator.onLine === false) return false;
      const ok1 = await postToSheetOnce(order);
      if (ok1) return true;
      await new Promise((r) => setTimeout(r, 600));
      return await postToSheetOnce(order);
    }

    if (!isLocalBackend && sheetUrl) {
      createdOrder = {
        ...payload,
        orderId: `SD-${Math.floor(100000 + Math.random() * 900000)}`,
        createdAt: new Date().toISOString(),
        status: 'new'
      };
      sheetSent = await sendOrderToSheet(createdOrder);
    } else {
      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error('STATIC_HOST');
        }
        const data = await res.json();
        if (!res.ok) {
          const apiErr = new Error(data.error || 'تعذر تسجيل الطلب على الخادم، يرجى المحاولة مجدداً.');
          apiErr.isApiError = true;
          throw apiErr;
        }
        createdOrder = data.order;
        sheetSent = true;
      } catch (err) {
        if (err.isApiError) {
          errorBox.textContent = err.message;
          errorBox.hidden = false;
          btn.disabled = false;
          btn.querySelector('span').textContent = 'تأكيد الطلب الآن — الدفع عند الاستلام';
          return;
        }
        createdOrder = {
          ...payload,
          orderId: `SD-${Math.floor(100000 + Math.random() * 900000)}`,
          createdAt: new Date().toISOString(),
          status: 'new'
        };
        sheetSent = await sendOrderToSheet(createdOrder);
      }
    }

    createdOrder.synced = sheetSent;

    // Store copy locally for quick client tracking
    try {
      const localOrders = JSON.parse(localStorage.getItem(STORAGE_LOCAL_ORDERS_KEY) || '[]');
      localOrders.unshift(createdOrder);
      localStorage.setItem(STORAGE_LOCAL_ORDERS_KEY, JSON.stringify(localOrders.slice(0, 20)));
    } catch {
      // ignore
    }

    if (state.checkoutMode === 'cart') {
      state.cart = [];
      saveCart();
      setCheckoutMode('quick');
    }

    btn.disabled = false;
    btn.querySelector('span').textContent = 'تأكيد الطلب الآن — الدفع عند الاستلام';
    $('#codOrderForm').reset();
    $('#phoneHint').textContent = 'سيتصل بك فريقنا لتأكيد الطلب قبل الإرسال';
    $('#phoneHint').className = 'field-hint';
    updateInvoice();

    showOrderConfirmation(createdOrder, sheetSent);
  }

  function showOrderConfirmation(order, sheetSent = true) {
    $('#confirmOrderId').textContent = order.orderId;

    const offlineNote = $('#confirmOfflineNote');
    const waCta = $('#confirmWhatsappBtn');
    const heading = $('#confirmHeading');
    const lead = $('#confirmLeadText');
    if (offlineNote) offlineNote.hidden = Boolean(sheetSent);
    if (waCta) waCta.classList.toggle('urgent', !sheetSent);
    if (heading) {
      heading.textContent = sheetSent ? 'تم إرسال طلبك بنجاح!' : 'تم حفظ طلبك — يرجى التأكيد عبر واتساب';
    }
    if (lead) {
      lead.innerHTML = sheetSent
        ? `وصل طلبك مباشرة إلى فريق <strong id="confirmStoreName">${state.config.storeName || 'SOLD DZ'}</strong> وسنتصل بك هاتفياً للتأكيد قبل الإرسال. رقم طلبك:`
        : `بسبب ضعف الاتصال، يرجى الضغط على زر واتساب بالأسفل لضمان وصول طلبك فوراً. رقم طلبك:`;
    }

    const itemsHtml = order.items
      .map(
        (it) =>
          `<div>• ${it.productName} (${it.colorName} - مقاس ${it.size}) × ${it.qty} — <strong>${formatDzd(it.lineTotal)}</strong></div>`
      )
      .join('');

    $('#confirmSummaryBox').innerHTML = `
      <div><strong>العميل:</strong> ${order.fullName} (${order.phone})</div>
      <div><strong>العنوان:</strong> ${order.wilayaCode} - ${order.wilayaName}، ${order.commune} (${order.deliveryType === 'desk' ? 'توصيل للمكتب' : 'توصيل للمنزل'})</div>
      <hr style="border:0;border-top:1px solid var(--border-hairline);margin:0.65rem 0;" />
      ${itemsHtml}
      <hr style="border:0;border-top:1px solid var(--border-hairline);margin:0.65rem 0;" />
      <div><strong>التوصيل:</strong> ${order.shippingFee === 0 ? 'مجاني' : formatDzd(order.shippingFee)}</div>
      <div style="font-size:1.05rem;color:var(--accent-emerald);margin-top:0.35rem;"><strong>المجموع عند الاستلام: ${formatDzd(order.total)}</strong></div>
    `;

    const waPhone = String(state.config.whatsappNumber || '213561232801').replace(/\D/g, '');
    const waText = [
      `السلام عليكم، طلب جديد من متجر SOLD DZ #${order.orderId}:`,
      `الاسم: ${order.fullName}`,
      `الهاتف: ${order.phone}`,
      `الولاية: ${order.wilayaCode} - ${order.wilayaName} (${order.commune})`,
      `التوصيل: ${order.deliveryType === 'desk' ? 'للمكتب (Stop Desk)' : 'للمنزل'}`,
      `المنتجات: ${order.items.map((i) => `${i.productName} [${i.colorName}/${i.size}] ×${i.qty}`).join(' + ')}`,
      `المجموع عند الاستلام: ${formatDzd(order.total)}`
    ].join('\n');

    if (waCta) {
      waCta.href = `https://wa.me/${waPhone}?text=${encodeURIComponent(waText)}`;
    }
    trackPixel('Purchase', {
      value: Number(order.total) || 0,
      currency: 'DZD',
      num_items: Number(order.totalItems) || 1
    });
    openModal('#confirmationModal');
  }

  // Reviews & FAQ
  function initReviewsAndFaq() {
    $('#reviewsGrid').innerHTML = CATALOG.reviews
      .map(
        (rev) => `
        <article class="review-card">
          <div class="review-stars">★★★★★</div>
          <p class="review-text">"${rev.text}"</p>
          <div class="review-author">
            <strong>${rev.name} — ${rev.wilaya}</strong>
            <span>${rev.product}</span>
          </div>
        </article>`
      )
      .join('');

    $('#faqList').innerHTML = CATALOG.faqs
      .map(
        (item, idx) => `
        <div class="faq-item">
          <button type="button" class="faq-q" aria-expanded="${idx === 0 ? 'true' : 'false'}">
            <span>${item.q}</span>
            <span>${idx === 0 ? '−' : '+'}</span>
          </button>
          <div class="faq-a" ${idx === 0 ? '' : 'hidden'}>${item.a}</div>
        </div>`
      )
      .join('');

    $('#faqList').addEventListener('click', (e) => {
      const btn = e.target.closest('.faq-q');
      if (!btn) return;
      const ans = btn.nextElementSibling;
      const isHidden = ans.hidden;
      ans.hidden = !isHidden;
      btn.setAttribute('aria-expanded', String(isHidden));
      btn.lastElementChild.textContent = isHidden ? '−' : '+';
    });
  }

  // Order Tracking Modal & Global Polish
  function initTrackingAndModals() {
    const STATUS_LABELS = {
      new: 'جديد — بانتظار التأكيد الهاتفي',
      confirmed: 'مؤكد — قيد التجهيز',
      shipping: 'في الطريق مع شركة التوصيل',
      delivered: 'تم التسليم بنجاح',
      cancelled: 'ملغى'
    };

    function getLocalOrders() {
      try {
        const list = JSON.parse(localStorage.getItem(STORAGE_LOCAL_ORDERS_KEY) || '[]');
        return Array.isArray(list) ? list : [];
      } catch {
        return [];
      }
    }

    function renderRecentOrders() {
      const box = $('#recentLocalOrders');
      if (!box) return;
      const list = getLocalOrders().slice(0, 4);
      if (list.length === 0) {
        box.hidden = true;
        return;
      }
      box.hidden = false;
      box.innerHTML =
        `<span class="track-recent-label">طلباتك الأخيرة على هذا الجهاز:</span>` +
        `<div class="track-recent-list">` +
        list
          .map(
            (o) =>
              `<button type="button" class="track-recent-chip" data-track-id="${o.orderId}">${o.orderId}</button>`
          )
          .join('') +
        `</div>`;
    }

    const openTrack = () => {
      renderRecentOrders();
      openModal('#trackModal');
    };
    $('#openTrackBtn').addEventListener('click', openTrack);
    $('#footerTrackBtn').addEventListener('click', openTrack);
    $('#closeTrackBtn').addEventListener('click', () => closeModal('#trackModal'));
    $('#trackModal').addEventListener('click', (e) => {
      if (e.target === $('#trackModal')) closeModal('#trackModal');
    });

    const recentBox = $('#recentLocalOrders');
    if (recentBox) {
      recentBox.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-track-id]');
        if (!chip) return;
        $('#trackQueryInput').value = chip.dataset.trackId;
        $('#trackForm').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      });
    }

    $('#closeConfirmBtn').addEventListener('click', () => closeModal('#confirmationModal'));
    const doneBtn = $('#confirmDoneBtn');
    if (doneBtn) doneBtn.addEventListener('click', () => closeModal('#confirmationModal'));
    $('#confirmationModal').addEventListener('click', (e) => {
      if (e.target === $('#confirmationModal')) closeModal('#confirmationModal');
    });
    $('#confirmPrintBtn').addEventListener('click', () => window.print());

    const copyBtn = $('#copyOrderIdBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const idText = $('#confirmOrderId')?.textContent?.trim() || '';
        if (!idText) return;
        try {
          await navigator.clipboard.writeText(idText);
        } catch {
          const ta = document.createElement('textarea');
          ta.value = idText;
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand('copy');
          } catch {}
          document.body.removeChild(ta);
        }
        copyBtn.textContent = 'تم النسخ ✓';
        showToast(`تم نسخ رقم الطلب: ${idText}`);
        setTimeout(() => (copyBtn.textContent = 'نسخ'), 2200);
      });
    }

    // Close modals/drawers on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllModals();
    });

    $('#trackForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = $('#trackQueryInput').value.trim();
      if (!q) return;
      const container = $('#trackResultContainer');
      container.innerHTML = `<p>جاري البحث...</p>`;

      let orders = [];
      const isLocalBackend = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
      try {
        if (!isLocalBackend) throw new Error('STATIC_HOST');
        const res = await fetch(`/api/orders/track?q=${encodeURIComponent(q)}`);
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          throw new Error('STATIC_HOST');
        }
        const data = await res.json();
        orders = data.orders || [];
      } catch {
        const local = getLocalOrders();
        orders = local.filter(
          (o) =>
            o.orderId.toLowerCase() === q.toLowerCase() ||
            normalizePhone(o.phone) === normalizePhone(q)
        );
      }

      if (orders.length === 0) {
        const waPhone = String(state.config.whatsappNumber || '213561232801').replace(/\D/g, '');
        const waQueryUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(`مرحباً، أريد الاستفسار عن حالة طلبي رقم / هاتف: ${q}`)}`;
        container.innerHTML = `
          <div class="track-empty-box">
            <p>لم نجد هذا الطلب في سجل هذا المتصفح (قد تكون طلبت من هاتف آخر أو مسحت ذاكرة المتصفح).</p>
            <a href="${waQueryUrl}" target="_blank" rel="noopener" class="track-wa-help">استفسر عن طلبك فوراً عبر واتساب ←</a>
          </div>`;
        return;
      }

      container.innerHTML = orders
        .map(
          (o) => `
          <div class="track-order-card">
            <div><strong>رقم الطلب:</strong> ${o.orderId}</div>
            <div><strong>الحالة:</strong> <span style="color:var(--accent-emerald);font-weight:800;">${STATUS_LABELS[o.status] || o.status}</span></div>
            <div><strong>الولاية:</strong> ${o.wilayaName} (${o.deliveryType === 'desk' ? 'للمكتب' : 'للمنزل'})</div>
            <div><strong>المبلغ:</strong> ${formatDzd(o.total)}</div>
          </div>`
        )
        .join('');
    });

    // Mobile Menu Toggle
    $('#mobileMenuBtn').addEventListener('click', () => {
      $('#mobileNav').hidden = !$('#mobileNav').hidden;
    });
    $$('#mobileNav a').forEach((a) =>
      a.addEventListener('click', () => ($('#mobileNav').hidden = true))
    );
  }

  function initScrollPolish() {
    const bar = $('#scrollProgressBar');
    const floatWa = $('#floatingWhatsappBtn');
    const updateBar = () => {
      const y = window.scrollY;
      if (bar) {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docH > 0 ? Math.min(100, Math.max(0, (y / docH) * 100)) : 0;
        bar.style.width = `${pct}%`;
      }
      if (floatWa) {
        floatWa.classList.toggle('visible', y > 220);
      }
    };
    window.addEventListener('scroll', updateBar, { passive: true });
    updateBar();

    // Scroll-spy for header links
    if ('IntersectionObserver' in window) {
      const navLinks = {};
      $$('.main-nav a[href^="#"]').forEach((a) => {
        navLinks[a.getAttribute('href').slice(1)] = a;
      });
      const sections = Object.keys(navLinks)
        .map((id) => document.getElementById(id))
        .filter(Boolean);
      const spy = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (en.isIntersecting) {
              Object.values(navLinks).forEach((l) => l.classList.remove('active-nav-link'));
              if (navLinks[en.target.id]) navLinks[en.target.id].classList.add('active-nav-link');
            }
          });
        },
        { rootMargin: '-28% 0px -60% 0px', threshold: 0 }
      );
      sections.forEach((s) => spy.observe(s));
    }

    // Safety: immediately reveal elements already visible on load
    $$('.reveal').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight + 60) {
        el.classList.add('reveal-in');
      }
    });
  }

  // Bootstrap Application
  async function init() {
    loadCart();
    await loadStoreConfig();
    initHeroShowcase();
    initCatalog();
    bindCatalogEvents();
    initQuickViewEvents();
    initSizing();
    initCartEvents();
    initCheckoutStudio();
    initReviewsAndFaq();
    initTrackingAndModals();
    initScrollPolish();
    updateCartUI();
  }

  init();
})();
