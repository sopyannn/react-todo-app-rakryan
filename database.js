/**
 * Database Module menggunakan SQLite bawaan (node:sqlite)
 * Menyediakan struktur relasional: users, sessions, products, orders, order_items
 */

const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'kaos_polos.sqlite');
const db = new DatabaseSync(DB_PATH);

// Helper Password Hashing
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return { hash, salt };
}

function verifyPassword(password, hash, salt) {
  const check = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return check === hash;
}

// Inisialisasi Skema Tabel Relasional
function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      role TEXT DEFAULT 'customer',
      phone TEXT,
      address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      role TEXT NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      material TEXT NOT NULL,
      gramasi TEXT,
      price INTEGER NOT NULL,
      original_price INTEGER,
      rating REAL DEFAULT 4.9,
      sold_count INTEGER DEFAULT 0,
      badge TEXT,
      featured INTEGER DEFAULT 0,
      description TEXT,
      features_json TEXT,
      sizes_json TEXT,
      colors_json TEXT,
      stock_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      user_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_address TEXT NOT NULL,
      courier TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      notes TEXT,
      total_items INTEGER NOT NULL,
      total_price INTEGER NOT NULL,
      shipping_cost INTEGER NOT NULL,
      grand_total INTEGER NOT NULL,
      status TEXT DEFAULT 'Menunggu Pembayaran',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id TEXT NOT NULL,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      size TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      price INTEGER NOT NULL,
      subtotal INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
  `);

  seedInitialData();
}

// Seeding Data Default
function seedInitialData() {
  // 1. Seed Admin & Customer default
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  if (userCount === 0) {
    const adminPass = hashPassword('admin123');
    const insertUser = db.prepare(`
      INSERT INTO users (name, email, password_hash, salt, role, phone, address)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertUser.run(
      'Sofyan Ardi (Admin)',
      'admin@kaospolos.com',
      adminPass.hash,
      adminPass.salt,
      'admin',
      '0812-5949-0230',
      'Workshop Kaos Polos, Jl. Industri Konveksi No. 45'
    );

    const userPass = hashPassword('user123');
    insertUser.run(
      'Budi Santoso',
      'budi@gmail.com',
      userPass.hash,
      userPass.salt,
      'customer',
      '081234567890',
      'Jl. Melati No. 12, Tebet, Jakarta Selatan'
    );

    console.log('✅ SQLite: Default users seeded (Admin: admin@kaospolos.com / admin123 | Customer: budi@gmail.com / user123)');
  }

  // 2. Seed Produk dari data/products.json jika tabel kosong
  const prodCount = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
  if (prodCount === 0) {
    const jsonPath = path.join(DATA_DIR, 'products.json');
    if (fs.existsSync(jsonPath)) {
      try {
        const products = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
        const insertProd = db.prepare(`
          INSERT INTO products (
            id, name, category, material, gramasi, price, original_price,
            rating, sold_count, badge, featured, description,
            features_json, sizes_json, colors_json, stock_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        for (const p of products) {
          insertProd.run(
            p.id,
            p.name,
            p.category,
            p.material,
            p.gramasi || '',
            p.price,
            p.originalPrice || null,
            p.rating || 4.9,
            p.soldCount || 0,
            p.badge || 'Distro',
            p.featured ? 1 : 0,
            p.description || '',
            JSON.stringify(p.features || []),
            JSON.stringify(p.sizes || []),
            JSON.stringify(p.colors || []),
            JSON.stringify(p.stock || {})
          );
        }
        console.log(`✅ SQLite: ${products.length} produk berhasil dimigrasikan dari JSON ke SQLite!`);
      } catch (err) {
        console.error('Gagal seed products ke SQLite:', err);
      }
    }
  }

  // 3. Seed Pesanan Contoh jika kosong
  const orderCount = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;
  if (orderCount === 0) {
    const jsonOrdersPath = path.join(DATA_DIR, 'orders.json');
    if (fs.existsSync(jsonOrdersPath)) {
      try {
        const orders = JSON.parse(fs.readFileSync(jsonOrdersPath, 'utf8'));
        const insertOrder = db.prepare(`
          INSERT INTO orders (
            order_number, user_id, customer_name, customer_phone, customer_address,
            courier, payment_method, notes, total_items, total_price, shipping_cost,
            grand_total, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const insertItem = db.prepare(`
          INSERT INTO order_items (
            order_id, product_id, name, color, size, quantity, price, subtotal
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);

        for (const o of orders) {
          const res = insertOrder.run(
            o.orderId,
            2, // default customer Budi Santoso
            o.customer.name,
            o.customer.phone,
            o.customer.address,
            o.customer.courier,
            o.paymentMethod,
            o.customer.notes || '-',
            o.totalItems,
            o.totalPrice,
            o.shippingCost,
            o.grandTotal,
            o.status,
            o.createdAt
          );

          const orderId = Number(res.lastInsertRowid);
          for (const it of o.items) {
            insertItem.run(
              orderId,
              it.productId,
              it.name,
              it.color,
              it.size,
              it.quantity,
              it.price,
              it.subtotal || (it.price * it.quantity)
            );
          }
        }
        console.log(`✅ SQLite: ${orders.length} pesanan contoh berhasil dimigrasikan ke SQLite!`);
      } catch (err) {
        console.error('Gagal seed orders ke SQLite:', err);
      }
    }
  }
}

// Inisialisasi skema saat modul dimuat
initSchema();

module.exports = {
  db,
  hashPassword,
  verifyPassword
};
