'use client'
import {useCallback,useEffect,useRef,useState} from 'react';
import {localPin,pointFromGPS,shareDuration} from '@/lib/location';
import type {SharedPin,StaffTicket} from '@/lib/menu';
import {api,message,ShopError} from '../ui';

export type Share={session:string;pin:SharedPin};
type Trip={id:string;session:string;until:number};
function locate():Promise<SharedPin>{
 return new Promise((resolve,reject)=>{
  if(!navigator.geolocation)return reject(new Error('GPS is unavailable. Use a phone with location enabled.'));
  navigator.geolocation.getCurrentPosition(position=>{
   const pin=pointFromGPS(position.coords);
   if(!localPin(pin)||pin.accuracy>100)return reject(new Error('Check precise GPS in Ahmedabad and retry.'));
   resolve(pin);
  },e=>reject(new Error(e.code===1?'Enable location access for this website and retry.':'Could not get a GPS fix. Move near a window or outdoors and retry.')),
  {enableHighAccuracy:true,maximumAge:0,timeout:14000});
 });
}
function endTrip(trip:Trip){
 // Revoke only this tab’s session, even if another phone has begun sharing.
 return fetch('/api/cafe',{method:'POST',keepalive:true,cache:'no-store',
  headers:{'Content-Type':'application/json','X-Cafe-Request':'1'},
  body:JSON.stringify({action:'stop',id:trip.id,session:trip.session})
 }).then(r=>r.ok,()=>false);
}
export function useDeliverySharing(orders:StaffTicket[]|undefined,refresh:()=>Promise<void>){
 const [trip,setTrip]=useState<Trip|null>(null);
 const [starting,startId]=useState(''),[failed,failedId]=useState('');
 const [info,setInfo]=useState('');
 const active=useRef<Trip|null>(null);
 const pending=useRef<Trip|null>(null);
 const stop=useCallback(async(id:string)=>{
   const current=active.current;
   if(current&&current.id===id){
    active.current=null;setTrip(null);
    const ok=await endTrip(current);
    if(!ok)setInfo('GPS stopped on this phone. The last pin expires within one minute.');
   }else{
    try{await api({action:'stop',id})}catch(e){setInfo(message(e))}
   }
   await refresh();
 },[refresh]);
 const start=async(o:StaffTicket,dispatch?:(s:Share)=>Promise<void>)=>{
  if(active.current||pending.current)return;
  const next={id:o.id,session:crypto.randomUUID(),until:Date.now()+shareDuration};
  pending.current=next;startId(o.id);failedId('');setInfo('');
  try{
   const pin=await locate();
   if(pending.current!==next)return;
   const share={session:next.session,pin};
   if(dispatch)await dispatch(share);
   else await api({action:'share',id:o.id,share});
   if(pending.current!==next){void endTrip(next);return}
   active.current=next;setTrip(next);setInfo('Location sent just now.');
  }catch(e){
   if(pending.current===next){failedId(o.id);setInfo(e instanceof Error?e.message:message(e))}
  }finally{
   if(pending.current===next){pending.current=null;startId('');void refresh()}
  }
 };
 useEffect(()=>{
  const exit=()=>{
   const current=active.current;active.current=null;pending.current=null;
   if(current)void endTrip(current);
  };
  const hide=()=>{exit();setTrip(null);startId('')};
  window.addEventListener('pagehide',hide);
  return()=>{window.removeEventListener('pagehide',hide);exit()};
 },[]);
 useEffect(()=>{
  if(trip&&(!orders||!orders.some(o=>o.id===trip.id&&o.status==='dispatched'))){
   active.current=null;setTrip(null);void endTrip(trip);
  }
 },[orders,trip]);
 useEffect(()=>{
   if(!trip)return;
   let running=false;
   const update=async()=>{
    if(active.current!==trip||running)return;
    if(Date.now()>=trip.until){setInfo('Location session ended. Resume sharing if needed.');void stop(trip.id);return}
    if(document.hidden)return;
    running=true;
    try{
     const pin=await locate();
     if(active.current!==trip||document.hidden)return;
     await api({action:'position',id:trip.id,share:{session:trip.session,pin}});
     if(active.current===trip)setInfo('Updated '+new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit'}));
    }catch(e){
     if(active.current!==trip)return;
     if(e instanceof ShopError&&[401,403,409].includes(e.code)){active.current=null;setTrip(null);setInfo(message(e));return}
     setInfo('GPS update paused. Check precise location and internet. Retrying…');
    }finally{running=false}
   };
   const timer=setInterval(update,10000);
   document.addEventListener('visibilitychange',update);
   return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update)};
 },[trip,stop]);
 return {trip,starting,failed,info,start,stop};
}
