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

// Inisialisasi Skema Tabel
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

// Seeding Admin & Pelanggan Default
function seedInitialData() {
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
  }
}

initSchema();

module.exports = { db, hashPassword, verifyPassword };