// Marks an order as paid and sends its emails. Used by verify-payment (the buyer's browser)
// and razorpay-webhook (Razorpay itself), so the buyer is emailed even if they close the page early.
import {orderMail,ownerMail,mailProblem} from './_mail.js';
export async function confirmPaid(db,rzp,pay){
  const {data:before}=await db.from('orders').select('id,payment_id').eq('razorpay_order_id',rzp).maybeSingle();
  const paidBefore=!!before?.payment_id;
  const {error}=await db.rpc('mark_paid',{rzp,pay});
  if(error||!before||paidBefore)return {error};
  // both callers can arrive at the same moment: only the first one to add this row sends the emails
  const {error:taken}=await db.from('email_codes').insert({key:'mail:'+rzp,code_hash:'-',expires_at:new Date().toISOString(),sent_at:'2000-01-01T00:00:00Z'});
  if(taken?.code==='23505')return {};
  const q=x=>x.eq('razorpay_order_id',rzp);
  await Promise.all([
    orderMail(db,q).catch(e=>console.error('Order email failed:',mailProblem(e),e)),
    ownerMail(db,q).catch(e=>console.error('Shop alert failed:',mailProblem(e),e))
  ]);
  return {};
}
