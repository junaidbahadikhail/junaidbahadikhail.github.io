// The page around flow.js. Everything stays in memory: reload and it starts again.
import { intake, courierRow, toCSV, COURIER_COLUMNS } from './flow.js';
import { ORDERS } from './orders.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rs = (n) => 'Rs ' + Math.round(Number(n) || 0).toLocaleString('en-PK');
const still = matchMedia('(prefers-reduced-motion: reduce)');
let queue, log, next, more;
// Made-up orders for the "new order" button, in turn.
const MORE = [
  ['Ayesha Noor', '0321 0000011', 'House 7, Street 3, F-8/1', 'Islamabad', 'Islamabad', 24900, 2],
  ['asdf', '0300 000', 'main road', 'Lahore', 'Karachi', 168000, 1],
  ['Usman Ghani', '0345 0000012', 'Shop 14, Main Bazaar', 'Sialkot', 'Sialkot', 58500, 1],
  ['=HYPERLINK("free")', '0333 0000013', 'House 2, Block B, Gulshan', 'Karachi', 'Karachi', 6500, 1],
  ['Hina Tariq', '0301 0000014', 'Flat 9, Askari 10', 'Lahore', 'Rawalpindi', 118000, 1],
];

function note(step, outcome, order, detail) { log.unshift({ at: new Date(), step, outcome, order, detail }); }

function add(body) {
  const item = intake(body, queue);
  queue.unshift(item);
  note('new order', 'ran', item.order.number, `risk ${item.risk.score}, ${item.risk.band}`);
  return item;
}

function card(i) {
  const o = i.order, n = esc(o.number);
  return `<article class="card" data-id="${esc(i.id)}" aria-label="Order ${n}" tabindex="-1">
    <header><div><strong>${n}</strong> \u00b7 ${esc(o.name || 'No name')} \u00b7 ${esc(o.city || 'no city')}</div><span class="status status--${i.status}">${i.status}</span></header>
    <p class="meta">${rs(o.total)} \u00b7 ${o.cod ? 'cash on delivery' : 'prepaid'} \u00b7 ${esc(o.phone || o.rawPhone || 'no phone')}</p>
    <div class="risk risk--${i.risk.band}"><span class="score">${i.risk.score}</span><div><b>${i.risk.band} risk</b><br><span>${esc(i.nextStep)}</span></div></div>
    ${i.risk.reasons.length ? `<ul class="reasons">${i.risk.reasons.map((r) => `<li><b>+${r.points}</b> ${esc(r.why)}</li>`).join('')}</ul>` : '<p class="reasons ok">No warning signs.</p>'}
    <details><summary>Message to the customer (English)</summary><pre>${esc(i.message.en)}</pre></details>
    <details><summary>Message to the customer (Urdu)</summary><pre dir="rtl" lang="ur">${esc(i.message.ur)}</pre></details>
    <div class="do">${i.status === 'waiting'
    ? `<button class="btn btn--go" type="button" data-do="approved">Approve<span hidden> ${n}</span></button><button class="btn" type="button" data-do="rejected">Reject</button>`
    : i.gone ? '<p class="note">On the courier sheet.</p>' : '<button class="btn" type="button" data-do="waiting">Undo</button>'}</div>
  </article>`;
}

const box = (i) => `<button class="box box--${i.risk.band}" type="button" data-box="${esc(i.id)}" aria-label="Order ${esc(i.order.number)}, ${i.risk.band} risk, ${i.risk.score} points"><span>${esc(i.order.number)}</span><b>${i.risk.score}</b></button>`;

/** Puts each carton in its lane and slides the ones that changed place. */
function belt() {
  const was = new Map([...document.querySelectorAll('[data-box]')].map((b) => [b.dataset.box, b.getBoundingClientRect()]));
  const had = document.activeElement?.dataset?.box;
  for (const s of ['waiting', 'approved', 'rejected']) $(`lane-${s}`).innerHTML = queue.filter((i) => i.status === s && !i.gone).reverse().map(box).join('');
  if (had) document.querySelector(`[data-box="${CSS.escape(had)}"]`)?.focus({ preventScroll: true });
  if (still.matches) return;
  document.querySelectorAll('[data-box]').forEach((b) => {
    const now = b.getBoundingClientRect(), old = was.get(b.dataset.box);
    const x = old ? old.left - now.left : -Math.min(260, now.left), y = old ? old.top - now.top : 0;
    if (Math.abs(x) + Math.abs(y) > 2) b.animate([{ transform: `translate(${x}px,${y}px)`, opacity: old ? 1 : 0 }, { transform: 'none', opacity: 1 }], { duration: old ? 520 : 420, easing: 'cubic-bezier(.3,.7,.3,1)' });
  });
}

function draw(focusId) {
  belt();
  const count = (s) => queue.filter((i) => i.status === s).length;
  $('tiles').innerHTML = [[count('waiting'), 'waiting for a yes'], [count('approved'), 'approved'], [count('rejected'), 'rejected'], [queue.filter((i) => i.risk.band === 'high').length, 'high risk']]
    .map(([n, t]) => `<div class="tile"><b>${n}</b>${t}</div>`).join('');
  $('orders').innerHTML = queue.map(card).join('');
  $('log').innerHTML = log.slice(0, 14).map((l) => `<tr><td>${l.at.toLocaleTimeString('en-GB')}</td><td>${esc(l.step)}</td><td class="${l.outcome}">${l.outcome}</td><td>${esc(l.order)}</td><td>${esc(l.detail)}</td></tr>`).join('');
  if (focusId) { const b = $('orders').querySelector(`[data-id="${CSS.escape(focusId)}"] button[data-do]`); if (b) b.focus({ preventScroll: true }); }
}

function reset() { queue = []; log = []; next = 2001; more = 0; ORDERS.forEach(add); queue.reverse(); draw(); }

$('orders').addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]'); if (!b) return;
  const id = b.closest('[data-id]').dataset.id, item = queue.find((i) => i.id === id);
  item.status = b.dataset.do;
  const said = { approved: 'approved', rejected: 'rejected', waiting: 'back to waiting' }[item.status];
  note({ approved: 'approve', rejected: 'reject', waiting: 'undo' }[item.status], 'ran', item.order.number, said);
  $('say').textContent = `Order ${item.order.number}: ${said}.`;
  if (item.status === 'approved') { $('gate').classList.add('up'); setTimeout(() => $('gate').classList.remove('up'), 700); }
  draw(id);
});

/** Shows the card that belongs to an order. */
function show(id) {
  const c = $('orders').querySelector(`[data-id="${CSS.escape(id)}"]`); if (!c) return;
  document.querySelectorAll('.picked').forEach((x) => x.classList.remove('picked'));
  c.classList.add('picked');
  c.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' }); c.focus({ preventScroll: true });
}
$('belt').addEventListener('click', (e) => { const b = e.target.closest('[data-box]'); if (b) show(b.dataset.box); });

$('more').addEventListener('click', () => {
  const [name, phone, address1, city, cart, total, count] = MORE[more++ % MORE.length], id = next++;
  const item = add({
    id, name: `#${id}`, created_at: new Date().toISOString(), gateway: 'Cash on Delivery (COD)', total_price: String(total),
    customer: { first_name: name, orders_count: count }, shipping_address: { first_name: name, address1, city, phone },
    note_attributes: [{ name: 'Delivery city', value: cart }], line_items: [{ sku: 'SAMPLE', title: 'Sample item', quantity: 1, price: String(total) }],
  });
  $('say').textContent = `Order ${item.order.number} came in: ${item.risk.band} risk, ${item.risk.score} points.`;
  draw();
});

$('try').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.target), v = (k) => String(f.get(k) || '').trim(), id = next++;
  const item = add({
    id, name: `#${id}`, created_at: new Date().toISOString(), gateway: 'Cash on Delivery (COD)', total_price: v('total').replace(/[^\d.]/g, ''),
    customer: { first_name: v('name'), last_name: '', orders_count: f.get('first') ? 1 : 3 },
    shipping_address: { first_name: v('name'), address1: v('address'), city: v('city'), phone: v('phone') },
    note_attributes: v('cart') ? [{ name: 'Delivery city', value: v('cart') }] : [],
    line_items: [{ sku: 'SAMPLE', title: 'Sample item', quantity: 1, price: v('total').replace(/[^\d.]/g, '') }],
  });
  $('say').textContent = `Order ${item.order.number}: ${item.risk.band} risk, ${item.risk.score} points.`;
  draw();
  show(item.id);
});

$('sheet').addEventListener('click', () => {
  const yes = queue.filter((i) => i.status === 'approved' && !i.gone);
  queue.filter((i) => i.status === 'waiting').forEach((i) => note('courier sheet', 'refused', i.order.number, 'waiting for a yes'));
  yes.forEach((i) => note('courier sheet', 'ran', i.order.number, i.order.cod ? `collect ${rs(i.order.total)}` : 'already paid, collect nothing'));
  $('say').textContent = yes.length ? `Courier sheet made with ${yes.length} approved ${yes.length === 1 ? 'order' : 'orders'}.` : 'The courier waits: approve an order first.';
  if (!yes.length) return draw();
  const t = $('truck'), away = () => {
    yes.forEach((i) => { i.gone = true; }); draw();
    t.classList.replace('gone', 'back'); void t.offsetWidth; t.classList.remove('back');
  };
  if (still.matches) away(); else { t.classList.add('gone'); setTimeout(away, 850); }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + toCSV([COURIER_COLUMNS, ...yes.map(courierRow)])], { type: 'text/csv' }));
  a.download = 'sample-courier-sheet.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$('again').addEventListener('click', () => { reset(); $('say').textContent = 'Started again with the five sample orders.'; });
reset();
