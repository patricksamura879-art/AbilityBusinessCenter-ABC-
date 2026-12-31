(() => {
  "use strict";

  const STORAGE_KEY = "ability-business-center-v1";
  const CATEGORIES = ["Beverages", "Groceries", "Snacks", "Personal Care", "Household", "Batteries & Electrical", "Other"];
  const CATEGORY_ICONS = {};
  const seedProducts = [
    { id: "p-energy", name: "3X Energy Drink", category: "Beverages", subcategory: "Energy Drinks", purchaseUnit: "Crate", unitsPerPurchase: 12, sellingUnit: "Bottle", costPrice: 9.17, sellingPrice: 12, stock: 36 },
    { id: "p-cola", name: "Coca-Cola Big Can", category: "Beverages", subcategory: "Soft Drinks", purchaseUnit: "Crate", unitsPerPurchase: 24, sellingUnit: "Can", costPrice: 22.5, sellingPrice: 30, stock: 24 },
    { id: "p-spaghetti", name: "Spaghetti", category: "Groceries", subcategory: "Pasta", purchaseUnit: "Box", unitsPerPurchase: 1, sellingUnit: "Packet", costPrice: 16.3, sellingPrice: 20, stock: 60 },
    { id: "p-biscuits", name: "Marie Biscuits", category: "Snacks", subcategory: "Biscuits", purchaseUnit: "Packet", unitsPerPurchase: 1, sellingUnit: "Piece", costPrice: 4, sellingPrice: 5, stock: 120 },
    { id: "p-pampers", name: "Pampers", category: "Personal Care", subcategory: "Baby Care", purchaseUnit: "Bundle", unitsPerPurchase: 1, sellingUnit: "Piece", costPrice: 2.4, sellingPrice: 3, stock: 50 }
  ];

  const app = document.getElementById("app");
  const money = (value) => `${state.settings.currency} ${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  const todayISO = () => new Date().toISOString().slice(0, 10);
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const uid = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  function iconSvg(name) {
    const icons = {
      home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
      products: '<path d="M4 7l8-4 8 4-8 4z"/><path d="M4 7v10l8 4 8-4V7"/><path d="M12 11v10"/>',
      cart: '<path d="M3 5h2l2 10h10l2-7H6"/><circle cx="9" cy="19" r="1"/><circle cx="17" cy="19" r="1"/>',
      purchase: '<path d="M3 6h11v12H3z"/><path d="M14 10h4l3 3v5h-7z"/><circle cx="7" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',
      sales: '<path d="M3 5h2l2 10h10l2-7H6"/><circle cx="9" cy="19" r="1"/><circle cx="17" cy="19" r="1"/>',
      chart: '<path d="M4 20V10h4v10M10 20V5h4v15M16 20V12h4v8"/>',
      settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a8 8 0 0 0 .1-6l2-1.5-2-3.4-2.4 1a8 8 0 0 0-5-2V1H8v2.1a8 8 0 0 0-5 2l-2.4-1-2 3.4L1 9a8 8 0 0 0 .1 6l-2 1.5 2 3.4 2.4-1a8 8 0 0 0 5 2V22h4v-1.1a8 8 0 0 0 5-2l2.4 1 2-3.4z"/>',
      sync: '<path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M18 12a6 6 0 0 0-10-4l-3 3M6 12a6 6 0 0 0 10 4l3-3"/>',
      bell: '<path d="M18 16H6l2-2V9a4 4 0 0 1 8 0v5z"/><path d="M10 19h4"/>',
      search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
      profit: '<path d="M3 17l5-5 4 3 7-8"/><path d="M15 7h4v4"/>',
      stock: '<path d="M4 7l8-4 8 4-8 4z"/><path d="M4 7v10l8 4 8-4V7"/>',
      check: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
      lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
      user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
    };
    return `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.products}</svg>`;
  }
  function productPhoto(product) {
    if (product?.image) return /^(data:|blob:|https?:|\/)/.test(product.image) ? product.image : `assets/${product.image}`;
    if (!product) return "assets/store-3.jpg";
    if (product.category === "Beverages") return "assets/store-2.jpg";
    if (product.category === "Groceries" || product.category === "Snacks") return "assets/store-1.jpg";
    return "assets/store-3.jpg";
  }
  function photoImage(product, className = "") {
    return `<img class="${className}" src="${productPhoto(product)}" alt="${escapeHtml(product?.name || "Store products")}">`;
  }

  const apiToken = () => sessionStorage.getItem("ability_token");
  const API_BASE = String(window.__ABILITY_CONFIG__?.API_BASE_URL || "").replace(/\/+$/, "");
  let setupRequired = false;
  let setupEnabled = false;
  async function refreshSetupStatus() {
    const response = await fetch(`${API_BASE}/api/auth/status`, { cache: "no-store" });
    if (!response.ok) throw new Error("Could not check the backend setup status.");
    const data = await response.json();
    setupRequired = Boolean(data.setupRequired);
    setupEnabled = Boolean(data.setupEnabled);
  }
  async function setupFirstAdmin(name, pin, setupToken) {
    const response = await fetch(`${API_BASE}/api/auth/setup`, {
      method: "POST", headers: { "Content-Type": "application/json", "X-Initial-Setup-Token": setupToken }, body: JSON.stringify({ name, pin })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data?.error || "Unable to complete first-time setup.");
    setupRequired = false;
    sessionStorage.setItem("ability_token", data.token);
    sessionStorage.setItem("ability_user", JSON.stringify(data.user));
    return data;
  }
  async function apiFetch(path, options = {}) {
    if (navigator.onLine === false) throw new Error("You are offline. Reconnect before changing business records.");
    const token = apiToken();
    const headers = new Headers(options.headers || {});
    if (token) headers.set("Authorization", `Bearer ${token}`);
    if (!(options.body instanceof FormData) && !headers.has("Content-Type") && options.body) headers.set("Content-Type", "application/json");
    const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    if (!response.ok) throw new Error(data?.error || `Request failed (${response.status}).`);
    return data;
  }
  function mapApiProduct(row) {
    return {
      id: row.id, name: row.name, category: row.category || "Other", subcategory: row.subcategory || "",
      purchaseUnit: row.purchase_unit, unitsPerPurchase: Number(row.units_per_purchase), sellingUnit: row.selling_unit,
      costPrice: Number(row.cost_price), sellingPrice: Number(row.selling_price), stock: Number(row.stock),
      image: row.image_path?.startsWith("/uploads/")
        ? `${API_BASE}${row.image_path}`
        : (row.image_path || "")
    };
  }
  async function refreshDatabase() {
    const [products, purchases, sales, settings] = await Promise.all([
      apiFetch("/api/products"),
      apiFetch("/api/purchases"),
      apiFetch("/api/sales"),
      apiFetch("/api/settings")
    ]);
    state.settings = { currency: settings.currency || "Le", businessName: settings.businessName || "Ability Business Center" };
    state.products = products.map(mapApiProduct);
    state.purchases = purchases.map((row) => ({
      id: row.id, productId: row.product_id, productName: row.product_name,
      quantity: Number(row.quantity), unitsReceived: Number(row.units_received),
      purchaseUnit: productById(row.product_id)?.purchaseUnit || "",
      sellingUnit: productById(row.product_id)?.sellingUnit || "",
      unitCost: Number(row.unit_cost), total: Number(row.total_cost), supplier: row.supplier || "",
      date: String(row.purchase_date).slice(0, 10)
    }));
    state.sales = sales.map((row) => ({
      id: row.id, productId: row.product_id, productName: row.product_name,
      quantity: Number(row.quantity), unitPrice: Number(row.unit_price), total: Number(row.total),
      cost: Number(row.cost), profit: Number(row.profit), date: String(row.sale_date).slice(0, 10),
      category: productById(row.product_id)?.category || "Other",
      sellingUnit: productById(row.product_id)?.sellingUnit || ""
    }));
  }
  async function loginWithPin(pin) {
    if (navigator.onLine === false) throw new Error("You are offline. Reconnect before signing in.");
    const loginHeaders = { "Content-Type": "application/json" };
    const response = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST", headers: loginHeaders, body: JSON.stringify({ pin })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Invalid PIN.");
    sessionStorage.setItem("ability_token", data.token);
    sessionStorage.setItem("ability_user", JSON.stringify(data.user));
    return data;
  }
  async function loginWithPassword(username, password) {
    if (navigator.onLine === false) throw new Error("You are offline. Reconnect before signing in.");
    const response = await fetch(`${API_BASE}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Invalid username or password.");
    sessionStorage.setItem("ability_token", data.token);
    sessionStorage.setItem("ability_user", JSON.stringify(data.user));
    return data;
  }
  function renderDesktopLogin() {
    app.innerHTML = setupRequired
      ? `<section class="desktop-login"><h1>Set up Ability Business Center</h1><p>${setupEnabled ? "Create the first administrator account with a private 6 to 8 digit PIN." : "Initial setup is disabled. Configure INITIAL_SETUP_TOKEN on the backend first."}</p><form id="desktopLoginForm"><input name="name" maxlength="120" autocomplete="name" placeholder="Administrator name" aria-label="Administrator name" required><input name="setupToken" type="password" autocomplete="off" placeholder="One-time setup token" aria-label="One-time setup token" required><input name="pin" inputmode="numeric" type="password" minlength="6" maxlength="8" pattern="[0-9]{6,8}" autocomplete="new-password" placeholder="Choose a 6-8 digit PIN" aria-label="Administrator PIN" required><button class="btn primary" type="submit" ${setupEnabled ? "" : "disabled"}>Create administrator</button></form></section>`
      : `<section class="desktop-login"><h1>Ability Business Center Login</h1><p>Sign in with your username and password, or use your PIN.</p><form id="desktopLoginForm"><input name="username" minlength="3" maxlength="80" autocomplete="username" placeholder="Username" aria-label="Username"><input name="password" type="password" minlength="8" maxlength="128" autocomplete="current-password" placeholder="Password" aria-label="Password"><div style="text-align:center;margin:4px 0;color:#64748b">or</div><input name="pin" inputmode="numeric" type="password" maxlength="8" autocomplete="current-password" placeholder="PIN (4–8 digits)" aria-label="PIN"><button class="btn primary" type="submit">Login</button></form></section>`;
    document.getElementById("desktopLoginForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = event.currentTarget.querySelector("button");
      button.disabled = true;
      try {
        const formData = new FormData(event.currentTarget);
        if (setupRequired) await setupFirstAdmin(String(formData.get("name") || "").trim(), String(formData.get("pin") || ""), String(formData.get("setupToken") || ""));
        else if (String(formData.get("username") || "").trim() && String(formData.get("password") || "")) await loginWithPassword(String(formData.get("username")).trim(), String(formData.get("password")));
        else if (String(formData.get("pin") || "")) await loginWithPin(String(formData.get("pin") || ""));
        else throw new Error("Enter your username and password, or your PIN.");
        window.location.reload();
      } catch (error) {
        notify(error.message || "Unable to login.", true);
        button.disabled = false;
      }
    });
  }
  function updateUserMenu() {
    let user = null;
    try { user = JSON.parse(sessionStorage.getItem("ability_user") || "null"); } catch {}
    if (!user) return;
    document.getElementById("userName").textContent = user.name || "Admin";
    const avatar = document.getElementById("userAvatar");
    avatar.innerHTML = user.avatarPath ? `<img src="${escapeHtml(API_BASE + user.avatarPath)}" alt="">` : escapeHtml((user.name || "A").charAt(0).toUpperCase());
  }

  function loadState() {
    return { products: [], purchases: [], sales: [], settings: { currency: "Le", businessName: "Ability Business Center" } };
  }
  let state = loadState();
  let currentPage = "home";
  let productPage = 1;
  let toastTimer;
  let mobilePage = "login";
  let mobileProductMode = "sale";
  let mobileProductSearch = "";
  let mobileSelectedProductId = "";
  let mobileQuantity = 1;
  let mobileLastSale = null;
  let mobilePurchaseMode = "existing";
  let transactionInFlight = false;
  let desktopPurchaseIdempotencyKey = "";
  let desktopSaleIdempotencyKey = "";
  let mobilePurchaseIdempotencyKey = "";
  let mobileSaleIdempotencyKey = "";

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (error) { notify("Could not save your data. Check browser storage space or permissions.", true); console.error(error); }
  }
  function notify(message, error = false) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.className = `toast show${error ? " error" : ""}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.className = "toast"; }, 3200);
  }
  function formatDate(date) {
    if (!date) return "—";
    return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  }
  function productById(id) { return state.products.find((product) => product.id === id); }
  function pageHeading(title, subtitle, action = "") {
    return `<div class="page-heading"><div><h1>${title}</h1><p>${subtitle}</p></div>${action}</div>`;
  }
  function stat(label, value, note, color = "") {
    return `<div class="stat-card" style="${color}"><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-foot">${note}</div></div>`;
  }
  function rangeFor(period) {
    const now = new Date();
    let start = new Date(now.getFullYear(), now.getMonth(), 1);
    let end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    if (period === "last") {
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end = new Date(now.getFullYear(), now.getMonth(), 1);
    }
    else if (period === "year") { start.setMonth(0, 1); end.setFullYear(now.getFullYear() + 1, 0, 1); }
    else if (period === "all") return { start: "", end: "" };
    return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
  }
  function salesInRange(period = "month") {
    const range = rangeFor(period);
    return state.sales.filter((sale) => (!range.start || sale.date >= range.start) && (!range.end || sale.date < range.end));
  }
  function totals(sales) {
    return sales.reduce((sum, sale) => {
      sum.revenue += sale.total;
      sum.cost += sale.cost;
      sum.profit += sale.profit;
      sum.quantity += sale.quantity;
      return sum;
    }, { revenue: 0, cost: 0, profit: 0, quantity: 0 });
  }
  function navTo(page) {
    currentPage = page;
    document.querySelectorAll(".nav-link").forEach((link) => link.classList.toggle("active", link.dataset.page === page));
    document.getElementById("sidebar").classList.remove("open");
    render();
  }
  function render() {
    const mobile = window.matchMedia("(max-width: 760px)").matches;
    document.body.classList.toggle("mobile-app", mobile);
    app.classList.toggle("mobile-content", mobile);
    if (mobile) {
      app.innerHTML = renderMobile();
      if (mobilePage === "login" && !setupRequired) {
        const form = document.getElementById("mobileLoginForm");
        const pin = form.querySelector('[name="pin"]');
        pin.required = false;
        const username = document.createElement("input");
        username.name = "username"; username.minLength = 3; username.maxLength = 80; username.autocomplete = "username"; username.placeholder = "Username"; username.setAttribute("aria-label", "Username");
        const password = document.createElement("input");
        password.name = "password"; password.type = "password"; password.minLength = 8; password.maxLength = 128; password.autocomplete = "current-password"; password.placeholder = "Password"; password.setAttribute("aria-label", "Password");
        const passwordField = document.createElement("label"); passwordField.className = "mobile-pin-field"; passwordField.append(password);
        const usernameField = document.createElement("label"); usernameField.className = "mobile-pin-field"; usernameField.append(username);
        form.insertBefore(passwordField, form.querySelector(".mobile-pin-field"));
        form.insertBefore(usernameField, passwordField);
      }
      if (mobilePage === "login" && setupRequired) {
        const form = document.getElementById("mobileLoginForm");
        const name = document.createElement("input");
        name.name = "name";
        name.maxLength = 120;
        name.autocomplete = "name";
        name.placeholder = "Administrator name";
        name.setAttribute("aria-label", "Administrator name");
        name.required = true;
        const token = document.createElement("input");
        token.name = "setupToken";
        token.type = "password";
        token.autocomplete = "off";
        token.placeholder = "One-time setup token";
        token.setAttribute("aria-label", "One-time setup token");
        token.required = true;
        const field = document.createElement("label");
        field.className = "mobile-pin-field";
        field.append(name);
        const tokenField = document.createElement("label");
        tokenField.className = "mobile-pin-field";
        tokenField.append(token);
        form.insertBefore(field, form.querySelector(".mobile-pin-field"));
        form.insertBefore(tokenField, form.querySelector(".mobile-pin-field").nextSibling);
        form.querySelector("h1").lastChild.textContent = " Initial Setup";
        const pin = form.querySelector('[name="pin"]');
        pin.minLength = 6;
        pin.pattern = "[0-9]{6,8}";
        pin.autocomplete = "new-password";
        pin.placeholder = "Choose a 6-8 digit PIN...";
        form.querySelector('button[type="submit"]').textContent = "Create administrator";
        form.querySelector('button[type="submit"]').disabled = !setupEnabled;
        form.querySelector("small").textContent = setupEnabled
          ? "This creates the first administrator on this database."
          : "Initial setup is disabled. Configure INITIAL_SETUP_TOKEN on the backend first.";
      }
      bindMobileEvents();
      return;
    }
    const pages = { home: renderHome, dashboard: renderDashboard, products: renderProducts, purchases: renderPurchases, stock: renderStockStatus, calculator: renderCalculator, sales: renderSales, reports: renderReports, settings: renderSettings, profile: renderProfile };
    app.innerHTML = (pages[currentPage] || renderHome)();
    bindPageEvents();
  }
  function mobileStatusBar() {
    return `<div class="mobile-status"><strong>${new Date().toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", hour12: false })}</strong><span>▮▮▮ &nbsp;◉ &nbsp;▰</span></div>`;
  }
  function mobileHeader(title, backAction = "", trailing = "") {
    return `<header class="mobile-header">${backAction ? `<button class="mobile-header-back" data-mobile-action="${backAction}" aria-label="Go back">‹</button>` : `<span class="mobile-header-menu">☰</span>`}<strong>${title}</strong>${trailing}</header>`;
  }
  function mobileBottomNav(active) {
    const items = [["dashboard","home","Home"],["sales","cart","Sales"],["stock","stock","Stock"],["profile","user","Profile"]];
    return `<nav class="mobile-bottom-nav" aria-label="Mobile navigation">${items.map(([page, icon, label]) => `<button class="${active === page ? "active" : ""}" data-mobile-nav="${page}"><span>${iconSvg(icon)}</span>${label}</button>`).join("")}</nav>`;
  }
  function mobileProductRows(products) {
    return products.length ? products.map((product) => {
      const unitsPerPackage = Number(product.unitsPerPurchase) || 1;
      const packages = Math.floor(Number(product.stock) / unitsPerPackage);
      const remainder = Number(product.stock) % unitsPerPackage;
      const status = Number(product.stock) <= 0 ? "Out of stock" : (Number(product.stock) <= unitsPerPackage ? "Low stock" : "In stock");
      return `<article class="mobile-product-row"><span class="mobile-product-image">${photoImage(product, "mobile-product-photo")}</span><div class="mobile-product-description"><strong>${escapeHtml(product.name)}</strong><span>${money(product.sellingPrice)} / ${escapeHtml(product.sellingUnit)}</span><small class="${Number(product.stock) <= unitsPerPackage ? "mobile-low-stock" : ""}">${Number(product.stock)} ${escapeHtml(product.sellingUnit)} · ${packages} ${escapeHtml(product.purchaseUnit)}${remainder ? ` + ${remainder}` : ""} · ${status}</small></div><button class="mobile-select-button" data-mobile-action="select-product" data-id="${escapeHtml(product.id)}" ${product.stock <= 0 && mobileProductMode === "sale" ? "disabled" : ""}>${product.stock <= 0 && mobileProductMode === "sale" ? "Out" : mobileProductMode === "sale" ? "Select" : "Details"}</button></article>`;
    }).join("") : `<div class="mobile-empty">${iconSvg("stock")}<strong>No products found</strong><small>Try another search or add products from the desktop catalogue.</small></div>`;
  }
  function renderMobileProductSelector() {
    const filtered = state.products.filter((product) => `${product.name} ${product.category}`.toLowerCase().includes(mobileProductSearch.toLowerCase()));
    return `<div class="mobile-shell">${mobileStatusBar()}${mobileHeader(mobileProductMode === "sale" ? "Select Product" : "Stock", "back", `<button class="mobile-header-icon" data-mobile-action="focus-search" aria-label="Focus product search">⌕</button>`)}<main class="mobile-screen mobile-products-screen"><label class="mobile-search"><span>⌕</span><input id="mobileProductSearch" type="search" value="${escapeHtml(mobileProductSearch)}" placeholder="Search product..." aria-label="Search products"></label><div class="mobile-product-list" id="mobileProductList">${mobileProductRows(filtered)}</div></main>${mobileBottomNav(mobileProductMode === "sale" ? "sales" : "stock")}</div>`;
  }
  function renderMobile() {
    if (mobilePage === "login") {
      return `<div class="mobile-shell mobile-login-shell">${mobileStatusBar()}<main class="mobile-login-scene"><section class="mobile-login-brand"><div class="mobile-brand-cart">${iconSvg("cart")}</div><strong>Ability<br>Business Center</strong><em>Shop · Stock · Profit</em></section><form class="mobile-login-card" id="mobileLoginForm"><h1>${iconSvg("user")} Attendant Login</h1><label class="mobile-pin-field"><span>${iconSvg("lock")}</span><input name="pin" inputmode="numeric" autocomplete="off" type="password" maxlength="8" placeholder="Enter PIN..." aria-label="Enter PIN" required></label><button class="mobile-primary-button" type="submit">➜ &nbsp; Login</button><small>Uses the configured backend authentication service.</small></form><p class="mobile-login-tagline">Smart Sales<br>for a Growing Business</p></main></div>`;
    }
    if (mobilePage === "products") return renderMobileProductSelector();
    if (mobilePage === "recordSale") return renderMobileSaleEntry();
    if (mobilePage === "success") return renderMobileSaleSuccess();
    if (mobilePage === "stockDetail") return renderMobileStockDetail();
    if (mobilePage === "recent") return renderMobileRecentSales();
    if (mobilePage === "alerts") return renderMobileAlerts();
    if (mobilePage === "sync") return renderMobileSync();
    if (mobilePage === "purchase") return renderMobilePurchase();
    if (mobilePage === "profile") return `<div class="mobile-shell">${mobileStatusBar()}${mobileHeader("My Profile", "back")}<main class="mobile-screen">${renderProfile()}</main>${mobileBottomNav("profile")}</div>`;
    return renderMobileDashboard();
  }
  function renderMobileDashboard() {
    const today = totals(state.sales.filter((sale) => sale.date === todayISO()));
    return `<div class="mobile-shell">${mobileStatusBar()}${mobileHeader("Sales Dashboard", "", `<button class="mobile-online"><i></i> Preview</button><button class="mobile-header-icon" data-mobile-action="open-alerts" aria-label="Alerts">${iconSvg("bell")}</button>`)}<main class="mobile-screen mobile-dashboard-screen">
      <article class="mobile-highlight-card sales"><span class="mobile-highlight-icon">${iconSvg("cart")}</span><div><small>Today's Sales</small><strong>${money(today.revenue)}</strong></div></article>
      <article class="mobile-highlight-card profit"><span class="mobile-highlight-icon">${iconSvg("profit")}</span><div><small>Today's Profit</small><strong>${money(today.profit)}</strong></div></article>
      <div class="mobile-action-grid"><button class="mobile-action-card blue" data-mobile-action="new-sale"><span>${iconSvg("cart")}</span><strong>New Sale</strong></button><button class="mobile-action-card green" data-mobile-action="view-stock"><span>${iconSvg("stock")}</span><strong>View Stock</strong></button><button class="mobile-action-card purchase" data-mobile-action="purchase"><span>${iconSvg("purchase")}</span><strong>Record Purchase</strong></button><button class="mobile-action-card orange" data-mobile-action="recent"><span>${iconSvg("clock")}</span><strong>Recent Sales</strong></button><button class="mobile-action-card purple" data-mobile-action="sync"><span>${iconSvg("sync")}</span><strong>Sync Data</strong></button></div>
      <div class="mobile-local-status"><span>✓</span><strong>Data saved on this device</strong><small>No cloud sync connected</small></div>
    </main>${mobileBottomNav("dashboard")}</div>`;
  }
  function renderMobilePurchase() {
    const products = [...state.products].sort((a, b) => a.name.localeCompare(b.name));
    return `<div class="mobile-shell">${mobileStatusBar()}${mobileHeader("Record Purchase", "mobile-home")}<main class="mobile-screen mobile-purchase-screen">
      <form id="mobilePurchaseForm" class="mobile-purchase-form">
        <label>Product</label>
        <select name="productMode" id="mobilePurchaseMode"><option value="existing">Existing product</option><option value="new">New product</option></select>
        <div id="mobileExistingPurchase">
          <label for="mobilePurchaseProduct">Select product</label>
          ${products.length ? `<select id="mobilePurchaseProduct" name="productId">${products.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`).join("")}</select>` : `<p class="mobile-purchase-note">No products yet. Choose New product.</p>`}
        </div>
        <div id="mobileNewPurchase" hidden>
          <label for="mobileNewName">Product name</label><input id="mobileNewName" name="newName" maxlength="120">
          <label for="mobileNewCategory">Category</label><input id="mobileNewCategory" name="newCategory" value="Other" maxlength="80">
          <label for="mobileNewPurchaseUnit">Purchase unit</label><input id="mobileNewPurchaseUnit" name="newPurchaseUnit" value="Crate" maxlength="60">
          <label for="mobileNewUnits">Selling units per purchase unit</label><input id="mobileNewUnits" name="newUnitsPerPurchase" type="number" min="1" step="1" value="12">
          <label for="mobileNewSellingUnit">Selling unit</label><input id="mobileNewSellingUnit" name="newSellingUnit" value="Can" maxlength="60">
          <label for="mobileNewSellingPrice">Selling price</label><input id="mobileNewSellingPrice" name="newSellingPrice" type="number" min="0" step="0.01" value="0">
        </div>
        <label for="mobilePurchaseQuantity">Purchase quantity</label><input id="mobilePurchaseQuantity" name="quantity" type="number" min="1" step="1" value="1" required>
        <label for="mobilePurchaseCost">Cost per purchase unit (${escapeHtml(state.settings.currency)})</label><input id="mobilePurchaseCost" name="cost" type="number" min="0.01" step="0.01" required>
        <label for="mobilePurchaseSupplier">Supplier (optional)</label><input id="mobilePurchaseSupplier" name="supplier" maxlength="120">
        <label for="mobilePurchaseDate">Purchase date</label><input id="mobilePurchaseDate" name="date" type="date" value="${todayISO()}" required>
        <button class="mobile-primary-button" type="submit">✓ &nbsp; Save Purchase</button>
      </form>
    </main>${mobileBottomNav("dashboard")}</div>`;
  }
  function renderMobileSaleEntry() {
    const product = productById(mobileSelectedProductId);
    if (!product) { mobilePage = "products"; mobileProductMode = "sale"; return renderMobileProductSelector(); }
    const quantity = Math.min(Math.max(1, mobileQuantity), Math.max(1, product.stock));
    const total = quantity * product.sellingPrice, cost = quantity * product.costPrice, profit = total - cost;
    return `<div class="mobile-shell">${mobileStatusBar()}${mobileHeader("Record Sale", "back", `<span class="mobile-header-icon">${iconSvg("cart")}</span>`)}<main class="mobile-screen mobile-sale-screen">
      <article class="mobile-sale-product"><span class="mobile-sale-product-image">${photoImage(product, "mobile-sale-photo")}</span><div><strong>${escapeHtml(product.name)}</strong><span>${money(product.sellingPrice)} / ${escapeHtml(product.sellingUnit)}</span></div></article>
      <div class="mobile-stock-available">Stock Available: <strong>${product.stock} ${escapeHtml(product.sellingUnit)}${product.stock === 1 ? "" : "s"}</strong></div>
      <label class="mobile-section-label">Quantity Sold</label><div class="mobile-quantity-control"><button data-mobile-action="decrease-quantity" aria-label="Decrease quantity">−</button><strong>${quantity}</strong><button data-mobile-action="increase-quantity" aria-label="Increase quantity" ${quantity >= product.stock ? "disabled" : ""}>＋</button></div>
      <div class="mobile-sale-totals"><div><span>Total Sales</span><strong>${money(total)}</strong></div><div><span>Cost of Goods</span><strong>${money(cost)}</strong></div><div><span>Gross Profit</span><strong class="${profit < 0 ? "negative" : ""}">${money(profit)}</strong></div></div>
      <button class="mobile-primary-button mobile-confirm-sale" data-mobile-action="confirm-sale" ${product.stock < 1 ? "disabled" : ""}>✓ &nbsp; Confirm Sale</button>
    </main>${mobileBottomNav("sales")}</div>`;
  }
  function renderMobileSaleSuccess() {
    const sale = mobileLastSale;
    if (!sale) { mobilePage = "dashboard"; return renderMobileDashboard(); }
    const product = productById(sale.productId);
    return `<div class="mobile-shell mobile-success-shell">${mobileStatusBar()}<main class="mobile-success-screen"><div class="mobile-success-mark">${iconSvg("check")}</div><h1>Sale Recorded!</h1><p>${sale.quantity} ${escapeHtml(sale.sellingUnit)} of ${escapeHtml(sale.productName)}</p><section class="mobile-success-summary"><div><span>Total Sales</span><strong>${money(sale.total)}</strong></div><div><span>Cost of Goods</span><strong>${money(sale.cost)}</strong></div><div><span>Profit</span><strong class="${sale.profit < 0 ? "negative" : ""}">${money(sale.profit)}</strong></div></section><section class="mobile-remaining-stock"><span>${iconSvg("stock")}</span><div><small>Remaining Stock</small><strong>${product ? product.stock : Math.max(0, sale.stockBefore - sale.quantity)} ${escapeHtml(sale.sellingUnit)}</strong></div></section><button class="mobile-primary-button" data-mobile-action="mobile-home">${iconSvg("home")} &nbsp; OK</button></main></div>`;
  }
  function renderMobileStockDetail() {
    const product = productById(mobileSelectedProductId);
    if (!product) { mobilePage = "products"; mobileProductMode = "stock"; return renderMobileProductSelector(); }
    const unitsPerPackage = Number(product.unitsPerPurchase) || 1;
    const packages = Math.floor(Number(product.stock) / unitsPerPackage);
    const remainder = Number(product.stock) % unitsPerPackage;
    const status = Number(product.stock) <= 0 ? "Out of stock" : (Number(product.stock) <= unitsPerPackage ? "Low stock" : "In stock");
    return `<div class="mobile-shell">${mobileStatusBar()}${mobileHeader("Stock Details", "back", `<button class="mobile-header-icon" data-mobile-action="open-alerts" aria-label="Alerts">${iconSvg("bell")}</button>`)}<main class="mobile-screen mobile-stock-detail"><div class="mobile-stock-product-icon">${photoImage(product, "mobile-stock-photo")}</div><h1>${escapeHtml(product.name)}</h1><p>${escapeHtml(product.category)} · ${money(product.sellingPrice)} / ${escapeHtml(product.sellingUnit)}</p><section class="mobile-stock-summary"><small>Available Stock</small><strong class="${Number(product.stock) <= unitsPerPackage ? "mobile-low-stock" : ""}">${product.stock} ${escapeHtml(product.sellingUnit)}${product.stock === 1 ? "" : "s"}</strong><span>${packages} ${escapeHtml(product.purchaseUnit)}${packages === 1 ? "" : "s"}${remainder ? ` + ${remainder} ${escapeHtml(product.sellingUnit)}${remainder === 1 ? "" : "s"}` : ""}</span><span>${unitsPerPackage} ${escapeHtml(product.sellingUnit)} per ${escapeHtml(product.purchaseUnit)}</span><strong class="mobile-stock-status">${status}</strong></section><button class="mobile-primary-button" data-mobile-action="new-sale">${iconSvg("cart")} &nbsp; New Sale</button></main>${mobileBottomNav("stock")}</div>`;
  }
  function renderMobileRecentSales() {
    const sales = [...state.sales].reverse().slice(0, 20);
    return `<div class="mobile-shell">${mobileStatusBar()}${mobileHeader("Recent Sales", "mobile-home")}<main class="mobile-screen mobile-recent-screen">${sales.length ? `<div class="mobile-recent-list">${sales.map((sale) => `<article><span>${iconSvg("cart")}</span><div><strong>${escapeHtml(sale.productName)}</strong><small>${sale.quantity} ${escapeHtml(sale.sellingUnit)} · ${formatDate(sale.date)}</small></div><b>${money(sale.total)}</b></article>`).join("")}</div>` : `<div class="mobile-empty">${iconSvg("clock")}<strong>No sales recorded yet</strong><small>Your completed sales will appear here.</small><button class="mobile-primary-button" data-mobile-action="new-sale">Start a Sale</button></div>`}</main>${mobileBottomNav("sales")}</div>`;
  }
  function renderMobileAlerts() {
    const lowStock = state.products.filter((product) => product.stock <= 5).sort((a, b) => a.stock - b.stock);
    return `<div class="mobile-shell">${mobileStatusBar()}${mobileHeader("Alerts", "mobile-home", `<span class="mobile-header-icon">${iconSvg("bell")}</span>`)}<main class="mobile-screen mobile-alerts-screen">${lowStock.length ? `<section class="mobile-alert-card"><div class="mobile-alert-heading"><span>${iconSvg("bell")}</span><div><strong>Low Stock Alert!</strong><small>The following products are running low:</small></div></div><div class="mobile-alert-products">${lowStock.map((product) => `<article><span>${photoImage(product, "mobile-alert-photo")}</span><strong>${escapeHtml(product.name)}</strong><b>(${product.stock} left)</b></article>`).join("")}</div></section><button class="mobile-primary-button" data-mobile-action="view-stock">${iconSvg("check")} &nbsp; View Details</button>` : `<div class="mobile-all-good"><span>${iconSvg("check")}</span><strong>All stock levels look good</strong><small>Low-stock alerts appear when stock falls to 5 units or fewer.</small></div>`}</main>${mobileBottomNav("stock")}</div>`;
  }
  function renderMobileSync() {
    const backendConnected = Boolean(API_BASE && apiToken());
    return `<div class="mobile-shell">${mobileStatusBar()}${mobileHeader("Sync Data", "mobile-home")}<main class="mobile-screen mobile-sync-screen"><div class="mobile-sync-icon">${iconSvg("sync")}</div><h1>Local Data Backup</h1><p>${backendConnected ? "This app is connected to the central backend/database. Automatic cloud synchronization is not yet implemented." : "This app requires a reachable backend connection for authentication and central database access."}</p><div class="mobile-local-status">${iconSvg("check")}<strong>${backendConnected ? "Backend connected" : "Backend required"}</strong><small>${backendConnected ? "Automatic cloud sync is not connected." : "Automatic cloud sync is unavailable."}</small></div><button class="mobile-primary-button" data-mobile-action="export-backup">Export Backup</button><button class="mobile-secondary-button" data-mobile-action="import-backup">Restore Backup</button><input id="mobileImportFile" class="file-input" type="file" accept="application/json,.json"><small class="mobile-preview-note">${backendConnected ? "Use Export Backup to create a local JSON backup." : "Authenticate after the backend/tunnel is reachable."}</small></main>${mobileBottomNav("sync")}</div>`;
  }
  function renderHome() {
    const today = totals(state.sales.filter((sale) => sale.date === todayISO()));
    const stockValue = state.products.reduce((sum, p) => sum + p.stock * p.costPrice, 0);
    const expectedProfit = state.products.reduce((sum, p) => sum + p.stock * (p.sellingPrice - p.costPrice), 0);
    const cards = [
      ["products", "Manage Products", "Add, view, edit or manage your products", "Go to Products →", "products", "#0870e8", "#e7f1ff", "#bdd8ff"],
      ["purchase", "Record Purchase", "Enter new stock from supplier", "Add Stock →", "purchases", "#0aa34c", "#e8faee", "#b8ebca"],
      ["cart", "Record Sale", "Sell products to customers", "Start Sale →", "sales", "#f27800", "#fff2e4", "#ffd6ad"],
      ["chart", "View Reports", "Check sales, profit and stock reports", "View Reports →", "reports", "#702fc7", "#f2eaff", "#d8c3ff"],
      ["settings", "System Settings", "Configure your system preferences", "Settings →", "settings", "#078da0", "#e3fbfc", "#a9e7ea"]
    ];
    return `
      <section class="hero">
        <div class="hero-copy"><span class="eyebrow">Shop · Stock · Profit</span><h1>Welcome to<br>Ability Business Center!</h1><p>Manage your products, track sales,<br>and grow your business with ease.</p></div>
        <div class="hero-art" aria-hidden="true"><img src="assets/store-hero.png" alt="Storekeeper in a business store"></div>
      </section>
      <section class="quick-grid">${cards.map(([icon, title, description, button, page, color, bg, border]) => `<article class="quick-card" style="--card-color:${color};--card-bg:${bg};--card-border:${border}"><div class="quick-icon">${iconSvg(icon)}</div><h2>${title}</h2><p>${description}</p><button data-go="${page}">${button}</button></article>`).join("")}</section>
      <div class="benefits"><div class="benefit"><span class="benefit-icon">${iconSvg("profit")}</span><div><strong>Business Growth</strong><small>Track your progress</small></div></div><div class="benefit"><span class="benefit-icon">${iconSvg("check")}</span><div><strong>Secure &amp; Reliable</strong><small>Your data stays in this browser</small></div></div><div class="benefit"><span class="benefit-icon">${iconSvg("user")}</span><div><strong>Easy to Use</strong><small>Simple and friendly</small></div></div><div class="benefit"><span class="benefit-icon">${iconSvg("profit")}</span><div><strong>Aim Higher</strong><small>Achieve more</small></div></div></div>
      <div class="stats-grid" style="margin-top:16px">${stat("Today's Sales", money(today.revenue), `${today.quantity} items sold`)}${stat("Today's Profit", money(today.profit), "Sales less product cost today", "--stat-bg:#e9faef;--stat-border:#bfebcc")}${stat("Stock Value", money(stockValue), `${state.products.length} products in stock`, "--stat-bg:#f3edff;--stat-border:#decfff")}${stat("Expected Profit (from stock)", money(expectedProfit), "If current stock is sold", "--stat-bg:#fff5e8;--stat-border:#ffe0b6")}</div>`;
  }
  function localDateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }
  function chartSvg(sales) {
    const today = new Date();
    const dates = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + index);
      return { key: localDateKey(date), label: date.toLocaleDateString(undefined, { weekday: "short" }) };
    });
    const buckets = dates.map(({ key }) => sales.reduce((sum, sale) => sum + (sale.date === key ? sale.total : 0), 0));
    const maxValue = Math.max(...buckets);
    const rawStep = maxValue > 0 ? maxValue / 3 : 500;
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const normalized = rawStep / magnitude;
    const step = (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) * magnitude;
    const axisMax = step * 3;
    const left = 51, right = 514, top = 17, bottom = 177;
    const x = (index) => left + index * ((right - left) / 6);
    const y = (value) => bottom - (value / axisMax) * (bottom - top);
    const points = buckets.map((value, index) => `${x(index)},${y(value)}`);
    const line = points.join(" ");
    const area = `${left},${bottom} ${line} ${right},${bottom}`;
    const grid = Array.from({ length: 4 }, (_, index) => {
      const value = step * (3 - index), yy = y(value);
      return `<line class="dashboard-chart-grid" x1="${left}" y1="${yy}" x2="${right}" y2="${yy}"/><text class="dashboard-chart-y" x="${left - 8}" y="${yy + 4}" text-anchor="end">${value.toLocaleString()}</text>`;
    }).join("");
    const dots = buckets.map((value, index) => `<circle class="dashboard-chart-dot" cx="${x(index)}" cy="${y(value)}" r="3.5"><title>${escapeHtml(dates[index].label)}: ${money(value)}</title></circle>`).join("");
    const labels = dates.map((date, index) => `<text class="dashboard-chart-label" x="${x(index)}" y="200" text-anchor="middle">${escapeHtml(date.label)}</text>`).join("");
    return `<svg viewBox="0 0 535 212" role="img" aria-label="Sales trend for the last seven days"><polygon class="dashboard-chart-area" points="${area}"/><g>${grid}</g><polyline class="dashboard-chart-line" points="${line}"/>${dots}${labels}</svg>`;
  }
  function renderDashboard() {
    const today = todayISO();
    const previousDate = new Date();
    previousDate.setDate(previousDate.getDate() - 1);
    const yesterday = localDateKey(previousDate);
    const todaySales = state.sales.filter((sale) => sale.date === today);
    const yesterdaySales = state.sales.filter((sale) => sale.date === yesterday);
    const todayTotals = totals(todaySales), yesterdayTotals = totals(yesterdaySales);
    const stockValue = state.products.reduce((sum, p) => sum + p.stock * p.costPrice, 0);
    const expectedProfit = state.products.reduce((sum, p) => sum + p.stock * (p.sellingPrice - p.costPrice), 0);
    const changes = (current, previous) => previous > 0
      ? `${current >= previous ? "↑" : "↓"} ${Math.round(Math.abs(current - previous) / previous * 100)}% vs yesterday`
      : current > 0 ? "↑ Sales recorded today" : "No sales yesterday";
    const soldByProduct = new Map();
    state.sales.forEach((sale) => {
      const item = soldByProduct.get(sale.productId) || { quantity: 0, revenue: 0, name: sale.productName };
      item.quantity += sale.quantity;
      item.revenue += sale.total;
      soldByProduct.set(sale.productId, item);
    });
    let topProducts = [...soldByProduct.entries()]
      .sort((a, b) => b[1].revenue - a[1].revenue)
      .slice(0, 3)
      .map(([id, summary]) => ({ ...productById(id), ...summary }));
    const productRanking = soldByProduct.size ? "by sales revenue" : "by stock value";
    if (!soldByProduct.size) {
      topProducts = state.products
        .map((product) => ({ ...product, revenue: product.stock * product.costPrice, quantity: product.stock }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 3);
    }
    const maxRevenue = Math.max(...topProducts.map((product) => product.revenue), 1);
    const metrics = [
      { icon: "cart", title: "Today's Sales", value: money(todayTotals.revenue), note: changes(todayTotals.revenue, yesterdayTotals.revenue), color: "blue" },
      { icon: "profit", title: "Today's Profit", value: money(todayTotals.profit), note: changes(todayTotals.profit, yesterdayTotals.profit), color: "green" },
      { icon: "stock", title: "Stock Value", value: money(stockValue), note: `${state.products.length} products in stock`, color: "purple" },
      { icon: "profit", title: "Expected Profit", value: money(expectedProfit), note: "From current stock", color: "orange" }
    ];
    return `<div class="dashboard-view"><section class="dashboard-banner"><div class="dashboard-banner-products" aria-hidden="true"><img src="assets/beverage-1.jpg" alt="Beverages"><img src="assets/beverage-2.jpg" alt="Beverages"><img src="assets/beverage-3.jpg" alt="Beverages"></div><div class="dashboard-banner-copy"><strong>Ability Business Center</strong><span>Smart Management for a Profitable Business</span></div><div class="dashboard-banner-growth" aria-hidden="true">${iconSvg("profit")}</div></section>
      <section class="dashboard-metrics" aria-label="Business summary">${metrics.map((metric) => `<article class="dashboard-metric ${metric.color}"><div class="dashboard-metric-top"><span>${iconSvg(metric.icon)}</span><strong>${escapeHtml(metric.title)}</strong></div><b>${escapeHtml(metric.value)}</b><small>${escapeHtml(metric.note)}</small></article>`).join("")}</section>
      <div class="dashboard-panels"><section class="dashboard-panel"><h2>${iconSvg("chart")} &nbsp;Sales Trend <span>(Last 7 Days)</span></h2><div class="dashboard-chart">${chartSvg(state.sales)}</div></section><section class="dashboard-panel"><h2>${iconSvg("stock")} &nbsp;Top Products <small class="dashboard-subtitle">${productRanking}</small><button class="dashboard-view-all" data-go="products">View All →</button></h2>${topProducts.length ? `<div class="dashboard-product-list">${topProducts.map((product) => `<div class="dashboard-product"><span class="dashboard-product-icon">${photoImage(product, "dashboard-product-photo")}</span><div class="dashboard-product-info"><strong>${escapeHtml(product.name)}</strong><div class="dashboard-product-track"><span style="width:${Math.max(4, product.revenue / maxRevenue * 100)}%"></span></div></div><b>${money(product.revenue)}</b></div>`).join("")}</div>` : `<div class="dashboard-empty">${iconSvg("cart")}<strong>No products yet</strong><small>Add products to see them here.</small><button class="btn primary small-btn" data-go="products">Add a Product</button></div>`}</section></div></div>`;
  }
  function categoryOptions(selected = "") {
    return CATEGORIES.map((category) => `<option ${category === selected ? "selected" : ""} value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("");
  }
  function renderProducts() {
    const query = (document.getElementById("productSearch")?.value || "").trim().toLowerCase();
    const category = document.getElementById("categoryFilter")?.value || "";
    const subcategory = document.getElementById("subcategoryFilter")?.value || "";
    const filtered = state.products.filter((p) => (!query || `${p.name} ${p.category} ${p.subcategory}`.toLowerCase().includes(query)) && (!category || p.category === category) && (!subcategory || p.subcategory === subcategory));
    const pageSize = 8, maxPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    productPage = Math.min(productPage, maxPages);
    const shown = filtered.slice((productPage - 1) * pageSize, productPage * pageSize);
    const actions = `<div class="heading-actions"><button class="btn muted-btn" data-action="preview-products-download">⬇ Download Products</button><button class="btn primary" data-action="add-product">＋ Add Product</button></div>`;
    return `${pageHeading("Product Management", "Add and maintain your product catalogue", actions)}
      <section class="panel"><div class="toolbar"><input id="productSearch" class="control field-search" type="search" placeholder="⌕  Search products..." value="${escapeHtml(query)}"><select id="categoryFilter" class="control"><option value="">All Categories</option>${categoryOptions(category)}</select><select id="subcategoryFilter" class="control"><option value="">All Subcategories</option>${[...new Set(state.products.map((p) => p.subcategory).filter(Boolean))].sort().map((s) => `<option ${s === subcategory ? "selected" : ""} value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("")}</select></div>
      <div class="table-wrap"><table><thead><tr><th>Product</th><th>Category</th><th>Purchase Unit</th><th>Selling Unit</th><th>Price (${escapeHtml(state.settings.currency)})</th><th>Stock</th><th>Actions</th></tr></thead><tbody>${shown.length ? shown.map((p) => `<tr class="${Number(p.stock) <= 0 ? "out-of-stock-row" : ""}"><td><div class="product-cell"><span class="product-emoji">${photoImage(p, "table-product-photo")}</span>${escapeHtml(p.name)}</div></td><td><span class="badge">${escapeHtml(p.category)}</span></td><td>${escapeHtml(p.purchaseUnit)}</td><td>${escapeHtml(p.sellingUnit)}</td><td>${money(p.sellingPrice)}</td><td><span class="badge ${Number(p.stock) <= 0 ? "out-of-stock-badge" : `stock-badge ${p.stock < 10 ? "low" : ""}`}">${Number(p.stock) <= 0 ? "Out of stock" : p.stock}</span></td><td><div class="row-actions"><button class="btn primary small-btn" data-action="edit-product" data-id="${escapeHtml(p.id)}" aria-label="Edit ${escapeHtml(p.name)}">✎</button><button class="btn danger small-btn" data-action="delete-product" data-id="${escapeHtml(p.id)}" aria-label="Delete ${escapeHtml(p.name)}">×</button></div></td></tr>`).join("") : `<tr><td colspan="7" class="empty">No products match your search. Add a product or adjust the filters.</td></tr>`}</tbody></table></div>
      <div class="pagination"><span>Showing ${filtered.length ? (productPage - 1) * pageSize + 1 : 0}–${Math.min(productPage * pageSize, filtered.length)} of ${filtered.length} products</span><div><button data-page-index="1" aria-label="First page">«</button><button data-page-index="${Math.max(1, productPage - 1)}" aria-label="Previous page">‹</button>${Array.from({ length: maxPages }, (_, i) => `<button class="${i + 1 === productPage ? "current" : ""}" data-page-index="${i + 1}">${i + 1}</button>`).join("")}<button data-page-index="${Math.min(maxPages, productPage + 1)}" aria-label="Next page">›</button><button data-page-index="${maxPages}" aria-label="Last page">»</button></div></div></section>`;
  }
  function productForm(product = {}) {
    const edit = Boolean(product.id);
    return `<div class="modal-backdrop" data-action="dismiss-modal"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="productModalTitle"><div class="modal-header"><h2 id="productModalTitle">${edit ? "Edit Product" : "Add Product"}</h2><button class="icon-button" data-action="close-modal" aria-label="Close">×</button></div><form id="productForm" class="modal-body"><input type="hidden" name="id" value="${escapeHtml(product.id || "")}"><div class="form-grid">
      <div class="field full"><label for="productImage">Product image</label><input id="productImage" name="image" type="file" accept="image/jpeg,image/png,image/webp"><small class="field-help">Choose a JPG, PNG, or WebP image. It will be resized for storage.</small><div class="product-image-preview">${product.image ? `<img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name || "Product")} preview">` : `<img src="${productPhoto(product)}" alt="Default product image">`}</div></div>
      <div class="field full"><label for="productName">Product name</label><input id="productName" name="name" required maxlength="80" value="${escapeHtml(product.name || "")}" placeholder="e.g. 3X Energy Drink"></div>
      <div class="field"><label for="productCategory">Category</label><select id="productCategory" name="category" required>${categoryOptions(product.category || CATEGORIES[0])}</select></div>
      <div class="field"><label for="productSubcategory">Subcategory</label><input id="productSubcategory" name="subcategory" maxlength="60" value="${escapeHtml(product.subcategory || "")}" placeholder="e.g. Energy Drinks"></div>
      <div class="field"><label for="purchaseUnit">Purchase unit</label><input id="purchaseUnit" name="purchaseUnit" required maxlength="30" value="${escapeHtml(product.purchaseUnit || "Piece")}"></div>
      <div class="field"><label for="unitsPerPurchase">Units per purchase unit</label><input id="unitsPerPurchase" name="unitsPerPurchase" required type="number" min="1" step="1" value="${Number(product.unitsPerPurchase || 1)}"><small class="field-help">For example, 12 bottles in one crate.</small></div>
      <div class="field"><label for="sellingUnit">Selling unit</label><input id="sellingUnit" name="sellingUnit" required maxlength="30" value="${escapeHtml(product.sellingUnit || "Piece")}"></div>
      <div class="field"><label for="costPrice">Cost per selling unit (${escapeHtml(state.settings.currency)})</label><input id="costPrice" name="costPrice" required type="number" min="0" step="0.01" value="${Number(product.costPrice || 0)}"></div>
      <div class="field"><label for="sellingPrice">Selling price (${escapeHtml(state.settings.currency)})</label><input id="sellingPrice" name="sellingPrice" required type="number" min="0" step="0.01" value="${Number(product.sellingPrice || 0)}"></div>
      ${edit ? `<div class="field"><label for="productStock">Current stock (${escapeHtml(product.sellingUnit || "units")})</label><input id="productStock" name="stock" required type="number" min="0" step="1" value="${Number(product.stock || 0)}"></div>` : `<div class="field"><label for="productStock">Opening stock (${escapeHtml(product.sellingUnit || "units")})</label><input id="productStock" name="stock" required type="number" min="0" step="1" value="0"></div>`}
      </div><div class="modal-actions"><button type="button" class="btn muted-btn" data-action="close-modal">Cancel</button><button type="submit" class="btn primary">${edit ? "Save Changes" : "Add Product"}</button></div></form></section></div>`;
  }
  function renderPurchases() {
    const products = [...state.products].sort((a, b) => a.name.localeCompare(b.name));
    return `${pageHeading("Record Purchase", "Create a product or receive stock from a supplier")}
      <div class="form-layout"><section class="panel"><h2 class="panel-title">${iconSvg("purchase")} Purchase details</h2><form id="purchaseForm"><div class="form-grid">
        <div class="field full"><label for="purchaseProductMode">Product</label><select id="purchaseProductMode" name="productMode"><option value="existing">Existing product</option><option value="new">New product</option></select></div>
        <div class="field full" id="existingPurchaseProduct"><label for="purchaseProduct">Select product</label><select id="purchaseProduct" name="productId">${products.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`).join("")}</select></div>
        <div id="newPurchaseProduct" class="form-grid full" style="display:none">
          <div class="field full"><label for="newPurchaseName">Product name</label><input id="newPurchaseName" name="newName" maxlength="120"></div>
          <div class="field"><label for="newPurchaseCategory">Category</label><input id="newPurchaseCategory" name="newCategory" value="Other" maxlength="80"></div>
          <div class="field"><label for="newPurchaseUnit">Purchase unit</label><input id="newPurchaseUnit" name="newPurchaseUnit" value="Crate" maxlength="60"></div>
          <div class="field"><label for="newUnitsPerPurchase">Selling units per purchase unit</label><input id="newUnitsPerPurchase" name="newUnitsPerPurchase" type="number" min="1" step="1" value="12"></div>
          <div class="field"><label for="newSellingUnit">Selling unit</label><input id="newSellingUnit" name="newSellingUnit" value="Can" maxlength="60"></div>
          <div class="field"><label for="newSellingPrice">Selling price</label><input id="newSellingPrice" name="newSellingPrice" type="number" min="0" step="0.01" value="0"></div>
        </div>
        <div class="field"><label for="purchaseQuantity">Purchase quantity</label><input id="purchaseQuantity" name="quantity" type="number" min="1" step="1" value="1" required></div>
        <div class="field"><label>Purchase unit</label><input id="purchaseUnitDisplay" disabled></div>
        <div class="field"><label for="purchaseCost">Cost per purchase unit (${escapeHtml(state.settings.currency)})</label><input id="purchaseCost" name="cost" type="number" min="0.01" step="0.01" required></div>
        <div class="field"><label for="purchaseSupplier">Supplier (optional)</label><input id="purchaseSupplier" name="supplier" maxlength="80" placeholder="Supplier name"></div>
        <div class="field full"><label for="purchaseDate">Purchase date</label><input id="purchaseDate" name="date" type="date" value="${todayISO()}" required></div>
        <div class="field full"><button class="btn success" type="submit">✓ Save Purchase</button></div>
      </div></form></section>
      <aside class="summary-card"><h2 class="panel-title">Purchase summary</h2><div id="purchaseSummary"></div><div class="notice" style="margin-top:13px">Received stock is converted into selling units using each product's units-per-purchase setting. The product's unit cost is updated using a weighted average.</div></aside></div>
      <section class="panel" style="margin-top:16px"><h2 class="panel-title">Recent Purchases</h2>${renderTransactionTable("purchase")}</section>`;
  }
  function stockingCalculation(data) {
    const unitsPerPack = Number(data.unitsPerPack);
    const packsPurchased = Number(data.packsPurchased);
    const costPerPack = Number(data.costPerPack);
    const sellingPrice = Number(data.sellingPrice);
    if (!String(data.productName || "").trim()) throw new Error("Enter a product name.");
    if (!String(data.packType || "").trim()) throw new Error("Enter a pack type.");
    if (!Number.isInteger(unitsPerPack) || unitsPerPack < 1) throw new Error("Units per pack must be a whole number greater than zero.");
    if (!Number.isInteger(packsPurchased) || packsPurchased < 1) throw new Error("Packs purchased must be a whole number greater than zero.");
    if (!Number.isFinite(costPerPack) || costPerPack < 0) throw new Error("Cost per pack must be zero or more.");
    if (!Number.isFinite(sellingPrice) || sellingPrice < 0) throw new Error("Unit selling price must be zero or more.");
    const totalUnits = unitsPerPack * packsPurchased;
    const totalCost = costPerPack * packsPurchased;
    const expectedRevenue = sellingPrice * totalUnits;
    return { totalUnits, totalCost, expectedRevenue, expectedProfit: expectedRevenue - totalCost };
  }
  function renderCalculator() {
    const defaults = { productName: "Alvaro Drinks", packType: "Crate", unitsPerPack: 12, packsPurchased: 10, costPerPack: 110, sellingPrice: 12 };
    const result = stockingCalculation(defaults);
    return `${pageHeading("Stocking & Profit Calculator", "Estimate stock cost, sales revenue, and expected profit before purchasing")}
      <div class="calculator-layout"><section class="panel calculator-entry"><h2 class="panel-title">Stock Entry</h2><form id="calculatorForm">
        <div class="field"><label for="calcProductName">Product name</label><input id="calcProductName" name="productName" maxlength="80" required value="${defaults.productName}" placeholder="e.g. Alvaro Drinks"></div>
        <div class="field"><label for="calcPackType">Pack type</label><input id="calcPackType" name="packType" maxlength="30" required value="${defaults.packType}" placeholder="e.g. Crate"></div>
        <div class="field"><label for="calcUnitsPerPack">Units per pack</label><input id="calcUnitsPerPack" name="unitsPerPack" type="number" min="1" step="1" required value="${defaults.unitsPerPack}"></div>
        <div class="field"><label for="calcPacksPurchased">Packs purchased</label><input id="calcPacksPurchased" name="packsPurchased" type="number" min="1" step="1" required value="${defaults.packsPurchased}"></div>
        <div class="field"><label for="calcCostPerPack">Cost per pack (${escapeHtml(state.settings.currency)})</label><input id="calcCostPerPack" name="costPerPack" type="number" min="0" step="0.01" required value="${defaults.costPerPack}"></div>
        <div class="field"><label for="calcSellingPrice">Unit selling price (${escapeHtml(state.settings.currency)})</label><input id="calcSellingPrice" name="sellingPrice" type="number" min="0" step="0.01" required value="${defaults.sellingPrice}"></div>
        <div class="calculator-actions"><button class="btn primary" type="submit">Calculate Profit</button><button class="btn muted-btn" type="reset">Reset</button></div>
      </form><div class="notice">This is an estimate only. It does not change your inventory or create a purchase record; use <strong>Purchases</strong> to receive stock into your catalogue.</div></section>
      <div class="calculator-results"><section class="calculator-summary"><h2>Summary</h2><div class="calculator-result-rows" id="calculatorSummary">${calculatorSummary(defaults, result)}</div></section><section class="panel"><h2 class="panel-title">Cost and revenue comparison</h2><div id="calculatorChart">${calculatorChart(result)}</div></section></div></div>`;
  }
  function calculatorSummary(data, result) {
    return `<div class="calculator-result-row"><span>Total Cost</span><strong>${money(result.totalCost)}</strong></div><div class="calculator-result-row"><span>Total Units</span><strong>${result.totalUnits.toLocaleString()}</strong></div><div class="calculator-result-row"><span>Expected Revenue</span><strong>${money(result.expectedRevenue)}</strong></div><div class="calculator-result-row profit ${result.expectedProfit < 0 ? "loss" : ""}"><span>Expected Profit</span><strong>${money(result.expectedProfit)}</strong></div><small>${escapeHtml(data.productName)} · ${Number(data.packsPurchased).toLocaleString()} ${escapeHtml(data.packType)} × ${Number(data.unitsPerPack).toLocaleString()} units</small>`;
  }
  function calculatorChart(result) {
    const max = Math.max(result.totalCost, result.expectedRevenue, Math.abs(result.expectedProfit), 1);
    const items = [["Total cost", result.totalCost, "#0870e8"], ["Expected revenue", result.expectedRevenue, "#0a9c62"], [result.expectedProfit < 0 ? "Expected loss" : "Expected profit", Math.abs(result.expectedProfit), result.expectedProfit < 0 ? "#d43d45" : "#f2a000"]];
    return `<div class="category-bars calculator-bars">${items.map(([label, amount, color], index) => `<div class="calculator-bar"><div class="calculator-bar-label"><span>${label}</span><strong>${index === 2 ? money(result.expectedProfit) : money(amount)}</strong></div><div class="bar-track"><div class="bar-fill" style="--bar-color:${color};width:${Math.max(amount > 0 ? 2 : 0, amount / max * 100)}%"></div></div></div>`).join("")}</div><div class="calculator-chart-note">${result.expectedProfit < 0 ? "This estimate is a loss at the entered selling price." : `Estimated margin: ${result.expectedRevenue ? (result.expectedProfit / result.expectedRevenue * 100).toFixed(1) : "0.0"}% of revenue.`}</div>`;
  }
  function renderTransactionTable(type, records = null) {
    const entries = records || (type === "purchase" ? [...state.purchases].reverse().slice(0, 10) : [...state.sales].reverse().slice(0, 10));
    if (!entries.length) return `<div class="empty">No ${type} records yet.</div>`;
    if (type === "purchase") return `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Product</th><th>Quantity</th><th>Units received</th><th>Total cost</th><th>Supplier</th></tr></thead><tbody>${entries.map((r) => `<tr><td>${formatDate(r.date)}</td><td>${escapeHtml(r.productName)}</td><td>${r.quantity} ${escapeHtml(r.purchaseUnit)}</td><td>${r.unitsReceived} ${escapeHtml(r.sellingUnit)}</td><td>${money(r.total)}</td><td>${escapeHtml(r.supplier || "—")}</td></tr>`).join("")}</tbody></table></div>`;
    return `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Product</th><th>Quantity</th><th>Unit price</th><th>Sales</th><th>Profit</th></tr></thead><tbody>${entries.map((r) => `<tr><td>${formatDate(r.date)}</td><td>${escapeHtml(r.productName)}</td><td>${r.quantity} ${escapeHtml(r.sellingUnit)}</td><td>${money(r.unitPrice)}</td><td>${money(r.total)}</td><td>${money(r.profit)}</td></tr>`).join("")}</tbody></table></div>`;
  }
  function updatePurchasePreview() {
    const form = document.getElementById("purchaseForm");
    if (!form) return;
    const mode = form.elements.productMode?.value || "existing";
    let p;
    if (mode === "existing") {
      p = productById(form.elements.productId?.value);
      if (!p) return;
    } else {
      p = {
        name: form.elements.newName?.value || "New product",
        purchaseUnit: form.elements.newPurchaseUnit?.value || "Pack",
        unitsPerPurchase: Number(form.elements.newUnitsPerPurchase?.value) || 1,
        sellingUnit: form.elements.newSellingUnit?.value || "Unit"
      };
    }
    const quantity = Math.max(1, Number(form.elements.quantity.value) || 1);
    const cost = Number(form.elements.cost.value) || 0;
    document.getElementById("purchaseUnitDisplay").value = p.purchaseUnit;
    const total = quantity * (Number(form.elements.cost.value) || cost);
    document.getElementById("purchaseSummary").innerHTML = `<div class="summary-row"><span>Product</span><strong>${escapeHtml(p.name)}</strong></div><div class="summary-row"><span>Units received</span><strong>${quantity * p.unitsPerPurchase} ${escapeHtml(p.sellingUnit)}</strong></div><div class="summary-row"><span>Cost per ${escapeHtml(p.purchaseUnit)}</span><strong>${money(Number(form.elements.cost.value))}</strong></div><div class="summary-row total"><span>Total purchase</span><strong>${money(total)}</strong></div>`;
  }
  function renderStockStatus() {
    const rows = [...state.products].sort((a, b) => a.name.localeCompare(b.name)).map((product) => {
      const unitsPerPackage = Number(product.unitsPerPurchase) || 1;
      const wholePackages = Math.floor(Number(product.stock) / unitsPerPackage);
      const remainderUnits = Number(product.stock) % unitsPerPackage;
      const status = Number(product.stock) <= 0 ? "Out of stock" : (Number(product.stock) <= unitsPerPackage ? "Low stock" : "In stock");
      const statusClass = Number(product.stock) <= 0 ? "danger" : (Number(product.stock) <= unitsPerPackage ? "warning" : "success");
      const packageText = wholePackages ? `${wholePackages} ${escapeHtml(product.purchaseUnit)}${wholePackages === 1 ? "" : "s"}` : "0 " + escapeHtml(product.purchaseUnit) + "s";
      return `<tr class="${Number(product.stock) <= 0 ? "out-of-stock-row" : ""}"><td>${escapeHtml(product.name)}</td><td><strong>${Number(product.stock).toLocaleString()} ${escapeHtml(product.sellingUnit)}${Number(product.stock) === 1 ? "" : "s"}</strong></td><td>${packageText}${remainderUnits ? ` + ${remainderUnits} ${escapeHtml(product.sellingUnit)}${remainderUnits === 1 ? "" : "s"}` : ""}</td><td>${unitsPerPackage} ${escapeHtml(product.sellingUnit)} per ${escapeHtml(product.purchaseUnit)}</td><td><span class="badge ${Number(product.stock) <= 0 ? "out-of-stock-badge" : statusClass}">${status}</span></td></tr>`;
    }).join("");
    return `${pageHeading("Stock Status", "Stock by selling unit and purchase packaging", `<button class="btn muted-btn" data-action="preview-products-download">⬇ Download Products</button>`)}<section class="panel"><div class="table-wrap"><table><thead><tr><th>Product</th><th>Available units</th><th>Packaging</th><th>Package size</th><th>Status</th></tr></thead><tbody>${rows || `<tr><td colspan="5" class="empty">No products available.</td></tr>`}</tbody></table></div></section>`;
  }
  function renderSales() {
    const products = [...state.products].sort((a, b) => a.name.localeCompare(b.name));
    return `${pageHeading("Record Sale", "Sell products and keep stock and profit up to date")}
      <div class="form-layout"><section class="panel"><h2 class="panel-title">${iconSvg("cart")} Sale details</h2>${products.length ? `<form id="saleForm"><div class="form-grid">
        <div class="field full"><label for="saleProduct">Select product</label><select id="saleProduct" name="productId" required>${products.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} · ${p.stock} ${escapeHtml(p.sellingUnit)} in stock</option>`).join("")}</select></div>
        <div class="field full"><label for="saleQuantity">Quantity sold</label><div class="stepper"><button type="button" data-action="sale-minus" aria-label="Decrease quantity">−</button><input id="saleQuantity" name="quantity" type="number" min="1" step="1" value="1" required><button type="button" data-action="sale-plus" aria-label="Increase quantity">＋</button><span id="saleStock" class="field-help"></span></div></div>
        <div class="field"><label for="salePrice">Selling price per unit (${escapeHtml(state.settings.currency)})</label><input id="salePrice" name="price" type="number" min="0.01" step="0.01" required></div>
        <div class="field"><label for="saleDate">Sale date</label><input id="saleDate" name="date" type="date" value="${todayISO()}" required></div>
        <div class="field full"><button class="btn primary" type="submit">${iconSvg("cart")} Record Sale</button></div>
      </div></form>` : `<div class="empty">Add products before recording a sale.</div>`}</section>
      <aside class="summary-card"><h2 class="panel-title">Sale summary</h2><div id="saleSummary"></div><div class="notice" style="margin-top:13px">A sale can only be recorded when enough stock is available. Stock, sales, and profit update together.</div></aside></div>
      <section class="panel" style="margin-top:16px"><h2 class="panel-title">Recent Sales</h2>${renderTransactionTable("sale")}</section>`;
  }
  function updateSalePreview() {
    const form = document.getElementById("saleForm");
    if (!form) return;
    const p = productById(form.elements.productId.value);
    if (!p) return;
    if (!form.elements.price.dataset.touched) form.elements.price.value = Number(p.sellingPrice).toFixed(2);
    const quantity = Math.max(1, Number(form.elements.quantity.value) || 1);
    const unitPrice = Number(form.elements.price.value) || 0;
    const total = quantity * unitPrice;
    const profit = quantity * (unitPrice - p.costPrice);
    document.getElementById("saleStock").textContent = `${p.stock} ${p.sellingUnit} available`;
    document.getElementById("saleSummary").innerHTML = `<div class="summary-row"><span>Product</span><strong>${escapeHtml(p.name)}</strong></div><div class="summary-row"><span>Price per ${escapeHtml(p.sellingUnit)}</span><strong>${money(unitPrice)}</strong></div><div class="summary-row"><span>Cost per ${escapeHtml(p.sellingUnit)}</span><strong>${money(p.costPrice)}</strong></div><div class="summary-row"><span>Quantity</span><strong>${quantity}</strong></div><div class="summary-row total"><span>Total sales</span><strong>${money(total)}</strong></div><div class="summary-row"><span>Estimated profit</span><strong style="color:${profit < 0 ? "#c32d37" : "#09813e"}">${money(profit)}</strong></div>`;
  }
  function renderReports() {
    const period = document.getElementById("reportPeriod")?.value || "month";
    const sales = salesInRange(period), summary = totals(sales);
    const stockValue = state.products.reduce((sum, p) => sum + p.stock * p.costPrice, 0);
    const expectedProfit = state.products.reduce((sum, p) => sum + p.stock * (p.sellingPrice - p.costPrice), 0);
    const grouped = new Map();
    sales.forEach((sale) => {
      const entry = grouped.get(sale.productId) || { name: sale.productName, quantity: 0, sales: 0, cost: 0, profit: 0 };
      entry.quantity += sale.quantity; entry.sales += sale.total; entry.cost += sale.cost; entry.profit += sale.profit; grouped.set(sale.productId, entry);
    });
    const rows = [...grouped.values()].sort((a, b) => b.sales - a.sales);
    const categories = new Map();
    sales.forEach((sale) => { const name = sale.category || "Other"; categories.set(name, (categories.get(name) || 0) + sale.total); });
    const categoryRows = [...categories.entries()].sort((a, b) => b[1] - a[1]);
    const colors = ["#0867e8", "#18a457", "#f2a000", "#772ec8", "#0b9da7"];
    return `${pageHeading("Profit Report", "Understand sales, profit, and the value of your inventory", `<select id="reportPeriod" class="control report-period"><option value="month" ${period === "month" ? "selected" : ""}>This Month</option><option value="last" ${period === "last" ? "selected" : ""}>Last Month</option><option value="year" ${period === "year" ? "selected" : ""}>This Year</option><option value="all" ${period === "all" ? "selected" : ""}>All Time</option></select>`)}
      <div class="stats-grid">${stat("Total Sales", money(summary.revenue), `${summary.quantity} units sold`, "--stat-bg:#e9faef;--stat-border:#c3edce")}${stat("Total Profit", money(summary.profit), "Sales less product cost", "--stat-bg:#e9faef;--stat-border:#c3edce")}${stat("Stock Value", money(stockValue), `${state.products.length} products`, "--stat-bg:#f3edff;--stat-border:#decfff")}${stat("Expected Profit", money(expectedProfit), "From current stock", "--stat-bg:#e9f2ff;--stat-border:#c8dcfb")}</div>
      <div class="two-col"><section class="panel"><h2 class="panel-title">Product Profitability</h2>${rows.length ? `<div class="table-wrap"><table><thead><tr><th>Product</th><th>Sold Qty</th><th>Sales (${escapeHtml(state.settings.currency)})</th><th>Cost (${escapeHtml(state.settings.currency)})</th><th>Profit (${escapeHtml(state.settings.currency)})</th><th>Status</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${escapeHtml(r.name)}</td><td>${r.quantity}</td><td>${money(r.sales)}</td><td>${money(r.cost)}</td><td>${money(r.profit)}</td><td><span class="badge ${r.profit >= 0 ? "stock-badge" : "low"}">${r.profit >= 0 ? "Good" : "Loss"}</span></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">No sales recorded in this period yet. Record a sale to see product profitability.</div>`}</section>
      <section class="panel"><h2 class="panel-title">Sales by Category</h2>${categoryRows.length ? `<div class="category-bars">${categoryRows.map(([name, value], i) => `<div class="bar-row"><span>${escapeHtml(name)}</span><div class="bar-track"><div class="bar-fill" style="--bar-color:${colors[i % colors.length]};width:${Math.max(3, value / summary.revenue * 100)}%"></div></div><strong>${Math.round(value / summary.revenue * 100)}%</strong></div>`).join("")}</div>` : `<div class="empty">Category sales will appear here after you record sales.</div>`}</section></div>
      <div class="alert-strip">✓ Your business report is based on your saved purchase and sales records.</div>`;
  }
  function renderSettings() {
    return `${pageHeading("System Settings", "Manage your local business preferences and data")}
      <div class="settings-grid"><section class="panel"><h2 class="panel-title">Business preferences</h2><form id="settingsForm" class="form-grid"><div class="field full"><label for="businessName">Business name</label><input id="businessName" name="businessName" maxlength="80" value="${escapeHtml(state.settings.businessName)}" required></div><div class="field full"><label for="currency">Currency label</label><input id="currency" name="currency" maxlength="8" value="${escapeHtml(state.settings.currency)}" required><small class="field-help">This label is used for prices and reports, e.g. Le, $, or NLe.</small></div><div class="field full"><button class="btn primary" type="submit">Save Preferences</button></div></form></section>
      <section class="panel"><h2 class="panel-title">Backup and restore</h2><p class="field-help" style="font-size:13px;line-height:1.55">Business records are stored in the shared PostgreSQL database. Export a JSON copy regularly; restore is handled through the approved server backup procedure.</p><div class="setting-actions"><button class="btn success" data-action="export-data">⬇ Export Backup</button></div></section>
      <section class="panel"><h2 class="panel-title">Data overview</h2><div class="summary-row"><span>Products</span><strong>${state.products.length}</strong></div><div class="summary-row"><span>Purchase records</span><strong>${state.purchases.length}</strong></div><div class="summary-row"><span>Sales records</span><strong>${state.sales.length}</strong></div><div class="notice" style="margin-top:12px">Authorized users share the same database across connected devices.</div></section>
      <section class="panel"><h2 class="panel-title">Reset application data</h2><p class="field-help" style="font-size:13px;line-height:1.55">This destructive action is disabled in production. Export a backup first if your administrator has enabled reset for a controlled environment.</p><button class="btn danger" data-action="reset-data">Reset All Data</button></section></div>`;
  }
  function bindMobileEvents() {
    app.querySelectorAll("[data-mobile-action]").forEach((button) => button.addEventListener("click", handleMobileAction));
    app.querySelectorAll("[data-mobile-nav]").forEach((button) => button.addEventListener("click", () => {
      const destination = button.dataset.mobileNav;
      if (destination === "dashboard") mobilePage = "dashboard";
      if (destination === "sales") { mobileProductMode = "sale"; mobileProductSearch = ""; mobilePage = "products"; }
      if (destination === "stock") { mobileProductMode = "stock"; mobileProductSearch = ""; mobilePage = "products"; }
      if (destination === "sync") mobilePage = "sync";
      if (destination === "profile") mobilePage = "profile";
      render();
    }));
    document.getElementById("mobileLoginForm")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const pin = String(new FormData(event.currentTarget).get("pin") || "");
      const submit = event.currentTarget.querySelector('button[type="submit"]');
      submit.disabled = true;
      try {
        const formData = new FormData(event.currentTarget);
        const username = String(formData.get("username") || "").trim();
        const password = String(formData.get("password") || "");
        if (!setupRequired && !(username && password) && !pin) throw new Error("Enter your username and password, or your PIN.");
        const data = setupRequired
          ? await setupFirstAdmin(String(formData.get("name") || "").trim(), pin, String(formData.get("setupToken") || ""))
          : (username && password ? await loginWithPassword(username, password) : await loginWithPin(pin));
        mobilePage = "dashboard";
        await refreshDatabase();
        render();
        notify(`Signed in as ${data.user.name}.`);
      } catch (error) {
        notify(error.message || "Unable to connect to authentication service.", true);
        submit.disabled = false;
      }
    });
    document.getElementById("mobileProductSearch")?.addEventListener("input", (event) => {
      mobileProductSearch = event.target.value;
      const filtered = state.products.filter((product) => `${product.name} ${product.category}`.toLowerCase().includes(mobileProductSearch.toLowerCase()));
      document.getElementById("mobileProductList").innerHTML = mobileProductRows(filtered);
      document.querySelectorAll('#mobileProductList [data-mobile-action="select-product"]').forEach((button) => button.addEventListener("click", handleMobileAction));
    });
    document.getElementById("mobilePurchaseMode")?.addEventListener("change", (event) => {
      mobilePurchaseMode = event.target.value;
      document.getElementById("mobileExistingPurchase").hidden = mobilePurchaseMode !== "existing";
      document.getElementById("mobileNewPurchase").hidden = mobilePurchaseMode !== "new";
    });
    document.getElementById("mobilePurchaseForm")?.addEventListener("submit", saveMobilePurchase);
    document.getElementById("mobileImportFile")?.addEventListener("change", importData);
    document.getElementById("profileForm")?.addEventListener("submit", saveProfile);
    document.getElementById("profilePhoto")?.addEventListener("change", (event) => {
      const file = event.target.files?.[0];
      if (file) document.getElementById("profilePhotoPreview").innerHTML = `<img src="${URL.createObjectURL(file)}" alt="Selected profile photo preview">`;
    });
    document.getElementById("uploadProfilePhoto")?.addEventListener("click", uploadProfilePhoto);
  }
  function handleMobileAction(event) {
    const action = event.currentTarget.dataset.mobileAction;
    if (action === "mobile-home") { mobilePage = "dashboard"; render(); }
    if (action === "new-sale") { mobileProductMode = "sale"; mobileProductSearch = ""; mobilePage = "products"; render(); }
    if (action === "view-stock") { mobileProductMode = "stock"; mobileProductSearch = ""; mobilePage = "products"; render(); }
    if (action === "purchase") { mobilePurchaseMode = "existing"; mobilePage = "purchase"; render(); }
    if (action === "recent") { mobilePage = "recent"; render(); }
    if (action === "sync") { mobilePage = "sync"; render(); }
    if (action === "open-alerts") { mobilePage = "alerts"; render(); }
    if (action === "focus-search") document.getElementById("mobileProductSearch")?.focus();
    if (action === "back") {
      if (mobilePage === "recordSale" || mobilePage === "stockDetail") mobilePage = "products";
      else mobilePage = "dashboard";
      render();
    }
    if (action === "select-product") {
      mobileSelectedProductId = event.currentTarget.dataset.id;
      mobileQuantity = 1;
      mobilePage = mobileProductMode === "sale" ? "recordSale" : "stockDetail";
      render();
    }
    if (action === "decrease-quantity" || action === "increase-quantity") {
      const product = productById(mobileSelectedProductId);
      if (product) {
        mobileQuantity = Math.min(product.stock, Math.max(1, mobileQuantity + (action === "increase-quantity" ? 1 : -1)));
        render();
      }
    }
    if (action === "confirm-sale") saveMobileSale();
    if (action === "export-backup") exportData();
    if (action === "import-backup") document.getElementById("mobileImportFile").click();
  }
  async function saveMobilePurchase(event) {
    event.preventDefault();
    if (transactionInFlight) return notify("A transaction is already being recorded.", true);
    const form = event.currentTarget;
    const data = new FormData(form);
    const mode = String(data.get("productMode") || "existing");
    const quantity = Number(data.get("quantity"));
    const cost = Number(data.get("cost"));
    if (!Number.isInteger(quantity) || quantity <= 0 || !Number.isFinite(cost) || cost <= 0) return notify("Enter a valid quantity and purchase cost.", true);
    if (mode === "existing" && !data.get("productId")) return notify("Select a product.", true);
    if (mode === "new" && !String(data.get("newName") || "").trim()) return notify("Enter the new product name.", true);
    if (!mobilePurchaseIdempotencyKey) mobilePurchaseIdempotencyKey = uid("purchase");
    const payload = {
      quantity,
      unitCost: cost,
      supplier: String(data.get("supplier") || "").trim(),
      date: data.get("date"),
      idempotencyKey: mobilePurchaseIdempotencyKey
    };
    if (mode === "existing") payload.productId = String(data.get("productId"));
    else payload.newProduct = {
      name: String(data.get("newName")).trim(),
      category: String(data.get("newCategory") || "Other").trim(),
      purchaseUnit: String(data.get("newPurchaseUnit") || "").trim(),
      unitsPerPurchase: Number(data.get("newUnitsPerPurchase")),
      sellingUnit: String(data.get("newSellingUnit") || "").trim(),
      sellingPrice: Number(data.get("newSellingPrice")) || 0
    };
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    transactionInFlight = true;
    try {
      await apiFetch("/api/purchases", { method: "POST", body: JSON.stringify(payload) });
      await refreshDatabase();
      mobilePage = "dashboard";
      render();
      mobilePurchaseIdempotencyKey = "";
      notify("Purchase recorded.");
    } catch (error) {
      notify(error.message, true);
      submit.disabled = false;
    } finally {
      transactionInFlight = false;
      submit.disabled = false;
    }
  }
  async function saveMobileSale() {
    if (transactionInFlight) return notify("A sale is already being recorded.", true);
    const product = productById(mobileSelectedProductId);
    if (!product) return notify("Select a valid product before recording a sale.", true);
    if (!Number.isInteger(mobileQuantity) || mobileQuantity <= 0) return notify("Sale quantity must be a whole number greater than zero.", true);
    if (mobileQuantity > product.stock) return notify(`Not enough stock. Only ${product.stock} ${product.sellingUnit} available.`, true);
    transactionInFlight = true;
    if (!mobileSaleIdempotencyKey) mobileSaleIdempotencyKey = uid("sale");
    transactionInFlight = true;
    try {
      await apiFetch("/api/sales", {
        method: "POST", body: JSON.stringify({
          productId: product.id,
          quantity: mobileQuantity,
          unitPrice: product.sellingPrice,
          date: todayISO(),
          idempotencyKey: mobileSaleIdempotencyKey
        })
      });
      await refreshDatabase();
      const total = mobileQuantity * product.sellingPrice;
      const cost = mobileQuantity * product.costPrice;
      mobileLastSale = {
        id: uid("sale"), productId: product.id, productName: product.name, category: product.category,
        sellingUnit: product.sellingUnit, quantity: mobileQuantity, unitPrice: product.sellingPrice,
        total, cost, profit: total - cost, date: todayISO(), stockBefore: product.stock
      };
      mobilePage = "success";
      render();
      mobileSaleIdempotencyKey = "";
    } catch (error) {
      notify(error.message, true);
    } finally {
      transactionInFlight = false;
    }
  }
  function renderProfile() {
    let user = null;
    try { user = JSON.parse(sessionStorage.getItem("ability_user") || "null"); } catch {}
    const photo = user?.avatarPath ? `<img src="${escapeHtml(API_BASE + user.avatarPath)}" alt="Current profile photo">` : `<span>${escapeHtml((user?.name || "A").charAt(0).toUpperCase())}</span>`;
    return `${pageHeading("My Profile", "Manage your account details, sign-in credentials, and photo")}
      <div class="settings-grid"><section class="panel"><h2 class="panel-title">Profile photo</h2><div class="profile-photo-preview" id="profilePhotoPreview">${photo}</div><label class="field"><span>Choose a JPG, PNG, or WebP image (up to 4 MB)</span><input id="profilePhoto" type="file" accept="image/jpeg,image/png,image/webp"></label><button class="btn primary" id="uploadProfilePhoto" type="button" style="margin-top:14px">Save Photo</button></section>
      <section class="panel"><h2 class="panel-title">Profile and sign-in</h2><form id="profileForm" class="form-grid"><div class="field full"><label for="profileName">Display name</label><input id="profileName" name="name" required maxlength="120" autocomplete="name" value="${escapeHtml(user?.name || "")}"></div><div class="field full"><label for="profileUsername">Username</label><input id="profileUsername" name="username" required minlength="3" maxlength="80" pattern="[A-Za-z0-9._-]+" autocomplete="username" value="${escapeHtml(user?.username || "")}"><small class="field-help">Use 3–80 letters, numbers, dots, underscores, or hyphens.</small></div><div class="field"><label for="profilePassword">New password</label><input id="profilePassword" name="password" type="password" minlength="8" maxlength="128" autocomplete="new-password" placeholder="Leave blank to keep current password"></div><div class="field"><label for="profilePasswordConfirm">Confirm new password</label><input id="profilePasswordConfirm" name="passwordConfirm" type="password" minlength="8" maxlength="128" autocomplete="new-password" placeholder="Repeat new password"></div><div class="field full"><label for="profileCredential">Current password or PIN</label><input id="profileCredential" name="currentCredential" type="password" autocomplete="current-password" placeholder="Required to change username or password"></div><div class="field full"><button class="btn primary" type="submit">Save Profile</button></div></form><p class="field-help" style="margin-top:16px">Your current PIN will continue to work after setting a password.</p></section></div>`;
  }
  function productDownloadPreviewForm() {
    const rows = [...state.products].sort((a, b) => a.name.localeCompare(b.name)).map((p) => `<tr class="${Number(p.stock) <= 0 ? "out" : ""}"><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.category)}</td><td>${Number(p.stock).toLocaleString()} ${escapeHtml(p.sellingUnit)}</td><td>${money(p.sellingPrice)}</td><td>${Number(p.stock) <= 0 ? "OUT OF STOCK" : "IN STOCK"}</td></tr>`).join("");
    return `<div class="modal-backdrop" data-action="dismiss-modal"><section class="modal" style="max-width:980px" role="dialog" aria-modal="true" aria-labelledby="downloadPreviewTitle"><div class="modal-header"><h2 id="downloadPreviewTitle">Confirm Product Download</h2><button class="icon-button" data-action="close-modal" aria-label="Close">×</button></div><div class="modal-body"><p>Review the document below. Choose Download/Print to open the print dialog and save as PDF.</p><div class="product-download-preview"><article class="product-download-page"><h2>${escapeHtml(state.settings.businessName)}</h2><div class="download-meta">Product catalogue · ${new Date().toLocaleDateString()}</div><table><thead><tr><th>Product</th><th>Category</th><th>Stock</th><th>Price</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></article></div><div class="modal-actions"><button type="button" class="btn muted-btn" data-action="close-modal">Cancel</button><button type="button" class="btn success" data-action="download-products">Download / Print</button></div></div></section></div>`;
  }
  function downloadProducts() {
    const rows = [...state.products].sort((a, b) => a.name.localeCompare(b.name)).map((p) => `<tr class="${Number(p.stock) <= 0 ? "out" : ""}"><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.category)}</td><td>${Number(p.stock).toLocaleString()} ${escapeHtml(p.sellingUnit)}</td><td>${money(p.sellingPrice)}</td><td>${Number(p.stock) <= 0 ? "OUT OF STOCK" : "IN STOCK"}</td></tr>`).join("");
    const printWindow = window.open("", "_blank");
    if (!printWindow) return notify("Allow pop-ups to open the download preview.", true);
    printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(state.settings.businessName)} - Products</title><style>body{font-family:Arial,sans-serif;color:#17243a;padding:32px}h1{color:#073b82}table{width:100%;border-collapse:collapse;font-size:12px}th{background:#073b82;color:white}th,td{border:1px solid #d6deea;padding:8px;text-align:left}tr.out{background:#fee2e2;color:#991b1b}@media print{body{padding:12px}}</style></head><body><h1>${escapeHtml(state.settings.businessName)}</h1><p>Product catalogue · ${new Date().toLocaleDateString()}</p><table><thead><tr><th>Product</th><th>Category</th><th>Stock</th><th>Price</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table><script>window.onload=()=>window.print()<\\/script></body></html>`);
    printWindow.document.close();
  }
  function showModal(content) {
    const root = document.getElementById("modalRoot");
    root.innerHTML = content;
    root.querySelectorAll("[data-action]").forEach((button) => button.addEventListener("click", handleAction));
    root.querySelector("#productForm")?.addEventListener("submit", saveProduct);
    root.querySelector("#profileForm")?.addEventListener("submit", saveProfile);
    root.querySelector("#productImage")?.addEventListener("change", (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      const preview = root.querySelector(".product-image-preview");
      const url = URL.createObjectURL(file);
      preview.innerHTML = `<img src="${url}" alt="Selected product image preview">`;
    });
    document.getElementById("productName")?.focus();
  }
  function closeModal() { document.getElementById("modalRoot").innerHTML = ""; }
  function bindPageEvents() {
    app.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => navTo(button.dataset.go)));
    app.querySelectorAll("[data-action]").forEach((button) => button.addEventListener("click", handleAction));
    const search = document.getElementById("productSearch");
    if (search) search.addEventListener("input", () => { productPage = 1; renderProductsKeepFocus(search.value); });
    document.getElementById("categoryFilter")?.addEventListener("change", () => { productPage = 1; render(); });
    document.getElementById("subcategoryFilter")?.addEventListener("change", () => { productPage = 1; render(); });
    app.querySelectorAll("[data-page-index]").forEach((button) => button.addEventListener("click", () => { productPage = Number(button.dataset.pageIndex); render(); }));
    document.getElementById("productForm")?.addEventListener("submit", saveProduct);
    document.getElementById("profileForm")?.addEventListener("submit", saveProfile);
    document.getElementById("profilePhoto")?.addEventListener("change", (event) => {
      const file = event.target.files?.[0];
      if (file) document.getElementById("profilePhotoPreview").innerHTML = `<img src="${URL.createObjectURL(file)}" alt="Selected profile photo preview">`;
    });
    document.getElementById("uploadProfilePhoto")?.addEventListener("click", uploadProfilePhoto);
    document.getElementById("purchaseForm")?.addEventListener("input", (event) => {
      if (event.target.name === "cost") event.target.dataset.touched = "1";
      updatePurchasePreview();
    });
    document.getElementById("purchaseForm")?.addEventListener("change", (event) => {
      if (event.target.name === "productId") document.querySelector('#purchaseForm [name="cost"]').dataset.touched = "";
      if (event.target.name === "productMode") {
        const newProduct = event.target.value === "new";
        document.getElementById("existingPurchaseProduct").style.display = newProduct ? "none" : "";
        document.getElementById("newPurchaseProduct").style.display = newProduct ? "" : "none";
        ["newName", "newPurchaseUnit", "newUnitsPerPurchase", "newSellingUnit"].forEach((name) => {
          const field = document.querySelector(`#purchaseForm [name="${name}"]`);
          if (field) field.required = newProduct;
        });
      }
      updatePurchasePreview();
    });
    document.getElementById("purchaseForm")?.addEventListener("submit", savePurchase);
    document.getElementById("saleForm")?.addEventListener("input", (event) => { if (event.target.name === "price") event.target.dataset.touched = "1"; updateSalePreview(); });
    document.getElementById("saleForm")?.addEventListener("change", (event) => { if (event.target.name === "productId") document.querySelector('#saleForm [name="price"]').dataset.touched = ""; updateSalePreview(); });
    document.getElementById("saleForm")?.addEventListener("submit", saveSale);
    document.getElementById("calculatorForm")?.addEventListener("submit", calculateProfit);
    document.getElementById("calculatorForm")?.addEventListener("reset", () => setTimeout(() => {
      try { updateCalculatorResult(); } catch (error) { notify(error.message, true); }
    }, 0));
    document.getElementById("reportPeriod")?.addEventListener("change", render);
    document.getElementById("settingsForm")?.addEventListener("submit", saveSettings);
    document.getElementById("importFile")?.addEventListener("change", importData);
    updatePurchasePreview();
    updateSalePreview();
  }
  function updateCalculatorResult() {
    const form = document.getElementById("calculatorForm");
    if (!form) return;
    const data = Object.fromEntries(new FormData(form).entries());
    const result = stockingCalculation(data);
    document.getElementById("calculatorSummary").innerHTML = calculatorSummary(data, result);
    document.getElementById("calculatorChart").innerHTML = calculatorChart(result);
  }
  function calculateProfit(event) {
    event.preventDefault();
    try {
      updateCalculatorResult();
      notify("Profit estimate calculated.");
    } catch (error) {
      notify(error.message, true);
    }
  }
  function renderProductsKeepFocus(value) {
    const cursor = document.getElementById("productSearch").selectionStart;
    render();
    const input = document.getElementById("productSearch");
    input.focus(); input.setSelectionRange(cursor, cursor);
  }
  function handleAction(event) {
    const action = event.currentTarget.dataset.action;
    if (action === "add-product") showModal(productForm());
    if (action === "preview-products-download") showModal(productDownloadPreviewForm());
    if (action === "download-products") { closeModal(); downloadProducts(); }
    if (action === "edit-product") { const p = productById(event.currentTarget.dataset.id); if (p) showModal(productForm(p)); }
    if (action === "close-modal") closeModal();
    if (action === "dismiss-modal" && event.target === event.currentTarget) closeModal();
    if (action === "delete-product") deleteProduct(event.currentTarget.dataset.id);
    if (action === "sale-minus" || action === "sale-plus") {
      const input = document.querySelector('#saleForm [name="quantity"]');
      if (input) { input.value = Math.max(1, Number(input.value || 1) + (action === "sale-plus" ? 1 : -1)); updateSalePreview(); }
    }
    if (action === "export-data") exportData();
    if (action === "import-data") document.getElementById("importFile").click();
    if (action === "reset-data") resetData();
  }
  function resizeProductImage(file, maxSize = 900, quality = 0.82) {
    if (!file) return Promise.resolve("");
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read the selected image."));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error("The selected file is not a supported image."));
        image.onload = () => {
          const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        image.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }
  async function saveProduct(event) {
    event.preventDefault();
    const form = event.currentTarget, data = new FormData(form), id = data.get("id");
    const name = String(data.get("name")).trim();
    if (state.products.some((p) => p.name.toLowerCase() === name.toLowerCase() && p.id !== id)) return notify("A product with this name already exists.", true);
    let imageData = "";
    try {
      const selectedImage = form.querySelector("#productImage")?.files?.[0];
      if (selectedImage) imageData = await resizeProductImage(selectedImage);
    } catch (error) {
      return notify(error.message, true);
    }
    const payload = new FormData();
    payload.set("name", name);
    payload.set("category", String(data.get("category")));
    payload.set("subcategory", String(data.get("subcategory")).trim());
    payload.set("purchaseUnit", String(data.get("purchaseUnit")).trim());
    payload.set("unitsPerPurchase", String(data.get("unitsPerPurchase")));
    payload.set("sellingUnit", String(data.get("sellingUnit")).trim());
    payload.set("costPrice", String(data.get("costPrice")));
    payload.set("sellingPrice", String(data.get("sellingPrice")));
    payload.set("stock", String(data.get("stock")));
    if (imageData) {
      const blob = await (await fetch(imageData)).blob();
      payload.set("image", blob, "product.jpg");
    }
    try {
      await apiFetch(id ? `/api/products/${id}` : "/api/products", { method: id ? "PATCH" : "POST", body: payload });
      await refreshDatabase();
      closeModal(); render(); notify(id ? "Product updated." : "Product added.");
    } catch (error) {
      notify(error.message, true);
    }
  }
  async function deleteProduct(id) {
    const p = productById(id);
    if (!p) return;
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    try {
      await apiFetch(`/api/products/${id}`, { method: "DELETE" });
      await refreshDatabase();
      render();
      notify("Product deleted.");
    } catch (error) {
      notify(error.message, true);
    }
  }
  async function saveProfile(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") || "");
    if (password && password !== String(data.get("passwordConfirm") || "")) return notify("The new passwords do not match.", true);
    let currentUser = {};
    try { currentUser = JSON.parse(sessionStorage.getItem("ability_user") || "{}"); } catch {}
    const username = String(data.get("username") || "").trim();
    const payload = { name: String(data.get("name") || "").trim() };
    if (username !== currentUser.username || password) {
      payload.username = username;
      payload.currentCredential = String(data.get("currentCredential") || "");
    }
    if (password) payload.password = password;
    try {
      const user = await apiFetch("/api/auth/me", { method: "PATCH", body: JSON.stringify(payload) });
      sessionStorage.setItem("ability_user", JSON.stringify(user));
      updateUserMenu();
      document.getElementById("profileCredential").value = "";
      document.getElementById("profilePassword").value = "";
      document.getElementById("profilePasswordConfirm").value = "";
      notify("Profile updated.");
    } catch (error) {
      notify(error.message, true);
    }
  }
  async function uploadProfilePhoto() {
    const file = document.getElementById("profilePhoto")?.files?.[0];
    if (!file) return notify("Choose a profile photo first.", true);
    const form = new FormData(); form.append("avatar", file);
    try {
      const user = await apiFetch("/api/auth/me/avatar", { method: "POST", body: form });
      sessionStorage.setItem("ability_user", JSON.stringify(user));
      updateUserMenu();
      document.getElementById("profilePhotoPreview").innerHTML = `<img src="${escapeHtml(API_BASE + user.avatarPath)}?t=${Date.now()}" alt="Current profile photo">`;
      notify("Profile photo updated.");
    } catch (error) { notify(error.message, true); }
  }
  async function savePurchase(event) {
    event.preventDefault();
    if (transactionInFlight) return notify("A purchase is already being recorded.", true);
    const form = event.currentTarget, data = new FormData(form), product = productById(data.get("productId"));
    const quantity = Number(data.get("quantity")), cost = Number(data.get("cost"));
    const mode = String(data.get("productMode") || "existing");
    if (mode === "existing" && !product) return notify("Select a valid product.", true);
    if (mode === "new" && (!String(data.get("newName")).trim() || !String(data.get("newPurchaseUnit")).trim() || !String(data.get("newSellingUnit")).trim())) return notify("Enter the new product details.", true);
    if (!Number.isInteger(quantity) || quantity <= 0 || !Number.isFinite(cost) || cost <= 0) return notify("Enter a valid quantity and purchase cost.", true);
    transactionInFlight = true;
    const submit = form.querySelector('button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      if (!desktopPurchaseIdempotencyKey) desktopPurchaseIdempotencyKey = uid("purchase");
      const payload = {
        quantity,
        unitCost: cost,
        supplier: String(data.get("supplier")).trim(),
        date: data.get("date"),
        idempotencyKey: desktopPurchaseIdempotencyKey
      };
      if (mode === "existing") payload.productId = product.id;
      else payload.newProduct = {
        name: String(data.get("newName")).trim(),
        category: String(data.get("newCategory")).trim() || "Other",
        purchaseUnit: String(data.get("newPurchaseUnit")).trim(),
        unitsPerPurchase: Number(data.get("newUnitsPerPurchase")),
        sellingUnit: String(data.get("newSellingUnit")).trim(),
        sellingPrice: Number(data.get("newSellingPrice")) || 0
      };
      await apiFetch("/api/purchases", { method: "POST", body: JSON.stringify(payload) });
      await refreshDatabase();
      render();
      desktopPurchaseIdempotencyKey = "";
      notify("Purchase recorded.");
    } catch (error) {
      notify(error.message, true);
    } finally {
      transactionInFlight = false;
      if (submit) submit.disabled = false;
    }
  }
  async function saveSale(event) {
    event.preventDefault();
    if (transactionInFlight) return notify("A sale is already being recorded.", true);
    const form = event.currentTarget, data = new FormData(form), product = productById(data.get("productId"));
    const quantity = Number(data.get("quantity")), unitPrice = Number(data.get("price"));
    if (!product || !Number.isInteger(quantity) || quantity <= 0 || !Number.isFinite(unitPrice) || unitPrice <= 0) return notify("Enter a valid product, quantity, and sale price.", true);
    if (quantity > product.stock) return notify(`Not enough stock. Only ${product.stock} ${product.sellingUnit} available.`, true);
    transactionInFlight = true;
    const submit = form.querySelector('button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      if (!desktopSaleIdempotencyKey) desktopSaleIdempotencyKey = uid("sale");
      await apiFetch("/api/sales", {
        method: "POST", body: JSON.stringify({
          productId: product.id,
          quantity,
          unitPrice,
          date: data.get("date"),
          idempotencyKey: desktopSaleIdempotencyKey
        })
      });
      await refreshDatabase();
      render();
      desktopSaleIdempotencyKey = "";
      notify("Sale recorded and stock updated.");
    } catch (error) {
      notify(error.message, true);
    } finally {
      transactionInFlight = false;
      if (submit) submit.disabled = false;
    }
  }
  async function saveSettings(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      await apiFetch("/api/settings", {
        method: "PUT",
        body: JSON.stringify({ businessName: String(data.get("businessName")).trim(), currency: String(data.get("currency")).trim() })
      });
      await refreshDatabase();
      document.querySelector(".topbar-title").textContent = state.settings.businessName;
      render();
      notify("Preferences saved.");
    } catch (error) {
      notify(error.message, true);
    }
  }
  function exportData() {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), ...state }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob), link = document.createElement("a");
    link.href = url; link.download = `ability-business-backup-${todayISO()}.json`; link.click(); URL.revokeObjectURL(url);
    notify("Backup exported.");
  }
  async function importData(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    notify("Database restore/import is not enabled. Exported JSON can be used for an approved server restore.", true);
    event.target.value = "";
  }
  async function resetData() {
    if (!confirm("Delete all products, purchases, and sales from the shared database? This cannot be undone. Export a backup first if you need to keep your data.")) return;
    try {
      await apiFetch("/api/reset", { method: "DELETE" });
      await refreshDatabase();
      document.querySelector(".topbar-title").textContent = state.settings.businessName;
      navTo("home");
      notify("Database data has been reset.");
    } catch (error) {
      notify(error.message, true);
    }
  }
  document.querySelectorAll(".nav-link").forEach((link) => link.addEventListener("click", () => navTo(link.dataset.page)));
  document.querySelectorAll(".brand, .topbar-title").forEach((link) => link.addEventListener("click", (event) => { event.preventDefault(); navTo("home"); }));
  document.getElementById("menuToggle").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));
  document.getElementById("todayDate").textContent = new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  document.getElementById("year").textContent = new Date().getFullYear();
  document.querySelector(".topbar-title").textContent = state.settings.businessName;
  updateUserMenu();
  const userMenuButton = document.getElementById("userMenuButton");
  const userDropdown = document.getElementById("userDropdown");
  userMenuButton?.addEventListener("click", () => {
    const open = userDropdown.hidden;
    userDropdown.hidden = !open;
    userMenuButton.setAttribute("aria-expanded", String(open));
  });
  document.getElementById("logoutButton")?.addEventListener("click", () => {
    sessionStorage.removeItem("ability_token");
    sessionStorage.removeItem("ability_user");
    window.location.reload();
  });
  document.getElementById("profileButton")?.addEventListener("click", () => {
    userDropdown.hidden = true;
    userMenuButton.setAttribute("aria-expanded", "false");
    if (window.matchMedia("(max-width: 760px)").matches) { mobilePage = "profile"; render(); }
    else navTo("profile");
  });
  const mobileBreakpoint = window.matchMedia("(max-width: 760px)");
  if (mobileBreakpoint.addEventListener) mobileBreakpoint.addEventListener("change", render);
  else mobileBreakpoint.addListener(render);
  (async () => {
    const mobile = window.matchMedia("(max-width: 760px)").matches;
    try { await refreshSetupStatus(); } catch (error) { console.error(error); }
    if (!mobile && !apiToken()) {
      renderDesktopLogin();
      return;
    }
    if (apiToken()) {
      try {
        const user = await apiFetch("/api/auth/me");
        sessionStorage.setItem("ability_user", JSON.stringify(user));
        updateUserMenu();
        await refreshDatabase();
      }
      catch (error) { sessionStorage.removeItem("ability_token"); if (!mobile) window.location.reload(); else mobilePage = "login"; }
    }
    render();
  })();
})();
