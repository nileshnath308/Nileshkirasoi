import type {SharedPin} from './menu';

export const localAreas = [
 'Ambawadi','Bodakdev','Bopal','Chandkheda','Ghatlodia','Gota','Gurukul',
 'Iscon','Jodhpur','Maninagar','Memnagar','Naranpura','Navrangpura','Paldi',
 'Prahlad Nagar','Satellite','SG Highway','Shyamal','South Bopal','Thaltej',
 'Vastrapur','Vejalpur','Vasna','Wadaj'
];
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
 return {lat:Number(p.lat.toFixed(3)),lng:Number(p.lng.toFixed(3)),accuracy:Math.max(100,Math.ceil(p.accuracy/100)*100)};
}

export function validDeliveryAddress(input:string){
 const s=input.trim();
 return s.length>=8 && s.length<=200 && /\p{L}/u.test(s) && !/[\p{Cc}\p{Bidi_Control}<>]/u.test(s);
}
export function validPostcode(input:string){
 // Preliminary delivery region check. The kitchen still approves the actual address.
 return /^38(?:0|2)[0-9]{3}$/.test(input.trim());
}
