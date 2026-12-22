'use client'
import {useState} from 'react';
import {QRCodeSVG} from 'qrcode.react';
import {Copy,ShieldCheck,Smartphone,QrCode} from 'lucide-react';
import {money,type Ticket} from '@/lib/menu';

export function Payment({o,name,busy,hi,report}:{o:Ticket;name:string;busy:boolean;hi:boolean;report:(ref:string)=>void}){
 const [ref,edit]=useState(''),[copied,copy]=useState(false),[error,setError]=useState('');
 if(!o.destination||!o.total)return null;
 const t=(en:string,h:string)=>hi?h:en;
 const dest=o.destination,hosted=dest.startsWith('https://');
 const params=new URLSearchParams({pa:dest,pn:name,tr:'CAFE'+o.id+o.created,tn:'Order '+o.id,am:o.total.toFixed(2),cu:'INR'});
 const url=hosted?dest:'upi://pay?'+params.toString().replaceAll('+','%20');
 const pay=<div className="paybox">
 <strong>{hosted?'Razorpay':name} · {money(o.total)}</strong>
 {!hosted&&<><button type="button" className="payid" onClick={async()=>{try{await navigator.clipboard.writeText(dest);copy(true)}catch{setError('Select and copy the UPI ID above.')}}}>{dest} <Copy/>{copied?'Copied':''}</button>
 <details><summary><QrCode/>{t('Show UPI QR','UPI QR dekhein')}</summary><QRCodeSVG value={url} size={196} marginSize={4} level="M" title="Scan to pay with UPI"/></details></>}
 <a className="primary wide" href={url} {...(hosted?{target:'_blank',rel:'noopener noreferrer'}:{})}><Smartphone/>{hosted?'Pay online':'Pay by UPI'} · {money(o.total)}</a>
 <p className="secondary">{t('Check the recipient and amount in your app. Pay once, then return here with your payment reference.','App mein naam aur rakam check karein. Ek baar pay karein, phir reference ke saath yahan aayein.')}</p>
 </div>;
 return <div className="payment">
 {o.retry&&<p className="info">{t('The kitchen could not match your payment. Check the reference and contact the kitchen if you were debited. Do not pay twice.','Payment match nahi hua. Paise kat gaye hain to dobara na bharein. Reference check karein aur kitchen se baat karein.')}</p>}
 {o.retry?<details className="repay"><summary>{t('Payment failed and no money was deducted?','Payment fail hua aur paise nahi kate?')}</summary>{pay}</details>:pay}
 <form onSubmit={e=>{e.preventDefault();const id=ref.trim();if(!(hosted?/^[A-Za-z0-9_-]{8,64}$/:/^\d{12}$/).test(id)){setError(hosted?'Enter a valid payment ID.':'Enter the 12-digit UPI reference (UTR).');return}setError('');report(id)}}>
 <label>{hosted?'Razorpay payment ID':t('12-digit UPI reference (UTR)','12 digit ka UPI reference (UTR)')}<input required inputMode={hosted?'text':'numeric'} value={ref} maxLength={hosted?64:12} placeholder={hosted?'pay_…':'12 digits from payment receipt'} autoComplete="off" onChange={e=>edit(e.target.value.trim())}/></label>
 <p className="secondary">{t('Find it in your payment app’s transaction details. Never enter your PIN or OTP here. The kitchen checks the payment before preparing your order.','Payment app mein transaction kholkar reference dekhein. PIN ya OTP yahan na likhein. Kitchen payment check karke order banayega.')}</p>
 {error&&<p className="error" role="alert">{error}</p>}
 <button className="outline wide" disabled={busy}><ShieldCheck/>{t('Send for verification','Verification ke liye bhejein')}</button>
 </form></div>
}
