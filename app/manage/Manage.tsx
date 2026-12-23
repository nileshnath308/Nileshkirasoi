'use client'
import {useEffect,useState,useRef,useCallback,type FormEvent} from 'react';
import {Bell,BellOff,Check,Settings2,ReceiptText,RefreshCw,Phone,Clock3,ClipboardList,MapPin,ExternalLink} from 'lucide-react';
import {menu,initialCafe,active,digits,money,type Cafe,type StaffTicket,type Status} from '@/lib/menu';
import {useDeliverySharing,type Share} from './useDeliverySharing';
import {Partners} from './Partners';
import {Bike} from 'lucide-react';
import {Brand,Receipt,message,api,ShopError} from '../ui';

type Data={orders:StaffTicket[];cafe:Cafe};
function play(audio:AudioContext|null){
 if(!audio||audio.state!=='running')return;
 for(const [i,hz] of [659,880].entries()){
  const start=audio.currentTime+i*.19,osc=audio.createOscillator(),g=audio.createGain();
  osc.frequency.value=hz;osc.connect(g);g.connect(audio.destination);
  g.gain.setValueAtTime(0.12,start);g.gain.exponentialRampToValueAtTime(.0001,start+.4);
  osc.start(start);osc.stop(start+.42);
 }
}
export function CustomerArea({o}:{o:Pick<StaffTicket,"area"|"pin"|"deliveryAddress"|"postcode">}){
 return o.area?<div className="area-row">
  <MapPin/>
  <div>{o.deliveryAddress&&<b className="street">{o.deliveryAddress}</b>}
    <b>{o.area}, Ahmedabad{o.postcode?' · '+o.postcode:''}</b>
    <p className="secondary">{o.pin?'Shared once · approx. '+o.pin.accuracy+' m accuracy':'Area entered by customer'}</p>
  </div>
  <a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(o.pin?o.pin.lat+','+o.pin.lng:o.area+', Ahmedabad '+(o.postcode||'')+', Gujarat, India')} target="_blank" rel="noopener noreferrer">
    {o.pin?'Open pin':'View area'}<ExternalLink/>
  </a>
 </div>:<p className="secondary">No area on this order</p>;
}
export default function Manage({signOut,delivery}:{signOut:string;delivery:boolean}){
 const [data,setData]=useState<Data|null>(null),[draft,setDraft]=useState<Cafe>(initialCafe);
 const [stage,setStage]=useState<'all'|Status>('all');
 const [search,find]=useState('');
 const [tab,setTab]=useState<'orders'|'past'|'settings'|'delivery'>(delivery?'delivery':'orders');
 const [error,warn]=useState(''),[connection,network]=useState(''),[notice,notify]=useState('');
 const [busy,wait]=useState(false),[sound,soundOn]=useState(false),[cancel,confirm]=useState('');
 const [targets,target]=useState<Record<string,string>>({});
 const [quotes,setQuote]=useState<Record<string,string>>({});
 const ctx=useRef<AudioContext|null>(null),previous=useRef<Set<string>|null>(null),token=useRef(0);
 const refresh=useCallback(async()=>{
  const n=++token.current;
  try{
   const next=await api<Data>({action:'staffList'});
   if(n!==token.current)return;
   const ids=new Set(next.orders.filter(active).map(o=>o.id+o.status));
   if(previous.current&&next.orders.some(o=>(o.status==='new'||o.status==='checking'||(o.status==='quoted'&&!o.retry))&&!previous.current!.has(o.id+o.status))){
    play(ctx.current);
    notify('Order update · Open Orders to review');
   }
   const fresh=next.orders.filter(o=>o.status==='new'||o.status==='checking').length;
   document.title=(fresh?'('+fresh+' new) ':'')+next.cafe.name+' | Orders';
   if(!previous.current)setDraft(next.cafe);
   previous.current=ids;setData(next);network('');
  }catch(e){
   if(n!==token.current)return;
   if(e instanceof ShopError&&[401,403].includes(e.code)){
    setData(null);setDraft(initialCafe);previous.current=null;find('');document.title='Kitchen orders';
   }
   network(message(e))
  }
 },[]);
 useEffect(()=>{
  void refresh();
  const callback=()=>void refresh(),timer=setInterval(callback,7000);
  window.addEventListener('focus',callback);
  return()=>{clearInterval(timer);window.removeEventListener('focus',callback);void ctx.current?.close();ctx.current=null}
 },[refresh]);
 const gps=useDeliverySharing(data?.orders,refresh);
 async function toggleAudio(){
   try{
    if(ctx.current){await ctx.current.close();ctx.current=null;soundOn(false);return}
    ctx.current=new AudioContext();await ctx.current.resume();play(ctx.current);soundOn(true)
   }catch{warn('Sound is unavailable in this browser.')}
 }
 function open(k:typeof tab){
  if(data&&(k==='settings'||k==='delivery'))setDraft(data.cafe);
  history.replaceState(history.state,'',k==='delivery'?'/manage?tab=delivery':'/manage');
  setTab(k);setStage('all');find('');confirm('');warn('');notify('');
 }
 async function advance(order:StaffTicket,next:Status,refund?:string,share?:Share){
  if(busy){if(share)throw new Error('Please wait for the last update.');return}
  const billing=next==='quoted'&&order.status!=='checking';
  const total=billing?order.total??Number(quotes[order.id]):undefined;
  const destination=billing?(targets[order.id]??data?.cafe.upi??'').trim():undefined;
  if(billing&&(!total||!Number.isInteger(total)||total>9999999||total<1)){warn('Enter the full bill in whole rupees.');return}
  if(billing&&!destination){warn('Enter a merchant UPI ID or a unique Razorpay payment link.');return}
  const verification=order.paymentMethod==='cash'?(next==='completed'?{cashReceived:true}:{}):next==='preparing'?{verified:true,ref:order.paymentRef}:next==='refunded'?{verified:true,ref:refund}:{};
  warn('');notify('');wait(true);
  try{
   const result=await api<{order:StaffTicket}>({action:'advance',id:order.id,updated:order.updated,next,total,destination,share,...verification});
   ++token.current;
   setData(old=>old?{...old,orders:old.orders.map(o=>o.id===order.id?{...o,...result.order}:o)}:old);
   confirm('');notify('#'+order.id+' · '+(billing?'Payment details sent':next==='quoted'?'Reference correction requested':next==='preparing'?(order.paymentMethod==='cash'?'Cash order accepted':'Payment verified · Preparing'):next==='ready'?'Ready':next==='dispatched'?'Out for delivery':next==='completed'?(order.service==='delivery'?'Delivered':'Collected'):next==='refunded'?'Refund recorded':'Request cancelled'));
  }catch(e){warn(message(e));if(share)throw e}finally{if(!share)await refresh();wait(false)}
 }
 async function saveSettings(e:FormEvent){
  e.preventDefault();warn('');notify('');
  if(draft.phone&&!/^[6-9]\d{9}$/.test(digits(draft.phone))){warn('Please enter a 10-digit Indian mobile number or leave it empty.');return}
  if(draft.upi&&!/^[A-Za-z0-9][A-Za-z0-9._-]{1,99}@[A-Za-z][A-Za-z0-9.-]{1,62}$/.test(draft.upi.trim())){warn('Check the merchant UPI ID. It should look like name@bank.');return}
  if(!Number.isInteger(draft.deliveryFee)||draft.deliveryFee<0||draft.deliveryFee>9999){warn('Enter a delivery charge from ₹0 to ₹9,999.');return}
  if(!draft.name.trim()){warn('Please enter the kitchen name.');return}
  wait(true);
  try{
   const {cafe}=await api<{cafe:Cafe}>({action:'settings',cafe:{...draft,phone:digits(draft.phone)}});
   setDraft(cafe);setData(old=>old?{...old,cafe}:old);notify(tab==='delivery'?'Delivery links saved.':'Menu and kitchen details saved.');
   await refresh();
  }catch(e){warn(message(e))}finally{wait(false)}
 }
 const current=data?.orders.filter(active)||[];
 const past=data?.orders.filter(o=>!active(o))||[];
 const matches=(tab==='orders'?current:past).filter(o=>
   (stage==='all'||o.status===stage)&&
   [o.id,'#'+o.id,o.customer,o.phone,o.area||'',o.postcode||'',o.paymentRef||''].some(field=>field.toLowerCase().includes(search.toLowerCase().trim()))
 );
 const todo=data?[!data.cafe.upi?'merchant UPI ID':'',!data.cafe.phone?'phone':'',!data.cafe.hours?'hours':'',menu.some(d=>!data.cafe.hidden.includes(d.id)&&!data.cafe.prices[d.id])?'item prices':''].filter(Boolean):[];
 const change=(part:Partial<Cafe>)=>{setDraft(d=>({...d,...part}));notify('')};
 function price(id:string,s:string){const prices={...draft.prices};if(s)prices[id]=Number(s);else delete prices[id];change({prices})}
 function visible(id:string,b:boolean){change({hidden:b?draft.hidden.filter(i=>i!==id):[...draft.hidden,id]})}
 return <>
 <header className="mast"><div className="wrap bar"><Brand name={data?.cafe.name||initialCafe.name}/><a href={signOut} target="_top" className="outline" onClick={()=>{++token.current;setData(null);setDraft(initialCafe);find('')}}>Sign out</a></div></header>
 <main className="wrap manage">
 <div className="between manage-title"><h1>Kitchen dashboard</h1><div className="buttons">
 <button className="outline" onClick={toggleAudio}>{sound?<Bell/>:<BellOff/>}{sound?'Sound on':'Turn on sound'}</button>
 <button aria-label="Refresh" className="round" onClick={()=>refresh()}><RefreshCw/></button></div></div>
 <div className="cats manage-tabs">
 <button aria-pressed={tab==='orders'} onClick={()=>open('orders')}><ReceiptText/>Orders ({current.length})</button>
 <button aria-pressed={tab==='past'} onClick={()=>open('past')}><Clock3/>History</button>
 <button aria-pressed={tab==='settings'} onClick={()=>open('settings')} disabled={!data}><Settings2/>Menu & prices</button>
 <button aria-pressed={tab==='delivery'} onClick={()=>open('delivery')} disabled={!data}><Bike/>Delivery apps</button>
 </div>
 {gps.trip&&<div className="share-strip" role="status"><div><strong><MapPin/> Sharing live · #{gps.trip.id}</strong><p>{gps.info} Keep this screen open and unlocked.</p></div>
 <button className="outline" onClick={()=>gps.stop(gps.trip!.id)}>Stop sharing</button></div>}
 {!gps.trip&&!gps.failed&&gps.info&&<p className="info" role="status">{gps.info}</p>}
 {data&&tab==='orders'&&todo.length>0&&<div className="setupbox"><div><b>Finish online ordering setup</b><p>Add {todo.join(', ')}. {!data.cafe.upi||todo.includes('item prices')?'Send bills manually for any missing payment details.':'Your delivery menu is ready for UPI payments.'}</p></div><button className="outline" onClick={()=>open('settings')}>Set up</button></div>}
 {tab!=='delivery'&&<details className="help">
  <summary>ऑर्डर कैसे संभालें?</summary>
  <ol lang="hi">
   <li><b>Menu &amp; prices</b> में दाम, फ़ोन, डिलीवरी चार्ज और UPI ID देखें। हर ऑर्डर पर डिलीवरी चार्ज एक बार जुड़ता है।</li>
   <li><b>Orders</b> खुला रखें और <b>Turn on sound</b> दबाएँ। हर 7 सेकंड में नए ऑर्डर चेक होते हैं।</li>
   <li>डिलीवरी का पता और फ़ोन ग्राहक भरता है। <b>Open pin</b> से ग्राहक की साझा की गई जगह या <b>View area</b> से उसका एरिया देखें।</li>
   <li><b>Cash on delivery</b> के लिए <b>Accept &amp; prepare</b> दबाएँ। ग्राहक से कैश मिलने पर ही रकम की पुष्टि करके डिलीवरी पूरी करें।</li>
   <li><b>Verify</b> में ग्राहक का UTR और पूरी रकम अपने बैंक खाते में मिलाकर ही <b>Verify &amp; prepare</b> दबाएँ। गलती पर <b>Ask to recheck</b> चुनें।</li>
   <li>पैक करने पर <b>Mark packed</b> दबाएँ। निकलते समय अपने फोन पर <b>Out for delivery</b> दबाकर GPS की अनुमति दें। सिर्फ उस ऑर्डर वाले ग्राहक को आपकी लोकेशन दिखेगी। पेज खुला और स्क्रीन चालू रखें। वापस आने पर ज़रूरत हो तो <b>Resume live location</b> दबाएँ। डिलीवरी पूरी होते ही शेयरिंग बंद होगी।</li>
   <li>रिफ़ंड अपने पेमेंट ऐप से करके ही उसका रेफ़रेंस दर्ज करें। ऑर्डर रोकने के लिए <b>Menu &amp; prices</b> में <b>Accept home delivery orders</b> हटाएँ और <b>Save changes</b> दबाएँ।</li>
  </ol>
 </details>}
 {connection&&<p className="error" role="alert">{connection}</p>}
 {!data&&!connection&&<p>Checking for orders…</p>}
 {data&&tab==='delivery'&&<Partners key={draft.revision} {...{draft,change,busy,notice,error,saveSettings}}/>}
 {data&&(tab==='orders'||tab==='past')&&<>
 {!data.cafe.accepting&&<div className="info">Orders are paused. Change this in Menu & prices.</div>}
 <p className="secondary">{tab==='orders'?'Keep this page open for new orders. It checks every 7 seconds. Turn on sound for alerts.':'Last 50 closed orders.'}</p>
 {error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="success" role="status">{notice}</p>}
 <div className="order-tools">
 {tab==='orders'&&<div className="stages" aria-label="Order status">
 {(['all','new','quoted','checking','preparing','ready','dispatched'] as const).map(k=><button key={k} aria-pressed={stage===k} onClick={()=>setStage(k)}>
 {{all:'All',new:'Requests',quoted:'Unpaid',checking:'Verify',preparing:'Preparing',ready:'Packed',dispatched:'Out for delivery'}[k]} <b>{k==='all'?current.length:current.filter(o=>o.status===k).length}</b></button>)}
 </div>}
 <input type="search" aria-label="Search orders" placeholder="Name, phone, area, order or UTR" value={search} onChange={e=>find(e.target.value)}/>
 </div>
 {!!(tab==='orders'?current:past).length&&!matches.length&&<div className="empty"><h3>No matching orders</h3><button className="outline" onClick={()=>{find('');setStage('all')}}>Clear filters</button></div>}
 <div className="inbox">{matches.map(o=><Receipt key={o.id} staff o={o}>
 <div className="between client"><b>{o.customer}</b><a href={'tel:+91'+o.phone}><Phone/>{o.phone}</a></div>
 <CustomerArea o={o}/>
 {o.notes&&<p className="info">{o.notes}</p>}
 {o.paymentMethod==='cash'&&o.status==='new'&&<button className="primary wide" disabled={busy} onClick={()=>advance(o,'preparing')}>Accept &amp; prepare</button>}
 {o.paymentMethod==='online'&&(o.status==='new'||(o.status==='quoted'&&!o.destination))&&<form onSubmit={e=>{e.preventDefault();void advance(o,'quoted')}}>
  {o.total===null&&<label>Full bill including delivery in ₹<input type="number" inputMode="numeric" min="1" max="9999999" required value={quotes[o.id]||''} onChange={e=>setQuote({...quotes,[o.id]:e.target.value})}/></label>}
  <label>Merchant UPI ID or unique Razorpay link<input type="text" required placeholder="name@bank or https://rzp.io/…" value={targets[o.id]??data.cafe.upi} onChange={e=>target({...targets,[o.id]:e.target.value})}/></label>
  <button className="primary wide" disabled={busy}>Send bill</button>
 </form>}
 {o.status==='quoted'&&o.destination&&<p className="info">{o.retry?'Waiting for a corrected reference':'Waiting for online payment'} · {o.destination}</p>}
 {o.paymentRef&&<div className="payment-log">Reference <b>{o.paymentRef}</b></div>}
 {o.status==='checking'&&<form key={o.updated} onSubmit={e=>{e.preventDefault();void advance(o,'preparing')}}>
  <p className="info">Check your bank or payment dashboard for {money(o.total!)} to {o.destination}. Match the reference and payer before accepting.</p>
  <label className="verifyline"><input required type="checkbox"/>I verified this payment in my account.</label>
  <button className="primary wide" disabled={busy}>Verify &amp; prepare</button>
  <button type="button" className="cancel" disabled={busy} onClick={()=>advance(o,'quoted')}>Ask to recheck</button>
 </form>}
 {o.status==='preparing'&&<button className="primary wide" disabled={busy} onClick={()=>advance(o,'ready')}>{o.service==='delivery'?'Mark packed':'Mark ready'}</button>}
 {o.status==='ready'&&o.service==='delivery'&&<>
  <p className="secondary">This shares your phone’s live GPS with this customer until delivered, stopped or 90 minutes pass. Keep the dashboard open. Share only when you leave.</p>
  <button className="primary wide" disabled={busy||!!gps.starting||!!gps.trip} onClick={()=>gps.start(o,share=>advance(o,'dispatched',undefined,share))}><Bike/>{gps.starting===o.id?'Getting GPS…':'Out for delivery'}</button>
  {(gps.failed===o.id||gps.trip)&&<><p className="error">{gps.trip?'Already sharing with #'+gps.trip.id+'. Stop that session to switch.':gps.info}</p>
    <button className="outline wide" disabled={busy||!!gps.starting} onClick={()=>advance(o,'dispatched')}>Dispatch without sharing GPS</button></>}
 </>}
 {o.status==='ready'&&o.service!=='delivery'&&<button className="primary wide" disabled={busy} onClick={()=>advance(o,'completed')}>Mark collected</button>}
 {o.status==='dispatched'&&<>
   {gps.trip?.id!==o.id&&<div className="resume-location">
    <p className="secondary">{o.driver?'This customer is receiving a recent location.':'Live location is paused.'} Share from this phone only while delivering.</p>
    {gps.failed===o.id&&<p className="error" role="alert">{gps.info}</p>}
    <button className="outline wide" disabled={busy||!!gps.starting||!!gps.trip} onClick={()=>gps.start(o)}><MapPin/>{gps.starting===o.id?'Getting GPS…':'Resume live location'}</button>
    {o.driver&&<button className="cancel" onClick={()=>gps.stop(o.id)}>Stop sharing for this order</button>}
   </div>}
   {o.paymentMethod==='cash'?<form onSubmit={e=>{e.preventDefault();void advance(o,'completed')}}>
     <label className="verifyline"><input type="checkbox" required/>I collected {money(o.total!)} in cash.</label>
     <button className="primary wide" disabled={busy}><Check/>Cash received · Mark delivered</button>
    </form>:<button className="primary wide" disabled={busy} onClick={()=>advance(o,'completed')}><Check/>Mark delivered</button>}
 </>}
 {o.paymentMethod==='online'&&o.paidAt&&!o.refundRef&&<details className="refund"><summary>Record an external refund</summary><form onSubmit={e=>{e.preventDefault();void advance(o,'refunded',String(new FormData(e.currentTarget).get('reference')).trim())}}>
 <p className="secondary">Refund the full amount in your payment app first. This form only updates the record.</p>
 <label>Refund reference<input name="reference" required minLength={8} maxLength={64}/></label>
 <label className="verifyline"><input required type="checkbox"/>I already refunded {money(o.total!)}.</label>
 <button className="outline" disabled={busy}>Record refund</button></form></details>}
 {o.refundRef&&<p>Refund reference · {o.refundRef}</p>}
 {(['new','quoted'].includes(o.status)||(o.paymentMethod==='cash'&&!o.paidAt&&active(o)))&&(cancel===o.id?<div className="choices"><button onClick={()=>confirm('')}>Keep request</button><button className="danger" disabled={busy} onClick={()=>advance(o,'cancelled')}>Unpaid · cancel</button></div>:<button className="cancel" onClick={()=>confirm(o.id)}>Cancel unpaid request</button>)}
 </Receipt>)}</div>
 {!(tab==='orders'?current:past).length&&<div className="empty"><ClipboardList/><h3>{tab==='orders'?'No active orders':'No past orders'}</h3>{tab==='orders'&&<button className="outline" onClick={()=>open('settings')}>Set menu prices</button>}</div>}
 </>}
 {data&&tab==='settings'&&<form onSubmit={saveSettings} className="settings">
  <section><h2>Kitchen details</h2>
  <label>Kitchen name<input maxLength={60} required value={draft.name} onChange={e=>change({name:e.target.value})}/></label>
  <label>Public kitchen phone<input type="tel" maxLength={18} value={draft.phone} onChange={e=>change({phone:e.target.value})}/></label>
  <label>Delivery charge per order (₹)<input type="number" min="0" max="9999" step="1" inputMode="numeric" required value={Number.isFinite(draft.deliveryFee)?draft.deliveryFee:''} onChange={e=>change({deliveryFee:e.target.valueAsNumber})}/></label>
  <p className="secondary">3 km around Shyamal, Ahmedabad. Customers must share a delivery pin. Your kitchen address stays off the public menu.</p>
  <label>Opening hours<input maxLength={80} value={draft.hours} onChange={e=>change({hours:e.target.value})}/></label>
  <p className="secondary">These details appear on the customer menu. Pause orders manually when you close.</p>
  <div className="checks"><label><input type="checkbox" checked={draft.accepting} onChange={e=>change({accepting:e.target.checked})}/>Accept home delivery orders</label></div>
  <h3>Payment options</h3><p className="secondary">Cash on delivery is available for fully priced orders. Confirm collection on delivery.</p>
  <label>Merchant UPI ID<input value={draft.upi} autoCapitalize="none" autoCorrect="off" placeholder="name@bank" onChange={e=>change({upi:e.target.value.trim()})}/></label>
  <p className="secondary">Check your receiving ID carefully. Customers see it on the payment screen. Leave it blank to send a separate payment link per request. Never enter a PIN, OTP or secret key.</p>
  <p className="info">Payments require your confirmation in Orders. Check the actual credit in your bank or payment app.</p>
  </section>
  <section><h2>Menu & prices</h2><p className="secondary">Enter prices in rupees or leave a field empty to confirm the total per order. Uncheck an item to hide it.</p>
  {menu.map(d=><div className="editline" key={d.id}><label><input type="checkbox" aria-label={'Show '+d.name} checked={!draft.hidden.includes(d.id)} onChange={e=>visible(d.id,e.target.checked)}/><img src={'/assets/'+d.id+'.webp'} width="44" height="44" alt=""/>{d.name}</label><div><b>₹</b><input aria-label={d.name+' price'} type="number" min={1} max={99999} inputMode="numeric" placeholder="Ask" value={draft.prices[d.id]??''} onChange={e=>price(d.id,e.target.value)}/></div></div>)}
  </section>
  <div className="savebar">{error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="success" role="status">{notice}</p>}<button className="primary" disabled={busy}><Check/>{busy?'Saving…':'Save changes'}</button></div>
 </form>}
 </main></>
}
