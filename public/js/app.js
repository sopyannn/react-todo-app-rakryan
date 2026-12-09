/**
 * Grosir Kaos Polos - Fullstack Frontend Client Logic
 * Handling Catalog, SQLite Cart, Checkout, WA generator, Order Tracking,
 * Customer Authentication (Login, Register, Profile, Order History)
 */

// State Aplikasi
let state = {
  products: [],
  cart: JSON.parse(localStorage.getItem('kaos_cart') || '[]'),
  user: JSON.parse(localStorage.getItem('kaos_user') || 'null'),
  token: localStorage.getItem('kaos_token') || null,
  selectedCategory: 'Semua',
  searchQuery: '',
  sortBy: 'popular',
  activeProduct: null,
  selectedColor: null,
  selectedSize: null,
  quantity: 1
};

// Helper SVG T-Shirt Generator dengan warna dinamis
function generateTshirtSvg(colorHex = '#111827', width = 140, height = 150) {
  const isLight = colorHex.toLowerCase() === '#f8fafc' || colorHex.toLowerCase() === '#ffffff' || colorHex.toLowerCase() === '#f5f5f4';
  const strokeColor = isLight ? '#cbd5e1' : 'rgba(0,0,0,0.2)';
  const collarColor = isLight ? '#e2e8f0' : 'rgba(0,0,0,0.15)';
  const shadowColor = isLight ? 'rgba(0,0,0,0.06)' : 'rgba(0,0,0,0.25)';

  return `
    <svg width="${width}" height="${height}" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M55 45 L30 75 L52 95 L65 78 L65 175 C65 180 70 185 76 185 L124 185 C130 185 135 180 135 175 L135 78 L148 95 L170 75 L145 45 C135 45 125 43 118 43 C113 52 107 58 100 58 C93 58 87 52 82 43 C75 43 65 45 55 45 Z" 
            fill="${colorHex}" 
            stroke="${strokeColor}" 
            stroke-width="2.5" 
            stroke-linejoin="round"/>
      <path d="M65 78 L65 175" stroke="${shadowColor}" stroke-width="1.5" stroke-dasharray="3 3"/>
      <path d="M135 78 L135 175" stroke="${shadowColor}" stroke-width="1.5" stroke-dasharray="3 3"/>
      <line x1="70" y1="178" x2="130" y2="178" stroke="${shadowColor}" stroke-width="1.5" stroke-dasharray="2 2"/>
      <path d="M82 43 C87 52 93 58 100 58 C107 58 113 52 118 43 C113 47 107 51 100 51 C93 51 87 47 82 43 Z" 
            fill="${collarColor}" 
            stroke="${strokeColor}" 
            stroke-width="1.5"/>
      <rect x="94" y="45" width="12" height="7" rx="1.5" fill="rgba(255,255,255,0.7)"/>
    </svg>
  `;
}

// Format Rupiah
function formatRupiah(number) {
  return 'Rp ' + Number(number).toLocaleString('id-ID');
}

// Toast Notifikasi
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  
  let icon = '🔔';
  if (type === 'success') icon = '✅';
  if (type === 'error') icon = '⚠️';

  toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// Inisialisasi
document.addEventListener('DOMContentLoaded', () => {
  fetchProducts();
  updateCartBadge();
  initUserAuth();
  setupEventListeners();
});

// Autentikasi Pengguna saat halaman dimuat
async function initUserAuth() {
  if (state.token) {
    try {
      const res = await fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${state.token}` }
      });
      const data = await res.json();
      if (data.success) {
        state.user = data.user;
        localStorage.setItem('kaos_user', JSON.stringify(data.user));
      } else {
        logoutUser(false);
      }
    } catch (err) {
      console.warn('Gagal verifikasi sesi');
    }
  }
  renderAuthNavbar();
}

function renderAuthNavbar() {
  const container = document.getElementById('userNavArea');
  if (!container) return;

  if (state.user) {
    const firstName = state.user.name.split(' ')[0];
    container.innerHTML = `
      <div style="position: relative; display: inline-block;">
        <button id="userDropdownBtn" style="background: #e0e9fd; color: #0b2f87; border: 1px solid #bfdbfe; padding: 0.5rem 0.85rem; border-radius: 8px; font-weight: 700; font-size: 0.85rem; cursor: pointer; display: flex; align-items: center; gap: 0.4rem;">
          <span>👤 ${firstName}</span>
          <span style="font-size: 0.7rem;">▾</span>
        </button>
        <div id="userDropdownMenu" style="display: none; position: absolute; right: 0; top: 110%; background: #fff; min-width: 190px; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); border-radius: 8px; border: 1px solid #e2e8f0; z-index: 50; overflow: hidden;">
          <div style="padding: 0.75rem 1rem; border-bottom: 1px solid #f1f5f9; font-size: 0.8rem;">
            <div style="font-weight: 700; color: #1e293b;">${state.user.name}</div>
            <div style="color: #64748b; font-size: 0.75rem;">${state.user.email}</div>
          </div>
          <a href="#" onclick="openMyOrdersModal(event)" style="display: block; padding: 0.65rem 1rem; font-size: 0.85rem; color: #334155; text-decoration: none; font-weight: 600;">
            📦 Riwayat Pesanan
          </a>
          <a href="#" onclick="logoutUser(true, event)" style="display: block; padding: 0.65rem 1rem; font-size: 0.85rem; color: #ef4444; text-decoration: none; font-weight: 600; border-top: 1px solid #f1f5f9;">
            🚪 Keluar (Logout)
          </a>
        </div>
      </div>
    `;

    document.getElementById('userDropdownBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const menu = document.getElementById('userDropdownMenu');
      menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
    });

    document.addEventListener('click', () => {
      const menu = document.getElementById('userDropdownMenu');
      if (menu) menu.style.display = 'none';
    });
  } else {
    container.innerHTML = `
      <button onclick="openAuthModal('login')" style="background: transparent; color: #0b2f87; border: 1px solid #0b2f87; padding: 0.5rem 0.85rem; border-radius: 8px; font-weight: 700; font-size: 0.85rem; cursor: pointer; display: flex; align-items: center; gap: 0.35rem;">
        <span>Masuk / Daftar</span>
      </button>
    `;
  }
}

// Buka Modal Auth (Login / Register)
window.openAuthModal = function(tab = 'login') {
  switchAuthTab(tab);
  document.getElementById('authModal').classList.add('active');
};

window.switchAuthTab = function(tab) {
  const isLogin = tab === 'login';
  document.getElementById('authTabLogin').classList.toggle('active', isLogin);
  document.getElementById('authTabRegister').classList.toggle('active', !isLogin);
  document.getElementById('loginFormContainer').style.display = isLogin ? 'block' : 'none';
  document.getElementById('registerFormContainer').style.display = !isLogin ? 'block' : 'none';
};

window.logoutUser = async function(showAlert = true, e = null) {
  if (e) e.preventDefault();
  if (state.token) {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${state.token}` }
      });
    } catch (err) {}
  }
  state.user = null;
  state.token = null;
  localStorage.removeItem('kaos_user');
  localStorage.removeItem('kaos_token');
  renderAuthNavbar();
  if (showAlert) showToast('Anda telah keluar dari akun.', 'info');
};

// Setup Event Listeners
function setupEventListeners() {
  // Filter Kategori
  document.querySelectorAll('.pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.selectedCategory = btn.dataset.category;
      filterAndRenderProducts();
    });
  });

  // Pencarian
  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value.trim();
      filterAndRenderProducts();
    });
  }

  // Pengurutan (Sort)
  const sortSelect = document.getElementById('sortSelect');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      filterAndRenderProducts();
    });
  }

  // Cart Drawer Toggles
  document.getElementById('cartBtn')?.addEventListener('click', openCartDrawer);
  document.getElementById('closeCartBtn')?.addEventListener('click', closeCartDrawer);
  document.getElementById('cartBackdrop')?.addEventListener('click', closeCartDrawer);

  // Close modals on backdrop or close button
  document.querySelectorAll('.modal-close-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.modal-backdrop').forEach(modal => modal.classList.remove('active'));
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('active');
      }
    });
  });

  // Quantity in modal
  document.getElementById('qtyMinus')?.addEventListener('click', () => {
    if (state.quantity > 1) {
      state.quantity--;
      document.getElementById('qtyInput').value = state.quantity;
    }
  });

  document.getElementById('qtyPlus')?.addEventListener('click', () => {
    const maxStock = getSelectedStock();
    if (state.quantity < maxStock) {
      state.quantity++;
      document.getElementById('qtyInput').value = state.quantity;
    } else {
      showToast(`Stok maksimal untuk varian ini adalah ${maxStock} pcs`, 'error');
    }
  });

  document.getElementById('qtyInput')?.addEventListener('change', (e) => {
    let val = parseInt(e.target.value) || 1;
    const maxStock = getSelectedStock();
    if (val < 1) val = 1;
    if (val > maxStock) {
      val = maxStock;
      showToast(`Stok disesuaikan ke maksimal: ${maxStock} pcs`, 'error');
    }
    state.quantity = val;
    e.target.value = val;
  });

  // Add to Cart
  document.getElementById('btnAddToCart')?.addEventListener('click', () => {
    addToCart(state.activeProduct, state.selectedColor, state.selectedSize, state.quantity);
    closeProductModal();
  });

  // Buy Now
  document.getElementById('btnBuyNow')?.addEventListener('click', () => {
    addToCart(state.activeProduct, state.selectedColor, state.selectedSize, state.quantity);
    closeProductModal();
    openCheckoutModal();
  });

  // Checkout button in Cart Drawer
  document.getElementById('btnOpenCheckout')?.addEventListener('click', () => {
    closeCartDrawer();
    openCheckoutModal();
  });

  // Checkout Form Submission
  document.getElementById('checkoutForm')?.addEventListener('submit', handleCheckoutSubmit);

  // Tracking Form Submission
  document.getElementById('trackBtn')?.addEventListener('click', handleTrackOrder);
  document.getElementById('trackOrderInput')?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleTrackOrder();
  });

  // Form Login
  document.getElementById('loginForm')?.addEventListener('submit', handleLoginFormSubmit);

  // Form Register
  document.getElementById('registerForm')?.addEventListener('submit', handleRegisterFormSubmit);
}

// Handlers Login & Register
async function handleLoginFormSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (data.success) {
      state.user = data.user;
      state.token = data.token;
      localStorage.setItem('kaos_user', JSON.stringify(data.user));
      localStorage.setItem('kaos_token', data.token);

      document.getElementById('authModal').classList.remove('active');
      renderAuthNavbar();
      showToast(data.message, 'success');
    } else {
      showToast(data.message || 'Login gagal', 'error');
    }
  } catch (err) {
    showToast('Terjadi kesalahan koneksi server', 'error');
  }
}

async function handleRegisterFormSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const phone = document.getElementById('regPhone').value.trim();
  const address = document.getElementById('regAddress').value.trim();

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, phone, address })
    });
    const data = await res.json();
    if (data.success) {
      state.user = data.user;
      state.token = data.token;
      localStorage.setItem('kaos_user', JSON.stringify(data.user));
      localStorage.setItem('kaos_token', data.token);

      document.getElementById('authModal').classList.remove('active');
      renderAuthNavbar();
      showToast(data.message, 'success');
    } else {
      showToast(data.message || 'Registrasi gagal', 'error');
    }
  } catch (err) {
    showToast('Terjadi kesalahan koneksi server', 'error');
  }
}

// Buka Modal Riwayat Pesanan Saya
window.openMyOrdersModal = async function(e = null) {
  if (e) e.preventDefault();
  if (!state.token) {
    openAuthModal('login');
    return;
  }

  const modal = document.getElementById('myOrdersModal');
  const container = document.getElementById('myOrdersList');
  container.innerHTML = '<p style="text-align:center; padding: 2rem;">Memuat riwayat pesanan Anda...</p>';
  modal.classList.add('active');

  try {
    const res = await fetch('/api/user/orders', {
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    const data = await res.json();

    if (data.success && data.data.length > 0) {
      container.innerHTML = data.data.map(o => `
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 1rem; margin-bottom: 1rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed #cbd5e1; padding-bottom: 0.5rem; margin-bottom: 0.5rem;">
            <div>
              <strong style="color: #0b2f87; font-size: 0.95rem;">#${o.orderId}</strong>
              <div style="font-size: 0.75rem; color: #64748b;">${new Date(o.createdAt).toLocaleString('id-ID')}</div>
            </div>
            <span style="background: #e0e7ff; color: #3730a3; padding: 0.25rem 0.65rem; border-radius: 999px; font-size: 0.75rem; font-weight: 700;">
              ${o.status}
            </span>
          </div>

          <div style="font-size: 0.85rem; margin-bottom: 0.5rem;">
            ${o.items.map(it => `
              <div style="display: flex; justify-content: space-between; padding: 0.2rem 0;">
                <span>${it.quantity}x ${it.name} (${it.color} - ${it.size})</span>
                <strong>${formatRupiah(it.price * it.quantity)}</strong>
              </div>
            `).join('')}
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.95rem; font-weight: 800; border-top: 1px solid #e2e8f0; padding-top: 0.5rem;">
            <span>Total Tagihan:</span>
            <span style="color: #0b2f87;">${formatRupiah(o.grandTotal)}</span>
          </div>
        </div>
      `).join('');
    } else {
      container.innerHTML = `
        <div style="text-align: center; padding: 3rem 1rem; color: #64748b;">
          <span style="font-size: 2.5rem;">📦</span>
          <h4>Belum Ada Pesanan</h4>
          <p style="font-size: 0.85rem; margin-top: 0.25rem;">Pesanan yang Anda buat saat login akan otomatis muncul di sini.</p>
        </div>
      `;
    }
  } catch (err) {
    container.innerHTML = '<p style="color: #ef4444; text-align: center;">Gagal memuat pesanan</p>';
  }
};

// Fetch Produk dari SQLite REST API
async function fetchProducts() {
  try {
    const res = await fetch('/api/products');
    const data = await res.json();
    if (data.success) {
      state.products = data.data;
      filterAndRenderProducts();
    }
  } catch (err) {
    console.error('Gagal memuat produk:', err);
    showToast('Gagal memuat produk dari server', 'error');
  }
}

// Filter dan Render Produk ke Grid
function filterAndRenderProducts() {
  let list = [...state.products];

  if (state.selectedCategory !== 'Semua') {
    list = list.filter(p => p.category.toLowerCase() === state.selectedCategory.toLowerCase());
  }

  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    list = list.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.material.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
    );
  }

  if (state.sortBy === 'price-asc') {
    list.sort((a, b) => a.price - b.price);
  } else if (state.sortBy === 'price-desc') {
    list.sort((a, b) => b.price - a.price);
  } else if (state.sortBy === 'popular') {
    list.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
  }

  renderProductGrid(list);
}

// Render Produk ke Grid HTML
function renderProductGrid(products) {
  const grid = document.getElementById('productGrid');
  if (!grid) return;

  if (products.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 1rem; color: #64748b;">
        <div style="font-size: 3rem; margin-bottom: 1rem;">🔍</div>
        <h3>Produk tidak ditemukan</h3>
        <p>Coba kata kunci pencarian atau kategori lain.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = products.map(product => {
    const defaultColor = product.colors && product.colors.length > 0 ? product.colors[0] : { hex: '#111827', name: 'Hitam' };
    const tshirtSvg = generateTshirtSvg(defaultColor.hex, 140, 140);

    const swatchesHtml = (product.colors || []).slice(0, 5).map(c => `
      <div class="color-dot" style="background-color: ${c.hex};" title="${c.name}" onclick="event.stopPropagation(); changeCardColor('${product.id}', '${c.hex}')"></div>
    `).join('');

    const moreColors = (product.colors || []).length > 5 ? `<span class="color-dot-more">+${product.colors.length - 5}</span>` : '';

    return `
      <div class="product-card" onclick="openProductModal('${product.id}')">
        <div class="product-card-top" id="cardTop-${product.id}">
          <span class="product-badge">${product.badge || 'Distro'}</span>
          <div class="tshirt-preview-box" id="tshirtSvgBox-${product.id}">
            ${tshirtSvg}
          </div>
        </div>
        <div class="product-card-body">
          <div class="product-meta">
            <span class="product-category">${product.category}</span>
            <div class="product-rating">
              <span>⭐</span> ${product.rating || '4.9'} <span style="color: #94a3b8; font-weight: 400;">(${product.soldCount || 0} terjual)</span>
            </div>
          </div>
          <h3 class="product-title">${product.name}</h3>
          <div class="product-material">
            <span>🧵</span> ${product.material}
          </div>

          <div class="color-swatch-list">
            ${swatchesHtml}
            ${moreColors}
          </div>

          <div class="product-card-footer">
            <div class="price-box">
              <span class="current-price">${formatRupiah(product.price)}</span>
              ${product.originalPrice ? `<span class="original-price">${formatRupiah(product.originalPrice)}</span>` : ''}
            </div>
            <button class="btn-select-product" onclick="event.stopPropagation(); openProductModal('${product.id}')">
              <span>Beli</span>
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

window.changeCardColor = function(productId, hex) {
  const box = document.getElementById(`tshirtSvgBox-${productId}`);
  if (box) {
    box.innerHTML = generateTshirtSvg(hex, 140, 140);
  }
};

window.openProductModal = function(productId) {
  const product = state.products.find(p => p.id === productId);
  if (!product) return;

  state.activeProduct = product;
  state.selectedColor = product.colors && product.colors.length > 0 ? product.colors[0] : { name: 'Hitam', hex: '#111827' };
  state.selectedSize = product.sizes && product.sizes.length > 0 ? product.sizes[0] : 'L';
  state.quantity = 1;

  document.getElementById('modalProductTitle').innerText = product.name;
  document.getElementById('modalProductCategory').innerText = product.category;
  document.getElementById('modalProductRating').innerHTML = `⭐ ${product.rating} <span style="color:#64748b; font-weight:normal;">(${product.soldCount} terjual)</span>`;
  document.getElementById('modalProductPrice').innerText = formatRupiah(product.price);
  document.getElementById('modalProductOriginalPrice').innerText = product.originalPrice ? formatRupiah(product.originalPrice) : '';
  document.getElementById('modalProductDesc').innerText = product.description;
  document.getElementById('modalProductMaterial').innerText = product.material;
  document.getElementById('modalProductGramasi').innerText = product.gramasi || '150 gr/m2';

  const featuresList = document.getElementById('modalProductFeatures');
  if (featuresList && product.features) {
    featuresList.innerHTML = product.features.map(f => `<li>✓ ${f}</li>`).join('');
  }

  updateModalTshirtVisual();

  const colorContainer = document.getElementById('modalColorChips');
  colorContainer.innerHTML = (product.colors || []).map(c => `
    <button type="button" class="color-chip-btn ${c.name === state.selectedColor.name ? 'selected' : ''}" 
            onclick="selectModalColor('${c.name}', '${c.hex}')">
      <span class="color-dot" style="background-color: ${c.hex};"></span>
      <span>${c.name}</span>
    </button>
  `).join('');

  renderModalSizeChips();

  document.getElementById('qtyInput').value = 1;
  updateStockBadge();

  document.getElementById('productDetailModal').classList.add('active');
};

function selectModalColor(name, hex) {
  state.selectedColor = { name, hex };
  updateModalTshirtVisual();

  document.querySelectorAll('#modalColorChips .color-chip-btn').forEach(btn => {
    btn.classList.toggle('selected', btn.innerText.includes(name));
  });
}

function selectModalSize(size) {
  state.selectedSize = size;
  renderModalSizeChips();
  updateStockBadge();
}

function renderModalSizeChips() {
  const sizeContainer = document.getElementById('modalSizeChips');
  if (!state.activeProduct || !sizeContainer) return;

  sizeContainer.innerHTML = (state.activeProduct.sizes || []).map(s => {
    const stock = (state.activeProduct.stock && state.activeProduct.stock[s]) || 0;
    const isOutOfStock = stock <= 0;
    return `
      <button type="button" class="size-chip-btn ${s === state.selectedSize ? 'selected' : ''}" 
              ${isOutOfStock ? 'disabled style="opacity: 0.4; cursor: not-allowed;"' : ''}
              onclick="selectModalSize('${s}')">
        ${s}
      </button>
    `;
  }).join('');
}

function updateModalTshirtVisual() {
  const container = document.getElementById('modalTshirtPreview');
  const label = document.getElementById('modalSelectedColorName');
  if (container && state.selectedColor) {
    container.innerHTML = generateTshirtSvg(state.selectedColor.hex, 200, 220);
  }
  if (label && state.selectedColor) {
    label.innerText = `Warna: ${state.selectedColor.name}`;
  }
}

function getSelectedStock() {
  if (!state.activeProduct || !state.selectedSize) return 99;
  return (state.activeProduct.stock && state.activeProduct.stock[state.selectedSize]) || 50;
}

function updateStockBadge() {
  const stockEl = document.getElementById('modalStockInfo');
  if (!stockEl) return;
  const stock = getSelectedStock();
  stockEl.innerHTML = `Stok Size <strong>${state.selectedSize}</strong>: <span style="color: ${stock > 10 ? '#10b981' : '#ef4444'}; font-weight: 700;">${stock} pcs</span>`;
}

function closeProductModal() {
  document.getElementById('productDetailModal')?.classList.remove('active');
}

// CART
function addToCart(product, color, size, quantity) {
  if (!product || !color || !size) return;

  const existingIndex = state.cart.findIndex(item =>
    item.productId === product.id &&
    item.color === color.name &&
    item.size === size
  );

  if (existingIndex > -1) {
    state.cart[existingIndex].quantity += quantity;
  } else {
    state.cart.push({
      productId: product.id,
      name: product.name,
      color: color.name,
      colorHex: color.hex,
      size: size,
      price: product.price,
      quantity: quantity
    });
  }

  saveCart();
  updateCartBadge();
  showToast(`Berhasil menambahkan ${quantity}x ${product.name} (${color.name} - ${size}) ke keranjang!`, 'success');
}

function saveCart() {
  localStorage.setItem('kaos_cart', JSON.stringify(state.cart));
}

function updateCartBadge() {
  const totalItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  const badge = document.getElementById('cartBadge');
  if (badge) {
    badge.innerText = totalItems;
    badge.style.display = totalItems > 0 ? 'inline-block' : 'none';
  }
}

function openCartDrawer() {
  renderCartItems();
  document.getElementById('cartDrawer').classList.add('open');
  document.getElementById('cartBackdrop').classList.add('active');
}

function closeCartDrawer() {
  document.getElementById('cartDrawer').classList.remove('open');
  document.getElementById('cartBackdrop').classList.remove('active');
}

function renderCartItems() {
  const container = document.getElementById('cartItemList');
  const subtotalEl = document.getElementById('cartSubtotal');
  const totalCountEl = document.getElementById('cartTotalItemsCount');

  if (!container) return;

  if (state.cart.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 3rem 1rem; color: #64748b;">
        <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">🛒</div>
        <h4>Keranjang Belanja Kosong</h4>
        <p style="font-size: 0.85rem; margin-top: 0.25rem;">Yuk pilih kaos polos favoritmu sekarang!</p>
      </div>
    `;
    if (subtotalEl) subtotalEl.innerText = 'Rp 0';
    if (totalCountEl) totalCountEl.innerText = '0';
    document.getElementById('btnOpenCheckout').disabled = true;
    return;
  }

  document.getElementById('btnOpenCheckout').disabled = false;

  let subtotal = 0;
  let totalItems = 0;

  container.innerHTML = state.cart.map((item, index) => {
    const itemSubtotal = item.price * item.quantity;
    subtotal += itemSubtotal;
    totalItems += item.quantity;

    return `
      <div class="cart-item-card">
        <div style="width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; background: #fff; border-radius: 8px; border: 1px solid #e2e8f0;">
          ${generateTshirtSvg(item.colorHex || '#111827', 36, 36)}
        </div>
        <div class="cart-item-info">
          <div class="cart-item-title">${item.name}</div>
          <div class="cart-item-variant">Warna: <strong>${item.color}</strong> | Size: <strong>${item.size}</strong></div>
          <div class="cart-item-price">${item.quantity} x ${formatRupiah(item.price)} = <strong>${formatRupiah(itemSubtotal)}</strong></div>
        </div>
        <button class="cart-item-remove" title="Hapus Item" onclick="removeCartItem(${index})">✕</button>
      </div>
    `;
  }).join('');

  if (subtotalEl) subtotalEl.innerText = formatRupiah(subtotal);
  if (totalCountEl) totalCountEl.innerText = totalItems;
}

window.removeCartItem = function(index) {
  state.cart.splice(index, 1);
  saveCart();
  updateCartBadge();
  renderCartItems();
};

// CHECKOUT & WHATSAPP GENERATION
function openCheckoutModal() {
  if (state.cart.length === 0) {
    showToast('Keranjang Anda masih kosong!', 'error');
    return;
  }

  // Pre-fill user data jika user sedang login
  if (state.user) {
    const nameEl = document.getElementById('custName');
    const phoneEl = document.getElementById('custPhone');
    const addressEl = document.getElementById('custAddress');
    if (nameEl && !nameEl.value) nameEl.value = state.user.name || '';
    if (phoneEl && !phoneEl.value) phoneEl.value = state.user.phone || '';
    if (addressEl && !addressEl.value) addressEl.value = state.user.address || '';
  }

  const summaryContainer = document.getElementById('checkoutSummaryItems');
  const subtotalEl = document.getElementById('checkoutSubtotal');
  const shippingEl = document.getElementById('checkoutShipping');
  const grandTotalEl = document.getElementById('checkoutGrandTotal');

  let subtotal = 0;
  let totalQty = 0;

  summaryContainer.innerHTML = state.cart.map(item => {
    const lineTotal = item.price * item.quantity;
    subtotal += lineTotal;
    totalQty += item.quantity;
    return `
      <div style="display: flex; justify-content: space-between; font-size: 0.85rem; padding: 0.35rem 0; border-bottom: 1px dashed #e2e8f0;">
        <span>${item.quantity}x ${item.name} (${item.color} - ${item.size})</span>
        <strong>${formatRupiah(lineTotal)}</strong>
      </div>
    `;
  }).join('');

  const shippingCost = 15000;
  const grandTotal = subtotal + shippingCost;

  subtotalEl.innerText = formatRupiah(subtotal);
  shippingEl.innerText = formatRupiah(shippingCost);
  grandTotalEl.innerText = formatRupiah(grandTotal);

  document.getElementById('checkoutModal').classList.add('active');
}

async function handleCheckoutSubmit(e) {
  e.preventDefault();

  const submitBtn = document.getElementById('btnSubmitOrder');
  submitBtn.disabled = true;
  submitBtn.innerHTML = 'Memproses Pesanan...';

  const orderPayload = {
    customer: {
      name: document.getElementById('custName').value,
      phone: document.getElementById('custPhone').value,
      address: document.getElementById('custAddress').value,
      courier: document.getElementById('custCourier').value,
      notes: document.getElementById('custNotes').value
    },
    paymentMethod: document.getElementById('custPayment').value,
    shippingCost: 15000,
    items: state.cart
  };

  const headers = { 'Content-Type': 'application/json' };
  if (state.token) {
    headers['Authorization'] = `Bearer ${state.token}`;
  }

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers,
      body: JSON.stringify(orderPayload)
    });

    const data = await res.json();
    if (data.success) {
      state.cart = [];
      saveCart();
      updateCartBadge();

      document.getElementById('checkoutModal').classList.remove('active');
      showSuccessModal(data.order, data.whatsappUrl);
    } else {
      showToast(data.message || 'Gagal membuat pesanan', 'error');
    }
  } catch (err) {
    console.error('Checkout error:', err);
    showToast('Terjadi kesalahan koneksi ke server', 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<span>Kirim Pesanan & Hubungkan ke WhatsApp</span>';
  }
}

function showSuccessModal(order, whatsappUrl) {
  const modal = document.getElementById('successModal');
  document.getElementById('successOrderId').innerText = order.orderId;
  document.getElementById('successCustomerName').innerText = order.customer.name;
  document.getElementById('successTotalPayment').innerText = formatRupiah(order.grandTotal);
  
  const waBtn = document.getElementById('btnOpenWhatsApp');
  waBtn.onclick = () => {
    window.open(whatsappUrl, '_blank');
  };

  modal.classList.add('active');
}

// LACAK PESANAN
async function handleTrackOrder() {
  const input = document.getElementById('trackOrderInput');
  const resultCard = document.getElementById('trackResult');
  const orderId = input.value.trim();

  if (!orderId) {
    showToast('Silakan masukkan nomor pesanan Anda', 'error');
    return;
  }

  try {
    const res = await fetch(`/api/orders/${orderId}`);
    const data = await res.json();

    if (data.success) {
      const o = data.data;
      resultCard.style.display = 'block';

      let statusColor = '#3b82f6';
      if (o.status === 'Selesai') statusColor = '#10b981';
      if (o.status === 'Dibatalkan') statusColor = '#ef4444';
      if (o.status === 'Diproses' || o.status === 'Dikirim') statusColor = '#f59e0b';

      resultCard.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.75rem; margin-bottom: 1rem;">
          <div>
            <h4 style="font-size: 1.1rem; color: #0b2f87; font-weight: 800;">No. Pesanan: ${o.orderId}</h4>
            <span style="font-size: 0.8rem; color: #64748b;">Tanggal: ${new Date(o.createdAt).toLocaleString('id-ID')}</span>
          </div>
          <span style="background: ${statusColor}15; color: ${statusColor}; font-weight: 800; padding: 0.35rem 0.85rem; border-radius: 999px; font-size: 0.85rem; border: 1px solid ${statusColor}40;">
            ● ${o.status}
          </span>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; font-size: 0.875rem; margin-bottom: 1rem;">
          <div>
            <p style="color: #64748b;">Nama Pemesan:</p>
            <strong>${o.customer.name} (${o.customer.phone})</strong>
          </div>
          <div>
            <p style="color: #64748b;">Ekspedisi Pengiriman:</p>
            <strong>${o.customer.courier}</strong>
          </div>
          <div style="grid-column: span 2;">
            <p style="color: #64748b;">Alamat Pengiriman:</p>
            <strong>${o.customer.address}</strong>
          </div>
        </div>

        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.85rem; margin-bottom: 1rem;">
          <h5 style="font-size: 0.85rem; font-weight: 700; margin-bottom: 0.5rem; color: #334155;">Daftar Kaos yang Dipesan:</h5>
          ${o.items.map(i => `
            <div style="display: flex; justify-content: space-between; font-size: 0.85rem; padding: 0.25rem 0;">
              <span>${i.quantity}x ${i.name} (${i.color} - ${i.size})</span>
              <strong>${formatRupiah(i.price * i.quantity)}</strong>
            </div>
          `).join('')}
          <div style="display: flex; justify-content: space-between; font-size: 0.95rem; font-weight: 800; border-top: 1px dashed #cbd5e1; margin-top: 0.5rem; padding-top: 0.5rem; color: #0b2f87;">
            <span>Total Pembayaran (Termasuk Ongkir):</span>
            <span>${formatRupiah(o.grandTotal)}</span>
          </div>
        </div>

        <div style="text-align: right;">
          <a href="https://wa.me/6281259490230?text=Halo%20Admin,%20saya%20ingin%20tanya%20status%20pesanan%20nomor%20${o.orderId}" 
             target="_blank"
             style="display: inline-flex; align-items: center; gap: 0.4rem; background: #25d366; color: #fff; padding: 0.5rem 1rem; border-radius: 6px; font-weight: 700; font-size: 0.85rem;">
            <span>💬 Tanya Admin di WhatsApp</span>
          </a>
        </div>
      `;
    } else {
      resultCard.style.display = 'block';
      resultCard.innerHTML = `
        <div style="text-align: center; padding: 1.5rem; color: #ef4444;">
          <span style="font-size: 2rem;">⚠️</span>
          <h4>Pesanan tidak ditemukan</h4>
          <p style="font-size: 0.85rem; color: #64748b; margin-top: 0.25rem;">Pastikan nomor pesanan yang Anda masukkan sudah benar (Contoh: KP-261101).</p>
        </div>
      `;
    }
  } catch (err) {
    showToast('Gagal melacak pesanan', 'error');
  }
}
