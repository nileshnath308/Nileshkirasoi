import {menu,money,type Cafe,type Item} from './menu';

export const home='https://nilesh-ki-rasoi.nearbypath32.chatgpt.site/';
export const collections=[
 {slug:'maggi',category:'Maggi',name:'Maggi',photo:'masala-maggi',
  title:'Maggi Delivery',
  intro:['Pick a bowl of vegetarian Maggi for a quick snack, or mix two flavours in one order.','Ek bowl Maggi lein ya ek hi order mein do alag flavours chunein.']},
 {slug:'maska-bun',category:'Buns',name:'Maska Bun',photo:'rabdi-maska-bun',
  title:'Maska Bun Delivery',
  intro:['A soft bakery bun with a layer of butter, known in Ahmedabad as bun maska. Choose a filling to go with your chai.','Naram bakery bun aur makkhan ki parat. Apni chai ke saath pasand ki filling chunein.']},
 {slug:'slices',category:'Slices',name:'Bread Slices',photo:'sing-slice',
  title:'Bread Slices & Toast',
  intro:['Choose a bakery bread snack to go with tea or add a slice to a larger order.','Chai ke saath bakery bread ka nashta lein ya apne order mein ek slice jodein.']}
] as const;
export type Collection=typeof collections[number];
export function categoryPath(group:Collection){return '/menu/'+group.slug}
export function pageUrl(group?:Collection){return group?home+'menu/'+group.slug:home}
export function pageTitle(name:string,group?:Collection){
 return group?group.title+' in Shyamal, Ahmedabad | '+name:name+' | Veg Snacks in Shyamal, Ahmedabad';
}
export function pageItems(cafe:Pick<Cafe,'hidden'>,group?:Collection){
 return menu.filter(d=>!cafe.hidden.includes(d.id)&&(!group||group.category===d.category));
}
export function visibleGroups(cafe:Pick<Cafe,'hidden'>){
 return collections.filter(group=>pageItems(cafe,group).length>0);
}
function list(names:string[]){
 return names.length>1?names.slice(0,-1).join(', ')+' and '+names.at(-1):names[0]||'';
}
export function pageDescription(cafe:Cafe&{hasUpi?:boolean},group?:Collection){
 const items=pageItems(cafe,group);
 const products=group?items.map(d=>d.name):visibleGroups(cafe).map(g=>g.name);
 const priceList=items.map(d=>cafe.prices[d.id]).filter(Boolean);
 const from=priceList.length===items.length&&priceList.length?' from '+money(Math.min(...priceList)):'';
 const offer=products.length?list(products)+from:'the vegetarian menu';
 const area='within 3 km of Shyamal, Ahmedabad';
 if(!cafe.accepting||!items.length)return 'Browse '+offer+' at '+cafe.name+'. Delivery is currently paused.';
 const payment=priceList.length===0?'Request a bill online.':cafe.hasUpi?'UPI or cash on delivery.':'Cash on delivery available.';
 return 'Order '+offer+'. '+money(cafe.deliveryFee)+' delivery '+area+'. '+payment;
}
export function pageImage(items:Item[],group?:Collection){
 const item=items.find(d=>d.id===(group?.photo||'masala-maggi'))||items[0];
 if(!item)return {url:home+'assets/mark.svg',alt:'Kitchen logo'};
 return {url:home+'assets/'+(item.id==='masala-maggi'?'hero-':'')+item.id+'.webp',alt:item.name};
}
export function jsonLd(cafe:Cafe&{hasUpi?:boolean},group?:Collection){
 const kitchen={'@id':home+'#kitchen'};
 const website={'@id':home+'#website'};
 const url=pageUrl(group);
 const name=pageTitle(cafe.name,group);
 const groups=group?[group]:visibleGroups(cafe);
 const graph:unknown[]=[
  {...kitchen,'@type':'Organization',name:cafe.name,url:home,logo:home+'assets/mark.svg',
   telephone:cafe.phone?'+91'+cafe.phone:undefined,
   areaServed:{'@type':'Place',name:'Within 3 km of Shyamal, Ahmedabad, Gujarat'}},
  {...website,'@type':'WebSite',name:cafe.name,url:home,publisher:kitchen,inLanguage:'en-IN'},
  {'@type':'WebPage',name,url,isPartOf:website,inLanguage:'en-IN',description:pageDescription(cafe,group),
   mainEntity:{'@type':'Menu',name:cafe.name+' '+(group?.name||'vegetarian')+' menu',url:url+'#menu',
    hasMenuSection:groups.map(g=>({
     '@type':'MenuSection',name:g.name,url:pageUrl(g),
     hasMenuItem:pageItems(cafe,g).map(d=>({
      '@type':'MenuItem',name:d.name,description:d.description[0],url:pageUrl(g)+'#'+d.id,
      image:home+'assets/'+d.id+'.webp',suitableForDiet:'https://schema.org/VegetarianDiet',
      offers:cafe.accepting&&cafe.prices[d.id]?{'@type':'Offer',price:cafe.prices[d.id],priceCurrency:'INR'}:undefined
     }))
    }))
   }}
 ];
 if(group)graph.push({'@type':'BreadcrumbList',itemListElement:[
  {'@type':'ListItem',position:1,name:cafe.name,item:home},
  {'@type':'ListItem',position:2,name:group.name,item:url}
 ]});
 return JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c');
}
export function sitemap(cafe:Pick<Cafe,'hidden'>){
 // These URLs are built exclusively from known slugs and menu asset identifiers.
 const urls=[undefined,...visibleGroups(cafe)].map(group=>{
  const images=group?pageItems(cafe,group).map(d=>home+'assets/'+d.id+'.webp'):
    (pageItems(cafe).length?[pageImage(pageItems(cafe)).url]:[]);
  return '  <url>\n    <loc>'+pageUrl(group)+'</loc>\n'+images.map(src=>
   '    <image:image><image:loc>'+src+'</image:loc></image:image>\n').join('')+'  </url>';
 });
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'+urls.join('\n')+'\n</urlset>\n';
}
