import {readRequest,limitRequests} from '@/lib/request-guard';
import {env} from 'cloudflare:workers';
import {operate,OrderError,readCafe} from '@/lib/orders';
import {ownerAccess} from '@/lib/owner';

export const dynamic="force-dynamic";
const respond=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
function fail(error:unknown){
  if(error instanceof OrderError)return respond({error:error.message},error.code);
  return respond({error:"Couldn’t reach the kitchen. Please try again."},503)
}
export async function GET(){
  try{
    if(!env.DB)throw Error();
    const cafe=await readCafe(env.DB,env.CAFE_UPI_ID);
    // The storefront needs only availability. Payment details belong to the order.
    return respond({cafe:{...cafe,upi:'',hasUpi:Boolean(cafe.upi)}});
  }catch(e){return fail(e)}
}
export async function POST(request:Request){
  try{
    const body=await readRequest(request);
    if(!env.DB)throw Error();
    await limitRequests(env.DB,body,request.headers.get('cf-connecting-ip'));
    return respond(await operate(env.DB,body,await ownerAccess()==="owner",env.CAFE_UPI_ID,env.KITCHEN_ORIGIN));
  }catch(e){return fail(e)}
}
