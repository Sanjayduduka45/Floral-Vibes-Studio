import {readFile} from 'node:fs/promises'
import {Readable} from 'node:stream'
import {pipeline} from 'node:stream/promises'

export default async function media(req,res){
 res.setHeader('Cache-Control','private, no-store, max-age=0')
 res.setHeader('X-Content-Type-Options','nosniff')
 const path=req.query.file
 const deny=()=>{res.statusCode=404;res.end()}
 if(!['GET','HEAD'].includes(req.method)||typeof path!=='string')return deny()
 const url=process.env.SUPABASE_URL
 const headers={apikey:process.env.SUPABASE_PUBLISHABLE_KEY}
 if(req.headers.authorization)headers.Authorization=req.headers.authorization
 try{
  if(/^\d{4}\.webp$/.test(path)){
   const check=await fetch(url+'/rest/v1/fvs_media?select=hidden&id=eq.'+path.slice(0,4),{headers})
   if(!check.ok)return deny()
   if((await check.json())[0]?.hidden){
    if(!headers.Authorization)return deny()
    const access=await fetch(url+'/rest/v1/rpc/fvs_can_edit',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}'})
    if(!access.ok||await access.json()!==true)return deny()
   }
   const file=await readFile('public/'+path)
   res.setHeader('Content-Type','image/webp')
   return res.end(req.method==='GET'?file:undefined)
  }
  if(!/^[a-f0-9-]{36}\.(jpg|webp|png|mp4|webm)$/.test(path))return deny()
  if(req.headers.range)headers.Range=req.headers.range
  const response=await fetch(url+'/storage/v1/object/authenticated/studio-gallery/'+path,{headers})
  if(!response.ok)return deny()
  res.statusCode=response.status
  for(const key of ['content-length','content-range','content-type','accept-ranges']){
   const value=response.headers.get(key)
   if(value)res.setHeader(key,value)
  }
  if(req.method==='HEAD'){await response.body.cancel();return res.end()}
  await pipeline(Readable.fromWeb(response.body),res)
 }catch{if(!res.headersSent)deny();else res.destroy()}
}
