const ADMIN_PIN = "2026";
const TRASH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const PRODUCTS_JSON_URL = "./products.json";
const KEY = "hykaya_store_hm_v8";

const CATEGORIES = [
  "شواحن وكابلات", "صبات كهرباء", "صبات شحن",
  "الراديوهات", "أدوات تصوير", "جيمينج",
  "بلايستيشن", "شنط", "باور بانك", "سماعات", "إكسسوارات"
];

const SUB_CATEGORIES = {
  "شواحن وكابلات": ["شواحن سريعة", "كابلات Type-C", "كابلات Lightning"],
  "صبات كهرباء": ["صبات غرف", "صبات بصوت جهير", "صبات تحكم كامل"],
  "صبات شحن": ["صبات محمولة", "صبات بلوتوث", "صبات رحلات"],
  "الراديوهات": ["راديو FM/AM", "راديو بشحن", "راديو كلاسيكي"],
  "أدوات تصوير": ["حوامل 360°", "ترايبود", "إضاءة تصوير"],
  "جيمينج": ["ماوس وكيبورد", "إكسسوارات RGB", "حوامل تحكم"],
  "بلايستيشن": ["أذرع تحكم", "قواعد شحن", "إكسسوارات PS4/PS5"],
  "شنط": ["شنط لابتوب", "شنط سفر", "منظمات إكسسوار"],
  "باور بانك": ["10000mAh", "20000mAh", "شحن سريع"],
  "سماعات": ["سماعات رأس", "سماعات بلوتوث", "سماعات ألعاب"],
  "إكسسوارات": ["قواعد موبايل", "محولات", "حافظات"]
};

const DEFAULT_HERO_SLIDES = [
  { id: 101, tag: "حصري HM", title: "إصدارات صوتيات وصبات جديدة", sub: "قوة صوت وتصميم عصري متوفر الآن", cat: "صبات كهرباء", img: "https://placehold.co/900x400/3f2328/f8fafc?text=HM+Exclusive+Audio" }
];

const DEFAULT_CATEGORY_IMAGES = Object.fromEntries(
  CATEGORIES.map(c => [c, `https://placehold.co/900x420/3f2328/f8fafc?text=${encodeURIComponent(c)}`])
);

const DEFAULT_DATA = {
  config: { whatsapp: "201000000000" },
  heroSlides: DEFAULT_HERO_SLIDES.map(s => ({ ...s })),
  categoryImages: { ...DEFAULT_CATEGORY_IMAGES },
  products: [],
  trash: [],
  deletedIds: [],
  cart: []
};

let catalogBase = null;
let activeCat = null, selectedSidebarCat = CATEGORIES[0], searchQuery = "", editingProductId = null, editingHeroId = null;
let pickedImages = [], pickedHeroImage = "";
let currentGallery = { images: [], idx: 0 };
let adminUnlocked = sessionStorage.getItem("hykaya_admin_ok") === "1";
let state = loadLocalState(), _taps = 0, _tapTimer = null;

const revealObserver = ("IntersectionObserver" in window)
  ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const delay = Math.min(Number(entry.target.dataset.stagger || 0) * 55, 280);
          entry.target.style.transitionDelay = `${delay}ms`;
          entry.target.classList.add("in-view");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px 40px 0px" })
  : null;

function observeCards() {
  document.querySelectorAll("#productsGrid .card").forEach((card, i) => {
    card.dataset.stagger = String(i % 4);
    if (!revealObserver) { card.classList.add("in-view"); return; }
    revealObserver.observe(card);
  });
}

function cloneDefault() { return JSON.parse(JSON.stringify(DEFAULT_DATA)); }

function purgeExpiredTrash() {
  const now = Date.now();
  state.trash = (state.trash || []).filter(item => (now - (item.deletedAt || now)) < TRASH_TTL_MS);
}

function normalizeProducts(list, deletedIds = []) {
  return (Array.isArray(list) ? list : [])
    .filter(p => !deletedIds.includes(p.id))
    .map(p => ({
      ...p,
      images: Array.isArray(p.images) && p.images.length
        ? p.images
        : [p.image || "https://placehold.co/900x520/f4f1f1/141418?text=hykaya"]
    }));
}

function loadLocalState() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (!raw) return cloneDefault();
    const deletedIds = Array.isArray(raw.deletedIds) ? raw.deletedIds : [];
    return {
      config: { ...DEFAULT_DATA.config, ...(raw.config || {}) },
      heroSlides: Array.isArray(raw.heroSlides) && raw.heroSlides.length ? raw.heroSlides : DEFAULT_HERO_SLIDES.map(s => ({ ...s })),
      categoryImages: { ...DEFAULT_CATEGORY_IMAGES, ...(raw.categoryImages || {}) },
      products: normalizeProducts(raw.products, deletedIds),
      trash: Array.isArray(raw.trash) ? raw.trash : [],
      deletedIds,
      cart: Array.isArray(raw.cart) ? raw.cart : []
    };
  } catch { return cloneDefault(); }
}

async function initStore() {
  purgeExpiredTrash();
  let jsonData = null;
  try {
    const res = await fetch(`${PRODUCTS_JSON_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (res.ok) jsonData = await res.json();
  } catch {}

  if (jsonData) {
    catalogBase = JSON.parse(JSON.stringify(jsonData));
    const localRaw = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
    const hasLocalEdits = Boolean(localRaw.hasLocalEdits);

    if (!hasLocalEdits) {
      state.config = { ...DEFAULT_DATA.config, ...(jsonData.config || {}) };
      state.heroSlides = Array.isArray(jsonData.heroSlides) && jsonData.heroSlides.length ? jsonData.heroSlides : DEFAULT_HERO_SLIDES.map(s => ({ ...s }));
      state.categoryImages = { ...DEFAULT_CATEGORY_IMAGES, ...(jsonData.categoryImages || {}) };
      state.products = normalizeProducts(jsonData.products, state.deletedIds);
    }
  }

  saveState(Boolean(jsonData && state.hasLocalEdits));
  renderHeroSlider();
  renderCatSelects();
  updateFilterBar();
  renderProducts();
  updateCartBadge();
  syncWaFloat();
  if (new URLSearchParams(location.search).get("admin") === ADMIN_PIN) openAdminGate();
}

function saveState(markLocalEdits = true) {
  purgeExpiredTrash();
  const payload = { ...state, hasLocalEdits: markLocalEdits };
  localStorage.setItem(KEY, JSON.stringify(payload));
}

function saveStoreExplicit() {
  state.hasLocalEdits = true;
  saveState(true);
  toast("تم حفظ التعديلات محلياً");
}

function exportProductsJson() {
  if (!adminUnlocked) return;
  const payload = {
    config: state.config,
    heroSlides: state.heroSlides,
    categoryImages: state.categoryImages,
    products: state.products
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "products.json";
  a.click();
  URL.revokeObjectURL(url);
  toast("تم تحميل products.json — ارفعه بجانب index.html");
}

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.style.display = "none";
  void el.offsetWidth;
  el.style.display = "block";
  clearTimeout(window._t);
  window._t = setTimeout(() => (el.style.display = "none"), 1800);
}

function openModal(id) {
  if (id === "cartModal") { renderCart(); renderCartSummary(); }
  if (id === "catsModal") { renderCatsSplit(); }
  document.getElementById(id).classList.add("open");
}
function closeModal(id) { document.getElementById(id).classList.remove("open"); }
function backdropClose(e, id) { if (e.target.id === id) closeModal(id); }

function brandTap() {
  _taps++; clearTimeout(_tapTimer);
  _tapTimer = setTimeout(() => (_taps = 0), 1200);
  if (_taps >= 5) { _taps = 0; openAdminGate(); }
}
function openAdminGate() {
  if (adminUnlocked) { refreshAdminUI(); openModal("adminModal"); return; }
  document.getElementById("pinInput").value = ""; openModal("pinModal");
}
function verifyAdminPin() {
  if (document.getElementById("pinInput").value.trim() !== ADMIN_PIN) return toast("الرقم السري غير صحيح");
  adminUnlocked = true; sessionStorage.setItem("hykaya_admin_ok", "1");
  closeModal("pinModal"); refreshAdminUI(); openModal("adminModal"); toast("تم فتح الإدارة");
}
function lockAdmin() {
  adminUnlocked = false; sessionStorage.removeItem("hykaya_admin_ok");
  cancelEditProduct(); cancelEditHero(); closeModal("adminModal");
}

function onSearchInput(v) {
  searchQuery = v.trim().toLowerCase();
  document.getElementById("searchClear").style.display = searchQuery ? "block" : "none";
  renderProducts();
}
function clearSearch() { document.getElementById("searchInput").value = ""; onSearchInput(""); }

function renderHeroSlider() {
  const wrap = document.querySelector(".hero-wrap");
  const list = state.heroSlides || [];
  wrap.style.display = list.length ? "block" : "none";
  document.getElementById("heroSlider").innerHTML = list.map(s => `
    <article class="hero-slide" onclick="selectCat('${s.cat}')">
      <img src="${s.img}" alt="${s.title}" onerror="this.src='${DEFAULT_HERO_SLIDES[0].img}'" />
      <div class="hero-overlay">
        <span class="hero-tag">${s.tag || "حصري HM"}</span>
        <h4 class="hero-title">${s.title}</h4>
        <p class="hero-sub">${s.sub || ""}</p>
      </div>
    </article>
  `).join("");
}

function goHome() {
  activeCat = null; clearSearch(); updateFilterBar(); renderProducts();
  document.getElementById("navHome").classList.add("active");
  document.getElementById("navCats").classList.remove("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function openCatsModal() {
  document.getElementById("navHome").classList.remove("active");
  document.getElementById("navCats").classList.add("active");
  openModal("catsModal");
}
function renderCatsSplit() {
  if (!CATEGORIES.includes(selectedSidebarCat)) selectedSidebarCat = CATEGORIES[0];
  document.getElementById("catsSidebar").innerHTML = CATEGORIES.map(cat =>
    `<button type="button" class="cats-tab ${cat === selectedSidebarCat ? "active" : ""}" onclick="selectSidebarCat('${cat}')">${cat}</button>`
  ).join("");
  renderCatsPanel(selectedSidebarCat);
}
function selectSidebarCat(cat) { selectedSidebarCat = cat; renderCatsSplit(); }
function renderCatsPanel(cat) {
  const cover = state.categoryImages[cat] || DEFAULT_CATEGORY_IMAGES[cat];
  const count = state.products.filter(p => p.category === cat).length;
  const subs = SUB_CATEGORIES[cat] || [];
  const panel = document.getElementById("catsPanel");
  panel.style.animation = "none"; void panel.offsetWidth; panel.style.animation = "";
  panel.innerHTML = `
    <div class="cat-banner">
      <img src="${cover}" alt="${cat}" onerror="this.src='${DEFAULT_CATEGORY_IMAGES[cat]}'" />
      <div class="cat-banner-overlay">
        <div>
          <div style="font-size:1.08rem; font-weight:900;">${cat}</div>
          <div style="font-size:0.78rem; color:#fee2e2;">${count} منتج متاح</div>
        </div>
        <button type="button" class="primary" onclick="selectCat('${cat}'); closeModal('catsModal');">عرض الكل</button>
      </div>
    </div>
    <div class="sub-group">
      <div class="sub-group-head"><span>أنواع داخل ${cat}</span><span>⌄</span></div>
      <div class="sub-links">
        ${subs.map(sub => `<button type="button" class="sub-chip" onclick="filterBySub('${cat}', '${sub}')">${sub}</button>`).join("")}
      </div>
    </div>
  `;
}
function filterBySub(cat, sub) {
  activeCat = cat;
  document.getElementById("searchInput").value = sub;
  searchQuery = sub.toLowerCase();
  document.getElementById("searchClear").style.display = "block";
  updateFilterBar(); renderProducts(); closeModal("catsModal");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function updateFilterBar() {
  const bar = document.getElementById("activeFilterBar");
  if (activeCat) {
    bar.classList.add("show");
    document.getElementById("activeFilterLabel").textContent = `المصنف: ${activeCat}`;
  } else { bar.classList.remove("show"); }
}
function renderCatSelects() {
  const opts = CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join("");
  document.getElementById("pCat").innerHTML = opts;
  document.getElementById("hCat").innerHTML = opts;
}
function selectCat(cat) {
  activeCat = cat; selectedSidebarCat = cat;
  updateFilterBar(); renderProducts();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function renderProducts() {
  const list = state.products.filter(p => {
    const matchCat = !activeCat || p.category === activeCat;
    const hay = `${p.title} ${p.category} ${p.desc || ""} ${(p.features || []).join(" ")}`.toLowerCase();
    return matchCat && (!searchQuery || hay.includes(searchQuery));
  });
  document.getElementById("productsGrid").innerHTML = list.length ? list.map(p => {
    const imgs = p.images || [p.image];
    return `
      <article class="card">
        <div class="card-media" onclick="openDetail(${p.id})">
          <img src="${imgs[0]}" alt="${p.title}" onerror="this.src='https://placehold.co/900x520/f4f1f1/141418?text=hykaya'" />
          ${imgs.length > 1 ? `<span class="photo-badge">${imgs.length} صور</span>` : ""}
        </div>
        <div class="card-body">
          <div class="cat-tag">${p.category}</div>
          <div class="title" onclick="openDetail(${p.id})">${p.title}</div>
          <div class="price">${Number(p.price).toLocaleString("ar-EG")} ج.م</div>
          <div class="card-foot">
            <button class="primary" onclick="addToCart(${p.id})">أضف</button>
            <button onclick="openDetail(${p.id})">عرض</button>
          </div>
        </div>
      </article>
    `;
  }).join("") : `<p style="grid-column:1/-1; text-align:center; color:var(--muted); padding:28px;">لا توجد منتجات مطابقة.</p>`;
  observeCards();
}
function openDetail(id) {
  const p = state.products.find(x => x.id === id);
  if (!p) return;
  currentGallery = { images: p.images || [p.image], idx: 0 };
  const feats = (p.features || []).map(f => `<li>${f}</li>`).join("");
  const specsRows = Object.entries(p.specs || {}).map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("");
  document.getElementById("detailContent").innerHTML = `
    <div class="modal-head"><h3>${p.title}</h3><button onclick="closeModal('detailModal')">إغلاق</button></div>
    <div class="gallery-stage">
      <img id="galMainImg" src="${currentGallery.images[0]}" alt="${p.title}" />
      ${currentGallery.images.length > 1 ? `
        <button type="button" class="gal-nav gal-prev" onclick="moveGallery(-1)">›</button>
        <button type="button" class="gal-nav gal-next" onclick="moveGallery(1)">‹</button>
      ` : ""}
    </div>
    <div class="thumbs" id="galThumbs">
      ${currentGallery.images.map((src, i) => `<img src="${src}" class="${i === 0 ? "active" : ""}" onclick="setGallery(${i})" />`).join("")}
    </div>
    <p class="price" style="font-size:1.2rem; margin:12px 0 4px;">${Number(p.price).toLocaleString("ar-EG")} ج.م • <span style="color:var(--muted); font-size:0.86rem;">${p.category}</span></p>
    <p style="font-size:0.9rem; color:#334155; line-height:1.6;">${p.desc || ""}</p>
    ${feats ? `<strong>المميزات:</strong><ul class="features">${feats}</ul>` : ""}
    ${specsRows ? `<strong>المواصفات:</strong><table class="spec-table">${specsRows}</table>` : ""}
    <div style="display:flex; gap:8px; margin-top:14px; flex-wrap:wrap;">
      <button class="primary" style="flex:1; padding:12px;" onclick="addToCart(${p.id}); closeModal('detailModal');">أضف إلى السلة</button>
    </div>
  `;
  openModal("detailModal");
}
function setGallery(idx) {
  const imgs = currentGallery.images;
  currentGallery.idx = (idx + imgs.length) % imgs.length;
  const mainImg = document.getElementById("galMainImg");
  mainImg.classList.remove("swapping"); void mainImg.offsetWidth;
  mainImg.src = imgs[currentGallery.idx]; mainImg.classList.add("swapping");
  document.querySelectorAll("#galThumbs img").forEach((el, i) => el.classList.toggle("active", i === currentGallery.idx));
}
function moveGallery(delta) { setGallery(currentGallery.idx + delta); }
function addToCart(id) {
  const item = state.cart.find(i => i.id === id);
  if (item) item.qty += 1; else state.cart.push({ id, qty: 1 });
  saveState(Boolean(state.hasLocalEdits)); updateCartBadge(true); toast("تمت الإضافة للسلة");
}
function changeQty(id, delta) {
  const idx = state.cart.findIndex(i => i.id === id);
  if (idx === -1) return;
  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
  saveState(Boolean(state.hasLocalEdits)); updateCartBadge(true); renderCart(); renderCartSummary();
}
function updateCartBadge(animate = false) {
  const el = document.getElementById("cartCount");
  el.textContent = state.cart.reduce((s, i) => s + i.qty, 0);
  if (animate) { el.classList.remove("cart-pop"); void el.offsetWidth; el.classList.add("cart-pop"); }
}
function getSubtotal() {
  return state.cart.reduce((sum, item) => {
    const p = state.products.find(x => x.id === item.id);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);
}
function renderCart() {
  const box = document.getElementById("cartList");
  if (!state.cart.length) { box.innerHTML = `<p style="color:var(--muted);">السلة فارغة.</p>`; return; }
  box.innerHTML = state.cart.map(item => {
    const p = state.products.find(x => x.id === item.id);
    if (!p) return "";
    return `<div class="cart-row"><div><strong>${p.title}</strong><br><span style="color:var(--muted); font-size:0.78rem;">${(p.price * item.qty).toLocaleString("ar-EG")} ج.م</span></div><div class="qty-box"><button onclick="changeQty(${p.id}, -1)">-</button><span>${item.qty}</span><button onclick="changeQty(${p.id}, 1)">+</button></div></div>`;
  }).join("");
}
function renderCartSummary() {
  document.getElementById("cartSummary").innerHTML = `<span>إجمالي المنتجات</span><strong>${getSubtotal().toLocaleString("ar-EG")} ج.م</strong>`;
}
function checkoutWhatsApp() {
  if (!state.cart.length) return toast("أضف منتجاً أولاً");
  const name = document.getElementById("custName").value.trim();
  const address = document.getElementById("custAddress").value.trim();
  const phone = document.getElementById("custPhone").value.trim();
  if (!name || !address || !phone) return toast("أكمل الاسم الثلاثي والعنوان ورقم التواصل");
  const itemsText = state.cart.map(item => {
    const p = state.products.find(x => x.id === item.id);
    return p ? `- ${p.title} × ${item.qty} = ${p.price * item.qty} ج.م` : "";
  }).filter(Boolean).join("\n");
  const msg = [
    "طلب جديد - hykaya store (HM)",
    `الاسم الثلاثي: ${name}`, `العنوان: ${address}`, `رقم التواصل: ${phone}`,
    "المنتجات:", itemsText, `الإجمالي: ${getSubtotal()} ج.م`,
    "ملاحظة: الاتفاق على الشحن يتم على واتساب."
  ].join("\n");
  window.open(`https://wa.me/${state.config.whatsapp}?text=${encodeURIComponent(msg)}`, "_blank");
}

function switchAdminTab(tab) {
  ["products", "hero", "categories", "trash", "settings"].forEach(t => {
    const cap = t[0].toUpperCase() + t.slice(1);
    const panel = document.getElementById("adminTab" + cap);
    const active = t === tab;
    panel.style.display = active ? "block" : "none";
    if (active) panel.style.animation = "fadeSlideUp 0.22s var(--ease-out)";
    document.getElementById("tab" + cap + "Btn").classList.toggle("active", active);
  });
}
function refreshAdminUI() {
  document.getElementById("cfgWa").value = state.config.whatsapp;
  renderAdminProducts(); renderAdminHero(); renderAdminCategories(); renderTrash();
}
function saveConfigAndStore() {
  if (!adminUnlocked) return;
  state.config.whatsapp = document.getElementById("cfgWa").value.replace(/\D/g, "") || DEFAULT_DATA.config.whatsapp;
  state.hasLocalEdits = true;
  saveState(true); syncWaFloat(); toast("تم حفظ الإعدادات");
}
function resetStore() {
  if (!adminUnlocked) return;
  localStorage.removeItem(KEY);
  state = cloneDefault();
  if (catalogBase) {
    state.config = { ...DEFAULT_DATA.config, ...(catalogBase.config || {}) };
    state.heroSlides = catalogBase.heroSlides || DEFAULT_HERO_SLIDES.map(s => ({ ...s }));
    state.categoryImages = { ...DEFAULT_CATEGORY_IMAGES, ...(catalogBase.categoryImages || {}) };
    state.products = normalizeProducts(catalogBase.products, []);
  }
  cancelEditProduct(); cancelEditHero(); renderHeroSlider(); renderProducts(); refreshAdminUI(); updateCartBadge(); syncWaFloat();
  toast("تمت المزامنة مع products.json");
}

function compressImage(file, maxW = 900, quality = 0.74) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject; img.src = reader.result;
    };
    reader.onerror = reject; reader.readAsDataURL(file);
  });
}
async function onFilesPicked(input) {
  pickedImages = [];
  const files = Array.from(input.files || []);
  document.getElementById("pFilesName").textContent = files.length ? `${files.length} صورة مختارة` : "لم يتم اختيار صور";
  for (const f of files.slice(0, 6)) { try { pickedImages.push(await compressImage(f)); } catch {} }
  document.getElementById("pPreviewStrip").innerHTML = pickedImages.map(src => `<img src="${src}" />`).join("");
}
async function onHeroFilePicked(input) {
  pickedHeroImage = "";
  const file = input.files && input.files[0];
  if (!file) return;
  try {
    pickedHeroImage = await compressImage(file, 960, 0.76);
    document.getElementById("hFileName").textContent = file.name;
    document.getElementById("hPreviewStrip").innerHTML = `<img src="${pickedHeroImage}" />`;
  } catch { toast("تعذر قراءة الصورة"); }
}
function startEditHero(id) {
  if (!adminUnlocked) return;
  const s = state.heroSlides.find(x => x.id === id);
  if (!s) return;
  switchAdminTab("hero"); editingHeroId = id; pickedHeroImage = "";
  document.getElementById("hTag").value = s.tag || "";
  document.getElementById("hTitle").value = s.title || "";
  document.getElementById("hSub").value = s.sub || "";
  document.getElementById("hCat").value = s.cat || CATEGORIES[0];
  document.getElementById("hImg").value = (s.img || "").startsWith("data:") ? "" : (s.img || "");
  document.getElementById("hFile").value = "";
  document.getElementById("hFileName").textContent = "الصورة الحالية محفوظة";
  document.getElementById("hPreviewStrip").innerHTML = s.img ? `<img src="${s.img}" />` : "";
  document.getElementById("heroEditBanner").style.display = "flex";
  document.getElementById("heroEditBannerText").textContent = `تعديل بانر: ${s.title}`;
  document.getElementById("saveHeroBtn").textContent = "حفظ التعديلات";
}
function cancelEditHero() {
  editingHeroId = null; pickedHeroImage = "";
  document.getElementById("heroEditBanner").style.display = "none";
  document.getElementById("saveHeroBtn").textContent = "إضافة بانر";
  ["hTag","hTitle","hSub","hImg"].forEach(id => (document.getElementById(id).value = ""));
  document.getElementById("hFile").value = "";
  document.getElementById("hFileName").textContent = "لم يتم اختيار صورة";
  document.getElementById("hPreviewStrip").innerHTML = "";
}
function saveHeroSlide() {
  if (!adminUnlocked) return;
  const title = document.getElementById("hTitle").value.trim();
  if (!title) return toast("اكتب عنوان البانر");
  const tag = document.getElementById("hTag").value.trim() || "حصري HM";
  const sub = document.getElementById("hSub").value.trim();
  const cat = document.getElementById("hCat").value;
  const urlVal = document.getElementById("hImg").value.trim();
  const existing = editingHeroId ? state.heroSlides.find(x => x.id === editingHeroId) : null;
  const img = pickedHeroImage || urlVal || existing?.img || DEFAULT_HERO_SLIDES[0].img;
  const payload = { tag, title, sub, cat, img };
  if (existing) { Object.assign(existing, payload); toast("تم تعديل البانر"); }
  else { state.heroSlides.unshift({ id: Date.now(), ...payload }); toast("تمت إضافة البانر"); }
  state.hasLocalEdits = true;
  saveState(true); renderHeroSlider(); renderAdminHero(); cancelEditHero();
}
function deleteHeroSlide(id) {
  if (!adminUnlocked) return;
  state.heroSlides = state.heroSlides.filter(x => x.id !== id);
  if (editingHeroId === id) cancelEditHero();
  state.hasLocalEdits = true;
  saveState(true); renderHeroSlider(); renderAdminHero(); toast("تم حذف البانر");
}
function resetHeroSlides() {
  if (!adminUnlocked) return;
  state.heroSlides = (catalogBase?.heroSlides || DEFAULT_HERO_SLIDES).map(s => ({ ...s }));
  cancelEditHero(); state.hasLocalEdits = true; saveState(true); renderHeroSlider(); renderAdminHero();
}
function renderAdminHero() {
  const box = document.getElementById("adminHeroList");
  if (!state.heroSlides.length) { box.innerHTML = `<p style="color:var(--muted);">لا توجد بانرات حالياً.</p>`; return; }
  box.innerHTML = state.heroSlides.map(s => `
    <div class="admin-item">
      <div style="display:flex; align-items:center; gap:9px;">
        <img class="admin-thumb" style="width:76px; height:48px;" src="${s.img}" alt="${s.title}" />
        <div><strong>${s.title}</strong><br><span style="color:var(--muted); font-size:0.76rem;">${s.tag} • ${s.cat}</span></div>
      </div>
      <div style="display:flex; gap:6px;">
        <button onclick="startEditHero(${s.id})">تعديل</button>
        <button class="danger" onclick="deleteHeroSlide(${s.id})">حذف</button>
      </div>
    </div>
  `).join("");
}
function parseSpecs(text) {
  const specs = {};
  text.split("\n").map(s => s.trim()).filter(Boolean).forEach(line => {
    const [k, ...rest] = line.split(/[:：]/);
    if (k && rest.length) specs[k.trim()] = rest.join(":").trim();
  });
  return specs;
}
function startEditProduct(id) {
  if (!adminUnlocked) return;
  const p = state.products.find(x => x.id === id);
  if (!p) return;
  switchAdminTab("products"); editingProductId = id; pickedImages = [];
  document.getElementById("pTitle").value = p.title;
  document.getElementById("pPrice").value = p.price;
  document.getElementById("pCat").value = p.category;
  document.getElementById("pImgs").value = (p.images || []).filter(u => !u.startsWith("data:")).join("\n");
  document.getElementById("pFiles").value = "";
  document.getElementById("pFilesName").textContent = `${(p.images || []).length} صورة حالية`;
  document.getElementById("pPreviewStrip").innerHTML = (p.images || []).map(src => `<img src="${src}" />`).join("");
  document.getElementById("pFeatures").value = (p.features || []).join("\n");
  document.getElementById("pSpecs").value = Object.entries(p.specs || {}).map(([k, v]) => `${k}: ${v}`).join("\n");
  document.getElementById("pDesc").value = p.desc || "";
  document.getElementById("editBanner").style.display = "flex";
  document.getElementById("editBannerText").textContent = `تعديل المنتج: ${p.title}`;
  document.getElementById("saveProductBtn").textContent = "حفظ التعديلات";
}
function cancelEditProduct() {
  editingProductId = null; pickedImages = [];
  document.getElementById("editBanner").style.display = "none";
  document.getElementById("saveProductBtn").textContent = "إضافة المنتج";
  ["pTitle","pPrice","pImgs","pFeatures","pSpecs","pDesc"].forEach(id => (document.getElementById(id).value = ""));
  document.getElementById("pFiles").value = "";
  document.getElementById("pFilesName").textContent = "لم يتم اختيار صور";
  document.getElementById("pPreviewStrip").innerHTML = "";
}
async function saveProduct() {
  if (!adminUnlocked) return;
  const title = document.getElementById("pTitle").value.trim();
  const price = Number(document.getElementById("pPrice").value);
  if (!title || !price) return toast("اكتب اسم المنتج والسعر");
  const urlList = document.getElementById("pImgs").value.split("\n").map(s => s.trim()).filter(Boolean);
  const existing = editingProductId ? state.products.find(x => x.id === editingProductId) : null;
  let images = [...pickedImages, ...urlList];
  if (!images.length) images = existing?.images || ["https://placehold.co/900x520/f4f1f1/141418?text=hykaya"];
  const payload = {
    title, price, category: document.getElementById("pCat").value, images,
    features: document.getElementById("pFeatures").value.split("\n").map(s => s.trim()).filter(Boolean),
    specs: parseSpecs(document.getElementById("pSpecs").value),
    desc: document.getElementById("pDesc").value.trim()
  };
  if (existing) { Object.assign(existing, payload); toast("تم تعديل المنتج"); }
  else { state.products.unshift({ id: Date.now(), ...payload }); toast("تمت إضافة المنتج"); }
  state.hasLocalEdits = true;
  saveState(true); renderProducts(); renderAdminProducts(); cancelEditProduct();
}
function deleteProduct(id) {
  if (!adminUnlocked) return;
  const p = state.products.find(x => x.id === id);
  if (!p) return;
  state.products = state.products.filter(x => x.id !== id);
  state.cart = state.cart.filter(i => i.id !== id);
  if (!state.deletedIds.includes(id)) state.deletedIds.push(id);
  state.trash.unshift({ ...p, deletedAt: Date.now() });
  if (editingProductId === id) cancelEditProduct();
  state.hasLocalEdits = true;
  saveState(true); renderProducts(); refreshAdminUI(); updateCartBadge(); toast("اتنقل لسلة المهملات");
}
function restoreFromTrash(id) {
  if (!adminUnlocked) return;
  const item = state.trash.find(x => x.id === id);
  if (!item) return;
  state.trash = state.trash.filter(x => x.id !== id);
  state.deletedIds = state.deletedIds.filter(x => x !== id);
  const { deletedAt, ...product } = item;
  state.products.unshift(product);
  state.hasLocalEdits = true;
  saveState(true); renderProducts(); refreshAdminUI(); toast("تمت الاستعادة");
}
function deleteTrashForever(id) {
  if (!adminUnlocked) return;
  state.trash = state.trash.filter(x => x.id !== id);
  saveState(true); renderTrash(); toast("تم الحذف نهائياً");
}
function renderAdminProducts() {
  document.getElementById("adminProductsList").innerHTML = state.products.map(p => `
    <div class="admin-item">
      <div style="display:flex; align-items:center; gap:9px;">
        <img class="admin-thumb" src="${(p.images || [])[0]}" alt="${p.title}" />
        <div><strong>${p.title}</strong><br><span style="color:var(--muted); font-size:0.76rem;">${Number(p.price).toLocaleString("ar-EG")} ج.م • ${p.category}</span></div>
      </div>
      <div style="display:flex; gap:6px;">
        <button onclick="startEditProduct(${p.id})">تعديل</button>
        <button class="danger" onclick="deleteProduct(${p.id})">حذف</button>
      </div>
    </div>
  `).join("");
}
function renderAdminCategories() {
  document.getElementById("adminCategoriesList").innerHTML = CATEGORIES.map(cat => {
    const key = encodeURIComponent(cat);
    const img = state.categoryImages[cat] || DEFAULT_CATEGORY_IMAGES[cat];
    return `
      <div class="admin-item" style="flex-direction:column; align-items:stretch; gap:8px;">
        <div style="display:flex; align-items:center; gap:10px;">
          <img class="admin-thumb" style="width:84px; height:52px;" src="${img}" alt="${cat}" onerror="this.src='${DEFAULT_CATEGORY_IMAGES[cat]}'" />
          <div style="flex:1;"><strong>${cat}</strong></div>
          <input type="file" accept="image/*" id="catFile_${key}" style="display:none;" onchange="onCategoryFilePicked('${key}', this)" />
          <button type="button" class="primary" onclick="document.getElementById('catFile_${key}').click()">تغيير الصورة</button>
        </div>
        <div style="display:flex; gap:6px;">
          <input id="catUrl_${key}" placeholder="أو ضع رابط صورة للمصنف..." value="${img.startsWith("data:") ? "" : img}" />
          <button type="button" class="save-btn" onclick="saveCategoryUrl('${key}')">حفظ</button>
        </div>
      </div>
    `;
  }).join("");
}
function resetCategoryImages() {
  if (!adminUnlocked) return;
  state.categoryImages = { ...DEFAULT_CATEGORY_IMAGES, ...(catalogBase?.categoryImages || {}) };
  state.hasLocalEdits = true; saveState(true); renderAdminCategories(); toast("تمت استعادة صور المصنفات");
}
async function onCategoryFilePicked(encodedCat, input) {
  if (!adminUnlocked) return;
  const cat = decodeURIComponent(encodedCat);
  const file = input.files && input.files[0];
  if (!file) return;
  try {
    state.categoryImages[cat] = await compressImage(file, 960, 0.76);
    state.hasLocalEdits = true; saveState(true); renderAdminCategories(); toast(`تم تحديث صورة ${cat}`);
  } catch { toast("تعذر قراءة الصورة"); }
}
function saveCategoryUrl(encodedCat) {
  if (!adminUnlocked) return;
  const cat = decodeURIComponent(encodedCat);
  const val = document.getElementById("catUrl_" + encodedCat).value.trim();
  state.categoryImages[cat] = val || DEFAULT_CATEGORY_IMAGES[cat];
  state.hasLocalEdits = true; saveState(true); renderAdminCategories(); toast(`تم حفظ صورة ${cat}`);
}
function renderTrash() {
  purgeExpiredTrash();
  document.getElementById("trashCount").textContent = state.trash.length;
  const box = document.getElementById("trashList");
  if (!state.trash.length) { box.innerHTML = `<p style="color:var(--muted);">سلة المهملات فارغة.</p>`; return; }
  box.innerHTML = state.trash.map(p => {
    const daysLeft = Math.max(1, Math.ceil((TRASH_TTL_MS - (Date.now() - (p.deletedAt || Date.now()))) / (24*60*60*1000)));
    return `<div class="admin-item"><div><strong>${p.title}</strong><br><span style="color:var(--muted); font-size:0.76rem;">يُحذف خلال ${daysLeft} يوم</span></div><div style="display:flex; gap:6px;"><button class="primary" onclick="restoreFromTrash(${p.id})">استعادة</button><button class="danger" onclick="deleteTrashForever(${p.id})">حذف نهائي</button></div></div>`;
  }).join("");
}
function syncWaFloat() {
  const url = `https://wa.me/${state.config.whatsapp}`;
  document.getElementById("waFloat").href = url;
  document.getElementById("navSupport").href = url;
}

initStore();
