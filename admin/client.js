import {url,key} from './config.js'
export const configured=Boolean(url&&key)
export const mediaUrl=path=>url+'/storage/v1/object/public/studio-gallery/'+encodeURIComponent(path)
export async function request(path,{token,body,method=body?'POST':'GET',headers={},signal}={}){
 const file=typeof File!=='undefined'&&body instanceof File
 const response=await fetch(url+path,{method,signal,cache:'no-store',
  headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':file?body.type:'application/json'}:{}),...headers},
  body:file?body:JSON.stringify(body)})
 const data=await response.json().catch(()=>null)
 if(!response.ok)throw Object.assign(new Error(data?.msg||data?.message||data?.error_description||'Request failed. Try again.'),{status:response.status})
 return data
}
export async function readStudio(token,signal){
 const [settings,media]=await Promise.all(['fvs_content?select=*&limit=1','fvs_media?select=*&order=created_at.desc'].map(table=>request('/rest/v1/'+table,{token,signal})))
 return {settings:settings[0],media}
}
