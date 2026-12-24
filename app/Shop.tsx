'use client'
import {useState,useRef,useEffect,useCallback,type FormEvent} from 'react';
import {ShoppingBag,Search,Heart,ReceiptText,Plus,Minus,X,Globe2,Flame,Wallet,Bike,RefreshCw,ChefHat,MapPin} from 'lucide-react';
import {byId,menu,money,active,digits,lineTotal,orderTotal,type Item,type Ticket,type SharedPin,type Cafe} from '@/lib/menu';
import {collections,categoryPath,pageTitle,type Collection} from '@/lib/discovery';
import {CategoryIntro,DeliveryNotes} from './MenuGuide';
import {api,Brand,Contact,Drawer,message,Receipt,ShopError} from './ui';

import {CheckoutSteps,LocationField} from './Checkout';
import {validName,validArea,validDeliveryAddress,validPostcode} from '@/lib/location';
import {DeliveryLinks} from './DeliveryLinks';
import {Payment} from './Payment';
import {DeliveryTracker} from './DeliveryTracker';
type Keys=Record<string,string>;
type Cart=Record<string,number>;
type View='cart'|'details'|'orders'|null;
const heroIds=['masala-maggi'];
const categories=['All','Chocolate','Maggi','Slices','Buns'];
function local<T,>(k:string,fallback:T):T{
 try{return JSON.parse(localStorage.getItem('rasoi:'+k)||'null')??fallback}catch{return fallback}
}
function save(k:string,v:unknown){
 try{localStorage.setItem('rasoi:'+k,JSON.stringify(v));return true}catch{return false}
}

type Storefront = Cafe & {hasUpi:boolean};

export default function Shop({initial,group}:{initial:Storefront;group?:Collection}){
 const [c,setCafe]=useState<Storefront>(initial),[loaded,setLoaded]=useState(false),[offline,setOffline]=useState('');
 const [cart,setCart]=useState<Cart>({}),[keys,setKeys]=useState<Keys>({}),[saved,setSaved]=useState<string[]>([]);
 const [hi,language]=useState(false),[cat,setCat]=useState<string>(group?.category||'All'),[query,search]=useState('');
 const [orders,setOrders]=useState<Ticket[]>([]),[panel,setPanel]=useState<View>(null);
 const [error,warn]=useState(''),[busy,wait]=useState(false),[last,setLast]=useState(''),[trackingIssue,issue]=useState('');
 const [method,setMethod]=useState<'cash'|'online'>('online');
 const [customer,setName]=useState(''),[phone,setPhone]=useState(''),[notes,setNotes]=useState('');
 const [deliveryAddress,setDeliveryAddress]=useState(''),[postcode,setPostcode]=useState('');
 const [area,setArea]=useState(''),[pin,setPin]=useState<SharedPin|null>(null),[locating,setLocating]=useState(false);
 const [reviewed,setReviewed]=useState(-1);
 const [cancel,askCancel]=useState(''),[storageFail,setStorageFail]=useState(false);
 const pending=useRef<{body:string,key:string}|null>(null),refreshNumber=useRef(0),sending=useRef(false);
 const t=(en:string,h:string)=>hi?h:en;
 const priceText=t('Price on request','Daam poochhein');
 const refresh=useCallback(async()=>{
  try{
   const data=await api<{cafe:Storefront}>();
   setCafe(prev=>prev.revision>data.cafe.revision?prev:data.cafe);setLoaded(true);setOffline('');
   document.title=pageTitle(data.cafe.name,group);
  }catch(e){setOffline(message(e))}
 },[group]);
 const show=(v:View)=>{
  if(sending.current)return;
  if(v==='orders'||window.location.hash==='#orders')history.replaceState(history.state,'',v==='orders'?'#orders':window.location.pathname+window.location.search);
  if(v!=='details'){setPin(null);setLocating(false);pending.current=null}
  if(v===null||v==='orders'){setName('');setPhone('');setNotes('');setArea('');setDeliveryAddress('');setPostcode('')}
  if(v==='details'){setReviewed(c.revision);setMethod('online')}
  setPanel(v);warn('');askCancel('');setLast('');
  if(v==='cart')void refresh();
 }
 useEffect(()=>{
  const items=local<Cart>('cart',{});const validCart=Object.fromEntries(Object.entries(items).filter(([id,n])=>byId.has(id)&&Number.isInteger(n)&&n>0&&n<=20));setCart(validCart);save('cart',validCart);
  setKeys(local<Keys>('tickets',{}));language(local<number>('lang',0)===1);
  const likes=local<string[]>('saved',[]);const validLikes=Array.isArray(likes)?likes.filter(id=>byId.has(id)):[];setSaved(validLikes);save('saved',validLikes);
  const hash=window.location.hash.slice(1);
  if(hash==='cart'||hash==='orders')setPanel(hash);
  if(hash==='chocolate')setCat('Chocolate');
  if(hash==='saved')setCat('Saved');
  if(['snacks','saved','recipes','menu','chocolate'].includes(hash))document.getElementById('menu')?.scrollIntoView();
  void refresh();
  const again=()=>{if(!document.hidden)void refresh()};
  window.addEventListener('focus',again);const timer=setInterval(again,60000);
  return()=>{clearInterval(timer);window.removeEventListener('focus',again)};
 },[refresh]);
 const track=useCallback(async()=>{
   const ids=Object.values(keys);if(!ids.length)return;
   const n=++refreshNumber.current;
   try{
    const data=await api<{orders:Ticket[]}>({action:'track',keys:ids});
    if(n===refreshNumber.current){
     // Translate the server clock to this device's clock before expiring a fix.
     const now=Date.now();
     setOrders(data.orders.map(order=>order.driver?{...order,driver:{...order.driver,at:now-order.driver.ageMs}}:order));issue('')
    }
   }catch(e){if(n===refreshNumber.current)issue(message(e))}
 },[keys]);
 const hasActive=orders.some(active),viewing=panel==='orders';
 useEffect(()=>{
  if(!Object.keys(keys).length)return;
  void track();
  const run=()=>{if(!document.hidden)void track()};
  window.addEventListener('focus',run);
  const timer=setInterval(run,viewing||hasActive?7000:90000);
  return()=>{clearInterval(timer);window.removeEventListener('focus',run)}
 },[track,viewing,hasActive,keys]);

 const lines=menu.filter(d=>cart[d.id]).map(d=>({id:d.id,qty:cart[d.id],price:c.prices[d.id]??null}));
 const count=lines.reduce((n,l)=>n+l.qty,0),subtotal=lineTotal(lines),sum=orderTotal(lines,c.deliveryFee),unavailable=lines.some(l=>c.hidden.includes(l.id));
 const shown=menu.filter(d=>!c.hidden.includes(d.id));
 const featured=shown[0];
 const sectionItems=group?shown.filter(d=>d.category===group.category):shown;
 const words=query.toLowerCase().normalize().trim().split(/\s+/);
 const inCategory=(d:Item,k:string)=>k===d.category||(k==='Chocolate'&&d.id.startsWith('chocolate-'));
 const results=shown.filter(d=>(cat==='All'||inCategory(d,cat)||(cat==='Saved'&&saved.includes(d.id)))&&words.every(w=>(d.name+' '+d.keywords+' '+d.category+' '+d.description.join(' ')).toLowerCase().normalize().includes(w)));
 const update=(next:Cart)=>{setCart(next);save('cart',next)}
 function add(d:Item,n:number){
  if(busy)return;
  if(n>0&&(!c.accepting||count>=50))return;
  const next={...cart,[d.id]:Math.max(0,Math.min(20,(cart[d.id]||0)+n))};
  if(!next[d.id])delete next[d.id];update(next);warn('')
 }
 function toggle(d:Item){
  const next=saved.includes(d.id)?saved.filter(id=>id!==d.id):[...saved,d.id];
  setSaved(next);save('saved',next)
 }
 function control(d:Item){
  const n=cart[d.id]||0;
  return n?<div className="stepper"><button type="button" aria-label={'Remove one '+d.name} onClick={()=>add(d,-1)} disabled={busy}><Minus/></button><b aria-live="polite">{n}</b><button type="button" aria-label={'Add one '+d.name} onClick={()=>add(d,1)} disabled={!c.accepting||busy||count>=50||n>=20||c.hidden.includes(d.id)}><Plus/></button></div>
   :<button type="button" aria-label={'Add '+d.name+' to cart'} className="add" onClick={()=>add(d,1)} disabled={!c.accepting||busy||count>=50}>{t('Add','Jodein')}<Plus/></button>
 }
 function filter(s:string){
  if(group&&s==='All'){window.location.assign('/#menu');return}
  setCat(s);search('')
 }
 function browse(s='All'){filter(s);document.getElementById('menu')?.scrollIntoView({behavior:'smooth'})}
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(sending.current||!count||!c.accepting||!loaded||unavailable||locating||c.revision!==reviewed||offline)return;
  if(!validName(customer)){warn(t('Enter your name.','Apna naam likhein.'));return}
  if(!/^[6-9]\d{9}$/.test(digits(phone))){warn(t('Enter a 10-digit Indian mobile number.','10 digit ka mobile number likhein.'));return}
  if(!validArea(area)){warn(t('Enter your area in Ahmedabad, for example Shyamal.','Ahmedabad ka area likhein, jaise Shyamal.'));return}
  if(!validDeliveryAddress(deliveryAddress)){warn(t('Enter your house or flat number, building and street.','Ghar ya flat number, building aur gali ka naam likhein.'));return}
  if(!validPostcode(postcode)){warn(t('Enter an Ahmedabad PIN code starting with 380 or 382.','Ahmedabad ka 380 ya 382 se shuru hone wala PIN code likhein.'));return}
  if(!pin){warn(t('Check your GPS location first.','Pehle GPS location check karein.'));return}
  sending.current=true;wait(true);warn('');
  try{
   const body={action:'submit',revision:c.revision,customer:customer.trim(),phone:digits(phone),area:area.trim(),paymentMethod:method,pin:{...pin,consent:true},notes,service:'delivery',city:'Ahmedabad',deliveryAddress:deliveryAddress.trim(),postcode:postcode.trim(),lines:lines.map(({id,qty})=>({id,qty}))};
   const raw=JSON.stringify(body);
   if(pending.current?.body!==raw)pending.current={body:raw,key:crypto.randomUUID()};
   const key=pending.current.key;
   const {order}=await api<{order:Ticket}>({...body,key});
   const next=Object.fromEntries([[order.id,key],...Object.entries(keys).filter(([id])=>id!==order.id)].slice(0,20));
   ++refreshNumber.current;setKeys(next);setStorageFail(!save('tickets',next));
   setOrders(old=>[order,...old.filter(o=>o.id!==order.id)]);update({});setLast(order.id);
   pending.current=null;setArea('');setDeliveryAddress('');setPostcode('');setPin(null);setNotes('');setName('');setPhone('');setPanel('orders');history.replaceState(history.state,'','#orders');
  }catch(e){warn(message(e));if(e instanceof ShopError&&e.code===409)void refresh()}
  finally{sending.current=false;wait(false)}
 }
 async function reply(o:Ticket,choice:'cancel'|'report',ref?:string){
  if(sending.current)return;
  sending.current=true;wait(true);warn('');
  try{
   const {order}=await api<{order:Ticket}>({action:'reply',choice,ref,key:keys[o.id],updated:o.updated});
   ++refreshNumber.current;setOrders(list=>list.map(i=>i.id===order.id?order:i));askCancel('');
  }catch(e){warn(message(e));void track()}finally{sending.current=false;wait(false)}
 }
 const focusOrder=last?orders.find(o=>o.id===last):undefined;
 const paying=focusOrder?.paymentMethod==='online'&&['new','quoted','checking'].includes(focusOrder.status);
 const cartTitle=t('Your cart','Aapka cart'),ordersTitle=t('My orders','Mere orders');
 const cartAction=()=>show('cart');
 const orderAction=()=>show('orders');
 const returnMenu=()=>{show(null);browse()};
 const cats=categories.filter(k=>k==='All'||shown.some(d=>inCategory(d,k)));
 return <>
 <header className="mast"><div className="wrap bar">
  <Brand name={c.name}/>
  <nav>
   <button onClick={()=>browse()} className="navmenu">{t('Menu','Menu')}</button>
   <button onClick={orderAction} className="track" aria-label={ordersTitle}><ReceiptText/><span>{ordersTitle}</span>{hasActive&&<i/>}</button>
   <button onClick={()=>browse('Saved')} className="likes" aria-label="Saved items"><Heart fill={saved.length?'currentColor':'none'}/><span>{t('Saved','Pasand')}</span></button>
  </nav>
  <div className="tools">
   <button className="lang" title={hi?'English':'Hinglish'} aria-label={hi?'Switch to English':'Switch to Hinglish'} onClick={()=>{language(!hi);save('lang',hi?0:1)}}><Globe2/><span>{hi?'Hinglish':'English'}</span><b>{hi?'HI':'EN'}</b></button>
   <button className="primary cart-top" onClick={cartAction} aria-label={'Cart, '+count+(count===1?' item':' items')}><ShoppingBag/><span>{count?t('View cart','Cart dekhein'):'Cart'}</span><b>{count}</b></button>
  </div>
 </div></header>
 {offline&&<div className="notice" role="alert">{offline} <button onClick={()=>refresh()}>Retry</button></div>}
 {!c.accepting&&<div className="notice">{t('Ordering is paused. You can still browse the menu.','Abhi order band hain. Menu dekh sakte hain.')}</div>}
 <main>
 {group?<CategoryIntro group={group} items={sectionItems} hi={hi}/>:featured&&<section className="hero" aria-label="Featured items">
  <img key={featured.id} fetchPriority="high" className="hero-photo" alt={featured.name} src={'/assets/'+(heroIds.includes(featured.id)?'hero-':'')+featured.id+'.webp'}/>
  <div className="wrap stage">
   <div className="feature"><div className="eyebrow"><Flame/>{t('Home kitchen · Ahmedabad','Ghar ki rasoi · Ahmedabad')}</div>
   <div className="hero-title">{featured.name.split(' ').slice(0,-1).join(' ')} <em>{featured.name.split(' ').at(-1)}</em></div>
   <p>{featured.description[hi?1:0]}</p>
   </div>
  </div>
 </section>}
 <section id="menu" className="wrap menu">
  <div className="menutop">
   {group?<h2>{cat==='Saved'?t('Saved items','Aapki pasand'):cat==='Chocolate'?'Chocolate':query?t('Search results','Search results'):t('Choose your snack','Nashta chunein')}</h2>:
     <h1>{cat==='Chocolate'?'Chocolate':cat==='Saved'?t('Saved items','Aapki pasand'):t('Vegetarian menu','Veg menu')}</h1>}
   <label className="search"><Search/><input type="search" placeholder={t('Search the menu','Kya khayenge?')} aria-label="Search the menu" value={query} onChange={e=>{search(e.target.value);setCat(e.target.value?'All':group?.category||'All')}}/>{query&&<button aria-label="Clear search" onClick={()=>search('')}><X/></button>}</label>
  </div>
  <div className="servicebar"><span><Bike/>{t('Shyamal, Ahmedabad · Within 3 km','Shyamal, Ahmedabad · 3 km tak')} · {money(c.deliveryFee)}</span><span><Wallet/>{t('UPI or cash on delivery','UPI ya delivery par cash')}</span><button onClick={orderAction}><ReceiptText/>{t('Track order','Order dekhein')}</button></div>
  <Contact c={c}/>
  <DeliveryLinks c={c} hi={hi}/>
  <div className="cats" aria-label="Menu categories">
   {[...cats,'Saved'].map(k=>{
    const category=collections.find(g=>g.category===k);
    const label=k==='All'?t('All items','Sabhi'):k==='Saved'?t('Saved','Pasand'):category?.name||k;
    if(category||k==='All'&&group)return <a key={k} href={category?categoryPath(category):'/#menu'}
      aria-current={cat===k?'page':undefined} onClick={e=>{
        if(group&&category?.slug===group.slug&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();filter(k)}
      }}>{label}</a>;
    return <button key={k} aria-pressed={cat===k} onClick={()=>filter(k)}>{k==='Saved'&&<Heart/>}{label}</button>
   })}
  </div>
  <div className="grid">
   {results.map((d,i)=><article className="dish" key={d.id} id={d.id}>
    <div className="picture"><img src={'/assets/'+d.id+'.webp'} loading={i<2?'eager':'lazy'} decoding="async" alt={d.name}/><button className="love" aria-label={'Save '+d.name} aria-pressed={saved.includes(d.id)} onClick={()=>toggle(d)}><Heart fill={saved.includes(d.id)?'currentColor':'none'}/></button></div>
    <div className="copy"><h3><i title="Veg" aria-label="Veg" role="img" className="diet veg"/>{d.name}</h3>
    <p>{d.description[hi?1:0]}</p>
    <div className="between">{c.prices[d.id]?<strong className="price">{money(c.prices[d.id])}</strong>:<span className="ask">{priceText}</span>}{control(d)}</div>
    </div>
   </article>)}
  </div>
  {!results.length&&<div className="empty">{cat==='Saved'?<Heart/>:<Search/>}<h3>{cat==='Saved'?t('No saved items yet','Abhi kuch save nahi kiya'):t('No dishes found','Kuch nahi mila')}</h3><button className="outline" onClick={()=>filter('All')}>{t('View full menu','Poora menu dekhein')}</button></div>}
  {sectionItems.length>0&&!query&&cat===(group?.category||'All')&&<DeliveryNotes c={c} items={sectionItems} group={group} hi={hi}/>}
 </section>
 </main>
 <footer><div className="wrap"><Brand name={c.name}/><button onClick={orderAction}>{ordersTitle}</button><a href="/manage"><ChefHat/>{t('Kitchen owner','Kitchen panel')}</a></div></footer>
 {!!count&&!panel&&<button className="floating" onClick={cartAction}><ShoppingBag/><span>{count} {count===1?'item':'items'}{sum!==null?' · '+money(sum):''}</span><b>{t('View cart','Cart dekhein')}</b></button>}
 {panel==='cart'&&<Drawer key="cart" title={cartTitle} close={()=>show(null)}>
  {!count?<div className="empty"><ShoppingBag/><h3>{t('Your cart is empty','Cart khaali hai')}</h3><button className="primary" onClick={returnMenu}>{t('Explore menu','Menu dekhein')}</button></div>:
  <><CheckoutSteps step={1} hi={hi}/>
   {lines.map(l=>{
    const d=byId.get(l.id)!;
    return <div className="cartline" key={l.id}><img src={'/assets/'+d.id+'.webp'} alt=""/><div><b>{d.name}</b><small>{c.hidden.includes(l.id)?'Unavailable':l.price===null?priceText:(l.qty>1?money(l.price)+' × '+l.qty+' = ':'')+money(l.price*l.qty)}</small></div>{control(d)}</div>
   })}
   <button type="button" className="textbutton more-items" onClick={returnMenu}><Plus/>{t('Add more items','Aur items jodein')}</button>
   <div className="cost-lines">
    <div className="between"><span>{t('Items subtotal','Items ki keemat')}</span><b>{subtotal===null?priceText:money(subtotal)}</b></div>
    <div className="between"><span><Bike/>{t('Home delivery','Home delivery')}</span><b>{money(c.deliveryFee)}</b></div>
   </div>
   <div className="between total"><b>{t('Order total','Kul rakam')}</b><b>{sum===null?t('To be confirmed','Bill aayega'):money(sum)}</b></div>
   <div className="pickdetail"><strong><MapPin/> {t('Delivery within 3 km of Shyamal','Shyamal se 3 km tak delivery')}</strong>
   <p>{t('Enter your address and check your GPS pin. Choose UPI or cash on delivery before placing your order.','Pata bharein aur GPS check karein. Order karne se pehle UPI ya cash on delivery chunein.')}</p></div>
   <div className="submit">
     {unavailable&&<p className="error" role="alert">{t('Remove unavailable items to continue.','Jo items nahi mil rahe unhe hatayein.')}</p>}
     {offline&&<p className="error">{offline} <button type="button" onClick={()=>refresh()}>Retry</button></p>}
     <button type="button" className="primary wide" disabled={busy||!loaded||!c.accepting||unavailable||!!offline} onClick={()=>show('details')}>
       {!c.accepting?t('Orders paused','Orders band hain'):t('Confirm cart & continue','Cart confirm karein')}
     </button>
   </div>
  </>}
 </Drawer>}
 {panel==='details'&&<Drawer key="details" title={t('Delivery details','Delivery ki jaankari')} close={()=>show(null)}>
  <CheckoutSteps step={2} hi={hi}/>
  <div className="between reviewed-cart"><b>{count} {count===1?'item':'items'}{sum!==null?' · '+money(sum):''}</b>
   <button type="button" className="textbutton" disabled={busy} onClick={cartAction}>{t('Edit cart','Cart badlein')}</button>
  </div>
  {reviewed!==c.revision?<div role="alert" className="info">
    <p>{t('The menu has changed. Please check the cart again.','Menu badal gaya hai. Cart phir se check karein.')}</p>
    <button type="button" className="textbutton" onClick={cartAction}>{t('Review cart','Cart dekhein')}</button>
  </div>:<form onSubmit={submit}>
   <label>{t('Your name','Aapka naam')}<input autoComplete="name" placeholder={t('Full name','Naam likhein')} maxLength={60} required value={customer} onChange={e=>setName(e.target.value)}/></label>
   <label>{t('Mobile number','Mobile number')}<input type="tel" inputMode="tel" autoComplete="tel-national" placeholder={t('10-digit mobile number','10 digit ka number')} required maxLength={18} value={phone} onChange={e=>setPhone(e.target.value)}/></label>
   <label>{t('House or flat, building and street','Ghar ya flat, building aur gali')}
    <input type="text" autoComplete="street-address" placeholder={t('House no., society, road or landmark','Ghar no., society, road ya landmark')} minLength={8} maxLength={200} required value={deliveryAddress} onChange={e=>setDeliveryAddress(e.target.value)}/>
   </label>
   <LocationField {...{hi,area,setArea,pin,setPin,postcode,setPostcode,locating,setLocating,busy}}/>
   <fieldset className="payment-options"><legend>{t('How would you like to pay?','Payment kaise karenge?')}</legend>
    <label><input type="radio" name="method" checked={method==='online'} onChange={()=>setMethod('online')}/>
      <span>{t('Pay online','Online payment')}<small>{sum&&c.hasUpi?t('UPI app or QR code','UPI app ya QR code'):t('Get your bill from the kitchen','Kitchen se bill mangayein')}</small></span>
    </label>
    <label><input type="radio" name="method" disabled={sum===null} checked={method==='cash'} onChange={()=>setMethod('cash')}/>
      <span>{t('Cash on delivery','Delivery par cash')}<small>{sum===null?t('Requires a confirmed total','Pakka bill chahiye'):t('Pay '+money(sum)+' when your order arrives','Order milne par '+money(sum)+' dein')}</small></span>
    </label>
   </fieldset>
   <label>{t('Kitchen notes (optional)','Kuch khaas (optional)')}<textarea rows={2} maxLength={240} placeholder={t('e.g. less chilli','Jaise, mirch kam')} value={notes} onChange={e=>setNotes(e.target.value)}/></label>
   <p className="secondary">{t('We use your name, phone and address for delivery. The street address and PIN code are removed when the order closes.','Naam, phone aur pata delivery ke liye hai. Order band hone par poora pata aur PIN code hat jayenge.')}</p>
   <div className="submit">
    {error&&<div className="error" role="alert">{error}</div>}

    {offline&&<p className="error">{offline} <button type="button" onClick={()=>refresh()}>Retry</button></p>}
    <span>{t('Includes delivery','Delivery shaamil hai')} · {money(c.deliveryFee)}</span>
    <button type="submit"  className="primary wide" disabled={busy||!pin||locating||!!offline||!c.accepting||unavailable||!loaded}>
     {busy?t('Sending…','Bhej rahe hain…'):!c.accepting?t('Orders paused','Orders band hain'):!pin?t('Check delivery pin first','Pehle pin check karein'):method==='cash'&&sum!==null?t('Place cash order','Cash order karein')+' · '+money(sum):sum===null||!c.hasUpi?t('Request online bill','Online bill mangayein'):t('Continue to UPI','UPI se payment')+' · '+money(sum)}
    </button>
   </div>
  </form>}
 </Drawer>}
 {panel==='orders'&&<Drawer key="orders" title={paying?t('Payment','Payment'):ordersTitle} close={()=>show(null)}>
   {paying&&<CheckoutSteps step={3} hi={hi}/>}
   {storageFail&&<p className="error">Keep this page open. This browser cannot save your tracking link.</p>}
   {Object.keys(keys).length>0?<><div className="between">{focusOrder?<button type="button" className="textbutton" onClick={orderAction}>{t('View all orders','Sabhi orders dekhein')}</button>:<span className="secondary">{t('Orders on this device','Is device ke orders')}</span>}<button className="textbutton" onClick={()=>track()}><RefreshCw/>Refresh</button></div>
   {trackingIssue&&<p className="error">{trackingIssue}</p>}{error&&<p role="alert" className="error">{error}</p>}
   {!orders.length&&!trackingIssue&&<p>Checking orders…</p>}
   {(focusOrder?[focusOrder]:[...orders]).sort((a,b)=>Number(active(b))-Number(active(a))).map(o=><Receipt key={o.id} o={o} hi={hi}>
    {o.status==='new'&&o.paymentMethod==='cash'&&<p className="info">{t('Cash order sent. Waiting for the kitchen to accept.','Cash order bhej diya. Kitchen ke confirmation ka intezaar hai.')}</p>}
    {o.paymentMethod==='online'&&(o.status==='new'||(o.status==='quoted'&&!o.destination))&&<p className="info">{t('Waiting for the kitchen to send your online bill. Come back here to pay.','Kitchen yahan online bill bhejega. Payment ke liye yahin wapas aayein.')}</p>}
    {o.status==='quoted'&&<Payment o={o} hi={hi} name={c.name} busy={busy} report={ref=>reply(o,'report',ref)}/>}
    {o.status==='checking'&&<p className="info">{t('Reference sent. The kitchen is checking your payment. Please do not pay again.','Reference mil gaya. Kitchen payment check kar raha hai. Dobara payment na karein.')}</p>}
    {o.status==='preparing'&&<p className="success">{t('We’re preparing your order. Follow its progress here.','Order ban raha hai. Update yahan milega.')}</p>}
    {o.status==='ready'&&<p className="success">{o.service==='delivery'?t('Packed and ready to go. We’ll update you here when it leaves.','Order pack ho gaya hai. Nikalte hi yahan update milega.'):t('Your previous order is ready. Call us to confirm collection.','Purana order tayyar hai. Humein call karein.')}</p>}
    {o.status==='dispatched'&&<DeliveryTracker o={o} hi={hi}/>}
    {o.status==='completed'&&o.service==='delivery'&&<p className="success">{t('Delivered. Thank you for ordering!','Delivery ho gayi. Shukriya!')}</p>}
    {o.status==='refunded'&&<p className="info">{t('The kitchen recorded a refund. Contact the kitchen for the reference.','Kitchen ne refund darj kiya hai. Reference ke liye kitchen se baat karein.')}</p>}
    {['new','quoted'].includes(o.status)&&(cancel===o.id?<div className="choices"><button disabled={busy} onClick={()=>askCancel('')}>{t('Keep order','Rehne dein')}</button><button disabled={busy} className="danger" onClick={()=>reply(o,'cancel')}>{t('Yes, cancel order','Haan, cancel karein')}</button></div>:<button className="cancel" disabled={busy} onClick={()=>askCancel(o.id)}>{t('Cancel order','Order cancel karein')}</button>)}
   </Receipt>)}
   <Contact c={c}/></>:<div className="empty"><ReceiptText/><h3>{t('No orders on this device','Abhi koi order nahi hai')}</h3><button className="primary" onClick={returnMenu}>{t('Explore menu','Menu dekhein')}</button></div>}
 </Drawer>}
 </>;
}
