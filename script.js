const PRODUCTS = [
  { id: 'p1', name: 'Walnut Balance Blocks', category: 'Wooden Toys', price: 699, img: 'https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&w=600&q=80' },
  { id: 'p2', name: 'Minimalist Desk Lamp', category: 'Desk Objects', price: 1199, img: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80' },
  { id: 'p3', name: 'Pocket Brass Compass', category: 'Desk Objects', price: 549, img: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=600&q=80' },
  { id: 'p4', name: 'Classic Chess Travel Set', category: 'Games', price: 899, img: 'https://images.unsplash.com/photo-1529699211952-734e80c4d42b?auto=format&fit=crop&w=600&q=80' },
  { id: 'p5', name: 'Geometric Wooden Puzzle', category: 'Games', price: 449, img: 'https://images.unsplash.com/photo-1611996575749-79a3a250f948?auto=format&fit=crop&w=600&q=80' },
  { id: 'p6', name: 'Ceramic Pen Holder', category: 'Desk Objects', price: 399, img: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=600&q=80' },
  { id: 'p7', name: 'Natural Beechwood Car', category: 'Wooden Toys', price: 599, img: 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?auto=format&fit=crop&w=600&q=80' },
  { id: 'p8', name: 'Mechanical Dice Tower', category: 'Games', price: 1099, img: 'https://images.unsplash.com/photo-1606167668584-78701c57f13d?auto=format&fit=crop&w=600&q=80' }
];

const CART_KEY = 'playnest_cart_v1';
const FAV_KEY = 'playnest_favs_v1';
const USER_KEY = 'playnest_user_v1';
let activeCategory = 'All';
let lastAddedTime = {};
let displayedTotal = 0;

const $ = (id) => document.getElementById(id);
const formatINR = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
  catch { return []; }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function getFavs() {
  try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; }
  catch { return []; }
}

function saveFavs(favs) {
  localStorage.setItem(FAV_KEY, JSON.stringify(favs));
}

function isFav(productId) {
  return getFavs().includes(productId);
}

function showToast(msg) {
  const t = $('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2200);
}

function calcTotals() {
  const cart = getCart();
  const qty = cart.reduce((s, i) => s + i.qty, 0);
  const subtotal = cart.reduce((s, i) => {
    const p = PRODUCTS.find(x => x.id === i.id);
    return s + (p ? p.price * i.qty : 0);
  }, 0);

  let discount = 0;
  let shipping = subtotal >= 799 || subtotal === 0 ? 0 : 99;
  let giftWrap = false;

  if (subtotal >= 2499) { discount = 400; giftWrap = true; }
  else if (subtotal >= 1499) { discount = Math.round(subtotal * 0.10); }

  const finalTotal = Math.max(0, subtotal - discount + shipping);
  return { cart, qty, subtotal, discount, shipping, giftWrap, finalTotal };
}

function animateTotal(target) {
  const el = $('dockTotal');
  if (!el) return;
  const start = displayedTotal;
  const diff = target - start;
  const t0 = performance.now();

  function tick(now) {
    const p = Math.min(1, (now - t0) / 320);
    el.textContent = formatINR(start + diff * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(tick);
    else displayedTotal = target;
  }
  requestAnimationFrame(tick);
}

function updateUI() {
  const { cart, qty, subtotal, finalTotal } = calcTotals();
  if ($('headerQty')) $('headerQty').textContent = qty;
  const favCount = getFavs().length;
  if ($('favQty')) {
    $('favQty').textContent = favCount;
    $('favQty').classList.toggle('is-empty', favCount === 0);
  }
  if ($('favNavBtn')) {
    $('favNavBtn').classList.toggle('has-favs', favCount > 0);
  }
  if ($('dockQty')) $('dockQty').textContent = qty;
  if ($('dockTotal')) animateTotal(finalTotal);

  if ($('m1')) $('m1').classList.toggle('unlocked', subtotal >= 799);
  if ($('m2')) $('m2').classList.toggle('unlocked', subtotal >= 1499);
  if ($('m3')) $('m3').classList.toggle('unlocked', subtotal >= 2499);
  if ($('progressFill')) $('progressFill').style.width = Math.min(100, (subtotal / 2499) * 100) + '%';

  if ($('miniChips')) {
    $('miniChips').innerHTML = cart.slice(-3).map(item => {
      const p = PRODUCTS.find(x => x.id === item.id);
      if (!p) return '';
      return `<div class="mini-chip"><img src="${p.img}" alt="${p.name}" /></div>`;
    }).join('');
  }
  if ($('dropHintText')) {
    $('dropHintText').textContent = qty > 0 ? `${qty} item${qty > 1 ? 's' : ''} in basket` : 'Drag items to basket';
  }
}

function pulseBasket() {
  const dz = $('dropZone');
  if (!dz) return;
  dz.classList.remove('pulse');
  void dz.offsetWidth;
  dz.classList.add('pulse');

  const badge = document.createElement('span');
  badge.className = 'floating-plus';
  badge.textContent = '+1 Added';
  dz.appendChild(badge);
  setTimeout(() => badge.remove(), 900);
}

function addToCart(productId) {
  const now = Date.now();
  if (lastAddedTime[productId] && now - lastAddedTime[productId] < 400) return;
  lastAddedTime[productId] = now;

  const cart = getCart();
  const existing = cart.find(i => i.id === productId);
  if (existing) existing.qty += 1;
  else cart.push({ id: productId, qty: 1 });
  saveCart(cart);

  const product = PRODUCTS.find(p => p.id === productId);
  updateUI();
  pulseBasket();
  showToast(`Added ${product.name}`);
}

let cardClipSeq = 0;
function createCardHTML(p) {
  const fav = isFav(p.id);
  const clipId = 'heart-clip-' + p.id + '-' + (++cardClipSeq);
  return `
    <article class="product-card" data-id="${p.id}">
      <div class="product-img-wrap">
        <span class="drag-hint">Drag</span>
        <img src="${p.img}" alt="${p.name}" loading="lazy" />
      </div>
      <div>
        <span class="product-cat">${p.category}</span>
        <div class="product-name">${p.name}</div>
      </div>
      <div class="product-bottom">
        <span class="product-price">${formatINR(p.price)}</span>
        <button type="button" class="fav-btn ${fav ? 'active' : ''}" aria-label="Favorite ${p.name}" aria-pressed="${fav}" onclick="handleFavClick(event, '${p.id}')">
          <svg class="liquid-heart-svg" width="21" height="21" viewBox="0 0 24 24">
            <defs>
              <clipPath id="${clipId}">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
              </clipPath>
            </defs>
            <g clip-path="url(#${clipId})">
              <g class="liquid-wave-group">
                <path class="liquid-wave wave-back" d="M-24,2.5 Q-12,-1.5 0,2.5 T24,2.5 T48,2.5 L48,26 L-24,26 Z"/>
                <path class="liquid-wave wave-front" d="M-24,4 Q-12,7.5 0,4 T24,4 T48,4 L48,26 L-24,26 Z"/>
                <path class="liquid-foam" d="M-24,4 Q-12,7.5 0,4 T24,4 T48,4"/>
              </g>
            </g>
            <circle class="splash-drop d1" cx="9.2" cy="3.2" r="1.35"/>
            <circle class="splash-drop d2" cx="12" cy="2.6" r="1.6"/>
            <circle class="splash-drop d3" cx="14.8" cy="3.2" r="1.25"/>
            <path class="heart-outline" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
    </article>
  `;
}

function handleFavClick(e, productId) {
  e.stopPropagation();
  const btn = e.currentTarget;
  const favs = getFavs();
  const idx = favs.indexOf(productId);
  const nowFav = idx === -1;

  const wasEmpty = favs.length === 0;
  if (nowFav) favs.push(productId);
  else favs.splice(idx, 1);
  saveFavs(favs);

  btn.classList.toggle('active', nowFav);
  btn.setAttribute('aria-pressed', String(nowFav));

  btn.classList.remove('pop');
  void btn.offsetWidth;
  btn.classList.add('pop');

  if (nowFav) {
    btn.classList.remove('slosh-boost');
    void btn.offsetWidth;
    btn.classList.add('slosh-boost');
    setTimeout(() => btn.classList.remove('slosh-boost'), 1200);
    flyHeartToNav(btn, wasEmpty);
  }
  updateUI();
  if ($('favGrid')) renderFavorites();

  // Keep heart buttons on other views in sync
  document.querySelectorAll(`.product-card[data-id="${productId}"] .fav-btn`).forEach(otherBtn => {
    otherBtn.classList.toggle('active', nowFav);
    otherBtn.setAttribute('aria-pressed', String(nowFav));
  });

  const product = PRODUCTS.find(p => p.id === productId);
  if (product) {
    showToast(nowFav ? `Saved ${product.name} to Favorites` : `Removed ${product.name} from Favorites`);
  }
}

function spawnOceanWave(sourceBtn) {
  if (!sourceBtn) return;
  const r = sourceBtn.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  ['', 'ring-2', 'ring-3'].forEach(cls => {
    const ring = document.createElement('span');
    ring.className = cls ? `ocean-ripple ${cls}` : 'ocean-ripple';
    ring.style.left = cx + 'px';
    ring.style.top = cy + 'px';
    ring.style.width = '46px';
    ring.style.height = '46px';
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 1450);
  });
}

function triggerNavOceanWave(isFirst = false) {
  const navBtn = $('favNavBtn');
  if (!navBtn) return;
  if (!navBtn.querySelector('.fav-wave-layer')) {
    const layer = document.createElement('span');
    layer.className = 'fav-wave-layer';
    layer.setAttribute('aria-hidden', 'true');
    navBtn.prepend(layer);
  }
  navBtn.classList.remove('wave-wash', 'first-wave');
  void navBtn.offsetWidth;
  navBtn.classList.add('wave-wash');
  if (isFirst) navBtn.classList.add('first-wave');
  setTimeout(() => navBtn.classList.remove('wave-wash', 'first-wave'), isFirst ? 1700 : 1300);
}

function flyHeartToNav(sourceBtn, isFirst = false) {
  const target = $('favNavBtn');
  if (!sourceBtn || !target) return;
  const sr = sourceBtn.getBoundingClientRect();
  const tr = target.getBoundingClientRect();

  const heart = document.createElement('i');
  heart.className = 'bi bi-heart-fill fly-heart';
  heart.style.left = (sr.left + sr.width / 2 - 12) + 'px';
  heart.style.top = (sr.top + sr.height / 2 - 12) + 'px';
  document.body.appendChild(heart);

  const dx = (tr.left + tr.width / 2) - (sr.left + sr.width / 2);
  const dy = (tr.top + tr.height / 2) - (sr.top + sr.height / 2);

  heart.animate([
    { transform: 'translate(0, 0) scale(1)', opacity: 1 },
    { transform: `translate(${dx * 0.45}px, ${dy - 48}px) scale(1.25)`, opacity: 0.95, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px) scale(0.45)`, opacity: 0.2 }
  ], { duration: 540, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }).onfinish = () => {
    heart.remove();
    target.classList.remove('pulse-fav', 'slosh-boost');
    void target.offsetWidth;
    target.classList.add('pulse-fav', 'slosh-boost');
    setTimeout(() => target.classList.remove('slosh-boost'), 1200);
  };
}

function renderFavorites() {
  const grid = $('favGrid');
  if (!grid) return;
  const favIds = getFavs();
  const favProducts = PRODUCTS.filter(p => favIds.includes(p.id));
  grid.innerHTML = favProducts.length
    ? favProducts.map(createCardHTML).join('')
    : '<p style="color:var(--muted);">No favorites yet. Tap the heart icon on any product to save it here.</p>';
  bindDragHandlers(grid);
}

/* Account (Local Demo Login / Create Account) */
let initialAccountHTML = '';

function getUser() {
  try { return JSON.parse(localStorage.getItem(USER_KEY)); }
  catch { return null; }
}

function saveUser(user) {
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
}

function updateAccountNav() {
  const user = getUser();
  const text = $('accountNavText');
  const icon = $('accountNavIcon');
  const btn = $('accountNavBtn');
  if (user) {
    const first = (user.name || 'Account').trim().split(/\s+/)[0].slice(0, 8);
    if (text) text.textContent = first;
    if (icon) icon.className = 'bi bi-person-check-fill nav-icon';
    if (btn) btn.title = `Signed in as ${user.name}`;
  } else {
    if (text) text.textContent = 'Login';
    if (icon) icon.className = 'bi bi-person-circle nav-icon';
    if (btn) btn.title = 'Login / Create Account';
  }
}

function switchAuthTab(mode) {
  const isLogin = mode === 'login';
  if ($('tabLogin')) $('tabLogin').classList.toggle('active', isLogin);
  if ($('tabSignup')) $('tabSignup').classList.toggle('active', !isLogin);
  if ($('loginForm')) $('loginForm').style.display = isLogin ? 'block' : 'none';
  if ($('signupForm')) $('signupForm').style.display = isLogin ? 'none' : 'block';
}

function handleLoginSubmit(e) {
  e.preventDefault();
  const email = $('loginEmail').value.trim();
  const fallbackName = email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\w/g, c => c.toUpperCase());
  const existing = getUser();
  const name = existing && existing.email === email ? existing.name : fallbackName;
  saveUser({ name, email });
  updateAccountNav();
  initMagneticButtons();
  window.addEventListener('resize', () => requestAnimationFrame(updateFilterPill));
  renderAccountPanel();
  showToast(`Welcome back, ${name}!`);
}

function handleSignupSubmit(e) {
  e.preventDefault();
  const name = $('signupName').value.trim();
  const email = $('signupEmail').value.trim();
  saveUser({ name, email });
  updateAccountNav();
  renderAccountPanel();
  showToast(`Account created for ${name}!`);
}

function signOutUser() {
  saveUser(null);
  updateAccountNav();
  renderAccountPanel();
  showToast('Signed out');
}

function renderAccountPanel() {
  const panel = $('accountPanel');
  if (!panel) return;
  const user = getUser();
  if (!user) {
    if (initialAccountHTML) panel.innerHTML = initialAccountHTML;
    return;
  }
  const initials = (user.name || 'P').trim().split(/\s+/).map(s => s[0]).slice(0, 2).join('').toUpperCase();
  const cartQty = calcTotals().qty;
  const favQty = getFavs().length;
  panel.innerHTML = `
    <div class="profile-card-head">
      <div class="profile-avatar">${initials}</div>
      <div>
        <div style="font-size:1.15rem; font-weight:800; color:var(--maroon);">${user.name}</div>
        <div style="font-size:0.86rem; color:var(--muted);">${user.email}</div>
      </div>
    </div>
    <div class="profile-stats">
      <div class="profile-stat"><strong>${favQty}</strong><span>Favorites</span></div>
      <div class="profile-stat"><strong>${cartQty}</strong><span>In Basket</span></div>
    </div>
    <button type="button" class="btn btn-secondary" style="width:100%;" onclick="signOutUser()">Sign Out</button>
    <p style="font-size:0.74rem; color:var(--muted); margin-top:12px; text-align:center;">Demo profile saved locally in your browser.</p>
  `;
}

function bindDragHandlers(container) {
  if (!container || !$('dropZone')) return;
  container.querySelectorAll('.product-card').forEach(card => {
    if (card.dataset.bound) return;
    card.dataset.bound = '1';

    card.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.fav-btn')) return;
      const productId = card.dataset.id;
      const product = PRODUCTS.find(p => p.id === productId);
      const startX = e.clientX;
      const startY = e.clientY;
      let dragging = false;
      let ghost = null;
      const dropZone = $('dropZone');

      function onMove(ev) {
        if (!dragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 10) {
          dragging = true;
          card.classList.add('dragging-source');
          ghost = document.createElement('div');
          ghost.className = 'drag-ghost';
          ghost.innerHTML = `<img src="${product.img}" alt="" />`;
          document.body.appendChild(ghost);
        }
        if (!dragging) return;
        const vx = ev.clientX - (ghost._lastX ?? ev.clientX);
        ghost._lastX = ev.clientX;
        const velTilt = Math.max(-22, Math.min(22, vx * 1.15 - 3));
        ghost.style.left = ev.clientX + 'px';
        ghost.style.top = ev.clientY + 'px';
        ghost.style.transform = `translate(-50%, -50%) scale(1.06) rotate(${velTilt.toFixed(1)}deg)`;
        const r = dropZone.getBoundingClientRect();
        dropZone.classList.toggle('drag-over', ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom);
      }

      function onUp(ev) {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        if (!dragging) return;
        card.classList.remove('dragging-source');
        const r = dropZone.getBoundingClientRect();
        const dropped = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
        dropZone.classList.remove('drag-over');
        if (ghost) ghost.remove();
        if (dropped) addToCart(productId);
      }

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  });
}

function renderHomeShelf() {
  const shelf = $('homeShelf');
  if (!shelf) return;
  const q = ($('homeSearch')?.value || '').trim().toLowerCase();
  const filtered = PRODUCTS.filter(p => !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
  shelf.innerHTML = filtered.length
    ? filtered.map(createCardHTML).join('')
    : '<p style="color:var(--muted); padding:12px 0;">No products match your search.</p>';
  bindDragHandlers(shelf);
}

/* Shop Page */
let prevFilterLeft = null;
let prevFilterTop = null;
function updateFilterPill() {
  const el = $('shopFilters');
  if (!el) return;
  let pill = el.querySelector('.filter-pill-glide');
  if (!pill) {
    pill = document.createElement('span');
    pill.className = 'filter-pill-glide';
    pill.setAttribute('aria-hidden', 'true');
    el.prepend(pill);
  }
  const active = el.querySelector('.chip.active');
  if (!active) return;

  const w = el.clientWidth;
  const h = el.clientHeight;
  const targetLeft = active.offsetLeft;
  const targetRight = w - (active.offsetLeft + active.offsetWidth);
  const targetTop = active.offsetTop;
  const targetBottom = h - (active.offsetTop + active.offsetHeight);

  pill.style.transform = 'none';
  pill.style.width = 'auto';
  pill.style.height = 'auto';

  if (prevFilterLeft === null) {
    pill.style.transition = 'none';
  } else {
    const movingRight = targetLeft >= prevFilterLeft;
    pill.style.transition = movingRight
      ? 'right 0.22s cubic-bezier(0.2, 0.9, 0.3, 1), left 0.44s cubic-bezier(0.22, 1, 0.36, 1) 0.05s, top 0.26s ease, bottom 0.26s ease'
      : 'left 0.22s cubic-bezier(0.2, 0.9, 0.3, 1), right 0.44s cubic-bezier(0.22, 1, 0.36, 1) 0.05s, top 0.26s ease, bottom 0.26s ease';
  }

  pill.style.left = targetLeft + 'px';
  pill.style.right = targetRight + 'px';
  pill.style.top = targetTop + 'px';
  pill.style.bottom = targetBottom + 'px';

  prevFilterLeft = targetLeft;
  prevFilterTop = targetTop;
}

function renderShopFilters() {
  const el = $('shopFilters');
  if (!el) return;
  const cats = ['All', ...new Set(PRODUCTS.map(p => p.category))];
  const existingBtns = el.querySelectorAll('.chip');
  if (existingBtns.length === cats.length) {
    existingBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.cat === activeCategory);
    });
  } else {
    el.innerHTML = cats.map(c => `<button type="button" class="chip ${activeCategory === c ? 'active' : ''}" data-cat="${c}" onclick="setShopCategory('${c}')">${c}</button>`).join('');
  }
  requestAnimationFrame(updateFilterPill);
}

function setShopCategory(cat) {
  activeCategory = cat;
  renderShopFilters();
  renderShop();
}

function renderShop() {
  const grid = $('shopGrid');
  if (!grid) return;
  const q = ($('shopSearch')?.value || '').trim().toLowerCase();
  const filtered = PRODUCTS.filter(p => (activeCategory === 'All' || p.category === activeCategory) && (!q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)));
  grid.innerHTML = filtered.length ? filtered.map(createCardHTML).join('') : '<p style="color:var(--muted);">No products found.</p>';
  bindDragHandlers(grid);
}

/* Cart Page */
function changeQty(productId, delta) {
  const cart = getCart();
  const idx = cart.findIndex(i => i.id === productId);
  if (idx === -1) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  saveCart(cart);
  updateUI();
  renderCartPage();
}

function renderCartPage() {
  const itemsPanel = $('cartItemsPanel');
  const summaryPanel = $('cartSummaryPanel');
  if (!itemsPanel || !summaryPanel) return;

  const { cart, qty, subtotal, discount, shipping, giftWrap, finalTotal } = calcTotals();
  itemsPanel.innerHTML = cart.length
    ? cart.map(item => {
        const p = PRODUCTS.find(x => x.id === item.id);
        if (!p) return '';
        return `
          <div class="cart-item">
            <img src="${p.img}" alt="${p.name}" />
            <div>
              <div style="font-weight:700;">${p.name}</div>
              <div style="font-size:0.84rem; color:var(--muted);">${formatINR(p.price)} each</div>
            </div>
            <div style="display:flex; align-items:center; gap:12px;">
              <div class="qty-control">
                <button onclick="changeQty('${p.id}', -1)">−</button>
                <span>${item.qty}</span>
                <button onclick="changeQty('${p.id}', 1)">+</button>
              </div>
              <strong style="min-width:64px; text-align:right;">${formatINR(p.price * item.qty)}</strong>
            </div>
          </div>
        `;
      }).join('')
    : '<p style="color:var(--muted); padding:18px 0;">Your basket is empty. Add objects from the shop to unlock rewards.</p>';

  summaryPanel.innerHTML = `
    <h3 style="margin-bottom:14px;">Order Summary</h3>
    <div class="summary-row"><span>Items (${qty})</span><span>${formatINR(subtotal)}</span></div>
    <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? 'Free' : formatINR(shipping)}</span></div>
    <div class="summary-row"><span>Reward Discount</span><span>${discount > 0 ? '−' + formatINR(discount) : '₹0'}</span></div>
    ${giftWrap ? '<div class="summary-row" style="color:var(--rosewood); font-weight:600;"><span>Gift Wrap</span><span>Included Free</span></div>' : ''}
    <div class="summary-row total"><span>Final Payable</span><span>${formatINR(finalTotal)}</span></div>
    <button type="button" class="btn btn-primary progress-btn" id="placeOrderBtn" style="width:100%; margin-top:16px;" ${qty === 0 ? 'disabled' : ''} onclick="placeOrderWithProgress()"><span class="prog-fill" id="orderProgFill"></span><span class="prog-label" id="orderProgLabel">Place Order</span></button>
    <button type="button" class="hold-confirm-btn" id="holdClearBtn" ${qty === 0 ? 'disabled' : ''} onpointerdown="startHoldClear(event)" onpointerup="cancelHoldClear()" onpointerleave="cancelHoldClear()" onpointercancel="cancelHoldClear()"><span class="hold-fill" id="holdClearFill"></span><span class="hold-label" id="holdClearLabel">Hold to clear basket</span></button>
  `;
}

function placeOrder() {
  const { finalTotal, qty } = calcTotals();
  const ref = 'PN-' + Math.floor(1000 + Math.random() * 9000);
  $('orderModalText').textContent = `Reference ${ref} confirmed for ${qty} item${qty > 1 ? 's' : ''} totaling ${formatINR(finalTotal)}.`;
  $('orderModal').classList.add('open');
  saveCart([]);
  updateUI();
  renderCartPage();
}

/* Contact Page */
function selectContactMethod(btn) {
  document.querySelectorAll('#contactMethodPills .radio-pill').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function handleContactSubmit(e) {
  e.preventDefault();
  const ticket = 'TKT-' + Math.floor(10000 + Math.random() * 90000);
  $('contactFormPanel').innerHTML = `
    <div style="text-align:center; padding:24px 8px;">
      <div class="hero-eyebrow">Message Received</div>
      <h3 style="margin-bottom:8px;">Reference ${ticket}</h3>
      <p style="color:var(--muted); font-size:0.92rem; margin-bottom:18px;">Thanks for reaching out. Our studio typically replies within one business day.</p>
      <button type="button" class="btn btn-secondary" onclick="resetContactForm()">Send Another Note</button>
    </div>
  `;
}

/* Single-Page Navigation with Animations */
const PAGE_ORDER = ['home', 'shop', 'categories', 'about', 'contact', 'favorites', 'account', 'cart'];
const PAGE_TITLES = {
  home: 'PlayNest — Home',
  shop: 'PlayNest — Shop',
  categories: 'PlayNest — Categories',
  about: 'PlayNest — About',
  contact: 'PlayNest — Contact',
  favorites: 'PlayNest — Favorites',
  account: 'PlayNest — Account',
  cart: 'PlayNest — Cart'
};
const DOCK_PAGES = new Set(['home', 'shop', 'categories', 'favorites']);
let currentPage = 'home';
let initialContactHTML = '';

let prevNavTop = null;
let prevNavLeft = null;
function updateNavIndicator() {
  const nav = document.querySelector('.nav-links');
  if (!nav) return;
  let indicator = nav.querySelector('.nav-indicator');
  if (!indicator) {
    indicator = document.createElement('span');
    indicator.className = 'nav-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    nav.prepend(indicator);
  }
  const activeLink = nav.querySelector('.nav-link.active');
  if (!activeLink) {
    indicator.style.opacity = '0';
    return;
  }
  const navW = nav.clientWidth;
  const navH = nav.clientHeight;
  const targetTop = activeLink.offsetTop;
  const targetBottom = navH - (activeLink.offsetTop + activeLink.offsetHeight);
  const targetLeft = activeLink.offsetLeft;
  const targetRight = navW - (activeLink.offsetLeft + activeLink.offsetWidth);
  const isMobile = window.matchMedia('(max-width: 900px)').matches;

  indicator.style.opacity = '1';
  indicator.style.transform = 'none';
  indicator.style.width = 'auto';
  indicator.style.height = 'auto';

  if (prevNavTop === null || prevNavLeft === null) {
    indicator.style.transition = 'none';
    indicator.style.top = targetTop + 'px';
    indicator.style.bottom = targetBottom + 'px';
    indicator.style.left = targetLeft + 'px';
    indicator.style.right = targetRight + 'px';
    void indicator.offsetWidth;
  } else if (isMobile) {
    const movingRight = targetLeft >= prevNavLeft;
    indicator.style.transition = movingRight
      ? 'right 0.22s cubic-bezier(0.2, 0.9, 0.3, 1), left 0.44s cubic-bezier(0.22, 1, 0.36, 1) 0.05s, top 0.28s ease, bottom 0.28s ease, opacity 0.2s ease'
      : 'left 0.22s cubic-bezier(0.2, 0.9, 0.3, 1), right 0.44s cubic-bezier(0.22, 1, 0.36, 1) 0.05s, top 0.28s ease, bottom 0.28s ease, opacity 0.2s ease';
    indicator.style.top = targetTop + 'px';
    indicator.style.bottom = targetBottom + 'px';
    indicator.style.left = targetLeft + 'px';
    indicator.style.right = targetRight + 'px';
  } else {
    const movingDown = targetTop >= prevNavTop;
    indicator.style.transition = movingDown
      ? 'bottom 0.22s cubic-bezier(0.2, 0.9, 0.3, 1), top 0.46s cubic-bezier(0.22, 1, 0.36, 1) 0.06s, left 0.26s ease, right 0.26s ease, opacity 0.2s ease'
      : 'top 0.22s cubic-bezier(0.2, 0.9, 0.3, 1), bottom 0.46s cubic-bezier(0.22, 1, 0.36, 1) 0.06s, left 0.26s ease, right 0.26s ease, opacity 0.2s ease';
    indicator.style.top = targetTop + 'px';
    indicator.style.bottom = targetBottom + 'px';
    indicator.style.left = targetLeft + 'px';
    indicator.style.right = targetRight + 'px';
  }

  prevNavTop = targetTop;
  prevNavLeft = targetLeft;
}

function triggerShimmer() {
  const bar = $('navShimmer');
  if (!bar) return;
  bar.classList.remove('run');
  void bar.offsetWidth;
  bar.classList.add('run');
}

function staggerViewCards(viewEl) {
  if (!viewEl) return;
  const targets = viewEl.querySelectorAll('.product-card, .panel, .hero');
  targets.forEach((el, i) => {
    el.classList.remove('enter-pop');
    el.style.animationDelay = Math.min(i * 45, 320) + 'ms';
    void el.offsetWidth;
    el.classList.add('enter-pop');
    if (el.classList.contains('product-card')) {
      el.classList.remove('skeleton-handoff');
      void el.offsetWidth;
      el.classList.add('skeleton-handoff');
    }
  });
}

function navigateTo(page, updateHash = true) {
  if (!PAGE_TITLES[page]) page = 'home';

  const prevIdx = PAGE_ORDER.indexOf(currentPage);
  const nextIdx = PAGE_ORDER.indexOf(page);
  const dirClass = nextIdx >= prevIdx ? 'slide-from-below' : 'slide-from-above';
  const changed = page !== currentPage;
  currentPage = page;

  document.querySelectorAll('.page-view').forEach(view => {
    const isTarget = view.dataset.view === page;
    view.classList.remove('slide-from-below', 'slide-from-above');
    if (isTarget) {
      view.classList.add('active');
      if (changed) {
        void view.offsetWidth;
        view.classList.add(dirClass);
      }
    } else {
      view.classList.remove('active');
    }
  });

  document.querySelectorAll('.nav-links .nav-link').forEach(link => {
    const isActive = link.dataset.page === page;
    link.classList.toggle('active', isActive);
    if (isActive && changed) {
      const icon = link.querySelector('.nav-icon');
      if (icon) {
        icon.classList.remove('icon-bounce');
        void icon.offsetWidth;
        icon.classList.add('icon-bounce');
      }
    }
  });

  const showDock = DOCK_PAGES.has(page);
  document.body.classList.toggle('has-dock', showDock);
  const dock = $('basketDock');
  if (dock) dock.style.display = showDock ? '' : 'none';

  document.title = PAGE_TITLES[page];
  if (page === 'cart') renderCartPage();
  if (page === 'favorites') renderFavorites();
  if (page === 'account') renderAccountPanel();
  if (page === 'shop') {
    renderShopFilters();
    renderShop();
  }

  requestAnimationFrame(() => {
    updateNavIndicator();
    if (changed) {
      triggerShimmer();
      staggerViewCards(document.getElementById('view-' + page));
    }
  });

  if (updateHash && window.location.hash !== '#' + page) {
    history.pushState(null, '', '#' + page);
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeOrderModal() {
  const modal = $('orderModal');
  if (modal) modal.classList.remove('open');
}

function resetContactForm() {
  const panel = $('contactFormPanel');
  if (panel && initialContactHTML) panel.innerHTML = initialContactHTML;
}

window.addEventListener('resize', () => requestAnimationFrame(updateNavIndicator));

/* Dark Mode Toggle (Expand Light→Dark, Reverse Shrink Dark→Light) */
const THEME_KEY = 'playnest_darkmode_v1';

function updateThemeNavButton(isDark, animateIcon = false) {
  const btn = $('darkModeToggle');
  const icon = $('themeNavIcon');
  const text = $('themeNavText');
  if (btn) {
    btn.setAttribute('aria-pressed', String(isDark));
    btn.setAttribute('title', isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode');
  }
  if (icon) {
    icon.className = `bi ${isDark ? 'bi-sun-fill' : 'bi-moon-stars'} nav-icon`;
    if (animateIcon) {
      icon.classList.remove('morph-spin');
      void icon.offsetWidth;
      icon.classList.add('morph-spin');
    }
  }
  if (text) text.textContent = isDark ? 'Light' : 'Dark';
}

function applyDarkMode(isDark, animateIcon = false) {
  document.documentElement.setAttribute('data-mode', isDark ? 'dark' : 'light');
  updateThemeNavButton(isDark, animateIcon);
}

function playFallbackIris(x, y, maxR, toDark) {
  const veil = document.createElement('span');
  veil.className = `theme-iris-veil ${toDark ? 'expand' : 'shrink'}`;
  const size = maxR * 2.1;
  veil.style.left = x + 'px';
  veil.style.top = y + 'px';
  veil.style.width = size + 'px';
  veil.style.height = size + 'px';
  veil.style.background = 'radial-gradient(circle, rgba(27,16,20,0.92) 0%, rgba(255,148,66,0.26) 65%, transparent 100%)';
  document.body.appendChild(veil);
  setTimeout(() => veil.remove(), 680);
}

function toggleDarkMode() {
  const next = document.documentElement.getAttribute('data-mode') !== 'dark';
  const btn = $('darkModeToggle');
  let x = 42;
  let y = window.innerHeight - 110;
  if (btn) {
    const r = btn.getBoundingClientRect();
    x = r.left + r.width / 2;
    y = r.top + r.height / 2;
  }
  const maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  const commit = () => {
    localStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
    applyDarkMode(next, true);
    showToast(next ? 'Dark mode on' : 'Light mode on');
  };

  if (document.startViewTransition) {
    document.documentElement.setAttribute('data-vt-dir', next ? 'expand' : 'shrink');
    const vt = document.startViewTransition(commit);
    vt.ready.then(() => {
      const clipPath = next
        ? [`circle(0px at ${x}px ${y}px)`, `circle(${maxR}px at ${x}px ${y}px)`]
        : [`circle(${maxR}px at ${x}px ${y}px)`, `circle(0px at ${x}px ${y}px)`];
      document.documentElement.animate(
        { clipPath },
        {
          duration: 560,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: next ? '::view-transition-new(root)' : '::view-transition-old(root)'
        }
      );
    }).catch(() => {});
    vt.finished.finally(() => {
      document.documentElement.removeAttribute('data-vt-dir');
    });
  } else {
    playFallbackIris(x, y, maxR, next);
    setTimeout(commit, next ? 120 : 180);
  }
}

/* 10 Micro-Transitions JS */
// #1 Search Expand
function toggleSearchExpand(e) {
  if (e) e.stopPropagation();
  const wrap = $('homeSearchExpand');
  const input = $('homeSearch');
  if (!wrap || !input) return;
  const open = wrap.classList.toggle('open');
  if (open) setTimeout(() => input.focus(), 140);
  else {
    input.value = '';
    renderHomeShelf();
  }
}

document.addEventListener('click', (e) => {
  const wrap = $('homeSearchExpand');
  const input = $('homeSearch');
  if (!wrap || !wrap.classList.contains('open')) return;
  if (!e.target.closest('#homeSearchExpand') && !input.value.trim()) {
    wrap.classList.remove('open');
  }
});

// #6 Magnetic Buttons (primary buttons lean toward cursor, label leans further)
function initMagneticButtons() {
  document.querySelectorAll('.hero-actions .btn, .dock-view-btn').forEach(btn => {
    if (btn.dataset.magBound) return;
    btn.dataset.magBound = '1';
    btn.classList.add('magnetic-btn');
    const label = btn.textContent.trim();
    btn.innerHTML = `<span class="mag-label">${label}</span>`;
    const span = btn.querySelector('.mag-label');

    btn.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = btn.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      btn.style.transform = `translate(${dx * 5}px, ${dy * 4}px)`;
      if (span) span.style.transform = `translate(${dx * 3}px, ${dy * 2}px)`;
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.transform = '';
      if (span) span.style.transform = '';
    });
  });
}

// #7 Button to Progress for Place Order
let orderingInProgress = false;
function placeOrderWithProgress() {
  if (orderingInProgress) return;
  const btn = $('placeOrderBtn');
  const fill = $('orderProgFill');
  const label = $('orderProgLabel');
  if (!btn || !fill || !label) {
    placeOrder();
    return;
  }
  orderingInProgress = true;
  btn.disabled = true;
  btn.classList.add('is-progressing');
  let pct = 0;
  const timer = setInterval(() => {
    pct = Math.min(100, pct + 8);
    fill.style.width = pct + '%';
    label.textContent = pct < 100 ? `Placing… ${pct}%` : 'Order Placed ✓';
    if (pct >= 100) {
      clearInterval(timer);
      btn.classList.add('is-done');
      setTimeout(() => {
        orderingInProgress = false;
        placeOrder();
      }, 420);
    }
  }, 55);
}

// #9 Hold to Confirm for Clear Basket (let go early and it drains back!)
let holdTimer = null;
let holdPct = 0;
function startHoldClear() {
  const btn = $('holdClearBtn');
  const fill = $('holdClearFill');
  const label = $('holdClearLabel');
  if (!btn || btn.disabled || !fill || !label) return;
  clearInterval(holdTimer);
  holdPct = 0;
  btn.classList.add('holding');
  label.textContent = 'Keep holding…';
  holdTimer = setInterval(() => {
    holdPct = Math.min(100, holdPct + 4);
    fill.style.width = holdPct + '%';
    if (holdPct >= 100) {
      clearInterval(holdTimer);
      btn.classList.remove('holding');
      saveCart([]);
      updateUI();
      renderCartPage();
      showToast('Basket cleared');
    }
  }, 36);
}

function cancelHoldClear() {
  if (!holdTimer) return;
  clearInterval(holdTimer);
  holdTimer = null;
  const btn = $('holdClearBtn');
  const fill = $('holdClearFill');
  const label = $('holdClearLabel');
  if (!btn || !fill || !label || holdPct >= 100) return;
  btn.classList.remove('holding');
  label.textContent = 'Released · basket is safe';
  const drain = setInterval(() => {
    holdPct = Math.max(0, holdPct - 8);
    fill.style.width = holdPct + '%';
    if (holdPct <= 0) {
      clearInterval(drain);
      setTimeout(() => {
        if ($('holdClearLabel') && $('holdClearLabel').textContent.includes('safe')) {
          $('holdClearLabel').textContent = 'Hold to clear basket';
        }
      }, 900);
    }
  }, 18);
}

/* Page Init */
document.addEventListener('DOMContentLoaded', () => {
  applyDarkMode(localStorage.getItem(THEME_KEY) === 'dark');
  if ($('homeShelf')) renderHomeShelf();
  if ($('shopGrid')) {
    renderShopFilters();
    renderShop();
  }
  if ($('categorySections')) {
    const cats = [...new Set(PRODUCTS.map(p => p.category))];
    $('categorySections').innerHTML = cats.map(cat => `
      <div style="margin-bottom:32px;">
        <div class="section-head"><h3>${cat}</h3></div>
        <div class="product-grid">${PRODUCTS.filter(p => p.category === cat).map(createCardHTML).join('')}</div>
      </div>
    `).join('');
    bindDragHandlers($('categorySections'));
  }
  if ($('contactFormPanel')) initialContactHTML = $('contactFormPanel').innerHTML;
  if ($('accountPanel')) initialAccountHTML = $('accountPanel').innerHTML;
  updateAccountNav();
  if ($('favGrid')) renderFavorites();
  if ($('cartItemsPanel')) renderCartPage();
  updateUI();

  if (document.querySelector('.page-view')) {
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[data-page]');
      if (!link) return;
      e.preventDefault();
      navigateTo(link.dataset.page);
    });
    window.addEventListener('hashchange', () => {
      const page = window.location.hash.replace('#', '') || 'home';
      navigateTo(page, false);
    });
    const startPage = window.location.hash.replace('#', '') || 'home';
    navigateTo(startPage, false);
  }
});
