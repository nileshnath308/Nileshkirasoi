'use client'
import {useState,type FormEvent} from 'react';
import {ArrowUpRight,Check,Copy,Download,ExternalLink} from 'lucide-react';
import {initialCafe,menu,type Cafe} from '@/lib/menu';
import {listingUrl,providers,providerName} from '@/lib/delivery';

const portals={
 zomato:{register:'https://www.zomato.com/partner-with-us/new/',app:'https://apps.apple.com/in/app/zomato-restaurant-partner/id1515073489'},
 swiggy:{register:'https://partner-with-us.swiggy.com/onboard',app:'https://apps.apple.com/in/app/swiggy-owner/id1209732136'}
};
const out={target:'_blank',rel:'noopener noreferrer'};
export function priceSheet(c:Cafe){
 const values=menu.filter(item=>!c.hidden.includes(item.id)).map(item=>
  [item.category,item.name,'Veg',String(c.prices[item.id]??'')]);
 const rows=[['Category','Item','Type','Price (INR)'],...values];
 return rows.map(row=>row.map(x=>'"'+x.replaceAll('"','""')+'"').join(',')).join('\r\n');
}
type Props={
 draft:Cafe;change:(part:Partial<Cafe>)=>void;busy:boolean;notice:string;error:string;
 saveSettings:(e:FormEvent)=>Promise<void>;
};
export function Partners({draft,change,busy,notice,error,saveSettings}:Props){
 const [original]=useState({zomato:draft.zomato,swiggy:draft.swiggy});
 const [copyState,setCopyState]=useState('');
 const details=[draft.name,'Ahmedabad',draft.phone?'+91 '+draft.phone:'','Vegetarian home kitchen',draft.hours].filter(Boolean);
 const hasPdf=draft.name===initialCafe.name&&draft.phone===initialCafe.phone&&draft.deliveryFee===initialCafe.deliveryFee&&
   !draft.hidden.length&&menu.every(i=>draft.prices[i.id]===initialCafe.prices[i.id]);
 const edited=providers.some(k=>draft[k]!==original[k]);
 const invalid=providers.some(k=>draft[k]&&!listingUrl(k,draft[k]));
 const newLink=providers.some(k=>draft[k]&&draft[k]!==original[k]);
 return <form className="partners" onSubmit={e=>{
  if(invalid||!edited||busy){e.preventDefault();return}
  void saveSettings(e);
 }}>
  <div className="partner-intro">
   <div><h2>Delivery apps</h2>
    <p lang="hi">पहले अपना होम किचन रजिस्टर करें। मंज़ूरी मिलने के बाद ग्राहक को दिखने वाला लिंक जोड़ें।</p>
    <p className="secondary">This dashboard tracks direct delivery orders. Orders placed through partner apps stay in those apps.</p>
   </div>
  </div>
  <section className="partner-kit">
   <div><h3>Outlet details</h3><b>{draft.name}</b>
    <p>Home kitchen · Ahmedabad</p><p>{draft.phone?'+91 '+draft.phone:''}{draft.hours?' · '+draft.hours:''}</p>
    <button type="button" className="textbutton" onClick={async()=>{
     try{await navigator.clipboard.writeText(details.join('\n'));setCopyState('Copied')}catch{setCopyState('Select the details above to copy.')}
    }}><Copy/>Copy details</button> <span className="secondary" role="status">{copyState}</span>
   </div>
   <div><h3>Vegetarian menu</h3>
    <p className="secondary">Use the actual kitchen address in the private registration form.</p>
    <div className="kit-links">
     {hasPdf&&<a className="outline" href="/Nilesh-Ki-Rasoi-Menu.pdf" download><Download/>Menu PDF</a>}
     <a className="outline" href={'data:text/csv;charset=utf-8,%EF%BB%BF'+encodeURIComponent(priceSheet(draft))} download="Kitchen-menu.csv"><Download/>Price list CSV</a>
    </div>
   </div>
  </section>
  <div className="provider-list">
   {providers.map(k=>{
    const name=providerName[k],value=draft[k],url=listingUrl(k,value);
    const wrong=!!value&&!url;
    return <section key={k} className={'provider-card '+k}>
     <div className="between"><h3>{name}</h3><span className="provider-status">{original[k]?'Link published':'No link yet'}</span></div>
     <div className="kit-links">
      <a href={portals[k].register} className="primary" {...out}>Register on {name}<ArrowUpRight/></a>
      <a href={portals[k].app} className="textbutton" {...out}>iPhone app<ExternalLink/></a>
     </div>
     <label>Public {name} restaurant link
      <input type="url" inputMode="url" placeholder={'https://www.'+k+'.com/…'} aria-invalid={wrong}
       maxLength={1200} autoComplete="off" autoCapitalize="none" spellCheck={false} value={value}
       onChange={e=>change({[k]:e.target.value.trim()})}/>
     </label>
     {wrong?<p className="error" role="alert">Open your Ahmedabad outlet in a browser and paste its full {name} address. Short links won’t work.</p>:
      !url&&<p className="secondary">Leave blank to hide this option from customers.</p>}
     {value&&<div className="between">
      {url&&<a className="textbutton" href={url} {...out}>Check restaurant<ExternalLink/></a>}
      <button type="button" className="textbutton" onClick={()=>change({[k]:''})}>Remove link</button>
     </div>}
    </section>
   })}
  </div>
  {newLink&&!invalid&&<label className="verifyline" key={draft.zomato+'|'+draft.swiggy}><input type="checkbox" required/>I checked that the new links open my Ahmedabad kitchen and accept orders.</label>}
  <p className="secondary" lang="hi">OTP, PAN और बैंक की जानकारी सिर्फ़ संबंधित ऐप के आधिकारिक फ़ॉर्म में दें। FSSAI के लिए <a className="textbutton" href="https://foscos.fssai.gov.in/" {...out}>FoSCoS<ExternalLink/></a> देखें।</p>
  <div className="savebar">{error&&<p role="alert" className="error">{error}</p>}{notice&&<p role="status" className="success">{notice}</p>}
   <button type="submit" className="primary" disabled={busy||invalid||!edited}><Check/>{busy?'Saving…':'Save delivery links'}</button>
  </div>
 </form>
}
