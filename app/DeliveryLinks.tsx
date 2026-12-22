import {Bike,ArrowUpRight} from 'lucide-react';
import type {Cafe} from '@/lib/menu';
import {listingUrl,providers,providerName} from '@/lib/delivery';
export function DeliveryLinks({c,hi}:{c:Cafe;hi:boolean}){
 const links=providers.map(key=>({key,url:listingUrl(key,c[key]||'')})).filter(x=>x.url);
 if(!links.length)return null;
 return <section className="delivery-links" aria-label="Delivery options">
  <div><strong><Bike/>{hi?'Delivery apps':'Also available on'}</strong>
   <p className="secondary">{hi?'App se order karein toh wahin payment aur tracking karein.':'Orders placed on these apps are paid for and tracked there.'}</p>
  </div>
  <div className="kit-links">{links.map(({key,url})=><a key={key} className="outline" href={url} target="_blank" rel="noopener noreferrer">{providerName[key]}<ArrowUpRight/></a>)}</div>
 </section>
}
