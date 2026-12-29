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
  if(path==='6544307a-2dc1-45e7-939c-6bda76130d18.mp4'){
   const check=await fetch(url+'/rest/v1/fvs_media?select=path&path=eq.'+path,{headers})
   if(!check.ok||(await check.json())[0]?.path!==path)return deny()
   const data=await readFile('studio-film.mp4')
   let start=0,end=data.length-1
   res.setHeader('Accept-Ranges','bytes')
   res.setHeader('Content-Type','video/mp4')
   if(req.headers.range){
    const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range)
    if(match){
     start=match[1]?Number(match[1]):Math.max(0,data.length-Number(match[2]))
     if(match[1]&&match[2])end=Math.min(end,Number(match[2]))
     if(start>end){
      res.statusCode=416
      res.setHeader('Content-Range','bytes */'+data.length)
      return res.end()
     }
     res.statusCode=206
     res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+data.length)
    }
   }
   res.setHeader('Content-Length',end-start+1)
   return res.end(req.method==='HEAD'?undefined:data.subarray(start,end+1))
  }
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
