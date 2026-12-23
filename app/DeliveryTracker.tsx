'use client'
import {useEffect,useRef,useState} from 'react';
import {Bike,ExternalLink,MapPin} from 'lucide-react';
import {driverTTL} from '@/lib/location';
import type {DriverFix,Ticket} from '@/lib/menu';

// Only fetch the tiles visible in this viewport. The precise marker stays in the browser.
function RiderMap({fix}:{fix:DriverFix}){
 const box=useRef<HTMLDivElement>(null);
 const [size,setSize]=useState({w:0,h:0});
 const [failed,fail]=useState(false);
 const [zoom,setZoom]=useState(15);
 useEffect(()=>{
  const el=box.current;if(!el)return;
  const update=()=>setSize({w:el.clientWidth,h:el.clientHeight});
  update();const observer=new ResizeObserver(update);observer.observe(el);
  return()=>observer.disconnect();
 },[]);
 const scale=2**zoom;
 const x=(fix.lng+180)/360*scale*256-size.w/2;
 const y=(1-Math.asinh(Math.tan(fix.lat*Math.PI/180))/Math.PI)/2*scale*256-size.h/2;
 const tiles=[];
 if(size.w&&size.h)for(let i=Math.floor(x/256);i<Math.ceil((x+size.w)/256);i++){
  for(let j=Math.floor(y/256);j<Math.ceil((y+size.h)/256);j++){
   tiles.push(<img key={zoom+'-'+i+'-'+j} alt="" referrerPolicy="origin" width="256" height="256"
    style={{left:Math.round(i*256-x),top:Math.round(j*256-y)}}
    src={'https://tile.openstreetmap.org/'+zoom+'/'+i+'/'+j+'.png'} onError={()=>fail(true)}/>);
  }
 }
 return <div ref={box} className="rider-map" aria-label="Delivery location">
   {failed?<button type="button" onClick={()=>fail(false)}>Map unavailable · Retry</button>:<>
    {tiles}<span className="rider-dot"><Bike/></span>
    <div className="rider-zoom"><button aria-label="Zoom in" disabled={zoom>=17} onClick={()=>setZoom(z=>z+1)}>+</button>
     <button aria-label="Zoom out" disabled={zoom<=13} onClick={()=>setZoom(z=>z-1)}>−</button></div>
    <a className="rider-credit" target="_blank" rel="noopener noreferrer" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
   </>}
 </div>
}
export function DeliveryTracker({o,hi}:{o:Ticket;hi:boolean}){
 const t=(en:string,h:string)=>hi?h:en;
 const [now,tick]=useState(()=>Date.now());
 useEffect(()=>{
  const timer=setInterval(()=>tick(Date.now()),2000);
  return()=>clearInterval(timer);
 },[]);
 const location=o.driver;
 const age=location?Math.max(0,now-location.at):Infinity;
 const fresh=location&&age<driverTTL&&location.at<=now+driverTTL;
 return <section className="rider-view">
  <strong><Bike/>{t('On the way','Order raste mein hai')}</strong>
  {fresh?<><p className="secondary" role="status">{t('Live location','Live location')} · {age<10000?t('Just updated','Abhi update hua'):Math.floor(age/1000)+t(' sec ago',' sec pehle')} · ±{location.accuracy} m</p>
    <RiderMap fix={location}/>
    <a className="outline wide" target="_blank" rel="noopener noreferrer" href={'https://www.google.com/maps/search/?api=1&query='+location.lat+'%2C'+location.lng}><MapPin/>{t('Open in Google Maps','Google Maps mein dekhein')}<ExternalLink/></a>
   </>:<p className="secondary">{t('Waiting for a fresh location. This map updates automatically while the delivery person shares GPS.','Nayi location ka intezaar hai. GPS milte hi map apne aap dikhega.')}</p>}
 </section>
}
