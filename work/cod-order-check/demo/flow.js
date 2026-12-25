// COD order confirmation flow: the steps as pure functions (no network, no sending).
// Input is a Shopify "orders/create" webhook body. Output is a queue item that waits for a person's yes.

const MOBILE_RE = /^(?:\+92|0092|92|0)?(3\d{2})[\s-]?(\d{7})$/;
const HIGH_VALUE_RS = 100000;

export function normalisePhone(raw) {
  const m = String(raw || '').replace(/[\s()-]/g, '').match(MOBILE_RE);
  return m ? `0${m[1]}-${m[2]}` : '';
}

function rupees(n) {
  return 'Rs ' + Math.round(Number(n) || 0).toLocaleString('en-PK');
}

function attr(order, name) {
  const a = (order.note_attributes || []).find((x) => x.name === name);
  return a ? String(a.value || '').trim() : '';
}

/** Turns the webhook body into the fields the flow uses. */
export function readOrder(body) {
  const ship = body.shipping_address || {};
  const cust = body.customer || {};
  const phone = normalisePhone(ship.phone || body.phone || cust.phone);
  return {
    id: String(body.id),
    number: body.name || `#${body.order_number || body.id}`,
    createdAt: body.created_at,
    name: [ship.first_name || cust.first_name, ship.last_name || cust.last_name].filter(Boolean).join(' ').trim(),
    phone,
    rawPhone: ship.phone || body.phone || cust.phone || '',
    address: [ship.address1, ship.address2].filter(Boolean).join(', ').trim(),
    city: (ship.city || '').trim(),
    cartCity: attr(body, 'Delivery city'),
    total: Number(body.total_price) || 0,
    cod: /cash on delivery|cod/i.test(String(body.gateway || (body.payment_gateway_names || []).join(' '))),
    ordersCount: Number(cust.orders_count) || 0,
    note: body.note || '',
    lines: (body.line_items || []).map((l) => ({ sku: l.sku, title: l.title, qty: Number(l.quantity) || 1, price: Number(l.price) || 0 })),
  };
}

/**
 * Fake-order risk for cash on delivery. Each rule adds points and a plain reason.
 * history: earlier queue items, used to spot repeat unconfirmed orders from one phone.
 */
export function riskScore(o, history = []) {
  const reasons = [];
  const add = (points, why) => reasons.push({ points, why });
  if (!o.phone) add(40, `Phone "${o.rawPhone || 'none'}" is not a Pakistani mobile number`);
  if (o.cod && o.ordersCount <= 1) add(10, 'First order from this customer');
  if (o.cod && o.total > HIGH_VALUE_RS) add(20, `Cash on delivery over ${rupees(HIGH_VALUE_RS)}`);
  if (o.address.length < 15 || !/\d/.test(o.address)) add(15, 'Address is short or has no house or street number');
  if (o.cartCity && o.city && o.cartCity.toLowerCase() !== o.city.toLowerCase()) add(15, `City differs: cart says ${o.cartCity}, address says ${o.city}`);
  if (!o.name || o.name.length < 3 || /\d/.test(o.name)) add(15, 'Name is missing or looks made up');
  const day = 24 * 3600 * 1000;
  const repeat = history.filter((h) => h.order.phone && h.order.phone === o.phone && h.order.id !== o.id
    && ['waiting', 'approved'].includes(h.status) && Math.abs(new Date(h.order.createdAt) - new Date(o.createdAt)) < day);
  if (o.phone && repeat.length) add(25, `Same phone placed ${repeat.map((r) => r.order.number).join(', ')} in the last 24 hours`);
  const score = Math.min(100, reasons.reduce((s, r) => s + r.points, 0));
  const band = score >= 50 ? 'high' : score >= 25 ? 'medium' : 'low';
  return { score, band, reasons };
}

const NEXT_STEP = {
  low: 'Send the confirmation. Ship on the customer\'s YES.',
  medium: 'Call the customer first, then send the confirmation.',
  high: 'Ask for a delivery advance before shipping, or cancel.',
  prepaid: 'Paid already. Check the payment arrived, then confirm the delivery day.',
};

/** WhatsApp confirmation text. Drafted only: a person sends it after approving. */
export function confirmationMessage(o, risk, lang = 'en', advanceRs = 2000) {
  const items = o.lines.map((l) => `- ${l.qty} x ${l.title}`).join('\n');
  if (lang === 'ur') {
    const ask = risk.band === 'high'
      ? `آرڈر بک کرنے کے لیے ${rupees(advanceRs)} ایڈوانس (بینک یا موبائل والٹ) بھیج دیں، باقی رقم ڈیلیوری پر۔`
      : o.cod ? 'تصدیق کے لیے YES لکھ دیں۔ تصدیق کے بعد 24 گھنٹے میں روانگی۔' : 'ادائیگی مل گئی، شکریہ۔ ڈیلیوری کا دن میسج کر دیں گے۔';
    return [`السلام علیکم ${o.name || ''}، آپ کا آرڈر ${o.number} ملا:`.replace('  ', ' '), items,
      `کل رقم: ${rupees(o.total)}، ${o.cod ? 'کیش آن ڈیلیوری' : 'ادائیگی ہو چکی'}`, `پتہ: ${[o.address, o.city].filter(Boolean).join('، ')}`, ask].join('\n');
  }
  const ask = risk.band === 'high'
    ? `To book it, please send a ${rupees(advanceRs)} delivery advance (bank or mobile wallet); the rest is paid on delivery.`
    : o.cod ? 'Please reply YES to confirm. We ship within 24 hours of your yes.' : 'Payment received, thank you. We will message you the delivery day.';
  return [`Assalam o Alaikum ${o.name || ''}, we received your order ${o.number}:`.replace('  ', ' '), items,
    `Total: ${rupees(o.total)}, ${o.cod ? 'cash on delivery' : 'paid'}`, `Address: ${[o.address, o.city].filter(Boolean).join(', ')}`, ask].join('\n');
}

/** Builds the queue item for one webhook body. Status starts at "waiting": nothing happens without a yes. */
export function intake(body, history = [], now = new Date()) {
  const order = readOrder(body);
  const risk = riskScore(order, history);
  return {
    id: `Q-${order.id}`,
    receivedAt: now.toISOString(),
    order,
    risk,
    nextStep: order.cod ? NEXT_STEP[risk.band] : NEXT_STEP.prepaid,
    message: { en: confirmationMessage(order, risk, 'en'), ur: confirmationMessage(order, risk, 'ur') },
    status: 'waiting',
    decidedAt: null,
    decisionNote: '',
  };
}

/** One row for a courier's bulk booking sheet (generic columns used by Pakistani couriers' CSV uploads). */
export const COURIER_COLUMNS = ['Order Ref', 'Consignee Name', 'Consignee Phone', 'Address', 'City', 'COD Amount', 'Pieces', 'Item Description', 'Special Instructions'];
export function courierRow(item) {
  const o = item.order;
  // Prepaid orders go out with nothing to collect.
  return [o.number, o.name, o.phone, o.address, o.city, o.cod ? Math.round(o.total) : 0, o.lines.reduce((s, l) => s + l.qty, 0),
    o.lines.map((l) => `${l.qty}x ${l.title}`).join('; '), o.note.replace(/\s+/g, ' ').slice(0, 120)];
}

export function toCSV(rows) {
  const cell = (v) => {
    let s = String(v ?? '');
    // A customer types the name, address and note. Excel runs a cell that starts with one of these, so it is made plain text.
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

/** Draft in the shape of Penguin's BillingRequest (money in paisa as strings). */
export function penguinDraft(item) {
  const o = item.order;
  return {
    _note: `Draft from the COD confirmation flow for Shopify order ${o.number}. Map SKUs to Penguin product ids before posting.`,
    invoiceType: 'CASH_WALKIN',
    partyId: null,
    customerDetails: { name: o.name, phone: o.phone, address: [o.address, o.city].filter(Boolean).join(', ') },
    comment: `Shopify ${o.number}, ${o.cod ? 'cash on delivery' : 'prepaid'}, confirmed ${item.decidedAt || ''}`.trim(),
    lines: o.lines.map((l) => ({ productId: l.sku, qty: l.qty, unitPrice: String(Math.round(l.price * 100)) })),
    cashReceived: '0',
  };
}
