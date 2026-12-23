import {index, integer, sqliteTable, text} from 'drizzle-orm/sqlite-core';

export const cafe=sqliteTable("cafe",{
  id:integer("id").primaryKey(),
  revision:integer("revision").notNull(),
  settings:text("settings").notNull()
});

export const orders=sqliteTable("orders",{
  id:text("id").primaryKey(),
  receiptHash:text("receipt_hash").notNull().unique(),
  created:integer("created").notNull(),
  updated:integer("updated").notNull(),
  status:text("status").notNull(),
  customer:text("customer").notNull(),
  phone:text("phone").notNull(),
  service:text("service").notNull(),
  tableLabel:text("table_label").notNull(),
  notes:text("notes").notNull(),
  lines:text("lines").notNull(),
  total:integer("total"),
  destination:text("destination"),
  paymentRef:text("payment_ref"),
  paidAt:integer("paid_at"),
  refundRef:text("refund_ref"),
  area:text("area"),
  sharedPin:text("shared_pin"),
  deliveryAddress:text("delivery_address"),
  postcode:text("postcode"),
  deliveryFee:integer("delivery_fee"),
  paymentMethod:text("payment_method").notNull().default("online"),
  driverPin:text("driver_pin"),
  driverAt:integer("driver_at"),
  shareId:text("share_id"),
  shareUntil:integer("share_until")
},t=>[index("orders_status_updated").on(t.status,t.updated),index("orders_phone_created").on(t.phone,t.created)]);

export const requestBuckets=sqliteTable("request_buckets",{
  bucket:text("bucket").primaryKey(),
  hits:integer("hits").notNull(),
  expires:integer("expires").notNull()
},t=>[index("request_expiry").on(t.expires)]);
