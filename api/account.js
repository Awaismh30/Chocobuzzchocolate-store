// A signed-in buyer changes their own details, confirmed by an emailed code
import {admin,issue,check,burn,validEmail} from './_code.js';
import {alertChange} from './_mail.js';
export default async function handler(req,res){
  const fail=(m,c=400)=>res.status(c).json({error:m});
  if(req.method!=='POST')return fail('POST only',405);
  const db=admin();
  const {data:{user}}=await db.auth.getUser((req.headers.authorization||'').replace('Bearer ',''));
  if(!user)return fail('Please log in again.',401);

  const b=req.body||{}, clean=(v,n)=>String(v??'').trim().slice(0,n);
  const full_name=clean(b.full_name,80), phone=clean(b.phone,10), address=clean(b.address,300);
  const email=clean(b.email,120).toLowerCase(), password=String(b.password||'');
  if(!validEmail(email))return fail('Enter a valid email address.');
  if(phone&&!/^[6-9]\d{9}$/.test(phone))return fail('Enter a 10-digit mobile number.');
  if(password&&(password.length<6||password.length>72))return fail('Use a password of 6 to 72 characters.');
  const newEmail=email!==user.email.toLowerCase();
  const nowKey=`account:${user.id}:current`, newKey=`account:${user.id}:new:${email}`;
  if(newEmail){
    const {data:other}=await db.from('profiles').select('id').eq('email',email).maybeSingle();
    if(other)return fail('That email address cannot be used.');
  }
  const text=code=>`Your code to change your Choco Buzz account is ${code}\n\nIt works for 10 minutes. If you did not ask for this, change your password.\n\nChoco Buzz`;

  if(b.step==='send'){
    let problem=await issue(db,nowKey,user.email,'Confirm your account change',text);
    if(!problem&&newEmail)problem=await issue(db,newKey,email,'Confirm your new email address',text);
    return problem?fail(problem,429):res.json({ok:true,newEmail});
  }
  if(!await check(db,nowKey,b.code))return fail('The code is wrong or has expired.');
  if(newEmail&&!await check(db,newKey,b.newCode))return fail('The code sent to your new email is wrong or has expired.');

  const {data:was}=await db.from('profiles').select('full_name,phone,address').eq('id',user.id).single();
  const oldEmail=user.email;
  // compare with what the form was filled with, so an untouched field is never reported as changed
  const before={name:was?.full_name||user.user_metadata?.full_name||oldEmail.split('@')[0],phone:was?.phone||'',address:was?.address||''};
  const change={};
  if(newEmail){change.email=email;change.email_confirm=true}
  if(password)change.password=password;
  if(Object.keys(change).length){
    const {error}=await db.auth.admin.updateUserById(user.id,change);
    if(error)return fail(error.message);
  }
  const {error}=await db.from('profiles').update({full_name,phone,address,email}).eq('id',user.id);
  if(error)return fail('Could not save. Check that migration-admin.sql has been run.',500);
  await burn(db,nowKey);if(newEmail)await burn(db,newKey);
  // an email change is reported to the old address too
  await alertChange(newEmail?[oldEmail,email]:[email],
    [full_name!==before.name.trim()&&'name',password&&'password',newEmail&&'email address',phone!==before.phone.trim()&&'phone number',address!==before.address.trim()&&'delivery address'].filter(Boolean));
  res.json({ok:true});
}
