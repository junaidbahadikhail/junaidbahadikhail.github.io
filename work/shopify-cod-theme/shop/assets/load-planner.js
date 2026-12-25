/* Load planner section: adds up the watts, runs the house and picks a set. No dependencies. */
(function () {
  'use strict';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function money(cents) { return 'Rs ' + Math.round(cents / 100).toLocaleString('en-PK'); }

  /** The first set that carries the load for the hours. A set that is in stock wins over one that is not. */
  function pick(sets, load, need) {
    var fit = sets.filter(function (s) { return s.items.length && s.watts >= load && s.wh >= need; });
    return fit.filter(function (s) { return s.items.every(function (i) { return i.available; }); })[0] || fit[0] || null;
  }

  function init(root) {
    var sets = JSON.parse(root.querySelector('[data-sets]').textContent);
    var words = JSON.parse(root.querySelector('[data-words]').textContent);
    var rows = Array.prototype.slice.call(root.querySelectorAll('[data-appliance]'));
    var hours = root.querySelector('[data-hours]');
    var result = root.querySelector('[data-result]');
    var house = root.querySelector('.house');
    var loss = Math.min(0.5, (parseFloat(root.getAttribute('data-loss')) || 0) / 100);
    var wa = root.getAttribute('data-wa-number');

    function count(row) { return parseInt(row.querySelector('[data-count]').textContent, 10) || 0; }

    function message(h) {
      var parts = rows.filter(count).map(function (r) { return count(r) + ' x ' + r.querySelector('[data-name]').textContent; });
      var last = parts.pop();
      return words.message.replace('__LIST__', parts.length ? parts.join(', ') + ' ' + words.and + ' ' + last : last).replace('__N__', h);
    }

    function draw(set, used) {
      rows.forEach(function (row) {
        var kind = row.getAttribute('data-draw');
        if (kind === 'none') return;
        Array.prototype.forEach.call(house.querySelectorAll('[data-part="' + kind + '"]'), function (part, i) { part.classList.toggle('is-on', i < count(row)); });
      });
      house.classList.toggle('is-running', used > 0);
      house.classList.toggle('is-low', !!set && used > 0.7);
      house.classList.toggle('is-flat', used > 0 && !set);
      house.style.setProperty('--left', set ? Math.max(0.06, 1 - used) : used > 0 ? 0.06 : 1);
    }

    function ask(h) {
      if (!wa) return null;
      var a = el('a', 'btn btn--wa', words.ask), text = message(h);
      a.href = 'https://wa.me/' + wa + '?text=' + encodeURIComponent(text);
      a.target = '_blank';
      a.rel = 'noopener';
      a.setAttribute('data-message', text);
      return a;
    }

    function add(set, button) {
      button.disabled = true;
      fetch(root.getAttribute('data-cart-add') + '.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ items: set.items.map(function (i) { return { id: i.id, quantity: i.qty }; }) })
      }).then(function (r) {
        return r.json().then(function (d) { if (!r.ok) throw new Error(d.description || d.message || words.failed); });
      }).then(function () {
        window.location.href = root.getAttribute('data-cart');
      }).catch(function (e) {
        button.disabled = false;
        var old = result.querySelector('.planner__error');
        if (old) old.remove();
        result.appendChild(el('p', 'planner__error', e instanceof TypeError ? words.failed : e.message));
      });
    }

    function update() {
      var h = parseInt(hours.value, 10);
      var load = rows.reduce(function (sum, r) { return sum + count(r) * (parseFloat(r.getAttribute('data-watts')) || 0); }, 0);
      var need = load * h / (1 - loss);
      var set = load ? pick(sets, load, need) : null;
      root.querySelector('[data-hours-text]').textContent = words.hours.replace('__N__', h);
      rows.forEach(function (r) {
        r.querySelector('[data-less]').disabled = count(r) === 0;
        r.querySelector('[data-more]').disabled = count(r) >= parseInt(r.getAttribute('data-max'), 10);
      });
      draw(set, set ? need / set.wh : load ? 1 : 0);

      result.textContent = '';
      var facts = el('p', 'planner__facts');
      facts.appendChild(el('span', '', words.load + ': ' + load.toLocaleString('en-PK') + ' W'));
      var buttons = el('div', 'planner__do'), link = load ? ask(h) : null;
      if (!load) {
        result.append(el('h3', '', words.noneTitle), el('p', '', words.noneText));
        return;
      }
      if (!set) {
        result.append(el('h3', '', words.bigTitle), facts, el('p', '', words.bigText));
        if (link) { buttons.appendChild(link); result.appendChild(buttons); }
        return;
      }
      facts.appendChild(el('span', '', words.uses.replace('__N__', Math.max(1, Math.round(need / set.wh * 100)))));
      var list = el('ul', 'planner__items');
      set.items.forEach(function (i) {
        var li = el('li'), img = el('img'), name = el('span'), a = el('a', '', i.qty + ' x ' + i.title);
        img.src = i.image; img.alt = ''; img.width = 52; img.height = 52;
        a.href = i.url;
        name.appendChild(a);
        if (i.option) name.appendChild(el('small', '', i.option));
        li.append(img, name, el('b', '', money(i.price * i.qty)));
        list.appendChild(li);
      });
      var total = el('p', 'planner__total');
      total.append(el('span', '', words.total), el('b', '', money(set.items.reduce(function (s, i) { return s + i.price * i.qty; }, 0))));
      var button = el('button', 'btn btn--primary', words.add);
      button.type = 'button';
      button.setAttribute('data-planner-add', '');
      button.disabled = !set.items.every(function (i) { return i.available; });
      button.addEventListener('click', function () { add(set, button); });
      buttons.appendChild(button);
      if (link) buttons.appendChild(link);
      result.append(el('h3', '', words.fits), facts, list, total, buttons);
    }

    rows.forEach(function (row) {
      var out = row.querySelector('[data-count]');
      row.addEventListener('click', function (e) {
        var step = e.target.closest('[data-more]') ? 1 : e.target.closest('[data-less]') ? -1 : 0;
        if (!step) return;
        out.textContent = Math.min(parseInt(row.getAttribute('data-max'), 10), Math.max(0, count(row) + step));
        update();
      });
    });
    hours.addEventListener('input', update);
    update();
  }

  document.querySelectorAll('[data-planner]').forEach(init);
})();
