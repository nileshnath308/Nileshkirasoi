import {listingUrl,type Provider} from './delivery';
import {validName,validArea,validDeliveryAddress,validPostcode,localPin,roundPin} from './location';
import {z} from 'zod';
import {byId,initialCafe,orderTotal,type Line,type Ticket,type Status,type Cafe} from './menu';

type Row=Omit<Ticket,'paidAt'|'retry'|'lines'|'deliveryFee'> & {delivery_address:string|null;postcode:string|null;delivery_fee:number|null;area:string|null;shared_pin:string|null;paid_at:number|null;payment_ref:string|null;refund_ref:string|null;lines:string;phone:string;customer:string;notes:string};
export class OrderError extends Error {
  constructor(message:string,public code=400){super(message)}
}
const phone = z.string().regex(/^[6-9]\d{9}$/);
const item = z.string().max(50).refine((id) => byId.has(id));
const receipt = z.string().uuid();
const revision = z.number().int().nonnegative();
const upi=z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{1,99}@[A-Za-z][A-Za-z0-9.-]{1,62}$/);
const link=z.string().trim().regex(/^https:\/\/rzp\.io\/(?:[a-zA-Z0-9_-]+\/){0,2}[a-zA-Z0-9_-]{3,100}\/?$/);
const reference=z.string().trim().regex(/^[a-zA-Z0-9_-]{8,64}$/);
const outlet=(key:Provider)=>z.string().trim().max(1200)
 .refine(value=>!value||!!listingUrl(key,value))
 .transform(value=>value?listingUrl(key,value):'');
const settings = z.object({
  zomato:outlet('zomato'),swiggy:outlet('swiggy'),
  name: z.string().trim().min(1).max(60),
  phone: z.union([z.literal(""), phone]),
  deliveryFee:z.number().int().min(0).max(9999),
  hours: z.string().trim().max(80),
  upi: z.union([z.literal(''),upi]),
  accepting: z.boolean(),
  prices: z.record(item, z.number().int().min(1).max(99999)),
  hidden: z.array(item).max(byId.size),
  revision
}).strict();
const submission = z.object({
  action: z.literal("submit"),
  key: receipt,
  revision,
  customer: z.string().trim().max(60).refine(validName),
  area:z.string().trim().max(64).refine(validArea),
  pin:z.object({
    consent:z.literal(true),lat:z.number().finite(),lng:z.number().finite(),accuracy:z.number().finite()
  }).strict().refine(localPin).optional(),
  phone,
  service:z.literal("delivery"),
  city:z.literal("Ahmedabad"),
  deliveryAddress:z.string().trim().max(200).refine(validDeliveryAddress),
  postcode:z.string().trim().refine(validPostcode),
  notes: z.string().trim().max(240),
  lines: z.array(z.object({ id: item, qty: z.number().int().min(1).max(20) }).strict()).min(1).max(byId.size)
}).strict();
const validate = z.discriminatedUnion("action", [
  submission,
  z.object({ action: z.literal("track"), keys: z.array(receipt).max(20) }).strict(),
  z.object({ action: z.literal("reply"), key: receipt, choice:z.enum(["report","cancel"]),ref:reference.optional(),updated: revision }).strict(),
  z.object({ action: z.literal("staffList") }).strict(),
  z.object({ action: z.literal("settings"), cafe: settings }).strict(),
  z.object({
    action: z.literal("advance"),
    id: z.string().regex(/^[A-F0-9]{8}$/),
    updated: revision,
    next:z.enum(["quoted","preparing","ready","dispatched","completed","cancelled","refunded"]),
    destination:z.union([upi,link]).optional(),
    verified:z.literal(true).optional(),ref:reference.optional(),
    total: z.number().int().min(1).max(9999999).optional()
  }).strict()
]);
function ticket(r:Row):Ticket {
  return { id: r.id, service:r.service==='delivery'?'delivery':'pickup',deliveryFee:r.delivery_fee, created: r.created, updated: r.updated, destination:r.destination,paidAt:r.paid_at,retry:r.status==="quoted"&&!!r.payment_ref, status: r.status, lines: JSON.parse(r.lines), total: r.total };
}
export async function digest(key:string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, "0")).join("");
}
export async function readCafe(db:D1Database,defaultUpi=''):Promise<Cafe> {
  const rec = await db.prepare("SELECT settings,revision FROM cafe WHERE id=1").first<{settings:string;revision:number}>();
  // Saved dashboard settings, including an intentionally cleared UPI ID, take precedence.
  if(!rec){
    const payee=upi.safeParse(defaultUpi);
    return {...initialCafe,upi:payee.success?payee.data:''};
  }
  const cafe:Cafe={...initialCafe,...JSON.parse(rec.settings),revision:rec.revision};
  cafe.hidden=cafe.hidden.filter(id=>byId.has(id));
  cafe.prices=Object.fromEntries(Object.entries(cafe.prices).filter(([id])=>byId.has(id)));
  return {...Object.fromEntries(Object.keys(initialCafe).map(k=>[k,cafe[k as keyof Cafe]]))} as Cafe;
}
const stale = () => new OrderError("The menu has changed. Review your cart and try again.", 409);
const moved = () => new OrderError("This order has changed. Refresh to see its latest status.", 409);
async function change(db:D1Database,r:Row,next:Status,total:number|null,patch:Partial<Row>={}){
  const updated=Math.max(r.updated+1,Date.now());
  const ref=patch.payment_ref??r.payment_ref;
  const target=patch.destination??r.destination;
  const paid=patch.paid_at??r.paid_at;
  const close=['completed','cancelled','refunded'].includes(next)?1:0;
  const row=await db.prepare(
    "UPDATE orders SET updated=?,status=?,total=?,destination=?,payment_ref=?,paid_at=?,refund_ref=?,shared_pin=CASE WHEN ? THEN NULL ELSE shared_pin END, "+
    "delivery_address=CASE WHEN ? THEN NULL ELSE delivery_address END,postcode=CASE WHEN ? THEN NULL ELSE postcode END WHERE id=? AND updated=? AND status=? "+
    "AND NOT EXISTS (SELECT 1 FROM orders WHERE id<>? AND paid_at IS NOT NULL AND lower(payment_ref)=lower(?)) "+
    "AND NOT EXISTS (SELECT 1 FROM orders WHERE id<>? AND destination=? AND destination LIKE 'https://%') RETURNING *"
  ).bind(updated,next,total,target,ref,paid,patch.refund_ref??r.refund_ref,close,close,close,r.id,r.updated,r.status,r.id,next==='preparing'?ref:null,r.id,next==='quoted'?target:null).first<Row>();
  if(!row){
    if(next==='preparing')throw new OrderError('Check this payment again. The order changed or the reference is already used.',409);
    if(next==='quoted')throw new OrderError('Refresh the order and use a unique payment link.',409);
    throw moved();
  }
  return {order:ticket(row)};
}
async function submit(db:D1Database, body:z.infer<typeof submission>, defaultUpi:string) {
  const token = await digest(body.key);
  const previous = await db.prepare("SELECT * FROM orders WHERE receipt_hash=?").bind(token).first<Row>();
  if (previous) return { order: ticket(previous) };
  const cafe = await readCafe(db,defaultUpi);
  if (!cafe.accepting) throw new OrderError("The kitchen is not taking orders right now.", 409);
  if (cafe.revision !== body.revision) throw stale();
  if (new Set(body.lines.map((l) => l.id)).size !== body.lines.length || body.lines.reduce((s, l) => s + l.qty, 0) > 50)
    throw new OrderError("You can order up to 50 items at a time.");
  const lines = body.lines.map(({ id: itemId, qty }) => {
    if (cafe.hidden.includes(itemId)) throw stale();
    return { id: itemId, qty, price: cafe.prices[itemId] ?? null };
  });
  const total = orderTotal(lines,cafe.deliveryFee), created = Date.now();
  const destination=total!==null&&cafe.upi?cafe.upi:null;
  const id = crypto.randomUUID().slice(0, 8).toUpperCase();
  const statement = [
    "INSERT INTO orders (id,receipt_hash,created,updated,status,customer,phone,service,table_label,notes,lines,total,destination,area,shared_pin,delivery_address,postcode,delivery_fee)",
    "SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE COALESCE((SELECT revision FROM cafe WHERE id=1),0)=?",
    "AND (SELECT COUNT(*) FROM orders WHERE phone=? AND created>?)<6",
    "ON CONFLICT(receipt_hash) DO NOTHING RETURNING *"
  ].join(" ");
  const row = await db.prepare(statement).bind(
    id,
    token,
    created,
    created,
    destination?"quoted":"new",
    body.customer,
    body.phone,
    body.service,
    "",
    body.notes,
    JSON.stringify(lines),
    total,
    destination,
    body.area,
    body.pin?JSON.stringify(roundPin(body.pin)):null,
    body.deliveryAddress,
    body.postcode,
    cafe.deliveryFee,
    cafe.revision,
    body.phone,
    created - 6e5
  ).first<Row>();
  if (row) return { order: ticket(row) };
  const duplicate = await db.prepare("SELECT * FROM orders WHERE receipt_hash=?").bind(token).first<Row>();
  if (duplicate) return { order: ticket(duplicate) };
  if ((await readCafe(db,defaultUpi)).revision !== cafe.revision) throw stale();
  throw new OrderError("Several orders came from this number. Please try again in a few minutes.", 429);
}
export async function operate(db:D1Database, raw:unknown, staff:boolean, defaultUpi='') {
  const result = validate.safeParse(raw);
  if (!result.success) throw new OrderError("Please check your details and try again.");
  const body = result.data;
  if (body.action === "submit") return submit(db, body, defaultUpi);
  if (body.action === "track") {
    if (!body.keys.length) return { orders: [] };
    const keys = await Promise.all(body.keys.map(digest));
    const values = keys.map(() => "?").join(",");
    const rows = await db.prepare("SELECT * FROM orders WHERE receipt_hash IN (" + values + ") ORDER BY created DESC").bind(...keys).all<Row>();
    return { orders: rows.results.map(ticket) };
  }
  if (body.action === "reply") {
    const row = await db.prepare("SELECT * FROM orders WHERE receipt_hash=?").bind(await digest(body.key)).first<Row>();
    if (!row || row.updated !== body.updated) throw moved();
    if (body.choice === "cancel" && ["new", "quoted"].includes(row.status)) return change(db, row, "cancelled", row.total);
    if(body.choice==='report'&&row.status==='quoted'&&row.total&&row.destination&&body.ref){
      if(!row.destination.startsWith('https://')&&!/^\d{12}$/.test(body.ref))throw new OrderError('Enter the 12-digit UPI reference number.');
      return change(db,row,'checking',row.total,{payment_ref:body.ref});
    }
    throw moved();
  }
  if (!staff) throw new OrderError("Only the kitchen owner can manage orders.", 403);
  if (body.action === "staffList") {
    const inbox = await db.prepare("SELECT * FROM orders WHERE status NOT IN ('completed','cancelled','refunded') ORDER BY created DESC").all<Row>();
    const archive = await db.prepare("SELECT * FROM orders WHERE status IN ('completed','cancelled','refunded') ORDER BY updated DESC LIMIT 50").all<Row>();
    const orders = [...inbox.results, ...archive.results].map((row) => ({ ...ticket(row), deliveryAddress:row.delivery_address,postcode:row.postcode,area:row.area,pin:row.shared_pin?JSON.parse(row.shared_pin):null, customer: row.customer, phone: row.phone, notes: row.notes,paymentRef:row.payment_ref,refundRef:row.refund_ref }));
    return { orders, cafe: await readCafe(db,defaultUpi) };
  }
  if (body.action === "settings") {
    const { revision: oldRevision, ...details } = body.cafe;
    const json = JSON.stringify(details);
    const row = oldRevision === 0 ? await db.prepare("INSERT INTO cafe (id,revision,settings) VALUES (1,1,?) ON CONFLICT(id) DO NOTHING RETURNING revision").bind(json).first<{revision:number}>() : await db.prepare("UPDATE cafe SET settings=?,revision=revision+1 WHERE id=1 AND revision=? RETURNING revision").bind(json, oldRevision).first<{revision:number}>();
    if (!row) throw new OrderError("Settings changed elsewhere. Reload the page and try again.", 409);
    return { cafe: { ...details, revision: oldRevision + 1 } };
  }
  const r = await db.prepare("SELECT * FROM orders WHERE id=?").bind(body.id).first<Row>();
  if (!r || r.updated !== body.updated) throw moved();
  if(body.next==='cancelled'&&!r.paid_at&&['new','quoted'].includes(r.status))return change(db,r,'cancelled',r.total);
  if(body.next==='quoted'&&(r.status==='new'||(r.status==='quoted'&&!r.destination))){
    const total=r.total??body.total;
    if(!total||!body.destination)throw new OrderError('Enter the total and a payment destination.');
    const known=(JSON.parse(r.lines) as Line[]).reduce((sum,l)=>sum+(l.price||0)*l.qty,0);
    if(total<known+(r.delivery_fee||0))throw new OrderError('The bill must include all priced items and delivery.');
    return change(db,r,'quoted',total,{destination:body.destination});
  }
  if(r.status==='checking'&&r.total&&r.payment_ref&&r.destination){
    if(body.next==='quoted')return change(db,r,'quoted',r.total);
    if(body.next==='preparing'&&body.verified&&body.ref===r.payment_ref)return change(db,r,'preparing',r.total,{paid_at:Date.now()});
  }
  if(r.paid_at&&r.total&&body.next==='refunded'&&body.verified&&body.ref&&['preparing','ready','dispatched','completed'].includes(r.status))
    return change(db,r,'refunded',r.total,{refund_ref:body.ref});
  if(r.paid_at&&r.total){
    const next=r.status==='preparing'?'ready':
      r.status==='ready'?(r.service==='delivery'?'dispatched':'completed'):
      r.status==='dispatched'?'completed':null;
    if(next&&next===body.next)return change(db,r,next,r.total);
  }
  throw moved();
}
