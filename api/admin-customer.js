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
  if(b.action==='delete'){
    const {data:t}=await db.from('profiles').select('is_admin').eq('id',b.id).single();
    if(!t)return fail('Customer not found.',404);
    if(t.is_admin||b.id===user.id)return fail('An admin account cannot be deleted here.',403);
    const {data:u}=await db.auth.admin.getUserById(b.id);
    const {error}=await db.auth.admin.deleteUser(b.id);
    if(error){console.error('Delete failed:',error);return fail('Could not delete. Run migration-delete.sql in Supabase, then try again.',500)}
    const email=String(u?.user?.email||'').toLowerCase();
    if(email)await db.from('email_codes').delete().eq('key','login:'+email);
    return res.json({ok:true});
  }
  const full_name=clean(b.full_name,80), phone=clean(b.phone,10), address=clean(b.address,300), email=clean(b.email,120).toLowerCase();
  if(phone&&!/^[6-9]\d{9}$/.test(phone))return fail('Enter a 10-digit mobile number.');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return fail('Enter a valid email address.');

  const {data:target}=await db.from('profiles').select('email,full_name,phone,address,is_admin').eq('id',b.id).single();
  if(!target)return fail('Customer not found.',404);
  if(target.is_admin&&b.id!==user.id)return fail('Another admin account cannot be edited here.',403);

  const old=String(target.email||'').toLowerCase();
  // the admin form fills empty profile fields from the latest order, so compare with that too
  const {data:recent}=await db.from('orders').select('name,phone,address').eq('user_id',b.id).order('id',{ascending:false}).limit(1);
  const last=recent?.[0]||{}, before={name:target.full_name||last.name||'',phone:target.phone||last.phone||'',address:target.address||last.address||''};
  if(email!==old){
    const {error}=await db.auth.admin.updateUserById(b.id,{email,email_confirm:true});
    if(error)return fail(error.message);
  }
  const {error}=await db.from('profiles').update({full_name,phone,address,email}).eq('id',b.id);
  if(error)return fail('Could not save. Check that migration-admin.sql has been run.',500);
  await alertChange(email!==old?[old,email]:[email],[full_name!==before.name.trim()&&'name',email!==old&&'email address',phone!==before.phone.trim()&&'phone number',address!==before.address.trim()&&'delivery address'].filter(Boolean));
  res.json({ok:true});
}
