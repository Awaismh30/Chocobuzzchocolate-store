import crypto from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {confirmPaid} from './_paid.js';
export default async function handler(req,res){
  const {razorpay_order_id:o,razorpay_payment_id:p,razorpay_signature:s}=req.body||{}, e=process.env;
  const want=crypto.createHmac('sha256',e.RAZORPAY_KEY_SECRET).update(o+'|'+p).digest('hex');
  if(typeof s!=='string'||s.length!==want.length||!crypto.timingSafeEqual(Buffer.from(s),Buffer.from(want)))return res.status(400).json({error:'Payment not verified'});
  const db=createClient(e.SUPABASE_URL,e.SUPABASE_SERVICE_ROLE_KEY);
  const {error}=await confirmPaid(db,o,p);
  const {data:after}=await db.from('orders').select('*').eq('razorpay_order_id',o).maybeSingle();
  res.status(error?500:200).json({ok:!error,id:after?.order_no||after?.id});
}
