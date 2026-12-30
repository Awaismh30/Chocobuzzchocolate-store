import {useEffect,useState} from 'react';
import {Sheet,Field,Password,Note} from './ui.jsx';
import {post,token,money,when,STEPS,isPhone,isPin} from './lib.js';
import {useShop} from './shell.jsx';

function useProfile(){
  const {db,user}=useShop();
  const [p,set]=useState(null);
  useEffect(()=>{db.from('profiles').select('*').eq('id',user.id).single().then(({data})=>set(data||{}))},[]);
  return p;
}
const displayName=(p,user)=>p.full_name||user.user_metadata?.full_name||user.email.split('@')[0];

export function Profile(){
  const {user,close,open}=useShop();
  const p=useProfile();
  return <Sheet title="Profile details" onClose={close}>
    {!p?<p>Loading…</p>:<><dl className="space-y-3">{[['Name',displayName(p,user)],['Email',user.email],['Mobile',p.phone]].map(([k,v])=><div key={k}><dt className="text-sm text-soft">{k}</dt><dd className="font-semibold break-all">{v||'Not added yet'}</dd></div>)}</dl>
      <button type="button" className="btn btn-main mt-5" onClick={()=>open({type:'edit'})}>Edit details</button></>}
  </Sheet>;
}

/* account details are changed only with an emailed code */
export function EditAccount({passwordOnly}){
  const p=useProfile();
  const {close}=useShop();
  if(!p)return <Sheet title={passwordOnly?'Change password':'Edit details'} onClose={close}><p>Loading…</p></Sheet>;
  return <EditForm p={p} passwordOnly={passwordOnly}/>;
}
function EditForm({p,passwordOnly}){
  const {db,user,close}=useShop();
  const [v,set]=useState({full_name:displayName(p,user),email:user.email,phone:p.phone||'',address:p.address||'',password:''});
  const [codes,setCodes]=useState({code:'',newCode:''});
  const [sent,setSent]=useState(null),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState('');
  const bind=k=>({value:v[k],readOnly:!!sent,onChange:e=>set({...v,[k]:e.target.value})});
  async function go(e){
    e.preventDefault();
    const data={...v,email:v.email.trim().toLowerCase(),phone:v.phone.trim()};
    if(passwordOnly&&data.password.length<6)return setNote('Use a password of at least 6 characters.');
    setBusy(true);setNote(sent?'Saving…':'Sending the code…');
    const r=await post('/api/account',{...data,step:sent?'save':'send',code:codes.code.trim(),newCode:codes.newCode.trim()},await token(db));
    setBusy(false);
    if(r.error)return setNote(r.error);
    if(!sent){setSent({newEmail:r.newEmail});return setNote('Code sent. It works for 10 minutes. To change something else, close and start again.')}
    // a new email or password needs a fresh sign-in
    if(data.password)await db.auth.signInWithPassword({email:data.email,password:data.password});
    else if(data.email!==user.email.toLowerCase())await db.auth.refreshSession();
    const {data:s}=await db.auth.getSession();
    setDone(s.session?'Your account has been updated.':'Your account has been updated. Please sign in again.');
  }
  if(done)return <Sheet title="Saved" onClose={close}><p>{done}</p></Sheet>;
  return <Sheet title={passwordOnly?'Change password':'Edit details'} onClose={close}>
    <form onSubmit={go} noValidate className="space-y-3">
      {!passwordOnly&&<><Field id="eName" label="Name" maxLength="80" {...bind('full_name')}/><Field id="eEmail" label="Email" type="email" {...bind('email')}/><Field id="ePhone" label="Mobile" inputMode="numeric" maxLength="10" {...bind('phone')}/></>}
      <Password id="ePass" label={passwordOnly?'New password':'New password (leave empty to keep the old one)'} autoComplete="new-password" {...bind('password')}/>
      {sent&&<><Field id="eCode" label={`Code sent to ${user.email}`} inputMode="numeric" maxLength="6" autoComplete="one-time-code" value={codes.code} onChange={e=>setCodes({...codes,code:e.target.value})}/>
        {sent.newEmail&&<Field id="eNewCode" label="Code sent to your new email" inputMode="numeric" maxLength="6" value={codes.newCode} onChange={e=>setCodes({...codes,newCode:e.target.value})}/>}</>}
      <Note>{note}</Note>
      <button id="eGo" disabled={busy} className="btn btn-main w-full">{sent?'Confirm changes':'Send verification code'}</button>
    </form>
  </Sheet>;
}

/* saved delivery addresses */
export function Addresses(){
  const {db,user,close}=useShop();
  const [list,setList]=useState(null),[edit,setEdit]=useState(null),[sure,setSure]=useState(null),[note,setNote]=useState('');
  // the admin can read every address, so ask only for your own
  const load=()=>db.from('addresses').select('*').eq('user_id',user.id).order('id',{ascending:false}).then(({data,error})=>{if(error)setNote('Your addresses could not be loaded. Please try again later.');setList(data||[])});
  useEffect(()=>{load()},[]);
  async function drop(id){
    if(sure!==id)return setSure(id);   // press twice, so an address is not removed by mistake
    const {error}=await db.from('addresses').delete().eq('id',id);
    if(error)return setNote('Could not delete. Please try again.');
    setSure(null);load();
  }
  if(edit)return <AddressForm a={edit} onDone={()=>{setEdit(null);load()}} onBack={()=>setEdit(null)}/>;
  return <Sheet title="My address" onClose={close}>
    {!list?<p>Loading…</p>:<>
      {!list.length&&<p>No saved address yet.</p>}
      {list.map(a=><div key={a.id} className="address panel mb-3 p-4"><b>{a.name}</b>{a.phone&&' · '+a.phone}<p className="text-soft">{a.address}{a.pincode&&', PIN '+a.pincode}</p>
        <div className="mt-2 flex gap-2"><button type="button" className="btn btn-line" data-edit onClick={()=>setEdit(a)}>Edit</button><button type="button" className="btn btn-line" data-drop onClick={()=>drop(a.id)}>{sure===a.id?'Press again to delete':'Delete'}</button></div></div>)}
      <Note>{note}</Note>
      {list.length<10&&<button type="button" id="cbNewAddr" className="btn btn-main mt-2" onClick={()=>setEdit({})}>Add new address</button>}</>}
  </Sheet>;
}
function AddressForm({a,onDone,onBack}){
  const {db,close}=useShop();
  const [v,set]=useState({name:a.name||'',phone:a.phone||'',address:a.address||'',pincode:a.pincode||''});
  const [note,setNote]=useState('');
  const bind=k=>({value:v[k],onChange:e=>set({...v,[k]:e.target.value})});
  async function save(e){
    e.preventDefault();
    const d={name:v.name.trim(),phone:v.phone.trim(),address:v.address.trim(),pincode:v.pincode.trim()};
    if(!d.name)return setNote('Enter the full name.');
    if(!isPhone(d.phone))return setNote('Enter a 10-digit mobile number.');
    if(d.address.length<10)return setNote('Enter the full address.');
    if(!isPin(d.pincode))return setNote('Enter the 6-digit PIN code.');
    setNote('Saving…');
    const {error}=a.id?await db.from('addresses').update(d).eq('id',a.id):await db.from('addresses').insert(d);
    if(error)return setNote('Could not save. Please try again.');
    onDone();
  }
  return <Sheet title={a.id?'Edit address':'Add new address'} onClose={close}>
    <form id="adForm" onSubmit={save} noValidate className="space-y-3">
      <Field id="adName" label="Full name" autoComplete="name" maxLength="80" {...bind('name')}/>
      <Field id="adPhone" label="Mobile number" inputMode="numeric" autoComplete="tel-national" maxLength="10" {...bind('phone')}/>
      <Field id="adText" label="Full address" area rows="3" autoComplete="street-address" maxLength="300" placeholder="House number, street, area, city, landmark" {...bind('address')}/>
      <Field id="adPin" label="PIN code" inputMode="numeric" autoComplete="postal-code" maxLength="6" {...bind('pincode')}/>
      <Note>{note}</Note>
      <button id="adSave" className="btn btn-main w-full">Save address</button><button type="button" className="btn btn-line w-full" onClick={onBack}>Back</button>
    </form>
  </Sheet>;
}

/* orders and tracking: refreshed every 10 seconds while open */
const FULL='*,order_items(*),order_status_history(*)';
function useLive(read,key){
  const [state,set]=useState({data:null,error:false});
  useEffect(()=>{
    if(!read)return;
    let gone=false;set({data:null,error:false});
    const run=async()=>{const r=await read();if(!gone)set(old=>r.error?{data:old.data,error:true}:{data:r.data||[],error:false})};
    run();const timer=setInterval(run,10000);
    return ()=>{gone=true;clearInterval(timer)};
  },[key]);
  return state;
}
const ref=o=>o.order_no||o.id;
export function Orders(){
  const {db,user,close,open}=useShop();
  const {data,error}=useLive(()=>db.from('orders').select(FULL).eq('user_id',user.id).not('payment_id','is',null).order('id',{ascending:false}),'mine');
  return <Sheet title="My orders" onClose={close} wide>
    {error&&!data?<p>Your orders could not be loaded. Please try again.</p>:!data?<p>Loading…</p>:!data.length?<p>No orders yet.</p>:data.map(o=><div key={o.id} className="order panel mb-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2"><div><b>Order ID: {ref(o)}</b><small className="block text-soft">{when(o.created_at)}</small></div><span className="tag">{o.status}</span></div>
      <div className="my-2">{o.order_items.map((i,k)=><p key={k} className="flex justify-between gap-3"><span>{i.name} × {i.qty}</span><span>{money(i.price*i.qty)}</span></p>)}</div>
      <p className="font-bold">Total {money(o.total)}</p><p className="text-sm text-soft">{o.name}, {o.phone}<br/>{o.address}</p>
      <button type="button" className="btn btn-main mt-3" data-track onClick={()=>open({type:'track',id:ref(o)})}>Track order</button></div>)}
  </Sheet>;
}
const clean=raw=>{const n=String(raw).toUpperCase().replace(/[^A-Z0-9]/g,'');return /^CB\d{6}[A-Z0-9]{6}$/.test(n)?n.slice(0,8)+'-'+n.slice(8):''};
export function Track({start=''}){
  const {db,user,close}=useShop();
  const [text,setText]=useState(start),[id,setId]=useState(clean(start)),[note,setNote]=useState('');
  const {data,error}=useLive(id&&(()=>db.from('orders').select(FULL).eq('user_id',user.id).eq('order_no',id).not('payment_id','is',null)),id);
  function find(e){e.preventDefault();const n=clean(text);setNote(n?'':'Enter the full Order ID, for example CB261225-7K3F9Q.');setId(n)}
  return <Sheet title="Track order" onClose={close} wide>
    <form id="cbFind" onSubmit={find} className="flex items-end gap-2"><Field id="cbId" label="Order ID" className="flex-1" autoCapitalize="characters" placeholder="CB261225-7K3F9Q" value={text} onChange={e=>setText(e.target.value)}/><button className="btn btn-main">Search</button></form>
    <Note className="mt-2">{note}</Note>
    <div className="mt-4">{!id?null:error&&!data?<p>The order could not be loaded. Please try again.</p>:!data?<p>Searching…</p>:!data.length?<p>No order with this ID was found in your account.</p>:data.map(o=><Progress key={o.id} o={o}/>)}</div>
  </Sheet>;
}
function Progress({o}){
  const now=STEPS.indexOf(o.status);
  return <div className="progress">
    <div className="flex flex-wrap justify-between gap-2"><div><b>Order {ref(o)}</b><small className="block text-soft">{when(o.created_at)} · {money(o.total)}</small></div><span className="tag self-start">{o.status}</span></div>
    <p className="my-2 text-sm">{o.order_items.map(i=>i.name+' × '+i.qty).join(', ')}</p>
    <div role="progressbar" aria-label="Order progress" aria-valuemin="0" aria-valuemax="7" aria-valuenow={now+1} className="mb-4 h-2 overflow-hidden rounded-full bg-line"><i className="block h-full rounded-full bg-gradient-to-r from-rose to-gold transition-all duration-700" style={{width:`${(now+1)/STEPS.length*100}%`}}/></div>
    <ol>{STEPS.map((s,i)=>{const h=o.order_status_history.filter(h=>h.status===s).sort((a,b)=>b.id-a.id)[0];
      return <li key={s} className={'relative pb-4 pl-8 '+(i<=now?'font-bold':'text-soft')}>
        <span className={'absolute top-1 left-0 size-4 rounded-full border-2 '+(i<=now?'border-gold bg-gold':'border-line')+(i===now?' ring-4 ring-gold/30':'')}/>
        {s}{h&&i<=now&&<small className="block font-normal text-soft">{when(h.created_at)}{h.message&&<><br/>{h.message}</>}</small>}</li>})}</ol>
  </div>;
}
