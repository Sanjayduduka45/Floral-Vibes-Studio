import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import api from './dist/server/index.js'
import fs from 'node:fs'
const db=new DatabaseSync(':memory:'),bucket=new Map()
const env={DB:{prepare(q){let s=db.prepare(q),args=[];return {bind(...a){args=a;return this},first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)})}}},BUCKET:{put:(k,v)=>bucket.set(k,{body:v}),get:k=>bucket.get(k)}}
const origin='https://site.test'
async function call(p,body,admin=false,code=200){
const headers={origin,'x-studio':'1','oai-authenticated-user-id':admin?'1':'2'}
const r=await api.fetch(new Request(origin+p,{headers,method:body?'POST':'GET',body:!body?undefined:Buffer.isBuffer(body)?body:JSON.stringify(body)}),env)
assert.equal(r.status,code,p)
if(code===200&&r.headers.get('Content-Type').includes('json'))return r.json()
}
await call('/admin',null,true,404)
await call('/admin.html',null,false,404)
await call('/admin/upload',{},true,404)
await call('/admin/moderate',{},true,404)
assert.equal((await call('/data')).reviews.length,8)
await call('/review',{rating:6},false,400)
await call('/review',{rating:4})
const updated=await call('/review',{rating:5,body:'Lovely flowers'})
let after=await call('/data',null,true)
assert.equal(after.reviews.length,9)
assert.equal(after.reviews[0].body,'Lovely flowers')
assert.equal(after.own,null)
assert.equal((await call('/data')).own.rating,5)
const h=fs.readFileSync('public/index.html','utf8')
assert(!/<form(?! id="eventForm")|href=.\/admin|reviewForm|enquiry\.onsubmit/.test(h))
for(const v of ['tel:+916351028880','wa.me/916351028880','www.instagram.com/floralvibe.studio/'])assert(h.includes(v))
new Function(h.split('<script>')[1].split('</script>')[0])

assert(!h.includes('prompt('))
assert(h.includes('id="noteText" maxlength="400"'))
assert(h.includes('box.showModal()'))

assert(h.includes('Your name</label>')&&h.includes('Your review</label>'))
assert(!h.includes('Your comment'))
assert.equal(updated.name,'Studio guest')
await call('/review',{rating:5,name:'  Priya Rao  ',body:'Lovely flowers'})
assert.equal((await call('/data',null,true)).reviews[0].name,'Priya Rao')
assert.equal((await call('/review',{rating:4,body:'Lovely flowers'})).name,'Priya Rao')
assert.equal((await call('/review',{rating:4,name:'Ana',body:'Lovely flowers'})).name,'Ana')
assert.equal((await call('/review',{rating:4,name:' ',body:'Lovely flowers'})).name,'Studio guest')
console.log('Passed')

// Simulate mobile reload, a resumed tab, a fresh link and returning from an enquiry.
const entry=h.split('<script data-mobile-entry>')[1].split('</script>')[0]
function mobilePage(type,hash,mobile=true){
 const events={}
 const win={addEventListener:(key,fn)=>events[key]=fn,scrollTo:options=>win.top=options.top,top:900}
 const doc={addEventListener:win.addEventListener,querySelector:()=>doc.modal}
 const loc={pathname:'/',search:'?from=studio',hash,origin}
 const hist={scrollRestoration:'auto',replaceState:(_,unused,path)=>{assert.equal(path,'/?from=studio');loc.hash=''}}
 const perf={getEntriesByType:()=>[{type}]}
 new Function('window','document','location','history','performance','matchMedia',entry)(win,doc,loc,hist,perf,()=>({matches:mobile}))
 events.pageshow?.({persisted:false})
 function resume(){
  doc.hidden=true
  events.visibilitychange()
  doc.hidden=false
  events.visibilitychange()
 }
 return {win,events,doc,loc,hist,resume}
}
assert.equal(mobilePage('reload','#book').win.top,0)
assert.equal(mobilePage('navigate','').hist.scrollRestoration,'manual')
assert.equal(mobilePage('reload','#book',false).win.top,900)
assert.equal(mobilePage('navigate','#design-7494').loc.hash,'#design-7494')
const direct=mobilePage('navigate','#videos')
assert.equal(direct.win.top,900)
direct.resume()
assert.equal(direct.win.top,0)
assert.equal(direct.loc.hash,'')
const enquiry=mobilePage('navigate','#book')
enquiry.events.click({target:{closest:()=>({origin:'https://wa.me'})}})
enquiry.resume()
assert.equal(enquiry.win.top,900)
enquiry.doc.modal=true
enquiry.resume()
assert.equal(enquiry.win.top,900)
enquiry.doc.modal=false
enquiry.events.pageshow({persisted:true})
assert.equal(enquiry.win.top,0)
console.log('Mobile entry and resume checks passed')
assert(h.includes('id="eventForm"') && h.includes('property="og:image"'))
const submit=h.split('form.onsubmit=e=>{')[1].split('\n}')[0]
let message,tracked
new Function('e','form','originalMessage','countEvent','contextId','window','wa','quote',submit)(
 {preventDefault(){}},{elements:{venue:{value:'Vesu & Surat'},eventDate:{value:'2030-05-12'},quantity:{value:'2'},budget:{value:'12500'}}},
 'FV7498',(event,id)=>tracked=[event,id],'7498',{open:value=>message=value},encodeURIComponent,{close(){}})
assert.deepEqual(tracked,['whatsapp','7498'])
assert.equal(decodeURIComponent(message),'FV7498\n\nEvent date: 12/05/2030\nVenue: Vesu & Surat\nQuantity: 2\nBudget: ₹12,500')
