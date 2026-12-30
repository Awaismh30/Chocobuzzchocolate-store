// Email and password sign-in. After 3 wrong passwords the email is locked for 1 hour.
// The count lives in email_codes (from migration-codes.sql), under keys starting "login:".
import {createClient} from '@supabase/supabase-js';
import {admin,validEmail} from './_code.js';
const LIMIT=3, HOUR=3600000;
const locked=until=>`Too many wrong passwords. Try again after ${Math.max(1,Math.ceil((until-Date.now())/60000))} minutes, or use "Forgot password".`;

export default async function handler(req,res){
  const fail=(m,c=400)=>res.status(c).json({error:m});
  if(req.method!=='POST')return fail('POST only',405);
  const email=String(req.body?.email||'').trim().toLowerCase(), password=String(req.body?.password||'');
  if(!validEmail(email)||!password||password.length>72)return fail('Enter your email and password.');
  const db=admin(), key='login:'+email;

  // count this try BEFORE checking the password, so guesses sent at the same moment cannot slip through
  let tries=0;
  for(let i=0;i<5&&!tries;i++){
    const {data:row,error}=await db.from('email_codes').select('attempts,expires_at').eq('key',key).maybeSingle();
    if(error)return fail('Sign-in is not set up yet. Run migration-codes.sql in Supabase.',500);
    const until=row?new Date(row.expires_at).getTime():0, fresh=until>Date.now();
    if(fresh&&row.attempts>=LIMIT)return fail(locked(until),429);
    const next=fresh?row.attempts+1:1, values={attempts:next,expires_at:new Date(Date.now()+HOUR).toISOString()};
    if(!row){
      const {error}=await db.from('email_codes').insert({key,code_hash:'-',sent_at:'2000-01-01T00:00:00Z',...values});
      if(!error)tries=next;
    }else{
      const {data}=await db.from('email_codes').update(values).eq('key',key).eq('attempts',row.attempts).select();
      if(data?.length)tries=next;
    }
  }
  if(!tries)return fail('Please try again in a moment.',429);

  const auth=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await auth.auth.signInWithPassword({email,password});
  if(!error){
    await db.from('email_codes').delete().eq('key',key);
    return res.json({access_token:data.session.access_token,refresh_token:data.session.refresh_token});
  }
  if(!/invalid login credentials/i.test(error.message)){
    // not a wrong password (for example an unverified email), so it does not count
    await db.from('email_codes').update({attempts:tries-1}).eq('key',key);
    return fail(/not confirmed/i.test(error.message)?'This email is not verified yet. Choose "Create an account" with the same email to get a code.':error.message);
  }
  const left=LIMIT-tries;
  return left>0?fail(`Wrong email or password. ${left} ${left>1?'tries':'try'} left.`,401):fail(locked(Date.now()+HOUR),429);
}
