// Run with node --import tsx --test tests/delivery.test.mjs (Node 22.13+).
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {operate,OrderError} from '../lib/orders.ts';
import {metersBetween} from '../lib/location.ts';

const here={lat:23.05,lng:72.58,accuracy:9};
const origin=here.lat+','+here.lng;
const pin={...here,consent:true};
const draft=()=>({action:'submit',paymentMethod:'cash',key:crypto.randomUUID(),revision:0,
 customer:'Test Guest',phone:'9000000000',notes:'',service:'delivery',deliveryAddress:'Sample building number 3',
 city:'Ahmedabad',postcode:'380015',area:'Sample Area',pin,lines:[{id:'masala-maggi',qty:2}]});
function setup(){
 const sql=new DatabaseSync(':memory:');
 for(const name of readdirSync('drizzle').filter(s=>s.endsWith('.sql')).sort())
  sql.exec(readFileSync('drizzle/'+name,'utf8'));
 const db={prepare(query){
   const statement=sql.prepare(query);
   return {bind(...args){return{first:()=>statement.get(...args),all:()=>({results:statement.all(...args)}),run:()=>statement.run(...args)}},
     first:()=>statement.get(),all:()=>({results:statement.all()})};
 },batch:batch=>Promise.all(batch.map(s=>s.run()))};
 const call=(body,owner=false,center=origin)=>operate(db,body,owner,'merchant@bank',center);
 const next=async(o,status,values={})=>(await call({action:'advance',next:status,id:o.id,updated:o.updated,...values},true)).order;
 const track=async key=>(await call({action:'track',keys:[key]})).orders[0];
 return {sql,call,next,track};
}
test('A delivery pin within 3 km is required on both payment paths',async()=>{
 const {call,sql}=setup();
 const at=metres=>({...pin,lat:pin.lat+metres/6371000*180/Math.PI});
 assert.ok(Math.abs(metersBetween(pin,at(3000))-3000)<0.001);
 assert.equal((await call({action:'zone',pin:at(2999)})).eligible,true);
 await assert.rejects(call({action:'zone',pin:at(3001)}),{code:422});
 await assert.rejects(call(draft(),false,''),{code:503});
 for(const paymentMethod of ['cash','online']){
  for(const point of [undefined,at(3001),{...pin,accuracy:200},{...pin,consent:false},{...pin,lng:70}]){
   await assert.rejects(call({...draft(),paymentMethod,pin:point}),OrderError);
  }
 }
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM orders').get().n,0);
});
test('Cash: kitchen accepts, dispatch shares only with the receipt, collection closes and clears both pins',async()=>{
 const {call,sql,next,track}=setup();
 const body=draft(),another=draft();
 let {order:o}=await call(body);
 assert.equal(o.paymentMethod,'cash');assert.equal(o.total,130);assert.equal(o.status,'new');
 assert.equal(o.paidAt,null);assert.equal(o.destination,null);
 assert.equal((await call(body)).order.id,o.id);
 await call(another);
 await assert.rejects(next(o,'quoted',{destination:'merchant@bank'}),OrderError);
 await assert.rejects(call({action:'staffList'}),{code:403});
 const share={pin:here,session:crypto.randomUUID()};
 const send=(action,data=share,staff=true)=>call({action,id:o.id,share:data},staff);
 await assert.rejects(send('share'),{code:409});
 o=await next(o,'preparing');o=await next(o,'ready');
 await assert.rejects(next(o,'completed',{cashReceived:true}),OrderError);
 o=await next(o,'dispatched',{share});
 assert.equal((await track(body.key)).driver.lat,here.lat);
 assert.equal((await track(another.key)).driver,null);
 assert.equal(await track(crypto.randomUUID()),undefined);
 assert.equal(Object.hasOwn(o,'share_id'),false);
 await assert.rejects(send('position',share,false),{code:403});
 await assert.rejects(call({action:'stop',id:o.id}),{code:403});
 const moved={...share,pin:{...here,lng:72.5813}};
 await send('position',moved);
 assert.equal((await track(body.key)).driver.lng,moved.pin.lng);
 assert.equal((await track(body.key)).updated,o.updated);
 await call({action:'stop',id:o.id,session:share.session},true);
 await assert.rejects(send('position'),{code:409});
 assert.equal((await track(body.key)).driver,null);
 const resumed={...share,session:crypto.randomUUID()};
 await send('share',resumed);
 await assert.rejects(send('position'),{code:409});
 sql.prepare('UPDATE orders SET driver_at=? WHERE id=?').run(Date.now()-61000,o.id);
 assert.equal((await track(body.key)).driver,null);
 await send('position',resumed);
 await assert.rejects(next(o,'completed'),OrderError);
 o=await next(o,'completed',{cashReceived:true});
 assert.ok(o.paidAt);assert.equal(o.status,'completed');assert.equal(o.driver,null);
 await assert.rejects(send('position',resumed),{code:409});
 const row=sql.prepare('SELECT driver_pin,driver_at,share_id,shared_pin,delivery_address,postcode FROM orders WHERE id=?').get(o.id);
 assert.ok(Object.values(row).every(x=>x===null));
});
test('UPI still needs a verified reference, delivery updates cannot mark an unpaid order paid',async()=>{
 const {call,next,track}=setup();
 const body={...draft(),paymentMethod:'online'};
 let {order:o}=await call(body);
 assert.equal(o.status,'quoted');assert.equal(o.destination,'merchant@bank');
 await assert.rejects(next(o,'preparing',{cashReceived:true}),OrderError);
 const ref='123456789012';
 o=(await call({action:'reply',key:body.key,choice:'report',ref,updated:o.updated})).order;
 await assert.rejects(next(o,'preparing'),OrderError);
 o=await next(o,'preparing',{verified:true,ref});assert.ok(o.paidAt);
 o=await next(o,'ready');o=await next(o,'dispatched',{share:{session:crypto.randomUUID(),pin:here}});
 assert.ok((await track(body.key)).driver);
 o=await next(o,'completed');assert.equal(o.status,'completed');assert.equal(o.driver,null);
});
test('Cash cancellation, stale sessions and refund handling',async()=>{
 const {call,next,sql,track}=setup();
 const body=draft();
 let {order:o}=await call(body);
 o=await next(o,'preparing');o=await next(o,'ready');
 const share={session:crypto.randomUUID(),pin:here};
 o=await next(o,'dispatched',{share});
 sql.prepare('UPDATE orders SET share_until=? WHERE id=?').run(Date.now()-10,o.id);
 assert.equal((await track(body.key)).driver,null);
 await assert.rejects(call({action:'position',id:o.id,share},true),{code:409});
 o=await next(o,'cancelled');assert.equal(o.status,'cancelled');assert.equal(o.driver,null);
});
