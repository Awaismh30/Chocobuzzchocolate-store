// Sign-up and forgot-password with a code sent by email (no login needed)
import {admin,issue,check,burn,validEmail} from './_code.js';
import {alertChange,welcomeMail} from './_mail.js';
const WRONG='That code is wrong or has expired. Check it or ask for a new one.';
export default async function handler(req,res){
  const fail=(m,c=400)=>res.status(c).json({error:m});
  if(req.method!=='POST')return fail('POST only',405);
  const b=req.body||{}, email=String(b.email||'').trim().toLowerCase(), type=b.type;
  if(!validEmail(email)||email.length>120)return fail(type==='reset'?'Enter your registered email address.':'Enter a valid email address.');
  if(!['signup','reset'].includes(type)||!['send','verify'].includes(b.step))return fail('Unknown request.');
  const db=admin(), key=type+':'+email;
  const {data:profile}=await db.from('profiles').select('id').eq('email',email).maybeSingle();
  const account=profile?(await db.auth.admin.getUserById(profile.id)).data?.user:null;
  const confirmed=!!account?.email_confirmed_at;

  if(b.step==='send'){
    if(type==='reset'&&!account)return res.json({ok:true});   // do not reveal who has an account
    const taken=type==='signup'&&confirmed;
    const problem=await issue(db,key,email,
      taken?'You already have a Choco Buzz account':type==='reset'?'Reset your Choco Buzz password':'Confirm your email address',
      code=>taken?'Someone tried to create an account with this email, but you already have one.\nSign in, or choose "Forgot password" on the website.\n\nChoco Buzz'
        :`Your verification code is ${code}\n\nIt works for 10 minutes. If you did not ask for it, ignore this email.\n\nChoco Buzz`);
    return problem?fail(problem,429):res.json({ok:true});
  }

  const password=String(b.password||'');
  if(password.length<6||password.length>72)return fail('Use a password of 6 to 72 characters.');
  if(type==='signup'&&confirmed)return fail(WRONG);
  if(!await check(db,key,b.code))return fail(WRONG);
  const {error}=account
    ?await db.auth.admin.updateUserById(account.id,{password,email_confirm:true})
    :type==='signup'?await db.auth.admin.createUser({email,password,email_confirm:true}):{error:{message:WRONG}};
  if(error)return fail(error.message);
  await burn(db,key);
  if(type==='reset'){
    await db.from('email_codes').delete().eq('key','login:'+email);  // a new password lifts the sign-in lock
    await alertChange([email],['password']);
  }else await welcomeMail(email);
  res.json({ok:true});
}
