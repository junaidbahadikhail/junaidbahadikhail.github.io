// Five made-up orders, in the shape Shopify sends them.
export const ORDERS = [
 {
  "id": 1001,
  "name": "#1001",
  "created_at": "2026-11-30T10:05:00+05:00",
  "gateway": "Cash on Delivery (COD)",
  "total_price": "58750.00",
  "customer": {
   "first_name": "Ali",
   "last_name": "Raza",
   "orders_count": 3
  },
  "shipping_address": {
   "first_name": "Ali",
   "last_name": "Raza",
   "address1": "House 12, Street 5, Gulberg III",
   "city": "Lahore",
   "phone": "0300 0000001"
  },
  "note_attributes": [
   {
    "name": "Delivery city",
    "value": "Lahore"
   }
  ],
  "note": "Call before coming, gate is blue",
  "line_items": [
   {
    "sku": "T200",
    "title": "Tubular battery 200Ah",
    "quantity": 1,
    "price": "58500.00"
   }
  ]
 },
 {
  "id": 1002,
  "name": "#1002",
  "created_at": "2026-11-30T10:40:00+05:00",
  "gateway": "Cash on Delivery (COD)",
  "total_price": "352000.00",
  "customer": {
   "first_name": "Kamran",
   "last_name": "",
   "orders_count": 1
  },
  "shipping_address": {
   "first_name": "Kamran",
   "address1": "Saddar",
   "city": "Karachi",
   "phone": "12345"
  },
  "note_attributes": [
   {
    "name": "Delivery city",
    "value": "Hyderabad"
   }
  ],
  "note": "",
  "line_items": [
   {
    "sku": "I60",
    "title": "Hybrid solar inverter 6 kW",
    "quantity": 1,
    "price": "168000.00"
   },
   {
    "sku": "P585",
    "title": "Solar panel 585 W",
    "quantity": 8,
    "price": "21500.00"
   },
   {
    "sku": "M04",
    "title": "Mounting structure, 4 panels",
    "quantity": 1,
    "price": "12000.00"
   }
  ]
 },
 {
  "id": 1003,
  "name": "#1003",
  "created_at": "2026-11-30T11:15:00+05:00",
  "gateway": "Cash on Delivery (COD)",
  "total_price": "25200.00",
  "customer": {
   "first_name": "Sana",
   "last_name": "Iqbal",
   "orders_count": 0
  },
  "shipping_address": {
   "first_name": "Sana",
   "last_name": "Iqbal",
   "address1": "Flat 4, Block C, Satellite Town",
   "city": "Rawalpindi",
   "phone": "+92 345 0000002"
  },
  "note_attributes": [
   {
    "name": "Delivery city",
    "value": "Rawalpindi"
   }
  ],
  "note": "",
  "line_items": [
   {
    "sku": "U12",
    "title": "UPS 1,200 VA pure sine",
    "quantity": 1,
    "price": "24900.00"
   }
  ]
 },
 {
  "id": 1004,
  "name": "#1004",
  "created_at": "2026-11-30T12:02:00+05:00",
  "gateway": "Cash on Delivery (COD)",
  "total_price": "6950.00",
  "customer": {
   "first_name": "Sana",
   "last_name": "Iqbal",
   "orders_count": 1
  },
  "shipping_address": {
   "first_name": "Sana",
   "last_name": "Iqbal",
   "address1": "Flat 4, Block C, Satellite Town",
   "city": "Rawalpindi",
   "phone": "0345-0000002"
  },
  "note_attributes": [
   {
    "name": "Delivery city",
    "value": "Rawalpindi"
   }
  ],
  "note": "Same address as my last order",
  "line_items": [
   {
    "sku": "K01",
    "title": "Battery stand and cable kit",
    "quantity": 1,
    "price": "6500.00"
   }
  ]
 },
 {
  "id": 1005,
  "name": "#1005",
  "created_at": "2026-11-30T12:30:00+05:00",
  "gateway": "Bank Deposit",
  "total_price": "145000.00",
  "customer": {
   "first_name": "Usman",
   "last_name": "Tariq",
   "orders_count": 5
  },
  "shipping_address": {
   "first_name": "Usman",
   "last_name": "Tariq",
   "address1": "Plot 88, Sector F-10/2",
   "city": "Islamabad",
   "phone": "0333-0000004"
  },
  "note_attributes": [
   {
    "name": "Delivery city",
    "value": "Islamabad"
   }
  ],
  "note": "",
  "line_items": [
   {
    "sku": "L25",
    "title": "Lithium battery 2.5 kWh",
    "quantity": 1,
    "price": "145000.00"
   }
  ]
 }
];
