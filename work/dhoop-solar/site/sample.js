// Only in the copy on the portfolio: the menu button, and a form that explains instead of sending.
(function () {
  var box = document.querySelector('.wp-block-navigation__responsive-container');
  var open = document.querySelector('.wp-block-navigation__responsive-container-open');
  var close = document.querySelector('.wp-block-navigation__responsive-container-close');
  function menu(on) {
    box.classList.toggle('has-modal-open', on); box.classList.toggle('is-menu-open', on);
    document.documentElement.classList.toggle('has-modal-open', on);
    open.setAttribute('aria-expanded', on);
    (on ? close : open).focus();
  }
  if (box && open && close) {
    open.addEventListener('click', function () { menu(true); });
    close.addEventListener('click', function () { menu(false); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { menu(false); return; }
      if (e.key !== 'Tab' || !box.classList.contains('is-menu-open')) { return; }
      var all = box.querySelectorAll('a, button'), end = e.shiftKey ? all[0] : all[all.length - 1];
      if (document.activeElement === end) { e.preventDefault(); (e.shiftKey ? all[all.length - 1] : all[0]).focus(); }
    });
    box.addEventListener('click', function (e) { if (e.target.closest('a') && box.classList.contains('is-menu-open')) { menu(false); } });
  }
  var form = document.querySelector('.dhoop-form');
  if (!form) { return; }
  var rules = {
    units: [function (v) { return v >= 50 && v <= 5000; }, 'Write the units from your bill, between 50 and 5,000.'],
    width: [function (v) { return v >= 12 && v <= 120; }, 'Write a size between 12 and 120 feet.'],
    length: [function (v) { return v >= 12 && v <= 120; }, 'Write a size between 12 and 120 feet.'],
    name: [function (v) { return v.trim() !== ''; }, 'Write your name, so we know who to ask for.'],
    phone: [function (v) { return /^03\d{9}$/.test(v.replace(/\D/g, '').replace(/^(0092|92)/, '0')); }, 'Write a mobile number, like 0300 1234567.'],
    area: [function (v) { return v.trim() !== ''; }, 'Write your area and city.']
  };
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    form.querySelectorAll('.dhoop-bad').forEach(function (x) { x.remove(); });
    var first = null;
    Object.keys(rules).forEach(function (k) {
      var i = form.elements['dhoop_' + k], ok = rules[k][0](i.value), p = i.closest('.dhoop-field');
      p.classList.toggle('is-bad', !ok); i.toggleAttribute('aria-invalid', !ok);
      if (ok) { return; }
      var s = document.createElement('span'); s.className = 'dhoop-bad'; s.id = i.id + '-bad'; s.textContent = rules[k][1];
      i.setAttribute('aria-describedby', s.id); p.appendChild(s); first = first || i;
    });
    if (first) { first.focus(); return; }
    var ask = form.querySelector('.dhoop-ask'), done = document.createElement('div');
    done.className = 'dhoop-ask dhoop-done'; done.tabIndex = -1; done.setAttribute('role', 'status');
    done.innerHTML = '<h3>Nothing was sent</h3><p>This is a sample, so your details stay in this page. On a real site the request is now in the owner\u2019s WordPress dashboard, with the roof size, the panels and the phone number.</p><p><a href="../demo.html?go">Try it in real WordPress</a></p>';
    ask.replaceWith(done); done.focus();
  });
})();
