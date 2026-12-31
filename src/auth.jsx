import {useEffect,useRef,useState} from 'react';
import {Sheet,Field,Password,Note} from './ui.jsx';
import {post,signIn,isEmail} from './lib.js';
import {useShop} from './shell.jsx';

// Apps like WhatsApp and Instagram open links in their own mini browser, where Google refuses to sign in
export const inApp=/(FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\))/i.test(navigator.userAgent);
const G=()=><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.150-3.090-.380-4.550H24v9.020h12.940c-.580 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.480-1.450-.760-2.990-.760-4.590s.270-3.140.760-4.590l-7.980-6.190C.920 16.460 0 20.120 0 24c0 3.880.920 7.540 2.560 10.780z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.98 6.190C6.510 42.620 14.620 48 24 48z"/></svg>;

export function GoogleButton({db,cfg,back='',onError}){
  const box=useRef(null);
  const [own,setOwn]=useState(true);    // our button, until Google's own button is ready
  const redirect=async()=>{
    if(inApp)return onError('Google sign-in does not work inside this app. Open this page in Chrome or Safari, or sign in with your email.');
    if(!db)return onError('Still connecting. Please try again in a few seconds.');
    const {error}=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+back}});
    if(error)onError(error.message);
  };
  useEffect(()=>{
    if(!db||!cfg.google||inApp)return;
    let gone=false;
    (async()=>{
      try{
        await new Promise((ok,no)=>{if(window.google?.accounts)return ok();const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=ok;s.onerror=no;document.head.append(s)});
        const nonce=crypto.randomUUID();
        const hashed=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(nonce)))].map(b=>b.toString(16).padStart(2,'0')).join('');
        if(gone||!box.current)return;
        window.google.accounts.id.initialize({client_id:cfg.google,nonce:hashed,callback:async r=>{
          const {error}=await db.auth.signInWithIdToken({provider:'google',token:r.credential,nonce});
          if(error)onError(error.message);
        }});
        window.google.accounts.id.renderButton(box.current,{theme:'outline',size:'large',shape:'pill',text:'continue_with',width:Math.min(320,innerWidth-80)});
        setOwn(false);
      }catch(e){console.error('Google button:',e)}
    })();
    return ()=>{gone=true};
  },[db,cfg.google]);
  return <div>
    <div ref={box} className="flex justify-center [color-scheme:light]"/>
    {own?<button type="button" id="googleLogin" onClick={redirect} className="btn btn-line w-full"><G/>Sign in with Google</button>
      :<button type="button" onClick={redirect} className="mx-auto mt-2 block text-xs text-soft underline">Google button not working? Try this way</button>}
  </div>;
}

export function Login({problem}){
  const {db,cfg,open,close,user,connectionError}=useShop();
  const [signup,setSignup]=useState(false);
  const [waiting,setWaiting]=useState(false);   // for the emailed sign-up code
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[code,setCode]=useState('');
  const [note,setNote]=useState(problem||''),[busy,setBusy]=useState(false);
  useEffect(()=>{if(user)close()},[user]);

  async function sendCode(){
    setNote('Sending the code…');
    const r=await post('/api/auth-code',{step:'send',type:'signup',email:email.trim()});
    if(r.error)return setNote(r.error);
    setWaiting(true);setNote('We sent a code to your email. Enter it to finish. Check spam too.');
  }
  async function submit(e){
    e.preventDefault();
    if(!db)return setNote(connectionError||'Still connecting. Please try again in a few seconds.');
    if(!isEmail(email.trim()))return setNote('Enter your email address.');
    if(password.length<6)return setNote('Use a password of at least 6 characters.');
    setBusy(true);
    try{
      if(waiting){
        const r=await post('/api/auth-code',{step:'verify',type:'signup',email:email.trim(),password,code:code.trim()});
        if(r.error)return setNote(r.error);
      }else if(signup)return await sendCode();
      const problem=await signIn(db,email.trim(),password);
      if(problem)return setNote(problem);
      close();
    }finally{setBusy(false)}
  }
  const swap=()=>{setSignup(!signup);setWaiting(false);setCode('');setNote('')};
  return <Sheet title={signup?'Create your account':'Welcome back'} onClose={()=>{sessionStorage.removeItem('next');close()}} showcase={
    <div className="relative hidden overflow-hidden text-white md:block">
      <img src="/giftbox.webp" alt="" className="absolute inset-0 size-full object-cover"/>
      <div className="absolute inset-x-4 bottom-4 rounded-3xl border border-white/30 bg-violet/45 p-5 backdrop-blur-xl">
        <p className="font-display text-2xl leading-tight">Make every moment a little sweeter.</p>
        <p className="mt-2 text-sm text-white/95">Your chocolates, gifts and orders in one place.</p></div>
    </div>}>
    <form id="loginForm" onSubmit={submit} noValidate className="space-y-3">
      <Field id="loginEmail" label="Email address" type="email" autoComplete="email" value={email} readOnly={waiting} onChange={e=>setEmail(e.target.value)}/>
      <Password id="loginPassword" label="Password" autoComplete={signup?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)}/>
      {waiting&&<><Field id="loginCode" label="6-digit code from your email" inputMode="numeric" autoComplete="one-time-code" maxLength="6" value={code} onChange={e=>setCode(e.target.value)}/>
        <button type="button" onClick={sendCode} className="text-sm font-semibold underline">Send the code again</button></>}
      <Note className="login-message">{note}</Note>
      <button id="loginSubmit" disabled={busy} className="btn btn-main w-full">{waiting?'Verify and create account':signup?'Create account':'Sign in'}</button>
    </form>
    <p className="my-3 text-center text-sm text-soft">or</p>
    <GoogleButton db={db} cfg={cfg} onError={setNote}/>
    <p className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
      <button type="button" id="loginSwitch" onClick={swap} className="font-bold underline">{signup?'I already have an account':'Create an account'}</button>
      {!signup&&<button type="button" id="loginForgot" onClick={()=>open({type:'forgot',email:email.trim()})} className="font-bold underline">Forgot password?</button>}
    </p>
    <p className="mt-3 text-center text-xs text-soft">By continuing, you agree to our <a href="/privacy.html" className="underline">privacy policy</a>.</p>
  </Sheet>;
}

export function Forgot({start=''}){
  const {db,close}=useShop();
  const [email,setEmail]=useState(start),[code,setCode]=useState(''),[password,setPassword]=useState('');
  const [sent,setSent]=useState(false),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState('');
  async function send(){
    setNote('Sending the code…');
    const r=await post('/api/auth-code',{step:'send',type:'reset',email:email.trim()});
    if(r.error)return setNote(r.error);
    setSent(true);setNote('');
  }
  async function submit(e){
    e.preventDefault();setBusy(true);
    try{
      if(!sent){
        if(!isEmail(email.trim()))return setNote('Enter your registered email address.');
        return await send();
      }
      if(password.length<6)return setNote('Use a password of at least 6 characters.');
      setNote('Saving…');
      const r=await post('/api/auth-code',{step:'verify',type:'reset',email:email.trim(),password,code:code.trim()});
      if(r.error)return setNote(r.error);
      const problem=await signIn(db,email.trim(),password);
      setDone(problem?'Sign in with your new password.':'You are now signed in.');
    }finally{setBusy(false)}
  }
  if(done)return <Sheet title="Password changed" onClose={close}><p id="fpDone">{done}</p></Sheet>;
  return <Sheet title="Forgot password" onClose={close}>
    <form id="fpForm" onSubmit={submit} noValidate className="space-y-3">
      <p id="fpInfo" className="text-soft">{sent?`If ${email.trim()} is registered, a code has been sent to it. Check spam too.`:'Enter your registered email. We will send a verification code to it.'}</p>
      {!sent?<Field id="fpId" label="Registered email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/>:<>
        <Field id="fpCode" label="6-digit verification code" inputMode="numeric" autoComplete="one-time-code" maxLength="6" value={code} onChange={e=>setCode(e.target.value)}/>
        <Password id="fpPass" label="New password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></>}
      <Note>{note}</Note>
      <button id="fpGo" disabled={busy} className="btn btn-main w-full">{sent?'Save new password':'Send code'}</button>
      {sent&&<button type="button" onClick={send} className="btn btn-line w-full">Send the code again</button>}
    </form>
  </Sheet>;
}
