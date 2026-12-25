// Reads a WhatsApp order message (English, Roman Urdu or Urdu) and returns what it found.
// Pure functions, no network: the same file runs in the browser and in the Node tests.
import { CATALOG, TYPE_WORDS, DELIVERY, OTHER_CITY, FREE_DELIVERY_OVER } from './catalog.js';

const URDU_DIGITS = { '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
const NUMBER_WORDS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12,
  ek: 1, aik: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, panch: 5, paanch: 5, chay: 6, chhe: 6, che: 6,
  saat: 7, sat: 7, aath: 8, ath: 8, nau: 9, das: 10, barah: 12,
  'ایک': 1, 'دو': 2, 'تین': 3, 'چار': 4, 'پانچ': 5, 'چھ': 6, 'سات': 7, 'آٹھ': 8, 'نو': 9, 'دس': 10,
};
const SPEC_RE = /(\d+(?:\.\d+)?)\s*(kwh|kw|kva|va|ah|w|watt|watts)\b/g;
const PHONE_RE = /(?:\+92|0092|0)\s?3\d{2}[\s-]?\d{7}/;
const ADDRESS_WORDS = ['block', 'street', 'st.', 'gali', 'mohalla', 'muhalla', 'sector', 'phase', 'road', 'house', 'makan',
  'near', 'colony', 'town', 'society', 'plot', 'flat', 'chowk', 'bazar', 'bazaar', 'گلی', 'محلہ', 'مکان', 'روڈ', 'نزد', 'بلاک'];

export function normalise(text) {
  return String(text || '')
    .replace(/[۰-۹٠-٩]/g, (d) => URDU_DIGITS[d])
    .replace(/[‌‏‎]/g, '')
    .replace(/(\d)\s*k\s*w\s*h\b/gi, '$1kwh')
    .replace(/(\d)\s*k\s*v\s*a\b/gi, '$1kva')
    .replace(/(\d)\s*k\s*w\b/gi, '$1kw')
    .replace(/(\d)\s*a\s*h\b/gi, '$1ah')
    .replace(/(\d)\s*v\s*a\b/gi, '$1va')
    .replace(/(\d),(\d{3})/g, '$1$2');
}

function specKey(num, unit) {
  let n = Number(num);
  let u = unit.toLowerCase();
  if (u === 'watt' || u === 'watts') u = 'w';
  if (u === 'kva') { n *= 1000; u = 'va'; }
  return `${n}${u}`;
}

function hasWord(seg, word) {
  if (/[؀-ۿ]/.test(word)) return seg.includes(word);
  return new RegExp(`(^|[^a-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(s|es)?($|[^a-z0-9])`).test(seg);
}

function findQuantity(seg) {
  const cleaned = seg.replace(SPEC_RE, ' ').replace(PHONE_RE, ' ')
    .replace(/\b(bhej|bhejh|de|kar|send|bata|confirm|dikha)\s+do\b/g, ' ');
  const m = cleaned.match(/(?:^|[^\d.])(\d{1,3})\s*(?:x|pcs|pc|piece|pieces|nos|no|adad|عدد|qty)?(?![\d.])/i)
    || cleaned.match(/(?:x|qty|quantity)\s*[:=]?\s*(\d{1,3})/i);
  if (m) {
    const n = Number(m[1]);
    if (n > 0 && n <= 500) return n;
  }
  for (const [w, n] of Object.entries(NUMBER_WORDS)) if (hasWord(cleaned, w)) return n;
  return null;
}

function typesIn(seg) {
  const found = new Set();
  for (const [type, words] of Object.entries(TYPE_WORDS)) if (words.some((w) => hasWord(seg, w))) found.add(type);
  return found;
}

function matchProduct(seg) {
  const specs = [...seg.matchAll(SPEC_RE)].map((m) => specKey(m[1], m[2]));
  const types = typesIn(seg);
  // "battery" alone means tubular unless lithium is named.
  if (types.has('battery') && !types.has('lithium')) types.add('tubular');
  types.delete('battery');
  if (types.has('panel') && specs.some((s) => /kw$/.test(s))) types.delete('panel');

  const scored = CATALOG.map((p) => {
    let score = 0;
    if (types.has(p.type)) score += 3;
    if (p.spec && specs.includes(p.spec)) score += 6;
    return { p, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);

  if (!scored.length) return null;
  const top = scored[0];
  const sameTop = scored.filter((x) => x.score === top.score);
  if (top.score >= 6 || sameTop.length === 1) return { product: top.p, sure: true, specs };
  // Type named but no size: take the usual size and ask.
  const usual = sameTop.find((x) => x.p.usual) || top;
  return { product: usual.p, sure: false, specs, options: sameTop.map((x) => x.p.sku) };
}

function stripCity(seg, city) {
  if (!city) return seg.trim();
  let out = seg;
  for (const w of city.words) out = out.split(w).join(' ');
  return out.replace(/\s+/g, ' ').trim();
}

function titleCase(s) {
  return s.replace(/(^|\s)([a-z])/g, (m, sp, ch) => sp + ch.toUpperCase())
    .replace(/\b(Dha|Pechs|Gor|Wapda|Lda|Cda|Pwd|Gt)\b/g, (m) => m.toUpperCase());
}

export function findCity(text) {
  const low = text.toLowerCase();
  for (const d of DELIVERY) if (d.words.some((w) => hasWord(low, w))) return d;
  return null;
}

export function findPayment(low) {
  if (/(advance|bank|transfer|jazz\s?cash|easy\s?paisa|raast|ایڈوانس|بینک)/.test(low)) return 'Paid in advance';
  if (/(\bcod\b|cash on delivery|cash|نقد|کیش)/.test(low)) return 'Cash on delivery';
  return '';
}

export function parseOrder(raw) {
  const text = normalise(raw);
  const low = text.toLowerCase();
  const phoneMatch = low.match(PHONE_RE);
  const phone = phoneMatch ? phoneMatch[0].replace(/^(\+92|0092)\s?/, '0').replace(/[\s-]/g, '').replace(/^(\d{4})(\d{7})$/, '$1-$2') : '';
  const nameMatch = text.match(/(?:name|naam|نام)\s*[:\-]?\s*([A-Za-z؀-ۿ][A-Za-z؀-ۿ .]{1,28}?)(?=\s*(?:[,،۔\n]|$|\d|phone|ph|mob|number|نمبر))/i);
  const city = findCity(low);

  const segments = low
    .split(/\n|,|;|\+|&|\.\s|\.$|۔|\band\b|\baur\b|\bor\b|\bsath\b|\bsaath\b|\bbhi\b|اور|،/)
    .map((s) => s.trim())
    .filter(Boolean);

  const lines = [];
  const notes = [];
  const addressParts = [];
  for (const seg of segments) {
    const match = matchProduct(seg);
    if (match) {
      const qty = findQuantity(seg) || 1;
      const existing = lines.find((l) => l.sku === match.product.sku);
      if (existing) existing.qty += qty;
      else lines.push({ sku: match.product.sku, qty, sure: match.sure, options: match.options || null, heard: seg });
      continue;
    }
    if (ADDRESS_WORDS.some((w) => hasWord(seg, w))) { addressParts.push(stripCity(seg, city)); continue; }
    if (city && city.words.some((w) => hasWord(seg, w))) {
      // "gulberg lahore": keep the area name as part of the address.
      const area = stripCity(seg, city).replace(/\b(mein|me|main|to|tak|city|shehar)\b/g, '').trim();
      if (area && !findPayment(area) && !PHONE_RE.test(area) && !/(name|naam|نام)/.test(area)) addressParts.push(area);
      continue;
    }
    const isGreeting = (/^(assalam|salam|aoa|hi|hello|ji|jee|bhai|sir)\b/.test(seg) || /^(السلام|سلام)/.test(seg)) && seg.length < 40;
    const isKnown = (city && city.words.some((w) => hasWord(seg, w))) || PHONE_RE.test(seg) || findPayment(seg)
      || /(name|naam|نام)\s*[:\-]?/.test(seg) || /^(chahiye|chahye|chaiye|bhej do|send|please|plz|thanks|shukriya)/.test(seg);
    if (!isGreeting && !isKnown && seg.length > 2) notes.push(seg);
  }

  return {
    name: nameMatch ? nameMatch[1].trim() : '',
    phone,
    city: city ? city.city : '',
    address: addressParts.filter(Boolean).map(titleCase).join(', '),
    payment: findPayment(low) || 'Cash on delivery',
    lines,
    notes,
  };
}

export function product(sku) {
  return CATALOG.find((p) => p.sku === sku) || null;
}

/** Stock check for one line: ok, short (some in stock) or out, with an in-stock alternative of the same type. */
export function stockCheck(line) {
  const p = product(line.sku);
  if (!p) return { status: 'unknown' };
  if (p.stock >= line.qty) return { status: 'ok', stock: p.stock };
  const alt = CATALOG.filter((x) => x.type === p.type && x.sku !== p.sku && x.stock >= line.qty)
    .sort((a, b) => Math.abs(a.price - p.price) - Math.abs(b.price - p.price))[0];
  return { status: p.stock > 0 ? 'short' : 'out', stock: p.stock, alternative: alt ? alt.sku : null };
}

export function deliveryFor(cityName) {
  return DELIVERY.find((d) => d.city === cityName) || OTHER_CITY;
}

/** Bill totals in rupees. Lines carry sku, qty, and an optional per-unit discount. */
export function billTotals(lines, cityName) {
  const rows = lines.map((l) => {
    const p = product(l.sku);
    const unit = p ? p.price : 0;
    const discount = Math.max(0, Number(l.discount) || 0);
    return { ...l, name: p ? p.name : l.sku, unit, discount, amount: Math.max(0, (unit - discount) * l.qty) };
  });
  const subtotal = rows.reduce((s, r) => s + r.amount, 0);
  const d = deliveryFor(cityName);
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_OVER ? 0 : d.charge;
  return { rows, subtotal, delivery, total: subtotal + delivery, days: d.days };
}

export function rupees(n) {
  return 'Rs ' + Math.round(n).toLocaleString('en-PK');
}

/** Confirmation reply to paste into WhatsApp. Nothing is sent by the app. */
export function replyText(order, totals, lang = 'en') {
  const items = totals.rows.map((r) => `- ${r.qty} x ${r.name}: ${rupees(r.amount)}`).join('\n');
  const city = order.city || (lang === 'ur' ? 'آپ کا شہر' : 'your city');
  const del = totals.delivery === 0 ? (lang === 'ur' ? 'مفت' : 'free') : rupees(totals.delivery);
  if (lang === 'ur') {
    return [
      `السلام علیکم${order.name ? ' ' + order.name : ''}، آرڈر کا شکریہ:`,
      items,
      `${city} تک ڈیلیوری: ${del}، ${totals.days} دن`,
      `کل رقم: ${rupees(totals.total)} (${order.payment === 'Paid in advance' ? 'ایڈوانس ادائیگی' : 'کیش آن ڈیلیوری'})`,
      'تصدیق کے لیے YES لکھ دیں۔ تصدیق کے بعد 24 گھنٹے میں روانگی۔',
    ].join('\n');
  }
  return [
    `Assalam o Alaikum${order.name ? ' ' + order.name : ''}, thank you for your order:`,
    items,
    `Delivery to ${city}: ${del}, ${totals.days} days`,
    `Total: ${rupees(totals.total)} (${order.payment.toLowerCase()})`,
    'Please reply YES to confirm. We ship within 24 hours of your yes.',
  ].join('\n');
}

/** Draft in the shape of Penguin's BillingRequest. Money in paisa as strings (Penguin uses bigint). */
export function penguinDraft(order, totals) {
  return {
    _note: 'Draft from the WhatsApp order helper. productId holds demo SKUs: map them to Penguin product ids before posting.',
    invoiceType: 'CASH_WALKIN',
    partyId: null,
    customerDetails: { name: order.name || '', phone: order.phone || '', address: [order.address, order.city].filter(Boolean).join(', ') },
    comment: `WhatsApp order, ${order.payment}. Delivery ${rupees(totals.delivery)} to ${order.city || 'city not given'}.`,
    lines: totals.rows.map((r) => ({
      productId: r.sku, qty: r.qty, unitPrice: String(r.unit * 100), ...(r.discount ? { discount: String(r.discount * 100 * r.qty) } : {}),
    })),
    cashReceived: '0',
  };
}
