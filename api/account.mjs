export default function account(req,res) {
  res.setHeader('Cache-Control','no-store')
  const url=process.env.SUPABASE_URL
  const key=process.env.SUPABASE_ANON_KEY
  if(req.method!=='GET') return res.status(405).end()
  if(!url || !key || key===process.env.SUPABASE_SERVICE_ROLE_KEY || key.startsWith('sb_secret_')) return res.status(503).end()
  if(!key.startsWith('sb_publishable_')) {
    try {
      if(JSON.parse(Buffer.from(key.split('.')[1],'base64url')).role!=='anon') throw Error()
    } catch {return res.status(503).end()}
  }
  return res.json({url:url.replace(/\/$/,''),key})
}
