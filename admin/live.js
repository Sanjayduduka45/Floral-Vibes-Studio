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
   mountFilms(section,videos)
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
export function mountFilms(section,items){
 const stage=section.querySelector('.films')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const chapters=items.length===1&&items[0].path===sample
 const times=[0,3.6,6.3]
 const labels=chapters?['Lotus','Jasmine','Varmala']:items.map(item=>item.title)
 const players=items.map((item,i)=>{
  const figure=document.createElement('figure'),video=document.createElement('video'),caption=document.createElement('figcaption')
  video.controls=true
  video.playsInline=true
  video.preload=i?'none':'metadata'
  if(item.path===sample)video.poster='/hero.webp'
  video.src=mediaUrl(item.path)
  video.setAttribute('aria-label',item.title)
  caption.textContent=item.title
  figure.hidden=i!==0
  figure.append(video,caption)
  stage.append(figure)
  return video
 })
 let index=0,visible=false,started=false,start=null,overlay
 const active=()=>players[chapters?0:index]
 const controls=document.createElement('div')
 controls.className='filmControls'
 const count=labels.length
 function snapshot(old){
  if(!reduced.matches&&old.readyState>=2){
   const frame=document.createElement('canvas')
   frame.width=old.clientWidth*2
   frame.height=old.clientHeight*2
   const scale=Math.min(frame.width/old.videoWidth,frame.height/old.videoHeight)
   const w=old.videoWidth*scale,h=old.videoHeight*scale
   frame.getContext('2d')?.drawImage(old,(frame.width-w)/2,(frame.height-h)/2,w,h)
   frame.setAttribute('aria-hidden','true')
   return frame
  }
 }
 function animateSlide(player,frame,delta){
  if(player!==active()||frame!==overlay)return
  if(!reduced.matches&&player.animate){
   const options={duration:560,easing:'cubic-bezier(.22,.78,.24,1)'}
   player.animate([{transform:'translateX('+delta*100+'%)'},{transform:'none'}],options)
   if(frame?.isConnected)frame.animate([{transform:'none'},{transform:'translateX('+(-delta*100)+'%)'}],options).onfinish=()=>frame.remove()
  }else frame?.remove()
 }
 let prior
 function step(delta){
  const next=(index+delta+count)%count
  const old=active()
  const resume=!old.paused&&!old.ended
  prior=null
  overlay?.remove()
  overlay=snapshot(old)
  if(overlay)stage.append(overlay)
  old.pause()
  index=next
  const player=active()
  if(chapters)player.currentTime=times[index]
  else{
   old.parentNode.hidden=true
   player.parentNode.hidden=false
   if(player.ended)player.currentTime=0
  }
  update()
  const frame=overlay
  const slide=()=>animateSlide(player,frame,delta)
  if(chapters&&player.seeking){
   player.addEventListener('seeked',slide,{once:true})
   setTimeout(()=>frame?.remove(),1500)
  }else slide()
  if(resume||chapters){
   if(!resume)player.muted=true
   else player.muted=old.muted
   player.play().catch(()=>{})
  }
 }
 function update(){
  controls.querySelector('output').textContent=(index+1)+' / '+count+(chapters?'  ·  '+labels[index]:'')
 }
 if(count>1){
  const unit=chapters?'scene':'video'
  controls.innerHTML='<button aria-label="Previous '+unit+'">←</button><output></output><button aria-label="Next '+unit+'">→</button>'
  controls.firstChild.onclick=()=>step(-1)
  controls.lastChild.onclick=()=>step(1)
  stage.after(controls)
  update()
  if(chapters)players[0].ontimeupdate=()=>{
   if(players[0].seeking)return
   const now=players[0].currentTime
   const current=now>=times[2]?2:now>=times[1]?1:0
   if(index!==current){
    if(current===index+1&&prior&&visible&&!players[0].paused&&now<times[current]+.45){
     overlay?.remove()
     overlay=prior
     stage.append(overlay)
     animateSlide(players[0],overlay,1)
    }
    prior=null
    index=current
    update()
   }
   const remaining=times[index+1]-now
   if(visible&&!prior&&remaining>.65&&remaining<1.1)prior=snapshot(players[0])
  }
  section.onkeydown=e=>{
   if(e.target.tagName==='VIDEO')return
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault()
    step(e.key==='ArrowLeft'?-1:1)
   }
  }
  stage.ontouchstart=e=>{
   const touch=e.touches[0]
   start=e.touches.length===1&&touch.clientY<active().getBoundingClientRect().bottom-64?touch:null
  }
  stage.ontouchcancel=()=>start=null
  stage.ontouchend=e=>{
   if(!start)return
   const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
   start=null
   if(Math.abs(dx)>Math.max(48,Math.abs(dy)*1.5))step(dx<0?1:-1)
  }
  if(!chapters)players.forEach(video=>video.onended=()=>{
   if(visible&&active()===video&&!reduced.matches&&!document.hidden){
    step(1)
    active().muted=true
    active().play().catch(()=>{})
   }
  })
 }
 if('IntersectionObserver' in window){
  new IntersectionObserver(([entry])=>{
   visible=entry.intersectionRatio>=.45
   if(!entry.isIntersecting&&!document.fullscreenElement)active().pause()
   if(!visible||started)return
   started=true
   if(reduced.matches)return
   stage.animate?.([{opacity:.35,transform:'translateX(36px)'},{opacity:1,transform:'none'}],{duration:700,easing:'ease-out'})
   if(active().paused&&!active().currentTime&&!navigator.connection?.saveData){
    active().muted=true
    active().play().catch(()=>{})
   }
  },{threshold:[0,.45]}).observe(stage)
 }
}
