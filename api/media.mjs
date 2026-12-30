import {readFile} from 'node:fs/promises'
import {Readable} from 'node:stream'
import {pipeline} from 'node:stream/promises'

import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
// Reuse resized versions of bundled photos only after checking current visibility.
const previews=new Map()
async function thumbnail(input,size){
 const sharp=await import('sharp').then(m=>m.default).catch(()=>require('sharp'))
 return sharp(input,{limitInputPixels:50000000}).rotate()
  .resize({width:size,height:Math.round(size*1.6),fit:'inside',withoutEnlargement:true})
  .webp({quality:76}).toBuffer()
}
export default async function media(req,res){
 res.setHeader('Cache-Control','private, no-store, max-age=0')
 res.setHeader('X-Content-Type-Options','nosniff')
 const path=req.query.file
 const size=req.query.w==='400'?400:req.query.w==='720'?720:0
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
   const key=path+':'+size
   let file=previews.get(key)
   if(!file){
    file=await readFile('public/'+path)
    if(size){
     const small=await thumbnail(file,size).catch(()=>null)
     if(small&&small.length<file.length)file=small
     previews.set(key,file)
    }
   }
   res.setHeader('Content-Type','image/webp')
   return res.end(req.method==='GET'?file:undefined)
  }
  if(!/^[a-f0-9-]{36}\.(jpg|webp|png|mp4|webm)$/.test(path))return deny()
  const resize=size&&/\.(jpg|png|webp)$/.test(path)&&req.method==='GET'
  if(req.headers.range&&!resize)headers.Range=req.headers.range
  const response=await fetch(url+'/storage/v1/object/authenticated/studio-gallery/'+path,{headers})
  if(!response.ok)return deny()
  if(resize){
   const original=Buffer.from(await response.arrayBuffer())
   const small=await thumbnail(original,size).catch(()=>null)
   const usePreview=small&&small.length<original.length
   res.setHeader('Content-Type',usePreview?'image/webp':response.headers.get('content-type')||'application/octet-stream')
   return res.end(usePreview?small:original)
  }
  res.statusCode=response.status
  for(const key of ['content-length','content-range','content-type','accept-ranges']){
   const value=response.headers.get(key)
   if(value)res.setHeader(key,value)
  }
  if(req.method==='HEAD'){await response.body.cancel();return res.end()}
  await pipeline(Readable.fromWeb(response.body),res)
 }catch{if(!res.headersSent)deny();else res.destroy()}
}
