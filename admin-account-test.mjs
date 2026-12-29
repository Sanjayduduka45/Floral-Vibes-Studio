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

if((await import('./dist/site/admin/client.js')).configured){
const store=new Map()
globalThis.sessionStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
const mock=globalThis.fetch
let renewals=0
globalThis.fetch=async(url,init)=>{
 if(url.includes('grant_type=refresh_token')){
  const value=JSON.parse(init.body).refresh_token
  if(value==='invalid')return Response.json({},{status:400})
  assert.equal(value,'refresh'+renewals)
  renewals++
  return Response.json({access_token:'rotated',refresh_token:'refresh'+renewals,user,expires_in:3600})
 }
 if(url.includes('grant_type=password'))return Response.json({access_token:'first',refresh_token:'refresh'+renewals,user})
 return mock(url,init)
}
const reload=async n=>{
 nodes.dashboard.hidden=true
 await import('./dist/site/admin/dashboard.js?test='+n)
 await new Promise(resolve=>setImmediate(resolve))
}
await reload(0)
await submit(nodes.login,{email:user.email,password:'test-password'})
assert.deepEqual([...store.values()],['refresh0'])
await reload(1)
assert.equal(nodes.dashboard.hidden,false)
assert.deepEqual([...store.values()],['refresh1'])
await nodes.exit.onclick()
assert.equal(store.size,0)
await reload(2)
assert.equal(nodes.dashboard.hidden,true)
await submit(nodes.login,{email:user.email,password:'test-password'})
allowed=false
await reload(3)
assert.equal(store.size,0)
assert.equal(nodes.dashboard.hidden,true)
store.set('floral-studio-session','invalid')
await reload(4)
assert.equal(store.size,0)
assert.equal(nodes.login.hidden,false)
console.log('Refresh, rotation, logout, revoked and invalid session checks passed')
}
