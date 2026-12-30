import nodemailer from 'nodemailer';
// Uses your own SMTP service when SMTP_HOST is set in Vercel, otherwise Gmail.
const env=process.env, own=!!env.SMTP_HOST, port=Number(env.SMTP_PORT)||587;
const from=own?env.SMTP_FROM||env.SMTP_USER:env.GMAIL_USER;
const t=nodemailer.createTransport({connectionTimeout:8000,greetingTimeout:8000,socketTimeout:12000,...(own
  ?{host:env.SMTP_HOST,port,secure:port===465,auth:{user:env.SMTP_USER,pass:env.SMTP_PASS}}
  :{service:'gmail',auth:{user:from,pass:env.GMAIL_APP_PASSWORD}})});
// set SITE_URL in Vercel if the shop moves to another address
const site=(process.env.SITE_URL||'https://chocobuzzchocolate-store.vercel.app').replace(/\/$/,'');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

/* ---------- one glass design for every email ----------
   Gmail ignores CSS animation and SVG, so the moving gold line is a GIF (public/email-shimmer.gif).
   The other animations play in Apple Mail and on iPhone. */
const STYLE=`<style>
@keyframes cbRise{from{transform:translateY(16px)}to{transform:none}}
@keyframes cbGlow{0%,100%{box-shadow:0 8px 24px rgba(231,197,138,.35)}50%{box-shadow:0 8px 34px rgba(255,214,140,.85)}}
@keyframes cbTitle{0%,100%{text-shadow:0 2px 14px rgba(231,197,138,.35)}50%{text-shadow:0 0 26px rgba(255,226,170,.9)}}
.cb-card{animation:cbRise .8s ease both}
.cb-btn{animation:cbGlow 2.4s ease-in-out infinite}
.cb-title{animation:cbTitle 3.2s ease-in-out infinite}
@media(prefers-reduced-motion:reduce){.cb-card,.cb-btn,.cb-title{animation:none!important}}
@media(max-width:480px){.cb-pad{padding-left:14px!important;padding-right:14px!important}.cb-code{font-size:30px!important;letter-spacing:7px!important}}
</style>`;
const glass='background-color:#2e1f18;background-image:linear-gradient(150deg,rgba(255,255,255,.13) 0%,rgba(255,255,255,.05) 45%,rgba(231,197,138,.07) 100%);border:1px solid rgba(255,255,255,.16);border-radius:16px;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 12px 30px rgba(0,0,0,.35)';
const panel=html=>`<div style="background-color:#1b100c;background-image:linear-gradient(160deg,rgba(231,197,138,.10),rgba(20,12,9,.55));border:1px solid rgba(231,197,138,.30);border-radius:14px;padding:16px;margin:0 0 20px;box-shadow:inset 0 1px 0 rgba(255,255,255,.08);">${html}</div>`;
const para=(t,extra='')=>`<p style="margin:0 0 20px;font-size:15px;line-height:1.65;color:#f6ede4;white-space:pre-line;${extra}">${t}</p>`;

// heading and intro are plain text, body is ready-made (already escaped) HTML
function layout({title,heading,intro,body='',button,note}){
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>${esc(title)}</title>${STYLE}</head><body style="margin:0;padding:0;background:#0e0705;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(intro||heading)}</div>
<div class="cb-pad" style="background-color:#1a0e0a;background-image:radial-gradient(circle at 20% 15%,#4a2a1b 0%,#1a0e0a 45%,#0e0705 100%);padding:34px 14px;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#f6ede4;">
<table class="cb-card" role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#241712;background-image:linear-gradient(155deg,rgba(255,255,255,0.11) 0%,rgba(36,23,18,0.88) 45%,rgba(20,12,9,0.96) 100%);border:1px solid rgba(231,197,138,0.45);border-radius:22px;box-shadow:0 24px 60px rgba(0,0,0,0.65),inset 0 1px 0 rgba(255,255,255,0.22);overflow:hidden;">
<tr><td style="background-image:linear-gradient(135deg,rgba(231,197,138,0.16) 0%,rgba(42,24,17,0.85) 50%,rgba(231,197,138,0.12) 100%);padding:30px 24px;text-align:center;border-bottom:1px solid rgba(231,197,138,0.35);">
  <div style="display:inline-block;padding:5px 14px;border-radius:999px;background:rgba(255,255,255,0.08);border:1px solid rgba(231,197,138,0.35);font-size:10px;letter-spacing:2.5px;color:#e7c58a;text-transform:uppercase;margin-bottom:10px;">✦ Handcrafted Luxury Chocolates ✦</div>
  <div class="cb-title" style="font-size:30px;font-weight:700;letter-spacing:2px;color:#fff7ee;text-shadow:0 2px 14px rgba(231,197,138,0.35);">CHOCO BUZZ</div>
  <div style="font-size:13px;color:#e0cfc0;margin-top:6px;">𝑃𝑟𝑒𝑚𝑖𝑢𝑚 𝐻𝑜𝑚𝑒𝑚𝑎𝑑𝑒 𝐶ℎ𝑜𝑐𝑜𝑙𝑎𝑡𝑒𝑠</div>
  <img src="${esc(site)}/email-shimmer.gif" width="260" height="3" alt="" style="display:block;width:260px;max-width:100%;height:3px;margin:16px auto 0;border:0;border-radius:999px;">
</td></tr>
<tr><td class="cb-pad" style="padding:26px 22px;">
  <div style="${glass};padding:24px 20px;">
    <h2 style="margin:0 0 12px;font-size:21px;font-weight:700;color:#e7c58a;">${esc(heading)}</h2>
    ${intro?para(esc(intro)):''}${body}
    ${button?`<div style="text-align:center;margin:22px 0 8px;"><a class="cb-btn" href="${esc(button.url)}" style="display:inline-block;background-color:#e2bb78;background-image:linear-gradient(135deg,#f3d7a4 0%,#d9ae67 100%);color:#1b110d;text-decoration:none;font-weight:700;font-size:15px;padding:14px 32px;border-radius:999px;box-shadow:0 8px 24px rgba(231,197,138,0.35),inset 0 1px 0 rgba(255,255,255,0.6);">${esc(button.label)} →</a></div>`:''}
    ${note?`<p style="margin:16px 0 0;font-size:12px;line-height:1.5;color:#bfa998;text-align:center;">${esc(note)}</p>`:''}
  </div>
</td></tr>
<tr><td class="cb-pad" style="padding:0 22px 24px;">
  <div style="background-color:#2e1b13;background-image:linear-gradient(135deg,rgba(231,197,138,0.22) 0%,rgba(46,27,19,0.95) 55%,rgba(231,197,138,0.18) 100%);border:1px solid rgba(231,197,138,0.45);border-radius:16px;padding:20px 18px;text-align:center;box-shadow:0 10px 28px rgba(0,0,0,0.45),inset 0 1px 0 rgba(255,255,255,0.18);">
    <div style="font-size:10px;letter-spacing:2.2px;color:#e7c58a;text-transform:uppercase;margin-bottom:6px;">🍫 Purely Homemade · Made With Love</div>
    <div style="font-size:18px;font-weight:700;letter-spacing:1px;color:#fff7ee;">Make Your Special Moments Sweeter</div>
  </div>
</td></tr>
<tr><td style="background:rgba(0,0,0,0.35);padding:18px 22px;text-align:center;border-top:1px solid rgba(255,255,255,0.1);font-size:12px;color:#bfa998;">
  <div style="margin-bottom:10px;"><a href="${esc(site)}/" style="color:#e7c58a;text-decoration:none;font-weight:600;">Visit Store</a></div>
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto 12px;"><tr><td style="background:rgba(231,197,138,0.12);border:1px solid rgba(231,197,138,0.35);border-radius:999px;padding:6px 14px;">
    <a href="https://www.instagram.com/chocobuzz_1/" target="_blank" rel="noopener noreferrer" style="text-decoration:none;color:#e7c58a;font-weight:600;font-size:12px;"><img src="https://img.icons8.com/fluency/48/instagram-new.png" alt="Instagram" width="18" height="18" style="display:inline-block;vertical-align:middle;border:0;width:18px;height:18px;margin-right:6px;"><span style="vertical-align:middle;">@chocobuzz_1</span></a>
  </td></tr></table>
  <div>Choco Buzz · Handcrafted in Akola, Maharashtra</div>
</td></tr>
</table></div></body></html>`;
}

/* ---------- what each plain message looks like, chosen by its subject ---------- */
const codeBox=code=>panel(`<div style="text-align:center;"><div style="font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:#bfa998;">Your 6-digit code</div><div class="cb-code" style="font-size:36px;font-weight:700;letter-spacing:10px;color:#f3d7a4;margin:8px 0 4px;">${esc(code)}</div><div style="font-size:12px;color:#bfa998;">Works for 10 minutes. Never share it with anyone.</div></div>`);
const CODES={
  'Confirm your email address':['Welcome to Choco Buzz! Enter this code on the website to verify your email and unlock your account.',"Didn't create a Choco Buzz account? You can safely ignore this message."],
  'Reset your Choco Buzz password':['Enter this code on the website to set a new password.',"Didn't ask to reset your password? Ignore this message and your password stays the same."],
  'Confirm your account change':['Enter this code to confirm the change to your account details.',"If you didn't ask for this, change your password."],
  'Confirm your new email address':['Enter this code to confirm that this is your new email address.',"If you didn't ask for this, you can ignore this message."]
};
function messageHtml(subject,text){
  const code=CODES[subject]&&text.match(/\b\d{6}\b/)?.[0];
  if(code)return layout({title:subject,heading:subject,intro:CODES[subject][0],body:codeBox(code),button:{label:'Open Choco Buzz',url:site+'/'},note:CODES[subject][1]});
  // greeting and sign-off are already part of the design
  const clean=text.replace(/^Hello,?\s*\n+/,'').replace(/\n+Choco Buzz\s*$/,'').replace(/\n+Choco Buzz(?=\n)/,'');
  const stop=clean.match(/\n*(Reply STOP[^\n]*)$/);
  const message=stop?clean.slice(0,stop.index):clean;
  let button={label:'Shop now',url:site+'/#catalog'},heading=subject;
  if(subject==='Welcome to Choco Buzz'){heading='Welcome to Choco Buzz 🍫';button={label:'Explore our chocolates',url:site+'/#catalog'}}
  else if(subject==='You already have a Choco Buzz account')button={label:'Sign in',url:site+'/?signin=1'};
  else if(/ (was|were) changed$/.test(subject)){heading='🔒 '+subject;button={label:'Review my account',url:site+'/?signin=1'}}
  else if(subject.startsWith('New paid order')){heading='🎉 '+subject;button={label:'Open admin panel',url:site+'/admin.html'}}
  return layout({title:subject,heading,body:panel(para(esc(message),'margin:0;')),button,note:stop?.[1]});
}

/* ---------- order emails ---------- */
const STEPS=['Order Received','Order Confirmed','Preparing Your Chocolates','Packed','Shipped','Out for Delivery','Delivered'];
const STATUS={
  'Order Received':['Your order has been received.','Thank you for your order! We will start on your chocolates soon.'],
  'Order Confirmed':['Your order is confirmed.','Good news: your order is confirmed.'],
  'Preparing Your Chocolates':['👩‍🍳 We are making your chocolates.','Your chocolates are being handmade right now.'],
  'Packed':['🎁 Your order is packed.','Your chocolates are packed with care and ready to leave.'],
  'Shipped':['🚚 Your order has been shipped.','Your chocolates are on their way to you.'],
  'Out for Delivery':['🛵 Out for delivery.','Your chocolates will reach you soon. Please keep your phone handy.'],
  'Delivered':['💝 Your order has been delivered.','We hope every bite makes your moment sweeter.']
};
function orderHtml({no,name,items,total,status,note}){
  const [heading,line]=STATUS[status]||[`Your order is now: ${status}.`,''];
  const now=STEPS.indexOf(status);
  const progress=now<0?'':`<table role="presentation" width="100%" cellspacing="3" cellpadding="0" style="margin:0 0 6px;"><tr>${STEPS.map((_,i)=>`<td height="6" style="height:6px;font-size:0;line-height:0;border-radius:99px;background-color:${i<=now?'#e7c58a':'#4a362a'};">&nbsp;</td>`).join('')}</tr></table><div style="font-size:12px;color:#bfa998;text-align:center;margin:0 0 20px;">Step ${now+1} of ${STEPS.length} · ${esc(status)}</div>`;
  const rows=items.map(i=>`<tr><td style="padding:5px 0;">${esc(i.name)} <span style="color:#bfa998;">× ${esc(i.qty)}</span></td><td align="right" style="padding:5px 0;white-space:nowrap;">${i.price?'Rs '+esc(i.price*i.qty):''}</td></tr>`).join('');
  const body=`${para(`Order ID: <strong style="color:#e7c58a;">${esc(no)}</strong>`,'margin:0 0 16px;')}${note?para(esc(note),'color:#e0cfc0;'):''}${progress}${panel(`<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;color:#f6ede4;line-height:1.5;">${rows}<tr><td style="border-top:1px solid rgba(231,197,138,0.25);padding-top:10px;font-weight:700;color:#fff7ee;">Total</td><td align="right" style="border-top:1px solid rgba(231,197,138,0.25);padding-top:10px;font-weight:700;color:#e7c58a;">Rs ${esc(total)}</td></tr></table>`)}`;
  return layout({title:`Order ${no}`,heading,intro:`Hello ${name}. ${line}`,body,
    button:status==='Delivered'?{label:'Order again',url:site+'/#catalog'}:{label:'Track Order',url:`${site}/?track=${encodeURIComponent(no)}`}});
}

// tells the buyer their account changed. A failed alert never undoes the change.
export async function alertChange(to,changed){
  if(!changed.length||!to.length)return;
  const list=changed.length>1?changed.slice(0,-1).join(', ')+' and '+changed.at(-1):changed[0];
  for(const address of new Set(to.filter(Boolean)))
    await send(address,`Your Choco Buzz ${list} ${changed.length>1?'were':'was'} changed`,
      `Hello,\n\nThe ${list} on your Choco Buzz account ${changed.length>1?'were':'was'} just changed.\n\nIf this was you, there is nothing to do. If it was not, reset your password on the website and contact us on WhatsApp.\n\nChoco Buzz`)
      .catch(e=>console.error('Account alert failed:',e));
}
// a plain-language reason for the admin panel and the Vercel logs
export const mailProblem=e=>{
  const need=own?['SMTP_HOST','SMTP_USER','SMTP_PASS']:['GMAIL_USER','GMAIL_APP_PASSWORD'];
  const missing=need.filter(k=>!process.env[k]);
  if(missing.length)return missing.join(', ')+' missing in Vercel.';
  if(e?.code==='EAUTH')return own?'The SMTP server rejected the login. Check SMTP_USER and SMTP_PASS in Vercel.':'Gmail rejected the login. Put a new app password in GMAIL_APP_PASSWORD in Vercel and redeploy.';
  return String(e?.message||'Unknown error').slice(0,160);
};
// one more try if the mail server is briefly unreachable; a wrong password is not retried
export async function send(to,subject,text,html){
  const mail={from:`Choco Buzz <${from}>`,to,subject,text,html:html||messageHtml(subject,text)};
  try{return await t.sendMail(mail)}
  catch(e){
    if(e?.code==='EAUTH'||e?.responseCode>=500)throw e;
    await new Promise(r=>setTimeout(r,1500));
    return t.sendMail(mail);
  }
}
export const welcomeMail=to=>send(to,'Welcome to Choco Buzz',
  'Hello,\n\nYour account is ready. You can now order our handmade chocolates, pick Dark or White, and track every order under My account.\n\nChoco Buzz')
  .catch(e=>console.error('Welcome email failed:',e));
// tells the shop owner that a paid order arrived
export async function ownerMail(db,q){
  const {data:o}=await q(db.from('orders').select('*,order_items(*)')).single();
  const to=env.SHOP_EMAIL||env.GMAIL_USER||from, no=o.order_no||o.id;
  await send(to,`New paid order ${no}: Rs ${o.total}`,`${o.name}, ${o.phone}\n${o.address}\n\n${o.order_items.map(i=>i.name+' x '+i.qty).join('\n')}\n\nTotal: Rs ${o.total}${o.notes?'\nNote: '+o.notes:''}`);
}
export async function orderMail(db,q){
  const {data:o}=await q(db.from('orders').select('*,order_items(*),order_status_history(*)')).single();
  if(o.user_id===null)throw new Error('The buyer account was deleted, so no email was sent.');
  const {data:u}=await db.from('profiles').select('email').eq('id',o.user_id).single();
  const last=o.order_status_history.sort((a,b)=>b.id-a.id)[0];
  const no=o.order_no||o.id;
  const items=o.order_items.map(i=>i.name+' x '+i.qty).join('\n');
  // a new order is announced as "Order Confirmed"; later updates use their status
  const fresh=['Order Received','Order Confirmed'].includes(last.status);
  const html=orderHtml({no,name:o.name,items:o.order_items,total:o.total,status:last.status,note:last.message});
  // if the profile has no email saved, use the sign-in email
  const to=u?.email||(await db.auth.admin.getUserById(o.user_id)).data?.user?.email;
  if(!to)throw new Error('No email address is saved for this buyer.');
  await send(to,`Order ${no}: ${fresh?'Order Confirmed':last.status}.`,`Hello ${o.name},\n\nYour order ${no} is now: ${last.status}.\n${last.message||''}\n\n${items}\nTotal: Rs ${o.total}\n\nTrack it under My account on our website.\nChoco Buzz`,html);
}
