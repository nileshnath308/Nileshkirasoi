import type {Metadata} from 'next';
import {headers} from 'next/headers';
import {home} from '@/lib/discovery';
import {MenuPage,menuMetadata} from './storefront';

export const dynamic='force-dynamic';
export async function generateMetadata():Promise<Metadata>{
 const metadata=await menuMetadata();
 if((await headers()).get('host')===new URL(home).host)
  metadata.verification={google:'jPEl7gerc7nDxU2Fn8eYiQHLFJFzHezodGrBDzt-CcU'};
 return metadata;
}
export default function Page(){return <MenuPage/>}
