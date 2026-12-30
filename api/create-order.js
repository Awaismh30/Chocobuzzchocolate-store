import {createClient} from '@supabase/supabase-js';
// Delivery: Akola city is free above ₹100, everywhere else free above ₹499, otherwise ₹50.
// The same rule is in public/shop.js, public/checkout.html and api/create-order.js: change all three together.
const AKOLA_PINS=['444001','444002','444003','444004','444005','444006','444007'];
const DELIVERY_FEE=50, FREE_ABOVE_AKOLA=100, FREE_ABOVE_OTHER=499;
const deliveryFee=(subtotal,pin)=>subtotal>(AKOLA_PINS.includes(pin)?FREE_ABOVE_AKOLA:FREE_ABOVE_OTHER)?0:DELIVERY_FEE;
export default async function handler(req,res){
  const fail=(m,c=400)=>res.status(c).json({error:m});
  if(req.method!=='POST')return fail('POST only',405);
  const e=process.env, db=createClient(e.SUPABASE_URL,e.SUPABASE_SERVICE_ROLE_KEY);
  const {data:{user}}=await db.auth.getUser((req.headers.authorization||'').replace('Bearer ',''));
  if(!user)return fail('Please log in again.',401);
  const {cart,name,phone,address,notes,coupon,pincode,area}=req.body||{};
  if(!name?.trim()||!/^[6-9]\d{9}$/.test(phone)||!(address?.trim().length>=10))return fail('Enter your name, a 10-digit mobile number and full address.');
  const pin=String(pincode??'').trim();
  if(!/^[1-9]\d{5}$/.test(pin))return fail('Enter your 6-digit PIN code.');
  // the fee depends on the PIN, so the address must not name a different one
  const inAddress=String(address).match(/(?<!\d)[1-9]\d{2} ?\d{3}(?!\d)/g)?.map(x=>x.replace(' ',''))||[];
  if(inAddress.some(x=>x!==pin))return fail('The PIN code in your address does not match the PIN code box.');
  const place=String(area??'').replace(/[^\p{L}\p{M} .,()&'-]/gu,'').trim().slice(0,120);
  const fullAddress=[address.trim(),place,inAddress.length?'':'PIN '+pin].filter(Boolean).join(', ');
  if(!Array.isArray(cart)||!cart.length||cart.length>30)return fail('Your cart is empty.');
  const {data:products}=await db.from('products').select('*').eq('active',true);
  const items=[];
  for(const c of cart){
    const p=products.find(p=>p.id===c.id);
    if(!p||!Number.isInteger(c.qty)||c.qty<1)return fail('An item is unavailable in that quantity.');
    const f=p.name.match(/\((Dark|White)\)$/)?.[1]||(['Dark','White'].includes(c.f)?c.f:null);
    if(!f)return fail('Choose Dark or White chocolate for each item.');
    // one row per product, so stock is reduced correctly when both chocolates are ordered
    let i=items.find(i=>i.product_id===p.id);
    if(!i)items.push(i={product_id:p.id,name:p.name,price:p.price,qty:0,mix:{}});
    i.qty+=c.qty;i.mix[f]=(i.mix[f]||0)+c.qty;
    if(i.qty>p.stock)return fail('An item is unavailable in that quantity.');
  }
  for(const i of items){
    const m=Object.entries(i.mix);delete i.mix;
    if(!/\((Dark|White)\)$/.test(i.name))i.name+=m.length>1?` (${m.map(([f,n])=>f+' '+n).join(', ')})`:` (${m[0][0]})`;
  }
  let sub=items.reduce((t,i)=>t+i.price*i.qty,0), off=0, percent=0;
  if(coupon){
    const {data}=await db.from('coupons').select('*').eq('code',String(coupon).trim().toUpperCase()).eq('active',true).maybeSingle();
    if(!data)return fail('That coupon is not valid.');
    percent=data.percent;
    off=Math.floor(sub*percent/100);
  }
  const fee=deliveryFee(sub,pin), total=sub-off+fee;
  const r=await fetch('https://api.razorpay.com/v1/orders',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Basic '+Buffer.from(e.RAZORPAY_KEY_ID+':'+e.RAZORPAY_KEY_SECRET).toString('base64')},body:JSON.stringify({amount:total*100,currency:'INR'})});
  const rz=await r.json();
  if(!r.ok)return fail('Payment could not be started.',502);
  const row={user_id:user.id,total,name,phone,address:fullAddress,notes,razorpay_order_id:rz.id};
  const save=extra=>db.from('orders').insert({...row,...extra}).select().single();
  let {data:order,error}=await save({delivery_fee:fee,discount_percent:percent});
  if(error)({data:order,error}=await save({}));  // migration-discount.sql has not been run yet
  if(error)return fail('Order could not be saved.',500);
  const saved=await db.from('order_items').insert(items.map(i=>({...i,order_id:order.id})));
  if(saved.error)return fail('Order could not be saved.',500);
  res.json({key:e.RAZORPAY_KEY_ID,rzp:rz.id,amount:rz.amount});
}
