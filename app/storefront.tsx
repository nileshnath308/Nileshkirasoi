import {cache} from 'react';
import {env} from 'cloudflare:workers';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {initialCafe} from '@/lib/menu';
import {readCafe} from '@/lib/orders';
import {collections,pageUrl,pageTitle,pageItems,pageDescription,pageImage,jsonLd} from '@/lib/discovery';
import Shop from './Shop';

export const storefront=cache(async()=>{
  try {
    if(!env.DB)throw new Error('Menu database unavailable');
    const {name,phone,hours,deliveryFee,accepting,hidden,prices,revision,zomato,swiggy,upi}=await readCafe(env.DB,env.CAFE_UPI_ID);
    return {name,phone,hours,deliveryFee,accepting,hidden,prices,revision,zomato,swiggy,hasUpi:Boolean(upi),upi:''};
  }catch{
    return {...initialCafe,upi:'',hasUpi:false};
  }
});
const getPage=cache(async(slug?:string)=>{
 const group=collections.find(g=>g.slug===slug);
 if(slug!==undefined&&!group)notFound();
 const cafe=await storefront();
 const dishes=pageItems(cafe,group);
 if(group&&!dishes.length)notFound();
 return {group,cafe,dishes};
});
export async function menuMetadata(slug?:string):Promise<Metadata>{
 const {group,cafe,dishes}=await getPage(slug);
 const url=pageUrl(group);
 const title=pageTitle(cafe.name,group);
 const description=pageDescription(cafe,group);
 const images=[pageImage(dishes,group)];
 return {title,description,alternates:{canonical:url},
   robots:{index:true,follow:true,'max-image-preview':'large'},
   openGraph:{type:'website',url,siteName:cafe.name,title,description,locale:'en_IN',images},
   twitter:{card:'summary_large_image',title,description,images}};
}
export async function MenuPage({slug}:{slug?:string}){
 const {group,cafe}=await getPage(slug);
 return <>
   <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(cafe,group)}}/>
   <Shop initial={cafe} group={group}/>
 </>;
}
