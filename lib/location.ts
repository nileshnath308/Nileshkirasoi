import type {SharedPin} from './menu';

export const localAreas=['Shyamal','Satellite','Jodhpur','Ambawadi','Vejalpur','Prahlad Nagar','Vasna','Anand Nagar'];
export const radiusMeters=3000;
export const driverTTL=60000;
export const shareDuration=90*60*1000;
export function metersBetween(a:Pick<SharedPin,'lat'|'lng'>,b:Pick<SharedPin,'lat'|'lng'>){
 const rad=Math.PI/180;
 const h=Math.sin((a.lat-b.lat)*rad/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lng-b.lng)*rad/2)**2;
 return 12742000*Math.asin(Math.min(1,Math.sqrt(h)));
}
export const pointFromGPS=(coords:GeolocationCoordinates):SharedPin=>({
 lat:Number(coords.latitude.toFixed(5)),lng:Number(coords.longitude.toFixed(5)),accuracy:Math.ceil(coords.accuracy)
});
export function validArea(input:string) {
 const s=input.trim();
 return s.length>=2 && s.length<=64 && /^[\p{L}\p{M}\p{N} .'’()-]+$/u.test(s)
    && /\p{L}/u.test(s) && !/^(ahmedabad|amdavad|અમદાવાદ|अहमदाबाद|gujarat|india)$/i.test(s);
}
export function validName(input:string) {
 const s=input.trim();
 return s.length<=60 && /\p{L}/u.test(s) && /^[\p{L}\p{M} .'’\-‌‍]+$/u.test(s);
}
// Coarse bounds catch a GPS fix far from Ahmedabad. They are not proof of location.
export function localPin(p:SharedPin) {
 return p.lat>=22.85 && p.lat<=23.22 && p.lng>=72.35 && p.lng<=72.82 &&
        Number.isFinite(p.accuracy) && p.accuracy>=0 && p.accuracy<=10000;
}
export function roundPin(p:SharedPin):SharedPin {
 return {lat:Number(p.lat.toFixed(5)),lng:Number(p.lng.toFixed(5)),accuracy:Math.ceil(p.accuracy)};
}

export function validDeliveryAddress(input:string){
 const s=input.trim();
 return s.length>=8 && s.length<=200 && /\p{L}/u.test(s) && !/[\p{Cc}\p{Bidi_Control}<>]/u.test(s);
}
export function validPostcode(input:string){
 // Preliminary delivery region check. The kitchen still approves the actual address.
 return /^38(?:0|2)[0-9]{3}$/.test(input.trim());
}
