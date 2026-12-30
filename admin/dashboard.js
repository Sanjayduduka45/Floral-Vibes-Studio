import {configured,request,readStudio,mediaUrl,sampleFilm} from './client.js'
import {catalog,defaults,categories} from './catalog.js'
const $=id=>document.getElementById(id)
const login=$('login'),content=$('content'),upload=$('upload'),file=upload.elements.file
let user,token,media=[],tab='content',timer,previewUrl,busy=false
const sessionKey='floral-studio-session'
let refreshToken,expiresAt=0
function readSession(){
 try{return sessionStorage.getItem(sessionKey)}catch{return null}
}
function acceptSession(result){
 if(!result?.access_token||!result.user?.id)throw Error('Invalid session. Please sign in again.')
 token=result.access_token
 user=result.user
 refreshToken=result.refresh_token
 expiresAt=result.expires_at*1000||Date.now()+(result.expires_in||3600)*1000
 try{
  if(refreshToken)sessionStorage.setItem(sessionKey,refreshToken)
  else sessionStorage.removeItem(sessionKey)
 }catch{ /* Private browsing may disable tab storage. */ }
}
async function renew(value){
 try{
  const result=await request('/auth/v1/token?grant_type=refresh_token',{body:{refresh_token:value}})
  if(user&&user.id!==result.user?.id)throw Object.assign(Error('Account changed.'),{status:401})
  acceptSession(result)
 }catch(error){
  if(error.status===400)error.status=401
  throw error
 }
}
function notify(message){
 clearTimeout(timer)
 $('status').textContent=message
 $('status').hidden=!message
 timer=setTimeout(()=>$('status').hidden=true,6500)
}
let previews=[]
function release(){
 previews.forEach(url=>URL.revokeObjectURL(url))
 previews=[]
 $('cards').replaceChildren()
}
const account=$('account')
function resetAccount(){
 account.reset()
 account.querySelectorAll('[autocomplete]').forEach(field=>field.type='password')
}
$('show').onchange=()=>account.querySelectorAll('[autocomplete]').forEach(field=>field.type=$('show').checked?'text':'password')
function locked(){
 refreshToken=null
 expiresAt=0
 try{sessionStorage.removeItem(sessionKey)}catch{}
 resetAccount()
 user=null
 $('identity').textContent=''
 $('exit').disabled=false
 release()
 clearPreview()
 $('totals').replaceChildren();$('summary').textContent=''
 $('quotes').replaceChildren()
 media=[]
 token=null
 $('gate').hidden=false
 $('exit').hidden=$('dashboard').hidden=true
 login.reset()
}
async function run(action){
 if(busy)return
 busy=true
 $('exit').disabled=true
 $('dashboard').inert=true
 login.inert=true
 notify('Working…')
 try{
  if(action!==logout&&refreshToken&&expiresAt<Date.now()+90000)await renew(refreshToken)
  await action()
 }catch(err){
  if(err.status===401||err.status===403){locked();notify('Sign in again with an approved studio account.')}
  else notify(err.message)
 }finally{busy=false;$('exit').disabled=false;login.inert=$('dashboard').inert=false}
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
async function refreshStats(){
 $('summary').textContent='Loading totals…'
 $('totals').replaceChildren()
 const rows=await request('/rest/v1/fvs_totals?select=design,views,whatsapp&order=views.desc,whatsapp.desc',{token}).catch(err=>{
  $('summary').textContent='Unable to load totals. Please retry.'
  throw err
 })
 const sum=key=>rows.reduce((n,r)=>n+r[key],0).toLocaleString('en-IN')
 $('summary').textContent=sum('views')+' design opens · '+sum('whatsapp')+' WhatsApp clicks'
 const names=new Map(media.map(m=>[String(m.id),m.title]))
 for(const r of rows){
  const row=$('totals').insertRow()
  const name=r.design==='studio'?'General':names.get(r.design)||'Removed design'
  for(const value of [name,r.views,r.whatsapp])row.insertCell().textContent=value
 }
 notify('Totals updated.')
}
$('refreshStats').onclick=()=>run(refreshStats)
const pricing=form=>({starting_price:form.elements.price.value?Number(form.elements.price.value):null})
function uploadPanel(open){
 upload.hidden=!open
 $('newMedia').setAttribute('aria-expanded',String(open))
 $('newMedia').textContent=open?'Close':'＋ Add '+(tab==='photo'?'photo':'video')
 if(open)file.focus()
}
$('newMedia').onclick=()=>uploadPanel(upload.hidden)
$('cancelUpload').onclick=()=>{
 clearPreview()
 upload.reset()
 uploadPanel(false)
 $('newMedia').focus()
}
function selectTab(next){
 if(next===tab)return
 resetAccount()
 release()
 clearPreview()
 tab=next
 account.hidden=next!=='account'
 $('heading').textContent={content:'Website content',photo:'Photo library',video:'Video library',reviews:'Customer reviews',analytics:'Analytics',account:'Account settings'}[tab]
 window.scrollTo(0,0)
 document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab))
 content.hidden=tab!=='content'
 $('reviews').hidden=tab!=='reviews'
 $('library').hidden=!['photo','video'].includes(tab)
 $('analytics').hidden=tab!=='analytics'
 if(tab==='analytics')run(refreshStats)
 $('newMedia').hidden=$('library').hidden
 if($('library').hidden)return
 uploadPanel(false)
 $('visibility').value='all'
 clearPreview()
 upload.reset()
 $('search').value=''
 const photo=tab==='photo'
 upload.elements.price.parentElement.hidden=!photo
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
 const visibility=$('visibility').value
 const query=$('search').value.trim().toLowerCase()
 const list=media.filter(m=>m.kind===tab && m.title.toLowerCase().includes(query)
   && (visibility==='all'||m.hidden===(visibility==='hidden')))
 $('total').textContent=(tab==='photo'?'Photos':'Videos')+' ('+list.length+')'
 release()
 if(!list.length){
  const empty=document.createElement('p')
  empty.className='empty'
  empty.textContent=query||visibility!=='all'?'No matches. Try another title or filter.':'No uploads yet. Use the Add button above to get started.'
  $('cards').append(empty)
 }
 for(const m of list){
  const card=document.createElement('form')
  card.className='card'
  card.innerHTML='<label>Title<input name="title" required maxlength="70"></label><label>Category<select name="category"></select></label><div class="actions"><button class="primary">Save</button><button type="button"></button></div>'
  const tile=document.createElement('article')
  tile.className='tile'
  tile.innerHTML='<div class="media"></div><div class="info"><div class="meta"><span></span><b></b></div><h3></h3><details><summary>Edit details</summary></details></div>'
  const frame=tile.querySelector('.media'),edit=tile.querySelector('details')
  edit.append(card)
  const src=mediaUrl(m.path||m.id+'.webp')+(m.kind==='photo'?'&w=400':'')
  const show=()=>{
   frame.replaceChildren()
   tile.querySelector('h3').textContent=m.title
   tile.querySelector('.meta span').textContent=categories[m.category]+(m.starting_price?' · ₹'+m.starting_price.toLocaleString('en-IN'):'')
   tile.querySelector('b').textContent=m.hidden?'Hidden':'Published'
   tile.classList.toggle('unpublished',m.hidden)
   if(!m.hidden){frame.append(preview(m.kind,src));return}
   const button=document.createElement('button')
   button.type='button'
   button.className='private'
   button.textContent='Preview hidden '+m.kind
   frame.append(button)
   button.onclick=()=>run(async()=>{
    const response=await fetch(src,{cache:'no-store',headers:{Authorization:'Bearer '+token}})
    if(!response.ok)throw Error('Preview unavailable.')
    const link=URL.createObjectURL(await response.blob())
    previews.push(link)
    button.replaceWith(preview(m.kind,link))
   })
  }
  show()
  if(m.kind==='photo'){
   card.querySelector('.actions').insertAdjacentHTML('beforebegin','<label>Starting price (₹, optional)<input type="number" min="1" max="9999999" name="price" placeholder="Leave blank to hide"></label>')
   card.elements.price.value=m.starting_price??''
  }
  card.elements.title.value=m.title
  options(card.elements.category,m.category)
  const toggle=card.querySelector('[type=button]')
  toggle.textContent=m.hidden?'Publish':'Hide'
  async function write(change){
   const {created_at,...item}=m
   const updated=await save('fvs_media',{...item,...change})
   Object.assign(m,updated)
   show()
   toggle.textContent=m.hidden?'Publish':'Hide'
   if('hidden' in change&&visibility!=='all')draw()
   else if(!('hidden' in change))edit.open=false
   notify('Library updated.')
  }
  toggle.onclick=()=>run(()=>write({hidden:!m.hidden}))
  card.onsubmit=e=>{
   e.preventDefault()
   const title=card.elements.title.value.trim()
   if(!title)return notify('Enter a title.')
   run(()=>write({title,category:Number(card.elements.category.value),...(m.kind==='photo'?pricing(card):{})}))
  }
  if(m.path){
   const del=document.createElement('button')
   del.type='button'
   del.textContent='Delete'
   del.className='danger'
   const sample=m.path===sampleFilm
   if(sample){
    const note=document.createElement('p')
    note.textContent='AI sample · Hiding or deleting removes it from the site. The original stays in the public repository.'
    card.append(note)
   }
   del.onclick=()=>confirm(sample?'Remove this sample from the website?':'Permanently delete '+m.title+' and its uploaded file?')&&run(async()=>{
    await remove('fvs_media',m.id)
    media=media.filter(item=>item!==m)
    draw()
    if(sample)return notify('Sample removed from the website.')
    try{
     const files=await request('/storage/v1/object/studio-gallery',{token,method:'DELETE',body:{prefixes:[m.path]}})
     if(!files?.length)throw Error()
     notify('File deleted.')
    }catch{notify('Removed from site. Check private storage for the remaining file.')}
   })
   card.querySelector('.actions').append(del)
  }
  $('cards').append(tile)
 }
}
$('search').oninput=draw
$('visibility').onchange=draw
async function remove(table,id){
 const result=await request('/rest/v1/'+table+'?id=eq.'+encodeURIComponent(id),{token,method:'DELETE',headers:{Prefer:'return=representation'}})
 if(!result?.length)throw Error('No change confirmed. Refresh and try again.')
}
$('resetWebsite').onclick=()=>confirm('Restore the original text and contact details?')&&run(async()=>{
 await save('fvs_content',{id:'home',...defaults})
 for(const key of Object.keys(defaults))content.elements[key].value=defaults[key]
 notify('Website defaults restored.')
})
function reviewCard(r){
 const form=document.createElement('form')
 form.className='reviewEdit'
 form.innerHTML='<label>Customer name<input name="name" required maxlength="90"></label><label>Rating<input type="number" min="1" max="5" required name="rating"></label><label>Source<select name="source"><option>Customer</option><option>Google</option></select></label><label>Review<textarea name="body" rows="4" maxlength="600"></textarea></label><div class="actions"><button class="primary">Save</button><button type="button"></button></div>'
 for(const key of ['name','rating','body','source'])form.elements.namedItem(key).value=r[key]
 const entry=document.createElement('details')
 entry.className='box reviewEntry'
 const summary=document.createElement('summary')
 const describe=()=>{
  summary.textContent=r.name?r.name+' · '+r.rating+'/5 · '+r.source:'New review'
 }
 describe()
 entry.open=!r.id
 entry.append(summary,form)
 const del=form.querySelector('button[type=button]')
 del.className='danger'
 del.textContent=r.id?'Delete':'Cancel'
 del.onclick=()=>{
  if(!r.id)return entry.remove()
  if(confirm('Remove this review from the website?'))run(async()=>{await remove('fvs_reviews',r.id);entry.remove();notify('Review removed.')})
 }
 form.onsubmit=e=>{
  e.preventDefault()
  const values=Object.fromEntries(new FormData(form))
  run(async()=>{
   r=await save('fvs_reviews',{...values,id:r.id||crypto.randomUUID(),rating:Number(values.rating)})
   del.textContent='Delete'
   describe();entry.open=false;notify('Review saved.')
  })
 }
 return entry
}
$('addReview').onclick=()=>$('quotes').prepend(reviewCard({name:'',rating:5,source:'Customer',body:''}))
login.onsubmit=e=>{
 e.preventDefault()
 run(async()=>{
  const result=await request('/auth/v1/token?grant_type=password',{body:Object.fromEntries(new FormData(login))})
  login.reset()
  acceptSession(result)
  await openDashboard()
 })
}
async function openDashboard(){
  $('identity').textContent=user.email
  if(!await request('/rest/v1/rpc/fvs_can_edit',{token,body:{}})){
   await logout()
   throw Error('This account does not have studio access.')
  }
  const studio=await readStudio(token)
  const featured=await request('/rest/v1/fvs_reviews?select=*&order=created_at.desc,id.asc',{token})
  $('quotes').replaceChildren(...featured.map(reviewCard))
  const values=studio.settings||defaults
  for(const key of Object.keys(defaults))content.elements[key].value=values[key]
  media=[...studio.media.filter(m=>m.path),...catalog.map(([id,category,title])=>studio.media.find(m=>m.id===String(id))||{id:String(id),category,title,kind:'photo',path:null,hidden:false})]
  $('gate').hidden=true
  $('dashboard').hidden=$('exit').hidden=false
  tab=null
  selectTab('content')
  notify('')
}
async function logout(){
 const previous=token
 locked()
 await request('/auth/v1/logout?scope=local',{token:previous,method:'POST'})
 notify('Signed out.')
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
  await request(endpoint+path,{token,body:f,headers:{'cache-control':'max-age=0'}})
  try{media.unshift(await save('fvs_media',{id,title,category,kind:tab,path,hidden:false,...(tab==='photo'?pricing(upload):{})}))}
  catch(err){await request(endpoint.slice(0,-1),{token,method:'DELETE',body:{prefixes:[path]}}).catch(()=>{});throw err}
  clearPreview();upload.reset();uploadPanel(false)
  $('search').value='';$('visibility').value='all'
  draw();window.scrollTo(0,0);notify('Published at the top of the library.')
 })
}
if(!configured){login.hidden=true;document.querySelector('.panel p').textContent='Studio access is awaiting Supabase configuration.'}

account.onsubmit=e=>{
 e.preventDefault()
 const {current,next,repeat}=Object.fromEntries(new FormData(account))
 if(next!==repeat)return notify('New passwords don’t match.')
 if(next===current)return notify('Choose a different password.')
 run(async()=>{
  // Verify the current password even if the provider's optional check is disabled.
  let fresh
  try{
   fresh=await request('/auth/v1/token?grant_type=password',{body:{email:user.email,password:current}})
  }catch(error){
   if(error.status===400)throw Error('Check your current password and try again.')
   throw error
  }
  const verified=fresh.access_token
  const closeSession=t=>request('/auth/v1/logout?scope=local',{token:t,method:'POST'}).catch(()=>{})
  try{
   if(!verified||fresh.user?.id!==user.id||!await request('/rest/v1/rpc/fvs_can_edit',{token:verified,body:{}}))throw Error('Studio access required.')
   const changed=await request('/auth/v1/user',{method:'PUT',token:verified,body:{current_password:current,password:next}})
   if(changed?.id!==user.id)throw Error('Password change could not be confirmed. Sign in again.')
  }finally{
   resetAccount()
   if(verified)await closeSession(verified)
  }
  const old=token
  locked()
  notify('Password updated. Sign in with your new password.')
  await closeSession(old)
 })
}

const savedSession=readSession()
if(configured&&savedSession){
 login.hidden=true
 run(async()=>{
  try{
   await renew(savedSession)
   await openDashboard()
  }finally{login.hidden=false}
 })
}
