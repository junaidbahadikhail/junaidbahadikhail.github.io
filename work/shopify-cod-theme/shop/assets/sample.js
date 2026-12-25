/* Added for the public sample only; not part of the theme. Says what a real shop would do, instead of doing it. */
(function () {
  "use strict";
  var ur = document.documentElement.lang === "ur", box = document.createElement("dialog");
  box.className = "qs-note"; box.dir = "ltr"; box.lang = "en"; document.body.appendChild(box);
  function say(title, text, message) {
    box.textContent = "";
    var h = document.createElement("h2"), p = document.createElement("p"), b = document.createElement("button"), q;
    h.textContent = title; p.textContent = text; box.append(h, p);
    if (message) { q = document.createElement("blockquote"); q.dir = "auto"; q.textContent = message; box.append(q); }
    b.type = "button"; b.textContent = "Close"; b.onclick = function () { box.close(); }; box.append(b); box.showModal();
  }
  function order(link) {   /* the message follows the option and quantity on screen */
    if (link.dataset.message) return link.dataset.message;
    var root = link.closest("[data-product-section]"); if (!root) return link.dataset.wa;
    var t = root.querySelector("[data-wa-template]"), list = root.querySelector("[data-variants]"), id = root.querySelector("[data-variant-id]"), qty = root.querySelector("[data-qty]");
    if (!t || !list || !id) return link.dataset.wa;
    var v = JSON.parse(list.textContent).filter(function (x) { return String(x.id) === String(id.value); })[0]; if (!v) return link.dataset.wa;
    var n = Math.max(1, parseInt(qty && qty.value, 10) || 1);
    return JSON.parse(t.textContent).replace("__P__", root.querySelector(".product__title").textContent.trim()).replace("__V__", v.title).replace(" (Default Title)", "").replace("__Q__", n).replace("__R__", "Rs " + Math.round(v.price * n / 100).toLocaleString("en-PK"));
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-wa], [data-message]"); if (!a) return;
    e.preventDefault();
    var m = order(a);
    say("This opens WhatsApp", m ? "In a real shop the customer's WhatsApp opens with this message ready to send:" : "In a real shop this opens a chat with the shop.", m);
  });
  document.addEventListener("click", function (e) {   /* policy and contact links have no page in the sample */
    var a = e.target.closest && e.target.closest('a[href^="#"]:not([data-wa]):not([data-message])'); if (!a || document.getElementById(a.hash.slice(1))) return;
    e.preventDefault(); say("Not in the sample", "A real shop has its own page here, written for that business.");
  });
  document.addEventListener("click", function (e) {   /* before the theme's own button, which would call the shop's cart */
    if (!(e.target.closest && e.target.closest("[data-planner-add]"))) return;
    e.preventDefault(); e.stopPropagation();
    say("The sample stops here", "In a real shop this puts every item of the set in the cart, with the right quantity.");
  }, true);
  document.addEventListener("submit", function (e) {
    var f = e.target, by = e.submitter && e.submitter.name; if (f.method !== "post") return;
    e.preventDefault();
    if (f.id === "header-language") {
      var product = document.body.className.indexOf("template-product") > -1, want = e.submitter && e.submitter.value;
      location.href = want === "ur" ? (product ? "product-ur.html" : "index-ur.html") : (product ? "product-tubular-battery-200ah.html" : "index.html");
    } else if (f.id === "cart-form") say("The sample stops here", by === "checkout" ? "Checkout runs on Shopify itself, so it needs a real store. The city and the note to the rider would go into the order." : "In a real shop the cart updates its totals here.");
    else location.href = "cart.html";
  });
  if (ur) document.documentElement.classList.add("is-ur");
})();
