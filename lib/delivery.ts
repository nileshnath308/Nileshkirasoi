export const providers=['zomato','swiggy'] as const;
export type Provider=typeof providers[number];
export const providerName={zomato:'Zomato',swiggy:'Swiggy'} as const;

// Share only direct outlet URLs. Discard tracking parameters and never follow redirects on the server.
export function listingUrl(provider:Provider,input:string):string {
 const value=input.trim();
 if(value.length>1200 || !/^https:\/\//i.test(value) || /[\s\\]/.test(value))return '';
 try {
  const url=new URL(value);
  if(url.port||url.username||url.password||url.protocol!=='https:')return '';
  const domain=provider+'.com';
  if(url.hostname!==domain&&url.hostname!=='www.'+domain)return '';
  const path=url.pathname.replace(/\/$/,'');
  if(provider==='zomato'){
   const match=/^\/ahmedabad\/([a-z0-9]+(?:-[a-z0-9]+)+)(?:\/order)?$/i.exec(path);
   if(!match||/^(?:restaurants|order-online|delivery|partner-with-us|order-food-online|best-restaurants)$/i.test(match[1]))return '';
   return 'https://www.zomato.com/ahmedabad/'+match[1]+'/order';
  }
  if(!/^\/city\/ahmedabad\/[a-z0-9-]+-rest[0-9]+$/i.test(path)&&
     !/^\/restaurants\/[a-z0-9-]+-ahmedabad-(?:rest)?\d+$/i.test(path))return '';
  return 'https://www.swiggy.com'+path;
 }catch{return ''}
}
