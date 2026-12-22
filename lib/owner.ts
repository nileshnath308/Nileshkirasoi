import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '@/app/chatgpt-auth';

export async function ownerAccess(){
  const user=await getChatGPTUser();
  if(!user?.userId)return 'anonymous';
  const owner=env.CAFE_OWNER_EMAIL?.trim().toLowerCase();
  return owner && user.email.trim().toLowerCase()===owner ? 'owner' : 'visitor';
}
