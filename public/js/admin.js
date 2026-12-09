/**
 * Grosir Kaos Polos - Fullstack Admin Panel Logic
 * Token Auth Guards, SQL Analytics, Order management, Product management
 */

let adminState = {
  adminToken: localStorage.getItem('kaos_admin_token') || null,
  currentTab: 'orders',
  orders: [],
  products: [],
  selectedOrderStatus: 'Semua',
  editingProductId: null
};

function formatRupiah(number) {
  return 'Rp ' + Number(number).toLocaleString('id-ID');
}

function getAuthHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (adminState.adminToken) {
    headers['Authorization'] = `Bearer ${adminState.adminToken}`;
  }
  return headers;
}

document.addEventListener('DOMContentLoaded', () => {
  checkAdminAuth();
  setupAdminEvents();
});

// Verifikasi Auth Admin
async function checkAdminAuth() {
  if (adminState.adminToken) {
    try {
      const res = await fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${adminState.adminToken}` }
      });
      const json = await res.json();
      if (json.success && json.user.role === 'admin') {
        showDashboard();
        return;
      }
    } catch (err) {}
  }

  showLoginScreen();
}

function showLoginScreen() {
  document.getElementById('adminLoginScreen').style.display = 'flex';
  document.getElementById('adminDashboardContainer').style.display = 'none';
}

function showDashboard() {
  document.getElementById('adminLoginScreen').style.display = 'none';
  document.getElementById('adminDashboardContainer').style.display = 'flex';
  initDashboardData();
}

async function initDashboardData() {
  await loadStats();
  await loadOrders();
  await loadProducts();
}

function setupAdminEvents() {
  // Login Form
  document.getElementById('adminLoginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('adminEmail').value.trim();
    const password = document.getElementById('adminPassword').value;
    const errorEl = document.getElementById('adminLoginError');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const json = await res.json();
      if (json.success && json.user.role === 'admin') {
        adminState.adminToken = json.token;
        localStorage.setItem('kaos_admin_token', json.token);
        errorEl.style.display = 'none';
        showDashboard();
      } else {
        errorEl.innerText = json.user && json.user.role !== 'admin' ? 'Akun ini bukan administrator' : (json.message || 'Login gagal');
        errorEl.style.display = 'block';
      }
    } catch (err) {
      errorEl.innerText = 'Kesalahan koneksi ke server';
      errorEl.style.display = 'block';
    }
  });

  // Logout Admin
  document.getElementById('adminLogoutBtn')?.addEventListener('click', async (e) => {
    e.preventDefault();
    if (confirm('Yakin ingin keluar dari Admin Dashboard?')) {
      if (adminState.adminToken) {
        try {
          await fetch('/api/auth/logout', {
            method: 'POST',
            headers: getAuthHeaders()
          });
        } catch (err) {}
      }
      adminState.adminToken = null;
      localStorage.removeItem('kaos_admin_token');
      showLoginScreen();
    }
  });

  // Navigation Tabs
  document.querySelectorAll('.admin-nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const tab = link.dataset.tab;
      switchTab(tab);
    });
  });

  // Filter status pesanan
  document.getElementById('orderStatusFilter')?.addEventListener('change', (e) => {
    adminState.selectedOrderStatus = e.target.value;
    renderOrders();
  });

  // Tombol Tambah Produk
  document.getElementById('btnAddNewProduct')?.addEventListener('click', () => {
    openProductModal();
  });

  // Form Submit Tambah / Edit Produk
  document.getElementById('productForm')?.addEventListener('submit', handleProductFormSubmit);
}

function switchTab(tab) {
  adminState.currentTab = tab;
  document.querySelectorAll('.admin-nav-link').forEach(l => {
    l.classList.toggle('active', l.dataset.tab === tab);
  });

  document.getElementById('sectionOrders').style.display = tab === 'orders' ? 'block' : 'none';
  document.getElementById('sectionProducts').style.display = tab === 'products' ? 'block' : 'none';
}

// ==========================================
// STATS / ANALYTICS
// ==========================================

async function loadStats() {
  try {
    const res = await fetch('/api/stats', { headers: getAuthHeaders() });
    const json = await res.json();
    if (json.success) {
      const s = json.data;
      document.getElementById('statTotalRevenue').innerText = formatRupiah(s.totalRevenue);
      document.getElementById('statTotalOrders').innerText = `${s.totalOrders} Pesanan`;
      document.getElementById('statPendingOrders').innerText = `${s.pendingOrders} Perlu Diproses`;
      document.getElementById('statSoldItems').innerText = `${s.totalItemsSold} Pcs Terjual`;
    }
  } catch (err) {
    console.error('Error load stats:', err);
  }
}

// ==========================================
// ORDERS MANAGEMENT
// ==========================================

async function loadOrders() {
  try {
    const res = await fetch('/api/orders', { headers: getAuthHeaders() });
    const json = await res.json();
    if (json.success) {
      adminState.orders = json.data;
      renderOrders();
    }
  } catch (err) {
    console.error('Error load orders:', err);
  }
}

function renderOrders() {
  const tbody = document.getElementById('ordersTableBody');
  if (!tbody) return;

  let list = [...adminState.orders];
  if (adminState.selectedOrderStatus !== 'Semua') {
    list = list.filter(o => o.status === adminState.selectedOrderStatus);
  }

  if (list.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 3rem; color: #64748b;">
          Belum ada pesanan dengan status ini.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = list.map(order => {
    const dateFormatted = new Date(order.createdAt).toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });

    const itemsSummary = order.items.map(i => `${i.quantity}x ${i.name} (${i.color} - ${i.size})`).join('<br>');

    const cleanPhone = order.customer.phone.replace(/[^0-9]/g, '').replace(/^0/, '62');
    const waText = encodeURIComponent(`Halo Kak ${order.customer.name}, kami dari Toko Kaos Polos mengonfirmasi pesanan #${order.orderId}. Status pesanan Anda saat ini: ${order.status}.`);
    const waUrl = `https://wa.me/${cleanPhone}?text=${waText}`;

    return `
      <tr>
        <td>
          <strong style="color: #0b2f87;">${order.orderId}</strong>
          <div style="font-size: 0.75rem; color: #64748b;">${dateFormatted}</div>
        </td>
        <td>
          <strong>${order.customer.name}</strong>
          <div style="font-size: 0.75rem; color: #64748b;">${order.customer.phone}</div>
          <div style="font-size: 0.75rem; color: #64748b; max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${order.customer.address}</div>
        </td>
        <td style="font-size: 0.8rem; line-height: 1.4;">
          ${itemsSummary}
          <div style="font-size: 0.75rem; color: #0b2f87; font-weight: 700; margin-top: 4px;">Kurir: ${order.customer.courier}</div>
        </td>
        <td>
          <strong style="color: #0b2f87;">${formatRupiah(order.grandTotal)}</strong>
          <div style="font-size: 0.75rem; color: #64748b;">${order.paymentMethod}</div>
        </td>
        <td>
          <select onchange="updateOrderStatus('${order.orderId}', this.value)" style="padding: 0.35rem 0.5rem; border-radius: 6px; font-size: 0.8rem; font-weight: 700; border: 1px solid #cbd5e1;">
            <option value="Menunggu Pembayaran" ${order.status === 'Menunggu Pembayaran' ? 'selected' : ''}>Menunggu Pembayaran</option>
            <option value="Diproses" ${order.status === 'Diproses' ? 'selected' : ''}>Diproses</option>
            <option value="Dikirim" ${order.status === 'Dikirim' ? 'selected' : ''}>Dikirim</option>
            <option value="Selesai" ${order.status === 'Selesai' ? 'selected' : ''}>Selesai</option>
            <option value="Dibatalkan" ${order.status === 'Dibatalkan' ? 'selected' : ''}>Dibatalkan</option>
          </select>
        </td>
        <td>
          <div style="display: flex; gap: 0.4rem;">
            <a href="${waUrl}" target="_blank" style="background: #25d366; color: #fff; padding: 0.35rem 0.65rem; border-radius: 6px; text-decoration: none; font-size: 0.75rem; font-weight: 700; display: inline-flex; align-items: center; gap: 0.25rem;" title="Chat WhatsApp Pelanggan">
              <span>💬</span> <span>WA</span>
            </a>
            <button onclick="viewOrderDetail('${order.orderId}')" style="background: #f1f5f9; border: 1px solid #cbd5e1; padding: 0.35rem 0.65rem; border-radius: 6px; font-size: 0.75rem; font-weight: 600; cursor: pointer;">
              Detail
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

window.updateOrderStatus = async function(orderId, newStatus) {
  try {
    const res = await fetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status: newStatus })
    });
    const json = await res.json();
    if (json.success) {
      alert(`Status pesanan ${orderId} berhasil diubah menjadi: ${newStatus}`);
      await loadStats();
      await loadOrders();
    } else {
      alert(json.message || 'Gagal mengubah status');
    }
  } catch (err) {
    alert('Terjadi kesalahan jaringan');
  }
};

window.viewOrderDetail = function(orderId) {
  const order = adminState.orders.find(o => o.orderId === orderId);
  if (!order) return;

  const modal = document.getElementById('orderDetailModal');
  const content = document.getElementById('orderDetailContent');

  content.innerHTML = `
    <div style="border-bottom: 1px solid #e2e8f0; padding-bottom: 1rem; margin-bottom: 1rem;">
      <h3 style="color: #0b2f87; font-size: 1.25rem;">Pesanan #${order.orderId}</h3>
      <span style="font-size: 0.8rem; color: #64748b;">Dibuat: ${new Date(order.createdAt).toLocaleString('id-ID')}</span>
    </div>

    <div style="margin-bottom: 1rem; font-size: 0.875rem;">
      <h4 style="font-weight: 700; margin-bottom: 0.35rem;">Informasi Pemesan:</h4>
      <p><strong>Nama:</strong> ${order.customer.name}</p>
      <p><strong>WhatsApp:</strong> ${order.customer.phone}</p>
      <p><strong>Alamat Pengiriman:</strong> ${order.customer.address}</p>
      <p><strong>Ekspedisi:</strong> ${order.customer.courier}</p>
      <p><strong>Catatan:</strong> ${order.customer.notes || '-'}</p>
    </div>

    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 1rem; margin-bottom: 1rem;">
      <h4 style="font-weight: 700; margin-bottom: 0.5rem;">Daftar Item:</h4>
      ${order.items.map(i => `
        <div style="display: flex; justify-content: space-between; font-size: 0.85rem; padding: 0.35rem 0; border-bottom: 1px dashed #cbd5e1;">
          <span>${i.quantity}x ${i.name} (${i.color} - Size ${i.size})</span>
          <strong>${formatRupiah(i.price * i.quantity)}</strong>
        </div>
      `).join('')}
      <div style="display: flex; justify-content: space-between; font-size: 0.85rem; padding-top: 0.5rem;">
        <span>Ongkos Kirim:</span>
        <strong>${formatRupiah(order.shippingCost)}</strong>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 1.1rem; font-weight: 800; color: #0b2f87; border-top: 2px solid #cbd5e1; margin-top: 0.5rem; padding-top: 0.5rem;">
        <span>Total Pembayaran:</span>
        <span>${formatRupiah(order.grandTotal)}</span>
      </div>
    </div>
  `;

  modal.classList.add('active');
};

// ==========================================
// PRODUCTS MANAGEMENT
// ==========================================

async function loadProducts() {
  try {
    const res = await fetch('/api/products');
    const json = await res.json();
    if (json.success) {
      adminState.products = json.data;
      renderProducts();
    }
  } catch (err) {
    console.error('Error load products:', err);
  }
}

function renderProducts() {
  const tbody = document.getElementById('productsTableBody');
  if (!tbody) return;

  tbody.innerHTML = adminState.products.map(prod => {
    const totalStock = Object.values(prod.stock || {}).reduce((a, b) => a + Number(b), 0);
    const colorsCount = (prod.colors || []).length;

    return `
      <tr>
        <td>
          <strong>${prod.name}</strong>
          <div style="font-size: 0.75rem; color: #64748b;">${prod.material} (${prod.gramasi})</div>
        </td>
        <td>
          <span style="background: #e0e9fd; color: #0b2f87; font-weight: 700; font-size: 0.75rem; padding: 0.2rem 0.5rem; border-radius: 4px;">
            ${prod.category}
          </span>
        </td>
        <td>
          <strong>${formatRupiah(prod.price)}</strong>
          ${prod.originalPrice ? `<div style="font-size: 0.75rem; color: #94a3b8; text-decoration: line-through;">${formatRupiah(prod.originalPrice)}</div>` : ''}
        </td>
        <td>
          <strong>${totalStock} pcs</strong>
          <div style="font-size: 0.75rem; color: #64748b;">${colorsCount} varian warna</div>
        </td>
        <td>
          <strong>${prod.soldCount || 0} pcs</strong>
        </td>
        <td>
          <div style="display: flex; gap: 0.4rem;">
            <button onclick="editProduct('${prod.id}')" style="background: #0b2f87; color: #fff; border: none; padding: 0.35rem 0.65rem; border-radius: 6px; font-size: 0.75rem; font-weight: 600; cursor: pointer;">
              Edit
            </button>
            <button onclick="deleteProduct('${prod.id}', '${prod.name}')" style="background: #ef4444; color: #fff; border: none; padding: 0.35rem 0.65rem; border-radius: 6px; font-size: 0.75rem; font-weight: 600; cursor: pointer;">
              Hapus
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openProductModal(product = null) {
  const modal = document.getElementById('productFormModal');
  const title = document.getElementById('productModalTitle');

  if (product) {
    adminState.editingProductId = product.id;
    title.innerText = 'Edit Produk Kaos';
    document.getElementById('prodName').value = product.name;
    document.getElementById('prodCategory').value = product.category;
    document.getElementById('prodPrice').value = product.price;
    document.getElementById('prodOriginalPrice').value = product.originalPrice || '';
    document.getElementById('prodMaterial').value = product.material;
    document.getElementById('prodGramasi').value = product.gramasi || '';
    document.getElementById('prodBadge').value = product.badge || 'Distro';
    document.getElementById('prodDescription').value = product.description || '';

    const s = product.stock || {};
    document.getElementById('stockS').value = s.S || 50;
    document.getElementById('stockM').value = s.M || 50;
    document.getElementById('stockL').value = s.L || 50;
    document.getElementById('stockXL').value = s.XL || 50;
    document.getElementById('stockXXL').value = s.XXL || 50;
    document.getElementById('stock3XL').value = s['3XL'] || 20;
  } else {
    adminState.editingProductId = null;
    title.innerText = 'Tambah Produk Kaos Baru';
    document.getElementById('productForm').reset();
    document.getElementById('stockS').value = 50;
    document.getElementById('stockM').value = 50;
    document.getElementById('stockL').value = 50;
    document.getElementById('stockXL').value = 50;
    document.getElementById('stockXXL').value = 50;
    document.getElementById('stock3XL').value = 20;
  }

  modal.classList.add('active');
}

window.editProduct = function(productId) {
  const product = adminState.products.find(p => p.id === productId);
  if (product) openProductModal(product);
};

window.deleteProduct = async function(productId, productName) {
  if (!confirm(`Yakin ingin menghapus produk "${productName}"?`)) return;

  try {
    const res = await fetch(`/api/products/${productId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    const json = await res.json();
    if (json.success) {
      alert('Produk berhasil dihapus');
      await loadProducts();
      await loadStats();
    } else {
      alert(json.message || 'Gagal menghapus produk');
    }
  } catch (err) {
    alert('Terjadi kesalahan koneksi');
  }
};

async function handleProductFormSubmit(e) {
  e.preventDefault();

  const payload = {
    name: document.getElementById('prodName').value,
    category: document.getElementById('prodCategory').value,
    price: Number(document.getElementById('prodPrice').value),
    originalPrice: Number(document.getElementById('prodOriginalPrice').value) || null,
    material: document.getElementById('prodMaterial').value,
    gramasi: document.getElementById('prodGramasi').value,
    badge: document.getElementById('prodBadge').value,
    description: document.getElementById('prodDescription').value,
    stock: {
      S: Number(document.getElementById('stockS').value) || 0,
      M: Number(document.getElementById('stockM').value) || 0,
      L: Number(document.getElementById('stockL').value) || 0,
      XL: Number(document.getElementById('stockXL').value) || 0,
      XXL: Number(document.getElementById('stockXXL').value) || 0,
      '3XL': Number(document.getElementById('stock3XL').value) || 0
    }
  };

  const isEdit = Boolean(adminState.editingProductId);
  const url = isEdit ? `/api/products/${adminState.editingProductId}` : '/api/products';
  const method = isEdit ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method,
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (json.success) {
      alert(isEdit ? 'Produk berhasil diperbarui!' : 'Produk baru berhasil ditambahkan!');
      document.getElementById('productFormModal').classList.remove('active');
      await loadProducts();
      await loadStats();
    } else {
      alert(json.message || 'Gagal menyimpan produk');
    }
  } catch (err) {
    alert('Terjadi kesalahan koneksi');
  }
}
