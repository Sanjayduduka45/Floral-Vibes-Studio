import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync('dist/site/admin/index.html','utf8')
const nodes={}
for(const [,id] of html.matchAll(/\bid="([^"]+)"/g)){
 nodes[id]={elements:{},reset(){},querySelectorAll:()=>[],replaceChildren(){},dataset:{}}
}
nodes.upload.elements={file:{},category:{add(){}}}
for(const field of ['intro','story','booking','phone','instagram'])nodes.content.elements[field]={}
globalThis.Option=class{}
globalThis.window={scrollTo(){}}
globalThis.document={getElementById:key=>nodes[key],querySelectorAll:()=>[],querySelector:()=>({})}
globalThis.FormData=class{constructor(form){return Object.entries(form.data)}}
const user={id:'test',email:'admin@example.com'}
const updates=[]
let allowed=true
globalThis.fetch=async(url,init)=>{
 const body=JSON.parse(init.body||'{}')
 if(url.includes('/token?')){
  if(body.password==='wrong')return Response.json({}, {status:400})
  return Response.json({access_token:body.password,user})
 }
 if(url.includes('/rpc/'))return Response.json(allowed)
 if(init.method==='PUT'){
  assert.equal(init.headers.Authorization,'Bearer verified')
  updates.push(body)
  return Response.json(user)
 }
 return Response.json([])
}
globalThis.setTimeout=()=>0
await import('./dist/site/admin/dashboard.js')
const submit=async(form,data)=>{
 form.data=data
 form.onsubmit({preventDefault(){}})
 await new Promise(resolve=>setImmediate(resolve))
}
await submit(nodes.login,{email:user.email,password:'first'})
assert.equal(nodes.dashboard.hidden,false)
const next='new password here'
await submit(nodes.account,{current:'verified',next,repeat:'typo'})
assert.match(nodes.status.textContent,/match/)
await submit(nodes.account,{current:'wrong',next,repeat:next})
assert.match(nodes.status.textContent,/current password/)
allowed=false
await submit(nodes.account,{current:'verified',next,repeat:next})
assert.match(nodes.status.textContent,/access required/)
assert.equal(updates.length,0)
allowed=true
await submit(nodes.account,{current:'verified',next,repeat:next})
assert.deepEqual(updates,[{current_password:'verified',password:next}])
assert.equal(nodes.dashboard.hidden,true)
assert.match(nodes.status.textContent,/updated/)
console.log('Account checks passed with simulated auth')
