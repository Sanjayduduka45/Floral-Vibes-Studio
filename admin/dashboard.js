import {configured,request,readStudio,mediaUrl} from './client.js'
import {catalog,defaults,categories,reviews} from './catalog.js'
const $=id=>document.getElementById(id)
const login=$('login'),content=$('content'),upload=$('upload'),file=upload.elements.file
let token,media=[],tab='content',timer,previewUrl,busy=false
function notify(message){
 clearTimeout(timer)
 $('status').textContent=message
 $('status').hidden=!message
 timer=setTimeout(()=>$('status').hidden=true,6500)
}
function locked(){
 token=null
 $('gate').hidden=false
 $('exit').hidden=$('dashboard').hidden=true
 login.reset()
}
async function run(action){
 if(busy)return
 busy=true
 $('dashboard').inert=true
 login.inert=true
 notify('Working…')
 try{await action()}catch(err){
  if(err.status===401||err.status===403){locked();notify('Sign in again with an approved studio account.')}
  else notify(err.message)
 }finally{busy=false;login.inert=$('dashboard').inert=false}
}
function options(select,value=1){
 categories.slice(1).forEach((name,i)=>select.add(new Option(name,i+1)))
 select.value=value
}
function preview(kind,src){
 const node=document.createElement(kind==='photo'?'img':'video')
 if(kind==='photo'){node.loading='lazy';node.alt=''}
 else{node.controls=true;node.playsInline=true;node.preload='metadata'}
 node.src=src
 return node
}
function clearPreview(){
 if(previewUrl)URL.revokeObjectURL(previewUrl)
 $('preview').replaceChildren()
 file.value=''
}
const formats={'image/jpeg':'jpg','image/webp':'webp','image/png':'png','video/mp4':'mp4','video/webm':'webm'}
function valid(f){
 return f&&Object.hasOwn(formats,f.type)&&file.accept.split(',').includes(f.type)&&f.size>0&&f.size<=(tab==='photo'?10000000:50000000)
}
file.onchange=()=>{
 const f=file.files[0]
 if(!valid(f)){clearPreview();notify($('limits').textContent);return}
 if(previewUrl)URL.revokeObjectURL(previewUrl)
 previewUrl=URL.createObjectURL(f)
 $('preview').replaceChildren(preview(tab,previewUrl))
}
options(upload.elements.category)
function selectTab(next){
 tab=next
 document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab))
 content.hidden=tab!=='content'
 $('reviews').hidden=tab!=='reviews'
 $('library').hidden=!['photo','video'].includes(tab)
 if($('library').hidden)return
 clearPreview()
 upload.reset()
 $('search').value=''
 const photo=tab==='photo'
 $('uploadTitle').textContent=photo?'Add a photo':'Add a video'
 file.accept=photo?'image/jpeg,image/webp,image/png':'video/mp4,video/webm'
 $('limits').textContent=photo?'JPG, PNG or WebP · up to 10 MB':'MP4 or WebM · up to 50 MB. Use H.264 MP4 for mobile playback.'
 draw()
}
document.querySelectorAll('[data-tab]').forEach(btn=>btn.onclick=()=>selectTab(btn.dataset.tab))
async function save(table,body){
 const rows=await request('/rest/v1/'+table+'?on_conflict=id',{token,body,headers:{Prefer:'resolution=merge-duplicates,return=representation'}})
 if(!rows?.length)throw Error('Change not confirmed. Reload to check.')
 return rows[0]
}
function draw(){
 const list=media.filter(m=>m.kind===tab&&m.title.toLowerCase().includes($('search').value.toLowerCase()))
 $('total').textContent=(tab==='photo'?'Photos':'Videos')+' ('+list.length+')'
 $('cards').replaceChildren()
 if(!list.length)$('cards').textContent='No matching designs.'
 for(const m of list){
  const card=document.createElement('form')
  card.className='card'
  card.innerHTML='<label>Title<input name="title" required maxlength="70"></label><label>Category<select name="category"></select></label><div class="actions"><button class="primary">Save</button><button type="button"></button></div>'
  card.prepend(preview(tab,m.path?mediaUrl(m.path):'/'+m.id+'.webp'))
  card.elements.title.value=m.title
  options(card.elements.category,m.category)
  const toggle=card.querySelector('[type=button]')
  toggle.textContent=m.hidden?'Publish':'Hide'
  async function write(change){
   const {created_at,...item}=m
   const updated=await save('fvs_media',{...item,...change})
   Object.assign(m,updated)
   toggle.textContent=m.hidden?'Publish':'Hide'
   notify('Library updated.')
  }
  toggle.onclick=()=>run(()=>write({hidden:!m.hidden}))
  card.onsubmit=e=>{
   e.preventDefault()
   const title=card.elements.title.value.trim()
   if(!title)return notify('Enter a title.')
   run(()=>write({title,category:Number(card.elements.category.value)}))
  }
  $('cards').append(card)
 }
}
$('search').oninput=draw
for(const r of reviews){
 const article=document.createElement('article'),name=document.createElement('strong'),p=document.createElement('p')
 name.textContent=r.name+' · '+r.rating+'/5'
 p.textContent=r.body||'Rating only'
 article.append(name,p)
 $('quotes').append(article)
}
login.onsubmit=e=>{
 e.preventDefault()
 run(async()=>{
  const result=await request('/auth/v1/token?grant_type=password',{body:Object.fromEntries(new FormData(login))})
  login.reset()
  token=result.access_token
  if(!await request('/rest/v1/rpc/fvs_can_edit',{token,body:{}})){
   await logout()
   throw Error('This account does not have studio access.')
  }
  const studio=await readStudio(token)
  const values=studio.settings||defaults
  for(const key of Object.keys(defaults))content.elements[key].value=values[key]
  media=[...studio.media.filter(m=>m.path),...catalog.map(([id,category,title])=>studio.media.find(m=>m.id===String(id))||{id:String(id),category,title,kind:'photo',path:null,hidden:false})]
  $('gate').hidden=true
  $('dashboard').hidden=$('exit').hidden=false
  selectTab('content')
  notify('')
 })
}
async function logout(){
 try{await request('/auth/v1/logout?scope=local',{token,method:'POST'})}finally{locked();notify('Signed out.')}
}
$('exit').onclick=()=>run(logout)
content.onsubmit=e=>{
 e.preventDefault()
 run(async()=>{
  const fields=Object.fromEntries(new FormData(content))
  await save('fvs_content',{id:'home',...fields})
  notify('Changes published. Reload the website to see them.')
 })
}
upload.onsubmit=e=>{
 e.preventDefault()
 const f=file.files[0],title=upload.elements.title.value.trim(),category=Number(upload.elements.category.value)
 if(!valid(f))return notify($('limits').textContent)
 if(!title)return notify('Enter a title.')
 run(async()=>{
  const id=crypto.randomUUID(),path=id+'.'+formats[f.type],endpoint='/storage/v1/object/studio-gallery/'
  await request(endpoint+path,{token,body:f})
  try{media.unshift(await save('fvs_media',{id,title,category,kind:tab,path,hidden:false}))}
  catch(err){await request(endpoint.slice(0,-1),{token,method:'DELETE',body:{prefixes:[path]}}).catch(()=>{});throw err}
  clearPreview();upload.reset();$('search').value='';draw();notify('Published to the website.')
 })
}
if(!configured){login.hidden=true;document.querySelector('.panel p').textContent='Studio access is awaiting Supabase configuration.'}
