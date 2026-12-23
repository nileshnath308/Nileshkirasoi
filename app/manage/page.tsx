import {ownerAccess} from '@/lib/owner';
import {chatGPTSignInPath,chatGPTSignOutPath} from '../chatgpt-auth';
import Manage from './Manage';

export const metadata={title:'Kitchen owner | Nilesh Ki Rasoi',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';
export default async function ManagePage({searchParams}:{searchParams:Promise<{tab?:string}>}){
 const delivery=(await searchParams)?.tab==='delivery';
 const returnTo=delivery?'/manage?tab=delivery':'/manage';
 const access=await ownerAccess();
 if(access==='owner')return <Manage delivery={delivery} signOut={chatGPTSignOutPath("/")}/>;
 return <main className="login">
   <img src="/assets/mark.svg" alt="" width={64} height={64}/>
   <h1>Kitchen owner</h1>
   <p>{access==='anonymous'?'Sign in with the site owner’s ChatGPT account to manage orders and prices.':'Only the kitchen owner can manage orders. Please switch accounts.'}</p>
   <a className="primary" href={access==='anonymous'?chatGPTSignInPath(returnTo):chatGPTSignOutPath(returnTo)} target="_top">{access==='anonymous'?'Sign in with ChatGPT':'Sign out'}</a>
   <a href="/">Back to menu</a>
 </main>
}
