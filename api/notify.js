import {createClient} from '@supabase/supabase-js';
import {send,orderMail,mailProblem} from './_mail.js';
export default async function handler(req,res){
  const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY);
  const {data:{user}}=await db.auth.getUser((req.headers.authorization||'').replace('Bearer ',''));
  const me=user&&(await db.from('profiles').select('is_admin').eq('id',user.id).single()).data;
  if(req.method!=='POST'||!me?.is_admin)return res.status(403).json({error:'Admins only'});
  const {orderId,subject,message}=req.body||{};
  try{
    if(orderId){await orderMail(db,q=>q.eq('id',orderId));return res.json({sent:1,failed:0})}
    if(!subject||!message)return res.status(400).json({error:'Enter a subject and message'});
    const {data}=await db.from('profiles').select('email').not('email','is',null).limit(100);
    let sent=0,failed=0;
    for(const p of data){try{await send(p.email,subject,message+'\n\nReply STOP to stop receiving offers.');sent++}catch{failed++}}
    res.json({sent,failed});
  }catch(e){console.error('Email failed:',e);res.status(500).json({error:'Email could not be sent. '+mailProblem(e)})}
}
