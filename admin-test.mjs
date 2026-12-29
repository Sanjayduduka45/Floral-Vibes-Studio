import assert from 'node:assert/strict'
import fs from 'node:fs'
import {catalog,defaults,reviews} from './dist/site/admin/catalog.js'
import {readStudio,request} from './dist/site/admin/client.js'
assert.equal(catalog.length,23)
assert.equal(reviews.length,8)
assert.equal(defaults.phone,'6351028880')
const html=fs.readFileSync('dist/site/index.html','utf8')
assert(html.includes('meta name=studio-live'))
assert(!html.includes('signin-with-chatgpt'))
const settings={...defaults,id:'home'}
const media=[{kind:'photo',title:'Lotus'},{kind:'video',title:'Rose'}]
const token='fake-session'
globalThis.fetch=async(url,init)=>{
 if(init.headers.Authorization!=='Bearer '+token)return Response.json({message:'Access denied'},{status:403})
 if(url.includes('fvs_content'))return Response.json([settings])
 if(url.includes('fvs_media'))return Response.json(media)
 if(url.includes('storage')){
  assert.equal(init.method,'POST')
  assert.equal(init.headers['Content-Type'],init.body.type)
  assert(init.body instanceof File)
  return Response.json({ok:true})
 }
}
await assert.rejects(readStudio(),{status:403})
assert.deepEqual(await readStudio(token),{settings,media})
for(const type of ['image/jpeg','video/mp4']){
 const body=new File(['preview'],'test',{type})
 assert((await request('/storage/v1/object/studio-gallery/test',{token,body})).ok)
}
console.log('Dashboard build and simulated requests passed')
