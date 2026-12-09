/**
 * Fullstack Server Backend Toko Online Kaos Polos
 * Menggunakan Node.js native http + SQLite Database (node:sqlite)
 * Fitur: Relational Database, User & Admin Authentication, Session Token,
 * REST API lengkap, Static File Server untuk Frontend.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { db, hashPassword, verifyPassword } = require('./database');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

// MIME Types untuk file statis
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

// Response JSON helper
function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(JSON.stringify(data));
}

// Parse request body JSON
function parseRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
      if (body.length > 2 * 1024 * 1024) {
        reject(new Error('Payload terlalu besar'));
      }
    });
    req.on('end', () => {
      try {
        if (!body || body.trim() === '') {
          resolve({});
        } else {
          resolve(JSON.parse(body));
        }
      } catch (err) {
        reject(new Error('Format JSON tidak valid: ' + err.message));
      }
    });
    req.on('error', reject);
  });
}

// Helper Autentikasi Pengguna & Token Session
function getAuthUser(req) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.substring(7).trim();
  if (!token) return null;

  try {
    const session = db.prepare(`
      SELECT s.token, s.user_id, s.role, s.expires_at, u.name, u.email, u.phone, u.address
      FROM sessions s
      JOIN users u ON s.user_id = u.id
      WHERE s.token = ? AND datetime(s.expires_at) > datetime('now')
    `).get(token);

    return session || null;
  } catch (err) {
    console.error('Auth verify error:', err);
    return null;
  }
}

// Helper memetakan row produk dari SQLite
function formatProductRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    material: row.material,
    gramasi: row.gramasi,
    price: row.price,
    originalPrice: row.original_price,
    rating: row.rating,
    soldCount: row.sold_count,
    badge: row.badge,
    featured: Boolean(row.featured),
    description: row.description,
    features: row.features_json ? JSON.parse(row.features_json) : [],
    sizes: row.sizes_json ? JSON.parse(row.sizes_json) : [],
    colors: row.colors_json ? JSON.parse(row.colors_json) : [],
    stock: row.stock_json ? JSON.parse(row.stock_json) : {}
  };
}

// Serve static file
function serveStatic(req, res, pathname) {
  let safePath = path.normalize(pathname).replace(/^(\.\.[\/\\])+/, '');
  if (safePath === '/' || safePath === '' || safePath === '\\' || safePath === path.sep) {
    safePath = 'index.html';
  }

  let filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Akses ditolak');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err) {
      const htmlPath = filePath + '.html';
      if (fs.existsSync(htmlPath)) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        fs.createReadStream(htmlPath).pipe(res);
        return;
      }
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<h1>404 Not Found</h1><p>Halaman ${pathname} tidak ditemukan.</p><a href="/">Kembali ke Beranda</a>`);
      return;
    }

    if (stats.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
      if (!fs.existsSync(filePath)) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`<h1>404 Not Found</h1><p>Halaman tidak ditemukan.</p>`);
        return;
      }
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600'
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

// HTTP Server
const server = http.createServer(async (req, res) => {
  // CORS Preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400'
    });
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // Logging
  console.log(`[${new Date().toISOString()}] ${method} ${pathname}`);

  // ==========================================
  // ROUTING REST API
  // ==========================================
  if (pathname.startsWith('/api/')) {
    try {
      // 1. GET /api/health
      if (pathname === '/api/health' && method === 'GET') {
        const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
        const prodCount = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
        const orderCount = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;

        return sendJSON(res, 200, {
          status: 'ok',
          database: 'SQLite 3 (node:sqlite)',
          uptime: process.uptime(),
          stats: { users: userCount, products: prodCount, orders: orderCount },
          time: new Date().toISOString()
        });
      }

      // ==========================================
      // AUTHENTICATION ENDPOINTS
      // ==========================================

      // 2. POST /api/auth/register (Customer Registration)
      if (pathname === '/api/auth/register' && method === 'POST') {
        const body = await parseRequestBody(req);
        const { name, email, password, phone, address } = body;

        if (!name || !email || !password) {
          return sendJSON(res, 400, { success: false, message: 'Nama, email, dan kata sandi wajib diisi' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
        if (existing) {
          return sendJSON(res, 400, { success: false, message: 'Email sudah terdaftar. Silakan login.' });
        }

        const { hash, salt } = hashPassword(password);
        const insertUser = db.prepare(`
          INSERT INTO users (name, email, password_hash, salt, role, phone, address)
          VALUES (?, ?, ?, ?, 'customer', ?, ?)
        `);

        const result = insertUser.run(
          name.trim(),
          normalizedEmail,
          hash,
          salt,
          phone ? phone.trim() : null,
          address ? address.trim() : null
        );

        const userId = Number(result.lastInsertRowid);
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

        db.prepare('INSERT INTO sessions (token, user_id, role, expires_at) VALUES (?, ?, ?, ?)').run(
          token,
          userId,
          'customer',
          expiresAt
        );

        return sendJSON(res, 201, {
          success: true,
          message: 'Registrasi berhasil! Anda telah masuk.',
          user: { id: userId, name: name.trim(), email: normalizedEmail, role: 'customer', phone, address },
          token
        });
      }

      // 3. POST /api/auth/login (Customer & Admin Login)
      if (pathname === '/api/auth/login' && method === 'POST') {
        const body = await parseRequestBody(req);
        const { email, password } = body;

        if (!email || !password) {
          return sendJSON(res, 400, { success: false, message: 'Email dan kata sandi wajib diisi' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail);

        if (!user || !verifyPassword(password, user.password_hash, user.salt)) {
          return sendJSON(res, 401, { success: false, message: 'Email atau kata sandi salah' });
        }

        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

        db.prepare('INSERT INTO sessions (token, user_id, role, expires_at) VALUES (?, ?, ?, ?)').run(
          token,
          user.id,
          user.role,
          expiresAt
        );

        return sendJSON(res, 200, {
          success: true,
          message: `Selamat datang kembali, ${user.name}!`,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            phone: user.phone,
            address: user.address
          },
          token
        });
      }

      // 4. GET /api/auth/me (Get profile current logged in user)
      if (pathname === '/api/auth/me' && method === 'GET') {
        const authUser = getAuthUser(req);
        if (!authUser) {
          return sendJSON(res, 401, { success: false, message: 'Sesi telah berakhir atau tidak valid' });
        }
        return sendJSON(res, 200, { success: true, user: authUser });
      }

      // 5. POST /api/auth/logout
      if (pathname === '/api/auth/logout' && method === 'POST') {
        const authHeader = req.headers['authorization'];
        if (authHeader && authHeader.startsWith('Bearer ')) {
          const token = authHeader.substring(7).trim();
          db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
        }
        return sendJSON(res, 200, { success: true, message: 'Logout berhasil' });
      }

      // 6. GET /api/user/orders (Customer Order History)
      if (pathname === '/api/user/orders' && method === 'GET') {
        const authUser = getAuthUser(req);
        if (!authUser) {
          return sendJSON(res, 401, { success: false, message: 'Harap login untuk melihat riwayat pesanan Anda' });
        }

        const orders = db.prepare(`
          SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC
        `).all(authUser.user_id);

        const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
        const result = orders.map(o => ({
          orderId: o.order_number,
          createdAt: o.created_at,
          customer: {
            name: o.customer_name,
            phone: o.customer_phone,
            address: o.customer_address,
            courier: o.courier,
            notes: o.notes
          },
          items: getItems.all(o.id),
          totalItems: o.total_items,
          totalPrice: o.total_price,
          shippingCost: o.shipping_cost,
          grandTotal: o.grand_total,
          paymentMethod: o.payment_method,
          status: o.status
        }));

        return sendJSON(res, 200, { success: true, count: result.length, data: result });
      }

      // ==========================================
      // PRODUCTS ENDPOINTS
      // ==========================================

      // 7. GET /api/products
      if (pathname === '/api/products' && method === 'GET') {
        const category = parsedUrl.searchParams.get('category');
        const search = parsedUrl.searchParams.get('search');
        const sort = parsedUrl.searchParams.get('sort');

        let sql = 'SELECT * FROM products WHERE 1=1';
        const params = [];

        if (category && category !== 'Semua') {
          sql += ' AND LOWER(category) = LOWER(?)';
          params.push(category);
        }

        if (search) {
          sql += ' AND (LOWER(name) LIKE ? OR LOWER(material) LIKE ? OR LOWER(description) LIKE ?)';
          const q = `%${search.toLowerCase()}%`;
          params.push(q, q, q);
        }

        if (sort === 'price-asc') {
          sql += ' ORDER BY price ASC';
        } else if (sort === 'price-desc') {
          sql += ' ORDER BY price DESC';
        } else {
          sql += ' ORDER BY sold_count DESC';
        }

        const rows = db.prepare(sql).all(...params);
        const formatted = rows.map(formatProductRow);

        return sendJSON(res, 200, { success: true, count: formatted.length, data: formatted });
      }

      // 8. GET /api/products/:id
      const productDetailMatch = pathname.match(/^\/api\/products\/([a-zA-Z0-9_-]+)$/);
      if (productDetailMatch && method === 'GET') {
        const id = productDetailMatch[1];
        const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
        if (!row) {
          return sendJSON(res, 404, { success: false, message: 'Produk tidak ditemukan' });
        }
        return sendJSON(res, 200, { success: true, data: formatProductRow(row) });
      }

      // 9. POST /api/products (Admin Create Product)
      if (pathname === '/api/products' && method === 'POST') {
        const authUser = getAuthUser(req);
        if (!authUser || authUser.role !== 'admin') {
          return sendJSON(res, 403, { success: false, message: 'Akses ditolak: Hanya admin yang diizinkan' });
        }

        const body = await parseRequestBody(req);
        if (!body.name || !body.price) {
          return sendJSON(res, 400, { success: false, message: 'Nama dan harga wajib diisi' });
        }

        const id = 'kp-' + Date.now().toString(36);
        const insert = db.prepare(`
          INSERT INTO products (
            id, name, category, material, gramasi, price, original_price,
            rating, sold_count, badge, featured, description,
            features_json, sizes_json, colors_json, stock_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        insert.run(
          id,
          body.name,
          body.category || 'Lengan Pendek',
          body.material || '100% Cotton Combed 30s',
          body.gramasi || '140-150 gr/m2',
          Number(body.price),
          Number(body.originalPrice || body.price * 1.2),
          5.0,
          0,
          body.badge || 'Baru',
          body.featured ? 1 : 0,
          body.description || '',
          JSON.stringify(body.features || []),
          JSON.stringify(body.sizes || ['S', 'M', 'L', 'XL', 'XXL']),
          JSON.stringify(body.colors || [
            { name: 'Hitam Reaktif', hex: '#111827', code: 'black' },
            { name: 'Putih Solid', hex: '#f8fafc', code: 'white' },
            { name: 'Navy Blue', hex: '#1e3a8a', code: 'navy' }
          ]),
          JSON.stringify(body.stock || { S: 50, M: 50, L: 50, XL: 50, XXL: 50 })
        );

        const created = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
        return sendJSON(res, 201, { success: true, message: 'Produk berhasil ditambahkan', data: formatProductRow(created) });
      }

      // 10. PUT /api/products/:id (Admin Update Product)
      if (productDetailMatch && method === 'PUT') {
        const authUser = getAuthUser(req);
        if (!authUser || authUser.role !== 'admin') {
          return sendJSON(res, 403, { success: false, message: 'Akses ditolak: Hanya admin yang diizinkan' });
        }

        const id = productDetailMatch[1];
        const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
        if (!existing) {
          return sendJSON(res, 404, { success: false, message: 'Produk tidak ditemukan' });
        }

        const body = await parseRequestBody(req);
        const update = db.prepare(`
          UPDATE products SET
            name = COALESCE(?, name),
            category = COALESCE(?, category),
            material = COALESCE(?, material),
            gramasi = COALESCE(?, gramasi),
            price = COALESCE(?, price),
            original_price = COALESCE(?, original_price),
            badge = COALESCE(?, badge),
            description = COALESCE(?, description),
            stock_json = COALESCE(?, stock_json)
          WHERE id = ?
        `);

        update.run(
          body.name || existing.name,
          body.category || existing.category,
          body.material || existing.material,
          body.gramasi || existing.gramasi,
          body.price ? Number(body.price) : existing.price,
          body.originalPrice ? Number(body.originalPrice) : existing.original_price,
          body.badge || existing.badge,
          body.description || existing.description,
          body.stock ? JSON.stringify(body.stock) : existing.stock_json,
          id
        );

        const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
        return sendJSON(res, 200, { success: true, message: 'Produk berhasil diperbarui', data: formatProductRow(updated) });
      }

      // 11. DELETE /api/products/:id (Admin Delete Product)
      if (productDetailMatch && method === 'DELETE') {
        const authUser = getAuthUser(req);
        if (!authUser || authUser.role !== 'admin') {
          return sendJSON(res, 403, { success: false, message: 'Akses ditolak: Hanya admin yang diizinkan' });
        }

        const id = productDetailMatch[1];
        const del = db.prepare('DELETE FROM products WHERE id = ?').run(id);
        if (del.changes === 0) {
          return sendJSON(res, 404, { success: false, message: 'Produk tidak ditemukan' });
        }

        return sendJSON(res, 200, { success: true, message: 'Produk berhasil dihapus' });
      }

      // ==========================================
      // ORDERS ENDPOINTS
      // ==========================================

      // 12. GET /api/orders (Admin list orders)
      if (pathname === '/api/orders' && method === 'GET') {
        const status = parsedUrl.searchParams.get('status');
        let sql = 'SELECT * FROM orders';
        const params = [];
        if (status && status !== 'Semua') {
          sql += ' WHERE status = ?';
          params.push(status);
        }
        sql += ' ORDER BY id DESC';

        const orders = db.prepare(sql).all(...params);
        const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');

        const result = orders.map(o => ({
          orderId: o.order_number,
          createdAt: o.created_at,
          customer: {
            name: o.customer_name,
            phone: o.customer_phone,
            address: o.customer_address,
            courier: o.courier,
            notes: o.notes
          },
          items: getItems.all(o.id),
          totalItems: o.total_items,
          totalPrice: o.total_price,
          shippingCost: o.shipping_cost,
          grandTotal: o.grand_total,
          paymentMethod: o.payment_method,
          status: o.status
        }));

        return sendJSON(res, 200, { success: true, count: result.length, data: result });
      }

      // 13. GET /api/orders/:id (Customer Tracking or Single Order)
      const orderDetailMatch = pathname.match(/^\/api\/orders\/([a-zA-Z0-9_-]+)$/);
      if (orderDetailMatch && method === 'GET') {
        const orderNumber = orderDetailMatch[1];
        const o = db.prepare('SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?)').get(orderNumber);
        if (!o) {
          return sendJSON(res, 404, { success: false, message: 'Pesanan tidak ditemukan' });
        }

        const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(o.id);
        return sendJSON(res, 200, {
          success: true,
          data: {
            orderId: o.order_number,
            createdAt: o.created_at,
            customer: {
              name: o.customer_name,
              phone: o.customer_phone,
              address: o.customer_address,
              courier: o.courier,
              notes: o.notes
            },
            items,
            totalItems: o.total_items,
            totalPrice: o.total_price,
            shippingCost: o.shipping_cost,
            grandTotal: o.grand_total,
            paymentMethod: o.payment_method,
            status: o.status
          }
        });
      }

      // 14. POST /api/orders (Customer Create Order)
      if (pathname === '/api/orders' && method === 'POST') {
        const body = await parseRequestBody(req);
        const { customer, items, paymentMethod, shippingCost = 15000 } = body;

        if (!customer || !customer.name || !customer.phone || !customer.address) {
          return sendJSON(res, 400, { success: false, message: 'Data pemesan tidak lengkap (Nama, WhatsApp, Alamat wajib diisi)' });
        }

        if (!Array.isArray(items) || items.length === 0) {
          return sendJSON(res, 400, { success: false, message: 'Keranjang belanja kosong' });
        }

        const authUser = getAuthUser(req);
        const userId = authUser ? authUser.user_id : null;

        let totalPrice = 0;
        let totalItems = 0;
        items.forEach(it => {
          const qty = Number(it.quantity) || 1;
          const pr = Number(it.price) || 0;
          totalItems += qty;
          totalPrice += (qty * pr);
        });

        const grandTotal = totalPrice + Number(shippingCost);
        const dateStr = new Date().toISOString().slice(2, 10).replace(/-/g, '');
        const randomHex = crypto.randomBytes(2).toString('hex').toUpperCase();
        const orderNumber = `KP-${dateStr}-${randomHex}`;

        const insertOrder = db.prepare(`
          INSERT INTO orders (
            order_number, user_id, customer_name, customer_phone, customer_address,
            courier, payment_method, notes, total_items, total_price, shipping_cost,
            grand_total, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Menunggu Pembayaran')
        `);

        const orderRes = insertOrder.run(
          orderNumber,
          userId,
          customer.name.trim(),
          customer.phone.trim(),
          customer.address.trim(),
          customer.courier || 'J&T Express',
          paymentMethod || 'Transfer Bank (BCA)',
          customer.notes || '-',
          totalItems,
          totalPrice,
          Number(shippingCost),
          grandTotal
        );

        const orderId = Number(orderRes.lastInsertRowid);
        const insertItem = db.prepare(`
          INSERT INTO order_items (
            order_id, product_id, name, color, size, quantity, price, subtotal
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const updateStockPrep = db.prepare('SELECT stock_json, sold_count FROM products WHERE id = ?');
        const saveStockPrep = db.prepare('UPDATE products SET stock_json = ?, sold_count = ? WHERE id = ?');

        items.forEach(it => {
          const itemSubtotal = it.price * it.quantity;
          insertItem.run(
            orderId,
            it.productId,
            it.name,
            it.color,
            it.size,
            it.quantity,
            it.price,
            itemSubtotal
          );

          const prod = updateStockPrep.get(it.productId);
          if (prod) {
            let stockMap = prod.stock_json ? JSON.parse(prod.stock_json) : {};
            if (stockMap[it.size] !== undefined) {
              stockMap[it.size] = Math.max(0, stockMap[it.size] - it.quantity);
            }
            const newSoldCount = (prod.sold_count || 0) + it.quantity;
            saveStockPrep.run(JSON.stringify(stockMap), newSoldCount, it.productId);
          }
        });

        let waMessage = `*HALO ADMIN KAOS POLOS, SAYA INGIN KONFIRMASI PESANAN*\n\n`;
        waMessage += `📋 *No. Pesanan:* ${orderNumber}\n`;
        waMessage += `👤 *Nama Pemesan:* ${customer.name}\n`;
        waMessage += `📞 *No. WhatsApp:* ${customer.phone}\n`;
        waMessage += `📍 *Alamat Pengiriman:*\n${customer.address}\n`;
        waMessage += `🚚 *Ekspedisi:* ${customer.courier || 'J&T Express'}\n`;
        waMessage += `💳 *Metode Pembayaran:* ${paymentMethod || 'Transfer Bank (BCA)'}\n`;
        waMessage += `📝 *Catatan:* ${customer.notes || '-'}\n\n`;
        waMessage += `🛒 *RINCIAN PESANAN:*\n`;

        items.forEach((it, idx) => {
          waMessage += `${idx + 1}. ${it.name}\n   - Warna: ${it.color}\n   - Ukuran: ${it.size}\n   - Jumlah: ${it.quantity} pcs @ Rp ${it.price.toLocaleString('id-ID')}\n   - Subtotal: Rp ${(it.quantity * it.price).toLocaleString('id-ID')}\n`;
        });

        waMessage += `\n📦 Total Kaos: ${totalItems} pcs`;
        waMessage += `\n💰 Subtotal Produk: Rp ${totalPrice.toLocaleString('id-ID')}`;
        waMessage += `\n🚚 Ongkos Kirim: Rp ${Number(shippingCost).toLocaleString('id-ID')}`;
        waMessage += `\n*TOTAL PEMBAYARAN: Rp ${grandTotal.toLocaleString('id-ID')}*`;
        waMessage += `\n\nMohon info nomor rekening & konfirmasi ketersediaan pesanannya. Terima kasih! 🙏`;

        const waUrl = `https://wa.me/6281259490230?text=${encodeURIComponent(waMessage)}`;

        return sendJSON(res, 201, {
          success: true,
          message: 'Pesanan berhasil dicatat dalam database!',
          order: {
            orderId: orderNumber,
            customer,
            items,
            totalItems,
            grandTotal
          },
          whatsappUrl: waUrl
        });
      }

      // 15. PATCH /api/orders/:id/status (Admin Update Status)
      const orderStatusMatch = pathname.match(/^\/api\/orders\/([a-zA-Z0-9_-]+)\/status$/);
      if (orderStatusMatch && method === 'PATCH') {
        const authUser = getAuthUser(req);
        if (!authUser || authUser.role !== 'admin') {
          return sendJSON(res, 403, { success: false, message: 'Akses ditolak: Hanya admin yang diizinkan' });
        }

        const orderNumber = orderStatusMatch[1];
        const body = await parseRequestBody(req);
        const { status } = body;

        const validStatuses = ['Menunggu Pembayaran', 'Diproses', 'Dikirim', 'Selesai', 'Dibatalkan'];
        if (!validStatuses.includes(status)) {
          return sendJSON(res, 400, { success: false, message: 'Status pesanan tidak valid' });
        }

        const update = db.prepare('UPDATE orders SET status = ? WHERE UPPER(order_number) = UPPER(?)').run(status, orderNumber);
        if (update.changes === 0) {
          return sendJSON(res, 404, { success: false, message: 'Pesanan tidak ditemukan' });
        }

        return sendJSON(res, 200, { success: true, message: `Status pesanan diubah menjadi: ${status}` });
      }

      // 16. GET /api/stats (Admin Analytics via SQL Aggregates)
      if (pathname === '/api/stats' && method === 'GET') {
        const totalOrders = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;
        const totalRevenue = db.prepare("SELECT COALESCE(SUM(grand_total), 0) as total FROM orders WHERE status != 'Dibatalkan'").get().total;
        const pendingOrders = db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'Menunggu Pembayaran'").get().count;
        const processingOrders = db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'Diproses'").get().count;
        const shippedOrders = db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'Dikirim'").get().count;
        const completedOrders = db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'Selesai'").get().count;
        const totalItemsSold = db.prepare('SELECT COALESCE(SUM(sold_count), 0) as total FROM products').get().total;
        const totalProducts = db.prepare('SELECT COUNT(*) as count FROM products').get().count;

        return sendJSON(res, 200, {
          success: true,
          data: {
            totalOrders,
            totalRevenue,
            pendingOrders,
            processingOrders,
            shippedOrders,
            completedOrders,
            totalItemsSold,
            totalProducts
          }
        });
      }

      return sendJSON(res, 404, { success: false, message: 'API Endpoint tidak ditemukan' });
    } catch (err) {
      console.error('API Error:', err);
      return sendJSON(res, 500, { success: false, message: 'Internal Server Error', error: err.message });
    }
  }

  // Static files
  serveStatic(req, res, pathname);
});

// Start Server
server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🚀 Toko Kaos Polos FULLSTACK (Node.js + SQLite)`);
  console.log(`🛒 Storefront:   http://localhost:${PORT}`);
  console.log(`⚙️ Admin Panel:  http://localhost:${PORT}/admin.html`);
  console.log(`💾 Database:     SQLite (data/kaos_polos.sqlite)`);
  console.log(`🔑 Admin Login:  admin@kaospolos.com / admin123`);
  console.log(`👤 Customer:     budi@gmail.com / user123`);
  console.log(`=======================================================`);
});
