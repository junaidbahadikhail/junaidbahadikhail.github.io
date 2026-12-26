// The clock and the order. No framework: the page is already drawn, this only changes it.
(() => {
  const $ = (s, r = document) => r.querySelector(s), rs = (n) => 'Rs ' + String(n).replace(/\B(?=(\d{3})+$)/g, ','), at = (h) => `${h} ${h >= 7 && h < 12 ? 'am' : 'pm'}`;
  const bakes = [...document.querySelectorAll('.menu li')].map((li) => ({ li, id: li.id, h: +li.dataset.h, price: +li.dataset.price, per: li.dataset.per, name: $('h3', li).textContent, cost: $('.buy p', li).textContent, n: 0 }));
  const links = [...document.querySelectorAll('.dial li a')], hand = $('.hand'), mid = $('.mid'), add = $('button', mid); let pick = bakes[9], turn = 120;
  const label = () => { add.textContent = pick.n ? `Added: ${pick.n}` : 'Add to order'; };
  function point(b) { pick = b; turn += (((b.h % 12) * 30 - turn) % 360 + 540) % 360 - 180; hand.style.transform = `rotate(${turn}deg)`; links.forEach((a, i) => bakes[i] === b ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); $('.t', mid).textContent = at(b.h); $('.n', mid).textContent = b.name; $('.p', mid).textContent = b.cost; label(); }
  function order(b, d) {
    b.n = Math.max(0, Math.min(24, b.n + d)); $('output', b.li).textContent = b.n; $('[data-n="-1"]', b.li).disabled = !b.n; label();
    const list = bakes.filter((x) => x.n), count = list.reduce((s, x) => s + x.n, 0), total = rs(list.reduce((s, x) => s + x.n * x.price, 0)), last = list.at(-1);
    $('.none').hidden = count > 0; $('.slip').hidden = $('.bar').hidden = !count; $('.msg').hidden = true; if (!count) return;
    $('.slip tbody').replaceChildren(...list.map((x) => { const tr = document.createElement('tr'); for (const t of [at(x.h), x.name, x.n, rs(x.n * x.price)]) tr.insertCell().textContent = t; return tr; }));
    $('.sum').textContent = total; $('.ready').textContent = at(last.h); $('.bar span').textContent = `${count} ${count === 1 ? 'thing' : 'things'}, ${total}`;
    $('pre').textContent = ['Hello Chaar Baje, I would like:', ...list.map((x) => `${x.n} × ${x.name} (${x.per}), ${rs(x.n * x.price)}`), `Total ${total}`, `I will collect at ${at(last.h)}.`].join('\n');
  }
  links.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); point(bakes[i]); }));
  add.addEventListener('click', () => order(pick, 1)); $('.menu').addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) order(bakes.find((x) => x.li.contains(b)), +b.dataset.n); }); $('.go').addEventListener('click', () => { $('.msg').hidden = false; });
  // the time in Lahore, wherever the reader is; a step of its own, so the page can answer a tap first
  setTimeout(() => {
    const t = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()), v = (k) => +t.find((x) => x.type === k).value, h = v('hour'), m = v('minute'), of = (b) => b.h < 7 ? b.h + 12 : b.h;
    const next = h < 6 ? null : bakes.find((b) => of(b) > h || (of(b) === h && m < 5)), b = next || bakes[0], strong = document.createElement('b'); strong.textContent = `${b.name.toLowerCase()} at ${at(b.h)}`;
    $('.now').replaceChildren(`It is ${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'} in Lahore${next ? '. Next tray: ' : ' and we are shut. First tray: '}`, strong, '.'); if (b !== pick) point(b);
  }, 0);
})();
