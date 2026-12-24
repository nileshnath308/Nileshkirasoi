import {Bike,ChevronRight} from 'lucide-react';
import {categoryPath,visibleGroups,type Collection} from '@/lib/discovery';
import {money,type Cafe,type Item} from '@/lib/menu';

type Props={items:Item[];hi:boolean};
export function CategoryIntro({group,items,hi}:Props&{group:Collection}){
 const feature=items.find(d=>d.id===group.photo)||items[0];
 return <section className="menu-cover">
  <div className="wrap">
   <div className="cover-copy">
    <div className="crumbs"><a href="/#menu">{hi?'Poora menu':'Full menu'}</a><ChevronRight/>{group.name}</div>
    <h1>{group.name} <em>{hi?'Shyamal mein':'in Shyamal'}</em></h1>
    <p>{group.intro[hi?1:0]}</p>
   </div>
   {feature&&<img src={'/assets/'+feature.id+'.webp'} alt={feature.name} fetchPriority="high"/>}
  </div>
 </section>;
}
export function DeliveryNotes({c,items,group,hi}:Props&{c:Cafe&{hasUpi:boolean};group?:Collection}){
 const t=(a:string,b:string)=>hi?b:a;
 const options=items.filter(item=>c.prices[item.id]);
 const first=options[0],second=options.at(-1);
 const pair=first&&second&&first!==second;
 const more=visibleGroups(c).filter(g=>g.slug!==group?.slug);
 return <section className="kitchen-notes" aria-label="Delivery and menu information">
  <div>
   <span className="service-title"><Bike/>{t('Home delivery','Home delivery')}</span>
   <h2>{t('Around Shyamal, Ahmedabad','Shyamal, Ahmedabad mein')}</h2>
   <p>{t(c.name+' delivers vegetarian snacks within 3 km of Shyamal Cross Road. Check your location from the delivery address at checkout.',
      c.name+' se Shyamal Cross Road ke 3 km ke andar veg nashta milta hai. Checkout par delivery address se location check karein.')}</p>
   {more.length>0&&<div className="browse-links">{more.map(g=><a key={g.slug} href={categoryPath(g)}>{g.name}</a>)}</div>}
  </div>
  <div className="order-facts">
   <details open><summary>{t('How much is delivery?','Delivery ka charge kitna hai?')}</summary>
    <p>{t('Delivery costs '+money(c.deliveryFee)+' per order, even if you mix items from different sections.',
     'Ek order par '+money(c.deliveryFee)+' delivery charge lagta hai, alag sections se items lene par bhi.')}
     {pair&&<> {t('For example, one '+first.name+' and one '+second.name+' come to ','Ek '+first.name+' aur ek '+second.name+' ka total delivery ke saath ')}
      <b>{money(c.prices[first.id]+c.prices[second.id]+c.deliveryFee)}</b>{t(' including delivery.',' hai.')}</>}
    </p>
   </details>
   <details><summary>{t('How can I pay?','Payment kaise karun?')}</summary>
    <p>{t(c.hasUpi?'Pay online by UPI and send the reference for verification, or select cash on delivery for a fully priced order.':'Select cash on delivery for a fully priced order or request an online bill.',
     c.hasUpi?'UPI se pay karke reference bhejein, ya poora bill dikhne par cash on delivery chunein.':'Poora bill dikhne par cash on delivery chunein ya online bill maangein.')}</p>
   </details>
   <details><summary>{t('Where can I track my order?','Order kaise track karun?')}</summary>
    <p>{t('Open My orders in the browser you used to order. When your order is on the way, the map shows the latest shared delivery location.',
      'Jis browser se order diya tha, usmein Mere orders kholein. Delivery shuru hone par share ki hui location map par dikhegi.')}</p>
   </details>
  </div>
 </section>
}
