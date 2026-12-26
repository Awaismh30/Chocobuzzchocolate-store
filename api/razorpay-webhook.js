// Razorpay calls this when a payment is captured. The request body is not trusted:
// the payment is looked up again at Razorpay with our secret key before anything changes.
import {createClient} from '@supabase/supabase-js';
import {confirmPaid} from './_paid.js';
export default async function handler(req,res){
  if(req.method!=='POST')return res.status(405).json({error:'POST only'});
  const rzp=req.body?.payload?.payment?.entity?.order_id||req.body?.payload?.order?.entity?.id;
  if(!/^order_\w+$/.test(rzp||''))return res.status(200).json({ignored:true});
  const e=process.env;
  const db=createClient(e.SUPABASE_URL,e.SUPABASE_SERVICE_ROLE_KEY);
  const {data:order}=await db.from('orders').select('id,payment_id').eq('razorpay_order_id',rzp).maybeSingle();
  if(!order||order.payment_id)return res.status(200).json({ok:true});
  try{
    const r=await fetch(`https://api.razorpay.com/v1/orders/${rzp}/payments`,{headers:{Authorization:'Basic '+Buffer.from(e.RAZORPAY_KEY_ID+':'+e.RAZORPAY_KEY_SECRET).toString('base64')}});
    if(!r.ok)throw new Error('Razorpay answered '+r.status);
    const paid=(await r.json()).items?.find(p=>p.status==='captured');
    if(!paid)return res.status(200).json({ok:true});
    const {error}=await confirmPaid(db,rzp,paid.id);
    if(error)throw error;
    res.status(200).json({ok:true});
  }catch(x){console.error('Webhook failed:',x);res.status(500).json({error:'Try again'})}   // Razorpay retries
}
