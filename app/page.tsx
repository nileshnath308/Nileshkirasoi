import {cache} from 'react';
import {env} from 'cloudflare:workers';
import type {Metadata} from 'next';
import {headers} from 'next/headers';
import {initialCafe, menu, menuTitle} from '@/lib/menu';
import {readCafe} from '@/lib/orders';
import Shop from './Shop';

export const dynamic='force-dynamic';
const home='https://nilesh-ki-rasoi.nearbypath32.chatgpt.site/';
const hero=home+'assets/hero-masala-maggi.webp';

// Share the same visible dishes and prices between the initial HTML and the menu markup.
// Only public storefront fields are allowed through to the browser.
const storefront=cache(async()=>{
  try {
    if(!env.DB)throw new Error("Menu database unavailable");
    const {name, phone, hours, deliveryFee, accepting, hidden, prices, revision, zomato, swiggy}
      =await readCafe(env.DB);
    return {name, phone, hours, deliveryFee, accepting, hidden, prices, revision,
      zomato, swiggy, upi:'', hasUpi:false};
  } catch {
    // Keep the menu readable while the existing client-side refresh retries.
    return {...initialCafe,upi:'',hasUpi:false};
  }
});

export async function generateMetadata():Promise<Metadata>{
  const {name}=await storefront();
  const title=menuTitle(name);
  const description='Explore the vegetarian menu at '+name+' in Ahmedabad. Find masala Maggi, chocolate slices and rabdi maska buns, with local home delivery.';
  const images=[{url:hero,alt:'Masala Maggi with tomatoes and fresh coriander'}];
  return {
    title,description,alternates:{canonical:home},
    // Only the registered production host should verify this Search Console property.
    verification:(await headers()).get('host')===new URL(home).host
      ? {google:'jPEl7gerc7nDxU2Fn8eYiQHLFJFzHezodGrBDzt-CcU'} : undefined,
    robots:{index:true,follow:true,'max-image-preview':'large'},
    openGraph:{type:'website',url:home,siteName:name,title,description,locale:'en_IN',images},
    twitter:{card:'summary_large_image',title,description,images}
  };
}

export default async function Page(){
  const cafe=await storefront();
  const dishes=menu.filter(item=>!cafe.hidden.includes(item.id));
  const kitchen={'@id':home+'#kitchen'};
  const website={'@id':home+'#website'};
  const data={
    '@context':'https://schema.org',
    '@graph':[
      {...kitchen,'@type':'Organization',name:cafe.name,url:home,logo:home+'assets/mark.svg',
        telephone:cafe.phone?'+91'+cafe.phone:undefined,
        areaServed:{'@type':'City',name:'Ahmedabad',containedInPlace:{'@type':'State',name:'Gujarat'}}},
      {...website,'@type':'WebSite',name:cafe.name,url:home,publisher:kitchen,inLanguage:'en-IN'},
      {'@type':'WebPage',name:menuTitle(cafe.name),url:home,isPartOf:website,inLanguage:'en-IN',
        mainEntity:{'@type':'Menu',name:cafe.name+' vegetarian menu',url:home+'#menu',
          hasMenuSection:[...new Set(dishes.map(d=>d.category))].map(category=>({
            '@type':'MenuSection',name:category,
            hasMenuItem:dishes.filter(d=>d.category===category).map(d=>({
              '@type':'MenuItem',name:d.name,description:d.description[0],
              image:home+'assets/'+d.id+'.webp',suitableForDiet:'https://schema.org/VegetarianDiet',
              offers:cafe.accepting&&cafe.prices[d.id]?
                {'@type':'Offer',price:cafe.prices[d.id],priceCurrency:'INR'}:undefined
            }))
          }))
        }}
    ]
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data).replace(/</g,'\\u003c')}}/>
    <Shop initial={cafe}/>
  </>;
}
