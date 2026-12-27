const initialReviews=[
['Mevada Khushi','If you want classy and aesthetic flower decor without any stress, these are the people to call in surat ✨🌺'],
['Naresh Kyatham','Hands down the best floral decoration team in Surat everything looked super fresh aesthetic and modern'],
['Pranay Gundu','Their floral arrangements bring so much elegance and freshness to every event. Highly recommended! 🌸✨'],
['shreEKanth shree','The floral art is amazing and so creative just book your floral event at your Neighborhood floral decorator floralvibe studio highly recommend !!'],
['Sanjay Duduka','Very happy with the work of Floral Vibe Studio. They did the work very well, the output was very good and the decoration was very beautiful. Happy with their work and will recommend them to everyone.'],
['HARI KRISHNA08','Absolutely love @floralvibe.studio! Their floral arrangements bring so much elegance and freshness to every event.'],
['Sakshi Janjirala',''],['Esha Chilkamari','']
].map(([name,body],i)=>({id:'google'+i,name,body,rating:5,source:'Google',status:'published'}))
const fail=(s=400)=>new Response('Request unavailable',{status:s})
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
const json=data=>Response.json(data,{headers})
const str=(v,n)=>typeof v==='string'?v.trim().slice(0,n):''
export default {async fetch(req,env){
 const url=new URL(req.url),p=url.pathname,db=env.DB,uid=req.headers.get('oai-authenticated-user-id')
 if(p.startsWith('/admin'))return fail(404)
 if(req.method==='GET'){
 const key=p==='/'?'index.html':p.slice(1)
 if(Object.hasOwn(files,key)){
 const img=key.endsWith('.webp')
 return new Response(img?Uint8Array.from(atob(files[key]),s=>s.charCodeAt(0)):files[key],{headers:{...headers,'Content-Type':img?'image/webp':'text/html;charset=utf-8','Cache-Control':img?'private,max-age=86400':'private,no-store'}})
 }
 if(!['/data'].includes(p)&&!/^\/photo\/[a-f0-9-]{36}$/.test(p))return fail(404)
 }else if(p!=='/review'||req.method!=='POST'||req.headers.get('origin')!==url.origin||req.headers.get('x-studio')!=='1'||!uid)return fail(403)
 await db.prepare('CREATE TABLE IF NOT EXISTS content (id TEXT PRIMARY KEY, data TEXT NOT NULL)').run()
 const save=async(id,obj)=>{await db.prepare('INSERT OR REPLACE INTO content(id,data) VALUES (?,?)').bind(id,JSON.stringify(obj)).run();return json({ok:true})}
 const get=async id=>JSON.parse((await db.prepare('SELECT data FROM content WHERE id=?').bind(id).first())?.data||'null')
 if(p.startsWith('/photo/')){
 const id=p.slice(7),item=await get(id)
 if(!item?.upload||item.hidden)return fail(404)
 const file=await env.BUCKET.get(id)
 return file?new Response(file.body,{headers:{...headers,'Content-Type':'image/webp'}}):fail(404)
 }
 if(req.method==='GET'){
 const rows=(await db.prepare('SELECT id,data FROM content ORDER BY rowid DESC').all()).results
 const all=rows.map(x=>JSON.parse(x.data))
 const mine=uid&&rows.find(r=>r.id==='live:'+uid)
 const own=mine?JSON.parse(mine.data):null
 const reviews=new Map(initialReviews.map(r=>[r.id,r]))
 for(const r of all)if(r.status)reviews.set(r.id,r)
 return json({signed:!!uid,own,settings:all.find(r=>r.id==='settings'),items:all.filter(r=>r.title&&(!r.hidden||!r.upload)),reviews:[...reviews.values()].filter(r=>r.status==='published').sort((a,b)=>(b.time||0)-(a.time||0))})
 }

 if(+req.headers.get('content-length')>5000)return fail(413)
 const x=await req.json().catch(()=>null)
 if(!x||![1,2,3,4,5].includes(x.rating))return fail()
 const key='live:'+uid,old=await get(key)
 const entry={id:old?.id||crypto.randomUUID(),name:(x.name===undefined?old?.name:str(x.name,60).replace(/\s+/g,' '))||'Studio guest',rating:x.rating,body:str(x.body,400),source:'Website',status:'published',time:Date.now()}
 await save(key,entry)
 return json(entry)
}}
export {initialReviews}
