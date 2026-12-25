// Demo catalogue and delivery table. Made-up brands, prices and stock (the same shop as the Shopify sample).
// "type" groups items that a customer names with the same word; "spec" is the size that tells them apart.

export const CATALOG = [
  { sku: 'T185', name: 'Tubular battery 185Ah', type: 'tubular', spec: '185ah', price: 52900, stock: 9 },
  { sku: 'T200', name: 'Tubular battery 200Ah', type: 'tubular', spec: '200ah', price: 58500, stock: 4, usual: true },
  { sku: 'T235', name: 'Tubular battery 235Ah', type: 'tubular', spec: '235ah', price: 66800, stock: 0 },
  { sku: 'L25', name: 'Lithium battery 2.5 kWh', type: 'lithium', spec: '2.5kwh', price: 145000, stock: 6, usual: true },
  { sku: 'L50', name: 'Lithium battery 5 kWh', type: 'lithium', spec: '5kwh', price: 268000, stock: 3 },
  { sku: 'I32', name: 'Hybrid solar inverter 3.2 kW', type: 'inverter', spec: '3.2kw', price: 98000, stock: 7, usual: true },
  { sku: 'I42', name: 'Hybrid solar inverter 4.2 kW', type: 'inverter', spec: '4.2kw', price: 118000, stock: 5 },
  { sku: 'I60', name: 'Hybrid solar inverter 6 kW', type: 'inverter', spec: '6kw', price: 168000, stock: 2 },
  { sku: 'P585', name: 'Solar panel 585 W', type: 'panel', spec: '585w', price: 21500, stock: 120, usual: true },
  { sku: 'U12', name: 'UPS 1,200 VA pure sine', type: 'ups', spec: '1200va', price: 24900, stock: 11, usual: true },
  { sku: 'K01', name: 'Battery stand and cable kit', type: 'kit', spec: '', price: 6500, stock: 30, usual: true },
  { sku: 'S01', name: 'DC surge protector 1000 V', type: 'surge', spec: '', price: 3200, stock: 0, usual: true },
  { sku: 'M04', name: 'Mounting structure, 4 panels', type: 'structure', spec: '', price: 18500, stock: 14, usual: true },
];

// Words people use for each type, in English, Roman Urdu and Urdu script.
export const TYPE_WORDS = {
  tubular: ['tubular', 'tubeler', 'tublar', 'ٹیوبلر'],
  lithium: ['lithium', 'lithum', 'lithiam', 'lifepo4', 'لیتھیم'],
  battery: ['battery', 'batteries', 'batri', 'betri', 'bateri', 'battry', 'بیٹری', 'بیٹریاں'],
  inverter: ['inverter', 'invertor', 'inverters', 'انورٹر'],
  panel: ['panel', 'panels', 'plate', 'plates', 'پلیٹ', 'پلیٹیں', 'پینل'],
  ups: ['ups', 'یو پی ایس'],
  kit: ['stand', 'rack', 'cable', 'cables', 'kit', 'اسٹینڈ'],
  surge: ['surge', 'spd', 'protector'],
  structure: ['structure', 'frame', 'mounting', 'سٹرکچر', 'اسٹرکچر'],
};

export const DELIVERY = [
  { city: 'Lahore', words: ['lahore', 'lhr', 'لاہور'], charge: 250, days: '1-2' },
  { city: 'Karachi', words: ['karachi', 'khi', 'کراچی'], charge: 350, days: '2-3' },
  { city: 'Islamabad', words: ['islamabad', 'isb', 'اسلام آباد'], charge: 300, days: '2-3' },
  { city: 'Rawalpindi', words: ['rawalpindi', 'pindi', 'rwp', 'راولپنڈی', 'پنڈی'], charge: 300, days: '2-3' },
  { city: 'Faisalabad', words: ['faisalabad', 'fsd', 'فیصل آباد'], charge: 300, days: '2-3' },
  { city: 'Multan', words: ['multan', 'ملتان'], charge: 350, days: '2-4' },
  { city: 'Peshawar', words: ['peshawar', 'پشاور'], charge: 350, days: '3-4' },
  { city: 'Gujranwala', words: ['gujranwala', 'گوجرانوالہ'], charge: 450, days: '3-5' },
  { city: 'Sialkot', words: ['sialkot', 'سیالکوٹ'], charge: 450, days: '3-5' },
];
export const OTHER_CITY = { city: 'Other city', charge: 450, days: '3-5' };
export const FREE_DELIVERY_OVER = 50000;
