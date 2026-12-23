export type Item={id:string;name:string;category:string;description:[string,string];keywords:string};

export type Cafe={zomato:string;swiggy:string;name:string;deliveryFee:number;phone:string;hours:string;revision:number;accepting:boolean;upi:string;hidden:string[];prices:Record<string,number>};
export type Line={id:string;qty:number;price:number|null};
export type Status='new'|'quoted'|'checking'|'refunded'|'preparing'|'ready'|'dispatched'|'completed'|'cancelled';
export type PaymentMethod='online'|'cash';
export type DriverFix=SharedPin & {at:number;ageMs:number};
export type Ticket={paymentMethod:PaymentMethod;driver:DriverFix|null;service:'delivery'|'pickup';deliveryFee:number|null;id:string;created:number;updated:number;destination:string|null;paidAt:number|null;retry:boolean;status:Status;lines:Line[];total:number|null};
export type SharedPin={lat:number;lng:number;accuracy:number};
export type StaffTicket=Ticket & {deliveryAddress:string|null;postcode:string|null;area:string|null;pin:SharedPin|null;phone:string;customer:string;notes:string;paymentRef:string|null;refundRef:string|null};
export const menu:Item[]=[
  {"id":"masala-maggi","name":"Masala Maggi","category":"Maggi","description":["Onion, tomato, chilli and a little fresh coriander.","Pyaaz, tamatar, laal mirch aur taaza dhaniya."],"keywords":"masala maggie meggi masaledar noodles masala मैगी मैग्गी मेगी मसाला नूडल्स snack snacks nashta नाश्ता नास्ता "},
  {"id":"cheese-maggi","name":"Cheese Maggi","category":"Maggi","description":["Creamy masala noodles with grated cheese and chilli flakes.","Masala noodles, kasa hua cheese aur kuti laal mirch."],"keywords":"cheesy chees meggi maggie noodles मैगी मैग्गी चीज चीज़ चीज़ नूडल्स snack snacks nashta नाश्ता नास्ता "},
  {"id":"vegetable-maggi","name":"Vegetable Maggi","category":"Maggi","description":["Carrots, peas, capsicum and sweetcorn tossed with noodles.","Gajar, matar, shimla mirch aur corn wali Maggi."],"keywords":"veg veggie sabzi veggies maggie meggi noodles मैगी मैग्गी वेज वेजिटेबल सब्जी नूडल्स snack snacks nashta नाश्ता नास्ता "},
  {"id":"butter-maggi","name":"Butter Maggi","category":"Maggi","description":["Golden masala noodles with melted butter and black pepper.","Pighla hua makkhan aur kali mirch wali Maggi."],"keywords":"buttery maggie meggi makkhan noodles मैगी मैग्गी बटर मक्खन नूडल्स snack snacks nashta नाश्ता नास्ता "},
  {"id":"slice","name":"Slice","category":"Slices","description":["Two soft slices of plain white bakery bread.","Bakery ki do naram bread slices."],"keywords":"plain slice bread chai toast sada saadi सादी सादा ब्रेड स्लाइस स्लाईस snack snacks nashta नाश्ता नास्ता "},
  {"id":"butter-slice","name":"Butter Slice","category":"Slices","description":["Warm toast with butter spread to the edges.","Garam toast par makkhan ki parat."],"keywords":"bread toast butter makkhan मक्खन बटर ब्रेड स्लाइस स्लाईस snack snacks nashta नाश्ता नास्ता "},
  {"id":"sing-slice","name":"Sing Slice","category":"Slices","description":["Buttered bread topped with crunchy masala peanuts.","Makkhan lagi bread aur chatpati masala moongfali."],"keywords":"singh seeng shing mungfali moongfali peanut bread masala chai सिंग सींग सिंगदाना मूंगफली मूँगफली ब्रेड स्लाइस स्लाईस સીંગ સ્લાઇસ snack snacks nashta नाश्ता नास्ता "},
  {"id":"chocolate-slice","name":"Chocolate Slice","category":"Slices","description":["Lightly toasted bread with smooth chocolate spread.","Halka toast kiya hua bread aur chocolate spread."],"keywords":"चॉकलेट स्लाइस चाकलेट ब्रेड choco chocolate bread toast snacks"},
  {"id":"maska-bun","name":"Maska Bun","category":"Buns","description":["Soft bakery bun with a thick layer of whipped butter.","Naram bun mein phente hue makkhan ki moti parat."],"keywords":"bun maska muska butter chai bread मक्खन मस्का मसका बन बुन snack snacks nashta नाश्ता नास्ता "},
  {"id":"jam-maska-bun","name":"Jam Maska Bun","category":"Buns","description":["A warm bun with butter and mixed-fruit jam.","Garam bun, makkhan aur mixed fruit jam."],"keywords":"bun maska fruit jam muska butter chai jaam जाम जैम मस्का मसका बन बुन snack snacks nashta नाश्ता नास्ता "},
  {"id":"chocolate-maska-bun","name":"Chocolate Maska Bun","category":"Buns","description":["A soft bun filled with butter and chocolate spread.","Naram bun mein makkhan aur chocolate spread."],"keywords":"चॉकलेट मस्का बन चाकलेट मस्काबन maskabun bunmaska choco chocolate butter snacks"},
  {"id":"rabdi-maska-bun","name":"Rabdi Maska Bun","category":"Buns","description":["A soft buttered bun filled with thick, creamy rabdi.","Makkhan lage naram bun mein gaadhi malai wali rabdi."],"keywords":"rabki rabri rabadi rabdee rabdi maskabun bun maska malai milk dessert mithai meetha रबड़ी रबड़ी रबडी रबदी मस्का बन मस्काबन मिठाई નાસ્તો રબડી મસ્કાબન sweet sweets dessert"}
];
export const byId=new Map(menu.map(d=>[d.id,d]));
export const menuTitle=(name:string)=>name+' | Vegetarian Home Kitchen in Ahmedabad';
export const initialCafe:Cafe={
  zomato:'',swiggy:'',name:'Nilesh Ki Rasoi',deliveryFee:30,
  phone:'9213532557',hours:'',revision:0,accepting:true,upi:'',hidden:[],
  prices:{
    'masala-maggi':50,'cheese-maggi':80,'vegetable-maggi':60,'butter-maggi':50,
    'slice':20,'butter-slice':30,'sing-slice':40,'chocolate-slice':50,
    'maska-bun':30,'jam-maska-bun':40,'chocolate-maska-bun':50,'rabdi-maska-bun':60
  }
};
export function lineTotal(lines:Line[]){
  if(lines.some(l=>l.price===null))return null;
  return lines.reduce((sum,l)=>sum+l.qty*(l.price??0),0);
}
export function orderTotal(lines:Line[],fee:number){
  const items=lineTotal(lines);
  return items===null?null:items+(lines.length?fee:0);
}
export function money(n:number){return "₹"+n.toLocaleString('en-IN')}
export const active=(o:Ticket)=>!['cancelled','completed','refunded'].includes(o.status);
export function statusText(s:Status,hi=false){
 return {new:['Request sent','Request bhej di'],quoted:['Payment due','Payment baaki hai'],checking:['Verifying payment','Payment check ho raha hai'],refunded:['Refund recorded','Refund darj hua'],preparing:['Preparing your order','Order ban raha hai'],ready:['Ready','Tayyar hai'],dispatched:['Out for delivery','Delivery ke liye nikal gaya'],completed:['Completed','Poora hua'],cancelled:['Cancelled','Cancel ho gaya']}[s][hi?1:0]
}
export function orderTime(time:number){
  return new Date(time).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'});
}
export function digits(value:string){
  return value.replace(/[^0-9]/g,'').replace(/^(?:91|0)(?=[6-9]\d{9}$)/,'');
}
