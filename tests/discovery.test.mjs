import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {initialCafe,menu} from '../lib/menu.ts';
import {collections,home,pageUrl,sitemap,visibleGroups,jsonLd,pageDescription,pageTitle,pageItems,pageImage} from '../lib/discovery.ts';
const cafe={...initialCafe,hasUpi:true};
const parse=(c,g)=>JSON.parse(jsonLd(c,g))['@graph'];
const items=(c,g)=>parse(c,g).find(e=>e['@type']==='WebPage').mainEntity.hasMenuSection.flatMap(e=>e.hasMenuItem);
test('Three unique category pages cover the visible menu with valid canonical URLs and images',()=>{
 const xml=sitemap(cafe);
 const pages=[undefined,...collections];
 assert.equal(new Set(pages.map(g=>pageTitle(cafe.name,g))).size,pages.length);
 assert.equal(new Set(pages.map(g=>pageDescription(cafe,g))).size,pages.length);
 assert.deepEqual([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]),pages.map(pageUrl));
 assert.equal(items(cafe).length,menu.length);
 assert.doesNotMatch(xml.slice(xml.indexOf('<urlset')),/manage|\/api\/|#|\?/);
 for(const g of collections){
   const dishes=pageItems(cafe,g);
   assert.ok(dishes.length);
   assert.deepEqual(items(cafe,g).map(e=>e.name),dishes.map(d=>d.name));
   for(const d of dishes){
     assert.ok(existsSync('public/assets/'+d.id+'.webp'));
     assert.ok(xml.includes(home+'assets/'+d.id+'.webp'));
   }
   assert.equal(parse(cafe,g).at(-1).itemListElement[1].item,pageUrl(g));
 }
});
test('Hidden items and empty categories disappear without a redeploy',()=>{
 const maggi=collections[0];
 const one={...cafe,hidden:['masala-maggi']};
 assert.ok(!pageImage(pageItems(one)).url.includes('masala-maggi'));
 assert.doesNotMatch(jsonLd(one),/masala-maggi/);
 const none={...cafe,hidden:pageItems(cafe,maggi).map(d=>d.id)};
 assert.ok(!visibleGroups(none).includes(maggi));
 assert.ok(!sitemap(none).includes(pageUrl(maggi)));
 assert.ok(!jsonLd(none).includes(pageUrl(maggi)));
});
test('Metadata reflects current fees, prices, and pauses without disclosing payment details',()=>{
 const c={...cafe,name:'Test <Kitchen>',deliveryFee:25,upi:'private@example',prices:{...cafe.prices,'masala-maggi':35}};
 assert.match(pageDescription(c,collections[0]),/₹35/);
 assert.match(pageDescription(c,collections[0]),/₹25/);
 assert.equal(items(c,collections[0])[0].offers.price,35);
 assert.doesNotMatch(jsonLd(c),/private@example|<Kitchen>/);
 assert.ok(items({...c,accepting:false}).every(d=>!d.offers));
 assert.match(pageDescription({...c,accepting:false}),/paused/);
 assert.doesNotMatch(pageDescription({...c,prices:{}}),/cash on delivery/i);
});
