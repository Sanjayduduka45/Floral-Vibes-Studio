import {configured,mediaUrl,readStudio,request} from './client.js'
export async function liveStudio(){
 if(!configured)return {}
 try{
  const signal=AbortSignal.timeout(4500)
  const [{settings,media},reviews]=await Promise.all([readStudio(null,signal),request('/rest/v1/fvs_reviews?select=*&order=created_at.desc,id.asc',{signal}).catch(()=>null)])
  if(media.some(m=>m.id==='7503'&&m.hidden))document.querySelector('.arch img').src='/varmala.webp'
  const photos=media.filter(m=>m.kind==='photo')
  const urls=new Map(photos.filter(m=>m.path).map(m=>[m.id,mediaUrl(m.path)]))
  const videos=media.filter(m=>m.kind==='video'&&!m.hidden)
  if(videos.length){
   const section=document.createElement('section')
   section.id='videos'
   section.innerHTML='<div class="tag">Studio films</div><h2>Flowers in <i>motion</i></h2><div class="films"></div>'
   document.querySelector('#work').after(section)
   mountFilms(section,videos,settings?.phone)
   const menuLink=document.querySelector('header nav a[href="#videos"]')
   if(menuLink)menuLink.hidden=false
   const a=document.createElement('a')
   a.href='#videos'
   a.textContent='Watch videos'
   a.className='link'
   document.querySelector('#work h2').after(a)
  }
  if(settings){
   document.querySelector('.story p:nth-of-type(2)').textContent=settings.story
   document.querySelector('#book p').textContent=settings.booking
   document.querySelector('#contactNo').textContent='+91 '+settings.phone.replace(/(....)(...)(...)/,'$1 $2 $3')
   for(const a of document.querySelectorAll('a[href*="instagram.com/"]'))a.href='https://www.instagram.com/'+encodeURIComponent(settings.instagram)+'/'
  }
  return {settings,reviews,urls,items:photos.map(m=>({...m,upload:!!m.path}))}
 }catch(error){console.warn('Using bundled studio collection.',error.message);return {}}
}
const sample='6544307a-2dc1-45e7-939c-6bda76130d18.mp4'
export function mountFilms(section,items,phone='6351028880'){
 const stage=section.querySelector('.films')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const scenes=items.flatMap(item=>item.path===sample?
  [['Lotus',0,2.72],['Jasmine',3.55,5.42],['Varmala',6.28,8.76]].map(([name,start,end])=>({
   ...item,start,end,fullTitle:item.title,title:name+' · AI concept'
  })):[item])
 const track=document.createElement('div')
 track.className='filmTrack'
 stage.style.setProperty('--across',Math.min(scenes.length,3))
 if(scenes.length===1)stage.classList.add('soloFilm')
 stage.append(track)
 const pause=document.createElement('button')
 pause.className='filmPause'
 pause.type='button'
 let stopped=reduced.matches,visible=false,hovered=false
 const viewer=document.createElement('dialog')
 viewer.className='filmViewer'
 const close=document.createElement('button')
 close.type='button'
 close.textContent='×'
 close.setAttribute('aria-label','Close video')
 const player=document.createElement('video')
 player.controls=true
 player.playsInline=true
 const title=document.createElement('strong')
 title.id='filmTitle'
 viewer.setAttribute('aria-labelledby',title.id)
 const enquire=document.createElement('a')
 enquire.className='btn'
 enquire.textContent='WhatsApp this design'
 enquire.target='_blank'
 enquire.rel='noopener noreferrer'
 viewer.append(close,player,title,enquire)
 document.body.append(viewer)
 close.onclick=()=>viewer.close()
 viewer.onclick=event=>{
  if(event.target!==viewer)return
  const rect=viewer.getBoundingClientRect()
  if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)viewer.close()
 }
 viewer.onclose=()=>{
  player.pause()
  player.removeAttribute('src')
  player.load()
  sync()
 }
 function openFilm(item){
  title.textContent=item.fullTitle||item.title
  player.setAttribute('aria-label',title.textContent)
  enquire.href='https://wa.me/91'+phone+'?text='+encodeURIComponent('Hello Floral Vibe Studio! Could you share pricing and availability for the design in “'+item.title+'”? '+location.origin+'/#videos')
  viewer.showModal()
  sync()
  player.src=mediaUrl(item.path)
  player.play().catch(()=>{}) // Native controls remain available if playback is blocked.
 }
 const players=[]
 const inView=new Set()
 let drag=null, resumeTimer, manual=false, suppressClick=false
 function sync(){
  const playing=visible&&!document.hidden&&!stopped&&!viewer.open
  track.style.animationPlayState=playing&&!hovered&&!manual?'running':'paused'
  pause.textContent=stopped?'Play films':'Pause films'
  for(const video of players){
   if(!playing||!inView.has(video)){if(!video.paused)video.pause();continue}
   if(video.paused)video.play().catch(()=>{})
  }
 }
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(entry.target===stage)visible=entry.isIntersecting
   else if(entry.isIntersecting)inView.add(entry.target)
   else inView.delete(entry.target)
  }
  sync()
 },{rootMargin:'0px 80px'})
 for(let copy=0;copy<2;copy++){
  const group=document.createElement('div')
  group.className='filmSet'
  if(copy)group.setAttribute('aria-hidden','true')
  for(const item of scenes){
   const figure=document.createElement('figure')
   const video=document.createElement('video')
   const caption=document.createElement('figcaption')
   const open=document.createElement('button')
   open.className='openFilm'
   open.type='button'
   open.setAttribute('aria-label','Play full video · '+item.title)
   open.setAttribute('aria-haspopup','dialog')
   if(copy)open.tabIndex=-1
   open.onclick=e=>{if(!suppressClick||e?.detail===0)openFilm(item)}
   open.onpointerenter=e=>{if(e.pointerType==="mouse"){hovered=true;sync()}}
   open.onpointerleave=open.onpointercancel=e=>{if(e.pointerType==="mouse"){hovered=false;sync()}}
   video.muted=true
   video.defaultMuted=true
   video.playsInline=true
   video.preload='metadata'
   video.loop=!item.end
   video.src=mediaUrl(item.path)+(item.start?'#t='+item.start:'')
   if(item.end){
    video.poster=item.start?'/varmala.webp':'/hero.webp'
    video.onloadedmetadata=()=>{video.currentTime=item.start}
    video.ontimeupdate=()=>{
     if(!video.seeking&&video.currentTime>=item.end)video.currentTime=item.start
    }
   }
   video.setAttribute('aria-label',item.title)
   caption.textContent=item.title
   open.append(video)
   figure.append(open,caption)
   group.append(figure)
   players.push(video)
   observer.observe(video)
  }
  track.append(group)
 }
 const period=scenes.length*8000
 track.style.animationDuration=period+'ms'
 // Seek the same looping animation so autoplay resumes at the dragged position.
 function moveBy(px){
  const width=track.getBoundingClientRect().width/2
  const flow=track.getAnimations().find(a=>a.animationName==='filmFlow')
  if(!width||!flow)return
  flow.currentTime=((flow.currentTime+px*period/width)%period+period)%period
 }
 function hold(){
  clearTimeout(resumeTimer)
  if(!manual){manual=true;sync()}
 }
 function resume(){
  resumeTimer=setTimeout(()=>{manual=false;sync()},1400)
 }
 stage.style.touchAction='pan-y pinch-zoom'
 stage.style.userSelect='none'
 stage.style.webkitUserSelect='none'
 stage.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||viewer.open)return
  suppressClick=false
  e.target.setPointerCapture(e.pointerId)
  drag={target:e.target,id:e.pointerId,x:e.clientX,y:e.clientY}
  hold()
 }
 stage.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return
  const dx=drag.x-e.clientX
  if(!suppressClick){
   if(Math.abs(dx)<7||Math.abs(dx)<=Math.abs(drag.y-e.clientY))return
   suppressClick=true
   drag.target.style.cursor="grabbing"
  }
  moveBy(dx)
  drag.x=e.clientX
 }
 stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
  if(e.pointerId!==drag?.id)return
  drag.target.style.cursor=""
  drag=null
  resume()
 }
 stage.addEventListener('wheel',e=>{
  if(e.ctrlKey||viewer.open||drag)return
  const dx=e.deltaX||(e.shiftKey?e.deltaY:0)
  if(!dx||(!e.shiftKey&&Math.abs(dx)<Math.abs(e.deltaY)))return
  e.preventDefault()
  hold()
  moveBy(dx*(e.deltaMode===1?16:e.deltaMode===2?stage.clientWidth:1))
  resume()
 },{passive:false})
 pause.onclick=()=>{stopped=!stopped;sync()}
 stage.after(pause)
 document.addEventListener('visibilitychange',sync)
 reduced.addEventListener('change',()=>{stopped=reduced.matches;sync()})
 observer.observe(stage)
 sync()
}
