'use client'
import {useRef,useState,useEffect} from 'react';
import {Check,LocateFixed,MapPin,Trash2} from 'lucide-react';
import {localAreas,localPin,roundPin} from '@/lib/location';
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
   setInfo(t('Location unavailable. You can continue with your typed address.','Location nahi mili. Pata likhkar aage badhein.'));
  }
  setInfo('');setLocating(true);
  try{
   if(!navigator.geolocation){failed();return}
   navigator.geolocation.getCurrentPosition(({coords})=>{
     if(current!==attempt.current)return;
     const point={lat:coords.latitude,lng:coords.longitude,accuracy:coords.accuracy};
     setLocating(false);
     if(!localPin(point)){
      setInfo(t('We couldn’t place this pin in Ahmedabad. Enter your area to continue.','Ahmedabad ka pin nahi mila. Apna area likhkar aage badhein.'));
      return;
     }
     setPin(roundPin(point));
   },failed,{enableHighAccuracy:false,timeout:9000,maximumAge:0});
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
    <b><MapPin/>{t('Location pin','Location pin')} <small>{t('(optional)','(marzi se)')}</small></b>
    {pin||locating?<button className="textbutton" type="button" disabled={busy} onClick={remove}>
     {pin?<><Trash2/>{t('Remove','Hatayein')}</>:t('Skip','Chhodein')}
    </button>:<button className="textbutton" type="button" disabled={busy} onClick={share}><LocateFixed/>{t('Share once','Ek baar bhejein')}</button>}
   </div>
   <p role="status" className="secondary">{locating?t('Finding your location…','Location dhoondh rahe hain…'):pin?
    t('Pin added · approximate accuracy '+pin.accuracy+' m.','Pin jud gaya · lagbhag '+pin.accuracy+' m.'):info}</p>
   <p className="secondary">{t('Share your approximate location once for this delivery. We remove it when the order closes.','Pin jodne par aage badhte hi kitchen ko ek baar aapki lagbhag location milegi. Order band hone par pin hat jayega.')}</p>
  </div>
 </>
}
