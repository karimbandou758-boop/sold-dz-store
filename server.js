const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const CONFIG_FILE = path.join(DATA_DIR, 'store-config.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function readJson(filePath, fallback) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function normalizePhone(phone) {
  return String(phone || '').replace(/[\s\-().]/g, '');
}

function isValidAlgerianPhone(phone) {
  const cleaned = normalizePhone(phone);
  return /^(0|\+?213)(5|6|7)\d{8}$/.test(cleaned);
}

function generateOrderId() {
  const now = new Date();
  const ym = String(now.getFullYear()).slice(-2) + String(now.getMonth() + 1).padStart(2, '0');
  const rand = crypto.randomInt(1000, 9999);
  return `EL-${ym}-${rand}`;
}

async function notifyIntegrations(order, config) {
  const integrations = config.integrations || {};

  if (integrations.googleSheetWebhook) {
    const productsSummary = (order.items || [])
      .map((it) => `${it.productName} [${it.colorName} - ${it.size}] ×${it.qty}`)
      .join(' | ');
    const sheetPayload = {
      ...order,
      createdAtLocal: new Date(order.createdAt).toLocaleString('ar-DZ', { timeZone: 'Africa/Algiers' }),
      productsSummary,
      deliveryTypeLabel: order.deliveryType === 'desk' ? 'للمكتب (Stop Desk)' : 'للمنزل'
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      await fetch(integrations.googleSheetWebhook, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(sheetPayload),
        signal: controller.signal
      });
    } catch (err) {
      console.error('Google Sheets webhook failed:', err.message);
    } finally {
      clearTimeout(timer);
    }
  }

  if (integrations.telegramBotToken && integrations.telegramChatId) {
    const itemsText = order.items
      .map((it) => `• ${it.productName} (${it.colorName} | ${it.size}) × ${it.qty} = ${it.lineTotal} دج`)
      .join('\n');

    const msg = [
      `🛍️ طلب جديد #${order.orderId}`,
      `👤 الاسم: ${order.fullName}`,
      `📞 الهاتف: ${order.phone}`,
      `📍 الولاية: ${order.wilayaCode} - ${order.wilayaName}`,
      `🏠 البلدية/العنوان: ${order.commune}`,
      `🚚 التوصيل: ${order.deliveryType === 'desk' ? 'للمكتب (Stop Desk)' : 'للمنزل'}`,
      ``,
      `📦 المنتجات:`,
      itemsText,
      ``,
      `💰 المجموع النهائي: ${order.total.toLocaleString('en-US')} دج`
    ].join('\n');

    try {
      await fetch(`https://api.telegram.org/bot${integrations.telegramBotToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: integrations.telegramChatId,
          text: msg
        })
      });
    } catch (err) {
      console.error('Telegram notification failed:', err.message);
    }
  }
}

function escapeCsv(val) {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function serveStatic(reqPath, res) {
  let targetPath = reqPath === '/' ? '/index.html' : reqPath;
  if (targetPath === '/merchant') targetPath = '/merchant.html';

  const safePath = path.normalize(targetPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, safePath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.stat(fullPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }

    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': ext === '.jpg' || ext === '.png' || ext === '.webp' ? 'public, max-age=86400' : 'no-cache'
    });
    fs.createReadStream(fullPath).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  if (pathname === '/favicon.ico' && req.method === 'GET') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#CEBC9F" stroke="#8F7A5C" stroke-width="2"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#141311" font-family="Georgia,serif" font-weight="bold" font-size="24">SD</text></svg>`;
    res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400' });
    return res.end(svg);
  }

  // Public Store Config (safe subset without bot tokens)
  if (pathname === '/api/store-config' && req.method === 'GET') {
    const config = readJson(CONFIG_FILE, {});
    const safeConfig = {
      ...config,
      integrations: {
        metaPixelId: config.integrations?.metaPixelId || '',
        tiktokPixelId: config.integrations?.tiktokPixelId || ''
      }
    };
    return sendJson(res, 200, safeConfig);
  }

  // Merchant Full Config
  if (pathname === '/api/merchant/config' && req.method === 'GET') {
    const config = readJson(CONFIG_FILE, {});
    return sendJson(res, 200, config);
  }

  if (pathname === '/api/merchant/config' && req.method === 'PUT') {
    try {
      const updates = await parseBody(req);
      const current = readJson(CONFIG_FILE, {});
      const merged = {
        ...current,
        ...updates,
        bundleDiscounts: { ...current.bundleDiscounts, ...(updates.bundleDiscounts || {}) },
        productPrices: { ...current.productPrices, ...(updates.productPrices || {}) },
        integrations: { ...current.integrations, ...(updates.integrations || {}) }
      };
      writeJson(CONFIG_FILE, merged);
      return sendJson(res, 200, { ok: true, config: merged });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Track Order (Public Lookup)
  if (pathname === '/api/orders/track' && req.method === 'GET') {
    const q = (urlObj.searchParams.get('q') || '').trim();
    if (!q) return sendJson(res, 400, { error: 'يرجى إدخال رقم الطلب أو رقم الهاتف' });
    const normQ = normalizePhone(q).toLowerCase();
    const orders = readJson(ORDERS_FILE, []);
    const matched = orders
      .filter((o) => o.orderId.toLowerCase() === q.toLowerCase() || normalizePhone(o.phone).toLowerCase() === normQ)
      .map((o) => ({
        orderId: o.orderId,
        createdAt: o.createdAt,
        status: o.status,
        wilayaName: o.wilayaName,
        deliveryType: o.deliveryType,
        totalItems: o.totalItems,
        total: o.total,
        items: o.items
      }));
    return sendJson(res, 200, { orders: matched });
  }

  // Export CSV for Yalidine / ZR Express / Excel
  if (pathname === '/api/orders/export/csv' && req.method === 'GET') {
    const orders = readJson(ORDERS_FILE, []);
    const headers = [
      'Order ID',
      'Date',
      'Status',
      'Full Name',
      'Phone',
      'Wilaya Code',
      'Wilaya',
      'Commune',
      'Delivery Type',
      'Products Summary',
      'Total Qty',
      'Subtotal DZD',
      'Discount DZD',
      'Shipping DZD',
      'Total DZD',
      'Notes'
    ];
    const rows = orders.map((o) => [
      o.orderId,
      o.createdAt,
      o.status,
      o.fullName,
      o.phone,
      o.wilayaCode,
      o.wilayaName,
      o.commune,
      o.deliveryType === 'desk' ? 'Stop Desk' : 'Home',
      (o.items || []).map((i) => `${i.productName} [${i.colorName} - ${i.size}] x${i.qty}`).join(' | '),
      o.totalItems,
      o.subtotal,
      o.discount,
      o.shippingFee,
      o.total,
      o.notes || ''
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="sold-dz-orders.csv"'
    });
    return res.end(csv);
  }

  // List Orders (Merchant)
  if (pathname === '/api/orders' && req.method === 'GET') {
    const orders = readJson(ORDERS_FILE, []);
    return sendJson(res, 200, { orders });
  }

  // Create COD Order
  if (pathname === '/api/orders' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const fullName = String(body.fullName || '').trim();
      const phone = String(body.phone || '').trim();
      const wilayaCode = String(body.wilayaCode || '').trim();
      const wilayaName = String(body.wilayaName || '').trim();
      const commune = String(body.commune || '').trim();
      const deliveryType = body.deliveryType === 'desk' ? 'desk' : 'home';
      const items = Array.isArray(body.items) ? body.items : [];

      if (fullName.length < 3) {
        return sendJson(res, 400, { error: 'يرجى كتابة الاسم الكامل بشكل صحيح' });
      }
      if (!isValidAlgerianPhone(phone)) {
        return sendJson(res, 400, { error: 'رقم الهاتف الجزائري غير صالح (يجب أن يبدأ بـ 05 أو 06 أو 07)' });
      }
      if (!wilayaCode || !wilayaName) {
        return sendJson(res, 400, { error: 'يرجى اختيار الولاية' });
      }
      if (commune.length < 2) {
        return sendJson(res, 400, { error: 'يرجى إدخال البلدية أو العنوان' });
      }
      if (items.length === 0) {
        return sendJson(res, 400, { error: 'سلة الطلب فارغة' });
      }

      const config = readJson(CONFIG_FILE, {});
      const order = {
        orderId: generateOrderId(),
        createdAt: new Date().toISOString(),
        status: 'new',
        fullName,
        phone: normalizePhone(phone),
        wilayaCode,
        wilayaName,
        commune,
        deliveryType,
        items,
        totalItems: Number(body.totalItems) || items.reduce((s, i) => s + Number(i.qty || 1), 0),
        subtotal: Number(body.subtotal) || 0,
        discount: Number(body.discount) || 0,
        shippingFee: Number(body.shippingFee) || 0,
        total: Number(body.total) || 0,
        notes: String(body.notes || '').trim(),
        merchantNote: ''
      };

      const orders = readJson(ORDERS_FILE, []);
      orders.unshift(order);
      writeJson(ORDERS_FILE, orders);

      notifyIntegrations(order, config);
      return sendJson(res, 201, { ok: true, order });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Update Order Status / Notes
  if (pathname.startsWith('/api/orders/') && req.method === 'PATCH') {
    const orderId = decodeURIComponent(pathname.replace('/api/orders/', ''));
    try {
      const updates = await parseBody(req);
      const orders = readJson(ORDERS_FILE, []);
      const idx = orders.findIndex((o) => o.orderId === orderId);
      if (idx === -1) return sendJson(res, 404, { error: 'الطلب غير موجود' });

      const allowedStatuses = ['new', 'confirmed', 'shipping', 'delivered', 'cancelled'];
      if (updates.status && allowedStatuses.includes(updates.status)) {
        orders[idx].status = updates.status;
      }
      if (typeof updates.merchantNote === 'string') {
        orders[idx].merchantNote = updates.merchantNote;
      }
      orders[idx].updatedAt = new Date().toISOString();
      writeJson(ORDERS_FILE, orders);
      return sendJson(res, 200, { ok: true, order: orders[idx] });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Delete Order
  if (pathname.startsWith('/api/orders/') && req.method === 'DELETE') {
    const orderId = decodeURIComponent(pathname.replace('/api/orders/', ''));
    const orders = readJson(ORDERS_FILE, []);
    const filtered = orders.filter((o) => o.orderId !== orderId);
    writeJson(ORDERS_FILE, filtered);
    return sendJson(res, 200, { ok: true });
  }

  serveStatic(pathname, res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Maison Elite DZ server running on http://localhost:${PORT}`);
});
