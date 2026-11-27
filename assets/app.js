// BrewBay shared site script: cart, rendering and Adobe Client Data Layer events
(function () {
  window.adobeDataLayer = window.adobeDataLayer || [];
  var dl = window.adobeDataLayer;
  var P = window.PRODUCTS;
  var page = document.body.dataset.page;
  var FREE_SHIP = 999, SHIP_FEE = 79;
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
  function shipping(sub) { return sub >= FREE_SHIP ? 0 : SHIP_FEE; }
  function updateBadge() {
    var n = getCart().reduce(function (s, l) { return s + l.qty; }, 0);
    var b = document.getElementById("cart-count"); if (b) { b.textContent = n; b.hidden = n === 0; }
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
    toast(find(id));
  }

  function toast(p) {
    var t = document.getElementById("toast"); if (!t) return;
    t.innerHTML = '<span><b>' + esc(p.name) + '</b> is in your cart.</span><a href="cart.html" data-nav="toast view cart">View cart</a>';
    t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 3200);
  }

  // ---- packaging drawings: bag for coffee, tin for tea, object for gear ----
  function art(p, size) {
    var c = p.color, fs = Math.min(15, Math.round(130 / p.short.length * 10) / 10), lbl = '<text x="100" y="{y}" text-anchor="middle" class="lbl-name" style="font-size:' + (p.category === "gear" ? fs * .8 : fs) + 'px">' + esc(p.short) + '</text>' +
      '<text x="100" y="{y2}" text-anchor="middle" class="lbl-meta">' + esc(p.weight) + '</text>';
    var body;
    if (p.category === "coffee") {
      body = '<path d="M52 44 L148 44 L156 214 Q100 224 44 214 Z" fill="' + c + '"/>' +
        '<path d="M52 44 L148 44 L148 34 L52 34 Z" fill="' + c + '" opacity=".8"/>' +
        '<path d="M52 34h96" stroke="rgba(255,255,255,.35)" stroke-width="2" stroke-dasharray="4 3"/>' +
        '<path d="M60 52 L64 206" stroke="rgba(255,255,255,.12)" stroke-width="6"/>' +
        '<rect x="58" y="104" width="84" height="70" rx="3" fill="#fffcf7"/>' +
        '<circle cx="100" cy="88" r="7" fill="rgba(255,255,255,.75)"/>' +
        lbl.replace("{y}", "136").replace("{y2}", "156");
    } else if (p.category === "tea") {
      body = '<rect x="54" y="56" width="92" height="158" rx="8" fill="' + c + '"/>' +
        '<rect x="50" y="42" width="100" height="22" rx="5" fill="' + c + '"/><rect x="50" y="42" width="100" height="22" rx="5" fill="rgba(0,0,0,.18)"/>' +
        '<rect x="60" y="62" width="8" height="146" fill="rgba(255,255,255,.12)"/>' +
        '<rect x="59" y="108" width="82" height="66" rx="3" fill="#fffcf7"/>' +
        lbl.replace("{y}", "138").replace("{y2}", "158");
    } else {
      body = '<ellipse cx="100" cy="196" rx="62" ry="12" fill="rgba(0,0,0,.12)"/>' +
        '<path d="M60 70 H140 L130 196 H70 Z" fill="' + c + '"/>' +
        '<ellipse cx="100" cy="70" rx="40" ry="9" fill="' + c + '"/><ellipse cx="100" cy="70" rx="34" ry="6" fill="rgba(0,0,0,.25)"/>' +
        '<path d="M68 80 L76 190" stroke="rgba(255,255,255,.2)" stroke-width="6"/>' +
        '<rect x="70" y="118" width="60" height="44" rx="3" fill="#fffcf7"/>' +
        lbl.replace("{y}", "138").replace("{y2}", "154");
    }
    return '<div class="art ' + (size || "") + '" style="--c:' + c + '"><svg viewBox="' + (size === "hero" ? "38 26 124 200" : "0 0 200 240") + '" role="img" aria-label="' + esc(p.name) + ' packaging">' + body + '</svg></div>';
  }

  function card(p, i, list) {
    return '<article class="item"><a href="product.html?id=' + p.id + '" data-click="productClick" data-id="' + p.id + '" data-pos="' + (i + 1) + '" data-list="' + list + '">' + art(p) +
      '<h3>' + esc(p.name) + '</h3><p class="meta">' + esc(p.spec) + ', ' + esc(p.weight) + '</p></a>' +
      '<div class="buy"><span class="price">' + rupee(p.price) + '</span><button class="btn ghost" data-add="' + p.id + '" data-loc="' + list + '">Add to cart</button></div></article>';
  }

  function steps(active) {
    var names = ["Cart", "Details and payment", "Confirmed"];
    return '<ol class="steps">' + names.map(function (n, i) {
      return '<li class="' + (i < active ? "done" : i === active ? "now" : "") + '"' + (i === active ? ' aria-current="step"' : "") + '><span>' + (i + 1) + '</span>' + n + '</li>';
    }).join("") + '</ol>';
  }

  function summary(items, sub) {
    var ship = shipping(sub);
    return '<ul class="mini">' + items.map(function (i) {
      return '<li>' + art(i, "xs") + '<div><b>' + esc(i.name) + '</b><span>Qty ' + i.quantity + '</span></div><span class="price">' + rupee(i.price * i.quantity) + '</span></li>';
    }).join("") + '</ul><dl class="totals"><dt>Subtotal</dt><dd>' + rupee(sub) + '</dd><dt>Shipping</dt><dd>' + (ship ? rupee(ship) : "Free") +
      '</dd><dt class="grand">Total</dt><dd class="grand">' + rupee(sub + ship) + '</dd></dl>';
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

  var root = document.getElementById("view");
  var params = new URLSearchParams(location.search);
  var stepHost = document.getElementById("steps");

  if (page === "home") {
    var hero = document.getElementById("hero-shelf");
    if (hero) hero.innerHTML = [P[1], P[4], P[0]].map(function (p) { return '<a href="product.html?id=' + p.id + '" data-click="productClick" data-id="' + p.id + '" data-pos="1" data-list="home hero">' + art(p, "hero") + '</a>'; }).join("");
    var feat = [P[0], P[4], P[7], P[3]];
    root.innerHTML = feat.map(function (p, i) { return card(p, i, "home featured"); }).join("");
    dl.push({ event: "productListView", list: { listName: "home featured" }, product: feat.map(function (p) { return dlProduct(p); }) });
  }

  if (page === "shop") {
    var cat = params.get("category") || "all";
    var q = (params.get("q") || "").trim().toLowerCase();
    var titles = { all: "Everything we sell", coffee: "Coffee", tea: "Tea", gear: "Brewing gear" };
    document.getElementById("shop-title").textContent = q ? 'Results for "' + q + '"' : (titles[cat] || "Shop");
    var list = P.filter(function (p) { return (cat === "all" || p.category === cat) && (!q || (p.name + " " + p.notes + " " + p.category).toLowerCase().indexOf(q) > -1); });
    document.querySelectorAll(".filters a").forEach(function (a) { if (a.dataset.cat === cat && !q) a.setAttribute("aria-current", "page"); });
    var qi = document.getElementById("q"); if (qi) qi.value = params.get("q") || "";
    document.getElementById("count").textContent = list.length + (list.length === 1 ? " product" : " products");
    root.innerHTML = list.length ? list.map(function (p, i) { return card(p, i, "shop " + cat); }).join("") :
      '<div class="empty"><p>Nothing matches "' + esc(q) + '". Try "chai", "dark" or "filter".</p><a class="btn" href="shop.html">See all products</a></div>';
    if (q) dl.push({ event: "search", search: { term: q, results: list.length } });
    dl.push({ event: "productListView", list: { listName: "shop " + cat }, product: list.map(function (p) { return dlProduct(p); }) });
  }

  if (page === "product") {
    var p = find(params.get("id")) || P[0];
    document.title = p.name + " | BrewBay";
    var cats = { coffee: "Coffee", tea: "Tea", gear: "Brewing gear" };
    root.innerHTML = '<nav class="crumbs" aria-label="Breadcrumb"><a href="shop.html">Shop</a> / <a href="shop.html?category=' + p.category + '">' + cats[p.category] + '</a></nav>' +
      '<div class="pdp"><div class="stage" style="--c:' + p.color + '">' + art(p, "big") + '</div><div class="info"><h1>' + esc(p.name) + '</h1><p class="price big">' + rupee(p.price) + '</p>' +
      '<p class="lede">' + esc(p.desc) + '</p><dl class="facts"><dt>Origin</dt><dd>' + esc(p.origin) + '</dd><dt>Type</dt><dd>' + esc(p.spec) + '</dd><dt>Size</dt><dd>' + esc(p.weight) +
      '</dd><dt>Tastes of</dt><dd>' + esc(p.notes) + '</dd></dl>' +
      '<div class="addrow"><div class="qty" role="group" aria-label="Quantity"><button type="button" data-step="-1" aria-label="Decrease quantity">−</button><output id="qty">1</output><button type="button" data-step="1" aria-label="Increase quantity">+</button></div>' +
      '<button class="btn wide" id="pdp-add">Add to cart · ' + rupee(p.price) + '</button></div>' +
      '<p class="note">Free shipping on orders over ₹999. ' + (p.category === "gear" ? "Ships in 2 days." : "Roasted or packed within 3 days of your order.") + '</p></div></div>';
    dl.push({ event: "productView", product: [dlProduct(p)] });
    var qo = document.getElementById("qty"), addBtn = document.getElementById("pdp-add");
    root.querySelector(".qty").addEventListener("click", function (e) {
      var s = +e.target.dataset.step; if (!s) return;
      var v = Math.min(9, Math.max(1, +qo.textContent + s)); qo.textContent = v;
      addBtn.textContent = "Add to cart · " + rupee(p.price * v);
    });
    addBtn.addEventListener("click", function () { addToCart(p.id, +qo.textContent, "product detail"); });
  }

  if (page === "cart") {
    stepHost.innerHTML = steps(0);
    var renderCart = function () {
      var items = cartItems(), sub = cartTotal();
      if (!items.length) { root.innerHTML = '<div class="empty"><p>Your cart is empty.</p><a class="btn" href="shop.html">Browse the shop</a></div>'; return; }
      var left = FREE_SHIP - sub;
      root.innerHTML = '<div class="split"><div><div class="ship-bar"><p>' + (left > 0 ? "Add " + rupee(left) + " more for free shipping." : "Your order ships free.") +
        '</p><div class="bar"><i style="width:' + Math.min(100, Math.round(sub / FREE_SHIP * 100)) + '%"></i></div></div><ul class="lines">' +
        items.map(function (i) {
          return '<li>' + art(i, "sm") + '<div class="ln"><a href="product.html?id=' + i.id + '"><b>' + esc(i.name) + '</b></a><span>' + esc(i.spec) + ', ' + esc(i.weight) + '</span><span>' + i.quantity + ' × ' + rupee(i.price) +
            '</span></div><div class="lr"><span class="price">' + rupee(i.price * i.quantity) + '</span><button class="link" data-remove="' + i.id + '">Remove</button></div></li>';
        }).join("") + '</ul></div><aside class="box"><h2>Order summary</h2>' + summary([], sub).replace('<ul class="mini"></ul>', "") +
        '<a class="btn wide" href="checkout.html" id="go-checkout">Continue to checkout</a><p class="note">Pay by UPI, card or cash on delivery.</p></aside></div>';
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
    stepHost.innerHTML = steps(1);
    var items = cartItems();
    if (!items.length) { root.innerHTML = '<div class="empty"><p>There is nothing to check out yet.</p><a class="btn" href="shop.html">Browse the shop</a></div>'; }
    else {
      var sub = cartTotal();
      document.getElementById("co-summary").innerHTML = summary(items, sub);
      document.getElementById("place").textContent = "Place order · " + rupee(sub + shipping(sub));
      dl.push({ event: "checkoutStart", cart: { total: cartTotal() }, product: items.map(function (i) { return dlProduct(i, i.quantity); }) });
      var form = document.getElementById("co-form"), started = false;
      form.addEventListener("input", function () { if (!started) { started = true; dl.push({ event: "checkoutStep", checkout: { step: 1, stepName: "shipping details" } }); } });
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var pay = form.querySelector("input[name=pay]:checked").value;
        dl.push({ event: "checkoutStep", checkout: { step: 2, stepName: "payment", paymentMethod: pay } });
        var order = { orderID: "BB" + Date.now().toString().slice(-8), revenue: cartTotal(), shipping: shipping(cartTotal()), currency: "INR", paymentMethod: pay, city: form.city.value.trim(),
          name: form.fullname.value.trim().split(" ")[0], products: items.map(function (i) { return dlProduct(i, i.quantity); }) };
        try { sessionStorage.setItem("bb_order", JSON.stringify(order)); } catch (err) {}
        saveCart([]);
        location.href = "confirmation.html";
      });
    }
  }

  if (page === "confirmation") {
    stepHost.innerHTML = steps(2);
    var o = null; try { o = JSON.parse(sessionStorage.getItem("bb_order")); } catch (e) {}
    if (!o) { root.innerHTML = '<div class="empty"><p>There is no recent order to show.</p><a class="btn" href="shop.html">Browse the shop</a></div>'; }
    else {
      var pays = { upi: "UPI", card: "Card", cod: "Cash on delivery" };
      var its = o.products.map(function (x) { return Object.assign({}, find(x.productID), { quantity: x.quantity }); });
      root.innerHTML = '<div class="split"><div class="thanks"><h1>Thank you' + (o.name ? ", " + esc(o.name) : "") + '. Your order is placed.</h1>' +
        '<p class="lede">We\'re packing it now and will email you when it ships to ' + esc(o.city) + '.</p><dl class="facts"><dt>Order number</dt><dd>' + esc(o.orderID) +
        '</dd><dt>Payment</dt><dd>' + esc(pays[o.paymentMethod] || o.paymentMethod) + '</dd><dt>Arrives</dt><dd>In 3 to 5 days</dd></dl><a class="btn" href="shop.html" data-nav="keep shopping">Keep shopping</a></div>' +
        '<aside class="box"><h2>Your order</h2>' + summary(its, o.revenue) + '</aside></div>';
      // purchase event: revenue = product subtotal (shipping excluded)
      dl.push({ event: "purchase", transaction: { orderID: o.orderID, revenue: o.revenue, shipping: o.shipping || 0, currency: o.currency, paymentMethod: o.paymentMethod, shippingCity: o.city }, product: o.products });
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
    if (nav) dl.push({ event: "linkClick", link: { linkName: nav.dataset.nav, linkRegion: nav.closest("header") ? "header" : nav.closest("footer") ? "footer" : "body" } });
  });
  var nl = document.getElementById("newsletter");
  if (nl) nl.addEventListener("submit", function (e) {
    e.preventDefault();
    dl.push({ event: "newsletterSignup", form: { formName: "newsletter", location: "footer" } });
    nl.innerHTML = "<p>You're on the list. Expect one email when a new roast lands.</p>";
  });

  updateBadge();
})();
