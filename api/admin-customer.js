import {createClient} from '@supabase/supabase-js';
import {alertChange} from './_mail.js';
export default async function handler(req,res){
  const fail=(m,c=400)=>res.status(c).json({error:m});
  if(req.method!=='POST')return fail('POST only',405);
  const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY);
  const {data:{user}}=await db.auth.getUser((req.headers.authorization||'').replace('Bearer ',''));
  const me=user&&(await db.from('profiles').select('is_admin').eq('id',user.id).single()).data;
  if(!me?.is_admin)return fail('Admins only',403);

  const b=req.body||{}, clean=(v,n)=>String(v??'').trim().slice(0,n);
  const full_name=clean(b.full_name,80), phone=clean(b.phone,10), address=clean(b.address,300), email=clean(b.email,120).toLowerCase();
  if(phone&&!/^[6-9]\d{9}$/.test(phone))return fail('Enter a 10-digit mobile number.');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return fail('Enter a valid email address.');

  const {data:target}=await db.from('profiles').select('email,phone,is_admin').eq('id',b.id).single();
  if(!target)return fail('Customer not found.',404);
  if(target.is_admin&&b.id!==user.id)return fail('Another admin account cannot be edited here.',403);

  const old=String(target.email||'').toLowerCase(), oldPhone=target.phone||'';
  if(email!==old){
    const {error}=await db.auth.admin.updateUserById(b.id,{email,email_confirm:true});
    if(error)return fail(error.message);
  }
  const {error}=await db.from('profiles').update({full_name,phone,address,email}).eq('id',b.id);
  if(error)return fail('Could not save. Check that migration-admin.sql has been run.',500);
  await alertChange(email!==old?[old,email]:[email],[email!==old&&'email address',phone!==oldPhone&&'phone number'].filter(Boolean));
  res.json({ok:true});
}
