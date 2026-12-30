// Choco Buzz: Supabase login, account, cart and Razorpay checkout
import {googleButton,redirectError,inApp,inAppHelp} from './google.js';
import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

// Delivery: Akola city is free above ₹100, everywhere else free above ₹499, otherwise ₹50.
// The same rule is in public/shop.js, public/checkout.html and api/create-order.js: change all three together.
const AKOLA_PINS=['444001','444002','444003','444004','444005','444006','444007'];
const DELIVERY_FEE=50, FREE_ABOVE_AKOLA=100, FREE_ABOVE_OTHER=499;
const deliveryFee=(subtotal,pin)=>subtotal>(AKOLA_PINS.includes(pin)?FREE_ABOVE_AKOLA:FREE_ABOVE_OTHER)?0:DELIVERY_FEE;

/* ---------- window used for cart, orders and profile ---------- */
document.head.insertAdjacentHTML('beforeend',`<style>
#cbDlg{width:min(460px,calc(100vw - 24px));max-height:86dvh;padding:24px;border-radius:26px;border:1px solid var(--d-line);background:var(--d-bg);color:var(--d-text);-webkit-backdrop-filter:blur(28px) saturate(180%);backdrop-filter:blur(28px) saturate(180%);box-shadow:0 30px 90px rgba(10,4,20,.4);font-family:'Plus Jakarta Sans',Figtree,sans-serif}
#cbDlg::backdrop{background:var(--d-shade);backdrop-filter:blur(6px)}
#cbDlg h3{margin:6px 0 14px}
#cbDlg[open]{display:flex;flex-direction:column;overflow:hidden}
.cb-top{flex:0 0 auto;display:flex;justify-content:flex-end;margin:-10px -10px 4px 0}
.cb-body{flex:1 1 auto;min-height:0;overflow:auto;padding:0 2px}
#cbList,#cbFind,#cbFields{clear:both}
#cbDlg input,#cbDlg textarea{width:100%;margin:5px 0;background:var(--d-tile);color:var(--d-text);border:1px solid var(--d-line);border-radius:14px}
.cb-btn{min-height:42px;margin:6px 6px 0 0;padding:9px 18px;border-radius:999px;border:1px solid var(--d-line);background:var(--d-tile);color:inherit;font:700 14px Figtree,sans-serif;cursor:pointer}
.cb-btn.main{background:#e9b44c;color:#2a140c;border-color:transparent}
.cb-btn:disabled{opacity:.6}
.cb-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--d-line)}
.cb-add{margin:8px 4px 0}
.cb-eye{display:inline-flex;align-items:center;gap:7px;justify-self:start;margin:0;padding:2px 0;border:0;background:none;color:inherit;font:600 13px Figtree,sans-serif;cursor:pointer;opacity:.85}
.cb-eye[hidden]{display:none}
.login-experience .login-message{color:var(--g-accent)}
.cb-eye svg{width:18px;height:18px}
#codeBox[hidden]{display:none}
#cbDlg label{display:block;margin-top:8px;font-size:13px;font-weight:600}
#cbDlg [hidden]{display:none}
.cb-head{display:flex;justify-content:space-between;align-items:center;gap:10px}
#cbFind{display:flex;gap:8px;align-items:center;margin-bottom:12px}
#cbFind input{flex:1;min-width:0;margin:0}
#cbFind button{margin:0}
.cb-order{margin-bottom:10px;padding:12px 14px;border:1px solid var(--d-line);border-radius:18px;background:var(--d-tile)}
.cb-order summary{display:flex;justify-content:space-between;align-items:center;gap:10px;cursor:pointer}
.cb-chip{padding:3px 10px;border-radius:999px;border:1px solid var(--d-accent);color:var(--d-accent);font-size:12px;font-weight:700;text-align:center}
.cb-progress{height:8px;margin:10px 0 16px;border-radius:8px;background:var(--d-line);overflow:hidden}
.cb-progress i{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,#a95bc0,#e9b44c);transition:width .6s}
.cb-steps{list-style:none;margin:0;padding:0}
.cb-steps li{position:relative;padding:0 0 14px 28px;color:var(--d-muted)}
.cb-steps li:before{content:"";position:absolute;left:0;top:4px;width:15px;height:15px;border-radius:50%;border:2px solid var(--d-line)}
.cb-steps li:not(:last-child):after{content:"";position:absolute;left:7px;top:21px;bottom:1px;width:1px;background:var(--d-line)}
.cb-steps li.done{color:var(--d-text);font-weight:700}
.cb-steps li.done:before{background:#e9b44c;border-color:#e9b44c}
.cb-steps li.now:before{box-shadow:0 0 0 5px rgba(233,180,76,.3);animation:cbPulse 1.6s infinite alternate}
.cb-steps small{display:block;font-weight:400;color:var(--d-muted)}
@keyframes cbPulse{to{box-shadow:0 0 0 9px rgba(233,180,76,.06)}}
@media(prefers-reduced-motion:reduce){.cb-steps li.now:before{animation:none}}
.cb-order summary,.cb-head{flex-wrap:wrap}
.cb-order b{white-space:nowrap}
.cb-flav{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0 4px}
.cb-pick{display:grid;justify-items:center;gap:6px;padding:18px 8px;border-radius:20px;border:1px solid var(--d-line);background:var(--d-tile);color:inherit;font:600 14px Figtree,sans-serif;cursor:pointer;transition:transform .2s,border-color .2s}
.cb-pick:hover:not(:disabled),.cb-pick:focus-visible{transform:translateY(-3px);border-color:#e9b44c}
.cb-pick:disabled{opacity:.45;cursor:default}
.cb-pick i{width:56px;height:56px;border-radius:16px;box-shadow:inset 0 2px 3px rgba(255,255,255,.35),inset 0 -5px 8px rgba(0,0,0,.25),0 8px 18px rgba(0,0,0,.25)}
.cb-pick.dark i{background:linear-gradient(140deg,#6b3a24,#2a120a)}
.cb-pick.white i{background:linear-gradient(140deg,#fffaf0,#ead7ac)}
#cbFab{position:fixed;right:18px;bottom:18px;z-index:40;margin:0}
#cbFab[hidden]{display:none}
</style>`);
document.body.insertAdjacentHTML('beforeend','<dialog id="cbDlg"></dialog><button type="button" class="cb-btn main" id="cbFab" hidden></button>');
const dlg=$('#cbDlg');
dlg.addEventListener('close',()=>clearInterval(poll));
let poll;
const XICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10"/><path d="M17 7L7 17"/></svg>';
const show=h=>{clearInterval(poll);dlg.innerHTML='<div class="cb-top"><button type="button" class="cb-x" id="cbClose" aria-label="Close">'+XICON+'</button></div><div class="cb-body">'+h+'<p id="cbMsg" role="status"></p></div>';$('#cbClose').onclick=()=>dlg.close();if(!dlg.open)dlg.showModal()};
const say=t=>{const m=$('#cbMsg');if(m)m.textContent=t};
const closeDrawer=()=>$('#accountClose').click();

/* ---------- show password, and the code box for sign-up / reset ---------- */
const EYE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYEOFF='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 3l18 18M10.600 5.100A11 11 0 0 1 12 5c6.500 0 10 7 10 7a17 17 0 0 1-3 3.900M6.500 6.600C3.600 8.400 2 12 2 12s3.500 7 10 7a11 11 0 0 0 4-.700"/></svg>';
function eyeFor(input){
  const b=document.createElement('button');b.type='button';b.className='cb-eye';
  const paint=()=>{const on=input.type==='text';b.innerHTML=(on?EYEOFF:EYE)+`<span>${on?'Hide password':'Show password'}</span>`;b.setAttribute('aria-pressed',String(on))};
  b.onclick=()=>{input.type=input.type==='text'?'password':'text';paint()};
  b.reset=()=>{input.type='password';paint()};paint();return b;
}
const passInput=$('#loginPassword'),passLabel=passInput.closest('label'),eye=eyeFor(passInput);
passLabel.after(eye);
eye.insertAdjacentHTML('afterend','<label id="codeBox" hidden>6-digit code from your email<input id="loginCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="Enter the code"></label><button type="button" class="cb-eye" id="resend" hidden>Send the code again</button>');

const res=await fetch('/api/config');
const cfg=res.ok?await res.json():{};
if(!cfg.url||!cfg.anon)throw new Error('SUPABASE_URL or SUPABASE_ANON_KEY is missing in Vercel.');
const signInProblem=redirectError();  // read before Supabase tidies the address
const db=createClient(cfg.url,cfg.anon);

/* ---------- account state ---------- */
let user=null,isAdmin=false,products=[];
const guestAvatar=$('#accountAvatar').innerHTML;
async function paint(session){
  user=session?.user||null;isAdmin=false;
  if(user){const {data}=await db.from('profiles').select('is_admin').eq('id',user.id).single();isAdmin=!!data?.is_admin}
  const name=user?(user.user_metadata?.full_name||user.email.split('@')[0]):'Welcome, guest';
  $('#accountDrawer').classList.toggle('is-guest',!user);
  $('#accountName').textContent=name;
  $('#accountEmail').textContent=user?user.email:'Sign in to manage your account and orders.';
  if(user)$('#accountAvatar').textContent=name.charAt(0).toUpperCase();else $('#accountAvatar').innerHTML=guestAvatar;
  $('#accountBadge').hidden=$('#accountAdmin').hidden=!isAdmin;
}
db.auth.onAuthStateChange((event,session)=>{
  // Supabase asks us not to await other calls inside this callback
  setTimeout(async()=>{
    await paint(session);
    if(session&&$('#loginModal').open)$('#loginModal').close();
  },0);
});

/* ---------- login ---------- */
const note=t=>$('#loginMessage').textContent=t;
async function post(path,body,token){
  try{
    const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
    const j=await r.json().catch(()=>({}));
    return r.ok?j:{error:j.error||'Something went wrong. Please try again.'};
  }catch{return{error:'No connection. Please try again.'}}
}
let pending=null;  // 'signup' while we wait for the emailed code
function waiting(type){
  pending=type;
  $('#codeBox').hidden=$('#resend').hidden=!type;
  $('#loginEmail').readOnly=!!type;
  if(type){$('#loginSubmit').textContent='VERIFY AND CREATE ACCOUNT';$('#loginCode').focus()}
  else{$('#loginCode').value='';$('#loginSubmit').textContent=$('#loginForm').dataset.mode==='signup'?'CREATE ACCOUNT':'SIGN IN'}
}
async function sendCode(type){
  const email=$('#loginEmail').value.trim();
  if(!email||!$('#loginEmail').checkValidity())return note('Enter your email address first.');
  note('Sending the code…');
  const r=await post('/api/auth-code',{step:'send',type,email});
  if(r.error)return note(r.error);
  waiting(type);
  note('We sent a code to your email. Enter it to finish. Check spam too.');
}
function forgot(start){
  show(`<h3>Forgot password</h3><form id="fpForm" novalidate>
  <p id="fpInfo">Enter your registered email. We will send a verification code to it.</p>
  <label id="fpIdBox">Registered email<input id="fpId" type="email" autocomplete="email" value="${esc(start)}"></label>
  <div id="fpStep" hidden><label>6-digit verification code<input id="fpCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label>
  <label>New password<input id="fpPass" type="password" autocomplete="new-password"></label></div>
  <button class="cb-btn main" id="fpGo">Send code</button><button type="button" class="cb-btn" id="fpAgain" hidden>Send the code again</button></form>`);
  $('#fpPass').closest('label').after(eyeFor($('#fpPass')));
  let id='',sent=false;
  const send=async()=>{
    say('Sending the code…');
    const r=await post('/api/auth-code',{step:'send',type:'reset',email:id});
    if(!$('#fpForm'))return;
    if(r.error)return say(r.error);
    sent=true;say('');
    $('#fpInfo').textContent=`If ${id} is registered, a code has been sent to that email. Check spam too.`;
    $('#fpIdBox').hidden=true;$('#fpStep').hidden=$('#fpAgain').hidden=false;
    $('#fpGo').textContent='Save new password';$('#fpCode').focus();
  };
  $('#fpAgain').onclick=send;
  $('#fpForm').onsubmit=async e=>{
    e.preventDefault();
    const go=$('#fpGo');go.disabled=true;
    try{
      if(!sent){
        id=$('#fpId').value.trim();
        if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(id))return say('Enter your registered email address.');
        return await send();
      }
      const password=$('#fpPass').value;
      if(password.length<6)return say('Use a password of at least 6 characters.');
      say('Saving…');
      const r=await post('/api/auth-code',{step:'verify',type:'reset',email:id,password,code:$('#fpCode').value.trim()});
      if(!$('#fpForm'))return;
      if(r.error)return say(r.error);
      const problem=await signIn(id,password);
      show(`<h3>Password changed</h3><p>${problem?'Sign in with your new password.':'You are now signed in.'}</p>`);
    }finally{go.disabled=false}
  };
}
async function signIn(email,password){
  const r=await post('/api/login',{email,password});
  if(r.error)return r.error;
  const {error}=await db.auth.setSession(r);
  return error?.message;
}
window.cbReady=true;
$('#loginForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const email=$('#loginEmail').value.trim(),password=passInput.value,btn=$('#loginSubmit');
  btn.disabled=true;
  try{
    if(pending){
      const r=await post('/api/auth-code',{step:'verify',type:pending,email,password,code:$('#loginCode').value.trim()});
      if(r.error)return note(r.error);
    }else if(e.target.dataset.mode==='signup')return await sendCode('signup');
    const problem=await signIn(email,password);
    if(problem)return note(problem);
    waiting(null);passInput.value='';$('#loginModal').close();
  }finally{btn.disabled=false}
});
$('#resend').onclick=()=>sendCode(pending);
$('#googleLogin').addEventListener('click',async()=>{
  if(inApp)return note(inAppHelp);
  const {error}=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin}});
  if(error)note(error.message);
});
googleButton(db,cfg.google,$('#googleLogin'),note);
if(signInProblem){history.replaceState(null,'',location.pathname);$('#accountSignIn').click();note('Google sign-in did not finish: '+signInProblem)}
$('#loginSwitchText').addEventListener('click',e=>{
  if(e.target.id==='loginForgot'){const typed=$('#loginEmail').value.trim();$('#loginModal').close();forgot(typed)}
  else if(e.target.tagName==='BUTTON'&&pending)waiting(null);  // switched between sign in and sign up
});
$('#loginSwitchText').addEventListener('click',()=>eye.reset());
$('#loginModal').addEventListener('close',()=>{waiting(null);eye.reset();note('')});

/* ---------- account details, changed only with an emailed code ---------- */
const token=async()=>(await db.auth.getSession()).data.session?.access_token;
const readProfile=async()=>(await db.from('profiles').select('*').eq('id',user.id).single()).data||{};
async function profileView(){
  const p=await readProfile();
  const row=(k,v)=>`<p><b>${k}</b><br>${esc(v)||'Not added yet'}</p>`;
  show('<h3>Profile details</h3>'+row('Name',p.full_name||$('#accountName').textContent)+row('Email',user.email)+row('Mobile',p.phone)+'<button type="button" class="cb-btn main" id="cbEdit">Edit details</button>');
  $('#cbEdit').onclick=()=>editAccount(false);
}
async function editAccount(passwordOnly){
  const p=await readProfile();
  const hide=passwordOnly?' hidden':'';
  show(`<h3>${passwordOnly?'Change password':'Edit details'}</h3><div id="cbFields">
  <label${hide}>Name<input id="eName" maxlength="80" value="${esc(p.full_name||$('#accountName').textContent)}"></label>
  <label${hide}>Email<input id="eEmail" type="email" value="${esc(user.email)}"></label>
  <label${hide}>Mobile<input id="ePhone" inputmode="numeric" maxlength="10" value="${esc(p.phone)}"></label>
  <label hidden>Address<textarea id="eAddr" maxlength="300">${esc(p.address)}</textarea></label>
  <label>${passwordOnly?'New password':'New password (leave empty to keep the old one)'}<input id="ePass" type="password" autocomplete="new-password"></label></div>
  <div id="cbCodes" hidden><label>Code sent to ${esc(user.email)}<input id="eCode" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></label><label id="eNewBox" hidden>Code sent to your new email<input id="eNewCode" inputmode="numeric" maxlength="6"></label></div>
  <button type="button" class="cb-btn main" id="eGo">Send verification code</button>`);
  $('#ePass').closest('label').after(eyeFor($('#ePass')));
  let sent=false;
  $('#eGo').onclick=async()=>{
    const data={full_name:$('#eName').value,email:$('#eEmail').value.trim().toLowerCase(),phone:$('#ePhone').value.trim(),address:$('#eAddr').value,password:$('#ePass').value};
    if(passwordOnly&&data.password.length<6)return say('Use a password of at least 6 characters.');
    $('#eGo').disabled=true;say(sent?'Saving…':'Sending the code…');
    const r=await post('/api/account',{...data,step:sent?'save':'send',code:$('#eCode').value.trim(),newCode:$('#eNewCode').value.trim()},await token());
    if(!$('#eGo'))return;
    $('#eGo').disabled=false;
    if(r.error)return say(r.error);
    if(!sent){
      sent=true;$('#cbCodes').hidden=false;$('#eNewBox').hidden=!r.newEmail;
      $$('#cbFields input,#cbFields textarea').forEach(i=>i.readOnly=true);
      $('#eGo').textContent='Confirm changes';return say('Code sent. It works for 10 minutes. To change something else, close and start again.');
    }
    // a new email or password needs a fresh sign-in
    if(data.password||data.email!==user.email.toLowerCase()){
      if(data.password)await db.auth.signInWithPassword({email:data.email,password:data.password});
      else await db.auth.refreshSession();
    }
    const {data:s}=await db.auth.getSession();await paint(s.session);
    show('<h3>Saved</h3><p>Your account has been updated.</p>'+(s.session?'':'<p>Please sign in again.</p>'));
  };
}

/* ---------- saved delivery addresses ---------- */
async function myAddresses(){
  show('<h3>My address</h3><div id="cbAddr"><p>Loading…</p></div>');
  const {data,error}=await db.from('addresses').select('*').eq('user_id',user.id).order('id',{ascending:false});  // the admin can read all, so ask for your own
  const box=$('#cbAddr');if(!box)return;
  if(error)return box.innerHTML='<p>Your addresses could not be loaded. Please try again later.</p>';
  box.innerHTML=(data.map(a=>`<div class="cb-order"><p><b>${esc(a.name)}</b>${a.phone?' · '+esc(a.phone):''}<br>${esc(a.address)}${a.pincode?'<br>PIN '+esc(a.pincode):''}</p><button type="button" class="cb-btn" data-edit="${a.id}">Edit</button><button type="button" class="cb-btn" data-drop="${a.id}">Delete</button></div>`).join('')||'<p>No saved address yet.</p>')
    +(data.length<10?'<button type="button" class="cb-btn main" id="cbNewAddr">Add new address</button>':'');
  box.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>addressForm(data.find(a=>a.id==b.dataset.edit)));
  box.querySelectorAll('[data-drop]').forEach(b=>b.onclick=async()=>{
    // press twice, so an address is not removed by mistake
    if(!b.dataset.sure){b.dataset.sure=1;return b.textContent='Press again to delete'}
    b.disabled=true;
    const {error}=await db.from('addresses').delete().eq('id',b.dataset.drop);
    if(error){b.disabled=false;return say('Could not delete. Please try again.')}
    myAddresses();
  });
  if($('#cbNewAddr'))$('#cbNewAddr').onclick=()=>addressForm();
}
function addressForm(a){
  show(`<h3>${a?'Edit address':'Add new address'}</h3><form id="adForm" novalidate>
  <label>Full name<input id="adName" autocomplete="name" maxlength="80" value="${esc(a?.name)}"></label>
  <label>Mobile number<input id="adPhone" inputmode="numeric" autocomplete="tel-national" maxlength="10" value="${esc(a?.phone)}"></label>
  <label>Full address<textarea id="adText" rows="3" autocomplete="street-address" maxlength="300" placeholder="House number, street, area, city, landmark">${esc(a?.address)}</textarea></label>
  <label>PIN code<input id="adPin" inputmode="numeric" autocomplete="postal-code" maxlength="6" value="${esc(a?.pincode)}"></label>
  <button class="cb-btn main">Save address</button><button type="button" class="cb-btn" id="adBack">Back</button></form>`);
  $('#adBack').onclick=myAddresses;
  $('#adForm').onsubmit=async e=>{
    e.preventDefault();
    const v={name:$('#adName').value.trim(),phone:$('#adPhone').value.trim(),address:$('#adText').value.trim(),pincode:$('#adPin').value.trim()};
    if(!v.name)return say('Enter the full name.');
    if(!/^[6-9]\d{9}$/.test(v.phone))return say('Enter a 10-digit mobile number.');
    if(v.address.length<10)return say('Enter the full address.');
    if(!/^[1-9]\d{5}$/.test(v.pincode))return say('Enter the 6-digit PIN code.');
    say('Saving…');
    const {error}=a?await db.from('addresses').update(v).eq('id',a.id):await db.from('addresses').insert(v);
    if(error)return say('Could not save. Please try again.');
    myAddresses();
  };
}

/* ---------- order tracking ---------- */
const ref=o=>esc(o.order_no||o.id);
const STEPS=['Order Received','Order Confirmed','Preparing Your Chocolates','Packed','Shipped','Out for Delivery','Delivered'];
const when=d=>new Date(d).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'});
function track(o){
  const now=STEPS.indexOf(o.status);
  return `<details class="cb-order" data-id="${o.id}"><summary><span><b>Order ${ref(o)}</b><br><small>${when(o.created_at)} · ₹${o.total}</small></span><span class="cb-chip">${esc(o.status)}</span></summary>
  <p>${o.order_items.map(i=>esc(i.name)+' × '+i.qty).join(', ')}</p>
  <div class="cb-progress" role="progressbar" aria-valuemin="0" aria-valuemax="7" aria-valuenow="${now+1}" aria-label="Order progress"><i style="width:${(now+1)/STEPS.length*100}%"></i></div>
  <ol class="cb-steps">${STEPS.map((s,i)=>{const h=o.order_status_history.filter(h=>h.status===s).sort((a,b)=>b.id-a.id)[0];return `<li class="${i<now?'done':i===now?'done now':''}">${s}${h&&i<=now?`<small>${when(h.created_at)}${h.message?'<br>'+esc(h.message):''}</small>`:''}</li>`}).join('')}</ol></details>`;
}
const fetchOrders=()=>db.from('orders').select('*,order_items(*),order_status_history(*)').eq('user_id',user.id).not('payment_id','is',null).order('id',{ascending:false});
function live(read,render){
  // redraw when the shop changes a status while this window is open
  let last='';
  const draw=async()=>{
    const r=await read(),box=$('#cbList');
    if(!box||r.error||JSON.stringify(r.data)===last)return r;
    last=JSON.stringify(r.data);
    const open=$$('.cb-order[open]').map(d=>d.dataset.id);
    box.innerHTML=render(r.data||[]);
    open.forEach(id=>{const d=box.querySelector(`[data-id="${id}"]`);if(d)d.open=true});
    return r;
  };
  poll=setInterval(draw,10000);return draw();
}
async function orders(){
  show('<h3>My orders</h3><div id="cbList"><p>Loading…</p></div>');
  const card=o=>`<div class="cb-order"><div class="cb-head"><span><b>Order ID: ${ref(o)}</b><br><small>${when(o.created_at)}</small></span><span class="cb-chip">${esc(o.status)}</span></div>
  ${o.order_items.map(i=>`<div class="cb-row"><span>${esc(i.name)} × ${i.qty}</span><span>₹${i.price*i.qty}</span></div>`).join('')}
  <p><b>Total ₹${o.total}</b><br><small>${esc(o.name)}, ${esc(o.phone)}<br>${esc(o.address)}</small></p><button type="button" class="cb-btn main" data-track="${ref(o)}">Track order</button></div>`;
  const r=await live(fetchOrders,d=>d.map(card).join('')||'<p>No orders yet.</p>');
  if(r.error&&$('#cbList'))$('#cbList').innerHTML='<p>Your orders could not be loaded. Please try again.</p>';
}
function trackView(id){
  show('<h3>Track order</h3><form id="cbFind"><input id="cbId" autocapitalize="characters" placeholder="CB261225-7K3F9Q" aria-label="Order ID"><button class="cb-btn main">Search</button></form><div id="cbList"></div>');
  const find=async raw=>{
    clearInterval(poll);
    let n=String(raw).toUpperCase().replace(/[^A-Z0-9]/g,'');
    if(!/^CB\d{6}[A-Z0-9]{6}$/.test(n))return say('Enter the full Order ID, for example CB261225-7K3F9Q.');
    n=n.slice(0,8)+'-'+n.slice(8);
    say('');$('#cbList').innerHTML='<p>Searching…</p>';
    const r=await live(()=>db.from('orders').select('*,order_items(*),order_status_history(*)').eq('user_id',user.id).eq('order_no',n).not('payment_id','is',null),
      d=>d.map(track).join('')||'<p>No order with this ID was found in your account.</p>');
    const card=$('#cbList .cb-order');if(card)card.open=true;
    if(r.error&&$('#cbList'))$('#cbList').innerHTML='<p>The order could not be loaded. Please try again.</p>';
  };
  $('#cbFind').onsubmit=e=>{e.preventDefault();find($('#cbId').value)};
  if(id){$('#cbId').value=id;find(id)}
}
dlg.addEventListener('click',e=>{const b=e.target.closest('[data-track]');if(b)trackView(b.dataset.track)});
const actions={
  'Profile details':profileView,
  'My address':myAddresses,
  'My orders':orders,
  'Track order':()=>trackView(),
  'My cart':()=>openCart(),
  'Change password':()=>editAccount(true)
};
$$('[data-account-action]').forEach(b=>b.addEventListener('click',()=>{closeDrawer();actions[b.dataset.accountAction]()}));
$('#accountLogout').addEventListener('click',async()=>{closeDrawer();await db.auth.signOut();sessionStorage.removeItem('next')});
$('#accountAdmin').addEventListener('click',()=>{location.href='/admin.html'});

/* ---------- cart and checkout ---------- */
let cart=[];
try{cart=JSON.parse(localStorage.getItem('cb')||'[]')}catch{}
function save(){
  if(products.length)cart=cart.filter(c=>c.qty>0&&products.some(p=>p.id===c.id));
  localStorage.setItem('cb',JSON.stringify(cart));
  const n=cart.reduce((t,c)=>t+c.qty,0),fab=$('#cbFab');
  fab.textContent=`Cart (${n})`;fab.hidden=!n;
}
const add=(id,f,n)=>{const c=cart.find(c=>c.id===id&&c.f===f);c?c.qty+=n:cart.push({id,f,qty:n});save()};
function openCart(){
  let sum=0;
  const rows=cart.map(c=>{const p=products.find(p=>p.id===c.id);if(!p)return '';sum+=p.price*c.qty;return `<div class="cb-row"><span>${esc(base(p.name))}<br><small>${c.f?c.f+' Chocolate':'Choose chocolate at checkout'}</small><br>₹${p.price*c.qty}</span><span><button type="button" class="cb-btn" data-i="${p.id}" data-f="${c.f||''}" data-n="-1" aria-label="Less">−</button> ${c.qty} <button type="button" class="cb-btn" data-i="${p.id}" data-f="${c.f||''}" data-n="1" aria-label="More">+</button></span></div>`}).join('');
  show('<h3>Your cart</h3>'+(rows||'<p>Your cart is empty. Add a chocolate to begin.</p>')+(sum?`<p><b>Subtotal ₹${sum}</b></p><p><small>Delivery charge is shown at checkout, after you enter your PIN code.</small></p><button type="button" class="cb-btn main" id="cbGo">Checkout</button>`:''));
  dlg.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{
    if(+b.dataset.n>0)return chooseFlavour(base(products.find(p=>p.id===+b.dataset.i).name),true);
    add(+b.dataset.i,b.dataset.f||undefined,-1);openCart();
  });
  if($('#cbGo'))$('#cbGo').onclick=()=>goCheckout();
}
const goCheckout=query=>{location.href='/checkout.html'+(query||'')};
$('#cbFab').onclick=openCart;

const FLAVOURS=['Dark','White'];
const base=n=>n.replace(/\s*\((Dark|White)\)$/,'');
// some chocolates are stored as separate "(Dark)" and "(White)" products, others as one
const variant=(name,f)=>products.find(p=>p.name===`${name} (${f})`)||products.find(p=>p.name===name)||products.find(p=>!/\((Dark|White)\)$/.test(p.name)&&name.startsWith(p.name));
const findProduct=name=>variant(name,'Dark')||variant(name,'White');
function chooseFlavour(name,adding){
  show(`<h3>Choose your chocolate</h3><p>${esc(name)}</p><div class="cb-flav">${FLAVOURS.map(f=>{const p=variant(name,f),out=!p||p.stock<1;
    return `<button type="button" class="cb-pick ${f.toLowerCase()}" data-f="${f}" ${out?'disabled':''}><i></i><b>${f} Chocolate</b><small>${out?'Sold out':'₹'+p.price}</small></button>`}).join('')}</div>`);
  dlg.querySelectorAll('.cb-pick').forEach(b=>b.onclick=()=>{
    const f=b.dataset.f,p=variant(name,f);
    add(p.id,f,1);
    if(adding)openCart();else goCheckout();
  });
}
let ready;const loaded=new Promise(r=>ready=r);
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-order],[data-add]');if(!b)return;
  e.preventDefault();await loaded;
  const name=b.dataset.order??b.dataset.add;
  if(!name)return goCheckout();
  const found=FLAVOURS.map(f=>variant(name,f)).filter(Boolean);
  if(!found.some(p=>p.stock>0))return show(`<h3>${esc(name)}</h3><p>${found.length?'This item is sold out right now.':'This item cannot be ordered online yet.'}</p><p><a class="cb-btn main" target="_blank" rel="noopener" href="https://wa.me/918446304470?text=${encodeURIComponent('Hello Choco Buzz! I would like to order: '+name)}">Ask on WhatsApp</a></p>`);
  chooseFlavour(name,'add' in b.dataset);
});
const {data:list,error}=await db.from('products').select('*').eq('active',true);
if(error)console.error('Products could not be loaded:',error.message);
products=list||[];
ready();
$$('[data-price]').forEach(el=>{const p=findProduct(el.dataset.price);if(p)el.textContent='₹'+p.price});
save();
// came from the checkout page to sign in, then go back there
const params=new URLSearchParams(location.search);
const nextPage=()=>{try{const n=JSON.parse(sessionStorage.getItem('next'));return n&&Date.now()-n.at<600000&&n.url.startsWith('/checkout.html')?n.url:null}catch{return null}};
const resume=session=>{const url=nextPage();if(session&&url){sessionStorage.removeItem('next');location.href=url}};
db.auth.onAuthStateChange((event,session)=>setTimeout(()=>resume(session),0));
$('#loginClose').addEventListener('click',()=>sessionStorage.removeItem('next'));
if(params.has('signin')){
  const {data:{session}}=await db.auth.getSession();
  history.replaceState(null,'',location.pathname);
  if(session)resume(session);else $('#accountSignIn').click();
}
const wanted=new URLSearchParams(location.search).get('track');
if(wanted){
  const {data:{session}}=await db.auth.getSession();
  history.replaceState(null,'',location.pathname);
  if(session){user=session.user;trackView(wanted)}else $('#accountSignIn').click();
}
