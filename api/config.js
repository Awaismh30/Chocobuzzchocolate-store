export default (req,res)=>res.json({url:process.env.SUPABASE_URL,anon:process.env.SUPABASE_ANON_KEY,google:process.env.GOOGLE_CLIENT_ID||''});
