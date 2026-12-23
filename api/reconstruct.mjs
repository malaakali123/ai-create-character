import {createHash,timingSafeEqual} from 'node:crypto'
const digest=value=>createHash('sha256').update(value).digest()

export default async function reconstruct(req,res) {
  res.setHeader('Cache-Control','no-store')
  const {MESHY_API_KEY:key,STUDIO_ACCESS_TOKEN:token}=process.env
  if(!key || !token) return res.status(503).json({error:'Configure MESHY_API_KEY and STUDIO_ACCESS_TOKEN on the server.'})
  if(!timingSafeEqual(digest(String(req.headers.authorization||'')),digest('Bearer '+token))) return res.status(401).json({error:'Invalid Studio token.'})
  const create=req.method==='POST'
  if(!create && req.method!=='GET') return res.status(405).end()
  const image=req.body?.image
  const id=req.query?.id
  if(create && (typeof image!=='string'||image.length>3500000||!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(image))) return res.status(400).json({error:'Choose a smaller JPG or PNG portrait.'})
  if(!create && (typeof id!=='string'||!/^[a-zA-Z0-9-]{1,96}$/.test(id))) return res.status(400).json({error:'Invalid job ID.'})
  const url='https://api.meshy.ai/openapi/v1/image-to-3d'+(create?'':'/'+id)
  try {
    const response=await fetch(url,{
      method:req.method,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:create?JSON.stringify({image_url:image,should_texture:true,enable_pbr:true}):undefined,
      signal:AbortSignal.timeout(30000)
    })
    if(!response.ok) return res.status(502).json({error:'Meshy request failed. Check the image, API access and credit balance.'})
    const data=await response.json()
    if(create) return res.json({id:data.result})
    return res.json({status:data.status,progress:data.progress,url:data.model_urls?.glb})
  } catch { return res.status(502).json({error:'The reconstruction provider is unavailable.'}) }
}
