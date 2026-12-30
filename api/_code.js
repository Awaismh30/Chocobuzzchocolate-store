import crypto from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {send} from './_mail.js';

export const admin=()=>createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
export const validEmail=v=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
const hash=(key,code)=>crypto.createHmac('sha256',process.env.SUPABASE_SERVICE_ROLE_KEY).update(key+'|'+code).digest('hex');

// Emails a 6-digit code. text(code) builds the message. Returns an error message or null.
export async function issue(db,key,to,subject,text,deliver=send){
  const now=Date.now(), hourAgo=new Date(now-3600000).toISOString();
  const {data:old,error:readError}=await db.from('email_codes').select('*').eq('key',key).maybeSingle();
  if(readError)return 'Codes are not set up yet. Run migration-codes.sql in Supabase.';
  if(old&&now-new Date(old.sent_at)<60000)return 'A code was just sent. Please wait a minute before asking again.';
  const fresh=!old||old.window_start<hourAgo||new Date(old.window_start)<new Date(hourAgo);
  if(!fresh&&old.sends>=5)return 'Too many codes requested. Please try again in an hour.';
  const {count}=await db.from('email_codes').select('key',{count:'exact',head:true}).gt('sent_at',hourAgo);
  if(count>=100)return 'The email service is busy. Please try again later.';
  const code=String(crypto.randomInt(100000,1000000));
  const {error}=await db.from('email_codes').upsert({key,code_hash:hash(key,code),attempts:0,
    expires_at:new Date(now+600000).toISOString(),sent_at:new Date(now).toISOString(),
    window_start:fresh?new Date(now).toISOString():old.window_start,sends:fresh?1:old.sends+1});
  if(error)return 'The code could not be created. Please try again.';
  try{await deliver(to,subject,text(code))}
  catch(e){console.error(e);return 'The code could not be sent. Please try again later.'}
  return null;
}
export async function check(db,key,code){
  if(!/^\d{6}$/.test(String(code||'')))return false;
  const {data}=await db.rpc('check_code',{k:key,h:hash(key,String(code))});
  return data===true;
}
export const burn=(db,key)=>db.from('email_codes').delete().eq('key',key);
