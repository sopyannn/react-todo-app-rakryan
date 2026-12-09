# 👕 Toko Online Grosir Kaos Polos (True Fullstack Architecture)

Aplikasi web e-commerce kaos polos berarsitektur **True Fullstack** yang mencakup:
- **Frontend (Toko Online):** Katalog responsif, live colorizer kaos interaktif, keranjang belanja, checkout WhatsApp otomatis, sistem login/register pelanggan, dan riwayat pesanan.
- **Backend (Node.js REST API):** Arsitektur modular, session-based Bearer Token authentication, hashing password PBKDF2, route guard otorisasi admin.
- **Database (SQLite 3 Relasional):** Menggunakan engine native `node:sqlite` bawaan Node.js tanpa dependensi eksternal, lengkap dengan tabel relasional, foreign keys, dan transaksi.
- **Admin Panel:** Proteksi login khusus administrator, dashboard analitik SQL, manajemen pesanan, dan CRUD produk & stok per ukuran.

Sesuai dengan banner resmi:
- **Warna Tema:** Navy Blue (`#0B2F87`) & Yellow Accent (`#F5BA13`)
- **WhatsApp Toko:** 0812-5949-0230
- **Email:** Sofyan_ardi@gmail.com

---

## 🔑 Akun Bawaan untuk Uji Coba

| Peran (Role) | Email | Kata Sandi | Kegunaan |
|---|---|---|---|
| **Administrator** | `admin@kaospolos.com` | `admin123` | Masuk ke Dashboard Admin (`/admin.html`), kelola pesanan, ubah status, edit katalog & stok |
| **Pelanggan (Customer)** | `budi@gmail.com` | `user123` | Masuk di toko online (`/`), data otomatis terisi di checkout, dan melihat riwayat belanja |

---

## 🗄️ Struktur Database SQLite Relasional (`data/kaos_polos.sqlite`)

1. **`users`** : Menyimpan data pembeli dan admin (`id`, `name`, `email`, `password_hash`, `salt`, `role`, `phone`, `address`).
2. **`sessions`** : Menyimpan token otentikasi login aktif (`token`, `user_id`, `role`, `expires_at`).
3. **`products`** : Menyimpan katalog kaos, spesifikasi gramasi, bahan, harga, rating, warna, ukuran, dan stok JSON per ukuran.
4. **`orders`** : Menyimpan data transaksi pesanan (`id`, `order_number`, `user_id`, `customer_name`, `customer_phone`, `customer_address`, `courier`, `payment_method`, `total_price`, `grand_total`, `status`).
5. **`order_items`** : Menyimpan rincian setiap kaos yang dibeli dalam suatu pesanan (`order_id`, `product_id`, `color`, `size`, `quantity`, `price`, `subtotal`).

---

## 📡 Daftar REST API Endpoints

### Autentikasi Pengguna & Sesi
- `POST /api/auth/register` : Registrasi akun pembeli baru
- `POST /api/auth/login` : Login pembeli atau admin (mengembalikan token sesi)
- `GET /api/auth/me` : Cek profil pengguna yang sedang login (`Authorization: Bearer <token>`)
- `POST /api/auth/logout` : Menghapus sesi aktif
- `GET /api/user/orders` : Mengambil riwayat belanja akun pembeli yang sedang login

### Katalog Produk
- `GET /api/products` : Mengambil daftar produk (filter `category`, `search`, `sort`)
- `GET /api/products/:id` : Mengambil rincian 1 produk kaos
- `POST /api/products` : Menambah produk kaos baru (*Khusus Admin*)
- `PUT /api/products/:id` : Memperbarui data/stok produk (*Khusus Admin*)
- `DELETE /api/products/:id` : Menghapus produk (*Khusus Admin*)

### Pesanan & Transaksi
- `GET /api/orders` : Mengambil seluruh pesanan masuk (*Khusus Admin*)
- `GET /api/orders/:id` : Lacak status pesanan pembeli berdasarkan Order ID
- `POST /api/orders` : Membuat pesanan baru, mengurangi stok di SQLite, dan membuat format pesan WhatsApp
- `PATCH /api/orders/:id/status` : Mengubah status pesanan (*Khusus Admin*)
- `GET /api/stats` : Mengambil ringkasan omset & statistik penjualan via agregasi SQL

---

## 📂 Struktur Direktori Proyek

```
toko-kaos-polos/
├── server.js              # Server Backend HTTP REST API & Static Server
├── database.js            # Inisialisasi Skema SQLite, Hash Password & Seeding
├── package.json           # Konfigurasi Proyek Node.js
├── README.md              # Dokumentasi Fullstack
├── data/
│   ├── kaos_polos.sqlite  # Database SQLite Relasional Utama
│   ├── products.json      # Backup seed data produk
│   └── orders.json        # Backup seed data pesanan
└── public/
    ├── index.html         # Frontend Toko Online Pembeli
    ├── admin.html         # Frontend Dashboard Admin Terproteksi
    ├── css/
    │   ├── style.css      # Desain responsif toko (Navy & Yellow theme)
    │   └── admin.css      # Desain dashboard admin
    ├── js/
    │   ├── app.js         # Logika Toko, Autentikasi Pelanggan, Keranjang, Checkout
    │   └── admin.js       # Logika Admin, Token Guards, CRUD & SQL Analytics
    └── assets/
        └── banner.jpg     # Banner promosi kaos polos resmi
```

---

## 🏃 Cara Menjalankan

1. Masuk ke folder proyek di terminal:
   ```bash
   cd "C:\Users\MyBook Hype\.gemini\antigravity\scratch\toko-kaos-polos"
   ```

2. Jalankan server:
   ```bash
   node server.js
   ```

3. Buka di browser:
   - **Toko Online Pembeli:** [http://localhost:3000](http://localhost:3000)
   - **Dashboard Admin:** [http://localhost:3000/admin.html](http://localhost:3000/admin.html)
