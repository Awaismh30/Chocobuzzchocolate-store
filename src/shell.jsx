import {createContext,useContext,useEffect,useRef,useState} from 'react';
import {LuUser,LuShoppingBag,LuMapPin,LuPackage,LuSearch,LuKeyRound,LuLogOut,LuShield,LuMinus,LuPlus} from 'react-icons/lu';
import {FaWhatsapp,FaInstagram} from 'react-icons/fa6';
import {connect,useCart,setCart,addToCart,loadProducts,variant,base,money,FLAVOURS,WHATSAPP} from './lib.js';
import {Sheet,CloseButton,ThemeButton} from './ui.jsx';
import {Login,Forgot} from './auth.jsx';
import {Profile,EditAccount,Addresses,Orders,Track} from './account.jsx';

const Shop=createContext(null);
export const useShop=()=>useContext(Shop);

/* Everything a customer page shares: header, account drawer, sign-in, cart and footer. */
export function Layout({page,children}){
  const [conn,setConn]=useState({db:null,cfg:{},error:''});
  const [session,setSession]=useState(undefined);   // undefined until we know
  const [isAdmin,setAdmin]=useState(false);
  const [products,setProducts]=useState([]);
  const [sheet,setSheet]=useState(null);             // which pop-up is open
  const [drawer,setDrawer]=useState(false);
  const cart=useCart();
  const db=conn.db, user=session?.user||null, open=setSheet, close=()=>setSheet(null);
  const loading=useRef(null);

  useEffect(()=>{
    let off;
    connect().then(({db,cfg,signInProblem})=>{
      setConn({db,cfg,error:''});
      const {data}=db.auth.onAuthStateChange((_,s)=>setTimeout(()=>setSession(s),0));
      off=data?.subscription;
      db.auth.getSession().then(({data:{session}})=>{
        setSession(session);
        const q=new URLSearchParams(location.search), track=q.get('track'), wantsIn=q.has('signin');
        if(signInProblem){history.replaceState(null,'',location.pathname);open({type:'login',problem:'Google sign-in did not finish: '+signInProblem})}
        else if(track||wantsIn){
          history.replaceState(null,'',location.pathname);
          if(!session)open({type:'login'});else if(track)open({type:'track',id:track});
        }
      });
      loading.current=loadProducts(db).then(list=>(setProducts(list),list)).catch(e=>(console.error(e),[]));
    }).catch(e=>{console.error(e);setConn(c=>({...c,error:'Could not connect. Please refresh the page.'}));setSession(null)});
    return ()=>off?.unsubscribe();
  },[]);

  useEffect(()=>{
    if(!user){setAdmin(false);return}
    db.from('profiles').select('is_admin').eq('id',user.id).single().then(({data})=>setAdmin(!!data?.is_admin));
    // came from checkout to sign in: go back there
    try{
      const n=JSON.parse(sessionStorage.getItem('next'));
      if(n&&Date.now()-n.at<600000&&n.url.startsWith('/checkout.html')){sessionStorage.removeItem('next');location.href=n.url}
    }catch{}
  },[user?.id]);

  // drop cart lines for products that no longer exist
  useEffect(()=>{if(products.length&&cart.some(c=>!products.some(p=>p.id===c.id)))setCart(cart.filter(c=>products.some(p=>p.id===c.id)))},[products,cart]);
  useEffect(()=>{
    const esc=e=>e.key==='Escape'&&setDrawer(false);
    document.body.style.overflow=drawer?'hidden':'';
    addEventListener('keydown',esc);return ()=>removeEventListener('keydown',esc);
  },[drawer]);

  // "Add to cart" and "Order now" always ask which chocolate
  async function choose(name,{add}){
    const list=loading.current?await loading.current:products;
    open({type:'flavour',name,add,list});
  }
  const value={db,cfg:conn.cfg,connectionError:conn.error,session,user,isAdmin,products,open,close,choose};
  const count=cart.reduce((t,c)=>t+c.qty,0);
  const name=user?(user.user_metadata?.full_name||user.email.split('@')[0]):'';
  const nav=[['/','Home','home'],['/#shop','Shop',''],['/about.html','About','about'],['/contact.html','Contact','contact']];
  const go=type=>{setDrawer(false);open({type})};

  return <Shop.Provider value={value}>
    <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-lg">
      <div className="wrap flex h-16 items-center gap-2">
        <a href="/" className="mr-auto flex items-center gap-2 font-display text-lg font-extrabold whitespace-nowrap">
          <img src="/logo.webp" alt="" width="40" height="40" className="rounded-full"/>Choco Buzz</a>
        <nav className="mr-2 hidden gap-6 font-semibold md:flex">{nav.map(([href,label,key])=><a key={label} href={href} aria-current={page===key?'page':undefined} className="text-soft hover:text-ink aria-[current=page]:text-ink">{label}</a>)}</nav>
        <ThemeButton/>
        <button type="button" id="cartOpen" onClick={()=>open({type:'cart'})} aria-label={`Cart, ${count} items`} className="relative grid size-10 place-items-center rounded-full border border-line bg-card">
          <LuShoppingBag size={18}/>{count>0&&<span key={count} className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-rose px-1 text-xs font-bold text-white animate-pop">{count}</span>}</button>
        <button type="button" id="menuOpen" onClick={()=>setDrawer(true)} aria-label="Open my account" aria-expanded={drawer} className="grid size-10 place-items-center rounded-full bg-brand text-onbrand">
          {name?<b>{name[0].toUpperCase()}</b>:<LuUser size={18}/>}</button>
      </div>
      <nav className="wrap flex justify-between pb-2 text-sm font-semibold md:hidden">{nav.map(([href,label,key])=><a key={label} href={href} aria-current={page===key?'page':undefined} className="text-soft aria-[current=page]:text-ink aria-[current=page]:underline underline-offset-4">{label}</a>)}</nav>
    </header>

    <main>{children}</main>

    <footer className="mt-20 bg-violet text-white">
      <div className="wrap flex flex-col gap-6 py-10 sm:flex-row sm:items-end sm:justify-between">
        <div><img src="/logo.webp" alt="Choco Buzz" width="88" height="88" className="rounded-full"/><p className="mt-3 max-w-xs text-white/80">Premium homemade chocolates from Akola. Stay sweet, stay chocolaty!</p></div>
        <div className="flex flex-col gap-3 sm:items-end">
          <div className="flex flex-wrap gap-4 font-semibold">{nav.map(([href,label])=><a key={label} href={href}>{label}</a>)}<a href="/privacy.html">Privacy policy</a></div>
          <a className="inline-flex items-center gap-2" href="https://instagram.com/chocobuzz_1" target="_blank" rel="noopener"><FaInstagram/>@chocobuzz_1</a>
          <p className="text-sm text-white/60">© {new Date().getFullYear()} Choco Buzz. All rights reserved.</p>
        </div>
      </div>
    </footer>
    <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener" aria-label="Chat on WhatsApp" className="fixed bottom-4 left-4 z-20 grid size-12 place-items-center rounded-full bg-[#25d366] text-white shadow-lg"><FaWhatsapp size={26}/></a>

    {drawer&&<div className="fixed inset-0 z-40 bg-[#170a22]/60" onClick={()=>setDrawer(false)}>
      <aside role="dialog" aria-modal="true" aria-label="My account" onClick={e=>e.stopPropagation()} className="ml-auto flex h-full w-[min(22rem,88vw)] flex-col overflow-y-auto bg-card p-5 animate-drawer">
        <div className="flex items-center justify-between"><h2 className="text-xl font-extrabold">My account</h2><CloseButton onClick={()=>setDrawer(false)} label="Close my account"/></div>
        <div className="my-5 rounded-3xl bg-violet p-5 text-white">
          <p className="text-lg font-bold">{name||'Welcome, guest'}</p>
          <p className="text-sm break-all text-white/75">{user?user.email:'Sign in to manage your account and orders.'}</p>
          {isAdmin&&<span className="mt-2 inline-block rounded-full bg-gold px-3 py-0.5 text-xs font-bold text-cocoa">Admin</span>}
        </div>
        {!user?<button type="button" id="accountSignIn" className="btn btn-main" onClick={()=>go('login')}>Log in or sign up</button>:<>
          <nav aria-label="Account options" className="flex flex-col">
            {[['profile','Profile details',LuUser],['addresses','My address',LuMapPin],['orders','My orders',LuPackage],['track','Track order',LuSearch],['cart','My cart',LuShoppingBag],['password','Change password',LuKeyRound]].map(([type,label,Icon])=>
              <button key={type} type="button" onClick={()=>go(type)} className="flex items-center gap-3 border-b border-line py-3.5 text-left font-semibold hover:text-price"><Icon size={18}/>{label}</button>)}
          </nav>
          <div className="mt-auto flex flex-col gap-2 pt-6">
            {isAdmin&&<a href="/admin.html" className="btn btn-gold"><LuShield/>Admin panel</a>}
            <button type="button" className="btn btn-line" onClick={async()=>{setDrawer(false);await db.auth.signOut();sessionStorage.removeItem('next')}}><LuLogOut/>Log out</button>
          </div></>}
      </aside>
    </div>}

    {sheet?.type==='login'&&<Login problem={sheet.problem}/>}
    {sheet?.type==='forgot'&&<Forgot start={sheet.email}/>}
    {sheet?.type==='cart'&&<Cart/>}
    {sheet?.type==='flavour'&&<Flavour {...sheet}/>}
    {user&&<>
      {sheet?.type==='profile'&&<Profile/>}
      {sheet?.type==='edit'&&<EditAccount/>}
      {sheet?.type==='password'&&<EditAccount passwordOnly/>}
      {sheet?.type==='addresses'&&<Addresses/>}
      {sheet?.type==='orders'&&<Orders/>}
      {sheet?.type==='track'&&<Track key={sheet.id||''} start={sheet.id}/>}
    </>}
  </Shop.Provider>;
}

export function Flavour({name,add,list}){
  const {open,close}=useShop();
  const found=FLAVOURS.map(f=>variant(list,name,f)).filter(Boolean);
  if(!found.some(p=>p.stock>0))return <Sheet title={name} onClose={close}>
    <p>{found.length?'This item is sold out right now.':'This item cannot be ordered online yet.'}</p>
    <a className="btn btn-main mt-4" target="_blank" rel="noopener" href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hello Choco Buzz! I would like to order: '+name)}`}>Ask on WhatsApp</a></Sheet>;
  return <Sheet title="Choose your chocolate" onClose={close}>
    <p className="mb-4 font-semibold text-soft">{name}</p>
    <div className="grid grid-cols-2 gap-3">{FLAVOURS.map(f=>{
      const p=variant(list,name,f),out=!p||p.stock<1;
      return <button key={f} type="button" disabled={out} data-f={f} onClick={()=>{addToCart(p.id,f);add?open({type:'cart'}):(location.href='/checkout.html')}}
        className="pick flex flex-col items-center gap-2 rounded-3xl border-2 border-line p-4 font-bold transition hover:-translate-y-1 hover:border-gold disabled:opacity-40">
        <Bar f={f}/>{f} Chocolate<small className="font-semibold text-soft">{out?'Sold out':money(p.price)}</small></button>})}</div>
  </Sheet>;
}
/* a little piece of chocolate, drawn with CSS */
export const Bar=({f,className='size-16'})=><span aria-hidden="true" className={'grid grid-cols-2 gap-[3px] rounded-xl p-[5px] shadow-md '+(f==='White'?'bg-[#ecd9ae] ':f==='Dark'?'bg-[#3a1d10] ':'bg-gold ')+className}>
  {[0,1,2,3].map(i=><i key={i} className={'rounded-[5px] shadow-[inset_0_2px_2px_rgba(255,255,255,.3),inset_0_-3px_4px_rgba(0,0,0,.25)] '+(f==='White'?'bg-[#f8ecca]':f==='Dark'?'bg-[#55291a]':'bg-[#f6c455]')}/>)}</span>;

function Cart(){
  const {products,close,open}=useShop();
  const cart=useCart();
  const lines=cart.map(c=>({...c,p:products.find(p=>p.id===c.id)})).filter(c=>c.p);
  const sum=lines.reduce((t,c)=>t+c.p.price*c.qty,0);
  const change=(line,n)=>setCart(cart.map(c=>c.id===line.id&&c.f===line.f?{...c,qty:c.qty+n}:c));
  return <Sheet title="Your cart" onClose={close}>
    {!lines.length&&<p>Your cart is empty. Add a chocolate to begin.</p>}
    {lines.map(c=><div key={c.id+(c.f||'')} className="cart-line flex items-center gap-3 border-b border-line py-3">
      <Bar f={c.f} className="size-11 shrink-0"/>
      <div className="min-w-0 flex-1"><b className="block">{base(c.p.name)}</b><small className="text-soft">{c.f?c.f+' Chocolate':'Choose chocolate at checkout'}</small><b className="block text-price">{money(c.p.price*c.qty)}</b></div>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="One less" onClick={()=>change(c,-1)} className="grid size-8 place-items-center rounded-full border border-line"><LuMinus/></button>
        <b className="w-5 text-center">{c.qty}</b>
        <button type="button" aria-label="One more" onClick={()=>open({type:'flavour',name:base(c.p.name),add:true,list:products})} className="grid size-8 place-items-center rounded-full border border-line"><LuPlus/></button>
      </div></div>)}
    {sum>0&&<><p className="mt-4 flex justify-between text-lg font-bold"><span>Subtotal</span><span>{money(sum)}</span></p>
      <p className="mb-3 text-sm text-soft">Delivery charge is shown at checkout, after you enter your PIN code.</p>
      <a href="/checkout.html" className="btn btn-main w-full">Checkout</a></>}
  </Sheet>;
}
