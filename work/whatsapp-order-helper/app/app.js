import { CATALOG, DELIVERY, OTHER_CITY } from './catalog.js';
import { parseOrder, stockCheck, billTotals, replyText, penguinDraft, rupees, product } from './parser.js';

const SAMPLES = [
  'AoA bhai, 2 tubular battery 200ah aur 1 inverter 3.2kw chahiye. 4 plates bhi. House 12, street 5, Gulberg Lahore. Naam: Ali Raza, 0300-0000001. COD',
  'Hi, please send:\n6 x tubular battery 200Ah\n1 hybrid inverter 6kw\nsurge protector\nKarachi, DHA phase 6\nbank transfer',
  'السلام علیکم، ۲ ٹیوبلر بیٹری ۱۸۵ah اور ایک انورٹر ۴.۲kw چاہیے۔ نام: سارہ، ملتان، کیش',
];

const $ = (id) => document.getElementById(id);
const state = { order: null, lines: [] };

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function fillCities() {
  const opts = DELIVERY.map((d) => d.city).concat([OTHER_CITY.city]);
  $('f-city').innerHTML = '<option value="">Not given</option>' + opts.map((c) => `<option>${c}</option>`).join('');
}

function readOrder() {
  const text = $('msg').value.trim();
  if (!text) { $('msg').focus(); return; }
  const o = parseOrder(text);
  state.order = o;
  state.lines = o.lines.map((l) => ({ ...l, discount: 0 }));
  $('f-name').value = o.name;
  $('f-phone').value = o.phone;
  $('f-city').value = o.city || '';
  $('f-pay').value = o.payment;
  $('f-address').value = o.address;
  $('check').hidden = false;
  $('billbox').hidden = false;
  render();
  $('check').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function currentOrder() {
  return {
    name: $('f-name').value.trim(), phone: $('f-phone').value.trim(), city: $('f-city').value,
    address: $('f-address').value.trim(), payment: $('f-pay').value, notes: state.order ? state.order.notes : [],
  };
}

function renderFlags(order) {
  const flags = [];
  if (!state.lines.length) flags.push(['bad', 'No items found. Add them with "+ Add item".']);
  for (const l of state.lines) {
    if (l.sure === false && l.options) {
      const names = l.options.map((s) => product(s).name).join(', ');
      flags.push(['', `Size not given for "${l.heard}". Picked ${product(l.sku).name}; options: ${names}.`]);
    }
  }
  for (const l of state.lines) {
    const sc = stockCheck(l);
    const p = product(l.sku);
    if (sc.status === 'out') flags.push(['bad', `${p.name} is out of stock. ${sc.alternative ? 'Offer ' + product(sc.alternative).name + ', or remove it.' : 'Remove it or tell the customer the wait.'}`]);
    if (sc.status === 'short') flags.push(['bad', `Only ${sc.stock} of ${p.name} in stock, the order asks for ${l.qty}.`]);
  }
  if (!order.city) flags.push(['', 'City not found: delivery uses the "other city" rate. Pick the city.']);
  if (!order.phone) flags.push(['', 'No phone number in the message.']);
  for (const n of order.notes) flags.push(['', `Not read as an item: "${n}"`]);
  $('flags').innerHTML = flags.map(([k, t]) => `<p class="flag${k ? ' flag--' + k : ''}">${esc(t)}</p>`).join('');
}

function renderLines() {
  $('lines').innerHTML = state.lines.map((l, i) => {
    const sc = stockCheck(l);
    let badge = `<span class="badge badge--ok">In stock (${sc.stock})</span>`;
    if (sc.status === 'short') badge = `<span class="badge badge--short">Only ${sc.stock}</span>`;
    if (sc.status === 'out') badge = '<span class="badge badge--out">Out of stock</span>';
    const alt = sc.alternative && sc.status !== 'ok'
      ? `<button class="linkish" type="button" data-alt="${i}" data-sku="${sc.alternative}">Use ${esc(product(sc.alternative).name)}</button>` : '';
    const options = CATALOG.map((p) => `<option value="${p.sku}"${p.sku === l.sku ? ' selected' : ''}>${esc(p.name)} · ${rupees(p.price)}</option>`).join('');
    return `<tr>
      <td><label class="visually-hidden" for="item-${i}">Item ${i + 1}</label><select id="item-${i}" data-i="${i}" data-k="sku">${options}</select></td>
      <td><label class="visually-hidden" for="qty-${i}">Quantity</label><input id="qty-${i}" type="number" min="1" max="500" value="${l.qty}" data-i="${i}" data-k="qty"></td>
      <td><label class="visually-hidden" for="off-${i}">Discount per unit</label><input id="off-${i}" type="number" min="0" step="100" value="${l.discount || 0}" data-i="${i}" data-k="discount"></td>
      <td>${badge}${alt}</td>
      <td><button class="x" type="button" data-del="${i}" aria-label="Remove item ${i + 1}">&times;</button></td>
    </tr>`;
  }).join('');
}

function renderBill(order) {
  const t = billTotals(state.lines, order.city);
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const rows = t.rows.map((r) => `<tr><td>${esc(r.name)}${r.discount ? `<br><span class="muted small">less ${rupees(r.discount)} each</span>` : ''}</td>
    <td class="num">${r.qty}</td><td class="num">${rupees(r.unit)}</td><td class="num">${rupees(r.amount)}</td></tr>`).join('');
  $('bill').innerHTML = `
    <div class="bill__head">
      <div><strong>Jugnu Power</strong><br><span class="muted small">Draft bill, not posted · ${today}</span></div>
      <div class="small">${esc(order.name || 'Customer name')}<br>${esc(order.phone || 'Phone')}<br>${esc([order.address, order.city].filter(Boolean).join(', ') || 'Address')}</div>
    </div>
    <table>
      <thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="4" class="muted">No items yet</td></tr>'}</tbody>
      <tfoot>
        <tr><td colspan="3">Subtotal</td><td class="num">${rupees(t.subtotal)}</td></tr>
        <tr><td colspan="3">Delivery to ${esc(order.city || 'other city')} (${t.days} days)</td><td class="num">${t.delivery ? rupees(t.delivery) : 'Free'}</td></tr>
        <tr><td colspan="3">Total · ${esc(order.payment)}</td><td class="num">${rupees(t.total)}</td></tr>
      </tfoot>
    </table>`;
  $('reply').textContent = replyText(order, t, 'en');
  return t;
}

function render() {
  const order = currentOrder();
  renderFlags(order);
  renderLines();
  renderBill(order);
}

async function copy(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    $('status').textContent = `${label} copied. Paste it in WhatsApp and send it yourself.`;
  } catch {
    $('reply').textContent = text;
    document.querySelector('.reply-preview').open = true;
    $('status').textContent = 'Copy is blocked here: select the text below and copy it.';
  }
}

function download(name, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const DRAFTS_KEY = 'orderHelper.drafts';
function loadDrafts() {
  try { return JSON.parse(localStorage.getItem(DRAFTS_KEY) || '[]'); } catch { return []; }
}
function saveDrafts(list) {
  try { localStorage.setItem(DRAFTS_KEY, JSON.stringify(list.slice(0, 20))); return true; } catch { return false; }
}
function renderDrafts() {
  const list = loadDrafts();
  $('draftsbox').hidden = list.length === 0;
  $('drafts').innerHTML = list.map((d, i) => `<li><span>${esc(d.order.name || 'No name')} · ${esc(d.order.city || 'no city')} · ${rupees(d.total)}<br><span class="muted small">${esc(d.when)}</span></span>
    <button class="btn btn--ghost" type="button" data-open="${i}">Open</button></li>`).join('');
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.id === 'read') readOrder();
  if (t.dataset.sample) { $('msg').value = SAMPLES[Number(t.dataset.sample)]; readOrder(); }
  if (t.id === 'add') { state.lines.push({ sku: CATALOG[0].sku, qty: 1, discount: 0, sure: true }); render(); }
  if (t.dataset.del) { state.lines.splice(Number(t.dataset.del), 1); render(); }
  if (t.dataset.alt) { const l = state.lines[Number(t.dataset.alt)]; l.sku = t.dataset.sku; l.sure = true; l.options = null; render(); }
  if (t.dataset.copy) {
    const order = currentOrder();
    const totals = billTotals(state.lines, order.city);
    copy(replyText(order, totals, t.dataset.copy), t.dataset.copy === 'ur' ? 'Urdu reply' : 'Reply');
  }
  if (t.id === 'json') {
    const order = currentOrder();
    download(`penguin-draft-${Date.now()}.json`, penguinDraft(order, billTotals(state.lines, order.city)));
    $('status').textContent = 'Penguin draft saved to Downloads. It is a draft: post it in Penguin after checking.';
  }
  if (t.id === 'print') window.print();
  if (t.id === 'save') {
    const order = currentOrder();
    const totals = billTotals(state.lines, order.city);
    const list = loadDrafts();
    list.unshift({ when: new Date().toLocaleString('en-GB'), order, lines: state.lines, total: totals.total, message: $('msg').value });
    $('status').textContent = saveDrafts(list) ? 'Draft saved on this device.' : 'Could not save here (private window?).';
    renderDrafts();
  }
  if (t.dataset.open) {
    const d = loadDrafts()[Number(t.dataset.open)];
    if (!d) return;
    $('msg').value = d.message || '';
    state.order = { ...d.order };
    state.lines = d.lines.map((l) => ({ ...l }));
    $('f-name').value = d.order.name; $('f-phone').value = d.order.phone; $('f-city').value = d.order.city;
    $('f-address').value = d.order.address; $('f-pay').value = d.order.payment;
    $('check').hidden = false; $('billbox').hidden = false;
    render();
  }
});

document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.i !== undefined) {
    const l = state.lines[Number(el.dataset.i)];
    if (el.dataset.k === 'sku') { l.sku = el.value; l.sure = true; l.options = null; }
    if (el.dataset.k === 'qty') l.qty = Math.max(1, parseInt(el.value, 10) || 1);
    if (el.dataset.k === 'discount') l.discount = Math.max(0, parseInt(el.value, 10) || 0);
    if (el.dataset.k === 'sku') render(); else { renderFlags(currentOrder()); renderBill(currentOrder()); }
    return;
  }
  if (el.closest('#check')) render();
});

fillCities();
renderDrafts();
const params = new URLSearchParams(location.search);
if (params.has('sample')) { $('msg').value = SAMPLES[Number(params.get('sample')) || 0]; readOrder(); }
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
