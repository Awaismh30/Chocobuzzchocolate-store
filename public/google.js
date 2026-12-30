// Google's own sign-in button. Sign-in happens on this website, so Google no longer shows the supabase.co address.
// Apps like WhatsApp and Instagram open links in their own mini browser, where Google refuses to sign in
export const inApp=/(FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\))/i.test(navigator.userAgent);
export const inAppHelp='Google sign-in does not work inside this app. Open this page in Chrome or Safari, or sign in with your email.';
export async function googleButton(db,clientId,button,failed){
  if(!clientId||inApp)return;
  try{
    await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=ok;s.onerror=no;document.head.append(s)});
    const nonce=crypto.randomUUID();
    const hashed=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(nonce)))].map(b=>b.toString(16).padStart(2,'0')).join('');
    google.accounts.id.initialize({client_id:clientId,nonce:hashed,callback:async r=>{
      const {error}=await db.auth.signInWithIdToken({provider:'google',token:r.credential,nonce});
      if(error)failed(error.message);
    }});
    const box=document.createElement('div');box.style.cssText='display:flex;justify-content:center;min-height:44px;color-scheme:light';
    button.after(box);
    google.accounts.id.renderButton(box,{theme:'outline',size:'large',shape:'pill',text:'continue_with',width:Math.min(320,innerWidth-80)});
    button.hidden=true;button.style.display='none';
    // if Google's own button is blank or refuses (for example the site address is not yet allowed), this still works
    const other=document.createElement('button');other.type='button';other.textContent='Google button not working? Try this way';
    other.style.cssText='display:block;margin:8px auto 0;border:0;background:none;padding:4px;color:inherit;opacity:.75;font:12px inherit;text-decoration:underline;cursor:pointer';
    other.onclick=async()=>{const {error}=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+(location.pathname==='/admin.html'?'/admin.html':'')}});if(error)failed(error.message)};
    box.after(other);
  }catch(e){console.error('Google button:',e)}  // the normal button stays
}
// Google or Supabase puts the reason in the address when a redirect sign-in fails
export const redirectError=()=>{
  const q=new URLSearchParams(location.search), h=new URLSearchParams(location.hash.slice(1));
  return h.get('error_description')||q.get('error_description')||'';
};
