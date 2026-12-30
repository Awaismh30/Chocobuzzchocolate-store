// City, taluka and state for an Indian PIN code, from the free India Post lookup at postalpincode.in
export default async function handler(req,res){
  const pin=String(req.query?.pin??new URL(req.url,'http://x').searchParams.get('pin')??'');
  if(!/^[1-9]\d{5}$/.test(pin))return res.status(400).json({error:'Enter a 6-digit PIN code.'});
  try{
    const r=await fetch('https://api.postalpincode.in/pincode/'+pin,{signal:AbortSignal.timeout(7000)});
    const [data]=await r.json();
    const offices=data?.PostOffice||[];
    if(!offices.length)return res.status(404).json({error:'This PIN code was not found.'});
    // a PIN can cover several post offices, so take the most common value
    const common=key=>{
      const n={};
      for(const o of offices){const v=o[key];if(v&&v!=='NA')n[v]=(n[v]||0)+1}
      return Object.keys(n).sort((a,b)=>n[b]-n[a])[0]||'';
    };
    res.setHeader('Cache-Control','s-maxage=86400, stale-while-revalidate');
    res.status(200).json({city:common('District'),taluka:common('Block'),state:common('State')});
  }catch{res.status(502).json({error:'City could not be detected right now.'})}
}
