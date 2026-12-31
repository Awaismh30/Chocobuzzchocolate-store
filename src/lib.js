import {useSyncExternalStore} from 'react';
import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';

// Delivery: Akola city is free above ₹100, everywhere else free above ₹499, otherwise ₹50.
// The same rule is in api/create-order.js: change both together.
export const AKOLA_PINS=['444001','444002','444003','444004','444005','444006','444007'];
export const deliveryFee=(subtotal,pin)=>subtotal>(AKOLA_PINS.includes(pin)?100:499)?0:50;

export const WHATSAPP='918446304470';
export const STEPS=['Order Received','Order Confirmed','Preparing Your Chocolates','Packed','Shipped','Out for Delivery','Delivered'];
export const FLAVOURS=['Dark','White'];
export const base=n=>n.replace(/\s*\((Dark|White)\)$/,'');
export const money=n=>'₹'+Number(n||0).toLocaleString('en-IN');
export const when=d=>d?new Date(d).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}):'';
export const isPhone=v=>/^[6-9]\d{9}$/.test(v);
export const isPin=v=>/^[1-9]\d{5}$/.test(v);
export const isEmail=v=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);

// some chocolates are stored as separate "(Dark)" and "(White)" products, others as one
export const variant=(products,name,f)=>products.find(p=>p.name===`${name} (${f})`)||products.find(p=>p.name===name)||products.find(p=>!/\((Dark|White)\)$/.test(p.name)&&name.startsWith(p.name));

/* ---------- connection ---------- */
let pending;
export function connect(){
  return pending??=(async()=>{
    const signInProblem=redirectError();  // read before Supabase tidies the address
    const res=await fetch('/api/config');
    const cfg=res.ok?await res.json():{};
    if(!cfg.url||!cfg.anon)throw new Error('The server settings are missing.');
    return {cfg,db:createClient(cfg.url,cfg.anon),signInProblem};
  })().catch(e=>{pending=null;throw e});
}
// Google or Supabase puts the reason in the address when a redirect sign-in fails
function redirectError(){
  const q=new URLSearchParams(location.search), h=new URLSearchParams(location.hash.slice(1));
  return h.get('error_description')||q.get('error_description')||'';
}
export async function post(path,body,token){
  try{
    const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
    const j=await r.json().catch(()=>({}));
    return r.ok?j:{error:j.error||'Something went wrong. Please try again.'};
  }catch{return{error:'No connection. Please try again.'}}
}
export const token=async db=>(await db.auth.getSession()).data.session?.access_token;
export async function signIn(db,email,password){
  const r=await post('/api/login',{email,password});   // the server locks an email after 3 wrong passwords
  if(r.error)return r.error;
  const {error}=await db.auth.setSession(r);
  return error?.message;
}
export async function loadProducts(db){
  const {data,error}=await db.from('products').select('*').eq('active',true);
  if(error)throw error;
  return data||[];
}

/* ---------- cart, shared by every page ---------- */
const read=()=>{try{return JSON.parse(localStorage.getItem('cb')||'[]').filter(c=>c.qty>0)}catch{return[]}};
let cart=read();
const listeners=new Set();
export function setCart(next){
  cart=next.filter(c=>c.qty>0);
  try{localStorage.setItem('cb',JSON.stringify(cart))}catch{}
  listeners.forEach(f=>f());
}
if(typeof addEventListener==='function')addEventListener('storage',e=>{if(e.key==='cb'){cart=read();listeners.forEach(f=>f())}});
export const useCart=()=>useSyncExternalStore(f=>(listeners.add(f),()=>listeners.delete(f)),()=>cart);
export const addToCart=(id,f,n=1)=>{
  const found=cart.some(c=>c.id===id&&c.f===f);
  setCart(found?cart.map(c=>c.id===id&&c.f===f?{...c,qty:c.qty+n}:c):[...cart,{id,f,qty:n}]);
};

export function setTheme(t){
  document.documentElement.dataset.theme=t;
  try{localStorage.setItem('cb_mode',t)}catch{}
}
