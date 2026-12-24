'use client'
import {useEffect,useRef,type ReactNode} from 'react';
import {X,Phone,Clock3,ReceiptText} from 'lucide-react';
import {byId,money,orderTime,statusText,type Cafe,type Ticket} from '@/lib/menu';

export class ShopError extends Error{
 constructor(message:string,public code:number){super(message)}
}
export const message=(e:unknown)=>e instanceof ShopError?e.message:'Couldn’t reach the kitchen. Check your connection and try again.';
export async function api<T>(body?:object):Promise<T>{
 const res=await fetch('/api/cafe',{method:body?'POST':'GET',cache:'no-store',credentials:'same-origin',headers:body?{'X-Cafe-Request':'1','Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(18000)});
 const data=await res.json() as T & {error?:string};
 if(!res.ok)throw new ShopError(data.error||'Please try again.',res.status);
 return data;
}
export function Brand({name}:{name:string}){
 const words=name.split(' '),last=words.pop();
 return <a href="/" className="brand" aria-label={name}><img src="/assets/mark.svg" width={45} height={45} alt=""/><span>{words.join(' ')} <em>{last}</em></span></a>
}
export function Contact({c}:{c:Cafe}){
 return (c.hours||c.phone)?<div className="contact">{c.hours&&<span><Clock3/>{c.hours}</span>}{c.phone&&<a href={'tel:+91'+c.phone}><Phone/>+91 {c.phone}</a>}</div>:null
}
export function Drawer({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close()},[]);
 return <dialog ref={ref} className="drawer" aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientY<r.top)close()}}}>
   <div className="drawer-title"><h2>{title}</h2><button className="round" aria-label="Close" onClick={close}><X/></button></div>
   <div className="inner">{children}</div>
 </dialog>
}
export function Receipt({o,hi=false,staff=false,children}:{o:Ticket;hi?:boolean;staff?:boolean;children?:ReactNode}){
 const delivery=o.service==='delivery';
 const cash=o.paymentMethod==='cash';
 const status=cash&&o.status==='new'?(staff?'Cash order':hi?'Bhej diya':'Order sent'):delivery&&o.status==='ready'?(hi?'Pack ho gaya':'Packed'):
  delivery&&o.status==='completed'?(hi?'Pahunch gaya':'Delivered'):staff&&o.status==='new'?'Bill requested':staff&&o.status==='checking'?'Check payment':statusText(o.status,hi);
 return <article className="receipt">
 <div className="between"><strong className="code"><ReceiptText/> #{o.id}</strong><span className={'status '+o.status}>{status}</span></div>
 <p className="secondary">{orderTime(o.created)} · {delivery?'Ahmedabad · Home delivery':'Previous order'}</p>
 {cash&&!o.paidAt&&o.status!=='cancelled'&&o.total!==null&&<div className="cash-due">{staff?'Collect cash':hi?'Delivery par cash':'Cash on delivery'} · {money(o.total)}</div>}
 {o.paidAt&&o.status!=='refunded'&&<div className="paidtag">✓ {cash?(hi?'Cash mil gaya':'Cash collected'):hi?'Payment mil gaya':'Paid online'} · {orderTime(o.paidAt)}</div>}
 <div className="bill">{o.lines.map(line=><div key={line.id} className="between"><span>{line.qty} × {byId.get(line.id)?.name??(line.id==='rabdi'?'Rabdi':'Discontinued item')}</span><b>{line.price===null?'—':money(line.price*line.qty)}</b></div>)}
 {delivery&&<div className="between"><span>{hi?'Delivery charge':'Home delivery'}</span><b>{money(o.deliveryFee??0)}</b></div>}
 </div>
 <div className="between total"><b>Total</b><b>{o.total===null&&o.status==='cancelled'?'—':o.total===null?(hi?'Bill aayega':'Awaiting price'):money(o.total)}</b></div>{children}
 </article>
}
