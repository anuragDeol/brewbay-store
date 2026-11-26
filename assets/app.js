// BrewBay shared site script: cart, rendering and Adobe Client Data Layer events
(function () {
  window.adobeDataLayer = window.adobeDataLayer || [];
  var dl = window.adobeDataLayer;
  var P = window.PRODUCTS;
  var page = document.body.dataset.page;
  var rupee = function (n) { return "₹" + n.toLocaleString("en-IN"); };
  var find = function (id) { return P.find(function (p) { return p.id === id; }); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };

  // ---- cart storage ----
  function getCart() { try { return JSON.parse(localStorage.getItem("bb_cart")) || []; } catch (e) { return []; } }
  function saveCart(c) { try { localStorage.setItem("bb_cart", JSON.stringify(c)); } catch (e) {} updateBadge(); }
  function cartItems() {
    return getCart().map(function (l) { var p = find(l.id); return p ? Object.assign({}, p, { quantity: l.qty }) : null; }).filter(Boolean);
  }
  function cartTotal() { return cartItems().reduce(function (s, i) { return s + i.price * i.quantity; }, 0); }
  function updateBadge() {
    var n = getCart().reduce(function (s, l) { return s + l.qty; }, 0);
    var b = document.getElementById("cart-count"); if (b) b.textContent = n;
  }
  function dlProduct(p, qty) {
    return { productID: p.id, productName: p.name, category: p.category, price: p.price, quantity: qty || 1 };
  }

  function addToCart(id, qty, location) {
    var c = getCart(), line = c.find(function (l) { return l.id === id; });
    var isFirst = c.length === 0;
    if (line) line.qty += qty; else c.push({ id: id, qty: qty });
    saveCart(c);
    if (isFirst) dl.push({ event: "cartOpen", eventInfo: { location: location } });
    dl.push({ event: "addToCart", eventInfo: { location: location }, product: [dlProduct(find(id), qty)] });
    toast(find(id).name + " added to cart");
  }

  function toast(msg) {
    var t = document.getElementById("toast"); if (!t) return;
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 1800);
  }

  function art(p) {
    return '<div class="art" style="--c:' + p.color + '"><svg viewBox="0 0 100 100" aria-hidden="true">' +
      (p.category === "gear"
        ? '<rect x="28" y="30" width="44" height="46" rx="6" fill="rgba(255,255,255,.85)"/><path d="M72 42h8a8 8 0 0 1 0 16h-8" stroke="rgba(255,255,255,.85)" stroke-width="5" fill="none"/>'
        : '<path d="M30 28h40l-4 52H34z" fill="rgba(255,255,255,.9)"/><rect x="34" y="44" width="32" height="18" rx="2" fill="' + p.color + '"/>') +
      '</svg></div>';
  }

  function card(p, i, list) {
    return '<article class="card"><a href="product.html?id=' + p.id + '" data-click="productClick" data-id="' + p.id + '" data-pos="' + (i + 1) + '" data-list="' + list + '">' + art(p) +
      '<h3>' + esc(p.name) + '</h3></a><p class="cat">' + p.category + '</p><div class="row"><span class="price">' + rupee(p.price) +
      '</span><button class="btn small" data-add="' + p.id + '" data-loc="' + list + '">Add to cart</button></div></article>';
  }

  // ---- page view (always first) ----
  var pageNames = { home: "home", shop: "shop", product: "product detail", cart: "cart", checkout: "checkout", confirmation: "order confirmation" };
  dl.push({
    event: "pageView",
    page: {
      pageInfo: { pageName: "brewbay:" + (pageNames[page] || page), pageType: page, siteSection: page === "product" ? "shop" : page, language: "en-IN", server: location.hostname },
      user: { loginStatus: "guest" }
    }
  });

  // ---- page rendering ----
  var root = document.getElementById("view");
  var params = new URLSearchParams(location.search);

  if (page === "home") {
    var feat = [P[0], P[4], P[7]];
    root.innerHTML = feat.map(function (p, i) { return card(p, i, "home featured"); }).join("");
    dl.push({ event: "productListView", list: { listName: "home featured" }, product: feat.map(function (p) { return dlProduct(p); }) });
  }

  if (page === "shop") {
    var cat = params.get("category") || "all";
    var q = (params.get("q") || "").trim().toLowerCase();
    var list = P.filter(function (p) { return (cat === "all" || p.category === cat) && (!q || p.name.toLowerCase().indexOf(q) > -1); });
    document.querySelectorAll(".filters a").forEach(function (a) { if (a.dataset.cat === cat) a.classList.add("on"); });
    var qi = document.getElementById("q"); if (qi) qi.value = params.get("q") || "";
    root.innerHTML = list.length ? list.map(function (p, i) { return card(p, i, "shop " + cat); }).join("") : '<p class="empty">No products match "' + esc(q) + '".</p>';
    if (q) dl.push({ event: "search", search: { term: q, results: list.length } });
    dl.push({ event: "productListView", list: { listName: "shop " + cat }, product: list.map(function (p) { return dlProduct(p); }) });
  }

  if (page === "product") {
    var p = find(params.get("id")) || P[0];
    document.title = p.name + " | BrewBay";
    root.innerHTML = '<div class="pdp">' + art(p) + '<div><p class="cat">' + p.category + '</p><h1>' + esc(p.name) + '</h1><p class="price big">' + rupee(p.price) +
      '</p><p>' + esc(p.desc) + '</p><label for="qty">Quantity</label><div class="row"><select id="qty"><option>1</option><option>2</option><option>3</option><option>4</option></select>' +
      '<button class="btn" id="pdp-add">Add to cart</button></div><p class="note">Free shipping over ₹999 · Roasted weekly in Bengaluru</p></div></div>';
    dl.push({ event: "productView", product: [dlProduct(p)] });
    document.getElementById("pdp-add").addEventListener("click", function () { addToCart(p.id, +document.getElementById("qty").value, "product detail"); });
  }

  if (page === "cart") {
    var renderCart = function () {
      var items = cartItems();
      if (!items.length) { root.innerHTML = '<p class="empty">Your cart is empty. <a href="shop.html">Browse the shop</a></p>'; return; }
      root.innerHTML = '<table class="cart"><thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Total</th><th></th></tr></thead><tbody>' +
        items.map(function (i) {
          return '<tr><td>' + esc(i.name) + '</td><td>' + rupee(i.price) + '</td><td>' + i.quantity + '</td><td>' + rupee(i.price * i.quantity) +
            '</td><td><button class="link" data-remove="' + i.id + '">Remove</button></td></tr>';
        }).join("") + '</tbody></table><div class="sum"><span>Subtotal <b>' + rupee(cartTotal()) + '</b></span><a class="btn" href="checkout.html" id="go-checkout">Checkout</a></div>';
    };
    renderCart();
    dl.push({ event: "cartView", cart: { total: cartTotal() }, product: cartItems().map(function (i) { return dlProduct(i, i.quantity); }) });
    root.addEventListener("click", function (e) {
      var id = e.target.dataset.remove; if (!id) return;
      var item = cartItems().find(function (i) { return i.id === id; });
      saveCart(getCart().filter(function (l) { return l.id !== id; }));
      dl.push({ event: "removeFromCart", product: [dlProduct(item, item.quantity)] });
      renderCart();
    });
  }

  if (page === "checkout") {
    var items = cartItems();
    if (!items.length) { root.innerHTML = '<p class="empty">Nothing to check out. <a href="shop.html">Browse the shop</a></p>'; }
    else {
      document.getElementById("co-total").textContent = rupee(cartTotal());
      dl.push({ event: "checkoutStart", cart: { total: cartTotal() }, product: items.map(function (i) { return dlProduct(i, i.quantity); }) });
      var form = document.getElementById("co-form"), started = false;
      form.addEventListener("input", function () { if (!started) { started = true; dl.push({ event: "checkoutStep", checkout: { step: 1, stepName: "shipping details" } }); } });
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var pay = form.querySelector("input[name=pay]:checked").value;
        dl.push({ event: "checkoutStep", checkout: { step: 2, stepName: "payment", paymentMethod: pay } });
        var order = { orderID: "BB" + Date.now().toString().slice(-8), revenue: cartTotal(), currency: "INR", paymentMethod: pay, city: form.city.value.trim(),
          products: items.map(function (i) { return dlProduct(i, i.quantity); }) };
        try { sessionStorage.setItem("bb_order", JSON.stringify(order)); } catch (err) {}
        saveCart([]);
        location.href = "confirmation.html";
      });
    }
  }

  if (page === "confirmation") {
    var o = null; try { o = JSON.parse(sessionStorage.getItem("bb_order")); } catch (e) {}
    if (!o) { root.innerHTML = '<p class="empty">No recent order. <a href="shop.html">Browse the shop</a></p>'; }
    else {
      root.innerHTML = '<h1>Thank you!</h1><p>Your order <b>' + esc(o.orderID) + '</b> is confirmed. Total paid: <b>' + rupee(o.revenue) + '</b> (' + esc(o.paymentMethod) + ').</p><p><a class="btn" href="shop.html">Keep shopping</a></p>';
      dl.push({ event: "purchase", transaction: { orderID: o.orderID, revenue: o.revenue, currency: o.currency, paymentMethod: o.paymentMethod, shippingCity: o.city }, product: o.products });
      try { sessionStorage.removeItem("bb_order"); } catch (e) {} // prevents duplicate purchase on refresh
    }
  }

  // ---- global clicks: add buttons, product clicks, nav links, newsletter ----
  document.addEventListener("click", function (e) {
    var add = e.target.closest("[data-add]");
    if (add) { addToCart(add.dataset.add, 1, add.dataset.loc); return; }
    var pc = e.target.closest("[data-click=productClick]");
    if (pc) dl.push({ event: "productClick", list: { listName: pc.dataset.list, position: +pc.dataset.pos }, product: [dlProduct(find(pc.dataset.id))] });
    var nav = e.target.closest("[data-nav]");
    if (nav) dl.push({ event: "linkClick", link: { linkName: nav.dataset.nav, linkRegion: nav.closest("header") ? "header" : "footer" } });
  });
  var nl = document.getElementById("newsletter");
  if (nl) nl.addEventListener("submit", function (e) {
    e.preventDefault();
    dl.push({ event: "newsletterSignup", form: { formName: "newsletter", location: "footer" } });
    nl.innerHTML = "<p>Thanks, you're subscribed.</p>";
  });

  updateBadge();
})();
