import {useEffect,useState} from 'react';
import {LuCheck} from 'react-icons/lu';
import {connect,money,when,deliveryFee} from '../lib.js';
import {CloseButton} from '../ui.jsx';

export default function Success(){
  const [s,set]=useState({title:'Loading your order…',sub:''});
  useEffect(()=>{(async()=>{
    try{
      const id=new URLSearchParams(location.search).get('order')||'';
      const {db}=await connect();
      const {data:{session}}=await db.auth.getSession();
      if(!session)return set({title:'Please sign in',sub:'Open the shop and sign in to see your order.'});
      const {data:o}=await db.from('orders').select('*,order_items(*)').eq(/^CB/.test(id)?'order_no':'id',id).eq('user_id',session.user.id).maybeSingle();
      if(!o)return set({title:'Order not found',sub:'Check "My orders" in your account.'});
      const paid=!!o.payment_id;
      set({o,paid,title:paid?'Payment successful':'Payment not confirmed yet',sub:paid?'Your order is confirmed. Thank you for choosing Choco Buzz!':'If money was taken, contact us on WhatsApp with your order ID.'});
    }catch(e){console.error(e);set({title:'We could not load your order',sub:'Refresh the page, or check "My orders" in your account.'})}
  })()},[]);
  const {o,paid}=s;
  let rows=null;
  if(o){
    const sub=o.order_items.reduce((t,i)=>t+i.price*i.qty,0);
    // older orders have no saved charge, so work it out from the PIN code with the same rule as checkout
    const pin=String(o.address).match(/(?<!\d)[1-9]\d{5}(?!\d)/g)?.at(-1)||'';
    const fee=o.delivery_fee??(o.total===sub?0:deliveryFee(sub,pin));
    const off=Math.max(0,sub+fee-o.total);
    rows={sub,fee,off};
  }
  const Line=({k,v,className=''})=><p className={'flex justify-between gap-4 border-b border-dashed border-line py-2 last:border-0 '+className}><span>{k}</span><span>{v}</span></p>;
  return <main className="grid min-h-dvh place-items-center p-4">
    <div className="relative w-full max-w-lg rounded-[2rem] border border-line bg-card p-6 text-center shadow-xl animate-sheet">
      <CloseButton className="!absolute top-4 right-4" label="Close and go to home page" onClick={()=>location.href='/'}/>
      {paid&&<div className="mx-auto grid size-20 place-items-center rounded-full bg-[#2f9e6b] text-white animate-pop"><LuCheck size={40}/></div>}
      <h1 className="mt-4 text-3xl font-extrabold">{s.title}</h1><p className="text-soft">{s.sub}</p>
      {o&&<div id="order" className="text-left">
        <p className="text-center"><span className="my-4 inline-block rounded-full border-2 border-dashed border-gold px-5 py-2 font-bold">Order ID: {o.order_no||o.id}</span></p>
        <section className="rounded-3xl border border-line p-4"><h2 className="mb-1 text-lg font-extrabold">Order summary</h2>
          {o.order_items.map((i,k)=><Line key={k} k={`${i.name} × ${i.qty}`} v={money(i.price*i.qty)}/>)}
          <Line k="Items total" v={money(rows.sub)}/>
          {rows.fee>0&&<Line k="Delivery charges" v={money(rows.fee)}/>}
          {rows.off>0&&<Line k={`Discount${o.discount_percent?` (${o.discount_percent}%)`:''}`} v={'−'+money(rows.off)}/>}
          <Line k={paid?'Amount paid':'Order total'} v={money(o.total)} className="text-lg font-bold text-price"/></section>
        <section className="mt-3 rounded-3xl border border-line p-4"><h2 className="mb-1 text-lg font-extrabold">Delivery details</h2>
          <p><b>{o.name}</b><br/>{o.phone}<br/>{o.address}</p>{o.notes&&<p className="text-sm text-soft">Note: {o.notes}</p>}
          <p className="mt-2 text-sm text-soft break-all">Payment ID: {o.payment_id||'not confirmed'}<br/>{when(o.created_at)}</p></section>
      </div>}
      {paid&&<a className="btn btn-main mt-4 w-full" id="trackBtn" href={'/?track='+(o.order_no||o.id)}>Track this order</a>}
      <a className="btn btn-line mt-2 w-full" href="/">Continue shopping</a>
    </div>
  </main>;
}
