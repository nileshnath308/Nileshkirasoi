'use client'
import {useRef,useState,useEffect} from 'react';
import {Check,LocateFixed,MapPin,Trash2} from 'lucide-react';
import {localAreas,localPin,pointFromGPS} from '@/lib/location';
import {api,message,ShopError} from './ui';
import type {SharedPin} from '@/lib/menu';

export function CheckoutSteps({step,hi}:{step:1|2|3;hi:boolean}){
 const names=hi?['Cart','Jaankari','Payment']:['Cart','Details','Payment'];
 return <ol className="checkout-steps" aria-label="Checkout">
   {names.map((label,i)=><li key={label} aria-current={step===i+1?'step':undefined} className={step>i?'reached':''}>
     <span>{step>i+1?<Check aria-label="Done"/>:i+1}</span>{label}
   </li>)}
 </ol>
}

type LocationProps={
 hi:boolean;postcode:string;setPostcode:(s:string)=>void;area:string;setArea:(s:string)=>void;pin:SharedPin|null;setPin:(p:SharedPin|null)=>void;
 locating:boolean;setLocating:(pending:boolean)=>void;busy:boolean
};
export function LocationField({hi,postcode,setPostcode,area,setArea,pin,setPin,locating,setLocating,busy}:LocationProps){
 const t=(en:string,h:string)=>hi?h:en;
 const [info,setInfo]=useState('');
 const attempt=useRef(0);
 useEffect(()=>()=>{attempt.current++},[]);
 function share(){
  if(locating||busy)return;
  const current=++attempt.current;
  function failed(){
   if(current!==attempt.current)return;
   setLocating(false);
   setInfo(t('Allow precise location in browser settings and try again at your delivery address.','Browser mein precise location allow karke delivery address se dobara koshish karein.'));
  }
  setInfo('');setLocating(true);
  try{
   if(!navigator.geolocation){failed();return}
   navigator.geolocation.getCurrentPosition(async({coords})=>{
     if(current!==attempt.current)return;
     const point=pointFromGPS(coords);
     try{
       if(!localPin(point))return setInfo(t('Delivery is limited to 3 km around Shyamal, Ahmedabad.','Delivery Shyamal, Ahmedabad se 3 km tak hi hai.'));
       if(point.accuracy>100)return setInfo(t('GPS is too imprecise. Turn on precise location and retry near a window.','Precise location on karke khidki ke paas dobara try karein.'));
       await api({action:'zone',pin:{...point,consent:true}});
       if(current===attempt.current)setPin(point);
     }catch(e){
       if(current===attempt.current)setInfo(e instanceof ShopError&&e.code===422?
         t('Outside our 3 km delivery area. Check your GPS at the delivery address.','Aap 3 km ki range se bahar hain. Delivery address se GPS check karein.'):message(e));
     }finally{if(current===attempt.current)setLocating(false)}
   },failed,{enableHighAccuracy:true,timeout:16000,maximumAge:0});
  }catch{failed()}
 }
 function remove(){
  ++attempt.current;setLocating(false);setPin(null);setInfo('');
 }
 return <>
  <div className="address-grid">
  <label>{t('Area in Ahmedabad','Ahmedabad ka area')}
   <input type="text" list="local-areas" required autoComplete="off" maxLength={64}
     value={area} onChange={e=>setArea(e.target.value)} placeholder={t('e.g. Shyamal or Satellite','Jaise Shyamal ya Satellite')}/>
  </label>
  <label>{t('PIN code','PIN code')}<input type="text" inputMode="numeric" autoComplete="postal-code" placeholder="380015"
    maxLength={6} minLength={6} required value={postcode} onChange={e=>setPostcode(e.target.value.replace(/[^0-9]/g,''))}/></label>
  </div>
  <datalist id="local-areas">{localAreas.map(a=><option value={a} key={a}/>)}</datalist>
  <div className="location-control">
   <div className="between">
    <b><MapPin/>{t('Delivery pin','Delivery pin')} <small>{t('(required)','(zaroori)')}</small></b>
    {pin||locating?<button className="textbutton" type="button" disabled={busy} onClick={remove}>
     {pin?<><Trash2/>{t('Remove','Hatayein')}</>:t('Cancel','Rokein')}
    </button>:<button className="textbutton" type="button" disabled={busy} onClick={share}><LocateFixed/>{t('Check my location','Location check karein')}</button>}
   </div>
   <p role="status" className={pin?"pin-ok":info?"pin-error":"secondary"}>{locating?t('Finding your location…','Location dhoondh rahe hain…'):pin?
    t('Delivery available · within 3 km','Delivery milegi · 3 km ke andar'):info}</p>
   <p className="secondary">{t('Check once from your delivery address. We use this pin to check the 3 km limit and deliver your order. It is removed when the order closes.','Delivery address se ek baar GPS check karein. Pin se 3 km ki range check hogi aur delivery hogi. Order band hone par pin hat jayega.')}</p>
  </div>
 </>
}
