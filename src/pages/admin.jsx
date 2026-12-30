import {useEffect,useState} from 'react';
import {LuRefreshCw,LuLogOut,LuStore,LuSearch} from 'react-icons/lu';
import {connect,post,token,signIn,money,when,STEPS} from '../lib.js';
import {Field,Password,Sheet,CloseButton,ThemeButton,Note} from '../ui.jsx';
import {GoogleButton} from '../auth.jsx';

const paid=o=>!!o.payment_id;
const failed=o=>!paid(o)&&Date.now()-new Date(o.created_at)>24*3600*1000;
const ref=o=>o.order_no||o.id;
const Chip=({o})=><span className={'tag '+(!paid(o)?'!text-rose':o.status==='Delivered'?'!text-[#2f9e6b]':'')}>{failed(o)?'Order failed':!paid(o)?'Awaiting payment':o.status}</span>;
const Empty=({children})=><p className="panel p-6 text-center text-soft">{children}</p>;

export default function Admin(){
  const [conn,setConn]=useState(null);
  const [state,setState]=useState('checking');   // checking | login | ready
  const [why,setWhy]=useState('Sign in with your admin account.');

  async function check(db){
    const {data:{user}}=await db.auth.getUser();
    let admin=false;
    if(user){const {data}=await db.from('profiles').select('is_admin').eq('id',user.id).single();admin=!!data?.is_admin}
    if(user&&!admin){setWhy(user.email+' is not an admin account.');await db.auth.signOut()}
    setState(admin?'ready':'login');
  }
  useEffect(()=>{
    let off;
    connect().then(({db,cfg,signInProblem})=>{
      setConn({db,cfg});
      if(signInProblem)setWhy('Google sign-in did not finish: '+signInProblem);
      off=db.auth.onAuthStateChange(event=>{if(event==='SIGNED_IN')setTimeout(()=>check(db),0)}).data?.subscription;
      check(db);
    }).catch(()=>{setWhy('The server settings are missing. Open the live website, and check the Supabase variables in Vercel.');setState('login')});
    return ()=>off?.unsubscribe();
  },[]);

  if(state==='checking')return <p className="p-8">Loading…</p>;
  if(state==='login')return <Login conn={conn} why={why} setWhy={setWhy} done={()=>check(conn.db)}/>;
  return <Dashboard db={conn.db}/>;
}

function Login({conn,why,setWhy,done}){
  const [email,setEmail]=useState(''),[password,setPassword]=useState('');
  async function submit(e){
    e.preventDefault();
    if(!conn)return;
    setWhy('Signing in…');
    const problem=await signIn(conn.db,email.trim(),password);
    if(problem)return setWhy(problem);
    done();
  }
  return <main className="grid min-h-dvh place-items-center bg-violet p-4">
    <form id="login" onSubmit={submit} className="w-full max-w-sm space-y-3 rounded-[2rem] bg-card p-6 text-ink animate-sheet">
      <img src="/logo.webp" alt="" width="72" height="72" className="mx-auto rounded-full"/>
      <h1 className="text-center text-2xl font-extrabold">Choco Buzz admin</h1>
      <p id="why" role="status" className="text-center text-sm text-soft">{why}</p>
      <Field id="em" label="Email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required/>
      <Password id="pw" label="Password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/>
      <button id="adminSignIn" className="btn btn-main w-full">Sign in</button>
      {conn&&<GoogleButton db={conn.db} cfg={conn.cfg} back="/admin.html" onError={setWhy}/>}
      <a className="btn btn-line w-full" href="/">Back to shop</a>
    </form>
  </main>;
}

function Dashboard({db}){
  const [data,setData]=useState({orders:[],people:[],addresses:[]});
  const [tab,setTab]=useState('overview'),[find,setFind]=useState({q:'',open:null});
  const [toast,setToast]=useState(''),[ask,setAsk]=useState(null);
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),8000);return ()=>clearTimeout(t)},[toast]);

  async function load(){
    const [o,p,a]=await Promise.all([
      db.from('orders').select('*,order_items(*),order_status_history(*)').order('id',{ascending:false}),
      db.from('profiles').select('*'),
      db.from('addresses').select('*').order('id',{ascending:false})]);
    if(o.error||p.error)return setToast('Could not load: '+(o.error||p.error).message);
    setData({orders:o.data,people:p.data,addresses:a.data||[]});
  }
  useEffect(()=>{load()},[]);
  const api=async(path,body)=>{const r=await post(path,body,await token(db));if(r.error)throw new Error(r.error);return r};
  const confirm=(title,text,label)=>new Promise(done=>setAsk({title,text,label,done:v=>{setAsk(null);done(v)}}));
  const person=id=>data.people.find(p=>p.id===id)||{};
  const failedCount=data.orders.filter(failed).length;
  const tools={db,data,api,load,setToast,confirm,person,editCustomer:id=>{setFind({q:person(id).email||'',open:id});setTab('customers')}};

  return <div className="wrap py-4">
    <header className="flex flex-wrap items-center gap-2 rounded-3xl bg-violet p-3 pl-4 text-white">
      <img src="/logo.webp" alt="" width="40" height="40" className="rounded-full"/><h1 className="mr-auto text-xl font-extrabold">Choco Buzz admin</h1>
      <button type="button" id="refresh" className="btn !min-h-9 border-white/30 !py-1" onClick={async()=>{await load();setToast('Refreshed.')}}><LuRefreshCw/>Refresh</button>
      <a className="btn !min-h-9 border-white/30 !py-1" href="/"><LuStore/>View shop</a>
      <button type="button" id="out" className="btn !min-h-9 border-white/30 !py-1" onClick={async()=>{await db.auth.signOut();location.reload()}}><LuLogOut/>Log out</button>
      <ThemeButton/>
    </header>
    <nav role="tablist" className="sticky top-0 z-20 -mx-4 flex gap-2 overflow-x-auto bg-bg/90 px-4 py-3 backdrop-blur">
      {[['overview','Overview'],['orders','Orders'],['failed','Order failed'],['customers','Customers'],['email','Email']].map(([k,l])=>
        <button key={k} type="button" role="tab" data-tab={k} aria-selected={tab===k} onClick={()=>setTab(k)} className="shrink-0 rounded-full border border-line bg-card px-4 py-2 font-semibold aria-selected:border-brand aria-selected:bg-brand aria-selected:text-onbrand">{l}{k==='failed'&&failedCount>0&&<b className="ml-2 rounded-full bg-rose px-1.5 text-xs text-white">{failedCount}</b>}</button>)}
    </nav>
    <main className="pb-24">
      {tab==='overview'&&<Overview {...data}/>}
      {tab==='orders'&&<Orders {...tools}/>}
      {tab==='failed'&&<div id="failed" className="space-y-3"><Empty>Orders whose payment was not completed within 24 hours. If a payment arrives later, the order moves back to Orders by itself.</Empty>
        {data.orders.filter(failed).map(o=><OrderCard key={o.id} o={o} {...tools}/>)}{!failedCount&&<Empty>No failed orders.</Empty>}</div>}
      {tab==='customers'&&<Customers {...tools} find={find} setFind={setFind}/>}
      {tab==='email'&&<Mail {...tools}/>}
    </main>
    {toast&&<div id="toast" role="status" className="fixed right-4 bottom-4 left-4 z-30 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-line bg-card p-4 shadow-2xl animate-sheet"><span className="flex-1 font-semibold">{toast}</span><CloseButton onClick={()=>setToast('')} label="Close message"/></div>}
    {ask&&<Sheet title={ask.title} onClose={()=>ask.done(false)}><p id="askText">{ask.text}</p><button type="button" id="askYes" className="btn btn-main mt-4 w-full" onClick={()=>ask.done(true)}>{ask.label}</button></Sheet>}
  </div>;
}

function Overview({orders,people}){
  const ok=orders.filter(paid);
  const stats=[['Total orders',orders.filter(o=>!failed(o)).length],['Paid revenue',money(ok.reduce((t,o)=>t+o.total,0))],['To be delivered',ok.filter(o=>o.status!=='Delivered').length],['Delivered',ok.filter(o=>o.status==='Delivered').length],['Awaiting payment',orders.filter(o=>!paid(o)&&!failed(o)).length],['Order failed',orders.filter(failed).length],['Customers',people.filter(p=>!p.is_admin).length]];
  const counts=STEPS.map(s=>[s,ok.filter(o=>o.status===s).length]), max=Math.max(1,...counts.map(c=>c[1]));
  return <div id="overview" className="space-y-4">
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{stats.map(([k,v],i)=><div key={k} className={'stat panel p-4 animate-sheet '+(i===1?'!border-transparent !bg-gold col-span-2 text-cocoa md:col-span-2':'')}><b className="block font-display text-3xl font-extrabold">{v}</b><span className="text-sm opacity-75">{k}</span></div>)}</div>
    <div className="panel p-5"><h2 className="mb-3 text-xl font-extrabold">Orders by status</h2>{counts.map(([s,n])=><div key={s} className="grid grid-cols-[9rem_1fr_2rem] items-center gap-3 py-1.5 text-sm sm:grid-cols-[13rem_1fr_2rem]"><span>{s}</span><span className="h-3 overflow-hidden rounded-full bg-line"><i className="block h-full rounded-full bg-gradient-to-r from-rose to-gold transition-all duration-700" style={{width:`${n/max*100}%`}}/></span><b className="text-right">{n}</b></div>)}</div>
    <div className="panel p-5"><h2 className="mb-2 text-xl font-extrabold">Latest orders</h2>{orders.filter(o=>!failed(o)).slice(0,5).map(o=><div key={o.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 last:border-0"><span>{ref(o)} · {o.name}</span><span className="flex items-center gap-2">{money(o.total)}<Chip o={o}/></span></div>)}{!orders.length&&<p>No orders yet.</p>}</div>
  </div>;
}

const Search=({id,value,onChange,placeholder})=><label className="relative block flex-1"><LuSearch className="absolute top-1/2 left-3 -translate-y-1/2 text-soft"/><input id={id} type="search" className="input !mt-0 !pl-10" value={value} onChange={onChange} placeholder={placeholder} aria-label={placeholder}/></label>;

function Orders(tools){
  const {data,person}=tools;
  const [q,setQ]=useState(''),[f,setF]=useState('All orders');
  const text=q.toLowerCase().trim();
  const list=data.orders.filter(o=>!failed(o)&&(f==='All orders'||(f==='Awaiting payment'?!paid(o):paid(o)&&o.status===f))&&(!text||`${ref(o)} ${o.name} ${o.phone} ${person(o.user_id).email}`.toLowerCase().includes(text)));
  return <div id="orders" className="space-y-3">
    <div className="flex flex-col gap-2 sm:flex-row"><Search id="os" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search order number, name, phone or email"/>
      <select id="of" aria-label="Filter by status" className="input !mt-0 sm:!w-60" value={f} onChange={e=>setF(e.target.value)}>{['All orders',...STEPS,'Awaiting payment'].map(s=><option key={s}>{s}</option>)}</select></div>
    {list.map(o=><OrderCard key={o.id} o={o} {...tools}/>)}{!list.length&&<Empty>No orders match.</Empty>}
  </div>;
}

function OrderCard({o,db,api,load,setToast,person,editCustomer}){
  const [status,setStatus]=useState(o.status),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  useEffect(()=>setStatus(o.status),[o.status]);
  const u=person(o.user_id), history=[...o.order_status_history].sort((a,b)=>a.id-b.id);
  async function update(e){
    e.preventDefault();setBusy(true);
    const {error}=await db.from('order_status_history').insert({order_id:o.id,status,message});
    if(error){setBusy(false);return setToast('Not saved: '+error.message)}
    try{await api('/api/notify',{orderId:o.id});setToast('Status updated and email sent.')}catch(x){setToast('Status updated. '+x.message)}
    setMessage('');setBusy(false);await load();
  }
  return <details className="order panel overflow-hidden" data-id={o.id}>
    <summary className="flex flex-wrap items-center gap-3 p-4"><span className="mr-auto"><b className="block">{ref(o)} · {o.name}</b><small className="text-soft">{when(o.created_at)}</small></span><b>{money(o.total)}</b><Chip o={o}/></summary>
    <div className="border-t border-line p-4">
      <div className="grid gap-6 lg:grid-cols-3">
        <div><h3 className="mb-2 font-extrabold">Buyer</h3><dl className="grid grid-cols-[5rem_1fr] gap-x-2 gap-y-1 text-sm break-words">{[['Name',o.name],['Account',u.email],['Phone',o.phone],['Address',o.address],['Notes',o.notes||'None'],['Payment',o.payment_id||'Not confirmed']].map(([k,v])=><div key={k} className="contents"><dt className="text-soft">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>)}</dl>
          <div className="mt-3 flex flex-wrap gap-2"><a className="btn btn-line" target="_blank" rel="noopener" href={'https://wa.me/91'+String(o.phone).replace(/\D/g,'')}>WhatsApp buyer</a>{o.user_id&&<button type="button" className="btn btn-line" data-customer onClick={()=>editCustomer(o.user_id)}>Edit account</button>}</div></div>
        <div><h3 className="mb-2 font-extrabold">Items</h3>{o.order_items.map((i,k)=><p key={k} className="flex justify-between gap-3 text-sm"><span>{i.name} × {i.qty}</span><span>{money(i.price*i.qty)}</span></p>)}<p className="mt-2 flex justify-between border-t border-line pt-2 font-bold"><span>Order total</span><span>{money(o.total)}</span></p></div>
        <div><h3 className="mb-2 font-extrabold">Tracking history</h3><ul className="space-y-2 text-sm">{history.map(h=><li key={h.id} className="border-l-4 border-gold pl-3">{h.status}<small className="block text-soft">{when(h.created_at)} {h.message}</small></li>)}{!history.length&&<li>No updates yet</li>}</ul></div>
      </div>
      {paid(o)?<form className="update mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={update}>
          <select aria-label="New status" className="input !mt-0 sm:!w-60" value={status} onChange={e=>setStatus(e.target.value)}>{STEPS.map(s=><option key={s}>{s}</option>)}</select>
          <input aria-label="Message to buyer" className="input !mt-0" placeholder="Message to buyer (optional)" maxLength="200" value={message} onChange={e=>setMessage(e.target.value)}/>
          <button className="btn btn-main shrink-0" disabled={busy}>Update status</button></form>
        :<p className="mt-4 text-sm text-soft">{failed(o)?'Payment was not completed within 24 hours. You can check this order in Razorpay.':'Status can be updated after payment is confirmed. Check this order in Razorpay.'}</p>}
    </div>
  </details>;
}

function Customers({data,find,setFind,...tools}){
  const rows=data.people.map(p=>{const mine=data.orders.filter(o=>o.user_id===p.id),last=mine[0]||{};
    return {...p,mine,form:{full_name:p.full_name||last.name||'',email:p.email||'',phone:p.phone||last.phone||'',address:p.address||last.address||''}}});
  const q=find.q.toLowerCase().trim();
  const list=rows.filter(p=>!q||`${p.form.full_name} ${p.form.phone} ${p.email}`.toLowerCase().includes(q));
  return <div id="customers" className="space-y-3"><div className="flex"><Search id="cs" value={find.q} onChange={e=>setFind({q:e.target.value,open:null})} placeholder="Search name, phone or email"/></div>
    {list.map(p=><Customer key={p.id+JSON.stringify(p.form)} p={p} open={find.open===p.id} saved={data.addresses.filter(a=>a.user_id===p.id)} {...tools}/>)}{!list.length&&<Empty>No customers match.</Empty>}
  </div>;
}
function Customer({p,open,saved,api,load,setToast,confirm}){
  const [v,set]=useState(p.form),[busy,setBusy]=useState(false);
  const bind=k=>({value:v[k],onChange:e=>set({...v,[k]:e.target.value})});
  const run=async(work,done)=>{setBusy(true);try{await work();setToast(done);await load()}catch(x){setToast(x.message)}setBusy(false)};
  async function remove(){
    if(await confirm('Delete this account?',`${p.email} will be deleted permanently and cannot be restored. Past orders stay in your records.`,'Delete permanently'))
      run(()=>api('/api/admin-customer',{action:'delete',id:p.id}),'Account deleted.');
  }
  return <details className="customer panel overflow-hidden" open={open||undefined}>
    <summary className="flex flex-wrap items-center gap-3 p-4"><span className="mr-auto min-w-0"><b className="block">{p.form.full_name||String(p.email||'').split('@')[0]}</b><small className="break-all text-soft">{p.email}</small></span>{p.is_admin&&<span className="tag">Admin</span>}<span className="text-sm">{p.mine.length} orders · {money(p.mine.filter(paid).reduce((t,o)=>t+o.total,0))}</span></summary>
    <div className="border-t border-line p-4">
      <form className="grid gap-3 sm:grid-cols-3" onSubmit={e=>{e.preventDefault();run(()=>api('/api/admin-customer',{id:p.id,...v}),'Account saved.')}}>
        <Field label="Full name" name="full_name" maxLength="80" {...bind('full_name')}/>
        <Field label="Email (used to sign in)" name="email" type="email" required {...bind('email')}/>
        <Field label="Mobile" name="phone" inputMode="numeric" maxLength="10" {...bind('phone')}/>
        <Field label="Address" name="address" area rows="3" maxLength="300" className="sm:col-span-3" {...bind('address')}/>
        <div className="flex flex-wrap gap-2 sm:col-span-3">
          <button className="btn btn-main" disabled={busy}>Save account</button>
          <button type="button" className="btn btn-line" data-reset onClick={()=>run(()=>api('/api/auth-code',{step:'send',type:'reset',email:p.email}),'Code emailed. Ask the buyer to choose "Forgot password" on the shop to set a new one.')}>Email a password code</button>
          {!p.is_admin&&<button type="button" className="btn btn-line !border-rose !text-rose" data-delete disabled={busy} onClick={remove}>Delete account permanently</button>}
        </div>
      </form>
      {saved.length>0&&<><h3 className="mt-4 font-extrabold">Saved delivery addresses</h3>{saved.map(a=><p key={a.id} className="mt-2 text-sm"><b>{a.name}</b> · {a.phone}<br/>{a.address} {a.pincode&&'PIN '+a.pincode}</p>)}</>}
    </div>
  </details>;
}

function Mail({api,setToast,confirm}){
  const [subject,setSubject]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  async function send(e){
    e.preventDefault();
    if(!await confirm('Send email?','This email will go to all customers.','Send email'))return;
    setBusy(true);
    try{const j=await api('/api/notify',{subject,message});setToast(`Sent ${j.sent}, failed ${j.failed}.`);setSubject('');setMessage('')}catch(x){setToast(x.message)}
    setBusy(false);
  }
  return <form id="mail" onSubmit={send} className="panel space-y-3 p-5"><h2 className="text-xl font-extrabold">Email all customers</h2>
    <Field id="subject" label="Subject" value={subject} onChange={e=>setSubject(e.target.value)} required/>
    <Field id="message" label="Message" area rows="6" value={message} onChange={e=>setMessage(e.target.value)} required/>
    <button id="mailSend" className="btn btn-main" disabled={busy}>Send email</button></form>;
}
