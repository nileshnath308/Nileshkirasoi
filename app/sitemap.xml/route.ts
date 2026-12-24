import {env} from 'cloudflare:workers';
import {readCafe} from '@/lib/orders';
import {sitemap} from '@/lib/discovery';
export const dynamic='force-dynamic';
export async function GET(){
 try{
  if(!env.DB)throw new Error('Menu database unavailable');
  const cafe=await readCafe(env.DB);
  return new Response(sitemap(cafe),{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=120, must-revalidate'}});
 }catch{
  return new Response('Menu temporarily unavailable',{status:503,headers:{'Cache-Control':'no-store','Retry-After':'120'}});
 }
}
