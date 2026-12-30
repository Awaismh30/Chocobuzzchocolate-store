import {useEffect,useRef,useState} from 'react';
import {LuLock,LuMinus,LuPlus} from 'react-icons/lu';
import {connect,useCart,setCart,addToCart,loadProducts,variant,base,money,deliveryFee,isPhone,isPin,FLAVOURS} from '../lib.js';
import {Field,Note,Sheet,ThemeButton} from '../ui.jsx';
import {Bar} from '../shell.jsx';

const mobileDevice=/Android|iPhone|iPad/i.test(navigator.userAgent);
const razorpay=()=>window.Razorpay?Promise.resolve():new Promise(ok=>{const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=s.onerror=ok;document.head.append(s)});
const Card=({n,title,children})=><section className="panel p-4 sm:p-6"><h2 className="mb-4 flex items-center gap-3 text-xl font-extrabold">{n&&<span className="grid size-8 place-items-center rounded-full bg-gold text-sm text-cocoa">{n}</span>}{title}</h2>{children}</section>;
const EMPTY={name:'',phone:'',address:'',pin:''};

export default function Checkout(){
  const [boot,setBoot]=useState(null),[failed,setFailed]=useState(false);
  useEffect(()=>{(async()=>{
    try{
      const {db}=await connect();
      const {data:{session}}=await db.auth.getSession();
      if(!session){
        sessionStorage.setItem('next',JSON.stringify({url:'/checkout.html',at:Date.now()}));
        return location.replace('/?signin=1');
      }
      const uid=session.user.id;
      const [products,{data:profile},{data:book,error:noBook}]=await Promise.all([loadProducts(db),
        db.from('profiles').select('*').eq('id',uid).single(),
        db.from('addresses').select('*').eq('user_id',uid).order('id',{ascending:false})]);
      razorpay();
      setBoot({db,session,products,profile:profile||{},book:noBook?[]:book,noBook:!!noBook});
    }catch(e){console.error(e);setFailed(true)}
  })()},[]);
  return <>
    <header className="border-b border-line"><div className="wrap flex h-16 items-center gap-3">
      <a href="/" className="mr-auto flex items-center gap-2 font-display text-lg font-extrabold"><img src="/logo.webp" alt="" width="40" height="40" className="rounded-full"/>Choco Buzz</a>
      <span className="flex items-center gap-1.5 text-sm font-semibold text-soft"><LuLock/>Secure checkout</span><ThemeButton/></div></header>
    <main className="wrap py-6"><h1 className="mb-5 text-4xl font-extrabold">Checkout</h1>
      {!boot?<p id="state">{failed?'Checkout could not load. Please refresh the page.':'Loading…'}</p>:<Form {...boot}/>}</main>
  </>;
}

function Form({db,session,products,profile,book,noBook}){
  const stored=useCart();
  const product=id=>products.find(p=>p.id===id);
  // products that are gone or sold out cannot be bought; some carry their chocolate in the name
  const cart=stored.filter(c=>product(c.id)?.stock>0).map(c=>({...c,f:product(c.id).name.match(/\((Dark|White)\)$/)?.[1]||(FLAVOURS.includes(c.f)?c.f:undefined)}));

  const complete=a=>a&&a.name&&isPhone(a.phone)&&a.address.length>=10;
  const fromSaved=a=>({name:a.name||'',phone:a.phone||'',address:a.address||'',pin:a.pincode||''});
  const [chosen,setChosen]=useState(book.length?0:'new');
  const [f,setF]=useState(()=>book.length?fromSaved(book[0]):{name:profile.full_name||'',phone:profile.phone||'',address:noBook?profile.address||'':'',pin:''});
  const typedPin=useRef(!!(book[0]?.pincode));
  const saved=chosen==='new'?null:book[chosen];
  const whole=complete(saved);
  const [keep,setKeep]=useState(true),[coupon,setCoupon]=useState(''),[method,setMethod]=useState('upi');
  const [msg,setMsg]=useState(''),[busy,setBusy]=useState(false),[popup,setPopup]=useState(null),[picker,setPicker]=useState(null);

  // take the PIN from the address unless the buyer typed it in the PIN box
  const pinIn=t=>t.match(/(?<!\d)[1-9]\d{2} ?\d{3}(?!\d)/g)?.at(-1).replace(' ','')||'';
  useEffect(()=>{if(!typedPin.current&&pinIn(f.address)!==f.pin)setF(v=>({...v,pin:pinIn(v.address)}))},[f.address,f.pin]);
  const pin=isPin(f.pin)?f.pin:'';

  // city, taluka and state for the PIN code
  const [area,setArea]=useState({text:'',value:'',unknown:false});
  useEffect(()=>{
    if(!pin){setArea({text:'',value:'',unknown:false});return}
    let gone=false;setArea({text:'Finding your city…',value:'',unknown:false});
    (async()=>{
      let j={},ok=false;
      try{const r=await fetch('/api/pincode?pin='+pin);j=await r.json();ok=r.ok}catch{}
      if(gone)return;
      const value=ok?[j.city,j.taluka&&'Taluka '+j.taluka,j.state].filter(Boolean).join(', '):'';
      setArea({value,text:value||j.error||'City could not be detected right now.',unknown:j.error==='This PIN code was not found.'});
    })();
    return ()=>{gone=true};
  },[pin]);

  const sub=cart.reduce((t,c)=>t+product(c.id).price*c.qty,0), count=cart.reduce((t,c)=>t+c.qty,0);
  const fee=pin&&sub?deliveryFee(sub,pin):null;
  const bind=k=>({value:f[k],onChange:e=>{setMsg('');setF(v=>({...v,[k]:e.target.value}))}});
  function select(i){
    setChosen(i);setMsg('');
    if(i==='new'){typedPin.current=false;return setF({...EMPTY,name:profile.full_name||'',phone:profile.phone||''})}
    typedPin.current=!!book[i].pincode;setF(fromSaved(book[i]));
  }
  const same=(c,x)=>c.id===x.id&&c.f===x.f;
  const change=(line,n)=>setCart(cart.map(c=>same(c,line)?{...c,qty:c.qty+n}:c));

  // ask which chocolate, every time something is added
  const addOne=name=>setPicker({name,title:'Choose your chocolate',done:(p,fl)=>{addToCart(p.id,fl);setMsg('')}});
  const pickFor=line=>setPicker({name:base(product(line.id).name),title:'Choose your chocolate',done:(p,fl)=>{
    const rest=cart.filter(c=>!same(c,line)),old=rest.find(c=>c.id===p.id&&c.f===fl);
    setCart(old?rest.map(c=>c===old?{...c,qty:c.qty+line.qty}:c):[...rest,{id:p.id,f:fl,qty:line.qty}]);
  }});

  async function pay(){
    if(cart.some(c=>!c.f))return setMsg('Choose Dark or White chocolate for each item.');
    const name=f.name.trim(),phone=f.phone.trim(),address=f.address.trim();
    if(!name||!isPhone(phone)||address.length<10)return setMsg('Enter your name, 10-digit mobile number and full address.');
    if(!pin)return setMsg('Enter your 6-digit PIN code.');
    if(area.unknown)return setMsg('Check your PIN code. It was not found.');
    setBusy(true);setMsg('Starting payment…');
    let o;
    try{
      const {data:{session:now}}=await db.auth.getSession();
      const r=await fetch('/api/create-order',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+now?.access_token},body:JSON.stringify({cart,name:f.name,phone,address:f.address,pincode:pin,area:area.value,coupon})});
      o=await r.json();
      if(!r.ok){setBusy(false);return setMsg(o.error)}
      if(chosen==='new'&&keep&&!noBook&&book.length<10&&!book.some(a=>a.address===address&&a.phone===phone&&a.name===name)){
        const v={name,phone,address,pincode:pin};
        const {error}=await db.from('addresses').insert(v);
        if(error)console.error('Address not saved:',error);else book.push(v);
      }
    }catch{setBusy(false);return setMsg('Payment could not be started. Please try again.')}
    setBusy(false);setMsg('');
    await razorpay();
    if(!window.Razorpay)return setPopup({title:'Payment window did not load',text:'Please refresh the page and try again.'});
    const only=method==='upi'?{config:{display:{blocks:{u:{name:'Pay with a UPI app',instruments:[{method:'upi',flows:[mobileDevice?'intent':'qr']}]}},sequence:['block.u'],preferences:{show_default_blocks:false}}}}:{};
    new window.Razorpay({...only,webview_intent:true,prefill:{email:session.user.email,contact:'+91'+phone},key:o.key,order_id:o.rzp,amount:o.amount,name:'Choco Buzz',handler:async x=>{
      setBusy(true);setMsg('Confirming your payment…');
      const v=await fetch('/api/verify-payment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(x)}).catch(()=>null);
      const j=await v?.json().catch(()=>({}));
      if(v?.ok){setCart([]);location.replace('/order-success.html?order='+encodeURIComponent(j.id))}
      else{setBusy(false);setMsg('');setPopup({title:'We could not confirm your payment',text:'Please contact us on WhatsApp with payment ID '+x.razorpay_payment_id+'.'})}
    }}).open();
  }

  const names=[...new Set(products.map(p=>base(p.name)))];
  const radio='flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-line p-3 has-checked:border-gold has-checked:bg-gold/10';
  return <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:items-start">
    <div className="space-y-5">
      <Card n="1" title="Delivery address">
        {book.length>0&&<fieldset id="saved" aria-label="Saved addresses" className="mb-4 space-y-2">
          {book.map((a,i)=><label key={a.id??i} className={radio}><input type="radio" name="addr" className="mt-1.5 accent-gold" checked={chosen===i} onChange={()=>select(i)}/><span><b>{a.name}{a.phone&&' · '+a.phone}</b><small className="block text-soft">{a.address}{a.pincode&&', PIN '+a.pincode}</small></span></label>)}
          <label className={radio}><input type="radio" name="addr" className="mt-1.5 accent-gold" checked={chosen==='new'} onChange={()=>select('new')}/><b>Use a new address</b></label>
        </fieldset>}
        <div className="grid gap-3 sm:grid-cols-2">
          {!whole&&<><Field id="name" label="Full name" autoComplete="name" maxLength="80" {...bind('name')}/>
            <Field id="phone" label="Mobile number" inputMode="numeric" autoComplete="tel-national" maxLength="10" {...bind('phone')}/>
            <Field id="address" label="Full address" className="sm:col-span-2" area rows="3" autoComplete="street-address" maxLength="300" placeholder="House number, street, area, landmark" {...bind('address')}/></>}
          {!(whole&&saved.pincode)&&<Field id="pin" label="PIN code" className="sm:col-span-2" inputMode="numeric" autoComplete="postal-code" maxLength="6" placeholder="6-digit PIN code" value={f.pin}
            onChange={e=>{const v=e.target.value.replace(/\D/g,'');typedPin.current=!!v;setMsg('');setF(x=>({...x,pin:v}))}}/>}
          <p id="area" role="status" className="font-semibold text-price sm:col-span-2 empty:hidden">{area.text}</p>
          {chosen==='new'&&!noBook&&book.length<10&&<label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2"><input type="checkbox" id="keep" className="size-4 accent-gold" checked={keep} onChange={e=>setKeep(e.target.checked)}/>Save this address for next time</label>}
        </div>
      </Card>
      <Card title="Add more chocolates">
        <div className="grid gap-2 sm:grid-cols-2">{names.map(n=>{const list=products.filter(p=>base(p.name)===n),out=list.every(p=>p.stock<1);
          return <div key={n} className="flex items-center justify-between gap-3 rounded-2xl border border-line p-3"><span><b className="block">{n}</b><small className="text-soft">{money(list[0].price)}</small></span>
            <button type="button" data-more={n} disabled={out} className="btn btn-line !min-h-9 !py-1" onClick={()=>addOne(n)}>{out?'Sold out':'Add'}</button></div>})}</div>
      </Card>
    </div>
    <div className="space-y-5 lg:sticky lg:top-4">
      <Card title={<>Order summary {count>0&&<small className="ml-auto text-sm text-soft">{count} item{count>1&&'s'}</small>}</>}>
        <div id="items">{!cart.length&&<p>Your cart is empty. Add a chocolate to continue.</p>}
          {cart.map(c=>{const p=product(c.id);return <div key={c.id+(c.f||'')} className="item flex gap-3 border-b border-line py-3"><Bar f={c.f} className="size-11 shrink-0"/>
            <div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><b>{base(p.name)}</b><b>{money(p.price*c.qty)}</b></div><small className="text-soft">{c.f?c.f+' Chocolate':'Chocolate not chosen'} · {money(p.price)} each</small>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <button type="button" aria-label="One less" onClick={()=>change(c,-1)} className="grid size-8 place-items-center rounded-full border border-line"><LuMinus/></button><b className="w-5 text-center">{c.qty}</b>
                <button type="button" aria-label="One more" onClick={()=>addOne(base(p.name))} className="grid size-8 place-items-center rounded-full border border-line"><LuPlus/></button>
                {!c.f&&<button type="button" className="text-sm font-bold text-rose underline" onClick={()=>pickFor(c)}>Choose chocolate</button>}
                <button type="button" className="ml-auto text-sm text-soft underline" onClick={()=>setCart(cart.filter(x=>!same(x,c)))}>Remove</button></div></div></div>})}</div>
        {sub>0&&<div id="sum" className="mt-3 space-y-1">
          <p className="flex justify-between"><span>Items total</span><span>{money(sub)}</span></p>
          <p className="flex justify-between"><span>Delivery</span><span>{fee===null?'Enter PIN code':fee?money(fee):'Free'}</span></p>
          <p className="flex justify-between text-lg font-bold text-price"><span>{fee===null?'Subtotal':'To pay'}</span><span>{money(sub+(fee||0))}</span></p></div>}
        <Field id="coupon" label="Coupon code (optional)" className="mt-3" autoCapitalize="characters" value={coupon} onChange={e=>setCoupon(e.target.value)}/>
      </Card>
      <Card n="2" title="Payment">
        <fieldset aria-label="Payment method" className="space-y-2">
          {[['upi',mobileDevice?'UPI app':'UPI (scan QR code)','Google Pay, PhonePe, Paytm and more'],['card','Cards and other methods','Debit card, credit card, net banking']].map(([v,t,d])=>
            <label key={v} className={radio}><input type="radio" name="method" value={v} className="mt-1.5 accent-gold" checked={method===v} onChange={()=>setMethod(v)}/><span><b>{t}</b><small className="block text-soft">{d}</small></span></label>)}
        </fieldset>
        <button type="button" id="pay" className="btn btn-main mt-4 w-full" disabled={!sub||busy} onClick={pay}>{sub&&fee!==null?`Pay ${money(sub+fee)}`:'Pay now'}</button>
        <Note className="mt-2">{msg}</Note>
        <a className="mt-3 block text-center text-sm underline" href="/#shop">Continue shopping</a>
      </Card>
    </div>
    {popup&&<Sheet title={popup.title} onClose={()=>setPopup(null)}><p>{popup.text}</p></Sheet>}
    {picker&&<Sheet title={picker.title} onClose={()=>setPicker(null)}><p className="mb-3 font-semibold text-soft">{picker.name}</p>
      <div className="grid grid-cols-2 gap-3">{FLAVOURS.map(fl=>{const p=variant(products,picker.name,fl),inCart=p?cart.filter(c=>c.id===p.id).reduce((t,c)=>t+c.qty,0):0,out=!p||inCart>=p.stock;
        return <button key={fl} type="button" data-f={fl} disabled={out} className="pick flex flex-col items-center gap-2 rounded-3xl border-2 border-line p-4 font-bold hover:border-gold disabled:opacity-40"
          onClick={()=>{setPicker(null);picker.done(p,fl)}}><Bar f={fl}/>{fl} Chocolate<small className="text-soft">{out?'No more stock':money(p.price)}</small></button>})}</div></Sheet>}
  </div>;
}
