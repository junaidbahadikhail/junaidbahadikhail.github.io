/* Jugnu COD theme: variant picker, WhatsApp order link, city delivery estimate. No dependencies. */
(function () {
  'use strict';

  function readJSON(root, selector) {
    var node = root.querySelector(selector);
    if (!node) return null;
    try { return JSON.parse(node.textContent); } catch (e) { return null; }
  }

  function formatMoney(cents) {
    var rupees = Math.round(Number(cents) / 100);
    return 'Rs ' + rupees.toLocaleString('en-PK');
  }

  function initProduct(section) {
    var variants = readJSON(section, '[data-variants]') || [];
    var waTemplate = readJSON(section, '[data-wa-template]') || '';
    var codTemplate = readJSON(section, '[data-cod-template]') || '';
    var waNumber = section.getAttribute('data-wa-number') || '';
    var selects = section.querySelectorAll('[data-option]');
    var idInput = section.querySelector('[data-variant-id]');
    var qtyInput = section.querySelector('[data-qty]');
    var addButton = section.querySelector('[data-add]');
    var waLink = section.querySelector('[data-wa-order]');
    var priceNow = section.querySelector('[data-price] .price__now');
    var title = (section.querySelector('.product__title') || {}).textContent || '';

    function currentVariant() {
      if (!variants.length) return null;
      var chosen = Array.prototype.map.call(selects, function (s) { return s.value; });
      if (!chosen.length) return variants[0];
      for (var i = 0; i < variants.length; i++) {
        var v = variants[i];
        var match = chosen.every(function (value, index) { return v.options[index] === value; });
        if (match) return v;
      }
      return null;
    }

    var words = document.documentElement.lang === 'ur'
      ? { out: "ختم ہو گیا", low: "صرف {{ count }} باقی", ok: "اسٹاک میں موجود، 24 گھنٹے میں روانگی" }
      : { out: 'Sold out', low: 'Only {{ count }} left', ok: 'In stock, ships in 24 hours' };
    /* the old price, the saving and the stock line belong to one option, so they change with it */
    function showOffer(v) {
      var was = section.querySelector('.price__was'), save = section.querySelector('.price__save'), stock = section.querySelector('[data-stock] > span');
      var off = (v.compare_at_price || 0) > v.price;
      if (was) { was.style.display = off ? '' : 'none'; if (off) was.lastChild.textContent = formatMoney(v.compare_at_price); }
      if (save) { save.style.display = off ? '' : 'none'; if (off) save.textContent = save.textContent.replace(/[\d,]+/, formatMoney(v.compare_at_price - v.price).replace(/^\D+/, '')); }
      if (stock) {
        var state = !v.available ? 'out' : v.inventory_quantity <= 5 ? 'low' : 'in';
        stock.className = 'stock--' + state;
        stock.textContent = state === 'out' ? words.out : state === 'low' ? words.low.replace('{{ count }}', v.inventory_quantity) : words.ok;
      }
    }

    function update() {
      var v = currentVariant();
      var qty = Math.max(1, parseInt(qtyInput && qtyInput.value, 10) || 1);
      if (v) {
        if (idInput) idInput.value = v.id;
        if (priceNow) priceNow.textContent = formatMoney(v.price);
        showOffer(v);
        if (addButton) addButton.disabled = !v.available;
      } else if (addButton) {
        addButton.disabled = true;
      }
      if (waLink && waNumber && v) {
        var text = waTemplate
          .replace('__P__', title.trim())
          .replace('__V__', v.title)
          .replace('__Q__', String(qty))
          .replace('__R__', formatMoney(v.price * qty));
        waLink.href = 'https://wa.me/' + waNumber + '?text=' + encodeURIComponent(text);
      }
    }

    Array.prototype.forEach.call(selects, function (s) { s.addEventListener('change', update); });
    if (qtyInput) qtyInput.addEventListener('input', update);

    var city = section.querySelector('[data-cod-city]');
    var estimate = section.querySelector('[data-cod-estimate]');
    function updateCity() {
      if (!city || !estimate) return;
      var opt = city.options[city.selectedIndex];
      if (!opt) return;
      estimate.textContent = codTemplate
        .replace('__CITY__', opt.value)
        .replace('__C__', opt.getAttribute('data-charge') || '')
        .replace('__D__', opt.getAttribute('data-days') || '');
      try { localStorage.setItem('jugnu.city', opt.value); } catch (e) { /* storage may be blocked */ }
    }
    if (city) {
      try {
        var saved = localStorage.getItem('jugnu.city');
        if (saved) city.value = saved;
      } catch (e) { /* ignore */ }
      city.addEventListener('change', updateCity);
      updateCity();
    }

    var main = section.querySelector('[data-main-image]');
    section.querySelectorAll('[data-thumb]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (main) { main.src = btn.getAttribute('data-thumb'); main.removeAttribute('srcset'); }
        section.querySelectorAll('[data-thumb]').forEach(function (b) { b.removeAttribute('aria-current'); });
        btn.setAttribute('aria-current', 'true');
      });
    });

    update();
  }

  document.querySelectorAll('[data-product-section]').forEach(initProduct);
  document.querySelectorAll('[data-autosubmit]').forEach(function (el) {
    el.addEventListener('change', function () { if (el.form) el.form.submit(); });
  });
})();
