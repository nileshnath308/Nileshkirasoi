import {OrderError,digest} from './orders';
const maxBytes=12000;
export async function readRequest(request:Request):Promise<unknown> {
 const headers=request.headers, site=headers.get('sec-fetch-site');
 if((site && site!=='same-origin') || headers.get('x-cafe-request')!=='1' ||
     headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')
   throw new OrderError('Refresh the page before trying again.',403);
 const oversized=()=>new OrderError('Please shorten your order.',413);
 if(Number(headers.get('content-length'))>maxBytes)throw oversized();
 const reader=request.body?.getReader();
 if(!reader)throw new OrderError('Please check your order.');
 const decoder=new TextDecoder();
 let data='',bytes=0;
 try {
  while(true){
    const {done,value}=await reader.read();
    if(done)break;
    bytes+=value.byteLength;
    if(bytes>maxBytes){void reader.cancel().catch(()=>{});throw oversized()}
    data+=decoder.decode(value,{stream:true});
  }
 }finally{reader.releaseLock()}
 try{return JSON.parse(data+decoder.decode())}catch{throw new OrderError('Please check your order.')}
}

// Short-lived, network-based throttling supplements the per-phone limit on orders.
export async function limitRequests(db:D1Database,data:unknown,ip:string|null) {
 if(!data||typeof data!=='object'||!('action' in data))return;
 const action=data.action;
 if(action!=='submit'&&action!=='reply'&&action!=='zone')return;
 const now=Date.now(),interval=600000,period=Math.floor(now/interval);
 const key=await digest([action,period,ip||'shared'].join('|'));
 const limit=ip?(action==='submit'?40:100):500;
 const hit=await db.prepare('INSERT INTO request_buckets (bucket,hits,expires) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits<? RETURNING hits')
    .bind(key,(period+1)*interval,limit).first<{hits:number}>();
 if(!hit)throw new OrderError('Too many attempts. Please try again in a few minutes.',429);
 if(hit.hits===1)await db.prepare('DELETE FROM request_buckets WHERE expires<=?').bind(now).run();
}
